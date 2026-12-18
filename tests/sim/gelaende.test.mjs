// 0.5.183: kein Wohnhaus mehr, Neustart und Speichern am Minenbedarf, größeres Startgrundstück rundum
import { check, done } from './_helpers.mjs';
import { LAYOUT, PROPERTY_LEVELS, setPropertyLevel, makeGenerator, REGION } from '../../src/world/generator.js';
check(!LAYOUT.house && !LAYOUT.houseDoor, 'das Wohnhaus gibt es nicht mehr');
check(Math.hypot(LAYOUT.spawn.x - LAYOUT.shopDoor.x, LAYOUT.spawn.z - LAYOUT.shopDoor.z) < 6, 'Neustartpunkt liegt vor dem Minenbedarf');
check(Math.hypot(LAYOUT.savePost.x - LAYOUT.shopDoor.x, LAYOUT.savePost.z - LAYOUT.shopDoor.z) > 2.4 + 0.1, 'Speicherpult steht neben dem Eingang, nicht in dessen Reichweite');
const w = (L) => [L.x1 - L.x0, L.z1 - L.z0];
check(w(PROPERTY_LEVELS[0])[0] === 32 && w(PROPERTY_LEVELS[0])[1] === 32, 'Startgrundstück 32 × 32 m (vorher 25 × 25)');
let ok = true; for (let i = 1; i < PROPERTY_LEVELS.length; i++) { const a = PROPERTY_LEVELS[i - 1], b = PROPERTY_LEVELS[i]; if (!(b.x0 <= a.x0 && b.x1 >= a.x1 && b.z0 <= a.z0 && b.z1 >= a.z1)) ok = false; }
check(ok, 'jede Ausbaustufe enthält die vorige');
const lim = REGION.x0 + REGION.size; check(PROPERTY_LEVELS.every((L) => L.x0 >= REGION.x0 && L.x1 <= lim && L.z0 >= REGION.z0 && L.z1 <= lim), 'alle Stufen liegen im grabbaren Block');
const g = makeGenerator(3);
setPropertyLevel(0); check(g.insideProperty(15, 15) && !g.insideProperty(17, 0), 'Stufe 0: Grenze bei ±16 m');
setPropertyLevel(3); check(g.insideProperty(-23, 23) && !g.insideProperty(25, 0), 'Stufe 3: 48 × 48 m');
setPropertyLevel(0);
check(LAYOUT.shop.x - 6.3 > PROPERTY_LEVELS[3].x1, 'Minenbedarf bleibt außerhalb auch der größten Stufe');
done();
