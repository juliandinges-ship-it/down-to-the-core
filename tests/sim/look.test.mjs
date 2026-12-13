// Look update 0.5.103: worn metal (src/render/wear.js) – masks, presets, shader code, quality switch
import { check, done } from './_helpers.mjs';
const W = await import('../../src/render/wear.js');

console.log('Abnutzung: Masken');
let min = 1, max = 0, rustCover = 0, chipCover = 0, sum = 0, sum2 = 0, seam = 0;
const N = 64;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const t = W.wearTexel(x / N, y / N);
  for (const v of t) { min = Math.min(min, v); max = Math.max(max, v); }
  sum += t[0]; sum2 += t[0] * t[0];
  const chip = t[1] > 1 - W.WEAR.paint.chip * 0.45 ? 1 : 0;
  if (t[2] + chip * 0.35 > 1 - W.WEAR.paint.rust * 0.7) rustCover++; // same formula as the shader (rust grows from chips)
  chipCover += chip;
}
for (let i = 0; i < N; i++) { const a = W.wearTexel(0, i / N), b = W.wearTexel(1, i / N); seam = Math.max(seam, Math.abs(a[0] - b[0]), Math.abs(a[2] - b[2])); }
const mean = sum / (N * N), sd = Math.sqrt(sum2 / (N * N) - mean * mean);
check(min >= 0 && max <= 1, `alle Werte zwischen 0 und 1 (${min.toFixed(2)} … ${max.toFixed(2)})`);
check(sd > 0.04, `Schmutzflecken variieren (Streuung ${sd.toFixed(3)})`);
check(seam < 0.02, `Textur ist nahtlos kachelbar (Abweichung am Rand ${seam.toFixed(4)})`);
const rc = rustCover / (N * N), cc = chipCover / (N * N);
check(rc > 0.002 && rc < 0.35, `Rost bedeckt nur einen Teil der Fläche (${(rc * 100).toFixed(1)} %)`);
check(cc > 0.002 && cc < 0.4, `abgeplatzter Lack nur stellenweise (${(cc * 100).toFixed(1)} %)`);
check(Math.max(...W.wearTexel(0.3, 0.3, 1)) <= 1 && W.wearTexel(0.3, 0.3, 1)[1] === 1, 'Kratzer gehen in die Lack-Maske ein');

console.log('Abnutzung: Voreinstellungen und Shader');
for (const k of ['paint', 'paintLight', 'steel', 'steelLight', 'rubber', 'wood']) check(W.WEAR[k] && W.WEAR[k].scale > 0, `Voreinstellung „${k}“ vorhanden`);
const code = (o) => W.WearPlugin.prototype.getCustomCode.call({ o }, 'fragment');
const paint = code(W.WEAR.paint), rubber = code(W.WEAR.rubber), wood = code(W.WEAR.wood);
check(W.WearPlugin.prototype.getCustomCode.call({ o: W.WEAR.paint }, 'vertex') === null, 'nur Fragment-Shader wird verändert');
check(/dwChip = max\(/.test(paint.CUSTOM_FRAGMENT_UPDATE_ALBEDO) && /dwRust =/.test(paint.CUSTOM_FRAGMENT_UPDATE_ALBEDO), 'Lack: abgeplatzte Stellen und Rost im Shader');
check(!/dwChip = max\(/.test(rubber.CUSTOM_FRAGMENT_UPDATE_ALBEDO) && !/dwRust =/.test(rubber.CUSTOM_FRAGMENT_UPDATE_ALBEDO), 'Gummi: kein Lack, kein Rost');
check(/dwEdge/.test(paint.CUSTOM_FRAGMENT_UPDATE_ALBEDO) && /MAINUV1/.test(paint.CUSTOM_FRAGMENT_UPDATE_ALBEDO), 'abgewetzte Kanten über die Texturkoordinaten');
check(/smoothstep\(5\.0, 14\.0/.test(paint.CUSTOM_FRAGMENT_UPDATE_ALBEDO), 'Kanteneffekt nur aus der Nähe (kein Umriss in der Ferne)');
check(/normalW = normalize/.test(paint.CUSTOM_FRAGMENT_BEFORE_LIGHTS) && wood.CUSTOM_FRAGMENT_BEFORE_LIGHTS === '', 'Dellen nur, wo eingestellt (Holz ohne)');
check(/metallicRoughness = mix/.test(paint.CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS), 'blankes Metall glänzt, Rost und Staub sind matt');
for (const [n, c] of [['Lack', paint], ['Gummi', rubber], ['Holz', wood]]) {
  const all = Object.values(c).join('\n');
  const bal = (a, b) => (all.split(a).length - all.split(b).length);
  check(bal('{', '}') === 0 && bal('(', ')') === 0 && !/\$\{|undefined|NaN/.test(all), `Shader-Code ${n}: Klammern vollständig, keine offenen Platzhalter`);
}

console.log('Abnutzung: Grafikstufe');
W.setWearQuality('niedrig');
const m1 = { alpha: 1 };
check(W.wear(m1, 'paint') === m1 && !m1.dttcWear && !W.wearEnabled(), 'Stufe „Niedrig“ schaltet die Abnutzung ab');
W.setWearQuality('hoch');
check(W.wearEnabled(), 'Stufe „Hoch“ hat die Abnutzung');
const ghost = { alpha: 0.4 };
check(W.wear(ghost, 'paint') === ghost && !ghost.dttcWear, 'durchsichtige Materialien (Bau-Vorschau) bleiben unverändert');

console.log('Lampenlicht auf dem Gras (0.5.104)');
const TR = await import('../../src/world/terrain.js');
const lampCode = TR.LampLightPlugin.prototype.getCustomCode.call({}, 'fragment');
check(lampCode && /dttcL7/.test(lampCode.CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR) && /finalColor\.rgb \+= surfaceAlbedo/.test(lampCode.CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR), 'Gras bekommt das Licht der Grubenlampen (gleiche 8 Lampen wie der Boden)');
const ub = TR.LampLightPlugin.prototype.getUniforms.call({});
check(ub.ubo.length === 8 && /uniform vec4 dttcL0;/.test(ub.fragment), 'Lampen-Uniforms deklariert');
const got = [];
TR.LampLightPlugin.prototype.bindForSubMesh.call({ source: { lamps: [{ x: 1, y: 2, z: 3, r: 7 }] } }, { updateFloat4: (n, a, b, c, d) => got.push([n, a, b, c, d]) });
check(got.length === 8 && got[0][4] === 7 && got[1][2] === -9999, 'erste Lampe übergeben, freie Plätze ausgeschaltet');
const nat = (await import('fs')).readFileSync(new URL('../../src/world/nature.js', import.meta.url), 'utf8');
check(/gm\.maxSimultaneousLights = 5/.test(nat), 'Gras: Sonne, Himmel, Stirnlampe und beide Baustrahler-Lichter (5 Lichter)');

console.log('Förderband-Optik (0.5.106)');
const mdl = (await import('fs')).readFileSync(new URL('../../src/render/models.js', import.meta.url), 'utf8');
const bandSrc = mdl.slice(mdl.indexOf("type === 'band'"), mdl.indexOf("type === 'sieb'"));
check(/beltRubber', \{ color: '#3e4042'/.test(mdl), 'Gurt mittelgrau statt fast schwarz');
check(/beltGalv/.test(mdl) && !/m\.steelDark/.test(bandSrc), 'Rahmen, Beine und Gestelle verzinkt (hell)');
check(/bIdler/.test(bandSrc) && /Math\.round\(L\) - 1/.test(bandSrc), 'Tragrollen etwa jeden Meter');
const rail = bandSrc.match(/bFrameL', heavy \? [\d.]+ : 0\.06, heavy \? ([\d.]+) : [\d.]+, L \+ OV, T, \[-FW, (-?[\d.]+)/), idl = bandSrc.match(/bIdler', 0\.07, 0\.07, [^,]+, T, \[0, (-?[\d.]+)/);
check(rail && idl && (+rail[2] + +rail[1] / 2) < (+idl[1] - 0.035 + 0.02), 'Rahmen liegt unter den Rollen – Rollen von der Seite sichtbar');
check(/bReturn/.test(bandSrc), 'Untertrum (zurücklaufender Gurt) unter dem Band');
done();
