// 0.5.314 Laufrichtung von Förderbändern mit einer Taste umdrehen
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { Builder } from '../../src/game/building.js';
const H = Math.PI / 2, b = (x, z, yaw, o = {}) => ({ t: 'band', x, y: 0, z, yaw, len: 2, h: 0, load: {}, ...o });
const mk = (...pl) => { const s = newState(1); s.minute = 600; s.placed.push(...pl); const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', depthAt: () => 0 }); game.pit = null; game.pits = null;
  const B = Object.create(Builder.prototype), g = new VoxelGrid(makeGenerator(7)); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null, active: true, selId: 'band', hoverIndex: 0 }); const L = new Logistics(game, () => []); B.logi = L; game.onEvent = (e) => { if (e.type === 'flipped') B.onFlipped(e.list); };
  return { s, game, B, L, sum: () => pl.reduce((q, p) => q + Object.values(p.load || {}).reduce((a, c) => a + c, 0), 0), run: (sec) => { for (let t = 0; t < sec; t += 0.05) L.tick(0.05); }, flip: (i) => { const list = B.runOf(i).map((k) => s.placed[k]), r = game.dispatch({ type: 'flipBelts', index: B.runOf(i) }); if (r.ok) B.onFlipped(list); return r; } }; };
const nxt = (L, p) => { const q = L.targetOf(p, L.nodes()); return q && q.node; };

{ const a = b(0, 0, 0), c = b(0, 2, 0), d = b(1, 3, H), T = mk(a, c, d); check(nxt(T.L, a) === c && nxt(T.L, c) === d, 'Strecke um die Ecke läuft von A nach D');
  check(T.B.runOf(1).join() === '0,1,2', 'vom mittleren Stück aus gehört die ganze Strecke dazu'); const r = T.flip(1); check(r.ok && r.n === 3 && r.len === 6, 'umgedreht: 3 Stücke, 6 m');
  check(nxt(T.L, d) === c && nxt(T.L, c) === a, 'läuft jetzt von D nach A'); a.x === 0 && T.flip(0); check(nxt(T.L, a) === c && nxt(T.L, c) === d && Math.abs(Math.sin(a.yaw)) < 0.01, 'zweimal umdrehen ist wieder wie vorher'); }
{ const p = b(0, 0, 0, { h: 1 }), T = mk(p); T.flip(0); check(p.h === -1 && Math.abs(Math.abs(p.yaw) - Math.PI) < 0.01, 'schräges Band: läuft bergab statt bergauf'); const q = b(0, 0, 0, { h: 6, steil: 1 }), U = mk(q); check(U.flip(0).ok && q.h === -6, 'Steilband auch'); }
{ const a = b(0, 0, 0), c = b(0, 2, 0), S = { t: 'sieb', x: 0, y: 0, z: 3.8, yaw: 0, load: {} }, d = b(0, 5.6, 0), T = mk(a, c, S, d); check(T.B.runOf(0).join() === '0,1' && T.B.runOf(3).join() === '3', 'hinter einer Maschine ist Schluss'); }
{ const a = b(0, 0, 0), c = b(0, 2, 0), e = b(1, 1, -H), T = mk(a, c, e); check(!T.B.runOf(0).includes(2), 'ein Band, das von der Seite dazukommt, dreht sich nicht mit (' + T.B.runOf(0).join() + ')'); }
{ const a = b(0, 0, 0, { len: 6 }), T = mk(a, { t: 'lager', x: 0, y: 0, z: -4.2, yaw: 0, load: {} }); a.load = { erde: 40 }; T.run(1); const before = a.load.erde; T.flip(0); check(a.load.erde === before && before > 0, 'Material bleibt beim Umdrehen auf dem Band'); T.run(20); check(Math.abs((T.s.placed[1].load.erde || 0) - before) < 0.1, `und kommt vollständig am neuen Ende an (${(T.s.placed[1].load.erde || 0).toFixed(1)} von ${before.toFixed(1)} kg)`); }
{ // kurz nach dem Auflegen umgedreht: nah am neuen Ende, also schnell da
  const a = b(0, 0, 0, { len: 12 }), T = mk(a, { t: 'lager', x: 0, y: 0, z: -7.2, yaw: 0, load: {} }); T.run(0.1); a.load = { erde: 5 }; T.run(0.5); T.flip(0); T.run(2); check((T.s.placed[1].load.erde || 0) > 4.5, 'Material fährt nur den Weg zurück, den es schon hatte'); }
{ const T = mk(b(0, 0, 0), { t: 'trichter', x: 5, y: 0, z: 0, yaw: 0, load: {} }), f = b(9, 0, 0, { fixed: true }); T.s.placed.push(f); check(!T.game.dispatch({ type: 'flipBelts', index: [1] }).ok && !T.game.dispatch({ type: 'flipBelts', index: [2] }).ok && !T.game.dispatch({ type: 'flipBelts', index: [] }).ok, 'nur eigene Bänder');
  check(T.B.canFlip(), 'Band anvisiert: umdrehen möglich'); T.B.hoverIndex = 1; check(!T.B.canFlip(), 'Trichter: nein'); T.B.hoverIndex = 0; T.B.route = { S: {} }; check(!T.B.canFlip(), 'nicht, während man eine Strecke legt'); T.B.route = null; T.B.selId = 'trichter'; T.B.valid = true; check(!T.B.canFlip(), 'nicht, wenn gerade ein anderes Teil gesetzt werden kann (dann dreht R das Teil)'); }
{ const T = mk(b(0, 0, 0), b(0, 2, 0)); T.B.flipHint = 1; const l = T.B.portArrows(0, 0, 0, null); check(l.length === 4 && l.every((q) => q.yaw === 0), 'Pfeile auf der ganzen Strecke in Laufrichtung'); T.flip(0); check(T.B.portArrows(0, 0, 0, null).every((q) => Math.abs(q.yaw) > 3), 'nach dem Umdrehen zeigen sie andersherum'); }
done();
