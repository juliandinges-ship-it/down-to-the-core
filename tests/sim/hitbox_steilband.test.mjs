// 0.5.195: Steilband hat eine Hitbox entlang der schrägen Linie, mit Durchgang darunter
import { check, done } from './_helpers.mjs';
const { Controller } = await import('../../src/player/controller.js');
const { steilColliders, vehicleTop } = await import('../../src/game/building.js');
const top = 1.66;
const blocked = (col, x, y, z, t = top) => Controller.prototype.blockedColliders.call({ radius: 0.3, col, ignoreCol: null, top: () => t }, x, y, z);
// 45°: von (z 0, y 0) nach (z 3, y 3), Mittelpunkt (0, 1.5, 1.5)
const p = { t: 'band', steil: 1, x: 0, y: 1.5, z: 1.5, yaw: 0, len: 3, h: 3 };
const col = steilColliders(p);
check(col.length >= 5 && col.every((c) => c.seg), 'Stücke entlang der Linie (' + col.length + ')');
check(blocked(col, 0, 0, 0.15), 'unteres Ende am Boden ist fest');
check(blocked(col, 0, 0, 0.6), 'Band über Kopfhöhe-Grenze: bei z 0,6 (Band ~1,1 m) fest');
check(!blocked(col, 0, 0, 2.5), 'unter dem hohen Teil (Band ~3 m) frei durchgehen');
check(!blocked(col, 1.2, 0, 0.15) && !blocked(col, -1.2, 0, 1.5), 'seitlich daneben frei');
check(!blocked(col, 0, 0, -1.0), 'vor dem unteren Ende frei');
check(blocked(col, 0, 2.6, 2.3) || blocked(col, 0, 2.2, 2.3), 'auf Höhe des Bands (auf einem Gerüst) fest');
check(!blocked(col, 0, 5, 1.5), 'weit über dem Band frei');
// steil: 70°, kurze Horizontale
const q = steilColliders({ t: 'band', steil: 1, x: 5, y: 4, z: 5, yaw: Math.PI / 2, len: 2.9, h: 8 });
check(q.length >= 13, 'steiles Band: genug kleine Stücke (' + q.length + ')');
check(blocked(q, 3.75, 0, 5) && !blocked(q, 6.2, 0, 5), 'gedreht (90°): unteres Ende bei x 3,55 fest, oberes Ende hoch darüber');
// Lore/Lok: Hitbox-Höhe über dem Gleis deckt das gemessene Modell (Lore 1,06 m, Lok 1,40 m)
check(vehicleTop('lore') >= 1.06 && vehicleTop('lok') >= 1.40, 'Lore/Lok: Hitbox mindestens so hoch wie das Modell');
done();
