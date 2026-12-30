// 0.5.341: dichte Wiese ohne Auftauchen (A47), Gleise mit eigenem mattem Material (A64)
import { readFileSync } from 'node:fs';
import { check, done } from './_helpers.mjs';
const { RINGS, STEP, fades, sizeAt, makeRing, putPatch } = await import('../../src/world/wiese.js');
const src = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const hill = (x, z) => 0.2 * x - 0.1 * z, env = { height: hill, free: (x) => x < 200, dense: () => 0.5 };
for (const [q, R] of Object.entries(RINGS)) {
  const F = fades(R), sum = (d) => sizeAt(F.near, d) + sizeAt(F.mid, d) + sizeAt(F.far, d); let low = 9, jump = 0;
  for (let d = 0; d < R.far - STEP.far - 28; d += 0.25) low = Math.min(low, sum(d));
  for (const k in F) for (let d = 0; d < R.far + 5; d += 0.1) jump = Math.max(jump, Math.abs(sizeAt(F[k], d + 0.1) - sizeAt(F[k], d)));
  check(low > 0.9, `${q}: keine kahle Lücke zwischen den Ringen (kleinster Wert ${low.toFixed(2)})`); check(jump < 0.03, `${q}: Größe ändert sich stufenlos (${jump.toFixed(3)} je 10 cm)`);
  for (const k of ['near', 'mid', 'far']) check(sizeAt(F[k], R[k] - STEP[k]) === 0, `${q}/${k}: unsichtbar, bevor neu ausgelegt wird`);
  check(sizeAt(F.far, Math.max(0, F.far[0])) === 0, `${q}: der weite Ring beginnt bei null`);
}
{ // beim Laufen: was der alte Stand zeigt, zeigt auch der neue, und umgekehrt
  const R = RINGS.mittel, F = fades(R), key = (c) => c.x.toFixed(3) + ':' + c.z.toFixed(3);
  for (const [k, cell, r0] of [['mid', R.midCell, 0], ['far', R.farCell, F.far[0] - STEP.far]]) {
    const ring = makeRing(cell, env, 11); let bad = 0, n = 0;
    for (let s = 0; s < 6; s++) { const a = s * STEP[k] * 0.7, b = a + STEP[k] * 0.7, A = new Map(ring.around(a, a, r0, R[k]).map((c) => [key(c), c])), B = new Map(ring.around(b, b, r0, R[k]).map((c) => [key(c), c]));
      for (const [m, o] of [[A, B], [B, A]]) for (const [id, c] of m) { n++; if (!o.has(id) && sizeAt(F[k], Math.hypot(c.x - b, c.z - b)) > 0.001) bad++; } }
    check(!bad, `${k}: beim Neuauslegen erscheint oder verschwindet kein sichtbares Büschel (${n} geprüft)`);
  }
}
{ const R = RINGS.mittel, ring = makeRing(R.midCell, env, 11), all = ring.around(0, 0, 0, 30), per = all.length / (Math.PI * 900); check(per > 0.5, `dicht: ${per.toFixed(2)} Büschel mit je 13 Halmgruppen je m²`);
  check(all.every((c, i) => !i || c.d >= all[i - 1].d), 'nahe zuerst (spart der Grafik Arbeit)');
  const hole = ring.around(0, 0, 0, 30, (x, z) => Math.hypot(x - 5, z) < 3); check(hole.length < all.length && hole.every((c) => Math.hypot(c.x - 5, c.z) >= 3), 'über Gruben und Maschinen wächst nichts');
  let max = 0; const M = new Float32Array(16); for (const c of all.slice(0, 200)) { putPatch(M, 0, c); for (const [x, z] of [[0.6, 0], [0, 0.6], [-0.5, 0.4]]) { const X = x * M[0] + z * M[8] + M[12], Y = x * M[1] + z * M[9] + M[13], Z = x * M[2] + z * M[10] + M[14]; max = Math.max(max, Math.abs(Y + 0.03 - hill(X, Z))); } } check(max < 1e-4, `am Hang steht jeder Halm auf dem Boden (Abweichung ${max.toFixed(6)} m)`);
  check(makeRing(R.midCell, { ...env, height: (x) => x }, 11).around(0, 0, 0, 20).length === 0, 'an steilen Wänden wächst nichts'); }
{ const R = RINGS.mittel, ring = makeRing(R.farCell, env, 31); let most = 0, x = 0; ring.around(0, 0, 0, R.far); for (let i = 0; i < 400; i++) most = Math.max(most, ring.prepare(x += 0.1, 0, R.far + STEP.far + 3)); const n = ring.cells.size; ring.around(x, 0, 0, R.far);
  check(most <= 10 && ring.cells.size - n < 10, `Vorarbeit beim Rennen (6 m/s): höchstens ${most} Plätze je Bild, beim Auslegen fehlen nur noch ${ring.cells.size - n}`); }
// Gleise: jede Farbe gehört zu einer Materialgruppe, die es wirklich gibt
{ const { FAMX, collector } = await import('../../src/render/bahnkit.js'); collector(false); const { FAM } = await import('../../src/render/srad.js'), B = src('render/bahn.js'), T = B.slice(B.indexOf('function trackMats'), B.indexOf('const seedOf')), used = [...T.matchAll(/G\.(?:box|cyl|sweep)\('(\w+)'/g)].map((m) => m[1]); used.push('holz', 'holzAlt', 'schotter', 'schotterHell', 'schotterDunkel');
  const fams = new Set(used.map((k) => (FAM[k] || FAMX[k] || ['?' + k])[0])); check([...fams].sort().join() === 'eisen,stein', `Gleise nutzen nur vorhandene Materialien (${[...fams]})`); }
done();
