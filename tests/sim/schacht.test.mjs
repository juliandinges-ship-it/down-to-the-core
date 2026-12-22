// 0.5.243: begehbarer Schacht der Bohrmaschine – rund, mit Leiter, Sohlen, Klettern; alte Bohrlöcher werden geweitet
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { SCHACHT, nearShaft, startClimb, stepClimb, shaftFloors, railSegs, roomSpot, lampsOf, ladderAt } from '../../src/game/schacht.js';
Math.random = () => 0.5;
const gen = makeGenerator(2), g = new VoxelGrid(gen);
const world = { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, gen.height(x, z)), dig: (...a) => !!g.dig(...a), shaft: (...a) => !!g.shaft(...a), room: (o) => !!g.room(o), depthAt: (x, y, z) => g.heightAt(x, z) - y };
const solid = (x, y, z) => { const h = g.raycast(x, y, z, 0, -1, 0, 0.02, 0.01); return !!h; };
const open = (x, y, z) => { const i = Math.round((x - g.x0) / g.vs), j = Math.round((y - g.y0) / g.vs), k = Math.round((z - g.z0) / g.vs); return g.pv(i, j, k) <= 0; };

const s = newState(2), game = new Game(s, world), top = g.heightAt(0, 0);
game.power.fail = 'noPower'; game.powerUse = () => true;
s.items.tbm = 1;
s.placed.push({ t: 'verteiler', x: 1, y: top, z: 0 });
check(game.dispatch({ type: 'place', item: 'tbm', x: 0, y: top, z: 0, yaw: 0 }).reason === 'occupied', 'steht etwas im Weg, lässt sie sich nicht setzen');
s.placed.length = 0;
check(game.dispatch({ type: 'place', item: 'tbm', x: 0, y: top, z: 0, yaw: 0 }).ok, 'Bohrmaschine aufgestellt');
const tb = s.placed[0];
game.dispatch({ type: 'tbmSoles', index: 0, d: 40 }); game.dispatch({ type: 'tbmSoles', index: 0, d: 100 });
check(tb.soles.join() === '40,100', 'zwei Sohlen angehakt');
game.dispatch({ type: 'tbmToggle', index: 0 });
for (let t = 0; t < 500; t += 0.25) { tb.load = {}; game.tbmTick(0.25); } // (a belt carries the yield off)
const sh = s.shafts[0];
check(!tb.on && tb.state === 'done', 'hält bei der tiefsten Sohle an');
check(Math.abs((top - tb.y) - (100 + SCHACHT.sump)) < 0.5, 'Tiefe ' + (top - tb.y).toFixed(1) + ' m (Ziel 106)');
check(sh.soles.join() === '40,100', 'beide Kammern gebaut');
const y = top - 20;
check([0, 1, 2, 3].every((i) => open(Math.sin(i * 1.57) * 1.9, y, Math.cos(i * 1.57) * 1.9)), 'Schacht ist rundum 3,8 m weit offen');
check([0, 1, 2, 3].every((i) => !open(Math.sin(i * 1.57) * 3.2, y, Math.cos(i * 1.57) * 3.2)), 'dahinter steht Fels');
const sp = roomSpot(sh, 40, 6);
check(open(sp[0], sp[1] + 1, sp[2]) && !open(sp[0], top - 40 - 0.7, sp[2]), 'Kammer offen, mit festem Boden');
check(shaftFloors(s.shafts, 0, top - 40, -1).length === 1, 'Gitterrost auf der Sohle trägt');
check(sh.lb <= top - 100, 'Leiter reicht bis zur untersten Sohle (' + (top - sh.lb).toFixed(1) + ' m)');
check(lampsOf(sh, top - 40).length >= 6, 'Lampen im Schacht und in der Kammer');
check(railSegs(sh).length >= 15, 'Geländer um das Loch');

// ---- Klettern: von oben bis zur ersten Sohle, weiter zur zweiten, wieder hoch ----
const L = ladderAt(sh), start = [L.x + L.fx * 0.8, top, L.z + L.fz * 0.8];
check(nearShaft(s.shafts, start) === sh, 'oben am Geländer: Leiter in Reichweite');
const climbTo = (c) => { for (let t = 0; t < 120; t += 0.1) { const q = stepClimb(c, 0.1); if (q.done) return q; } return null; };
let q = climbTo(startClimb(sh, start, true));
check(q && q.sole === 40, 'runter: steigt auf der 40-m-Sohle aus');
check(nearShaft(s.shafts, [L.x - L.fx * 0.4, top - 40, L.z - L.fz * 0.4]) === sh, 'von der Sohle zurück an die Leiter');
q = climbTo(startClimb(sh, q.pos, true)); // from the chamber, a step back at the ladder
q = climbTo(startClimb(sh, [L.x, top - 40, L.z], true));
check(q && q.sole === 100, 'weiter runter zur 100-m-Sohle');
q = climbTo(startClimb(sh, [L.x, top - 100, L.z], false));
check(q && q.sole === 40, 'hoch: erst wieder die 40-m-Sohle');
q = climbTo(startClimb(sh, [L.x, top - 40, L.z], false));
check(q && !q.sole && Math.abs(q.pos[1] - top) < 0.2 && Math.hypot(q.pos[0], q.pos[2]) > SCHACHT.R + 0.5, 'ganz oben: steht neben dem Loch');

// ---- tiefer bohren, Maschine abbauen ----
game.dispatch({ type: 'tbmSoles', index: 0, d: 200 }); check(tb.state === 'off', 'neues Ziel: wieder startbereit');
tb.load = {}; game.dispatch({ type: 'unplace', index: 0 });
check(s.shafts.length === 1 && s.items.tbm === 1, 'Maschine abgebaut: Schacht bleibt');

// ---- alter Spielstand: schmales Loch wird zum Schacht ----
{
  const g2 = new VoxelGrid(gen), w2 = { ...world, shaft: (...a) => !!g2.shaft(...a), room: (o) => !!g2.room(o) };
  const s2 = newState(2); delete s2.shafts; const game2 = new Game(s2, w2);
  s2.placed.push({ t: 'tbm', x: 8, y: top - 60, z: 0, ox: 8, oy: top, oz: 0, yaw: 0, on: false, load: {} });
  game2.tbmTick(0.1);
  const h = s2.shafts[0];
  check(h && h.lb <= top - 50 && s2.digs.some((d) => d.sh), 'altes Bohrloch: sofort geweitet, Leiter bis unten');
  const n = s2.digs.length; game2.tbmTick(0.1);
  check(s2.digs.length === n, 'nur einmal');
}
done();
