// 0.5.333: Steine füllen auch den nächsten Eimer, größerer Radius zum Aufnehmen, Bauvorschau ganz rot ohne Geld, keine doppelten Streifen an der Annahme
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
const { Game, newState } = await import('../../src/game/game.js'), { STONES, spread } = await import('../../src/game/steine.js'), { PICK_REACH } = await import('../../src/game/inventar.js');
const { makeGenerator } = await import('../../src/world/generator.js'), { VoxelGrid } = await import('../../src/world/voxel.js'), { Builder } = await import('../../src/game/building.js');

// ---- Eimer ----
const mk = (loads, stones) => { const s = newState(1), g = new Game(s, { insideProperty: () => true }); s.conts = loads.map((kg, i) => ({ uid: i + 1, id: 'eimer_klein', where: i ? 'belt' : 'hand', load: { erde: 5 + kg } })); s.held = 1; s.slots = [0, 1, 2, 3, 4].map((i) => (i < loads.length ? { c: i + 1 } : null)); s.stones = stones.map((kg, id) => ({ id, x: 0, y: 0, z: 0, kg }));
  return { s, g, pick: () => g.dispatch({ type: 'pickStones', x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 }), kg: () => s.conts.map((c) => Math.round((g.loadOf(c.load) - (c.id === 'eimer_klein' ? 5 : 0)) * 1000) / 1000) }; };
{ const T = mk([4.95, 0], [1.2, 0.5]), r = T.pick(); check(r.ok && r.n === 2 && T.s.held === 2 && T.s.conts[0].where === 'belt' && Math.abs(T.kg()[1] - 1.7) < 1e-6, `fast voller Eimer (9,95 von 10 kg): die Steine kommen in den nächsten (${T.kg()})`); }
{ const T = mk([4, 0, 0], Array(12).fill(0.8)), r = T.pick(); check(r.ok && r.n === 12 && T.kg()[0] === 4.8 && T.kg()[1] === 4.8 && Math.abs(T.kg()[2] - 4) < 1e-6 && !T.s.stones.length && T.s.held === 3, `ein Druck füllt alle Eimer nacheinander (${T.kg()})`); check(T.s.conts.filter((c) => c.where === 'hand').length === 1, 'nur einer ist in der Hand'); }
{ const T = mk([5, 5], [0.5]), r = T.pick(); check(!r.ok && r.reason === 'full' && T.s.stones.length === 1 && T.s.held === 1, 'alle voll: Meldung, der Stein bleibt liegen'); }
{ const T = mk([0, 0], [0.5]); T.pick(); check(T.s.held === 1 && T.kg()[1] === 0, 'ist Platz, bleibt der Eimer in der Hand'); }
{ const T = mk([0], [0.5, 0.5]); T.s.conts = [{ uid: 1, id: 'schubkarre', where: 'hand', load: {} }]; T.pick(); check(T.kg()[0] === 1, 'die Schubkarre geht wie bisher'); }
check(spread([{ kg: 1 }], []).length === 0, 'kein Behälter, nichts verteilt');

// ---- Radius ----
check(STONES.reach > 1 && PICK_REACH.cont > 2.4 && PICK_REACH.tool > 2.2, 'Steine, Behälter und Werkzeuge aus größerem Abstand');

// ---- Vorschau ----
{ const gen = makeGenerator(7), g = new VoxelGrid(gen), s = newState(7), game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde' }), B = Object.create(Builder.prototype); let shown = null;
  Object.assign(B, { grid: g, game, objs: [], col: [], ghost: null, up: 0, route: null, showPool: (p, ok) => { shown = ok; }, canBuild: () => true, clashOf: () => '', groundUnder: () => '', planRailLeg: () => ({ pieces: [{ t: 'gleis', x: 2, y: 5, z: 2, yaw: 0, h: 0, len: 2 }, { t: 'gleis', x: 2, y: 5, z: 4, yaw: 0, h: 0, len: 2 }], len: 4, end: {} }) });
  const it = { id: 'gleis', price: 25, unit: 'm' }, at = { x: 2, y: 5, z: 2, n: [0, 1, 0] };
  B.route = { S: at }; s.money = 1000; B.updateRoute(it, at, 0, 2, 5, 1); check(B.valid && shown.every((v) => v), 'mit Geld ist die ganze Strecke grün'); s.money = 60; B.updateRoute(it, at, 0, 2, 5, 1); check(!B.valid && B.reason === 'money' && shown.length === 2 && shown.every((v) => !v), 'reicht das Geld nicht, ist die ganze Strecke rot');
  B.route = null; B.routeStart = () => at; B.noWhy = 'money'; B.updateRoute(it, at, 0, 2, 5, 1, 0); check(!B.valid && B.reason === 'money' && !shown[0], 'ganz ohne Geld ist schon der Anfang rot'); B.noWhy = ''; B.updateRoute(it, at, 0, 2, 5, 1, 5); check(B.valid && shown[0], 'sonst grün'); }

// ---- Streifen der Annahme: jede Stelle nur einmal ----
{ const src = readFileSync(new URL('../../src/world/annahme.js', import.meta.url), 'utf8'); check(/al \? len : 2 \* a/.test(src), 'quer liegende Streifen enden vor den Ecken'); }
done();
