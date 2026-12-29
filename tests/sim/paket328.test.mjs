// 0.5.328: Laden innen neu: Schubkarren auf einer Insel in der Mitte, alles andere an den Wänden, kein Gras im Laden
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
const { SHOP_WARES, SMALL_WARES, BARROWS, inShop } = await import('../../src/world/buildings.js');
const { ISLE, ISLE_Z, CAB, PODIUM, FURNITURE_SOLIDS } = await import('../../src/world/ladenmoebel.js');
const { LAYOUT } = await import('../../src/world/generator.js');
const L = LAYOUT.shop, W = (x, z) => [L.x + x * Math.cos(L.rot) + z * Math.sin(L.rot), L.z - x * Math.sin(L.rot) + z * Math.cos(L.rot)];
check(BARROWS.length === 3 && BARROWS.every(([, x]) => x - 0.53 > ISLE.x0 && x + 0.53 < ISLE.x1), 'alle drei Schubkarren passen in der Breite auf die Insel');
check(ISLE_Z - 0.87 > ISLE.z0 && ISLE_Z + 0.87 < ISLE.z1, 'auch die längste Schubkarre steht ganz auf der Insel');
check(ISLE.z0 - CAB.z1 > 1.5 && ISLE.x0 - PODIUM.x1 > 1.5 && 4.55 - ISLE.x1 > 1.5 && 3.4 - ISLE.z1 > 1.5, 'rundherum mindestens 1,5 m Platz');
check(FURNITURE_SOLIDS.some((q) => q[0] === ISLE.x0 && q[2] === ISLE.z0), 'die Insel ist fest');
check(SMALL_WARES.length === 7 && SMALL_WARES.every(([id]) => SHOP_WARES.some((w) => w.id === id)), 'Eimer, kleine Werkzeuge und Sauger sind kaufbar');
check([[0, 0], [-5.5, 3], [5.5, -4], [0, 3]].every(([x, z]) => inShop(...W(x, z))) && ![[0, 6], [8, 0], [0, -7]].some(([x, z]) => inShop(...W(x, z))), 'im Laden wächst kein Gras, draußen schon');
check(/setNoGrass\(\(x, z\) => onScale\(x, z\) \|\| inShop\(x, z\)\)/.test(readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8')), 'die Wiese fragt den Laden ab');
check(/b\.fill\.dispose\(\); lay\(b\.root/.test(readFileSync(new URL('../../src/world/buildings.js', import.meta.url), 'utf8')), 'Schubkarren schweben nicht (Füllung vor dem Aufstellen entfernt)');
done();
