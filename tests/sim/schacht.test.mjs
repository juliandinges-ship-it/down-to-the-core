// 0.5.243: begehbarer Schacht der Bohrmaschine – rund, mit Aufzug und Sohlen; alte Bohrlöcher werden geweitet
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { SCHACHT, inCage, atLanding, sendCage, tickCages, stopsOf, liftPoint, liftSegs, cageY, shaftFloors, railSegs, lampsOf } from '../../src/game/schacht.js';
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
const [spX, spZ] = liftPoint(sh, 0, 6), sp = [spX, top - 40 + 0.03, spZ];
check(open(sp[0], sp[1] + 1, sp[2]) && !open(sp[0], top - 40 - 0.7, sp[2]), 'Kammer offen, mit festem Boden');
const br = liftPoint(sh, 0, 2.35);
check(shaftFloors(s.shafts, br[0], top - 40, br[1]).length === 1, 'Steg zur Sohle trägt');
check(sh.lb <= top - 100, 'Aufzug reicht bis zur untersten Sohle (' + (top - sh.lb).toFixed(1) + ' m)');
check(lampsOf(sh, top - 40).length >= 6, 'Lampen im Schacht und in der Kammer');
check(railSegs(sh).length >= 15, 'Geländer um das Loch');

// ---- Aufzug: einsteigen, fahren, rufen, Gitter ----
const [cx, cz] = liftPoint(sh, 0, SCHACHT.cageAt), [lx, lz] = liftPoint(sh, 0, 2.7);
check(stopsOf(sh).map((q) => q.d).join() === '0,40,100', 'Haltestellen: oben, 40 m, 100 m');
check(inCage(s.shafts, [cx, top, cz]) === sh, 'oben im Korb');
check(!atLanding(s.shafts, [lx, top, lz]), 'Korb steht oben: nichts zu rufen');
const open2 = (c) => c.minY > 1e8;
const door = () => liftSegs(sh)[3];
check(open2(door()), 'Korbtür offen an der Haltestelle');
const drive = (y) => { check(sendCage(sh, y), 'fährt los'); let t = 0, vmax = 0; while (sh.go != null && t < 60) { const y0 = sh.cage; tickCages(s.shafts, 0.05); vmax = Math.max(vmax, Math.abs(sh.cage - y0) / 0.05); t += 0.05; } return { t, vmax }; };
let r = drive(top - 100);
check(cageY(sh) === top - 100 && r.t < 7, '100 m in ' + r.t.toFixed(1) + ' s');
check(r.vmax <= SCHACHT.speed + 0.01, 'höchstens ' + SCHACHT.speed + ' m/s');
check(inCage(s.shafts, [cx, top - 100, cz]) === sh && !inCage(s.shafts, [cx, top, cz]), 'Korb ist unten');
const call = atLanding(s.shafts, [lx, top - 40, lz]);
check(call && call.stop.d === 40, 'auf der 40-m-Sohle kann man ihn rufen');
const gates = () => liftSegs(sh).filter((c) => Math.abs(c.minY - (top - 40 - 0.3)) < 0.01 && Math.abs(c.maxY - (top - 40 + 1.5)) < 0.01).length;
check(gates() === 1, 'ohne Korb ist das Gitter zu');
sendCage(sh, top - 40); tickCages(s.shafts, 0.5);
check(!open2(door()), 'während der Fahrt ist die Korbtür zu');
while (sh.go != null) tickCages(s.shafts, 0.05);
check(gates() === 0 && open2(door()), 'Korb da: Gitter und Tür offen');
check(liftSegs(sh).length === liftSegs({ ...sh, cage: top }).length, 'Liste der Kollisionen bleibt gleich lang');

// ---- 0.5.246: Strom, Füllort und Becherband ----
{
  const { Logistics } = await import('../../src/game/logistics.js');
  const { linkOk } = await import('../../src/game/netz.js');
  const sole = s.placed.filter((p) => p.sole === 40), head = s.placed.find((p) => p.shaft === sh.id && p.t === 'trichter' && !p.sole);
  check(sole.map((p) => p.t).sort().join() === 'trichter,verteiler' && !!head, 'jede Sohle hat Verteiler und Füllort, oben steht der Bunker');
  const n = s.placed.length; game.shaftParts(); check(s.placed.length === n, 'nur einmal aufgestellt');
  const hop = sole.find((p) => p.t === 'trichter'), ver = sole.find((p) => p.t === 'verteiler'), tv = s.placed.find((p) => p.shaft === sh.id && p.t === 'verteiler' && !p.sole);
  check(open(hop.x, hop.y + 0.8, hop.z) && open(ver.x, ver.y + 0.5, ver.z), 'beides steht frei in der (8 × 8 m) Kammer');
  check(linkOk(tv, ver, () => false), 'Kabel durch den Schacht verbindet oben und Sohle');
  check(game.dispatch({ type: 'unplace', index: s.placed.indexOf(hop) }).reason === 'fixed', 'gehört fest dazu');
  const logi = new Logistics(game, () => []), feed = () => { for (let t = 0; t < 10; t += 0.1) logi.tick(0.1); };
  game.powerUse = () => null; hop.load = { sand: 100 }; feed();
  check(hop.load.sand === 100 && !head.load.sand, 'ohne Strom steht das Becherband');
  game.powerUse = () => ({}); feed();
  check(Math.abs((head.load.sand || 0) - 100) < 0.01 && !hop.load.sand, 'mit Strom landet alles oben im Bunker');
}

// ---- tiefer bohren, Maschine abbauen ----
game.dispatch({ type: 'tbmSoles', index: 0, d: 200 }); check(tb.state === 'off', 'neues Ziel: wieder startbereit');
tb.load = {}; game.dispatch({ type: 'unplace', index: 0 });
check(s.shafts.length === 1 && s.items.tbm === 1 && s.placed.length === 6, 'Maschine abgebaut: Schacht bleibt');

// ---- alter Spielstand: schmales Loch wird zum Schacht ----
{
  const g2 = new VoxelGrid(gen), w2 = { ...world, shaft: (...a) => !!g2.shaft(...a), room: (o) => !!g2.room(o) };
  const s2 = newState(2); delete s2.shafts; const game2 = new Game(s2, w2);
  s2.placed.push({ t: 'tbm', x: 8, y: top - 60, z: 0, ox: 8, oy: top, oz: 0, yaw: 0, on: false, load: {} });
  game2.tbmTick(0.1);
  const h = s2.shafts[0];
  check(h && h.lb <= top - 50 && s2.digs.some((d) => d.sh), 'altes Bohrloch: sofort geweitet, Aufzug bis unten');
  const n = s2.digs.length; game2.tbmTick(0.1);
  check(s2.digs.length === n, 'nur einmal');
}
done();
