// Weniger Arbeit für den Grafikchip (0.5.143): dunkle Lampen überspringen, Boden zuletzt zeichnen, Texturen nur dort lesen, wo sie gebraucht werden
import { readFileSync } from 'node:fs';
import { check, done } from './_helpers.mjs';
import { skipDarkLights, drawOrder, TRI_GLSL } from '../../src/render/spar.js';
const src = '#ifdef LIGHT{X}\n#if defined(SHADOWONLY)\n#else\nvec4 diffuse{X}=light{X}.vLightDiffuse;\n#define CUSTOM_LIGHT{X}_COLOR \nLICHT\n#endif\naggShadow+=shadow;numLights+=1.0;\ndiffuseBase+=info.diffuse*shadow;\n#endif\n', S = { IncludesShadersStore: { lightFragment: src } };
check(skipDarkLights(S) === true, 'Lichtbaustein wird angepasst'); const t = S.IncludesShadersStore.lightFragment;
// wie der Präprozessor: Zeilen je nach Bedingung behalten
const run = (lit) => { const out = [], st = []; for (const l of t.split('\n')) { if (/^#if/.test(l)) st.push(/DTTC|PBR/.test(l) ? lit : /SHADOWONLY/.test(l) ? false : true); else if (/^#else/.test(l)) st.push(!st.pop()); else if (/^#endif/.test(l)) st.pop(); else if (st.every(Boolean)) out.push(l); } return { s: out.join('\n'), rest: st.length }; };
const p = run(true), q = run(false), n = (s, c) => s.split(c).length - 1; check(p.rest === 0 && n(p.s, '{') - n(p.s, '{X}') === n(p.s, '}') - n(p.s, '{X}'), 'Klammern und Bedingungen gehen auf'); check(p.s.indexOf('if (dot(') < p.s.indexOf('LICHT') && p.s.indexOf('LICHT') < p.s.indexOf('} else {') && /numLights\+=1\.;/.test(p.s), 'Lampe aus: Rechnung übersprungen, zählt aber weiter als „nicht im Schatten“'); check(!/if \(dot/.test(q.s) && q.s.includes('LICHT'), 'Sonne und Himmel bleiben unverändert');
check(skipDarkLights(S) === false && S.IncludesShadersStore.lightFragment === t, 'nur einmal anwenden'); const O = { IncludesShadersStore: { lightFragment: 'anders' } }, w = console.warn; console.warn = () => {}; check(!skipDarkLights(O) && O.IncludesShadersStore.lightFragment === 'anders' && !skipDarkLights(undefined), 'andere Babylon-Version: nichts kaputt machen'); console.warn = w;
const m = (name) => ({ getMesh: () => ({ name }) }); check([m('farTerrain'), m('skyDome'), m('tgroup_1'), m('belt_lack')].sort(drawOrder).map((x) => x.getMesh().name).join() === 'belt_lack,tgroup_1,farTerrain,skyDome', 'Reihenfolge: Bauten, Boden, Ferne, Himmel');
check(/textureGrad/.test(TRI_GLSL('a', true)) && !/textureGrad/.test(TRI_GLSL('a', false)), 'ältere Grafik (WebGL 1) bekommt die einfache Fassung');
// in den Verzweigungen des Bodens darf keine Textur ohne feste Ableitungen stehen, sonst liest Windows wieder alle
for (const f of ['src/world/terrain.js', 'src/render/wear.js']) check(!/texture2D\(dttc/.test(readFileSync(new URL('../../' + f, import.meta.url), 'utf8')), `${f}: alle Texturen mit festen Ableitungen`); done();
