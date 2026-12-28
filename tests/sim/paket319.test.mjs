// 0.5.319 Erdschichten und Steine in der Wand (Variante D)
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { rockOf } from '../../src/world/gestein.js';
import { LAYERS, SOIL_DEF, soilCode } from '../../src/world/erdschichten.js';
import { TOOLS } from '../../src/data/catalog.js';
check(rockOf('erde', 0, null).every((v) => v === 0) && rockOf('erde', 1.7, null)[3] === -1.7, 'Erde meldet dem Shader ihre Tiefe'); check(rockOf('erde', 1.7, null).filter((v) => v).length === 1 && rockOf('lehm', 9, null)[3] === 0 && rockOf('feldstein', 0.5, null)[3] === -0.5, 'sonst bleibt alles wie bisher'); check(rockOf('lehm', 9, ['raseneisen', 0.5])[3] > 0, 'Erz behält seinen Glanzwert');
check(LAYERS.every((l, i) => !i || l[0] >= LAYERS[i - 1][0] + LAYERS[i - 1][1]), 'Schichten überlappen nicht'); const top = LAYERS[1][0] + LAYERS[1][1] / 2, soft = TOOLS.find((t) => t.id === 'haende').soft; check(Math.abs(top - soft) < 0.1, `die dunkle Schicht reicht so tief wie die Hände (${top} m, ${soft} m)`);
const bal = (s) => ['()', '{}'].every(([a, b]) => s.split(a).length === s.split(b).length); check(bal(SOIL_DEF) && bal(soilCode(false)) && bal(soilCode(true)), 'Klammern im Shader stimmen'); check(!/undefined|NaN/.test(soilCode(false) + soilCode(true)), 'keine Lücken im Shadertext'); check(!soilCode(true).includes('eStone(') && soilCode(false).includes('dttcAir.y'), 'Niedrig ohne Steine, sonst abschaltbar');
{ const src = readFileSync(new URL('../../src/world/terrain.js', import.meta.url), 'utf8'), bad = []; for (const q of src.matchAll(/`[^`]*`/g)) for (const l of q[0].split('\n')) { const i = l.indexOf('// '); if (i >= 0 && l.slice(i).includes(';')) bad.push(l.trim().slice(0, 60)); } for (const l of (SOIL_DEF + soilCode(false)).split('\n')) { const i = l.indexOf('// '); if (i >= 0 && l.slice(i).includes(';')) bad.push(l.trim().slice(0, 60)); }
  check(!bad.length, 'kein Strichpunkt in Kommentaren im Shadertext (Babylon liest ihn als Code) ' + bad.join(' | ')); }
const main = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'); check(/settings\.stones !== false && !stonesOff/.test(main), 'Schalter in den Einstellungen wirkt sofort');
done();
