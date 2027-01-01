// 0.5.363: Bänder laufen nur noch über einen Zusammenführer zusammen, er entsteht nicht mehr von selbst
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { Builder } from '../../src/game/building.js';
const mk = () => {
  const g = new VoxelGrid(makeGenerator(7)), s = newState(1); s.minute = 600; s.money = 1e6; const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', depthAt: () => 0 }); game.pit = game.pits = null;
  const B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null, showPool() {}, hidePool() {}, thingClash: () => false, natureClash: () => false }); const L = new Logistics(game, () => []); B.logi = L;
  const click = (x, z) => { B.selId = 'band'; B.updateRoute({ id: 'band' }, { x, y: g.heightAt(x, z), z }, 0, x, g.heightAt(x, z), z); const r = B.routeClick(); if (r && r.many) { const q = game.dispatch({ type: 'placeMany', pieces: r.many }); if (q.ok) B.routeContinue(r); return q.ok && q.n === r.many.length ? 'gebaut' : 'fehler'; } return r || B.reason; };
  const line = (...P) => { B.cancelRoute(); let r; for (const [x, z] of P) r = click(x, z); B.cancelRoute(); return r; }, last = () => L.targetOf(s.placed.filter((p) => p.t === 'band').at(-1), L.nodes())?.node;
  line([0, 0], [0, 6], [0, 12]); return { s, game, L, line, last, put: (t, x, z) => { const p = { t, x, y: g.heightAt(x, z), z, yaw: 0, load: {} }; s.placed.push(p); return p; } }; };
const merger = (T) => T.s.placed.filter((p) => p.t === 'zusammen').length;
for (const [name, P] of [['mitten hinein', [0.1, 3]], ['an eine Nahtstelle', [0.1, 6]], ['knapp neben eine Nahtstelle', [0.8, 6]]]) { const T = mk(), e = T.s.money, n = T.s.placed.length, r = T.line([6, P[1]], P); check(r === 'beltCross' && !merger(T) && T.s.placed.length === n && T.s.money === e, `seitlich ${name}: gesperrt, nichts gebaut, nichts bezahlt`); }
{ const T = mk(), a = T.line([6, 0], [0.1, -0.1]), f = T.last(); check(a === 'gebaut' && f && f.t === 'band', 'an einen freien Bandanfang: geht, das ist nur eine Ecke'); check(T.line([-6, 0], [-0.1, -0.1]) === 'beltCross', 'ein zweites Band an denselben Anfang: gesperrt'); }
{ const T = mk(), r = T.game.dispatch({ type: 'buildIn', item: 'zusammen', belt: 0, u: 3 }); check(r.ok && T.line([6, 3], [0.3, 3]) === 'gebaut' && T.last() === r.p && T.line([-6, 3], [-0.3, 3]) === 'gebaut' && T.last() === r.p, 'Zusammenführer ins Band gesetzt: von beiden Seiten lassen sich Bänder anschließen'); }
{ const T = mk(), r = T.game.dispatch({ type: 'buildIn', item: 'teiler', belt: 0, u: 3 }), n = T.s.placed.length; check(r.ok && T.line([6, 2], [0.5, 2]) === 'beltCross' && T.s.placed.length === n, 'zweites Band in den Eingang eines Teilers: gesperrt'); }
for (const t of ['teiler', 'sieb', 'sortierer3', 'ofen1']) { const T = mk(), p = T.put(t, 14, 6); check(T.line([14, -2], [14, 4.9]) === 'gebaut' && T.last() === p, `freier Eingang (${t}): ein Band geht`); }
{ const T = mk(), p = T.put('zusammen', 14, 6); check([[8, 6], [14, 0], [20, 6]].every((S) => T.line(S, [14, 6]) === 'gebaut' && T.last() === p), 'drei Bänder an einen freien Zusammenführer'); }
{ const T = mk(); check(T.line([10, 0], [10, 6], [16, 6], [16, 1], [12.5, 1]) === 'gebaut', 'eine Strecke mit vielen Ecken geht wie bisher'); }
{ const T = mk(), b = T.s.placed[1]; T.s.placed.push({ t: 'band', x: b.x + 3, y: b.y - (b.h || 0) / 2, z: b.z - b.len / 2, yaw: -Math.PI / 2, len: 6, h: 0, load: {} }); check(T.last() === b, 'was in alten Spielständen so steht, läuft weiter'); }
done();
