// 0.5.242: Größenverhältnis – große Lore kürzer, Grubenlok größer; alte Züge werden auf dem Gleis auseinandergerückt
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { RAIL, Rails, placeFrom, openEnds, buildNet, gapOf } from '../../src/game/rails.js';

const lok = { t: 'lok' }, klein = { t: 'lore' }, gross = { t: 'lore', big: 1 };
check(Math.abs(gapOf(klein, klein) - 1.85) < 1e-9, 'kleine Loren: Abstand wie bisher 1,85 m');
check(gapOf(lok, klein) >= 2.15, 'Lok–Lore: mehr Platz für die längere Lok (' + gapOf(lok, klein).toFixed(2) + ' m)');
check(gapOf(lok, gross) >= 2.62 && gapOf(gross, gross) >= 2.8, 'große Lore: Abstand passt zu 2,8 m Länge');

const s = newState(1);
const g = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1, floorY: () => 0 });
const tr = [{ t: 'gleis', x: 0, y: 0, z: -14, yaw: 0, h: 0 }];
for (let i = 0; i < 14; i++) { const e = openEnds(buildNet(tr)).sort((a, b) => b.z - a.z)[0]; tr.push(placeFrom('gleis', e, e.out, 0, 0)); }
s.placed.push(...tr);
// alter Spielstand: Lok, kleine Lore, große Lore mit den alten Abständen 1,85 / 2,45 m angekuppelt
const L = { t: 'lok', x: 0, y: 0, z: 0, yaw: 0, id: 1, cp: [2] };
const a = { t: 'lore', x: 0, y: 0, z: -1.85, yaw: 0, id: 2, cp: [1, 3], load: {} };
const b = { t: 'lore', big: 1, x: 0, y: 0, z: -4.3, yaw: 0, id: 3, cp: [2], load: {} };
s.placed.push(b, a, L);
const R = new Rails(g, () => []);
R.sync();
check(Math.abs(L.z) < 0.01, 'die Lok bleibt stehen');
check(L.z - a.z >= gapOf(L, a) - 0.03 && L.z - a.z < gapOf(L, a) + 0.1, 'kleine Lore rückt von der Lok weg (' + (L.z - a.z).toFixed(2) + ' m)');
check(a.z - b.z >= gapOf(a, b) - 0.03, 'die große Lore dahinter rückt mit (' + (a.z - b.z).toFixed(2) + ' m)');
const z = [L.z, a.z, b.z];
R.sig = ''; R.sync();
check([L.z, a.z, b.z].every((v, i) => Math.abs(v - z[i]) <= 0.06), 'erneutes Laden verschiebt (bis auf das Einrasten am Gleis) nichts mehr');
const r = R.moveConsist(L, 2);
check(r.moved > 1.9 && !r.blocked, 'der Zug fährt danach normal');
done();
