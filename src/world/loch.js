// 0.5.240: rectangular openings in the fixed landscape (outside the diggable block), used for the shaft of the Annahme.
// Triangles that touch a rectangle are cut along its sides; the parts outside stay exactly in the plane of the old triangle.
import { LAYOUT } from './generator.js';
import { SHAFT, SHAFTS } from './annahme.js';
const EPS = 1e-6;
// keep the part of polygon P (points [x, y, z]) where k·p[axis] <= k·at
function clip(P, axis, at, k) {
  const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = k * (a[axis] - at), db = k * (b[axis] - at);
    if (da <= EPS) out.push(a); if ((da < -EPS && db > EPS) || (da > EPS && db < -EPS)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } }
  return out;
}
// rects: [{ x0, x1, z0, z1 }] → { pos (extended), idx }
export function cutHoles(pos, idx, rects) {
  let tris = Array.from(idx); const P = Array.from(pos);
  for (const R of rects) { const keep = [];
    for (let t = 0; t < tris.length; t += 3) { const v = [tris[t], tris[t + 1], tris[t + 2]], q = v.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), xs = q.map((a) => a[0]), zs = q.map((a) => a[2]);
      if (Math.max(...xs) <= R.x0 || Math.min(...xs) >= R.x1 || Math.max(...zs) <= R.z0 || Math.min(...zs) >= R.z1) { keep.push(...v); continue; }
      const mid = clip(clip(q, 0, R.x0, -1), 0, R.x1, 1); // the strip between the two x sides
      for (const part of [clip(q, 0, R.x0, 1), clip(q, 0, R.x1, -1), clip(mid, 2, R.z0, 1), clip(mid, 2, R.z1, -1)]) { if (part.length < 3) continue; const base = P.length / 3; for (const p of part) P.push(...p); for (let i = 1; i < part.length - 1; i++) keep.push(base, base + i, base + i + 1); } }
    tris = keep; }
  return { pos: new Float32Array(P), idx: tris };
}
// openings in world coordinates: shaft and trench of the Annahme (given in the buyer's coordinates)
export function pitHoles() {
  const L = LAYOUT.buyer, c = Math.cos(L.rot), s = Math.sin(L.rot), W = (x, z) => [L.x + x * c + z * s, L.z - x * s + z * c], S = SHAFT;
  return [...SHAFTS.map((q) => [q.x - S.in, q.x + S.in, q.z - S.in, q.z + S.in]), [S.x - S.slot, S.x + S.slot, S.trench, S.end - 0.15]].map(([a, b, d, e]) => { const p = W(a, d), q = W(b, e); return { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]) }; });
}
