// 0.5.307: Querrippen im geraden Teil werden nur noch verschoben – genau dort, wo sie vorher auch lagen
import { check, done } from './_helpers.mjs';
import { beltPath, ribs } from '../../src/render/bandgurt.js';
const W = [0.8, 0, -0.6, 0, 0.1, 0.98, 0.13, 0, 0.6, -0.17, 0.78, 0, 5, -3, 12, 1]; let n = 0, max = 0, fast = 0;
for (const [L, J] of [[6, { len: 6, h: 0 }], [2, { len: 2, h: 0, nIn: 1, nOut: 1 }], [12.2, { len: 12, h: 2.2, nIn: 1 }], [8, { len: 8, h: 0, cIn: 0.5, cOut: 0.5, bIn: 0.6, bOut: -0.7, nIn: 1, nOut: 1 }], [0.7, { len: 0.7, h: 0 }]]) for (const ph of [0, 0.31, 0.77]) {
  const p = beltPath(L, J), a = new Float32Array(16 * 300), b = new Float32Array(16 * 300), i = ribs(p, ph, W, a, 0), j = ribs({ ...p, lo: 1, hi: 0 }, ph, W, b, 0); if (p.hi > p.lo) fast++;
  check(i === j && i > 0, `${L} m: gleich viele Rippen (${i})`); for (let q = 0; q < i * 16; q++) { n++; max = Math.max(max, Math.abs(a[q] - b[q])); } }
check(max < 2e-6 && n > 1000 && fast >= 9, `gleiche Lage (größte Abweichung ${max.toExponential(1)})`); done();
