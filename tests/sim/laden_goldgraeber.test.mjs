// 0.5.241: Goldgräber-Laden – Veranda und Ladenboden tragen, Eingang frei, Geländer fest
import { check, done } from './_helpers.mjs';
import { PORCH, PORCH_RAILS, shopFloors, nearShopFloor } from '../../src/world/laden.js';
import { shopSolidsWorld, SHOP_DOOR_HALF } from '../../src/world/buildings.js';
import { LAYOUT, makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Controller } from '../../src/player/controller.js';
const L = LAYOUT.shop, gen = makeGenerator(3), g = new VoxelGrid(gen), y0 = gen.height(L.x, L.z), W = (x, z) => [L.x + x * Math.cos(L.rot) + z * Math.sin(L.rot), L.z - x * Math.sin(L.rot) + z * Math.cos(L.rot)];
const c = new Controller(g, shopSolidsWorld().map((q) => ({ ...q, maxY: q.maxY + y0 }))); c.floors = shopFloors(y0);
const ground = (lx, lz) => { const [x, z] = W(lx, lz); for (let y = y0 + 1; y > y0 - 0.8; y -= 0.005) if (c.solidAt(x, y, z)) return y - y0; return -9; };
check(Math.abs(ground(0, 5.5) - PORCH.top) < 0.02 && Math.abs(ground(-5, 5) - PORCH.top) < 0.02, 'auf der Veranda steht man auf den Dielen'); check(Math.abs(ground(0, 1.2) - PORCH.inside) < 0.02 && Math.abs(ground(5, -3) - PORCH.inside) < 0.02, 'im Laden steht man auf dem Boden statt darin');
let step = 0, last = null; for (let z = 9; z > 0.85; z -= 0.05) { const h = ground(0, z); if (last !== null) step = Math.max(step, Math.abs(h - last)); last = h; } check(step < 0.3 && step < c.maxStep, `hinein geht es ohne Hürde (größte Stufe ${(step * 100).toFixed(0)} cm)`);
let free = true; for (let z = 8; z > 0.85; z -= 0.1) { const [x, zz] = W(0, z); if (c.blockedColliders(x, y0 + ground(0, z), zz)) free = false; } check(free, 'vom Weg bis vor die Schubkarren ist nichts im Weg');
check(PORCH_RAILS.every((q) => q[0] >= SHOP_DOOR_HALF + 1 || q[1] <= -SHOP_DOOR_HALF - 1), 'die Geländer lassen den Eingang frei'); check(nearShopFloor(...W(0, 7)) && !nearShopFloor(LAYOUT.buyerScale.x, LAYOUT.buyerScale.z), 'der Boden wird nur in der Nähe geprüft');
done();
