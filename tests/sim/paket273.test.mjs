// 0.5.273: Paket aus dem Gesamttest 0.5.272 (Aufzug und Gleis, zwei Loks, Brecher, Sieb-Warnung, Ziele, Eimertausch, Schilder)
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { GOALS, TOOLS, MATERIALS, GEAR } from '../../src/data/catalog.js';
import { Logistics, LOGI, crush } from '../../src/game/logistics.js';
import { Rails, RAIL } from '../../src/game/rails.js';
import { buildClash } from '../../src/game/bauregeln.js';
import { sieveWaste } from '../../src/game/hinweise.js';
import { collectIssues } from '../../src/game/overview.js';
import { signsNear, SIGNS, signText } from '../../src/render/schilder.js';
import { ringScale } from '../../src/render/markierung.js';
import { t as tr } from '../../src/ui/i18n.js';
const world = { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1 };

// Aufzug findet das Gleisende, egal von welcher Seite gebaut wurde und wie lang es ist
{ const s = newState(1), g = new Game(s, world), lift = { p: { x: 0, y: 0, z: 0 }, y: 0, bottom: -9 }, L = new Logistics(g, () => [lift]);
  for (const [n, p] of [['zum Schacht hin', { z: 18, yaw: Math.PI }], ['vom Schacht weg', { z: 1.9, yaw: 0 }]]) { s.placed = [{ t: 'gleis', x: 0, y: -8.7, h: 0, len: 16.1, ...p }]; check(Math.abs((L.feederLevel(lift) ?? 0) + 8.7) < 0.01, 'Aufzug erkennt 16-m-Gleis, ' + n + ' gebaut'); }
  s.placed = [{ t: 'gleis', x: 0, y: -8.7, z: 30, yaw: Math.PI, h: 0, len: 16.1 }]; check(L.feederLevel(lift) === null, 'Gleis, das weit weg endet, zählt nicht'); }

// zwei Züge auf einem Gleis: zusammen mindestens so viel wie einer
const haul = (two) => {
  const s = newState(1), g = new Game(s, world), hop = { x: 1.4, y: 0, z: 18.3, r: 1.7, load: {}, cap: 1e9 };
  const V = (t, id, z, cp) => ({ t, id, x: 0, y: 0, z, yaw: 0, h: 0, cp, ...(t === 'lore' ? { load: {} } : {}) });
  s.placed = [{ t: 'gleis', x: 0, y: 0, z: -19, yaw: 0, h: 0, len: 38 }, V('lok', 1, -9, [2]), V('lore', 2, -11.4, [1])];
  if (two) s.placed.push(V('lok', 3, 6, [4]), V('lore', 4, 3.6, [3]));
  g.powerUse = () => ({}); const R = new Rails(g, () => [hop], () => [{ x: 0, y: 0, z: -8 }]); R.sync(); for (const v of s.placed) if (v.t === 'lok') R.toggleLoco(v);
  for (let i = 0; i < 3000; i++) { R.tick(0.1); for (const w of s.placed) if (w.t === 'lore' && Math.abs(w.z + 8) < 1) { const k = Object.values(w.load).reduce((a, b) => a + b, 0); w.load.kohle = Math.min(RAIL.cartCap, k + 6); } }
  return { kg: hop.load.kohle || 0, st: s.placed.filter((v) => v.t === 'lok').map((v) => v.st) };
};
const h1 = haul(false), h2 = haul(true); check(h1.kg > 3000 && h2.kg >= h1.kg, `ein Zug ${Math.round(h1.kg)} kg, zwei Züge ${Math.round(h2.kg)} kg in 5 min`);
check(h2.st.filter((x) => x === 'assist').length === 1, 'eine Lok fährt, die andere zieht mit (' + h2.st + ')');

// Brecher: so schnell wie das Band und in jedem Gestein ein Gewinn
const val = (o) => Object.entries(o).reduce((a, [m, k]) => a + k * MATERIALS[m].price, 0);
check(LOGI.crushRate >= LOGI.beltRate, 'Brecher bremst das Band nicht');
for (const m of ['sandstein', 'schiefer', 'kalkstein', 'erzgestein', 'quarzgestein', 'granit', 'basalt', 'mantelgestein', 'kernschlacke']) { const c = crush({ [m]: 100 }), f = val(c) / val({ [m]: 100 }), kg = Object.values(c).reduce((a, b) => a + b, 0); check(f > 1.08 && f < 1.26 && Math.abs(kg - 100) < 0.01, `${m}: ${Math.round((f - 1) * 100)} % mehr Geld, Menge bleibt gleich`); }

// Sieb ohne Anschluss warnt
check(sieveWaste({ side: null, sieved: 50 }) && !sieveWaste({ side: 'node', sieved: 50 }) && !sieveWaste({ sieved: 0 }), 'Sieb warnt nur, wenn es wirklich etwas wegwirft');
{ const s = newState(1), g = new Game(s, world), L = new Logistics(g, () => []); s.placed = [{ t: 'sieb', x: 0, y: 0, z: 0, yaw: 0, load: {}, side: null, sieved: 50 }]; check(collectIssues(g, L, null).some((i) => i.kind === 'sieveWaste') && tr('issue_sieveWaste').length > 20, 'steht auch in der Übersicht'); }

// Band von vorn durch Sieb, Teiler, Sortierer: gesperrt; hinten, vorn weiter und seitlich: erlaubt
for (const id of ['sieb', 'teiler', 'sortierer2', 'sortierer3']) { const q = { t: id, x: 0, y: 0, z: 0, yaw: 0 }, B = (z0, z1) => ({ t: 'band', x: 0, y: 0, z: (z0 + z1) / 2, yaw: z1 > z0 ? 0 : Math.PI, len: Math.abs(z1 - z0), h: 0 }), hit = (b) => !!buildClash(b, [q]);
  check(hit(B(7, -0.85)) && !hit(B(-7, -0.85)) && !hit(B(0.85, 7)), id + ': von vorn gesperrt, Eingang und Ausgang frei'); }

// Kernmetall, Bohrkopf
check(TOOLS.find((x) => x.id === 'thermobohrer').hard >= MATERIALS.kernmetall.hardness, 'der Kernbohrer schafft Kernmetall'); check(GEAR.find((x) => x.id === 'tbm2').price === 1500000, 'Erzbohrkopf 1,5 Mio. €');

// Ziele
const ids = GOALS.map((x) => x.id), at = (x) => ids.indexOf(x);
check(!ids.includes('sieve') && at('hopper') < at('power') && at('furnace') === at('power') + 1 && at('furnace') < at('depth80') && at('crusher') > at('depth250') && at('crusher') < at('tbm'), 'kein Sieb-Ziel mehr, Ofen seit 0.5.278 vor 80 m, Brecher nach 250 m');
{ const s = newState(1), g = new Game(s, world); s.goal = at('build1'); s.stats.build = 1; g.goalCheck(); check(s.items.band === 5 && s.known.band === 1, 'Baumodus geöffnet: 5 m Band geschenkt'); g.goalCheck(); check(s.items.band === 5, 'nur einmal'); }
{ const o = newState(2); o.goalVer = 4; o.goal = 9; o.stats.soldKg = 2000; o.stats.build = 1; o.conts = [{ uid: 1, id: 'schubkarre', where: 'world', load: {} }]; o.money = 50; normalizeState(o); check(GOALS[o.goal].id === 'belt' && o.items.band === 5 && o.money === 50, 'alter Spielstand vor dem Band: gleiches Ziel, 5 m dazu'); normalizeState(o); check(o.items.band === 5, 'beim zweiten Laden nicht noch einmal'); }
{ const o = newState(2); o.goalVer = 4; o.goal = 17; o.stats.soldKg = 5000; o.stats.beltPit = 1; o.placed = [{ t: 'band', x: 0, y: 0, z: 0, len: 15 }]; normalizeState(o); check(GOALS[o.goal].id === 'hammer' && !o.items.band, 'alter Spielstand nach dem Sieb: kein Rücksprung zum Trichter-Ziel'); }

// Eimertausch beim Kauf
{ const s = newState(1), g = new Game(s, world); s.minute = 600; s.money = 1000; s.tools.push('loeffel', 'gartenschaufel', 'schaufel', 'spitzhacke'); g.dispatch({ type: 'buyContainer', id: 'eimer_klein' }); const r = g.dispatch({ type: 'buyContainer', id: 'eimer_gross', deliver: { x: 5, y: 0, z: 5 } }); check(r.swapped === 'eimer_klein' && g.held().id === 'eimer_gross' && s.conts[0].where === 'world' && s.conts[0].x === 5, 'alle Plätze voll: leerer kleiner Eimer macht dem großen Platz');
  g.dispatch({ type: 'buyContainer', id: 'schubkarre', deliver: { x: 6, y: 0, z: 5 } }); check(g.held().id === 'eimer_gross', 'Schubkarre wird weiter geliefert'); }
{ const s = newState(1), g = new Game(s, world); s.minute = 600; s.money = 1000; g.dispatch({ type: 'buyContainer', id: 'eimer_klein' }); g.held().load.erde = 3; g.dispatch({ type: 'buyContainer', id: 'eimer_gross', deliver: { x: 5, y: 0, z: 5 } }); check(g.held().id === 'eimer_klein', 'voller Eimer bleibt in der Hand'); }

// Schilder
{ const n = signsNear([{ t: 'sieb', x: 0, y: 0, z: 0, yaw: 0 }, { t: 'ofen1', x: 60, y: 0, z: 0, yaw: 0 }, { t: 'trichter', shaft: 1, x: 1, y: 0, z: 1 }], 0, 0, 0); check(n.in.length === 1 && n.out.length === 1 && n.rock.length === 1, 'Schilder nur in der Nähe'); const w = signsNear([{ t: 'sieb', x: 0, y: 0, z: 0, yaw: Math.PI / 2 }], 0, 0, 0); check(w.in[0].x < -0.8 && w.out[0].x > 0.8, 'Schilder drehen mit der Maschine'); check(signText('in', true) === 'EIN' && signText('out', false) === 'OUT' && Object.keys(SIGNS).length > 8, 'deutsch und englisch'); }
check(ringScale(2.5, 1) === 1 && ringScale(0.6, 1) < 0.3 && ringScale(2.5, 0.05) < 0.4, 'Zielring wird nah und bei flachem Blick kleiner');
// Bohrmaschine zählt in der Statistik
{ const s = newState(1), g = new Game(s, { ...world, shaft: () => {}, materialAt: () => 'kohle' }); g.powerUse = () => ({}); s.placed = [{ t: 'tbm', x: 0, y: 0, z: 0, oy: 0, yaw: 0, on: true, load: {}, soles: [] }]; g.tbmTick(3); check(s.stats.dugKg >= 54, 'Bohrmaschine zählt als gegraben (' + s.stats.dugKg + ' kg)'); }
done();
