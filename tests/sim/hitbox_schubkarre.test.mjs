// 0.5.197: Schubkarren-Hitbox = gemessene, gedrehte Grundfläche (schmal und lang)
import { check, done } from './_helpers.mjs';
const { Controller } = await import('../../src/player/controller.js');
const { BARROW } = await import('../../src/render/models.js');
const blocked = (col, x, y, z) => Controller.prototype.blockedColliders.call({ radius: 0.3, col, ignoreCol: null, top: () => 1.66 }, x, y, z);
const mk = (size, x, z, yaw) => { const [hw, z0, z1] = BARROW[size].hit; return { obb: true, x, z, c: Math.cos(yaw), s: Math.sin(yaw), x0: -hw, x1: hw, z0, z1, minY: -0.3, maxY: 1.2 }; };
for (const size of ['klein', 'mittel', 'gross']) check(Array.isArray(BARROW[size].hit) && BARROW[size].hit[0] > 0.2, size + ': Maße vorhanden');
const k = [mk('klein', 0, 0, 0)];
check(blocked(k, 0, 0, 0.9) && !blocked(k, 0, 0, 1.1), 'klein: vorn (Rad) bis ~0,64 m fest, danach frei');
check(blocked(k, 0, 0, -0.9) && !blocked(k, 0, 0, -1.2), 'klein: hinten (Griffe) bis ~0,70 m fest');
check(blocked(k, 0.5, 0, 0) && !blocked(k, 0.65, 0, 0), 'klein: seitlich nur ~0,29 m (nicht mehr 0,42)');
const r = [mk('gross', 3, 4, Math.PI / 2)]; // gedreht: lange Seite zeigt nach +x
check(blocked(r, 3 + 1.0, 0, 4) && !blocked(r, 3 + 1.3, 0, 4) && !blocked(r, 3, 0, 4 + 0.8), 'gross, 90°: lang in x, schmal in z');
check(!blocked(k, 0, -20, 0) && !blocked(k, 0, 5, 0), 'keine Wirkung unter/über dem Karrenhöhenband');
done();
