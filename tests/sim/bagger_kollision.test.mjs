import { check, done } from './_helpers.mjs';
import { Builder, baggerColliders } from '../../src/game/building.js';
import { Controller } from '../../src/player/controller.js';

const grid = { sample: () => -1 };
for (const yaw of [0, Math.PI / 2, 2.3]) {
  const p = { t: 'bagger', x: 10, y: 0, z: 20, yaw, on: false };
  const C = new Controller(grid, baggerColliders(p));
  const at = (side, along) => [p.x + Math.cos(yaw) * side + Math.sin(yaw) * along, p.z - Math.sin(yaw) * side + Math.cos(yaw) * along];
  const hit = (side, along, y = 0) => { const [x, z] = at(side, along); return C.blockedColliders(x, y, z); };
  check(hit(0, 0) && hit(0.95, 0) && hit(-0.95, 0) && hit(0, 1.9) && hit(0, 2.9) && hit(0, -1.6), `Richtung ${yaw.toFixed(1)}: Maschine ist fest`);
  check(!hit(1.5, 0) && !hit(0, -2.1) && !hit(0, 3.6) && !hit(1.0, 2.6), 'daneben ist frei; hinten bleibt man in Bedienweite (< 2,2 m)');
  check(!hit(0, 0, 2.5) && !hit(0, 0, -1.7), 'darüber und darunter wird nichts blockiert');
  // walking against it from the side stops you
  const [sx, sz] = at(3, 0); C.setPos(sx, 0, sz);
  for (let i = 0; i < 100; i++) { const [nx, nz] = at(3 - (i + 1) * 0.05, 0); if (!C.tryMove(nx, nz)) break; }
  check(Math.hypot(C.x - p.x, C.z - p.z) > 1.25, 'man läuft nicht mehr hindurch');
}
{ // the collider follows the machine and goes away with it
  const col = [], p = { t: 'bagger', x: 0, y: 0, z: 0, yaw: 0, on: false };
  const o = { p, node: { position: { set() {} }, rotation: {}, dispose() {} } };
  const self = { objs: [o], col };
  Builder.prototype.syncBagger.call(self, 0.1); p.z = 5; Builder.prototype.syncBagger.call(self, 0.1);
  check(col.length === 3 && Math.abs(col[0].seg[1] - 3.9) < 1e-9, 'Kollision wandert mit, ohne sich zu vervielfachen');
  Builder.prototype.despawn.call(self, o);
  check(col.length === 0, 'nach dem Abbauen ist sie weg');
}
done();
