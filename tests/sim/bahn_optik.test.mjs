// Neue Bahn (Entwurf A): die Ladung bleibt in der Mulde und unter dem Silo, sie sieht je Material anders aus,
// die Gleise liegen wie bisher, und unter dem Schotter wächst kein Gras.
import { check, done } from './_helpers.mjs';
BABYLON.Color3 = { FromHexString: (h) => ({ toLinearSpace: () => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 }) }) };
const { loadGeometry, halfAt, onTrack, WHEEL } = await import('../../src/render/bahn.js');
const { TOWER } = await import('../../src/render/maschinen2.js');
const { RAIL, planRail } = await import('../../src/game/rails.js');

const inside = (g) => { for (let i = 0; i < g.positions.length; i += 3) { const [x, y, z] = g.positions.slice(i, i + 3); if (y < 1.03 && Math.abs(x) > halfAt(y) + 0.001) return false; if (Math.abs(x) > 0.53 || Math.abs(z) > 0.64) return false; } return true; };
for (const mat of ['erde', 'kies', 'kohle', 'eisenerz', 'golderz']) for (const f of [0.1, 0.5, 1]) check(inside(loadGeometry({ [mat]: 500 * f }, f)), `${mat} ${f * 100} %: nichts ragt durch die Wand`);
const top = (g) => Math.max(...g.positions.filter((_, i) => i % 3 === 1));
const full = loadGeometry({ feldstein: 500 }, 1);
check(top(full) + 0.05 < TOWER.gate, `volle Lore passt unter den Silo-Schieber (${(top(full) + 0.05).toFixed(2)} m < ${TOWER.gate} m)`);
check(top(loadGeometry({ erde: 500 }, 1)) > top(loadGeometry({ erde: 100 }, 0.2)) + 0.2, 'mehr Menge = höherer Haufen');
check(JSON.stringify(loadGeometry({ kohle: 500 }, 1).colors) !== JSON.stringify(loadGeometry({ kies: 500 }, 1).colors), 'Kohle sieht anders aus als Kies');
check(WHEEL.x === 0.38 && WHEEL.z === 0.45 && RAIL.gap === 1.85, 'Spurweite, Radstand und Kuppelabstand wie bisher');
const route = planRail({ x: 0, y: 0, z: 0, out: 0, fixed: true }, { x: 0, z: 8 }, () => 0).pieces;
check(onTrack(route, 0, 4) && onTrack(route, 0.7, 4) && !onTrack(route, 1.5, 4), 'kein Gras im Schotter, daneben schon');
check(!onTrack(route.map((p) => ({ ...p, y: -20 })), 0, 4), 'Gleise unter Tage ändern das Gras oben nicht');
done();
