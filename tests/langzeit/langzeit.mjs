// Langzeittest (Dauerlauf): ein Bot spielt viele Spieltage am Stück – ohne Browser, mit der echten Spiellogik und der echten Voxel-Welt.
// Aufruf:  node --expose-gc tests/langzeit/langzeit.mjs            (Standard: 3 Spieltage, Schritt 0,1 s)
//          DAYS=20 DT=0.1 SEED=7 node --expose-gc tests/langzeit/langzeit.mjs
// Ein Spieltag = 30 Minuten Echtzeit; DAYS=20 entspricht also 10 Stunden Spielzeit.
// Geprüft wird: kaputte Zahlen, Füllstände, Geld/Verkauf, Materialbilanz, Tageszähler, Speicherwachstum, Zeit pro Tick,
// Speichern/Laden (auch mitten im Lauf), Wasser/Luft, Aufträge, Neustart-Bonus.
import { check, done } from '../sim/_helpers.mjs';
import { makeGenerator, LAYOUT } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState, normalizeState, prestigeDraft, prestigeState, DAY_MINUTES, REAL_SECONDS_PER_DAY, beltHeap } from '../../src/game/game.js';
import { Logistics, ports, capOf, loadSum } from '../../src/game/logistics.js';
import { carve } from '../../src/game/srad.js';
import { PLACEABLES, TOOLS, SKILLS, GEAR, CONTAINERS, MATERIALS, TOOL_UP, toolUpPrice, skillPrice, skillMax, toolScoops } from '../../src/data/catalog.js';
import { writeFileSync } from 'fs';

const E = process.env;
const DAYS = +E.DAYS || 3, DT = +E.DT || 0.1, SEED = +E.SEED || 20261219, WORLD = +E.WORLD || 7, OUT = E.OUT || '';
let rs = SEED >>> 0; const rnd = () => ((rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296); Math.random = rnd;   // feste Zufallsfolge: Lauf ist wiederholbar
const pick = (a) => a[Math.floor(rnd() * a.length)];
const gc = () => { if (global.gc) global.gc(); };
const now = () => performance.now();

// ---------- Welt wie im Spiel (main.js) ----------
const gen = makeGenerator(WORLD);
let grid = new VoxelGrid(gen);
const Y0 = grid.heightAt(0, 0);
const mkWorld = (g) => ({
  dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), removedFrac: (x, y, z, R, a, st) => g.removedFraction(x, y, z, R, a, st),
  carve: (d) => carve(g, d),
  solidAt: (x, y, z) => g.solid(x, y, z),
  floorY: (x, y, z) => { const r = g.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; },
  groundAt: (x, z) => { const r = g.raycast(x, 4.9, z, 0, -1, 0, 400, 0.25); return r ? r.y : g.heightAt(x, z); },
  property: LAYOUT.property,
  materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)),
  insideProperty: (x, z) => Math.abs(x) <= 24 && Math.abs(z) <= 24,
  canBuild: (x, z) => Math.hypot(x, z) < 140,
  depthAt: (x, y, z) => g.heightAt(x, z) - y,
  undermines: () => null,
  sellPit: { x: LAYOUT.sellPit.x, y: g.heightAt(LAYOUT.sellPit.x, LAYOUT.sellPit.z), z: LAYOUT.sellPit.z },
});

// ---------- Spielstand mit Startausstattung ----------
let s = newState(WORLD, 'Langzeittest');
s.tutorial.enabled = false;
s.money = 150000;
Object.assign(s.items, { trichter: 2, band: 700, strommast: 14, verteiler: 14, generator: 6, windrad: 2, solar: 6, akku: 2, tbm: 1, bagger: 1, srad_a: 1, leiter: 50, grubenlampe: 10, pumpe: 2, luefter: 2 });
s.tools.push('presslufthammer', 'spitzhacke_plus'); s.tool = 'presslufthammer';
s.gear.push('band4', 'taschenlampe');
let game = new Game(s, mkWorld(grid));
let L = new Logistics(game, () => []);
const events = {}; const hook = (gm) => gm.on((e) => { events[e.type] = (events[e.type] || 0) + 1; });
hook(game);
const failReasons = {}; const noteFail = (what, r) => { if (r && r.ok === false) { const k = what + ':' + (r.reason || '?'); failReasons[k] = (failReasons[k] || 0) + 1; } return r; };
const D = (cmd) => noteFail(cmd.type, game.dispatch(cmd));
const P = () => game.s.placed;

// ---------- Anlage aufbauen ----------
const PIT = game.pit;
const put = (item, x, z, o = {}) => { const r = D({ type: 'place', item, x, y: Y0, z, yaw: 0, ...o }); if (!r.ok) console.log('  ! konnte nicht stellen:', item, r.reason); return r.ok ? r.p : null; };
// Band von A nach B in Stücken (je höchstens 8 m); das letzte endet vor B
const beltTo = (A, B, stop = 0) => {
  const L0 = Math.hypot(B.x - A.x, B.z - A.z) - stop, yaw = Math.atan2(B.x - A.x, B.z - A.z), n = Math.max(1, Math.ceil(L0 / 8)), len = L0 / n, made = [];
  for (let i = 0; i < n; i++) {
    const c = len * (i + 0.5), p = put('band', A.x + Math.sin(yaw) * c, A.z + Math.cos(yaw) * c, { yaw, len: Math.round(len * 1000) / 1000 });
    if (p) made.push(p);
  }
  return made;
};
const mast = (x, z) => { put('strommast', x, z); const j = put('verteiler', x, z, { m: 1 }); return j; };
const M = {};
// Kraftwerk bei (8,-12): 6 Generatoren, 2 Windräder, 6 Solarmodule, 2 Akkus rund um einen Verteiler
const srad = put('srad_a', -6, -4, { yaw: Math.PI / 2 });   // zuerst: sein Feld muss frei sein
M.plant = mast(8, -12);
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put('generator', 8 + Math.cos(a) * 3.2, -12 + Math.sin(a) * 3.2); }
put('windrad', 11.2, -9.2); put('windrad', 4.8, -14.8);
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; put('solar', 8 + Math.cos(a) * 1.8, -12 + Math.sin(a) * 1.8); }
put('akku', 8, -9.2); put('akku', 8, -14.8);
// Maste zu den Maschinen
M.mid = mast(6, -6); M.tbm = mast(-15, 14); M.bag = mast(8, -24);
for (const p of P().filter((q) => q.t === 'generator')) p.fuel = 50;
// TBM (-18, 14): Ausgang +z
const tbm = put('tbm', -18, 14);
const tOut = ports(tbm).out; beltTo(tOut, PIT, 1.2);
// Tunnelbagger: Start (5,-21) nach -x, 24 m, Gefälle 0,18; sein Band läuft zurück zum Startpunkt, von dort zur Annahme
const BAG = { x: 5, z: -21, yaw: -Math.PI / 2 };
let bagger = put('bagger', BAG.x, BAG.z, { yaw: BAG.yaw });
D({ type: 'baggerSet', index: P().indexOf(bagger), len: 24, slope: -0.18, band: true });
beltTo({ x: BAG.x, z: BAG.z }, PIT, 1.2);
// Schaufelradbagger
const sOut = srad ? ports(srad).out : null; if (sOut) { beltTo(sOut, { x: 6, z: 6 }, 0); beltTo({ x: 6, z: 6 }, PIT, 1.2); }
// Handgrabung: Trichter + Band zur Annahme
const hop = put('trichter', 12, 12); const hOut = ports(hop).out; if (hOut) beltTo(hOut, PIT, 1.2);
// Pumpe und Lüfter (brauchen Strom, laufen mit)
const pump = put('pumpe', 10, -17), fan = put('luefter', 6, -17);
const built0 = P().length;

// ---------- Hilfsfunktionen für die Messung ----------
const bad = (v, path, out) => { if (typeof v === 'number') { if (!Number.isFinite(v)) out.push(path); } else if (v && typeof v === 'object') for (const k in v) bad(v[k], path + '.' + k, out); };
const massIn = () => { // alle Ladungen im System (kg)
  let m = 0; for (const p of game.s.placed) if (p.load) m += loadSum(p.load); if (game.pit) m += loadSum(game.pit.load || {});
  for (const c of game.s.conts) m += loadSum(c.load || {}); m += loadSum(game.s.carry || {});
  for (const q of game.s.heaps || []) m += loadSum(q.load);   // Haufen auf dem Boden (seit 0.5.205) gehören dazu
  return m;
};
const tbmKg = () => { let k = 0; for (const p of game.s.placed) if (p.t === 'tbm') k += Math.max(0, ((p.oy ?? Y0) - p.y) / 0.3) * 54; return k; };
const T = { tick: 0, power: 0, logi: 0, mach: 0, haz: 0, ach: 0, bot: 0, save: 0, n: 0 };
const tm = (k, f) => { const t = now(); f(); T[k] += now() - t; };

// ---------- Bot ----------
const bot = { x: 16, z: 10, y: Y0, mode: 'shaft', depth: 0, dir: [1, 0], top: Y0, level: 0, hits: 0, noDig: 0, hand: 0, waits: 0 };
bot.cx = 16; bot.cz = 10;
const newShaft = () => { bot.cx = 6 + rnd() * 16; bot.cz = 2 + rnd() * 20; bot.mode = 'shaft'; bot.depth = 0; bot.top = grid.heightAt(bot.cx, bot.cz); bot.x = bot.cx; bot.z = bot.cz; bot.noDig = 0; };
newShaft();
const hopPos = () => { const h = game.s.placed.find((p) => p.t === 'trichter'); return h || { x: 12, y: Y0, z: 12 }; };
let digOk = 0, digFail = {}, handKg = 0;
function botDig(dt) {
  game.s.stamina = Math.min(game.maxStamina(), game.s.stamina + game.staminaRegen() * dt);   // Ausdauer erholt sich beim Spielen
  game.player.x = 30; game.player.y = Y0; game.player.z = 20;                // Spieler steht weit weg vom Bergwerk
  if (game.digCooldown > 0) return;
  const h = hopPos();
  let x = bot.x, z = bot.z, y;
  if (bot.mode === 'shaft') y = bot.top - bot.depth - 0.3; else { x += bot.dir[0] * bot.hits * 1.3; z += bot.dir[1] * bot.hits * 1.3; y = bot.top - bot.depth - 0.3; }
  if (Math.abs(x) > 24 || Math.abs(z) > 24 || (x > -15 && x < 3 && z > -16 && z < 4) || (x < -12 && z > 8)) { newShaft(); return; }   // nicht ins Feld des Schaufelrads / der Bohrmaschine
  if (Y0 - y > 60 + 20 * (game.s.day - 1)) { if (bot.mode === 'shaft') { bot.mode = 'gallery'; bot.hits = 0; bot.dir = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); bot.depth -= 1.1; } else newShaft(); return; }
  // seit 0.5.206: harter Fels wird nur gelöst (Haufen), dann mit Schaufel/Spaten aufgenommen – der Bot arbeitet in Runden
  const st = game.s, owned = TOOLS.filter((t) => st.tools.includes(t.id)), best = (pred) => owned.filter(pred).sort((a, b) => b.kg - a.kg)[0];
  const swap = (t) => { if (t && st.tool !== t.id) { if (!game.dispatch({ type: 'equip', id: t.id }).ok) game.dispatch({ type: 'packTool', id: t.id }); bot.swUntil = tSim + 0.8; return true; } return false; };
  if (tSim < (bot.swUntil || 0)) return;
  const near = st.heaps.filter((q) => Math.hypot(q.x - x, q.z - z, (q.y - y) * 0.7) < 6);
  const nearKg = near.reduce((a, q) => a + loadSum(q.load), 0);
  bot.scoop = near.length > 0 && (bot.scoop || nearKg >= 40);
  if (bot.scoop) {
    if (swap(best((t) => toolScoops(t)))) return;
    const q = near.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    const rr = game.dispatch({ type: 'dig', heap: q.id, x: q.x, y: q.y + 0.2, z: q.z, px: h.x, py: h.y, pz: h.z });
    if (!rr.ok) digFail[rr.reason] = (digFail[rr.reason] || 0) + 1;
    return;
  }
  if (swap(best((t) => t.hard >= MATERIALS[game.world.materialAt(x, y, z)].hardness))) return;
  const r = game.dispatch({ type: 'dig', x, y, z, px: h.x, py: h.y, pz: h.z });
  if (r.ok) { digOk++; handKg += r.kg; bot.noDig = 0; if (bot.mode === 'shaft') bot.depth += 1.1; else bot.hits++; }
  else {
    digFail[r.reason] = (digFail[r.reason] || 0) + 1;
    if (r.reason === 'full' || r.reason === 'tired' || r.reason === 'cooldown') return;
    if (r.reason === 'tooHard' || r.reason === 'bedrock' || r.reason === 'underwater' || r.reason === 'noPower') {
      if (bot.mode === 'shaft' && bot.depth > 8) { bot.mode = 'gallery'; bot.hits = 0; bot.dir = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); bot.depth -= 1.1; }
      else newShaft();
    } else if (++bot.noDig > 5) newShaft();
    if (bot.mode === 'gallery' && bot.hits > 14) { bot.mode = 'shaft'; bot.hits = 0; bot.x = x; bot.z = z; }
  }
}
// kaufen: alles Nützliche, billigstes zuerst (Läden: 6–24 Uhr)
let buyT = 0, bought = 0;
function botBuy(dt) {
  buyT -= dt; if (buyT > 0) return; buyT = 30;
  const sI = game.s; if (!game.isOpen()) return;
  const cand = [];
  for (const t of TOOLS) if (!sI.tools.includes(t.id)) cand.push([t.price, { type: 'buyTool', id: t.id }]);
  for (const k of SKILLS) if ((sI.skills[k.id] || 0) < skillMax(k)) cand.push([skillPrice(k, sI.skills[k.id] || 0), { type: 'buySkill', id: k.id }]);
  for (const g of GEAR) if (!sI.gear.includes(g.id) && !(g.requires && !sI.gear.includes(g.requires))) cand.push([g.price, { type: 'buyGear', id: g.id }]);
  for (const t of TOOLS) if (sI.tools.includes(t.id) && game.toolLvl(t.id) < TOOL_UP.max) cand.push([toolUpPrice(t, game.toolLvl(t.id)), { type: 'buyToolUp', id: t.id }]);
  cand.sort((a, b) => a[0] - b[0]);
  for (const [price, cmd] of cand) { if (price > sI.money * 0.5) break; const r = D(cmd); if (r.ok) { bought++; if (cmd.type === 'buyTool') D({ type: 'equip', id: [...sI.tools].sort((a, b) => TOOLS.find((q) => q.id === b).kg - TOOLS.find((q) => q.id === a).kg)[0] }); } }
}
// Generatoren auftanken (ein Spieler bringt Kohle mit)
let refuels = 0, refT = 0;
function botFuel(dt) {
  refT -= dt; if (refT > 0) return; refT = 120;
  game.s.placed.forEach((p, i) => { if (p.t === 'generator' && (p.fuel || 0) < 15) { game.s.carry.kohle = 50; if (D({ type: 'refuel', index: i }).ok) refuels++; } });
  delete game.s.carry.kohle;
}
// Maschinen am Laufen halten wie ein Spieler: Bagger neu aufstellen, wenn er fertig ist; alle einschalten
const sradKg = () => game.s.placed.filter((q) => q.t === 'srad_a').reduce((a, q) => a + (q.kg || 0), 0);
let baggerRuns = 0, baggerNext = -21, removedKg = 0, baggerKg0 = 0; const baggerYield = [];
function botMachines(dt) {
  game.s.placed.forEach((p, i) => {
    if (p.t === 'tbm' && !p.on && p.state !== 'core') D({ type: 'tbmToggle', index: i });
    if (p.t === 'srad_a' && !p.on && !['done', 'hard'].includes(p.state)) D({ type: 'sradToggle', index: i });
    if (p.t === 'bagger') {
      if (!p.on && (p.u || 0) < 1e-6) D({ type: 'baggerToggle', index: i });
      else if (!p.on && p.state === 'done') {                       // fertig: Band und Stützen einsammeln, Bagger zurück ins Lager, 6 m weiter neu
        baggerYield.push({ run: baggerRuns, kg: +(game.s.stats.dugKg - handKg - sradKg() - baggerKg0).toFixed(0), u: p.u });
        for (let j = game.s.placed.length - 1; j >= 0; j--) if (game.s.placed[j].bg === p.id) { removedKg += loadSum(game.s.placed[j].load || {}); D({ type: 'unplace', index: j }); }
        const ix = game.s.placed.indexOf(p); removedKg += loadSum(p.load || {}); D({ type: 'unplace', index: ix });
        baggerKg0 = game.s.stats.dugKg - handKg - sradKg();
        baggerRuns++; baggerNext = -21;
        const np = put('bagger', BAG.x, baggerNext, { yaw: BAG.yaw });
        if (np) { D({ type: 'baggerSet', index: P().indexOf(np), len: 24, slope: -0.18 + (baggerRuns % 3) * -0.07, band: true }); }
      }
    }
  });
}

// ---------- Tageswache und Messreihen ----------
const rows = [], issues = [];
const note = (m) => { if (issues.length < 80) issues.push(m); };
let newDays = 0, tSim = 0, lastDay = s.day, lastEarned = 0, lastSold = 0, lastEarnedT = 0;
const startAbs = s.day * DAY_MINUTES + s.minute;
let heap0 = null, saveStats = { n: 0, ms: 0, max: 0, bytes: 0, vox: 0 };
const grants = { n: 0, sum: 0 };
let hazard = { maxWater: 0, minAir: 1, dmg: 0 };
game.on((e) => { if (e.type === 'newDay') newDays++; });

function sample(final = false) {
  gc();
  const hp = process.memoryUsage().heapUsed / 1048576; if (heap0 === null) heap0 = hp;
  const st = game.s, tb = st.placed.find((p) => p.t === 'tbm'), sr = st.placed.find((p) => p.t === 'srad_a');
  const grids = game.power.grids.map((g) => [Math.round(g.cap), Math.round(g.last)]);
  const n = Math.max(1, T.n);
  rows.push({
    h: +(tSim / 3600).toFixed(2), day: st.day, money: Math.round(st.money), earned: Math.round(st.stats.earned), soldKg: Math.round(st.stats.soldKg), dugKg: Math.round(st.stats.dugKg),
    placed: st.placed.length, digs: st.digs.length, orders: st.orders.length, heapMB: +hp.toFixed(1),
    tbmDepth: tb ? +(Y0 - tb.y).toFixed(0) : null, tbmState: tb && tb.state, sradLay: sr ? sr.lay : null, sradState: sr && sr.state, maxDepth: Math.round(st.stats.maxDepth || 0),
    msTick: +(T.tick / n * 1000).toFixed(1), // µs pro Tick (Spiel)
    us: Object.fromEntries(['tick', 'power', 'logi', 'mach', 'haz', 'ach', 'bot'].map((k) => [k, +(T[k] / n * 1000).toFixed(1)])),
    grid: grids.slice(0, 2).join('|'), mass: Math.round(massIn()),
  });
  if (E.LIVE) console.log(`  [${rows[rows.length-1].h} h] Teile ${st.placed.length} digs ${st.digs.length} Heap ${hp.toFixed(1)} MB · µs/Tick: ` + JSON.stringify(rows[rows.length-1].us));
  for (const k in T) T[k] = 0;
}

// ---------- Hauptschleife ----------
const total = DAYS * REAL_SECONDS_PER_DAY, HOUR = 3600;
let nextSample = HOUR, nextSave = 120, nextReload = [total * 0.33, total * 0.66], nextCheck = 600, achT = 0, deepT = 0;
const wall0 = now();
let lastLog = wall0;
const mass0 = { dug: 0 };
let errors = [];
let reloads = 0, pitLost = 0, startSaved = false;

function integrity() {
  const out = []; bad(game.s, 's', out); if (out.length) note('kaputte Zahl: ' + out.slice(0, 3).join(', '));
  const st = game.s;
  if (!(st.money >= -0.01)) note('Geld negativ: ' + st.money);
  for (const p of st.placed) {
    if (!p.load) continue; const q = loadSum(p.load), cap = p.t === 'band' ? Math.max(beltHeap(p), capOf(p)) : capOf(p);
    for (const m in p.load) if (!(p.load[m] >= -1e-9)) note(`negative Ladung ${p.t} ${m}=${p.load[m]}`);
    if (cap && q > cap * 1.5 + 100) note(`Ladung über Fassungsvermögen: ${p.t} ${q.toFixed(0)} > ${cap}`);
  }
  if (st.orders.length > 3) note('mehr als 3 Aufträge: ' + st.orders.length);
  if (!(st.minute >= 0 && st.minute < DAY_MINUTES)) note('Uhrzeit außerhalb: ' + st.minute);
  if (st.stamina < -0.01 || st.stamina > game.maxStamina() + 0.01) note('Ausdauer außerhalb: ' + st.stamina);
}
let prevEarned = 0, prevSold = 0;
function monotone() {
  const st = game.s; if (st.stats.earned + 1e-6 < prevEarned) note(`Einnahmen gesunken: ${prevEarned} → ${st.stats.earned}`); if (st.stats.soldKg + 1e-6 < prevSold) note(`verkaufte kg gesunken`);
  prevEarned = st.stats.earned; prevSold = st.stats.soldKg;
}

// Speichern wie main.js doSave: Weltseiten exportieren, Zustand als JSON, danach digs leeren
function autosave() {
  const t0 = now();
  const vox = grid.exportPages(); const cp = { ...game.s }; delete cp.vox; const js = JSON.stringify(cp); game.s.digs = [];
  const ms = now() - t0; saveStats.n++; saveStats.ms += ms; saveStats.max = Math.max(saveStats.max, ms); saveStats.bytes = js.length; saveStats.vox = JSON.stringify(vox).length;
  return { vox, js };
}
// Spielstand wirklich neu laden und mit dem geladenen Spiel weiterspielen
function reload() {
  const { vox, js } = autosave();
  const before = { money: game.s.money, placed: game.s.placed.length, day: game.s.day, minute: game.s.minute, soldKg: game.s.stats.soldKg };
  const g2 = new VoxelGrid(gen); g2.importPages(JSON.parse(JSON.stringify(vox)));
  const s2 = normalizeState(JSON.parse(js)); s2.digs = [];
  // Weltdaten gleich?
  let maxErr = 0; for (let i = 0; i < 4000; i++) { const x = (rnd() - 0.5) * 48, z = (rnd() - 0.5) * 48, y = Y0 - rnd() * 90; maxErr = Math.max(maxErr, Math.abs(grid.sample(x, y, z) - g2.sample(x, y, z))); }
  check(maxErr < 0.04, `Reload ${reloads + 1}: Weltdaten nach Speichern/Laden gleich (größte Abweichung ${maxErr.toFixed(3)})`);
  const pitKg = loadSum((game.pit && game.pit.load) || {}); pitLost += pitKg; const sradKgIn = 0;
  grid = g2; game = new Game(s2, mkWorld(grid)); hook(game); game.on((e) => { if (e.type === 'newDay') newDays++; }); L = new Logistics(game, () => []); s = s2;
  game.clock = (game.clock || 0);
  check(Math.abs(s2.money - before.money) < 0.01 && s2.placed.length === before.placed && s2.day === before.day && Math.abs(s2.minute - before.minute) < 1e-6, `Reload ${reloads + 1}: Geld, Bauteile, Tag und Uhrzeit unverändert (${before.placed} Teile, Tag ${before.day})`);
  reloads++;
}

function stepAll(dt) {
  tm('bot', () => { botDig(dt); botBuy(dt); botFuel(dt); botMachines(dt); });
  tm('tick', () => game.tick(dt));
  tm('power', () => game.powerTick(dt));
  tm('logi', () => L.tick(dt));
  tm('mach', () => { game.tbmTick(dt); game.baggerTick(dt); game.sradTick(dt); });
  tm('haz', () => {   // ein Spieler, der unten arbeitet: wechselt zwischen oben und der tiefsten Stelle
    const deep = game.s.stats.maxDepth || 0, d = deepT > 0 ? Math.min(deep, 1200) : 0;
    const hz = game.hazardTick(dt, 30, Y0 - d, 20, d); hazard.maxWater = Math.max(hazard.maxWater, game.s.haz.water); hazard.minAir = Math.min(hazard.minAir, game.s.haz.air); hazard.dmg += hz.dmg;
    if (!Number.isFinite(hz.dmg + hz.air + hz.temp)) note('Gefahren-Werte ungültig');
  });
  achT += dt; if (achT >= 1) { achT = 0; tm('ach', () => game.achCheck()); }
  T.n++;
}

console.log(`Langzeittest: ${DAYS} Spieltage (${(total / 3600).toFixed(1)} h Spielzeit), Schritt ${DT} s, Zufall ${SEED}, Welt ${WORLD}, ${built0} Bauteile am Start`);
for (tSim = 0; tSim < total; tSim += DT) {
  stepAll(DT);
  // dauerhaft Geld? Notgroschen, damit der Lauf nicht an leerer Kasse hängt (wird gezählt und berichtet)
  if (game.s.money < 500 && Math.floor(tSim) % 60 === 0) { game.s.money += 20000; grants.n++; grants.sum += 20000; }
  if (E.START_SAVE && !startSaved && tSim >= 6) { startSaved = true; writeFileSync(E.START_SAVE, JSON.stringify(game.s)); }
  deepT = ((tSim / 600) | 0) % 3 === 0 ? 1 : 0;
  if (tSim >= nextSave) { nextSave += 120; autosave(); }
  if (tSim >= nextCheck) { nextCheck += 600; integrity(); monotone(); }
  if (tSim >= nextSample) { nextSample += HOUR; sample(); }
  if (reloads < 2 && tSim >= nextReload[reloads]) reload();
  if (E.DBG && Math.floor(tSim) % +E.DBG === 0 && Math.abs(tSim - Math.round(tSim)) < DT / 2) { const cr = game.s.stats.dugKg + tbmKg(); console.log('DBG', tSim.toFixed(0), 'created', cr.toFixed(0), 'sold', game.s.stats.soldKg.toFixed(0), 'sys', massIn().toFixed(0), 'diff', (cr - game.s.stats.soldKg - massIn()).toFixed(1)); }
  if (now() - lastLog > 20000) { lastLog = now(); const r = rows[rows.length - 1]; console.log(`  … ${(tSim / 3600).toFixed(1)} h von ${(total / 3600).toFixed(1)} h (Tag ${game.s.day}), ${((now() - wall0) / 1000).toFixed(0)} s gerechnet, Geld ${Math.round(game.s.money)}, TBM ${r ? r.tbmDepth : '-'} m`); }
}
sample(true); integrity(); monotone();
const wall = (now() - wall0) / 1000;

// ---------- Auswertung ----------
console.log(`\nLauf beendet: ${wall.toFixed(0)} s gerechnet für ${(total / 3600).toFixed(1)} h Spielzeit (${(total / wall).toFixed(0)}× schneller als Echtzeit)\n`);
const st = game.s, last = rows[rows.length - 1], first = rows[0];
const days = (startAbs + total / 60 - 0) / DAY_MINUTES;
const expectDay = Math.floor((startAbs + total * DAY_MINUTES / REAL_SECONDS_PER_DAY) / DAY_MINUTES);
check(game.s.day === expectDay || Math.abs(game.s.day - expectDay) <= 1, `Tageszähler stimmt (Tag ${game.s.day}, erwartet ${expectDay}), ${newDays} Tageswechsel gemeldet`);
check(issues.length === 0, 'keine Auffälligkeiten bei den laufenden Prüfungen' + (issues.length ? ': ' + [...new Set(issues)].slice(0, 6).join(' | ') : ''));
const nan = []; bad(game.s, 's', nan); check(nan.length === 0, 'keine kaputten Zahlen im Spielstand am Ende' + (nan.length ? ': ' + nan.slice(0, 4) : ''));
check(game.s.money >= 0, `Geld nie negativ (${Math.round(game.s.money)} €)`);
check(reloads === 2, 'zweimal mitten im Lauf gespeichert, neu geladen und weitergespielt');
const created = st.stats.dugKg + tbmKg(), accounted = st.stats.soldKg + massIn() + removedKg + pitLost;
console.log(`Materialbilanz: gegraben/gebohrt ca. ${Math.round(created)} kg (Hand+Bagger ${Math.round(st.stats.dugKg)}, TBM ${Math.round(tbmKg())}), verkauft ${Math.round(st.stats.soldKg)} kg, im System ${Math.round(massIn())} kg, beim Abbauen beladener Bänder/Bagger vernichtet ${Math.round(removedKg)} kg, beim Speichern/Laden in der Annahme verloren ${Math.round(pitLost)} kg, Schaufelrad nicht mitgezählt`);
console.log('Bagger-Durchgänge (Ausbeute je Durchgang, gleicher Stollen immer wieder): ' + baggerYield.map((b) => `#${b.run}: ${b.kg} kg bei ${b.u} m`).join(' · '));
check(Math.abs(accounted - created) < 1 + created * 0.002, `Materialbilanz stimmt (Differenz ${Math.round(accounted - created)} kg)`);
// Speicher: Steigung der Heap-Größe nach der Aufwärmphase
const hs = rows.filter((r) => r.h >= 1).map((r) => [r.h, r.heapMB]);
let slope = 0; if (hs.length >= 3) { const n = hs.length, mx = hs.reduce((a, b) => a + b[0], 0) / n, my = hs.reduce((a, b) => a + b[1], 0) / n; slope = hs.reduce((a, b) => a + (b[0] - mx) * (b[1] - my), 0) / Math.max(1e-9, hs.reduce((a, b) => a + (b[0] - mx) ** 2, 0)); }
console.log(`Speicher (JS-Heap): ${first ? first.heapMB : '-'} MB nach 1 h → ${last.heapMB} MB nach ${last.h} h, Steigung ${slope.toFixed(2)} MB/h (Spielstand: ${Math.round(saveStats.bytes / 1024)} KB, Weltseiten ${Math.round(saveStats.vox / 1024)} KB)`);
// Zeit pro Tick: erste gegen letzte volle Stunde
const usFirst = rows.length > 1 ? rows[0].us : null, usLast = rows[rows.length - 1].us;
if (usFirst) console.log(`Zeit pro Tick (µs), erste → letzte Stunde: ` + Object.keys(usLast).map((k) => `${k} ${usFirst[k]}→${usLast[k]}`).join(' · '));
const perFrame = Object.values(usLast).reduce((a, b) => a + b, 0) - usLast.bot;
console.log(`Spiellogik gesamt pro Bild (letzte Stunde): ${(perFrame / 1000).toFixed(2)} ms (Bot ausgenommen; das Spiel selbst rechnet pro Bild ~16 ms Budget bei 60 FPS)`);
check(perFrame / 1000 < 6, `Spiellogik pro Bild bleibt klein (${(perFrame / 1000).toFixed(2)} ms)`);
if (usFirst) { const f0 = Object.entries(usFirst).filter(([k]) => k !== 'bot').reduce((a, [, v]) => a + v, 0); check(perFrame < Math.max(f0 * 2.5, f0 + 1500), `Zeit pro Tick wächst nicht davon (${(f0 / 1000).toFixed(2)} → ${(perFrame / 1000).toFixed(2)} ms)`); }
console.log(`Speichern (alle 2 Min, auf dem Hauptthread): ${saveStats.n}× , Ø ${(saveStats.ms / Math.max(1, saveStats.n)).toFixed(1)} ms, schlimmster ${saveStats.max.toFixed(0)} ms`);
check(saveStats.max < 250, `Autospeichern blockiert nie länger als 250 ms (schlimmster ${saveStats.max.toFixed(0)} ms)`);
console.log(`Gefahren: höchster Wasserstand ${hazard.maxWater.toFixed(1)} m, schlechteste Luft ${hazard.minAir.toFixed(2)}, Schaden ${hazard.dmg.toFixed(0)}`);
check(hazard.maxWater <= 30.001 && hazard.minAir >= 0 && hazard.minAir <= 1, 'Wasser (0–30 m) und Luft (0–1) bleiben im gültigen Bereich');
console.log(`Ereignisse: ` + Object.entries(events).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '));
console.log(`Handgrabung: ${digOk} Treffer; abgelehnt: ` + Object.entries(digFail).map(([k, v]) => k + ' ' + v).join(', '));
console.log(`Kaufbefehle abgelehnt/andere Fehler (Top): ` + Object.entries(failReasons).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + v).join(', '));
console.log(`Gekauft: ${bought}, aufgetankt ${refuels}×, Bagger-Durchgänge ${baggerRuns}, Notgroschen ${grants.n}× (${grants.sum} €)`);
console.log(`Erfolge: ${Object.keys(st.meta.ach).length} · Fundstücke: ${Object.keys(st.meta.finds).length} · Ziel-Schritt ${st.goal} · tiefste Stelle ${Math.round(st.stats.maxDepth)} m · Geld ${Math.round(st.money)} € · Einnahmen ${Math.round(st.stats.earned)} €`);
{ // Neustart-Bonus nach dem langen Spiel
  st.stats.maxDepth = Math.max(st.stats.maxDepth, 1200); const n = prestigeState(st, prestigeDraft(st)), b = []; bad(n, 'n', b);
  check(b.length === 0 && n.meta.runs === 2, 'Neustart-Bonus nach dem langen Spiel gültig');
}
const states = {}; for (const p of st.placed) if (p.state) states[p.t + ':' + p.state] = (states[p.t + ':' + p.state] || 0) + 1;
console.log('Maschinenzustände am Ende: ' + JSON.stringify(states));
console.log('\nMessreihe (je Spielstunde):');
console.log('  h    Tag  Geld     Einnahmen  verk.kg  Teile  digs  Heap  TBM  SR   Bilanz-kg');
for (const r of rows) console.log(`  ${String(r.h).padEnd(4)} ${String(r.day).padEnd(4)} ${String(r.money).padEnd(8)} ${String(r.earned).padEnd(10)} ${String(r.soldKg).padEnd(8)} ${String(r.placed).padEnd(6)} ${String(r.digs).padEnd(5)} ${String(r.heapMB).padEnd(5)} ${String(r.tbmDepth + '/' + r.tbmState).padEnd(10)} ${String(r.sradLay + '/' + r.sradState).padEnd(10)} ${r.mass}`);
if (OUT) writeFileSync(OUT, JSON.stringify({ params: { DAYS, DT, SEED, WORLD }, wall, rows, saveStats, events, failReasons, digFail, hazard, issues, grants }, null, 1));
done();
{ const sr = game.s.placed.find((p) => p.t === 'srad_a'); if (sr) console.log('Schaufelrad: Zustand', sr.state, 'blk', JSON.stringify(sr.blk), 'lay', sr.lay, 'q', sr.q); }
