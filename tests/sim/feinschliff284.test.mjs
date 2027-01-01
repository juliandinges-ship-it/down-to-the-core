// 0.5.284: erschöpft langsamer weiterarbeiten, Eimer bremsen, Brecher lässt Erde und Lehm durch, Trichter-Ziel früher
import { check, done, openGoals, bareState as newState } from './_helpers.mjs';
import { Game, normalizeState } from '../../src/game/game.js';
import { GOALS, MATERIALS } from '../../src/data/catalog.js';
import { crush } from '../../src/game/logistics.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 5, undermines: () => null, floorY: () => 0 };
const mk = (tool, sk = 0) => { const s = newState(1), g = new Game(s, world); s.tools.push(tool); s.tool = tool; s.skills.ausdauer = sk; s.placed.push({ t: 'trichter', x: 1, y: 0, z: 0, load: {} }); return { s, g }; };
// Taste halten (Erholung erst nach dem letzten Schlag, wie im Spiel) → Schläge und Fehltöne in 120 s
const hold = (tool, sk, rest = false) => { const { s, g } = mk(tool, sk); let n = 0, fail = 0, slow = 0, d = 0, wait = false; g.on((e) => { if (e.type === 'fail') fail++; });
  for (let t = 0; t < 120; t += 0.02) { g.digCooldown = Math.max(0, g.digCooldown - 0.02); d -= 0.02; if (d <= 0) s.stamina = Math.min(g.maxStamina(), s.stamina + g.staminaRegen() * 0.02); if (rest) { if (s.stamina < 9) wait = true; if (s.stamina >= g.maxStamina()) wait = false; } if (g.digCooldown > 0 || wait) continue; s.placed[0].load = {}; const r = g.dispatch({ type: 'dig', x: 0, y: -1, z: 1, px: 0, py: 0, pz: 0 }); if (r.ok) { n++; d = r.tired ? g.digCooldown + 0.3 : 0.8; if (r.tired) slow++; } } return { n, fail, slow }; };
const a = hold('spaten', 0), b = hold('spaten', 8), c = hold('spaten', 0, true); check(a.fail === 0 && a.slow > 20, 'zwei Minuten halten: kein Fehlton, ' + a.n + ' Schläge'); check(b.n > a.n * 1.1, 'Ausdauer lohnt sich weiter (' + b.n + ')'); check(a.n > c.n * 0.75 && a.n <= c.n * 1.15, 'durchhalten ist nicht besser als Pausen machen (' + a.n + ' / ' + c.n + ')');
// ---- Eimer
{ const s = newState(1), g = new Game(s, world); s.conts = [1, 2, 3, 4].map((uid) => ({ uid, id: 'eimer_gross', where: uid === 1 ? 'hand' : 'belt', load: { erde: 20 } })); s.held = 1; const v = g.loadSlow(); check(Math.abs(v - 0.55 * 0.95) < 0.001 && !g.canRun(), 'vier volle Eimer: ' + Math.round(v * 100) + ' % Tempo, kein Rennen');
  s.conts[1].load = {}; s.conts[2].load = {}; s.conts[3].load = {}; check(g.canRun(), 'ein voller Eimer: rennen geht'); s.conts[0].load = {}; check(g.loadSlow() === 1, 'leer: volles Tempo'); }
// ---- Steinbrecher
{ const r = crush({ erde: 10, lehm: 10, sand: 5, kies: 5, schiefer: 100 }); check(r.erde === 10 && r.lehm === 10 && r.schotter === 10 && r.kohle === 15, 'Erde und Lehm unverändert, Sand und Kies zu Schotter, Resterz wie bisher'); for (const m in MATERIALS) { const o = crush({ [m]: 100 }), v = Object.entries(o).reduce((q, [k, kg]) => q + kg * MATERIALS[k].price, 0); if (v > MATERIALS[m].price * 100 * 1.5) check(false, m + ' wird zu wertvoll'); } }
// ---- Ziele
{ const ids = GOALS.map((g) => g.id); check(ids.indexOf('hopper') < ids.indexOf('furnace') && GOALS.find((g) => g.id === 'belt').needs({ placed: [] }) && !GOALS.find((g) => g.id === 'belt').needs({ placed: [{ t: 'generator' }] }), 'Band sagt, dass es zuerst Strom braucht, Trichter vor dem Ofen');
  const alt = 'dig2 sell1 upgrade1 skill1 bucket2 trowel sold200 sold500 barrow build1 belt belt1000 pick lift depth35 power furnace depth80 pickplus hopper hammer motor depth150 srad winch'.split(' '); const V7 = (id) => { const o = newState(2); o.goalVer = 7; o.goal = alt.indexOf(id); o.money = 5; normalizeState(o); return openGoals(o) + ' ' + o.money; };
  check(V7('dig2') === 'dig2 5' && V7('depth35') === 'cart,hopper,power,depth35 5' && V7('hammer') === 'cart,climb,mast,hammer 5' && V7('winch') === 'cart,climb,mast,winch 5', 'Spielstände aus 0.5.283 machen beim selben Ziel weiter'); check(V7('furnace') === 'cart,hopper,mast,depth80 5', 'wer noch keinen Trichter hat, bekommt ihn jetzt zuerst'); }
done();
