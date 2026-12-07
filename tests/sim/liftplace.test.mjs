import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
// placing a lift: works on a narrow shaft and on a wide pit (holes got wider in 0.5.72)
const gen = makeGenerator(6);
function tryLift(radius, depth, funnel = false) {
  const g = new VoxelGrid(gen), x = 6, z = -6, top = g.heightAt(x, z);
  for (let y = top; y > top - depth; y -= 0.3) g.dig(x, y, z, funnel ? Math.max(0.45, radius * (1 - (top - y) / depth)) : radius, 3);
  const s = newState(6); s.items.aufzug = 1;
  const game = new Game(s, { insideProperty: () => true, canBuild: () => true });
  const B = Object.create(Builder.prototype);
  Object.assign(B, { grid: g, game, scene: {}, objs: [], col: [], active: true, rot: 0, ghostOk: {}, ghostBad: {}, selId: 'aufzug', ghostType: 'aufzug', ghostH: 0, ghost: { setEnabled() {}, position: { set() {} }, rotation: {}, getChildMeshes: () => [] } });
  // the player stands on the rim and looks into the hole
  const px = x - radius - 0.8, pz = z, py = g.heightAt(px, pz);
  const hit = g.raycast(x, top + 2, z, 0, -1, 0, depth + 4);
  B.update({ x: hit.x, y: hit.y, z: hit.z, n: [0, 1, 0], dist: 3 }, 0, px, py, pz);
  return { ok: B.valid, why: B.reason, y: B.target && B.target.y, top, free: B.shaftFree };
}
const narrow = tryLift(0.75, 5);
check(narrow.ok, 'schmaler Schacht (1,5 m): Aufzug lässt sich setzen' + (narrow.ok ? '' : ' – ' + narrow.why));
const wide = tryLift(1.6, 4);
check(wide.ok, 'breite Grube (3,2 m): Aufzug lässt sich setzen' + (wide.ok ? '' : ' – ' + wide.why));

const shallow = tryLift(1.6, 1.5);
check(shallow.ok, 'flache Mulde (1,5 m): Aufzug lässt sich trotzdem setzen (Schacht wird darunter gegraben)');
const none = tryLift(0.75, 0);
check(none.ok && none.free < 0.5, 'auch auf ungegrabenem Boden setzbar, Schacht 0 m');
const funnel = tryLift(1.8, 3, true);
console.log('  Trichtergrube 3 m tief (oben 3,6 m, unten eng):', funnel.ok ? 'geht' : 'abgelehnt, frei ' + funnel.free.toFixed(1) + ' m');
check(funnel.ok, 'Trichtergrube: setzbar');
const funnel2 = tryLift(1.8, 5, true);
console.log('  Trichtergrube 5 m tief:', funnel2.ok ? 'geht' : 'abgelehnt, frei ' + funnel2.free.toFixed(1) + ' m');
done();
