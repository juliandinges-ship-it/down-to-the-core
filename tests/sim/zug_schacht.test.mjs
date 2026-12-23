import { check, done } from './_helpers.mjs';
import { Rails } from '../../src/game/rails.js';
import { onRails } from '../../src/game/gleisabstand.js';
import { rimPointsOf } from '../../src/game/schacht.js';
import { footPoints } from '../../src/game/standflaeche.js';
// 0.5.272: full unloading point, player on the track, room in curves, ground at the soles
const world = (cap = 1e9) => {
  const lok = { t: 'lok', id: 1, x: 6, y: 0, z: 0, yaw: Math.PI / 2, cp: [2], on: false }, w = { t: 'lore', id: 2, x: 3.8, y: 0, z: 0, yaw: Math.PI / 2, cp: [1], load: { erde: 500 } };
  const game = { s: { placed: [{ t: 'gleis', x: 0, y: 0, z: 0, yaw: Math.PI / 2, h: 0, len: 40 }, lok, w] }, player: { x: 0, y: 0, z: 0 }, emit() {}, powerUse: () => ({}) };
  const pit = { x: 39, y: 0, z: 1.5, r: 1.7, load: {}, cap }, R = new Rails(game, () => (pit.gone ? [] : [pit])); R.sync(); R.toggleLoco(lok);
  return { lok, w, game, pit, R, run: (n) => { for (let i = 0; i < n * 20; i++) R.tick(0.05); } };
};
{ const a = world(200); a.run(60); check(a.lok.st === 'targetFull' && Math.abs(a.pit.load.erde - 200) < 0.5, 'Trichter voll: die Lok sagt es und wartet'); a.pit.load = {}; a.pit.cap = 1e9; a.run(3); check(a.w.load.erde === undefined || a.w.load.erde < 260, 'wieder Platz: sie kippt weiter'); }
{ const a = world(); a.pit.gone = true; a.run(60); check(a.lok.st === 'noTarget', 'gar keine Abladestelle: wie bisher'); }
{ const a = world(); a.game.player = { x: 20, y: 0.1, z: 0, on: 1 }; a.run(40); check(a.lok.hold && a.lok.x < 18.2 && a.lok.x > 16, `Spieler auf dem Gleis: der Zug bremst davor (Lok bei ${a.lok.x.toFixed(1)})`); a.game.player.z = 1.3; a.run(2); check(!a.lok.hold && a.lok.x > 19, 'Spieler tritt zur Seite: er fährt weiter'); }
{ const a = world(); a.game.player = { x: 20, y: -5, z: 0, on: 1 }; a.run(20); check(a.lok.x > 25, 'Spieler im Stollen darunter stört nicht'); }
{ const c = { t: 'gleis_kurve', x: 0, y: 0, z: 0, yaw: 0, h: 0, r: 3, a: Math.PI / 2 }, k = Math.SQRT1_2, at = (r) => ({ t: 'ofen1', x: 3 - k * r, y: 0, z: k * r, yaw: -Math.PI / 4 }); let d = 3; while (onRails(at(d), [c])) d += 0.02; check(d - 3 - 0.94 >= 0.94, `Kurve außen: Platz für die Ecken großer Loren (${(d - 3 - 0.94).toFixed(2)} m)`); }
{ const sh = { x: 0, z: 0, yaw: 0, top: 0, bottom: -50, lb: -44, soles: [40] }; check(rimPointsOf(sh).some((q) => q.y < -40 && q.y > -41.5), 'Sohle: Boden vor dem Tor geschützt'); check(footPoints({ t: 'trichter', x: 0, y: -40, z: 0, yaw: 0, fixed: 1, sole: 40 }).length > 10 && !footPoints({ t: 'trichter', x: 0, y: 0, z: 0, yaw: 0, fixed: 1, sole: 0 }).length, 'Füllort: ganze Standfläche geschützt'); }
// a barrow or bucket put down in the cage far down in the shaft stays there
{ const { VoxelGrid } = await import('../../src/world/voxel.js'), { makeGenerator } = await import('../../src/world/generator.js'), M = await import('../../src/game/containers.js'); const C = Object.values(M).find((k) => k && k.prototype && k.prototype.groundY), g = new VoxelGrid(makeGenerator(7)), top = g.heightAt(0, 0); g.shaft(0, 0, 2.3, top - 60, top + 2);
  const v = Object.assign(Object.create(C.prototype), { grid: g, floors: [{ x: 0, y: top - 30, z: 0, yaw: 0, half: 0.75, halfZ: 1.3 }] }); check(Math.abs(v.groundY(0, top - 29.4, 0) - (top - 30)) < 0.01, 'Karre im Korb abgestellt: steht auf dem Korbboden, nicht an der Oberfläche'); v.floors = []; check(Math.abs(v.groundY(0, top - 29.4, 0) - (top - 60)) < 0.6, 'ohne Korb: fällt auf den Schachtboden'); check(Math.abs(v.groundY(8, null, 8) - g.heightAt(8, 8)) < 0.1, 'im Freien: wie bisher'); }
done();
