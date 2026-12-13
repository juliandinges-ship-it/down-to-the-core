import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { buildNet, openEnds, pointAt, pieceLen, railLegTo } from '../../src/game/rails.js';
// 0.5.107: Trichter-Schieber, Voll-Warnung, Gestell bis zum Boden, Gleis-Ziel dockt an Gleisende an
const gen = makeGenerator(5), g = new VoxelGrid(gen);
const s = newState(5); s.money = 50000;
let B;
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), undermines: () => null, depthAt: (x, y, z) => g.heightAt(x, z) - y });
const evs = []; game.on((e) => evs.push(e));
B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const L = new Logistics(game, () => []); B.logi = L;
const X = 40, Z = 40, y0 = g.heightAt(X, Z), sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

// --- gate ---
const H = { t: 'trichter', x: X, y: y0, z: Z, yaw: 0, load: { erde: 100 } };
const out = { t: 'band', x: X, y: y0, z: Z + 1.9, yaw: 0, len: 2, h: 0, load: {} };
const sink = { t: 'trichter', x: X, y: y0, z: Z + 3.4, yaw: Math.PI, load: {} };
s.placed.push(H, out, sink); game.pit = null;
check(!H.shut, 'neuer Trichter startet offen');
let r = game.dispatch({ type: 'hopperGate', index: 0 });
check(r.ok && r.shut && H.shut, 'E schließt den Schieber');
for (let t = 0; t < 10; t += 0.25) L.tick(0.25);
check(sum(H.load) === 100 && sum(out.load) === 0, 'Schieber zu: Trichter gibt nichts ab, sammelt nur');
r = game.dispatch({ type: 'hopperGate', index: 0 });
check(r.ok && !r.shut && !H.shut, 'E öffnet den Schieber wieder');
for (let t = 0; t < 20; t += 0.25) L.tick(0.25);
check(sum(H.load) < 1 && Math.abs(sum(out.load) + sum(sink.load) - 100) < 0.5, 'offen: alles fließt ab, nichts geht verloren');
check(game.dispatch({ type: 'hopperGate', index: 1 }).ok === false, 'Schieber nur bei Trichtern');

// --- full warning (once, again only after it has emptied) ---
evs.length = 0; H.shut = 1;
const feed = { t: 'band', x: X - 1.8, y: y0, z: Z, yaw: Math.PI / 2, len: 2, h: 0, load: { kies: 30 } };
s.placed.push(feed); H.load = { erde: 395 };
for (let t = 0; t < 10; t += 0.25) L.tick(0.25);
const full = evs.filter((e) => e.type === 'hopperFull');
check(full.length === 1 && full[0].shut === true, 'voller Trichter meldet sich genau einmal (mit Hinweis „Schieber zu“)');
check(Math.abs(sum(H.load) + sum(feed.load) - 425) < 0.5, 'Zulieferer staut sich, nichts verschwindet');
for (let t = 0; t < 10; t += 0.25) L.tick(0.25);
check(evs.filter((e) => e.type === 'hopperFull').length === 1, 'keine Dauer-Meldung, solange er voll bleibt');
s.placed.splice(s.placed.indexOf(feed), 1);

// --- stand: a hopper hanging in the air gets its legs down to the ground ---
const hy = y0 + 2.4, hang = { t: 'trichter', x: X + 10, y: g.heightAt(X + 10, Z) + 2.4, z: Z, yaw: 0, load: {} };
s.placed.push(hang);
B.checkSupport(game);
check(Math.abs((hang.lg || 0) - 2.4) < 0.2, 'schwebender Trichter bekommt ein Gestell bis zum Boden (' + (hang.lg || 0) + ' m)');
check(B.supported(hang), 'mit Gestell gilt er als abgestützt');
const low = { t: 'trichter', x: X + 14, y: g.heightAt(X + 14, Z), z: Z, yaw: 0, load: {} }; s.placed.push(low);
B.checkSupport(game);
check(!low.lg, 'Trichter am Boden bleibt ohne Gestell');

// --- rail: target snaps onto an open track end and meets it straight ---
const A = { t: 'gleis', x: 0, y: 0, z: 0, yaw: 0, h: 0, len: 6 };
const ends = openEnds(buildNet([A])), Ea = ends.find((e) => e.z > 3); // end at z = 6 heading +z
const J = { x: 8, z: 14 };
for (const [nm, out0] of [['mit Richtung', -Math.PI / 2], ['freier Start', null]]) {
  const pcs = railLegTo(J, out0, Ea);
  check(!pcs.err, 'Gleisroute zum Gleisende gefunden (' + nm + ')');
  if (pcs.err) continue;
  for (const p of pcs) p.y = 0;
  const last = pcs[pcs.length - 1], f = pointAt(last, pieceLen(last));
  check(Math.hypot(f.x - Ea.x, f.z - Ea.z) < 0.05, 'Route endet genau am Gleisende (' + nm + ', Abstand ' + Math.hypot(f.x - Ea.x, f.z - Ea.z).toFixed(3) + ' m)');
  const dy = Math.atan2(Math.sin(f.yaw - (Ea.out + Math.PI)), Math.cos(f.yaw - (Ea.out + Math.PI)));
  check(Math.abs(dy) < 0.03, 'kommt gerade an (Knick ' + (dy * 180 / Math.PI).toFixed(1) + '°)');
  const net = buildNet([A, ...pcs.map((p) => ({ ...p, h: 0 }))]);
  check(openEnds(net).length === 2, 'altes und neues Gleis sind verbunden (' + openEnds(net).length + ' offene Enden)');
  if (out0 !== null) { const d0 = Math.atan2(Math.sin(pcs[0].yaw - out0), Math.cos(pcs[0].yaw - out0)); check(Math.abs(d0) < 1e-6, 'Start behält die Richtung des Gleises, von dem es weitergeht'); }
}
// planning in the builder: aiming near a free track end snaps the target there
{
  const gx = 60, gz = 60, gy = g.heightAt(gx, gz);
  const T0 = { t: 'gleis', x: gx, y: gy, z: gz, yaw: 0, h: 0, len: 4 };
  s.placed.push(T0);
  B.rails = { net: buildNet(s.placed), sync() { this.net = buildNet(s.placed); } };
  const far = openEnds(B.rails.net).find((e) => e.z > gz + 2);
  const S = { x: gx + 6, y: g.heightAt(gx + 6, gz + 12), z: gz + 12, fixed: false };
  const pl = B.planRailLeg(S, { x: far.x + 0.7, y: far.y, z: far.z + 0.5 });
  check(!pl.err && pl.dock === 'gleis', 'Baumodus: Ziel neben einem Gleisende rastet dort ein (⚓ dockt an Gleis)');
  if (!pl.err) { const last = pl.pieces[pl.pieces.length - 1], f = pointAt(last, pieceLen(last)); check(Math.hypot(f.x - far.x, f.z - far.z) < 0.05 && Math.abs(f.y - far.y) < 0.05, 'neues Gleis endet auf Position und Höhe des alten Endes'); }
  const pl2 = B.planRailLeg(S, { x: gx + 20, y: gy, z: gz + 20 });
  check(!pl2.err && !pl2.dock, 'weit weg von Gleisenden: normales freies Ziel');
}
done();
