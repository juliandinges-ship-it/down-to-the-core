// 0.5.238: Fahrzeugwaage – Platte und Rampe sind begehbar, Verkaufsstelle liegt auf der Platte
import { check, done } from './_helpers.mjs';
import { SCALE, scaleFloors, onScale } from '../../src/world/waage.js';
import { SHAFT } from '../../src/world/annahme.js';
import { LAYOUT, makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Controller } from '../../src/player/controller.js';
const gen = makeGenerator(3), g = new VoxelGrid(gen), y0 = gen.height(LAYOUT.buyer.x, LAYOUT.buyer.z), B = LAYOUT.buyerScale, F = scaleFloors(y0), c = new Controller(g, []); c.floors = F;
check(onScale(B.x, B.z, 0), 'die Verkaufsstelle liegt auf der Platte'); check(SHAFT.x - SHAFT.out > SCALE.x + SCALE.half + 1, 'zwischen Waage und Annahme bleibt ein Durchgang');
let top = -9; const ground = (x, z) => { for (let y = y0 + 1; y > y0 - 0.6; y -= 0.005) if (c.solidAt(x, y, z)) return y; return -9; };
check(Math.abs(ground(B.x, B.z) - (y0 + SCALE.top)) < 0.02, 'auf der Platte steht man in Plattenhöhe');
// die Halle zeigt nach −x: von vorn (kleines x) über die Rampe hinauf
let step = 0, last = null; for (let x = B.x - 6; x <= B.x; x += 0.05) { const y = ground(x, B.z); if (last !== null) step = Math.max(step, y - last); last = y; top = Math.max(top, y); }
check(step < 0.06 && Math.abs(top - y0 - SCALE.top) < 0.02, `über die Rampe hinauf ohne Stufe (größter Schritt ${(step * 100).toFixed(0)} cm)`);
let side = 0; for (let z = B.z - 3; z <= B.z + 3; z += 0.05) side = Math.max(side, Math.abs(ground(B.x, z + 0.05) - ground(B.x, z))); check(side < c.maxStep, `von der Seite: ${(side * 100).toFixed(0)} cm Stufe, noch zu schaffen`);
done();
