// 0.5.348: Bauvorschau immer zu sehen und mit Abstand zum Spieler, sieben Baugruppen
import { check, done } from './_helpers.mjs';
import { REACH, farAim, standOff, frontOf, redLine } from '../../src/game/vorschau.js';
import { BUILD_GROUPS, PLACEABLES } from '../../src/data/catalog.js';
import { PORT_COL } from '../../src/render/portview.js';
import { readFileSync } from 'node:fs';
// ebener Boden bei y = 0, ab z = 6 eine Grube (3 m tief)
const flat = { solid: (x, y, z) => y < (z > 6 ? -3 : 0), normalAt: () => [0, 1, 0], raycast: (x, y, z, dx, dy, dz, len) => { const g = z > 6 ? -3 : 0; return y - g <= len ? { x, y: g, z, t: y - g } : null; } };
const ray = (y) => ({ o: { x: 0, y: 1.6, z: 0 }, d: { x: 0, y, z: Math.sqrt(1 - y * y) } });
{ const q = farAim(flat, ray(0.2), 0, 0, 0, 0); check(q && q.z === 8 && q.y === -3, 'Blick in den Himmel: Vorschau bleibt vor dir auf dem Boden'); }
{ const wall = { ...flat, solid: (x, y, z) => y < 0 || z > 4.5 }; const q = farAim(wall, ray(0.2), 0, 0, 0, 0); check(q && q.z === 4, 'nicht in der Wand'); }
{ const aim = { x: 0, y: 0, z: 1.2, n: [0, 1, 0] };
  for (const id of ['ofen2', 'bagger', 'lager', 'sieb', 'generator']) { const q = standOff(flat, id, aim, 0, 0, 0, 0); check(q && q.z - frontOf(id, 0).f >= 1.29, `${id}: Vorderkante hält Abstand (${q && q.z.toFixed(1)} m)`); check(q.z < REACH, `${id}: bleibt in Reichweite`); }
  check(!standOff(flat, 'ofen2', { ...aim, z: 6 }, 0, 0, 0, 0), 'weit genug weg: bleibt genau, wo du hinzielst');
  check(!standOff(flat, 'verteiler', aim, 0, 0, 0, 0), 'Kleines bleibt, wo du hinzielst');
  check(!standOff(flat, 'ofen3', { ...aim, z: 5 }, 0, 0, 0, 3), 'nicht über die Kante einer Grube schieben'); }
{ const S = { x: 0, y: 0, z: 0 }, E = { x: 0, y: 1, z: 4 }, g = redLine('gleis', S, E), b = redLine('band', S, E); check(g.t === 'gleis' && g.z === 0 && g.len === 4 && g.h === 1, 'Gleis, das nicht geht: rot vom Start zum Ziel'); check(b.t === 'band' && b.z === 2 && b.y === 0.5, 'Band ebenso, aus der Mitte'); check(redLine('steilband', S, E).steil && redLine('band', S, { x: 0, y: 0, z: 900 }).len === 40, 'Steilband, höchstens 40 m'); }
{ const all = BUILD_GROUPS.flatMap((g) => g.items); check(BUILD_GROUPS.length === 7 && all.length === 39 && new Set(all).size === 39, 'sieben Gruppen, jedes Teil genau einmal'); check(all.every((i) => PLACEABLES.some((p) => p.id === i)) && BUILD_GROUPS.every((g) => g.items.length <= 8), 'höchstens acht Teile je Gruppe');
  const T = readFileSync(new URL('../../src/ui/i18n.js', import.meta.url), 'utf8'); for (const g of BUILD_GROUPS) check(T.split(`grp_${g.id}:`).length === 3, `Name der Gruppe ${g.id} auf Deutsch und Englisch`); }
check(PORT_COL.open[1] > 0.5 && PORT_COL.bad[1] < 0.3, 'Rot heißt nur noch „passt nicht“');
done();
