// 0.5.355 (Julian): a machine can be built into a belt that already runs. The belt is cut there, the piece in the machine's place goes,
// and both ends dock on by themselves. Taking the machine out closes the gap again. Pure logic (no Babylon).
import { ports } from './logistics.js';
// how much belt goes before and behind the middle of the machine (its ports lie exactly there)
export const INLINE = { teiler: [0.9, 0.9], zusammen: [0.8, 0.9], sieb: [0.8, 0.8], brecher: [0.95, 0.95], sortierer2: [0.9, 0.9], sortierer3: [0.9, 0.9], ofen1: [1.2, 1.2], ofen2: [1.2, 1.2], ofen3: [1.2, 1.2] };
export const FIT = { aim: 0.6, end: 0.35, rest: 0.3, slope: 0.15, step: 0.25, maxLen: 40 }; // how near you aim · free placing at an open end · shortest piece left · steepest belt · highest step to the ground
const r3 = (v) => Math.round(v * 1000) / 1000, len = (b) => b.len || 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const same = (a, b) => Math.abs(wrap((a.yaw || 0) - (b.yaw || 0))) < 0.035;
const touch = (a, b, r = 0.15) => Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < 0.2;
const usable = (b) => b.t === 'band' && !b.steil && !b.fixed;

// the belt you look at: along the ray (belts on legs too), otherwise beside the point on the ground → { b, u } (u = metres from its start)
export function beltAimed(placed, aim, ray) {
  let best = null;
  for (const b of placed) {
    if (b.t !== 'band' || b.fixed) continue; const L = len(b), A = ports(b).in, s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), k = (b.h || 0) / L;
    if (ray) { const max = Math.min(ray.len, aim && aim.t !== undefined ? aim.t + 0.3 : ray.len); if (Math.hypot(b.x - ray.o.x, b.z - ray.o.z) < L / 2 + max + 1) for (let u = 0; u <= L + 1e-6; u += 0.1) {
      const vx = A.x + s * u - ray.o.x, vy = A.y + k * u + 0.5 - ray.o.y, vz = A.z + c * u - ray.o.z, t = vx * ray.d.x + vy * ray.d.y + vz * ray.d.z; if (t < 0.4 || t > max) continue;
      const d = Math.hypot(vx - ray.d.x * t, vy - ray.d.y * t, vz - ray.d.z * t); if (d < 0.45 && (!best || d < best.d)) best = { b, u, d }; } }
    if (aim) { const u = (aim.x - A.x) * s + (aim.z - A.z) * c; if (u < 0 || u > L) continue; const d = Math.hypot(A.x + s * u - aim.x, A.z + c * u - aim.z); if (d < FIT.aim && Math.abs(A.y + k * u - aim.y) < 1 && (!best || d < best.d)) best = { b, u, d }; }
  }
  return best;
}
// all pieces that lie in one straight line with b, in running direction: [{ b, a, e }] (from / to in metres)
function lineOf(placed, b) {
  const B = placed.filter(usable), next = (p) => B.find((q) => q !== p && same(p, q) && touch(ports(p).out, ports(q).in)), prev = (p) => B.find((q) => q !== p && same(p, q) && touch(ports(q).out, ports(p).in));
  const L = [b]; for (let q = prev(b); q && !L.includes(q); q = prev(q)) L.unshift(q); for (let q = next(b); q && !L.includes(q); q = next(q)) L.push(q);
  let s = 0; return L.map((p) => { const o = { b: p, a: s, e: s + len(p) }; s = o.e; return o; });
}
// → null (no belt meant), { reason, … } or { x, y, z, yaw, gone: [belts], rests: [new belts], cut (metres of belt that go), load (what no rest could take) }
export function planInsert(placed, item, hit) {
  const D = INLINE[item]; if (!D || !hit) return null; const { b } = hit;
  if (b.steil) return { reason: 'inSteep', x: b.x, y: b.y, z: b.z, yaw: b.yaw };
  const line = lineOf(placed, b), me = line.find((q) => q.b === b), H = line[line.length - 1].e, first = ports(line[0].b).in, s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), want = me.a + hit.u;
  const yAt = (v) => { const q = line.find((o) => v <= o.e + 1e-6) || line[line.length - 1], A = ports(q.b).in; return A.y + (q.b.h || 0) * (v - q.a) / len(q.b); };
  const pos = (v) => { const q = line.find((o) => v <= o.e + 1e-6) || line[line.length - 1], A = ports(q.b).in; return { x: A.x + Math.sin(q.b.yaw || 0) * (v - q.a), z: A.z + Math.cos(q.b.yaw || 0) * (v - q.a) }; };
  const nodes = placed.filter((q) => q.yaw !== undefined || q.t === 'lore'), fed = (o) => nodes.some((q) => { const i = !line.some((l) => l.b === q) && ports(q).in; return i && Math.hypot(i.x - o.x, i.z - o.z) < (i.r || 0.95) && Math.abs(i.y - o.y) < 1; });
  if (H - want < FIT.end && !fed(ports(line[line.length - 1].b).out) && hit.open !== false) return null; // an open end: you may set the machine there as before
  const at = (v) => ({ x: r3(pos(v).x), y: r3(yAt(v)), z: r3(pos(v).z), yaw: b.yaw });
  if (H < D[0] + D[1] - 0.02) return { reason: 'inShort', need: D[0] + D[1], ...at(Math.min(H, want)) };
  // the nearest place where what is left of a piece is long enough or nothing
  const ok = (v) => { const lo = v - D[0], hi = v + D[1]; if (lo < -1e-6 || hi > H + 1e-6) return false; const A = line.find((q) => lo < q.e - 0.01), E = [...line].reverse().find((q) => hi > q.a + 0.01), p = lo - A.a, r = E.e - hi; return (p < 0.02 || p >= FIT.rest) && (r < 0.02 || r >= FIT.rest); };
  const mid = Math.max(D[0], Math.min(H - D[1], want)); let m = null;
  for (const v of [mid, ...line.flatMap((q) => [q.a + D[0], q.e - D[1]]), ...Array.from({ length: 40 }, (_, i) => mid + (i % 2 ? 1 : -1) * 0.05 * Math.ceil((i + 1) / 2))]) if (ok(v) && Math.abs(v - want) < 1.6 && (m === null || Math.abs(v - want) < Math.abs(m - want) - 1e-6)) m = v;
  if (m === null) m = mid;
  const lo = Math.max(0, m - D[0]), hi = Math.min(H, m + D[1]), out = at(m), hits = line.filter((q) => q.a < hi - 0.01 && q.e > lo + 0.01);
  if (hits.some((q) => Math.abs(q.b.h || 0) / len(q.b) > FIT.slope + 1e-6)) return { reason: 'inSlope', ...out };
  // something hands over right where the machine would be: it would lose its belt
  for (const q of nodes) { if (line.some((l) => l.b === q)) continue; const Q = ports(q); for (const key of ['out', 'R', 'L']) { const o = Q[key]; if (!o || Math.abs(o.y - out.y) > 1.2) continue; const v = (o.x - first.x) * s + (o.z - first.z) * c, d = Math.hypot(first.x + s * v - o.x, first.z + c * v - o.z); if (v > lo + 0.3 && v < hi - 0.05 && d < 0.7 && (q.t !== 'band' || line.some((l) => l.a > 0 && Math.abs(l.a - v) < 0.3))) return { reason: 'inFeed', by: q, ...out }; } }
  const gone = hits.map((q) => q.b), rests = [], load = {};
  const part = (q, a, e, yEnd, k) => { // k: 1 = its end meets the machine, 0 = its start does
    const L = e - a, y0 = k ? yAt(a) : (L >= 0.5 ? yEnd : yAt(a + 1e-5)), y1 = k ? (L >= 0.5 ? yEnd : yAt(e)) : yAt(e), A = pos(a + (k ? 0 : 1e-5)), E = pos(e), { load: _, len: _l, ...keep } = q.b;
    return { ...keep, x: r3((A.x + E.x) / 2), y: r3((y0 + y1) / 2), z: r3((A.z + E.z) / 2), h: r3(y1 - y0), len: r3(L), load: {} }; };
  const A = hits[0], E = hits[hits.length - 1];
  if (lo - A.a > 0.02) rests.push(part(A, A.a, lo, out.y, 1));
  if (E.e - hi > 0.02) rests.push(part(E, hi, E.e, out.y, 0));
  const sum = {}; for (const q of gone) for (const w in q.load || {}) sum[w] = (sum[w] || 0) + q.load[w];
  const tot = rests.reduce((q, r) => q + len(r), 0); for (const w in sum) if (sum[w] > 0) { if (tot) for (const r of rests) r.load[w] = r3(sum[w] * len(r) / tot); else load[w] = r3(sum[w]); }
  return { ...out, gone, rests, cut: r3(hi - lo), load };
}
// a new belt from S led onto the side of a belt that is there: a merger goes in and the new belt ends at it (0.5.356, Julian; splitting stays the splitter's job)
// → null or { P: plan of planInsert, end: { x, y, z, tight } } ; dock = how far before its middle a belt ends
export function planMerge(placed, S, hit, dock) {
  if (!hit) return null; const P = planInsert(placed, 'zusammen', hit); if (!P || P.reason) return P ? { P } : null;
  if (lineOf(placed, hit.b).some((q) => Math.hypot(ports(q.b).out.x - S.x, ports(q.b).out.z - S.z) < 0.2)) return null; // the line you are laying itself
  const ax = S.x - P.x, az = S.z - P.z, l = Math.hypot(ax, az); if (l < dock + 0.8) return null;
  if ((ax * Math.sin(P.yaw || 0) + az * Math.cos(P.yaw || 0)) / l > 0.65) return { P: { ...P, reason: 'inFront' } }; // from the side it flows out at
  return { P, end: { x: P.x + ax / l * dock, y: P.y + 0.3, z: P.z + az / l * dock, tight: 'zusammen' } };
}
// the machine p goes: the belts before and behind it that belong together again → null or { gone: [belts], add: belt, len (metres that are new) }
export function planClose(placed, p) {
  if (!INLINE[p.t]) return null; const P = ports(p), B = placed.filter((q) => usable(q) && same(q, p)), D = INLINE[p.t];
  const s = Math.sin(p.yaw || 0), c = Math.cos(p.yaw || 0), I = { x: p.x - s * D[0], y: p.y, z: p.z - c * D[0] };
  const a = B.find((q) => touch(ports(q).out, I, 0.2)), b = B.find((q) => q !== a && touch(ports(q).in, P.out, 0.2)); if (!a || !b || !!a.heavy !== !!b.heavy) return null;
  const S = ports(a).out, E = ports(b).in, L = Math.hypot(E.x - S.x, E.z - S.z), yaw = Math.atan2(E.x - S.x, E.z - S.z); if (L < 0.3 || Math.abs(wrap(yaw - (p.yaw || 0))) > 0.05) return null;
  const { load: _, len: _l, ...keep } = a, make = (X, Y) => { const l = Math.hypot(Y.x - X.x, Y.z - X.z); return { ...keep, x: r3((X.x + Y.x) / 2), y: r3((X.y + Y.y) / 2), z: r3((X.z + Y.z) / 2), h: r3(Y.y - X.y), len: r3(l), load: {} }; };
  // one straight, even stretch: it becomes a single piece again
  const X = ports(a).in, Y = ports(b).out, T = len(a) + L + len(b), y = (u) => X.y + (Y.y - X.y) * u / T;
  if (T <= FIT.maxLen && a.bg === b.bg && Math.abs((a.lg || 0) - (b.lg || 0)) < 0.06 && Math.abs(y(len(a)) - S.y) < 0.03 && Math.abs(y(len(a) + L) - E.y) < 0.03 && Math.abs((a.h || 0) / len(a) - (b.h || 0) / len(b)) < 0.02) {
    const add = make(X, Y); for (const q of [a, b]) for (const m in q.load || {}) if (q.load[m] > 0) add.load[m] = r3((add.load[m] || 0) + q.load[m]); return { gone: [a, b], add, len: r3(L) }; }
  return { gone: [], add: make(S, E), len: r3(L) };
}
