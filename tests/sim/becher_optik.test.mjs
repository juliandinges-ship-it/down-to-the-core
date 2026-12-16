// Becherwerk im Look des Förderturms (0.5.135): Geometrie ohne Fehler, passt in den Schacht, Vorschau billig, Becher laufen nahtlos um
import { check, done } from './_helpers.mjs';
import { buildBecherwerk, makeBuckets } from '../../src/render/becher.js';
const real = BABYLON, got = [], nodes = [];
class VD { applyToMesh() { got.push({ p: this.positions, n: this.normals, i: this.indices, c: this.colors }); } static ComputeNormals(p, i, n) { for (let k = 0; k < p.length; k++) n.push(k % 3 === 1 ? 1 : 0); } }
class Node { constructor(name) { this.name = name; this.position = { x: 0, y: 0, z: 0 }; nodes.push(this); } }
globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'VertexData' ? VD : k === 'TransformNode' ? Node : real[k]) });
globalThis.document ||= { createElement: () => ({ getContext: () => real.any }) };
const take = (fn) => { got.length = 0; const r = fn(); let ok = got.length > 0, tri = 0; const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const g of got) { tri += g.i.length / 3; if (g.p.length !== g.n.length || (g.c && g.c.length / 4 !== g.p.length / 3)) ok = false; for (const i of g.i) if (!(i < g.p.length / 3)) ok = false; g.p.forEach((v, k) => { if (!Number.isFinite(v) || !Number.isFinite(g.n[k])) ok = false; lo[k % 3] = Math.min(lo[k % 3], v); hi[k % 3] = Math.max(hi[k % 3], v); }); }
  return { r, ok, tri, lo, hi, n: got.length, g: got.slice() }; };
for (const len of [3, 5.3, 60]) {
  const a = take(() => buildBecherwerk({}, { len }));
  check(a.ok && a.n <= 7 && a.tri < 8000 + 1300 * len, `${len} m: ${a.n} Netze, ${Math.round(a.tri)} Dreiecke ohne Fehler`);
  check(a.lo[1] > -0.01 && a.hi[1] < len + 1.8 && a.hi[1] > len + 1.4, `${len} m: steht auf dem Boden, Kopf endet knapp 1,7 m über dem oberen Ende`);
  let w = 0; for (const g of a.g) for (let k = 0; k < g.p.length; k += 3) if (g.p[k + 1] > 1.1 && g.p[k + 1] < len + 0.4) w = Math.max(w, Math.abs(g.p[k]), Math.abs(g.p[k + 2]));
  check(w < 0.56, `${len} m: der Turm bleibt schmal genug für den Schacht (${w.toFixed(2)} m)`);
  const v = take(() => buildBecherwerk({}, { len, ghostMat: {} })); check(v.ok && v.tri < a.tri * 0.6, `${len} m: Vorschau vereinfacht (${Math.round(v.tri)} Dreiecke)`);
}
nodes.length = 0; const L = 8, b = take(() => makeBuckets({}, L)); check(b.ok && b.r.n === Math.floor((L + 0.55) / 0.48), `Becher über die ganze Höhe (${b.r.n} je Seite)`);
b.r.root.parent = { position: { x: 0, y: 0, z: 0 } }; const [up, down] = nodes.filter((x) => x.name === 'bwRunN'), u0 = up.position.y, d0 = down.position.y;
b.r.step(0.1, false, null, null); check(up.position.y === u0 && down.position.y === d0, 'ohne Material stehen die Becher');
let ok = true, rose = false; for (let i = 0; i < 300; i++) { const y = up.position.y; b.r.step(0.03, true, {}, null); if (up.position.y > y) rose = true; if (up.position.y < u0 || up.position.y >= u0 + 0.48 || Math.abs((up.position.y - u0) + (down.position.y - d0)) > 1e-6) ok = false; }
check(rose && ok, 'mit Material: hinten hoch, vorne gleich schnell runter, Versatz nie über einen Becherabstand');
for (let i = 0; i < 300; i++) b.r.step(0.03, false, null, null); const y = up.position.y; b.r.step(0.03, false, null, null); check(up.position.y === y, 'Material weg: kommt zum Stehen');
done();
