// Strategie-Langzeittests: derselbe Spielstand-Motor wie im Spiel, aber verschiedene "Spielweisen" als Bot.
// Aufruf:  PROFIL=anfang HOURS=10 node --expose-gc tests/langzeit/strategien.mjs
// Profile:
//   anfang       Neues Spiel mit 0 €, Handarbeit, kauft nach Preis, baut danach Trichter, Bagger, Schaufelrad, TBM (wie ein sparsamer Anfänger)
//   nurhand      wie anfang, aber ohne Maschinen (zeigt, wie weit Handarbeit allein trägt)
//   tbm          Start mit 3,6 Mio. €: Kraftwerk + TBM sofort (Sprint zum Kern), dann Leerlauf
//   baggerfarm   Start mit 400.000 €: drei Tunnelbagger parallel, neu aufgestellt wenn fertig
//   bagger_tief  Start mit 1.000.000 €: ein Tunnelbagger, der sich Stollen für Stollen mit 0,4 Gefälle nach unten arbeitet
//   srad         Start mit 400.000 €: nur Schaufelradbagger SR 45 mit Förderband
//   leerlauf     Start mit 150.000 €, Anlage steht, der Spieler tut nichts (kein Auftanken): wie lange läuft sie?
//   Zusatz: SAUGER=1 lässt den Bot Sauger (15.000 €) und Industriesauger (200.000 €) kaufen und zum Aufnehmen nutzen.
// Umgebung: HOURS (Spielstunden, Standard 6), DT (Standard 0,1), SEED, WORLD (7), OUT=Pfad (JSON), LIVE=1 (Zeile je Stunde).
// Der Bot ist KEIN echter Spieler: Wege zum Laden/Verkäufer werden pauschal als Wartezeit gerechnet, Kohle zum Tanken kommt umsonst.
import { check, done } from '../sim/_helpers.mjs';
import { makeGenerator, LAYOUT, setPropertyLevel } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState, DAY_MINUTES, REAL_SECONDS_PER_DAY } from '../../src/game/game.js';
import { Logistics, ports, loadSum } from '../../src/game/logistics.js';
import { carve } from '../../src/game/srad.js';
import { PLACEABLES, TOOLS, SKILLS, GEAR, CONTAINERS, MATERIALS, TOOL_UP, toolUpPrice, toolScoops } from '../../src/data/catalog.js';
import { FUNDE } from '../../src/data/funde.js';
import { writeFileSync } from 'fs';

const E = process.env;
const PROFIL = E.PROFIL || 'anfang', HOURS = +E.HOURS || 6, DT = +E.DT || 0.1, SEED = +E.SEED || 20261220, WORLD = +E.WORLD || 7, OUT = E.OUT || '';
let rs = SEED >>> 0; const rnd = () => ((rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296); Math.random = rnd;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const now = () => performance.now();

// ---------- Welt wie im Spiel ----------
const gen = makeGenerator(WORLD), grid = new VoxelGrid(gen), Y0 = grid.heightAt(0, 0);
const world = {
  dig: (x, y, z, R, a) => !!grid.dig(x, y, z, R, a), removedFrac: (x, y, z, R, a, st) => grid.removedFraction(x, y, z, R, a, st), carve: (d) => carve(grid, d), solidAt: (x, y, z) => grid.solid(x, y, z),
  groundAt: (x, z) => { const r = grid.raycast(x, 4.9, z, 0, -1, 0, 400, 0.25); return r ? r.y : grid.heightAt(x, z); },
  floorY: (x, y, z) => { const r = grid.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; },
  property: LAYOUT.property, materialAt: (x, y, z) => gen.materialAt(x, y, z, grid.heightAt(x, z)),
  insideProperty: (x, z) => gen.insideProperty(x, z), canBuild: (x, z) => Math.hypot(x, z) < 140,
  depthAt: (x, y, z) => grid.heightAt(x, z) - y, undermines: () => null,
  sellPit: { x: LAYOUT.sellPit.x, y: grid.heightAt(LAYOUT.sellPit.x, LAYOUT.sellPit.z), z: LAYOUT.sellPit.z },
};
const s = newState(WORLD, 'Strategietest'); s.stats.stoneKg = 2; // (the bot does not pick up stones; without them the first tasks would never end)
const game = new Game(s, world), L = new Logistics(game, () => []);
const syncProperty = () => setPropertyLevel(['grund3', 'grund2', 'grund1'].reduce((lv, g, i) => lv || (s.gear.includes(g) ? 3 - i : 0), 0));   // Grundstücksgröße folgt den gekauften Erweiterungen (32 → 48 m)
const HANDMAX = +E.HANDMAX || 35;                                    // so tief gräbt der Bot von Hand (ohne Aufzug/Becherwerk)
const HX = +E.HX || 12, HZ = E.HZ !== undefined ? +E.HZ : 12;   // Trichter-Position (Standard: hintere Ecke; HZ=-12 nahe der Annahme)
const PIT = game.pit, P = () => game.s.placed;
const events = {}; game.on((e) => { if (e.type === 'goal') game.claim(e.goal.id); /* the player collects at once */ events[e.type] = (events[e.type] || 0) + 1; });
const failReasons = {}; const D = (cmd) => { const r = game.dispatch(cmd); if (r && r.ok === false) { const k = cmd.type + ':' + (r.reason || '?'); failReasons[k] = (failReasons[k] || 0) + 1; } return r; };
const log = (...a) => console.log(...a);

// ---------- Messung ----------
const T = { bot: 0, game: 0, n: 0 };
const ms = {};                                   // Meilensteine: Name -> Spielstunde
const mark = (k) => { if (!(k in ms)) { ms[k] = +(tSim / 3600).toFixed(2); if (E.LIVE) log(`  ★ ${ms[k]} h: ${k}`); } };
const rows = [], issues = []; let tSim = 0;
const sold = { lastT: 0, lastKg: 0, lastEarn: 0 };
const bad = (v, path, out) => { if (typeof v === 'number') { if (!Number.isFinite(v)) out.push(path); } else if (v && typeof v === 'object') for (const k in v) bad(v[k], path + '.' + k, out); };

// ---------- Bauen ----------
const stockKey = (item) => item;                 // Lagerschlüssel gleich Teile-Name (Band in Metern)
const need = (item, units) => {                  // fehlende Menge im Spielfeld-Laden kaufen (kostet echtes Geld)
  const it = PLACEABLES.find((x) => x.id === item); let guard = 0;
  while ((game.s.items[stockKey(item)] || 0) < units - 0.05 && guard++ < 400) { const r = game.dispatch({ type: 'buyItem', id: item }); if (!r.ok) return false; }
  return true;
};
const put = (item, x, z, o = {}) => {
  const units = (item === 'band' || item === 'steilband') ? (o.len || 2) : 1;
  if (!need(item, units)) return null;
  const r = D({ type: 'place', item, x, y: o.y ?? Y0, z, yaw: 0, ...o }); return r.ok ? r.p : null;
};
const beltTo = (A, B, stop = 0, type = 'band') => {
  const L0 = Math.hypot(B.x - A.x, B.z - A.z) - stop, yaw = Math.atan2(B.x - A.x, B.z - A.z), n = Math.max(1, Math.ceil(L0 / 8)), len = L0 / n, made = [];
  for (let i = 0; i < n; i++) { const c = len * (i + 0.5), p = put(type, A.x + Math.sin(yaw) * c, A.z + Math.cos(yaw) * c, { yaw, len: Math.round(len * 1000) / 1000 }); if (p) made.push(p); }
  return made;
};
const mast = (x, z) => { put('strommast', x, z); return put('verteiler', x, z, { m: 1 }); };
let plantN = 0;
function buildPlant(nGen, withRenew) {                // Kraftwerk bei (8,-12)
  if (!plantN) mast(8, -12);
  for (let i = plantN; i < nGen; i++) { const a = i / 8 * Math.PI * 2; const g = put('generator', 8 + Math.cos(a) * 3.2, -12 + Math.sin(a) * 3.2); if (g) g.fuel = 50; }
  plantN = Math.max(plantN, nGen);
  if (withRenew) { put('windrad', 11.2, -9.2); put('windrad', 4.8, -14.8); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; put('solar', 8 + Math.cos(a) * 1.8, -12 + Math.sin(a) * 1.8); } put('akku', 8, -9.2); put('akku', 8, -14.8); }
}
const money = () => game.s.money;
const can = (c) => money() >= c;
const priceOf = (id) => PLACEABLES.find((x) => x.id === id).price;
const built = {};                                    // Name -> Objekt
function buildHopper() {
  if (built.hopper) return;
  if (E.NURBAND) {   // ohne Trichter: Band beginnt am Grabepunkt, man gräbt direkt daneben aufs Band (Abstand ≤ 2 m)
    const n0 = P().length; beltTo({ x: HX, z: HZ }, PIT, 1.2); if (P().length === n0) return;
    built.hopper = { t: 'nurband', x: HX, y: Y0, z: HZ }; mark('nur Band zur Annahme (ohne Trichter)'); return;
  }
  const h = put('trichter', HX, HZ); if (!h) return; built.hopper = h; const o = ports(h).out; if (o) beltTo(o, PIT, 1.2); mark('trichter + Band zur Annahme'); }
function buildTbm() {
  if (built.tbm) return; if (!built.mast_tbm) { buildPlant(8, false); built.mast_tbm = mast(-13, 14); mast(6, -6); }
  const t = put('tbm', -18, 14); if (!t) return; built.tbm = t; beltTo(ports(t).out, PIT, 1.2); mark('TBM gebaut');
}
let baggerSeq = 0;
const BAG_Z = [-21, 21, 14, 7];                       // Ausgangslinien der Tunnelbagger (alle innerhalb des Grundstücks)
function buildBagger(slot = 0, len = 24, slope = -0.18) {
  const z = BAG_Z[slot]; if (!built.mast_bag) { buildPlant(Math.max(plantN, 4), false); mast(6, -6); built.mast_bag = true; }
  if (!built['mb' + slot]) { mast(8, z - 3); built['mb' + slot] = true; }
  const b = put('bagger', 5, z, { yaw: -Math.PI / 2 }); if (!b) return null;
  D({ type: 'baggerSet', index: P().indexOf(b), len, slope, band: true }); beltTo({ x: 5, z }, PIT, 1.2); baggerSeq++; mark('Bagger ' + baggerSeq + ' gebaut'); return b;
}
function buildSrad() {
  if (built.srad) return; if (!built.mast_sr) { buildPlant(Math.max(plantN, 4), false); mast(6, -6); built.mast_sr = true; }
  const r = put('srad_a', -6, -4, { yaw: Math.PI / 2 }); if (!r) return; built.srad = r; const o = ports(r).out; if (o) { beltTo(o, { x: 6, z: 6 }, 0); beltTo({ x: 6, z: 6 }, PIT, 1.2); } mark('Schaufelrad gebaut');
}
function buildPumpFan() { if (built.pump) return; mast(8, -12); if (put('pumpe', 10, -17)) built.pump = 1; if (put('luefter', 6, -17)) built.fan = 1; }

// ---------- Handarbeit ----------
const bot = { x: 16, z: 10, mode: 'shaft', depth: 0, dir: [1, 0], top: Y0, hits: 0, noDig: 0, tripUntil: 0, regenDelay: 0 };
const newShaft = () => { const Pp = LAYOUT.property; bot.x = 3 + rnd() * Math.max(2, Pp.x1 - 6); bot.z = -6 + rnd() * Math.max(4, Pp.z1 + 4); bot.mode = 'shaft'; bot.depth = 0; bot.top = grid.heightAt(bot.x, bot.z); bot.noDig = 0; bot.hits = 0; };
newShaft();
const finds = { n: 0, eur: 0 };
let hand = { hits: 0, kg: 0, trips: 0, tripKg: 0 }, digFail = {};
const TRIP_S = 45;
// Behälter wie ein Spieler: Eimer in der Hand; Schubkarre neben die Grube stellen (steht nicht in der Hand, sonst geht Graben nicht);
// sobald ein Trichter steht, alles aus dem Weg räumen, damit direkt in den Trichter gegraben wird
const sortedConts = () => game.s.conts.filter((c) => c.id !== 'haende').sort((a, b) => game.capOf(b) - game.capOf(a));
function layoutConts() {
  const st = game.s, cs = sortedConts(); if (!cs.length) return;
  if (built.hopper) { for (const c of cs) { if (st.held === c.uid) D({ type: 'dropCont', x: 40, y: Y0, z: 40 }); Object.assign(c, { where: 'world', x: 40, y: Y0, z: 40 }); } return; }
  const best = cs[0];
  if (best.where === 'belt') { const h = game.held(); if (h) h.where = 'belt'; best.where = 'hand'; st.held = best.uid; }   // (neu gekauft, während die volle Dose in der Hand war)
  if (game.isBarrow(best)) {
    for (const c of cs) { if (st.held === c.uid) D({ type: 'dropCont', x: bot.x + 0.6, y: bot.top, z: bot.z }); if (c === best) Object.assign(c, { where: 'world', x: bot.x + 0.6, y: bot.top - bot.depth, z: bot.z }); else Object.assign(c, { where: 'world', x: 40, y: Y0, z: 40 }); }
  } else if (st.held !== best.uid) { for (const c of cs) if (c !== best) Object.assign(c, { where: 'world', x: 40, y: Y0, z: 40 }); if (st.held) D({ type: 'dropCont', x: 40, y: Y0, z: 40 }); D({ type: 'takeCont', uid: best.uid, drop: { x: 40, y: Y0, z: 40 } }); }
}                                   // Weg zum Verkäufer und zurück
// Seit 0.5.206: Fels ab Härte 3 wird nur gelöst (Haufen), danach mit Schaufel/Händen aufgenommen. Der Bot arbeitet in Runden wie ein Spieler:
// mehrmals lösen, bis am Arbeitsplatz BATCH kg Haufen liegen, dann auf die beste Schaufel wechseln und aufnehmen, dann zurückwechseln.
// Jeder Werkzeugwechsel kostet SWITCH Sekunden (Tasten 1-9). Danach sieht man, wie viel länger harter Fels dadurch dauert.
const SWITCH = E.SWITCH !== undefined ? +E.SWITCH : 0.8, BATCH = +E.BATCH || 40;
hand.looseHits = 0; hand.looseKg = 0; hand.scoopHits = 0; hand.scoopKg = 0; hand.switches = 0;
const ownedTools = () => TOOLS.filter((t) => game.s.tools.includes(t.id));
const bestFor = (pred) => ownedTools().filter(pred).sort((a, b) => b.kg - a.kg)[0];
function equipBest(tool) { if (tool && game.s.tool !== tool.id) { if (!D({ type: 'equip', id: tool.id }).ok) D({ type: 'packTool', id: tool.id }); hand.switches++; bot.tripUntil = tSim + SWITCH; return true; } return false; }
function handDig(dt) {
  const st = game.s;
  bot.regenDelay -= dt; if (bot.regenDelay <= 0) st.stamina = Math.min(game.maxStamina(), st.stamina + (+E.REGEN || game.staminaRegen()) * dt);   // wie im Spiel: erst nach 0,8 s Pause
  game.player.x = 30; game.player.y = Y0; game.player.z = 20;
  if (tSim < bot.tripUntil || game.digCooldown > 0) return;
  layoutConts();
  const h = built.hopper; let px, py, pz; if (h) { px = h.x; py = h.y; pz = h.z; }
  const barrowStage = !h && sortedConts().length && game.isBarrow(sortedConts()[0]);
  if (barrowStage && bot.mode === 'shaft' && bot.depth > 2.3) newShaft();
  let x = bot.x, z = bot.z, y;
  if (bot.mode === 'shaft') y = bot.top - bot.depth - 0.3; else { x += bot.dir[0] * bot.hits * 1.3; z += bot.dir[1] * bot.hits * 1.3; y = bot.top - bot.depth - 0.3; }
  if (!world.insideProperty(x, z) || (x > -15 && x < 3 && z > -16 && z < 4) || (x < -12 && z > 8) || (x > 3 && x < 14 && z < -2 && z > -26) || (Math.hypot(x - HX, z - HZ) < 1.6)) { newShaft(); return; }
  if (Y0 - y > HANDMAX) { if (bot.mode === 'shaft') { bot.mode = 'gallery'; bot.hits = 0; bot.dir = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); bot.depth -= 1.1; } else newShaft(); return; }
  if (barrowStage) { const b = sortedConts()[0]; if (game.capOf(b) - game.loadOf(b.load) < 0.05) { const q = D({ type: 'sell', near: [b.uid] }); if (q.ok) { hand.trips++; hand.tripKg += q.kg; bot.tripUntil = tSim + TRIP_S; } return; } }   // (eine volle Karre nimmt nichts mehr an, das Graben geht trotzdem weiter)
  // --- Haufen am Arbeitsplatz aufnehmen? ---
  const near = st.heaps.filter((q) => Math.hypot(q.x - x, q.z - z, (q.y - y) * 0.7) < 6);
  const nearKg = near.reduce((a, q) => a + Object.values(q.load).reduce((u, v) => u + v, 0), 0);
  const need = MATERIALS[world.materialAt(x, y, z)].hardness;
  if (near.length && (bot.scoop || nearKg >= BATCH)) bot.scoop = true; else bot.scoop = false;
  if (bot.scoop) {
    if (equipBest(bestFor((t) => t.sucks) || bestFor((t) => toolScoops(t)))) return;
    const q = near.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    const r = game.dispatch({ type: 'dig', heap: q.id, x: q.x, y: q.y + 0.2, z: q.z, ...(h ? { px, py, pz } : sortedConts().length && game.isBarrow(sortedConts()[0]) ? { px: bot.x, py: bot.top - bot.depth, pz: bot.z } : {}) });
    if (r.ok) { hand.scoopHits++; hand.scoopKg += r.kg; if (game.tool().stamina > 0) bot.regenDelay = 0.8; return; }
    digFail[r.reason] = (digFail[r.reason] || 0) + 1;
    if (r.reason === 'full' || r.reason === 'needCont') { if (!h) { const qq = D({ type: 'sell', near: game.s.conts.map((c) => c.uid) }); if (qq.ok) { hand.trips++; hand.tripKg += qq.kg; bot.tripUntil = tSim + TRIP_S; } } return; }
    return;
  }
  // --- sonst graben bzw. lösen mit dem besten Werkzeug, das dieses Material schafft ---
  if (equipBest(bestFor((t) => t.hard >= need))) return;
  const r = game.dispatch({ type: 'dig', x, y, z, ...(h ? { px, py, pz } : sortedConts().length && game.isBarrow(sortedConts()[0]) ? { px: bot.x, py: bot.top - bot.depth, pz: bot.z } : {}) });
  if (r.ok && r.find && E.FUNDE !== '0') { const q = game.dispatch({ type: 'pickFinds', x: r.find.x, y: r.find.y, z: r.find.z }); if (q.ok) { bot.tripUntil = tSim + 1.2; finds.n += q.coins.length + q.things.length; finds.eur += [...q.coins, ...q.things].reduce((u, k) => u + FUNDE[k].v, 0); } }   // (bending down for a find takes a moment)
  if (r.ok) { hand.hits++; hand.kg += r.kg; if (r.loose) { hand.looseHits++; hand.looseKg += r.kg; } bot.noDig = 0; if (game.tool().stamina > 0) bot.regenDelay = 0.8; if (bot.mode === 'shaft') bot.depth += 1.1; else bot.hits++; return; }
  digFail[r.reason] = (digFail[r.reason] || 0) + 1;
  if (r.reason === 'full' || r.reason === 'needCont') { if (!h) { const q = D({ type: 'sell', near: game.s.conts.map((c) => c.uid) }); if (q.ok) { hand.trips++; hand.tripKg += q.kg; bot.tripUntil = tSim + TRIP_S; } } return; }
  if (r.reason === 'tired' || r.reason === 'cooldown' || r.reason === 'lowPower') return;
  if (r.reason === 'noPower') { return; }
  if (['tooHard', 'bedrock', 'underwater'].includes(r.reason)) { if (bot.mode === 'shaft' && bot.depth > 8) { bot.mode = 'gallery'; bot.hits = 0; bot.dir = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); bot.depth -= 1.1; } else newShaft(); }
  else if (++bot.noDig > 5) newShaft();
  if (bot.mode === 'gallery' && bot.hits > 14) { bot.mode = 'shaft'; bot.hits = 0; bot.x = x; bot.z = z; }
}
// ---------- Einkaufen ----------
let buyT = 0;
const bought = [];
// skills (0.5.353): always the cheapest useful level it can pay
function learn() { const st = game.s; for (;;) { const L = ['kraft', 'ausdauer', 'grabtempo', 'handel', 'erzgespuer', 'tragkraft', 'laufen', 'karre', 'technik', 'auftraege'].map((id) => SKILLS.find((k) => k.id === id)).filter((k) => (st.skills[k.id] || 0) < k.max).sort((a, b) => a.cost[st.skills[a.id] || 0] - b.cost[st.skills[b.id] || 0]); if (!L.length || !D({ type: 'learn', id: L[0].id }).ok) return; } }
function shop(dt, allowMachines) {
  buyT -= dt; if (buyT > 0) return; buyT = 20; syncProperty();
  const st = game.s; if (!game.isOpen()) return;
  const cur = TOOLS.find((t) => t.id === st.tool), cand = [];
  for (const t of TOOLS) if (!st.tools.includes(t.id) && t.kg > cur.kg) cand.push([t.price, { type: 'buyTool', id: t.id }, 'Werkzeug ' + t.id]);
  learn();
  for (const g of GEAR) if (!st.gear.includes(g.id) && ['taschenlampe', 'grund1', 'grund2', 'grund3', 'band2', 'band3'].includes(g.id) && !(g.requires && !st.gear.includes(g.requires))) cand.push([g.price, { type: 'buyGear', id: g.id }, 'Ausrüstung ' + g.id]);
  for (const t of TOOLS) if (st.tools.includes(t.id) && t.id === st.tool && game.toolLvl(t.id) < TOOL_UP.max) cand.push([toolUpPrice(t, game.toolLvl(t.id)), { type: 'buyToolUp', id: t.id }, 'Werkzeug-Upgrade ' + t.id]);
  for (const c of CONTAINERS) if (c.price > 0 && (c.id !== 'eimer_klein' || !sortedConts().some((q) => q.id !== 'eimer_start')) && !st.containers.includes(c.id) && (!sortedConts().length || c.cap > game.capOf(sortedConts()[0])) && !built.hopper) cand.push([c.price, { type: 'buyContainer', id: c.id }, 'Behälter ' + c.id]);
  if (E.SAUGER) for (const id of ['sauger', 'sauger_industrie']) { const t = TOOLS.find((q) => q.id === id); if (!st.tools.includes(id) && built.hopper && built.gen1 && st.money >= t.price * 1.3 && (id === 'sauger' || st.tools.includes('sauger'))) { const r = D({ type: 'buyTool', id }); if (r.ok) { bought.push([+(tSim / 3600).toFixed(2), 'Werkzeug ' + id, t.price]); mark('Werkzeug ' + id); } } }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [price, cmd, name] of cand) {
    if (price > st.money * 0.6) break;
    if (E.SPAREN && !built.hopper && price > 30 && st.money - price < +E.SPAREN) continue;   // erst auf Trichter + Band sparen
    // Starkstrom-Werkzeuge brauchen ein Aggregat in der Nähe des Trichters
    if (cmd.type === 'buyTool' && TOOLS.find((t) => t.id === cmd.id).power && !(built.gen1)) { if (st.money < price + priceOf('generator') + 200) continue; }
    const r = D(cmd); if (r.ok) {
      bought.push([+(tSim / 3600).toFixed(2), name, price]); mark(name);
      if (cmd.type === 'buyTool') { D({ type: 'equip', id: [...st.tools].sort((a, b) => TOOLS.find((q) => q.id === b).kg - TOOLS.find((q) => q.id === a).kg)[0] }); if (TOOLS.find((t) => t.id === cmd.id).power) ensureToolGen(); }
    }
  }
}
function ensureToolGen() { if (built.gen1) return; const g = put('generator', 14, 12); if (g) { g.fuel = 50; built.gen1 = g; mast(13, 10); mark('Generator für Werkzeug'); } }
let refT = 0, refuels = 0;
function fuel(dt) { refT -= dt; if (refT > 0) return; refT = 120; game.s.placed.forEach((p, i) => { if (p.t === 'generator' && (p.fuel || 0) < 15) { (game.held() ? game.held().load : game.s.carry).kohle = 50; if (D({ type: 'refuel', index: i }).ok) refuels++; } }); delete game.s.carry.kohle; }
function machinesOn() {
  game.s.placed.forEach((p, i) => {
    if (p.t === 'tbm' && !p.on && p.state !== 'core') D({ type: 'tbmToggle', index: i });
    if (p.t === 'srad_a' && !p.on && !['done', 'hard'].includes(p.state)) D({ type: 'sradToggle', index: i });
    if (p.t === 'bagger' && !p.on && (p.u || 0) < 1e-6) D({ type: 'baggerToggle', index: i });
  });
}

// ---------- Profile ----------
let doFuel = true, doHand = true, doShop = true, machinesPolicy = () => {};
const baggerPass = []; let bagUnitKg = 0;
function rebuildBaggers(slots, len = 24) {          // fertige Bagger einsammeln und für den nächsten Durchgang neu aufstellen
  for (const p of P().filter((q) => q.t === 'bagger' && !q.on && q.state === 'done')) {
    const slot = BAG_Z.findIndex((z) => Math.abs(z - p.z) < 0.5); baggerPass.push({ t: +(tSim / 3600).toFixed(2), slot, u: p.u });
    for (let j = P().length - 1; j >= 0; j--) if (P()[j].bg === p.id) D({ type: 'unplace', index: j });
    D({ type: 'unplace', index: P().indexOf(p) }); built['b' + slot] = null;
    const nb = put('bagger', 5, p.z, { yaw: -Math.PI / 2 }); if (nb) { D({ type: 'baggerSet', index: P().indexOf(nb), len, slope: -0.18, band: true }); }
  }
}
if (PROFIL === 'anfang' || PROFIL === 'nurhand') {
  const withMachines = PROFIL === 'anfang';
  machinesPolicy = () => {
    if (!can(+E.HOPPER_AT || 1500)) return;
    if (!built.hopper && can(+E.HOPPER_AT || (priceOf('trichter') + 30 * 32 + 300))) buildHopper();
    if (!withMachines) return;
    const depth = game.s.stats.maxDepth || 0;
    if (depth > 240 && !built.pump && can(priceOf('pumpe') + priceOf('luefter') + 4000)) buildPumpFan();
    if (!built.bagger1 && can(60000 + 40000)) { if (buildBagger(0)) built.bagger1 = 1; }
    if (built.bagger1 && !built.srad && can(90000 + 100000)) buildSrad();
    if (built.srad && !built.bagger2 && can(60000 + 60000)) { if (buildBagger(1)) built.bagger2 = 1; }
    if (!built.tbm && can(3000000 + 700000)) buildTbm();
    rebuildBaggers();
  };
} else if (PROFIL === 'tbm') {
  s.money = 4500000; s.stats.maxDepth = 150; s.gear.push('grund1', 'grund2', 'grund3'); syncProperty(); doHand = false; doShop = false; machinesPolicy = () => { buildTbm(); };
} else if (PROFIL === 'baggerfarm') {
  s.money = 400000; doHand = false; doShop = false; s.gear.push('band4', 'grund1', 'grund2', 'grund3'); syncProperty(); machinesPolicy = () => { if (!built.init) { built.init = 1; buildPlant(6, false); for (let k = 0; k < 3; k++) buildBagger(k); } rebuildBaggers(); };
} else if (PROFIL === 'bagger_tief') {
  s.money = 1000000; doHand = false; doShop = false; s.gear.push('band4', 'grund1', 'grund2', 'grund3'); syncProperty();
  let seg = 0, cur = null;
  machinesPolicy = () => {
    if (!built.init) { built.init = 1; buildPlant(6, false); mast(6, -6); mast(8, -24); mast(20, -24); cur = put('bagger', 22, -21, { yaw: -Math.PI / 2 }); if (cur) { D({ type: 'baggerSet', index: P().indexOf(cur), len: 200, slope: -0.4, band: true }); beltTo({ x: 22, z: -21 }, PIT, 1.2); seg = 1; mark('Bagger-Abstieg: Stollen 1'); } return; }
    // jeder Stollen: 200 m, Gefälle 0,4 -> 80 m tiefer; hier nur der erste Abschnitt gemessen (Kette siehe Bericht)
    if (cur && cur.state === 'done' && seg < 2) { seg = 2; mark('Bagger-Abstieg: Stollen 1 fertig'); }
  };
} else if (PROFIL === 'srad') {
  s.money = 400000; doHand = false; doShop = false; s.gear.push('grund1', 'grund2', 'grund3'); syncProperty(); machinesPolicy = () => { buildSrad(); };
} else if (PROFIL === 'leerlauf') {
  s.money = 600000; doHand = false; doShop = false; doFuel = false; s.gear.push('grund1', 'grund2', 'grund3'); syncProperty();
  machinesPolicy = () => { if (!built.init) { built.init = 1; buildPlant(6, true); mast(6, -6); buildPumpFan(); buildSrad(); buildBagger(0); built.mast_tbm = mast(-13, 14); } };
} else { console.error('unbekanntes Profil ' + PROFIL); process.exit(2); }

// ---------- Messreihen ----------
let hourMark = 3600, lastSample = null, nextMach = 0, nextCheck = 300, machT = 0;
function sample() {
  const st = game.s, tb = st.placed.find((p) => p.t === 'tbm'), sr = st.placed.find((p) => p.t === 'srad_a'), bg = st.placed.filter((p) => p.t === 'bagger');
  const gens = st.placed.filter((p) => p.t === 'generator'), fuelAvg = gens.length ? gens.reduce((a, g) => a + (g.fuel || 0), 0) / gens.length : null;
  const grids = game.power.grids.map((g) => [Math.round(g.cap), Math.round(g.last)]);
  const dEarn = st.stats.earned - (lastSample ? lastSample.earned : 0);
  const row = { h: +(tSim / 3600).toFixed(2), day: st.day, money: Math.round(st.money), earned: Math.round(st.stats.earned), earnedPerH: Math.round(dEarn), soldKg: Math.round(st.stats.soldKg), dugKg: Math.round(st.stats.dugKg),
    maxDepth: Math.round(st.stats.maxDepth || 0), tool: st.tool, placed: st.placed.length, tbm: tb ? Math.round(Y0 - tb.y) + '/' + tb.state : '-', srad: sr ? sr.lay + '/' + sr.state : '-', bagger: bg.map((b) => (b.u || 0).toFixed(0) + '/' + b.state).join(','),
    gens: gens.length, fuelAvg: fuelAvg === null ? null : +fuelAvg.toFixed(1), grid: grids.slice(0, 2).join('|'), usGame: +(T.game / Math.max(1, T.n) * 1000).toFixed(1), usBot: +(T.bot / Math.max(1, T.n) * 1000).toFixed(1) };
  rows.push(row); lastSample = { earned: st.stats.earned }; T.game = T.bot = T.n = 0;
  if (E.LIVE) log(`  [${row.h} h] Geld ${row.money} · +${row.earnedPerH}/h · Tiefe ${row.maxDepth} m · ${row.tool} · TBM ${row.tbm} · SR ${row.srad} · Bagger ${row.bagger} · Teile ${row.placed} · Strom ${row.grid} · Tank Ø ${row.fuelAvg}`);
}
const thresholds = [[1e2, '100 € Geld'], [1e3, '1.000 € Geld'], [1e4, '10.000 € Geld'], [1e5, '100.000 € Geld'], [1e6, '1 Mio. € Geld'], [1e7, '10 Mio. € Geld'], [1e8, '100 Mio. € Geld']];
const depthMarks = [[5, '5 m tief'], [12, '12 m tief'], [35, '35 m tief'], [80, '80 m tief (Kohle)'], [150, '150 m tief'], [250, '250 m tief'], [450, '450 m tief'], [1000, '1000 m tief'], [2000, '2000 m tief'], [3000, 'Erdkern erreicht']];
const total = HOURS * 3600, wall0 = now(); let lastLog = wall0;
log(`Strategie „${PROFIL}“: ${HOURS} Spielstunden (${(total / REAL_SECONDS_PER_DAY).toFixed(1)} Tage), Schritt ${DT} s, Zufall ${SEED}`);
for (tSim = 0; tSim < total; tSim += DT) {
  let t0 = now();
  if (doHand) handDig(DT);
  if (doShop) shop(DT, true);
  if (doFuel) fuel(DT);
  machT -= DT; if (machT <= 0) { machT = 15; machinesPolicy(); machinesOn(); }
  T.bot += now() - t0; t0 = now();
  game.tick(DT); game.powerTick(DT); L.tick(DT); game.tbmTick(DT); game.baggerTick(DT); game.sradTick(DT);
  const hz = game.hazardTick(DT, 30, Y0, 20, 0); if (!Number.isFinite(hz.dmg + hz.air + hz.temp)) issues.push('Gefahren-Werte ungültig');
  if (tSim % 30 < DT) game.achCheck();
  T.game += now() - t0; T.n++;
  // Spielergebnisse
  if (Math.floor(tSim * 10) % 100 === 0) {
    for (const [v, k] of thresholds) if (game.s.money >= v) mark(k);
    const dp = game.s.stats.maxDepth || 0; for (const [v, k] of depthMarks) if (dp >= v) mark(k);
    if (game.s.stats.earned > 0) mark('erste Einnahme');
    for (let g = 0; g < game.s.goal; g++) mark('Ziel ' + g + ' erfüllt');
  }
  if (tSim >= hourMark) { hourMark += 3600; sample(); }
  if (tSim >= nextCheck) { nextCheck += 300; const out = []; bad(game.s, 's', out); if (out.length) issues.push('kaputte Zahl ' + out[0]); if (!(game.s.money >= -0.01)) issues.push('Geld negativ ' + game.s.money); }
  if (now() - lastLog > 20000) { lastLog = now(); log(`  … ${(tSim / 3600).toFixed(1)} h von ${HOURS} h, ${((now() - wall0) / 1000).toFixed(0)} s gerechnet, Geld ${Math.round(game.s.money)}, Tiefe ${Math.round(game.s.stats.maxDepth || 0)} m`); }
}
sample();
const wall = (now() - wall0) / 1000, st = game.s;
log(`\nLauf beendet: ${wall.toFixed(0)} s gerechnet (${(total / wall).toFixed(0)}× schneller als Echtzeit)\n`);
check(issues.length === 0, 'keine kaputten Zahlen / kein negatives Geld' + (issues.length ? ': ' + [...new Set(issues)].slice(0, 4).join(' | ') : ''));
const nan = []; bad(game.s, 's', nan); check(nan.length === 0, 'Spielstand am Ende ohne kaputte Zahlen');
log(`Funde aufgehoben: ${finds.n} Stück, ${finds.eur.toFixed(2)} €`); log('Meilensteine (Spielstunde):'); for (const [k, v] of Object.entries(ms).sort((a, b) => a[1] - b[1])) log(`  ${String(v).padStart(6)} h  ${k}`);
if (bought.length) { log('Käufe:'); for (const b of bought) log(`  ${String(b[0]).padStart(6)} h  ${b[1]} (${b[2]} €)`); }
log('\nMessreihe je Spielstunde:'); log('  h     Tag  Geld        +/h         verk.kg    Tiefe  Werkzeug         TBM        SR        Bagger                Teile Strom     Tank  µs/Tick');
for (const r of rows) log(`  ${String(r.h).padEnd(5)} ${String(r.day).padEnd(4)} ${String(r.money).padEnd(11)} ${String(r.earnedPerH).padEnd(11)} ${String(r.soldKg).padEnd(10)} ${String(r.maxDepth).padEnd(6)} ${String(r.tool).padEnd(16)} ${String(r.tbm).padEnd(10)} ${String(r.srad).padEnd(9)} ${String(r.bagger).padEnd(21)} ${String(r.placed).padEnd(5)} ${String(r.grid).padEnd(9)} ${String(r.fuelAvg).padEnd(5)} ${r.usGame}`);
log(`\nHandarbeit: ${hand.hits} Schläge, ${Math.round(hand.kg)} kg gegraben, ${hand.trips} Verkaufswege (${Math.round(hand.tripKg)} kg); abgelehnt: ` + Object.entries(digFail).map(([k, v]) => k + ' ' + v).join(', '));
log(`Lösen/Aufnehmen: ${hand.looseHits} Löse-Schläge (${Math.round(hand.looseKg)} kg), ${hand.scoopHits} Aufnahme-Schläge (${Math.round(hand.scoopKg)} kg), ${hand.switches} Werkzeugwechsel, liegengebliebene Haufen ${Math.round(st.heaps.reduce((a, q) => a + Object.values(q.load).reduce((u, v) => u + v, 0), 0))} kg in ${st.heaps.length} Haufen`);
log('Fehlschläge bei Befehlen (Top): ' + Object.entries(failReasons).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + v).join(', '));
log('Ereignisse: ' + Object.entries(events).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ' ' + v).join(', '));
if (baggerPass.length) log('Bagger-Durchgänge: ' + baggerPass.length);
const states = {}; for (const p of st.placed) if (p.state) states[p.t + ':' + p.state] = (states[p.t + ':' + p.state] || 0) + 1; log('Maschinenzustände am Ende: ' + JSON.stringify(states));
log(`Aufgetankt ${refuels}× · Erfolge ${Object.keys(st.meta.ach).length} · Fundstücke ${Object.keys(st.meta.finds).length} · Ziel-Schritt ${st.goal} · Geld ${Math.round(st.money)} € · Einnahmen ${Math.round(st.stats.earned)} €`);
if (OUT) writeFileSync(OUT, JSON.stringify({ profil: PROFIL, params: { HOURS, DT, SEED, WORLD }, wall, milestones: ms, bought, rows, hand, digFail, failReasons, events, issues, baggerPass, states }, null, 1));
done();
