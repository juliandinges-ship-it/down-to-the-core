// 0.5.268: Goldenes Westernland – Felsstufen nur außerhalb des Tals, Grundstück, Wege, See und Bach unverändert
import { check, done } from './_helpers.mjs';
import { LAND, PLANTS, rockSteps } from '../../src/world/landschaft.js';
const { makeGenerator, LAYOUT } = await import('../../src/world/generator.js');
const dvOf = (x, z) => Math.hypot(x - 12, (z + 2) * 0.85);
check([0, 7.3, 40].every((h) => rockSteps(h, 0.2, LAND.from, 99) === h), 'im Tal ändert sich keine Höhe');
check([0, 12, 55].every((h) => rockSteps(h, 0.3, 200, 5) === h), 'Ufer von Bach und See bleiben');
let flat = 0, steep = 0, back = 0, far = 0; for (let h = 0; h < 170; h += 0.25) { const a = rockSteps(h, 0, 200, 99), b = rockSteps(h + 0.25, 0, 200, 99), g = (b - a) / 0.25; if (g < 0.2) flat++; if (g > 2) steep++; if (g < 0) back++; far = Math.max(far, Math.abs(a - h)); }
check(flat > 100 && steep > 50, `Hügel haben flache Absätze und steile Wände (${flat}/${steep})`);
check(back === 0, 'keine Überhänge oder Sprünge zurück'); check(far < LAND.step / 2, `die Hügel bleiben etwa gleich hoch (höchstens ${far.toFixed(1)} m anders)`);
for (const seed of [1, 7, 12345]) { const g = makeGenerator(seed); let jump = 0; for (let x = -200; x < 200; x += 5) for (let z = -200; z < 200; z += 5) jump = Math.max(jump, Math.abs(g.height(x + 0.05, z) - g.height(x, z))); check(jump < 1, `Welt ${seed}: Gelände ohne Risse (${jump.toFixed(2)} m auf 5 cm)`); }
check([LAYOUT.shop, LAYOUT.buyer, LAYOUT.spawn, LAYOUT.sellPit].every((p) => dvOf(p.x, p.z) < LAND.from) && [[-25, -25], [25, 25], [-25, 25]].every(([x, z]) => dvOf(x, z) < LAND.from), 'Läden, Start und der ganze Grabbereich liegen im unveränderten Tal');
const Q = ['niedrig', 'mittel', 'hoch', 'ultra'].map((k) => PLANTS[k]);
check(Q.every((q, i) => !i || (q.trees > Q[i - 1].trees && q.meadow > Q[i - 1].meadow && q.stone[0] >= Q[i - 1].stone[0])), 'jede Grafikstufe zeigt mehr als die darunter');
check(Q.every((q) => q.stone[0] >= q.stone[1] && q.stone[1] >= q.stone[2]), 'ferne Felsen sind einfacher als nahe');
done();
