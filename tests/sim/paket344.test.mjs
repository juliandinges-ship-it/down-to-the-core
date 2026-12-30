// 0.5.344: kein grelles Weiß mehr rund um Raseneisenerz, das in der Erde steckt
import { readFileSync } from 'node:fs';
import { check, done } from './_helpers.mjs';
const { HOST_LIFT, rockOf } = await import('../../src/world/gestein.js'), { makeGenerator } = await import('../../src/world/generator.js');
const lift = new Function('so', 'hs', `const max = Math.max, min = Math.min, mix = (a, b, t) => a + (b - a) * t; return ${HOST_LIFT};`), sum = (r) => r[0] + r[1] + r[2];
const soil = (w) => { const S = w.reduce((a, b) => a + b, 0); return Math.min(0.88, Math.max(0, (w[1] / S - 0.35) / 0.65)); };
let n = 0, top = 0, ore = 0; for (const seed of [1616219090, 7, 3]) { const g = makeGenerator(seed); for (let x = -14; x < 14; x += 0.9) for (let z = -14; z < 14; z += 0.9) { const h = g.height(x, z); for (let d = 1; d < 14; d += 0.45) { const v = g.vertexWeights(x, h - d, z, 1, 0, 0, h), r = v.slice(4), hs = sum(r); if (hs < 0.02 && !(r[7] > 0)) continue; n++; if (v[1] === 1 && v[2] === 0 && v[3] === 0) ore++; top = Math.max(top, hs * lift(soil(v.slice(0, 4)), hs)); } } }
check(ore > 50, `Erz in Erde kommt in den Testwelten vor (${ore} von ${n} Punkten)`);
check(top < 2.45, `kein Punkt der Wand wird heller als heller Fels (Summe ${top.toFixed(2)}, vorher bis über 7)`);
{ const r = rockOf('erde', 6, ['raseneisen', 0.3]); check(sum(r) === 0 && r[3] === -6 && Math.abs(r[7] - 0.3) < 1e-9, 'Erde mit Erz behält ihre Schichten, das Erz kommt dazu'); check(lift(0.88, 0.89) < 1.2, 'selbst eine volle Erdfarbe würde nicht mehr aufgehellt'); }
for (const f of [0.1, 0.3, 0.5, 0.7]) { const H = 1.45, so = f, hs = (1 - f) * H; check(Math.abs(hs * lift(so, hs) - H) < 0.35, `Übergang Lehm zu Erde bei ${f}: Helligkeit bleibt (${(hs * lift(so, hs)).toFixed(2)})`); }
check(/\$\{HOST_LIFT\}/.test(readFileSync(new URL('../../src/world/terrain.js', import.meta.url), 'utf8')), 'der Bodenshader benutzt diese Formel');
done();
