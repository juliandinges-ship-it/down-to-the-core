import { check, done } from './_helpers.mjs';
import { readFileSync } from 'fs';
// 0.5.108: neuer Laden – kurze Effekt-Zeile für jede Ausrüstung und jedes Bauteil
const src = readFileSync(new URL('../../src/ui/ui.js', import.meta.url), 'utf8');
const { GEAR, PLACEABLES } = await import('../../src/data/catalog.js');
const block = src.slice(src.indexOf('export const SHOP_SHORT'), src.indexOf('export const eur'));
const ids = [...block.matchAll(/(\w+): \['/g)].map((m) => m[1]);
const miss = [...GEAR, ...PLACEABLES.filter((p) => !p.hidden)].map((x) => x.id).filter((id) => !ids.includes(id));
check(!miss.length, 'jede Ausrüstung und jedes Bauteil hat eine kurze Effekt-Zeile' + (miss.length ? ' (fehlt: ' + miss.join(', ') + ')' : ''));
check([...block.matchAll(/\['([^']*)', '([^']*)'\]/g)].every((m) => m[1].length <= 48 && m[2].length <= 48), 'Effekt-Zeilen sind kurz (≤ 48 Zeichen)');
check(src.includes("['gear', L('Ausrüstung'") && src.includes("['skills', L('Fähigkeiten'") && !src.includes("['build', L('Bauteile'"), '4 Reiter im Laden: Werkzeuge, Behälter, Ausrüstung, Fähigkeiten (Bauteile liegen im Baumenü-Katalog)');
check(/Noch gesperrt/.test(src) && /Benötigt/.test(src) && /Im Besitz/.test(src), 'Abschnitte Zu kaufen / Noch gesperrt / Im Besitz');
const css = readFileSync(new URL('../../css/style.css', import.meta.url), 'utf8');
check(/\.shoptabs \{[^}]*repeat\(5, minmax\(0, 1fr\)\)/.test(css) && /\.shoptabs button \{[^}]*height: 56px/.test(css), 'Reiterleiste über die volle Breite, 56 px hoch');
done();
