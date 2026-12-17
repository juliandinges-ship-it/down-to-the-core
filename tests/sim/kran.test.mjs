import { check, done } from './_helpers.mjs';
import { KRAN, kranFoot, kranFromFoot } from '../../src/game/kran.js';
import { DEMAND } from '../../src/game/power.js';
for (const el of [0, 1]) for (const yaw of [0, 1.1, -2.4]) {
  const [x, z] = kranFromFoot(3, 4, yaw, el), [fx, fz] = kranFoot({ x, z, yaw, el });
  check(Math.hypot(fx - 3, fz - 4) < 1e-9, 'Fuß bleibt dort, wo man hinzielt (el ' + el + ', yaw ' + yaw + ')');
}
const [x, z] = kranFromFoot(0, 0, -Math.PI / 2, 0); // looking along +z
check(Math.abs(x) < 1e-9 && z > 1.6, 'der Arm ragt vom Spieler weg');
check(KRAN.a.legs.every(([lx]) => lx < -1.3) && KRAN.b.legs.every(([lx]) => lx < -2), 'kein Fuß über der Grube');
check(DEMAND.elkran > 0, 'Elektrokran braucht Strom');
done();
