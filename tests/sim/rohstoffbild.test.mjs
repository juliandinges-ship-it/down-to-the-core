// 0.5.294: jeder Rohstoff hat ein festgelegtes Aussehen (Erz mit Adern, Edelstein als Kristall …), überall dasselbe
import { check, done } from './_helpers.mjs';
globalThis.BABYLON ||= { MaterialPluginBase: class {} };
const { MATERIALS } = await import('../../src/data/catalog.js');
const { LOOK, LOADS, ART, markOf, MARK, isCrystal, crystal, LumpPlugin } = await import('../../src/render/brocken.js');
const { heapChunks, isGem, under } = await import('../../src/render/haufenform.js');
const { loadGeometry } = await import('../../src/render/bahn.js');
const all = Object.keys(MATERIALS), no = all.filter((m) => !LOOK[m]);
check(!no.length, `alle ${all.length} Rohstoffe haben ein Aussehen` + (no.length ? ': fehlt ' + no : ''));
check(all.filter((m) => m.endsWith('erz') || ['malachit', 'raseneisen', 'platin'].includes(m)).every((m) => LOOK[m][0] === ART.vein), 'jedes Erz ist Gestein mit Adern');
check(all.every((m) => isGem(m) === isCrystal(m)), 'Haufenform und Oberfläche sind sich einig, was ein Kristall ist');
check(new Set(LOADS.map(markOf)).size === LOADS.length && LOADS.every((m) => markOf(m) >= MARK), 'jede Nummer gibt es nur einmal');
const looks = LOADS.map((m) => LOOK[m].join()); check(new Set(looks).size === looks.length, 'keine zwei Rohstoffe sehen gleich aus');
const code = LumpPlugin.prototype.getCustomCode.call({}, 'vertex').CUSTOM_VERTEX_DEFINITIONS; check(!/NaN|undefined/.test(code) && (code.match(/vec4\([^v]*?\)/g) || []).length >= LOADS.length * 3, 'Farbtabelle der Grafik ist vollständig');
for (const m of ['quarz', 'diamant']) { const g = crystal(m); let out = true; for (let i = 0; i < g.positions.length; i += 3) if (g.positions[i] * g.normals[i] + g.positions[i + 1] * g.normals[i + 1] + g.positions[i + 2] * g.normals[i + 2] < 0) out = false; check(out && g.indices.length / 3 <= 24 && g.positions.every(Number.isFinite), `${m}: geschlossener Kristall mit ${g.indices.length / 3} Dreiecken`); }
const h = heapChunks({ id: 3, x: 0, y: 0, z: 0, load: { rubin: 60 } }); check(h[0].core && h[0].m === under('rubin') && h.slice(1).every((c) => c.m === (c.grit ? under('rubin') : 'rubin')), 'zwischen den Kristallen liegt Gestein');
const c = loadGeometry({ golderz: 300, granit: 200 }, 1).colors, nr = new Set(); for (let i = 3; i < c.length; i += 4) nr.add(c[i]); check(nr.size === 2 && nr.has(markOf('golderz')) && nr.has(markOf('granit')), 'Lore mit Mischung zeigt beide Rohstoffe');
done();
