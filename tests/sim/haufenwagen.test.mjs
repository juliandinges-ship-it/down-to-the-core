// Haufen und Wagen (0.5.225): der Haufen steckt nicht in der Lore
import { check, done } from './_helpers.mjs';
const { heapChunks, carsAt, coreHeight, CAR } = await import('../../src/render/haufenform.js');

const h = { id: 3, x: 0, y: 0, z: 0, load: { erde: 3000 } }, lore = { t: 'lore', x: 0, y: 0, z: 0, yaw: 0 };
const cars = carsAt(h, [lore, { t: 'lore', x: 30, y: 0, z: 0 }, { t: 'band', x: 0, y: 0, z: 0 }, { t: 'lore', x: 0, y: -20, z: 0 }]);
check(cars.length === 1, 'nur der Wagen, der im Haufen steht');
const free = heapChunks(h), cut = heapChunks(h, 1, null, cars);
const inside = (c) => Math.abs(c.x) < CAR.lore.w && Math.abs(c.z) < CAR.lore.l;
check(free.some((c) => !c.core && inside(c) && c.y > CAR.floor), 'ohne Ausweichen läge Material im Wagen');
check(!cut.some((c) => !c.core && inside(c)), 'mit Ausweichen liegt kein Brocken im Wagen');
check(cut[0].sy * coreHeight(0) <= CAR.floor + 1e-9, 'der Hügel darunter bleibt unter dem Wagenboden');
check(cut.length === free.length, 'es verschwinden keine Brocken, sie rücken zur Seite');
const turned = carsAt(h, [{ ...lore, yaw: Math.PI / 2 }]);
check(!heapChunks(h, 1, null, turned).some((c) => !c.core && Math.abs(c.x) < CAR.lore.l && Math.abs(c.z) < CAR.lore.w), 'auch bei gedrehtem Wagen');
done();
