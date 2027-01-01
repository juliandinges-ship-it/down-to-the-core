import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game } from '../../src/game/game.js';
// 0.5.88: built things never vanish by themselves – belts get a longer trestle, everything else refuses the dig
const gen = makeGenerator(7), g = new VoxelGrid(gen);
const s = newState(7); s.money = 0;
let B;
const game = new Game(s, {
  insideProperty: () => true, canBuild: () => true,
  materialAt: () => 'erde',
  dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a),
  undermines: (x, y, z, R, a) => B.undermines(x, y, z, R, a),
});
B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, objs: [], col: [] });
const ground = (x, z, from) => { const h = g.raycast(x, from + 0.5, z, 0, -1, 0, 20, 0.02); return h ? h.y : -99; };
const dig = (x, z, n = 40) => {
  let ok = 0, last = null;
  for (let i = 0; i < n; i++) {
    game.digCooldown = 0; s.stamina = 999; s.carry = {};
    const y = ground(x, z, g.heightAt(x, z) + 1) - 0.05;
    last = game.dispatch({ type: 'dig', x, y, z, px: x, py: y + 1.5, pz: z - 1.5 });
    if (last.ok) { ok++; B.checkSupport(game); } else if (last.reason === 'undermine') break;
  }
  return { ok, last };
};

// ---- a belt lying on the ground: dig a pit right under it
const bx = 4, bz = 4, by = g.heightAt(bx, bz);
const belt = { t: 'band', x: bx, y: by, z: bz, yaw: 0, len: 6, h: 0, lg: 0, load: {} };
s.placed.push(belt);
const r1 = dig(bx, bz, 30);
console.log('  Grube unter dem Band:', r1.ok, 'Grabungen, Boden jetzt', (by - ground(bx, bz, by)).toFixed(2), 'm tiefer, Gestell', belt.lg, 'm');
check(r1.ok > 5 && s.placed.includes(belt), 'Band bleibt stehen, wenn darunter gegraben wird');
check(belt.lg > 0.3 && Math.abs(belt.lg - (belt.y - ground(bx, bz, by))) < 0.35, 'Band bekommt ein Gestell bis zum neuen Boden (' + belt.lg + ' m)');

// ---- a hopper: digging under it is refused, it stays and the ground stays
const hx = -6, hz = -6, hy = g.heightAt(hx, hz);
const hop = { t: 'trichter', x: hx, y: hy, z: hz, yaw: 0, load: {} };
s.placed.push(hop);
const r2 = dig(hx, hz, 30);
console.log('  Graben unter dem Trichter:', r2.ok, 'Grabungen erlaubt, dann', r2.last && r2.last.reason);
check(r2.last && !r2.last.ok && r2.last.reason === 'undermine' && r2.last.what === 'trichter', 'Graben unter dem Trichter wird verweigert (Meldung „Darunter steht …“)');
check(s.placed.includes(hop) && B.supported(hop), 'Trichter bleibt stehen und hat weiter Boden');

// ---- digging next to it (2,5 m daneben) still works
const r3 = dig(hx + 2.5, hz, 5);
check(r3.ok === 5, 'daneben graben geht weiter');
check(s.placed.includes(hop), 'Trichter steht danach immer noch');

// ---- the dry run leaves the ground untouched
const preview = g.previewDig(0, by, 0, 1, 1, () => 1);
check(preview === 1 && g.solid(0, g.heightAt(0, 0) - 0.3, 0), 'Probe-Graben ändert den Boden nicht');

done();
