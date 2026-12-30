// 0.5.343 (A68): tracks that do not lie on the ground: a steady slope from start to end, on stands that reach down to the ground. Pure logic (no Babylon).
import { pointAt, pieceLen, isTrack } from './rails.js';
import { cutPiece } from './weichen.js';
export const HIGH = { slope: 0.225, stand: 20, every: 2.4, gap: 0.22, girder: 0.24 }; // steepest slope (m per m) · longest stand · distance between stands · below this it lies on the ground · height of the steel below the sleepers
// the line the track takes over the ground: like a tight string from start to end that lies on whatever sticks out above it (the edge of a pit, a hump).
// solid(x, y, z). Returns [[metres along the way, height]]: straight in between, as few corners as possible
export function railLine(pieces, y0, y1, solid) {
  const L = pieces.reduce((a, p) => a + pieceLen(p), 0), P = [[0, y0]]; let off = 0;
  for (const p of pieces) { const l = pieceLen(p), n = Math.max(1, Math.ceil(l / 0.3)); for (let i = 1; i <= n; i++) { const s = off + l * i / n; if (s >= L - 0.05) break; const q = pointAt(p, l * i / n), y = y0 + (y1 - y0) * s / L, c = Math.cos(q.yaw) * 0.5, m = Math.sin(q.yaw) * 0.5; let up = 0;
      for (const w of [-1, 0, 1]) { const x = q.x + c * w, z = q.z - m * w; while (up < 4 && solid(x, y + up + 0.02, z)) up += 0.05; } if (up > 0 && up < 4) P.push([s, y + up]); } off += l; }
  P.push([L, y1]);
  const H = []; for (const q of P) { while (H.length > 1) { const [a, b] = [H[H.length - 2], H[H.length - 1]]; if ((b[1] - a[1]) * (q[0] - a[0]) <= (q[1] - a[1]) * (b[0] - a[0]) + 1e-9) H.pop(); else break; } H.push(q); }
  // corners that make less than 6 cm difference are left out
  const thin = (a, b) => { let k = -1, d = 0.06; for (let i = a + 1; i < b; i++) { const e = H[i][1] - H[a][1] - (H[b][1] - H[a][1]) * (H[i][0] - H[a][0]) / (H[b][0] - H[a][0]); if (e > d) { d = e; k = i; } } return k < 0 ? [] : [...thin(a, k), H[k], ...thin(k, b)]; };
  return [H[0], ...thin(0, H.length - 1), H[H.length - 1]];
}
export const steepest = (line) => line.reduce((m, q, i) => (i ? Math.max(m, Math.abs(q[1] - line[i - 1][1]) / Math.max(0.01, q[0] - line[i - 1][0])) : 0), 0);
// the same pieces, cut at the corners of the line and with its heights (to the millimetre from joint to joint, so that nothing adds up)
export function gradePieces(pieces, line) {
  const at = (s) => { let i = 1; while (i < line.length - 1 && line[i][0] < s) i++; const a = line[i - 1], b = line[i]; return a[1] + (b[1] - a[1]) * (s - a[0]) / Math.max(1e-6, b[0] - a[0]); }, out = []; let off = 0;
  for (const p0 of pieces) { let p = { ...p0 }, l = pieceLen(p); delete p.steep; for (const [s] of line) if (s > off + 0.3 && s < off + l - 0.3) { const q = cutPiece(p, s - off); out.push(p); off += pieceLen(p); p = q; l = pieceLen(p); } out.push(p); off += l; }
  let s = 0, y = Math.round(line[0][1] * 1000) / 1000;
  return out.map((p, i) => { s += pieceLen(p); const n = Math.round((i === out.length - 1 ? line[line.length - 1][1] : at(s)) * 1000) / 1000, q = { ...p, y, h: Math.round((n - y) * 1000) / 1000 }; y = n; return q; });
}
// ground below / in the way of a piece: { why: '' | 'railBlocked' | 'railHigh', high (deepest drop) }. ray(x, y, z, len) → ground height or null, solid(x, y, z)
export function underTrack(p, ray, solid) {
  const L = pieceLen(p); let high = 0;
  for (let s = 0; s <= L + 1e-6; s += 0.4) { const P = pointAt(p, Math.min(s, L)), c = Math.cos(P.yaw), n = Math.sin(P.yaw);
    for (const w of [-0.5, 0, 0.5]) { const x = P.x + w * c, z = P.z - w * n; for (const h of [0.27, 0.75, 1.2]) if (solid(x, P.y + h, z)) return { why: 'railBlocked', high }; }
    const g = ray(P.x, P.y + 0.26, P.z, HIGH.stand + 0.5); if (g === null) return { why: 'railHigh', high: HIGH.stand }; high = Math.max(high, P.y - g); }
  return { why: '', high };
}
// cuts a piece where the ground falls away below it, so that only the part in the air stands on steel. ray(x, y, z, len) → ground height or null
export function splitHigh(p, ray) {
  const L = pieceLen(p), n = Math.max(1, Math.ceil(L / 0.25)), air = []; for (let i = 0; i <= n; i++) { const P = pointAt(p, L * i / n), c = Math.cos(P.yaw) * 0.42, m = Math.sin(P.yaw) * 0.42; air.push([-1, 0, 1].some((w) => { const g = ray(P.x + c * w, P.y + 0.26, P.z - m * w, HIGH.gap + 0.26); return g === null; })); }
  const cuts = []; for (let i = 1; i <= n; i++) if (air[i] !== air[i - 1]) cuts.push(L * (air[i] ? i - 1 : i) / n + (air[i] ? -0.25 : 0.25));
  const out = []; let q = { ...p }, off = 0; for (const s of cuts) if (s - off > 0.6 && L - s > 0.6) { const r = cutPiece(q, s - off); out.push(q); q = r; off = s; } out.push(q); return out;
}
// feet of the stands of a piece: [{ x, y (ground), z, yaw, top, len }]; taken(x, z, y, top) = something else stands there; miss = places without ground
export function standsOf(p, ray, taken = () => false, info = null) {
  if (!p.st) return []; const L = pieceLen(p), n = Math.max(1, Math.round(L / HIGH.every)), out = [];
  const at = (s) => { const P = pointAt(p, s), top = P.y - HIGH.girder + 0.04, g = ray(P.x, P.y + 0.1, P.z, HIGH.stand + 1); if (g === null) return null; return { s, x: P.x, y: g, z: P.z, yaw: P.yaw, top, len: Math.round((top - g) * 20) / 20, taken: top - g > 0.05 && taken(P.x, P.z, g, top, P.yaw) }; };
  for (let i = 0; i < n; i++) { const mid = L * (i + 0.5) / n; let q = at(mid); if (!q) { if (info) info.miss = (info.miss || 0) + 1; continue; }
    if (q.taken) { q = null; for (const o of [0.4, -0.4, 0.8, -0.8, 1.1, -1.1]) if (mid + o > 0.1 && mid + o < L - 0.1) { const k = at(mid + o); if (k && !k.taken) { q = k; break; } } }
    if (q && q.len > 0.05) out.push(q); else if (q && info) info.ground = 1; }
  return out;
}
// raised tracks are solid from the side and from below: short boxes along the piece, felt only below the rails
export function highSolids(p) {
  const L = pieceLen(p), n = Math.max(1, Math.ceil(L / 0.8)), out = [];
  for (let i = 0; i < n; i++) { const a = pointAt(p, L * i / n), b = pointAt(p, L * (i + 1) / n), y = Math.min(a.y, b.y); out.push({ seg: [a.x, a.z, b.x, b.z], r: 0.45, minY: y - 2.2, maxY: y - 0.03, under: y - HIGH.girder, prop: true }); }
  return out;
}
// track the line of sight touches: { i, x, y, z, t } (o, d = eye and direction; only raised ones, the others are found through the ground), up to t = max
export function aimTrack(placed, o, d, max, any = false) {
  let b = null;
  placed.forEach((p, i) => { if (!isTrack(p.t) || (!p.st && !any)) return; const L = pieceLen(p); if (Math.hypot(p.x - o.x, p.z - o.z) > L + max) return;
    for (let s = 0; s <= L + 1e-6; s += 0.2) { const P = pointAt(p, Math.min(s, L)), vx = P.x - o.x, vy = P.y + 0.1 - o.y, vz = P.z - o.z, t = vx * d.x + vy * d.y + vz * d.z; if (t < 0.4 || t > max) continue; const e = Math.hypot(vx - d.x * t, (vy - d.y * t) * 1.4, vz - d.z * t); if (e < 0.5 && (!b || t + e * 2 < b.v)) b = { i, x: P.x, y: P.y, z: P.z, t, v: t + e * 2 }; } });
  return b;
}
