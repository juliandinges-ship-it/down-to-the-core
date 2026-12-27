// 0.5.293: jeder Gegenstand, jede Fähigkeit und jeder Rohstoff hat ein eigenes Symbol, einen Namen in beiden Sprachen und (wo nötig) eine Beschreibung; kein Gras unter Paletten und Maschinen
import { check, done } from './_helpers.mjs';
import * as C from '../../src/data/catalog.js';
import { ICONS, icon } from '../../src/ui/icons.js';
import { coverOf, coverKey, coverCache } from '../../src/world/bewuchs.js';
const G = [...C.TOOLS, ...C.CONTAINERS.slice(1), ...C.PLACEABLES, ...C.GEAR, ...C.SKILLS, ...C.PERKS, ...Object.keys(C.MATERIALS).map((id) => ({ id, name: C.MATERIALS[id].name, mat: 1 }))];
const no = G.filter((x) => !ICONS[x.id]); check(!no.length, `jeder der ${G.length} Einträge hat ein Symbol` + (no.length ? ': fehlt ' + no.map((x) => x.id) : ''));
const by = new Map(); for (const x of G) { const k = icon(x.id); by.set(k, [...(by.get(k) || []), x.id]); } const dup = [...by.values()].filter((l) => new Set(l).size > 1); check(!dup.length, 'kein Symbol wird doppelt benutzt' + (dup.length ? ': ' + dup.map((l) => l.join('=')).join(', ') : ''));
check(G.every((x) => /^<svg .*<\/svg>$/s.test(icon(x.id)) && !/undefined|NaN/.test(icon(x.id))), 'alle Symbole sind vollständig'); check(G.every((x) => x.name.de && x.name.en), 'alle haben Namen auf Deutsch und Englisch');
check([...C.PLACEABLES, ...C.GEAR, ...C.PERKS].every((x) => x.desc && x.desc.de.length > 9 && x.desc.en.length > 7), 'alles aus Baumenü und Ausrüstung hat eine Beschreibung');
const s = { placed: [{ t: 'generator', x: 5, y: 0, z: 0, yaw: 0 }, { t: 'gleis', x: -10, y: 0, z: 0, yaw: 0, len: 2 }], heaps: [{ id: 1, pal: 1, x: 0, y: 0, z: 0, yaw: Math.PI / 2, load: { eisenbarren: 80 } }, { id: 2, x: 0, y: 0, z: 5, load: { erde: 80 } }] }, f = coverOf(s, 0, 0);
check(f(0, 0.7) && !f(0.8, 0) && !f(0, 1.1), 'kein Gras auf der gedrehten Palette, daneben schon'); check(f(5, 0) && f(-10, 0) && !f(0, 5) && !f(3, 0), 'auch nicht durch Generator und Gleis'); check(!f(0, 0, 9), 'nur in der Höhe, in der sie stehen');
const k = coverKey(s); s.heaps[0].x = 3; check(coverKey(s) !== k && coverOf({ placed: [], heaps: [] }, 0, 0) === null, 'Umstellen wird bemerkt');
const cc = coverCache(s); check(cc(0, 0)(3, 0, 0) && !cc(0, 0)(0, 0, 0), 'gemerkte Stellen stimmen'); s.heaps[0].x = 0; check(cc(0, 0)(0, 0.7, 0) && !cc(0, 0)(3, 0.7, 0), 'und werden nach dem Umstellen neu bestimmt');
done();
