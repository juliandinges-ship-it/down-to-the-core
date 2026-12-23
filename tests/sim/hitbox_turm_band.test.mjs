// 0.5.256: Turmbeine des Aufzugs und Grubenband/Förderturm des Schaufelradbaggers sind fest
import { check, done } from './_helpers.mjs';
import { Controller } from '../../src/player/controller.js';
import { liftColliders } from '../../src/game/hitbox.js';
import { pitColliders, toWorld, SRAD, liftEnds } from '../../src/game/srad.js';
const hit = (col, x, y, z) => new Controller({ sample: () => -1 }, col).blockedColliders(x, y, z);
for (const yaw of [0, 0.7, Math.PI / 2]) {
  const p = { x: 5, y: 0, z: -3, yaw }, L = liftColliders(p), w = (x, z) => [p.x + x * Math.cos(yaw) + z * Math.sin(yaw), p.z - x * Math.sin(yaw) + z * Math.cos(yaw)], at = (x, z, y = 0) => { const q = w(x, z); return hit(L, q[0], y, q[1]); }, n = yaw.toFixed(1);
  check([[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]].every(([x, z]) => at(x, z) && at(x * 1.2, z * 1.2)), `Aufzug ${n}: alle vier Beine fest`);
  let free = true; for (let z = -2; z <= 0; z += 0.05) for (const x of [-0.3, 0, 0.3]) if (at(x, z)) free = false; check(free, `Aufzug ${n}: Weg von vorn auf die Plattform frei`);
  free = true; for (let x = -2; x <= 2; x += 0.05) if (at(x, 0)) free = false; check(free, `Aufzug ${n}: seitlich (Bänder) frei`);
  check(!at(0.78, 0.78, -4) && !at(0.78, 0.78, 3.4) && at(0, 1.35), `Aufzug ${n}: im Schacht und oben frei, Winde fest`);
}
for (const t of ['srad_a', 'srad_b']) for (const yaw of [0, Math.PI / 2]) {
  const p = { t, x: 0, y: 0, z: 0, ox: 2, oz: 1, oy: 0, ry: 0, yaw, lay: 0, si: 0, g: 1 }, S = SRAD[t]; let C = pitColliders(p); const at = (v, z, y) => { const q = toWorld(p, v, z); return hit(C, q[0], y, q[1]); }, n = t + ' ' + yaw.toFixed(1);
  check(at(S.beltV, 0, 0) && at(S.beltV + 0.5, 0, 0) && !at(S.beltV + 0.75, 0, 0), n + ': Band fest, daneben frei'); check(!at(S.beltV, 0, 0.6), n + ': mit einem Sprung kommt man hinüber');
  check(at(S.beltV, S.zT, 0) && at(S.beltV, S.zT, 0.8), n + ': Förderturm fest'); check(!at(S.beltV - 0.75, 0, 0), n + ': hinter dem Band passt man durch');
  p.lay = 5; C = pitColliders(p); const fl = -5 * SRAD[t].h; check(at(S.beltV, 0, fl) && !at(S.beltV, 0, 0) && at(S.beltV, S.zT, fl / 2), n + ': sinkt mit der Grube, der Turm reicht bis zum Rand');
  const E = liftEnds(p, { groundAt: () => fl, solidAt: () => false, insideProperty: () => true, floorY: () => fl }); check(!hit(C, E.down[0], fl, E.down[2]), n + ': Ausstieg des Personenlifts unten frei');
}
done();
