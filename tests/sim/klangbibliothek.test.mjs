import { check, done } from './_helpers.mjs';
import fs from 'node:fs';
const kat = JSON.parse(fs.readFileSync('assets/sound/katalog.json', 'utf8'));
let n = 0, missing = 0;
for (const k in kat) for (const f of kat[k].files) { n++; if (!fs.existsSync(`assets/sound/${k}/${f}`)) missing++; }
check(n === 501 && missing === 0, `alle ${n} Klangdateien aus dem Katalog liegen im Ordner`);
const lic = fs.readFileSync('docs/LIZENZEN.md', 'utf8');
check(Object.keys(kat).every((k) => lic.includes(`assets/sound/${k}`)), 'jedes Klangpaket steht in docs/LIZENZEN.md');
done();
