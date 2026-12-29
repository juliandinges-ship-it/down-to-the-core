// 0.5.191: der Minenbedarf ist begehbar: offener Eingang, Wände/Möbel fest, Theke erreichbar
import { check, done } from './_helpers.mjs';
const { LAYOUT } = await import('../../src/world/generator.js');
const { SHOP_SOLIDS, SHOP_DOOR_HALF, shopSolidsWorld } = await import('../../src/world/buildings.js');
const { Controller } = await import('../../src/player/controller.js');

const cols = shopSolidsWorld(), R = 0.3;
const blocked = (x, z, y = 0) => Controller.prototype.blockedColliders.call({ radius: R, col: cols, ignoreCol: null }, x, y, z);
const L = LAYOUT.shop, c = Math.cos(L.rot), s = Math.sin(L.rot);
const W = (lx, lz) => [L.x + lx * c + lz * s, L.z - lx * s + lz * c];   // Laden-Koordinaten -> Welt
const at = (lx, lz) => { const [x, z] = W(lx, lz); return blocked(x, z); };

check(SHOP_DOOR_HALF >= 1.2, 'Eingang mindestens 2,4 m breit');
check(!at(0, 3.5) && !at(0, 5), 'Tür offen: mitten im Eingang und davor ist frei');
check(at(-3, 3.5) && at(3, 3.5), 'Frontwand links und rechts der Tür ist fest');
check(at(0, -4.4) && at(-5.9, 0) && at(5.9, 0), 'Rück- und Seitenwände sind fest');
check(at(-5.2, -0.6) && at(0, -3.7), 'Podest der Sauger und Schubladenschrank sind fest'); check([-2.6, 2.6].every((x) => [-2.6, -1.6, -0.6, 0.4, 1.4].every((z) => !at(x, z))) && [-1.8, 0, 1.8].every((x) => !at(x, -2.6) && !at(x, 1.1)), 'rund um die Schubkarren in der Mitte ist überall Platz zum Laufen (0.5.328)');
check(at(0, -0.6) && at(5.0, 1.6), 'Insel der Schubkarren und Theke sind fest'); check(!at(3.0, 1.6) && !at(3.9, 0.9) && !at(3.9, -0.4), 'vor dem Computer und hinter der Tür ist Platz (0.5.321)');
check(at(0, -3.9), 'Regalwand ist fest (man läuft nicht durch die Regale)');
check(!at(0, 1) && !at(-3, 1.5) && !at(3.8, 0.8), 'Gang hinter der Tür, links davon und vor der Theke ist frei');
check(blocked(...W(3.8, 1.6), 1.6) === false, 'oberhalb der Theke (Füße über 1,5 m) nicht mehr fest – nur Seitenkollision bis zur Oberkante');

// erreichbar? Raster-Suche von draußen (3 m vor der Tür) – 0,2-m-Schritte in Laden-Koordinaten
const step = 0.2, key = (i, j) => i + ',' + j, seen = new Set(), q = [[0, 30]]; seen.add(key(0, 30));
const free = (i, j) => { const [x, z] = W(i * step, j * step - 0); return !blocked(x, z); };
const reach = (lx, lz) => seen.has(key(Math.round(lx / step), Math.round(lz / step)));
while (q.length) { const [i, j] = q.shift(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (Math.abs(a) > 45 || b < -30 || b > 45 || seen.has(key(a, b)) || !free(a, b)) continue; seen.add(key(a, b)); q.push([a, b]); } }
check(reach(0, 1) && reach(-3, 1) && reach(3.8, 0.8), 'von draußen erreicht man den Gang hinter der Tür, die linke Seite und die Stelle vor der Theke');
check(reach(-4.2, 0.4) && reach(0, -2.6) && reach(2.6, -1.2) && reach(3.8, -2.8), 'man kommt vor die Sauger, hinter die Schubkarren und in die rechte Ecke');
check(reach(-4.2, 1.6) && reach(-3.4, 0.6) && reach(3.5, 0.3), 'man steht vor der Werkbank, vor der Fähigkeiten-Tafel und vor der Ausrüstungs-Tafel');
check(!reach(-4.4, 2.5), 'die Werkbank selbst ist fest');
check(!reach(0, -4.4) && !reach(0, -0.6) && !reach(-5.2, -0.6), 'Wand, Schubkarren und Sauger-Podest sind nicht begehbar');
// Theke: Kauf-Reichweite
const cw = W(3.8, 0.8), door = [LAYOUT.shopDoor.x, LAYOUT.shopDoor.z];
check(Math.hypot(cw[0] - door[0], cw[1] - door[1]) > 2.2, 'Theke liegt außerhalb der Reichweite des Eingangs-Punkts (eigener Kaufpunkt)');
check(SHOP_SOLIDS.every((r) => r[0] < r[1] && r[2] < r[3]), 'alle Kollisionsboxen sind gültig');
done();
