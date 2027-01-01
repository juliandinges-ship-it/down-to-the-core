// Spielstile am Anfang: ein Spieler aus Fleisch und Blut, so gut es geht. Mit echten Wegen, Blicken, Pausen und der echten Spiellogik.
// Aufruf: STIL=neuling MIN=120 WORLD=7 node tests/langzeit/stile.mjs     (Stile siehe STILE; LIVE=1 zeigt jeden Kauf)
import { makeGenerator, LAYOUT, setPropertyLevel } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { TOOLS, CONTAINERS, SKILLS, MATERIALS, PLACEABLES, TOOL_UP, toolUpPrice, toolScoops } from '../../src/data/catalog.js';
import { FUNDE } from '../../src/data/funde.js';
const E = process.env, WORLD = +E.WORLD || 7, MIN = +E.MIN || 120;
let rs = (WORLD * 7919) >>> 0; const rnd = () => ((rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296); Math.random = rnd;
const LADDER = ['loeffel', 'kinderschaufel', 'gartenschaufel', 'schaufel', 'spaten', 'spitzhacke'], BINS = ['eimer_klein', 'eimer_gross', 'schubkarre', 'schubkarre_m'];
export const STILE = {
  neuling: { gift: 'eimer', R: 2.4, deep: 6, stones: 1, finds: 1, claim: 1, buy: 'billig', learn: ['kraft', 'ausdauer', 'tragkraft', 'grabtempo'] },
  sammler: { gift: 'rat', R: 4, deep: 0.95, stones: 1, finds: 1, claim: 1, buy: 'billig', learn: ['fund', 'tragkraft', 'kraft', 'ausdauer'] },
  tief: { gift: 'schaufel', R: 1.3, deep: 60, stones: 0, finds: 1, claim: 1, buy: 'werkzeug', learn: ['kraft', 'grabtempo', 'ausdauer'] },
  sparer: { gift: 'eimer', R: 2.4, deep: 6, stones: 1, finds: 1, claim: 1, buy: 'sparen', learn: ['handel', 'kraft', 'ausdauer'] },
  ausbauer: { gift: 'schaufel', R: 2.4, deep: 6, stones: 1, finds: 1, claim: 1, buy: 'ausbau', learn: ['grabtempo', 'kraft', 'ausdauer'] },
  ohnetablet: { gift: null, R: 2.4, deep: 6, stones: 1, finds: 1, claim: 0, buy: 'billig', learn: [] },
  ungeduldig: { gift: 'eimer', R: 2.4, deep: 6, stones: 0, finds: 0, claim: 1, buy: 'billig', learn: ['kraft'] },
  laeufer: { gift: 'rat', R: 2.4, deep: 6, stones: 1, finds: 1, claim: 1, buy: 'billig', learn: ['laufen', 'karre', 'kraft'] },
  lore: { gift: 'eimer', R: 2.4, deep: 6, stones: 1, finds: 1, claim: 1, buy: 'billig', lore: 1, learn: ['kraft', 'loren', 'laufen'] },
  nurdose: { gift: null, R: 2.4, deep: 0.5, stones: 1, finds: 1, claim: 0, buy: 'nichts', learn: [] },
};
const name = E.STIL || 'neuling', P = { ...STILE[name], ...(E.GIFT !== undefined ? { gift: E.GIFT || null } : {}) };
const gen = makeGenerator(WORLD), grid = new VoxelGrid(gen), floor = (x, y, z) => { const r = grid.raycast(x, y + 0.5, z, 0, -1, 0, 120, 0.1); return r ? (r.t > 0 ? r.y : null) : y; };
const world = { dig: (x, y, z, R, a) => !!grid.dig(x, y, z, R, a), floorY: floor, materialAt: (x, y, z) => gen.materialAt(x, y, z, grid.heightAt(x, z)), insideProperty: (x, z) => gen.insideProperty(x, z), canBuild: () => true, depthAt: (x, y, z) => grid.heightAt(x, z) - y, undermines: () => null, solidAt: (x, y, z) => grid.solid(x, y, z) };
const s = newState(WORLD, name), g = new Game(s, world); setPropertyLevel(0);
const D = (type, o = {}) => { const r = g.dispatch({ type, ...o }); if (r && r.ok === false && r.reason !== 'cooldown') fails[type + ':' + r.reason] = (fails[type + ':' + r.reason] || 0) + 1; return r; };
const fails = {}, ms = {}, got = { erde: 0, steine: 0, funde: 0, lohn: 0 }, T = { graben: 0, warten: 0, gehen: 0, aufheben: 0, laden: 0 }, curve = []; let t = 0, trips = 0, hits = 0, idle = 0;
const mark = (k) => { if (!(k in ms)) { ms[k] = +(t / 60).toFixed(1); if (E.LIVE) console.log(`  ${ms[k]} min: ${k} (${s.money.toFixed(2)} €)`); } };
g.on((e) => { if (e.type === 'ach' && e.money) got.lohn += e.money; });
function pass(sec, what, rest = true) { T[what] += sec; for (let q = sec; q > 1e-6; q -= 0.1) { const d = Math.min(0.1, q); g.tick(d); t += d; if (rest) s.stamina = Math.min(g.maxStamina(), s.stamina + g.staminaRegen() * d); } while (curve.length < Math.floor(t / 600)) curve.push(Math.round(s.stats.earned)); }
const own = (id) => s.tools.includes(id), bins = () => s.conts.filter((c) => c.id !== 'kohlesack').sort((a, b) => g.capOf(b) - g.capOf(a)), big = () => bins()[0], T_ = (id) => TOOLS.find((q) => q.id === id), C_ = (id) => CONTAINERS.find((q) => q.id === id);
let pit = null, pits = 0; const SPOTS = []; for (let z = 4; z >= -12; z -= 5.5) for (let x = 14; x >= -12; x -= 5.5) SPOTS.push([x, z]);
function newPit() { for (; pits < SPOTS.length * 3; pits++) { const q = SPOTS[pits % SPOTS.length], k = Math.floor(pits / SPOTS.length); const x = q[0] + k * 1.7, z = q[1] + k * 1.7; if ([[0, 0], [P.R, 0], [-P.R, 0], [0, P.R], [0, -P.R]].every(([a, b]) => gen.insideProperty(x + a, z + b))) { pits++; pit = { x, z, top: grid.heightAt(x, z), n: 0, out: null }; return; } } mark('kein Platz mehr'); pit = null; }
newPit();
const py = () => floor(pit.x, pit.top + 1, pit.z) ?? pit.top;
const walk = (d) => pass(d / (g.holdingBarrow() ? 4 * g.barrowSpeed() : g.canRun() ? 5.6 : 4) / g.speedMul() + 2 + Math.max(0, pit.top - py()) * 0.8, 'gehen');
const ready = (c) => { const h = g.held(); if (g.isBarrow(c)) { if (h && !g.isBarrow(h)) { const k = s.slots.findIndex((q) => q && q.c === h.uid); if (k >= 0) D('slot', { i: k }); } c.x = pit.x + 0.8; c.z = pit.z; c.y = py(); } else if (!h) { const k = s.slots.findIndex((q) => q && q.c === c.uid); if (k >= 0) D('slot', { i: k }); else D('takeCont', { uid: c.uid, drop: { x: pit.x, y: py(), z: pit.z } }); } };
function claim() { if (!P.claim) return; for (const id of [...s.goalClaim]) { const m = s.money; g.claim(id); got.lohn += s.money - m; pass(1.5, 'laden'); } for (let n = 0; n < 9; n++) { const id = P.learn.map((q) => SKILLS.find((k) => k.id === q)).filter((k) => k && (s.skills[k.id] || 0) < k.max && k.cost[s.skills[k.id] || 0] <= s.sp)[0]; if (!id) break; if (!D('learn', { id: id.id }).ok) break; pass(3, 'laden'); } }
function wish() {
  const tools = LADDER.filter((id) => !own(id) && T_(id).kg > Math.max(...s.tools.filter((q) => q !== 'spitzhacke').map((q) => T_(q).kg)) || id === 'spitzhacke' && !own(id) && own('schaufel')), conts = BINS.filter((id) => C_(id).cap > g.capOf(big())), up = s.tools.filter((id) => id !== 'haende' && id === best().id && g.toolLvl(id) < TOOL_UP.max).map((id) => [toolUpPrice(T_(id), g.toolLvl(id)), 'buyToolUp', id]);
  const L = [...tools.map((id) => [T_(id).price, 'buyTool', id]), ...conts.map((id) => [C_(id).price, 'buyContainer', id])].sort((a, b) => a[0] - b[0]);
  if (P.buy === 'nichts') return []; if (P.buy === 'billig') return L; if (P.buy === 'werkzeug') return L.filter((q) => q[1] === 'buyTool' || q[0] < 20); if (P.buy === 'ausbau') return [...up, ...L].sort((a, b) => a[0] - b[0]);
  const plan = ['schubkarre', 'schaufel', 'spaten', 'spitzhacke', 'schubkarre_m'].filter((id) => L.some((q) => q[2] === id)); return L.filter((q) => q[2] === plan[0]);
}
function shop() { if (!g.isOpen()) return; let went = false; for (let n = 0; n < 6; n++) { const w = wish()[0]; if (!w || w[0] > s.money) break; if (!went) { walk(20); went = true; } pass(7, 'laden'); if (!D(w[1], { id: w[2], deliver: { x: 29, y: 0, z: 17 } }).ok) break; mark(w[1] === 'buyToolUp' ? 'Ausbau ' + w[2] : w[2]); tidy(w[2]); } }
// fünf Plätze: was man nicht mehr braucht, kommt an die Wand, die Dose und kleine Eimer bleiben stehen
function tidy(id) {
  const keep = new Set([best().id, 'haende', own('spitzhacke') && 'spitzhacke', ...(own('spitzhacke') ? [s.tools.map(T_).filter((q) => q.hard <= 2).sort((a, b) => b.kg - a.kg)[0].id] : [])]);
  if (s.chest.includes(id) || s.slots.every(Boolean)) { mark('Inventar voll'); if (!P.pile) P.pile = 0; P.pile++; }
  for (const q of s.slots.filter((v) => v && v.t && !keep.has(v.t))) { D('storeTool', { id: q.t }); pass(1.5, 'laden'); }
  const B = bins(); for (const c of B.slice(g.isBarrow(B[0]) ? 2 : 1)) if (c.where !== 'world') { c.where = 'world'; c.x = 40; c.y = 0; c.z = 40; if (s.held === c.uid) s.held = null; pass(1.5, 'laden'); }
  s.conts = s.conts.filter((c) => c.x !== 40); 
  for (const k of keep) if (s.chest.includes(k)) { D('packTool', { id: k }); pass(1.5, 'laden'); }
}
// Lore auf geradem Gleis bis zur Annahme: Preis wie im Spiel, geschoben mit 3 m/s, neben ihr gegraben fällt alles hinein
let cart = null; const price = (id) => PLACEABLES.find((q) => q.id === id).price;
function rails() { if (!P.lore || cart || !own('spaten')) return; const c = price('lore') + Math.ceil(dist()) * price('gleis'); if (s.money < c) return; s.money -= c; cart = { t: 'lore', x: pit.x + 1, y: py(), z: pit.z, yaw: 0, load: {} }; s.placed.push(cart); pass(90, 'laden'); mark('Lore und Gleis'); }
function haul() { const w = dist(); pass(w / (3 * g.speedMul() * g.cartMul()) + 4, 'gehen'); cart.x = LAYOUT.buyerScale.x; cart.z = LAYOUT.buyerScale.z; const st = (cart.load.feldstein || 0) * g.sellPrice('feldstein'), f = s.hands.reduce((a, k) => a + FUNDE[k].v, 0), q = D('sell', { near: [] }); if (q.ok) { trips++; got.funde += f; got.steine += st; got.erde += q.total - f - st; } claim(); pass(w / (3 * g.speedMul() * g.cartMul()) + 2, 'gehen'); cart.x = pit.x + 1; cart.z = pit.z; cart.y = py(); }
const dist = () => Math.hypot(pit.x - LAYOUT.buyerScale.x, pit.z - LAYOUT.buyerScale.z);
function sell() {
  const c = big(); if (g.isBarrow(c) && c.where === 'world') { const h = g.held(); if (h) { const k = s.slots.findIndex((q) => q && q.c === h.uid); if (k >= 0) D('slot', { i: k }); } D('takeCont', { uid: c.uid, drop: { x: pit.x, y: py(), z: pit.z } }); pass(1, 'gehen'); }
  walk(dist()); const f = s.hands.reduce((a, k) => a + FUNDE[k].v, 0); let st = 0; for (const q of s.conts) if (q.where !== 'world') st += (q.load.feldstein || 0) * g.sellPrice('feldstein'); const r = D('sell', { near: [] }); pass(1.5, 'laden'); if (r.ok) { trips++; got.funde += f; got.steine += st; got.erde += r.total - f - st; mark('erster Verkauf'); }
  claim(); shop(); walk(dist()); rails(); if (g.holdingBarrow()) D('dropCont', { x: pit.x + 0.8, y: py(), z: pit.z });
}
const best = (hard = 0) => s.tools.map(T_).filter((q) => q.hard >= hard && !q.power).sort((a, b) => b.kg - a.kg)[0];
function use(q) { if (s.tool !== q.id) { D('equip', { id: q.id }); pass(0.6, 'graben'); } }
function strike() {
  // ein Punkt in der Grube, der noch am höchsten steht
  let B = null; for (let i = 0; i < 7; i++) { const a = rnd() * 6.283, r = P.R * Math.sqrt(rnd()), x = pit.x + Math.cos(a) * r, z = pit.z + Math.sin(a) * r, y = floor(x, pit.top + 1, z); if (y === null) continue; if (!B || y > B.y) B = { x, y, z }; } if (!B) return 'weg';
  const dep = pit.top - B.y; if (dep > P.deep) return 'fertig';
  const y = B.y - 0.08, mat = world.materialAt(B.x, y, B.z), hard = MATERIALS[mat].hardness, q = best(hard); if (!q || q.hard < hard) return 'hart:' + mat; use(q);
  const h = py(), r = D('dig', { x: B.x, y, z: B.z, px: pit.x, py: Math.min(h, B.y), pz: pit.z });
  if (!r.ok) return r.reason; hits++; if (hits === 2) mark('zwei Schläge'); pass(g.digCooldown + 0.05, 'graben', s.stamina < 20 || !q.stamina); g.digCooldown = 0;
  if (r.find) { if (P.finds && g.handSlots() > s.hands.length || P.finds && FUNDE[r.find.k].coin) { pass(1.3, 'aufheben'); const c = D('pickFinds', { x: r.find.x, y: r.find.y, z: r.find.z }); if (c.ok) got.funde += c.money; mark('erster Fund'); } }
  if (P.stones && s.stones.length) { const near = s.stones.filter((k) => Math.hypot(k.x - B.x, k.z - B.z) < 1.1); const kg = near.reduce((a, k) => a + k.kg, 0); if (kg >= (big() && g.capOf(big()) > 50 ? 3 : 0.5)) { pass(1.2, 'aufheben'); D('pickStones', { x: B.x, y: near[0].y, z: B.z, px: pit.x, py: h, pz: pit.z }); } }
  return 'ok';
}
if (P.gift) { pass(45, 'laden'); D('callGift', { id: P.gift, deliver: { x: 27, y: 0, z: 17 } }); D('callHeard', { id: 'start' }); } pass(6, 'gehen');
while (t < MIN * 60 && pit) {
  if (cart) { cart.y = py(); cart.x = pit.x + 1; cart.z = pit.z; const h = g.held(); if (h) { h.where = 'world'; s.held = null; } for (const q of s.conts) { q.where = 'world'; q.x = 40; q.z = 40; q.y = 0; } if (g.loadOf(cart.load) >= 488) { haul(); continue; } }
  const c = big(); if (!cart) ready(c); const all = s.conts.filter((q) => q.where !== 'world' || q === c), full = cart ? false : g.isBarrow(c) ? g.loadOf(c.load) >= g.capOf(c) * 0.97 : all.every((q) => g.loadOf(q.load) >= g.capOf(q) - 0.02) || false;
  if (full) { sell(); idle = 0; continue; }
  const hp = (s.heaps || []).filter((q) => Math.hypot(q.x - pit.x, q.z - pit.z) < 4), hk = hp.reduce((a, q) => a + g.loadOf(q.load), 0);
  if (hk > 40 || hk > 0 && pit.scoop) { pit.scoop = true; use(s.tools.map(T_).filter((q) => toolScoops(q) && !q.sucks).sort((a, b) => b.kg - a.kg)[0]); const q = hp[0], r = D('dig', { heap: q.id, x: q.x, y: q.y + 0.2, z: q.z, px: pit.x, py: py(), pz: pit.z }); if (r.ok) { pass(g.digCooldown + 0.05, 'graben', s.stamina < 20); g.digCooldown = 0; continue; } if (r.reason === 'full') { sell(); continue; } } else if (pit) pit.scoop = false;
  const r = strike(); const d = s.stats.maxDepth; for (const k of [2, 5, 12, 20, 35]) if (d >= k) mark(k + ' m tief'); if (s.stats.earned >= 100) mark('100 € verdient'); if (s.stats.earned >= 1000) mark('1.000 € verdient');
  if (r === 'ok') { idle = 0; continue; }
  if (r === 'full') { sell(); continue; }
  if (r.startsWith('hart') || r === 'fertig' || r === 'firmSoil' || r === 'weg' || r === 'nothing') { if (r.startsWith('hart')) mark('zu hart (' + r.slice(5) + ')'); if (r === 'firmSoil') mark('Boden zu fest'); if (++idle > 25 || r === 'fertig') { idle = 0; newPit(); pass(4, 'gehen'); } continue; }
  pass(0.5, 'warten'); if (++idle > 200) { mark('hängt: ' + r); break; }
}
const sum = Object.values(T).reduce((a, b) => a + b, 0);
console.log('ERG ' + JSON.stringify({ stil: name, welt: WORLD, min: +(t / 60).toFixed(0), geld: +s.money.toFixed(0), verdient: +s.stats.earned.toFixed(0), got: Object.fromEntries(Object.entries(got).map(([k, v]) => [k, +v.toFixed(0)])), zeit: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Math.round(v / sum * 100)])), trips, hits, kg: Math.round(s.stats.dugKg), tiefe: +(s.stats.maxDepth || 0).toFixed(1), funde: s.stats.lay || 0, voll: P.pile || 0, steineLiegen: s.stones.length, haufen: s.heaps.length, ziele: s.goalDone.length, sp: s.sp, skills: Object.entries(s.skills).filter((q) => q[1]).map((q) => q.join('')).join(' '), ms, fails, curve }));
