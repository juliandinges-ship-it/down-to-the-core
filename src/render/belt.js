// Conveyor belts in the look of the bucket-wheel excavator's belt (0.5.134): dark troughed belt, strong yellow C-section rails,
// carrying idlers in sets of three, big end drums, dark legs. Everything of one piece goes straight into a few vertex lists
// (colour = vertex colour), so a piece is only one mesh per material family – cheap to build and to draw.
// Local frame: +z = flow, belt surface at y 0.5 (the ports), origin on the ground in the middle of the piece.
import { lumpMaterial } from './bandfluss.js';
import { MATERIALS } from '../data/catalog.js';
import { pbr } from './materials.js';
import { wear } from './wear.js';
import { sradMats, FAM } from './srad.js';

export const BELT = { // W belt width · f flat middle · rail: inner edge a, height top/bottom
  normal: { W: 0.6, top: 0.04, bot: -0.15, leg: 0.075 },
  heavy: { W: 0.95, top: 0.07, bot: -0.19, leg: 0.1 },
};
export const beltSize = (heavy) => { const B = heavy ? BELT.heavy : BELT.normal, W = B.W, f = W * 0.5; return { ...B, f, rise: (W - f) / 2 * Math.tan(0.42), a: W / 2 + 0.02, out: W / 2 + (heavy ? 0.11 : 0.09) }; };

// the rubber itself stays dark (hardly any dust on it), otherwise it would look like a board
let rubber = null;
export const rubberMat = (scene) => { if (!rubber || rubber.getScene() !== scene) rubber = wear(pbr('beltGurt', { color: '#ffffff', roughness: 0.82 }), { id: 1, chip: 0, rust: 0, dirt: 0.5, dust: 0.1, dent: 0.05, scale: 0.8 }); return rubber; };
const cols = new Map();
const colOf = (k) => { if (!cols.has(k)) { const c = BABYLON.Color3.FromHexString(FAM[k][1]).toLinearSpace(); cols.set(k, [c.r, c.g, c.b]); } return cols.get(k); };

// collects geometry per material family; `tf` maps a point / direction of the part into the piece's frame
export function collector(plain = false) { // plain = boxes without broken edges (cheap previews)
  const fam = {};
  const face = (mat, pts, n, tf, uv) => {
    const F = mat === 'hazard' ? 'hazard' : mat === 'belt' || mat === 'black' ? 'gurt' : FAM[mat][0], g = fam[F] || (fam[F] = { p: [], n: [], u: [], c: [], i: [] }), b = g.p.length / 3, c = mat === 'hazard' ? [1, 1, 1] : colOf(mat);
    const P = pts.map((q) => tf(q, 1)), NN = Array.isArray(n[0]) ? n.map((q) => tf(q, 0)) : null, N = NN ? NN[0] : tf(n, 0), U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    P.forEach((q, k) => { g.p.push(q[0], q[1], q[2]); const no = NN ? NN[k] : N; g.n.push(no[0], no[1], no[2]); const w = U[k % U.length]; g.u.push(w[0], w[1]); g.c.push(c[0], c[1], c[2], 1); });
    for (let k = 1; k < P.length - 1; k++) { const a = P[0], d = P[k], e = P[k + 1], u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
      const t = (u[1] * v[2] - u[2] * v[1]) * N[0] + (u[2] * v[0] - u[0] * v[2]) * N[1] + (u[0] * v[1] - u[1] * v[0]) * N[2]; g.i.push(b, ...(t > 0 ? [b + k + 1, b + k] : [b + k, b + k + 1])); }
  };
  const E = [[0.5, 0.5]];
  // box with broken edges; R = optional rotation of the box itself
  const box = (mat, w, h, d, x, y, z, tf, c = 0.01, R = null) => {
    const H = [w / 2, h / 2, d / 2]; c = plain ? 0 : Math.min(c, H[0] * 0.5, H[1] * 0.5, H[2] * 0.5);
    const T = (q, k) => { const r = R ? R(q) : q; return tf(k ? [r[0] + x, r[1] + y, r[2] + z] : r, k); };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3;
      for (const s of [-1, 1]) { const q = (i, j) => { const v = [0, 0, 0]; v[a] = s * H[a]; v[b] = i * (H[b] - c); v[e] = j * (H[e] - c); return v; }, n = [0, 0, 0]; n[a] = s; face(mat, [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], n, T); }
      if (!plain) for (const s of [-1, 1]) for (const r of [-1, 1]) { const q = (k, j) => { const v = [0, 0, 0]; v[b] = s * (H[b] - (k ? c : 0)); v[e] = r * (H[e] - (k ? 0 : c)); v[a] = j * H[a]; return v; }, n = [0, 0, 0]; n[b] = s * 0.7071; n[e] = r * 0.7071; face(mat, [q(0, -1), q(1, -1), q(1, 1), q(0, 1)], n, T, E); } }
  };
  // round part along an axis given by R (default: across, x)
  const cyl = (mat, d, len, x, y, z, tf, seg = 14, R = null, cap = true) => {
    const T = (q, k) => { const r = R ? R(q) : q; return tf(k ? [r[0] + x, r[1] + y, r[2] + z] : r, k); }, r = d / 2, at = (i) => [Math.sin(i / seg * 2 * Math.PI), Math.cos(i / seg * 2 * Math.PI)];
    for (let i = 0; i < seg; i++) { const A = at(i), B = at(i + 1), M = at(i + 0.5); face(mat, [[-len / 2, A[0] * r, A[1] * r], [len / 2, A[0] * r, A[1] * r], [len / 2, B[0] * r, B[1] * r], [-len / 2, B[0] * r, B[1] * r]], [0, M[0], M[1]], T, E); }
    if (cap) for (const s of [-1, 1]) face(mat, Array.from({ length: seg }, (_, i) => { const A = at(i); return [s * len / 2, A[0] * r, A[1] * r]; }), [s, 0, 0], T, E);
  };
  // profile [x, y] (closed, any direction) drawn along z; the ends may be mitred: z0(x), z1(x)
  const extrude = (mat, prof, z0, z1, tf, caps = true) => {
    let area = 0; prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]; area += p[0] * q[1] - q[0] * p[1]; }); const o = area > 0 ? 1 : -1;
    prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; face(mat, [[p[0], p[1], z0(p[0])], [q[0], q[1], z0(q[0])], [q[0], q[1], z1(q[0])], [p[0], p[1], z1(p[0])]], [o * (q[1] - p[1]) / l, -o * (q[0] - p[0]) / l, 0], tf, l < 0.06 ? E : null); });
    if (caps) for (const [f, s] of [[z0, -1], [z1, 1]]) for (const part of convex(prof)) face(mat, part.map((p) => [p[0], p[1], f(p[0])]), [0, 0, s], tf, E);
  };
  // the same profile turned round the joint (outside of a bend): angle 0 = +z, positive towards +x
  const turn = (mat, prof, a0, a1, cy, cz, tf) => {
    const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 0.2)); let area = 0; prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]; area += p[0] * q[1] - q[0] * p[1]; }); const o = area > 0 ? 1 : -1;
    for (let k = 0; k < n; k++) { const A = a0 + (a1 - a0) * k / n, B = a0 + (a1 - a0) * (k + 1) / n, M = (A + B) / 2;
      prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nr = o * (q[1] - p[1]) / l, ny = -o * (q[0] - p[0]) / l; if (p[0] < 1e-6 && q[0] < 1e-6) return;
        face(mat, [[Math.sin(A) * p[0], cy + p[1], cz + Math.cos(A) * p[0]], [Math.sin(A) * q[0], cy + q[1], cz + Math.cos(A) * q[0]], [Math.sin(B) * q[0], cy + q[1], cz + Math.cos(B) * q[0]], [Math.sin(B) * p[0], cy + p[1], cz + Math.cos(B) * p[0]]], [Math.sin(M) * nr, ny, Math.cos(M) * nr], tf, E); }); }
  };
  // profile swept along a curve: at(t) → frame(q, k) (k = 1 point, 0 direction); normals follow the curve, so it looks round
  const sweep = (mat, prof, at, n) => {
    let area = 0; prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]; area += p[0] * q[1] - q[0] * p[1]; }); const o = area > 0 ? 1 : -1, F = Array.from({ length: n + 1 }, (_, k) => at(k / n));
    for (let k = 0; k < n; k++) prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nr = [o * (q[1] - p[1]) / l, -o * (q[0] - p[0]) / l, 0], A = F[k], B = F[k + 1], na = A(nr, 0), nb = B(nr, 0);
      face(mat, [A([p[0], p[1], 0], 1), A([q[0], q[1], 0], 1), B([q[0], q[1], 0], 1), B([p[0], p[1], 0], 1)], [na, na, nb, nb], (v) => v, l < 0.06 ? E : [[0, k / n], [1, k / n], [1, (k + 1) / n], [0, (k + 1) / n]]); });
  };
  return { fam, face, box, cyl, extrude, turn, sweep };
}
// the C-section is not convex: split it for its end caps (other profiles are passed through)
const convex = (p) => (p.length === 8 ? [[p[0], p[1], p[2], p[3]], [p[0], p[3], p[4], p[7]], [p[4], p[5], p[6], p[7]]] : [p]);
export const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; };
export const UP = (q) => [q[2], q[0], q[1]]; // cylinder standing upright

/* Round bends (0.5.142): both belts of a joint end `cut` metres before it, the later-built one carries the arc in between.
   arcOf(J, end, len, h): end 0 = at the start (bendIn), 1 = at the end → { R, B, len, at(t) } in the piece's frame, t = 0 … 1 with the flow; null = no arc */
export const ARC = { normal: 0.95, heavy: 1.35 };
export function arcOf(J, end, len, h = 0) {
  const b = end ? J.bendOut : J.bendIn, d = end ? J.cOut : J.cIn; if (!d || !b || !(end ? J.hubOut : J.hubIn)) return null;
  const s = Math.sign(b), B = Math.abs(b), R = d / Math.tan(B / 2), own = h / len, m0 = end ? own : J.mIn || 0, m1 = end ? J.mOut || 0 : own, yJ = 0.5 + (end ? h : -h) / 2, ya = yJ - m0 * d, yb = yJ + m1 * d;
  return { R, B, len: R * B, flat: !m0 && !m1, at(t) {
    const a = end ? B * t : B * (1 - t), x = s * R * (1 - Math.cos(a)), z = end ? len / 2 - d + R * Math.sin(a) : -len / 2 + d - R * Math.sin(a), H = end ? s * a : -s * a, y = (1 - t) * (1 - t) * ya + 2 * t * (1 - t) * yJ + t * t * yb, w = Math.atan(m0 + (m1 - m0) * t);
    const sH = Math.sin(H), cH = Math.cos(H), sw = Math.sin(w), cw = Math.cos(w);
    return (q, k = 1) => [k * x + q[0] * cH - q[1] * sH * sw + q[2] * sH * cw, k * y + q[1] * cw + q[2] * sw, k * z - q[0] * sH - q[1] * cH * sw + q[2] * cH * cw]; } };
}

/* opts: len, h (rise), heavy, steil, legs [{s, len}], lg, hubIn/hubOut (this piece carries the joint),
   bendIn/bendOut (turn at that end, + = to the right), nIn/nOut (a belt is connected there) */
export function buildBelt(scene, ghost, opts = {}) {
  const heavy = !!opts.heavy, steil = !!opts.steil, S = beltSize(heavy), h = opts.h || 0, len = opts.len || 2, real = !ghost;
  const L = real ? Math.hypot(len, h) : len, ang = Math.atan2(h, len), ca = Math.cos(ang), sa = Math.sin(ang);
  const root = new BABYLON.TransformNode('pl_band', scene), T = new BABYLON.TransformNode('bTilt', scene); T.parent = root; T.position.y = 0.5; T.rotation.x = -ang; if (ghost) T.scaling.z = Math.hypot(len, h) / len;
  root.metadata = { tilt: T };
  const G = collector(), id = (q) => q, up = (q, k) => (k ? [q[0], q[1] + 0.5, q[2]] : q);
  const tl = ghost ? id : (q, k) => [q[0], (k ? 0.5 : 0) + q[1] * ca + q[2] * sa, q[2] * ca - q[1] * sa]; // along the belt
  const PI = Math.PI, bi = opts.bendIn || 0, bo = opts.bendOut || 0, OV = 0.015;
  // mitred ends: on the inside of a bend everything gets shorter, outside the turned corner takes over
  const mi = (b) => Math.min(2.4, Math.tan(Math.min(2.5, Math.abs(b)) / 2), L * 0.45 / S.out);
  const ci = real ? (opts.cIn || 0) / ca : 0, co = real ? (opts.cOut || 0) / ca : 0, za = -L / 2 + ci, zb = L / 2 - co, Ls = zb - za, zm = (za + zb) / 2; // straight part
  const z0 = (x) => (ci ? za : -L / 2 - (bi ? 0 : OV) + (bi * x > 0 ? Math.abs(x) * mi(bi) : 0)), z1 = (x) => (co ? zb : L / 2 + (bo ? 0 : OV) - (bo * x > 0 ? Math.abs(x) * mi(bo) : 0));
  const f2 = S.f / 2, w2 = S.W / 2, th = 0.022, rise = S.rise, a = S.a, o = S.out, t = heavy ? 0.035 : 0.028;
  const mid = [[-f2, 0], [f2, 0], [f2, -th], [-f2, -th]], side = (s) => [[s * f2, 0], [s * w2, rise], [s * w2, rise - th], [s * f2, -th]];
  const rail = (s) => [[s * a, S.bot], [s * o, S.bot], [s * o, S.bot + t], [s * (a + t), S.bot + t], [s * (a + t), S.top - t], [s * o, S.top - t], [s * o, S.top], [s * a, S.top]];
  const cable = [[-o - 0.065, S.bot + 0.015], [-o - 0.015, S.bot + 0.015], [-o - 0.015, S.bot + 0.065], [-o - 0.065, S.bot + 0.065]];
  G.extrude('belt', mid, z0, z1, tl);
  for (const s of [-1, 1]) {
    G.extrude('belt', side(s), z0, z1, tl); G.extrude('paint', rail(s), z0, z1, tl);
    if (heavy && s < 0) G.extrude('belt', cable, z0, z1, tl); // the power cable clipped to the frame
    if (heavy) { const x = s * (a + t + 0.004), y0 = S.bot + t, y1 = S.top - t, A = z0(x) + 0.02, B = z1(x) - 0.02, u = (B - A) / (y1 - y0) / 2; if (B > A) G.face('hazard', [[x, y0, A], [x, y0, B], [x, y1, B], [x, y1, A]], [s, 0, 0], tl, [[0, 0], [u, 0], [u, 1], [0, 1]]); }
  }
  // corner of a bend: the trough and the rail run round the outside
  const corner = (z, y, b, end) => { const s = Math.sign(b) || 1, A = -s * PI / 2, B = end ? A + b : A - b; if (Math.abs(b) < 0.03) return;
    G.turn('belt', [[0, 0], [f2, 0], [w2, rise], [w2, rise - th], [f2, -th], [0, -th]], A, B, y, z, id); G.turn('paint', rail(1), A, B, y, z, id);
    G.cyl('frame', S.W * 0.8, 0.07, 0, y - 0.1, z, id, 20, UP); G.cyl('steel', S.W * 0.5, 0.05, 0, y - 0.16, z, id, 18, UP); };
  // round bend: trough, rails and return belt swept along the arc, idlers on cross bars underneath
  const bow = (A) => { const N = Math.max(3, Math.ceil(A.B / 0.11)), k = Math.max(1, Math.round(A.len / 0.6)), yr = S.bot - 0.03, hw = S.W * 0.45, y = -th - 0.044, rr = heavy ? 0.1 : 0.08;
    G.sweep('belt', mid, A.at, N); for (const s of [-1, 1]) { G.sweep('belt', side(s), A.at, N); G.sweep('paint', rail(s), A.at, N); }
    if (heavy) G.sweep('belt', cable, A.at, N);
    G.sweep('belt', [[-hw, yr - 0.008], [hw, yr - 0.008], [hw, yr + 0.008], [-hw, yr + 0.008]], A.at, N);
    if (heavy) for (const s of [-1, 1]) { const x = s * (a + t + 0.004), y0 = S.bot + t, y1 = S.top - t, r = A.len / (y1 - y0) / 2; for (let i = 0; i < N; i++) { const P = A.at(i / N), Q = A.at((i + 1) / N); G.face('hazard', [P([x, y0, 0]), Q([x, y0, 0]), Q([x, y1, 0]), P([x, y1, 0])], P([s, 0, 0], 0), id, [[r * i / N, 0], [r * (i + 1) / N, 0], [r * (i + 1) / N, 1], [r * i / N, 1]]); } }
    for (let i = 0; i < k; i++) { const T = A.at((i + 0.5) / k); G.cyl('steel', rr, S.f * 0.96, 0, y, 0, T, 12); for (const s of [-1, 1]) G.cyl('steel', rr, Math.hypot(w2 - f2, rise) * 0.92, s * (f2 + w2) / 2 + s * 0.012, y + rise / 2, 0, T, 10, rotZ(s * 0.42)); G.box('frame', 2 * a + 0.01, 0.045, 0.06, 0, S.bot + 0.04, 0, T, 0.006); for (const s of [-1, 1]) G.cyl('steel', 0.036, 0.016, s * (a + t + 0.008), S.bot + 0.06, 0, T, 6); } };
  const A0 = real && arcOf(opts, 0, len, h), A1 = real && arcOf(opts, 1, len, h);
  if (A0) bow(A0); else if (opts.hubIn && !ci) corner(-len / 2, 0.5 - h / 2, bi, 0);
  if (A1) bow(A1); else if (opts.hubOut && !co) corner(len / 2, 0.5 + h / 2, bo, 1);
  // plates with a bolt over the seams of the rails
  for (const [z, b, sl] of [[za, ci ? 0 : bi, opts.hubIn || opts.nIn], [zb, co ? 0 : bo, opts.hubOut || opts.nOut]]) if (!b && sl) for (const s of [-1, 1]) { const e = Math.sign(z); G.cyl('paint', S.top - S.bot + 0.03, 0.02, s * (o + 0.006), (S.top + S.bot) / 2, z, tl, 18); G.cyl('steel', 0.055, 0.02, s * (o + 0.022), (S.top + S.bot) / 2, z - e * 0.001, tl, 6); }
  // carrying idlers: sets of three on a cross bar, return belt and its rollers below
  const n = Math.max(1, Math.round(Ls)), wing = Math.hypot(w2 - f2, rise), rd = heavy ? 0.1 : 0.08;
  for (let i = 0; i < n; i++) { const z = za + (i + 0.5) * Ls / n, y = -th - rd / 2 - 0.004;
    G.cyl('steel', rd, S.f * 0.96, 0, y, z, tl, 12);
    for (const s of [-1, 1]) { G.cyl('steel', rd, wing * 0.92, s * (f2 + w2) / 2 + s * 0.012, y + rise / 2, z, tl, 10, rotZ(s * 0.42)); G.box('frame', 0.03, rise + 0.1, 0.05, s * (f2 + 0.004), y - 0.02, z, tl, 0.004); }
    G.box('frame', 2 * a + 0.01, 0.045, 0.06, 0, S.bot + 0.04, z, tl, 0.006);
    for (const s of [-1, 1]) G.cyl('steel', 0.036, 0.016, s * (a + t + 0.008), S.bot + 0.06, z, tl, 6);
    if (!steil && i % 2 === 0) G.cyl('steel', 0.07, S.W * 0.94, 0, S.bot - 0.075, z, tl, 10); }
  if (!steil) { G.box('belt', S.W * 0.9, 0.016, Math.max(0.1, Ls - (ci ? 0 : 0.05) - (co ? 0 : 0.05)), 0, S.bot - 0.03, zm, tl, 0.003); if (heavy || n > 1) for (const s of [-1, 1]) for (let i = 0; i < n; i += 2) G.box('frame', 0.03, 0.12, 0.05, s * (S.W * 0.49), S.bot - 0.045, za + (i + 0.5) * Ls / n, tl, 0.004); }
  // end drums with bearing blocks; the free head of a line carries the drive
  const drum = (z, d) => { G.cyl('steel', d, S.W * 0.98, 0, -th - d / 2, z, tl, 20); G.cyl('frame', d * 0.32, 2 * o + 0.06, 0, -th - d / 2, z, tl, 10);
    for (const s of [-1, 1]) { const y = -th - d / 2; G.box('frame', 0.06, 0.13, 0.17, s * (o + 0.02), y, z, tl, 0.02); G.cyl('steel', 0.07, 0.03, s * (o + 0.055), y, z, tl, 12); for (const q of [-1, 1]) G.cyl('steel', 0.03, 0.02, s * (o + 0.055), y + 0.045 * q, z + 0.06 * q, tl, 6); } };
  const D = heavy ? 0.22 : 0.17;
  if (!opts.hubIn && !opts.nIn) drum(-L / 2 + D * 0.55, D);
  if (!opts.hubOut && !opts.nOut) { drum(L / 2 - D * 0.55, D);
    if (real && L > 1.2) { const k = heavy ? 1.25 : 1, x = o + 0.05, z = L / 2 - 0.2, y = -th - D / 2; // gearbox, motor with cooling fins, belt guard
      G.box('grey', 0.13 * k, 0.2 * k, 0.24 * k, x + 0.07 * k, y, z, tl, 0.03); G.cyl('motor', 0.19 * k, 0.3 * k, x + 0.07 * k, y + 0.01, z - 0.28 * k, tl, 16, (q) => [q[1], q[2], q[0]]);
      for (let i = 0; i < 10; i++) { const w = i / 10 * 2 * PI; G.box('motor', 0.014, 0.03, 0.25 * k, x + 0.07 * k + Math.sin(w) * 0.1 * k, y + 0.01 + Math.cos(w) * 0.1 * k, z - 0.28 * k, tl, 0.003, rotZ(-w)); }
      G.cyl('dark', 0.2 * k, 0.05, x + 0.07 * k, y + 0.01, z - 0.45 * k, tl, 16, (q) => [q[1], q[2], q[0]]); G.box('dark', 0.09, 0.06, 0.1, x + 0.07 * k, y + 0.13 * k, z - 0.27 * k, tl, 0.01); G.box('frame', 0.2 * k, 0.03, 0.5 * k, x + 0.04 * k, y - 0.115 * k, z - 0.2 * k, tl, 0.006); } }
  if (steil) { // steep belt: higher side walls and cleats keep the material from sliding back; hung on wall brackets
    for (const s of [-1, 1]) { G.box('paint', 0.03, 0.15, L, s * (a + 0.015), S.top + 0.07, 0, tl, 0.006); for (let i = 0; i <= n; i++) G.box('paint', 0.03, 0.17, 0.05, s * (a + 0.04), S.top + 0.06, -L / 2 + 0.06 + (L - 0.12) * i / n, tl, 0.006); }
    const nc = Math.max(2, Math.round(L / 0.45)); for (let i = 0; i < nc; i++) { const z = -L / 2 + 0.2 + (L - 0.4) * i / (nc - 1); G.box('black', S.f + 0.04, 0.1, 0.025, 0, 0.045, z, tl, 0.006); for (const s of [-1, 1]) G.box('black', wing * 0.8, 0.08, 0.025, s * (f2 + w2) / 2, rise / 2 + 0.035, z, tl, 0.006, rotZ(s * 0.42)); }
    const nb = Math.max(2, Math.round(L / 2.5) + 1); for (let i = 0; i < nb; i++) { const z = -L / 2 + 0.3 + (L - 0.6) * i / (nb - 1); G.box('frame', 2 * o + 0.1, 0.07, 0.07, 0, S.bot - 0.03, z, tl, 0.01); for (const s of [-1, 1]) G.box('frame', 0.12, 0.02, 0.16, s * (o + 0.01), S.bot + 0.012, z, tl, 0.004); }
  }
  // legs from the real ground (opts.legs), braced when they are long; previews get simple short ones
  const lx = (a + o) / 2, lw = S.leg, leg = (s, H, tf, top) => {
    for (const x of [-lx, lx]) { G.box('frame', lw, H, lw, x, top - H / 2, s, tf, 0.012); G.box('frame', lw + 0.11, 0.025, lw + 0.11, x, top - H + 0.0125, s, tf, 0.006); G.box('paint', 0.022, 0.15, lw + 0.12, x + Math.sign(x) * (lw / 2 + 0.008), top - 0.055, s, tf, 0.006);
      if (real) for (const q of [-1, 1]) { G.cyl('steel', 0.035, 0.018, x + Math.sign(x) * (lw / 2 + 0.026), top - 0.06, s + q * lw * 0.75, tf, 6); G.cyl('steel', 0.035, 0.03, x + Math.sign(x) * (lw / 2 + 0.03), top - H + 0.035, s + q * (lw / 2 + 0.02), tf, 6, UP); } }
    if (H > 0.2) G.box('frame', 2 * lx, 0.05, 0.05, 0, top - Math.min(0.16, H * 0.5), s, tf, 0.008);
    if (H > 1.0) { const m = Math.max(1, Math.round((H - 0.2) / 1.3)), sg = (H - 0.25) / m, dl = Math.hypot(2 * lx, sg), da = Math.atan2(sg, 2 * lx); for (let k = 0; k < m; k++) { const y = top - 0.16 - (k + 0.5) * sg; G.box('frame', 2 * lx, 0.045, 0.045, 0, y - sg / 2, s, tf, 0.008); G.box('frame', dl, 0.04, 0.03, 0, y, s + (k % 2 ? 0.02 : -0.02), tf, 0.006, rotZ((k % 2 ? 1 : -1) * da)); } } };
  if (!steil) {
    if (opts.legs) for (const q of opts.legs) { const top = 0.5 + h * q.s / len + S.bot / Math.max(0.6, ca), H = q.len + (S.bot + 0.17); if (H > 0.03) leg(q.s, H, id, top); }
    else { const lg = Math.max(0, opts.lg || 0), H = 0.5 + S.bot + lg, m = Math.max(2, Math.round(L / 2) + 1); if (lg < 0.05) for (let i = 0; i < m; i++) leg(-L / 2 + 0.25 + (L - 0.5) * i / (m - 1), H, ghost ? id : up, S.bot); else leg(0, H, ghost ? id : up, S.bot); }
  }
  const M = ghost ? null : sradMats(scene);
  for (const k in G.fam) { const g = G.fam[k], m = new BABYLON.Mesh('belt_' + k, scene), v = new BABYLON.VertexData(); v.positions = g.p; v.normals = g.n; v.uvs = g.u; v.indices = g.i; if (!ghost) v.colors = g.c; v.applyToMesh(m); m.parent = ghost ? T : root; m.material = ghost || (k === 'gurt' ? rubberMat(scene) : M[k]); m.receiveShadows = !ghost; m.isPickable = false; }
  return root;
}

// heap on the belt: one mound following the trough, scaled by how full it is
export function makeBed(scene, heavy, L, seed, J = {}) {
  const S = beltSize(heavy), X = [-0.45, -0.34, -0.2, -0.07, 0.07, 0.2, 0.34, 0.45], H = S.W * 0.2;
  let pos = [], uv = [], ind = [], along = [], lows = [], so = (i, j, p) => p[2];
  const rnd = (i, k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233 + seed * 3.7) * 43758.5453; return v - Math.floor(v); };
  // k = 0 at the ends and corner seams: there every piece has the same height, so neighbouring heaps meet without a step
  let sunk = false;
  const trough = (x) => Math.max(0, (Math.abs(x) * S.W - S.f / 2) / ((S.W - S.f) / 2)) * S.rise;
  const high = (x, i, j, k = 1, f = 1) => (sunk ? trough(x) - 0.016 : f * (Math.abs(x) > 0.44 ? S.rise * 0.7 : S.rise * 0.6 + Math.cos(x / 0.45 * Math.PI / 2) ** 0.7 * H * (0.97 + (rnd(i, j) - 0.5) * 0.5 * k)));
  // a sheet of rows × columns; at(i, j) → [x, y, z]
  const sheet = (rows, nj, at, flip) => { const b = pos.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j < nj; j++) { const p = at(i, j); pos.push(...p); uv.push(p[0] * 2, p[2] * 2); along.push(so(i, j, p)); sunk = true; lows.push(at(i, j)[1]); sunk = false; }
    for (let i = 0; i < rows; i++) for (let j = 0; j < nj - 1; j++) { const a = b + i * nj + j, c = a + nj; ind.push(...(flip ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); } };
  const ca = J.len ? J.len / L : 1, ci = (J.cIn || 0) / ca, co = (J.cOut || 0) / ca, nz = Math.max(2, Math.round((L - ci - co) / 0.11)), mit = (b, x) => (b * x > 0 ? Math.abs(x) * S.W * Math.min(2.4, Math.tan(Math.min(2.5, Math.abs(b)) / 2)) : 0), bi = J.bendIn || 0, bo = J.bendOut || 0;
  sheet(nz, X.length, (i, j) => { const k = Math.min(1, i / 3, (nz - i) / 3), x = X[j], a = -L / 2 + (ci || mit(bi, x)), e = L / 2 - (co || mit(bo, x)); return [x * S.W * (1 + (j && j < 7 ? (rnd(i, j + 9) - 0.5) * 0.1 * k : 0)), high(x, i, j, k), a + (e - a) * i / nz]; });
  // outside of a bend: the heap goes round the corner
  for (const [hub, b, z, end] of [[J.hubIn, bi, -L / 2, 0], [J.hubOut, bo, L / 2, 1]]) if (hub && Math.abs(b) > 0.03 && !(end ? co : ci)) { const A = -Math.sign(b) * Math.PI / 2, B = end ? A + b : A - b, n = Math.max(2, Math.ceil(Math.abs(b) / 0.18)), R = [0, 0.07, 0.2, 0.34, 0.45];
    so = () => z;
    sheet(n, R.length, (i, j) => { const w = A + (B - A) * i / n; return [Math.sin(w) * R[j] * S.W, high(R[j], i + 50, j, j && i && i < n ? 1 : 0), z + Math.cos(w) * R[j] * S.W]; }, B > A); so = (i, j, p) => p[2]; }
  // round bends: level ones belong to the same mesh; climbing ones get their own (its heap height is written into the points, not scaled)
  const slope = [], make = (name, upd) => { const m = new BABYLON.Mesh(name, scene), vd = new BABYLON.VertexData(), nr = []; vd.positions = pos; vd.indices = ind; vd.uvs = uv; BABYLON.VertexData.ComputeNormals(pos, ind, nr); vd.normals = nr; vd.applyToMesh(m, true); m.isPickable = false; return m; };
  const arcs = [0, 1].map((e) => { const A = J.len && arcOf(J, e, J.len, J.h || 0); if (A) A.end = e; return A; }).filter(Boolean), bow = (A, f, off) => { const n = Math.max(3, Math.ceil(A.B / 0.12)); so = (i) => (A.end ? L / 2 - co + i / n * A.len : -L / 2 + ci - A.len + i / n * A.len); sheet(n, X.length, (i, j) => { const k = i && i < n ? 1 : 0, x = X[j] * S.W * (1 + (j && j < 7 ? (rnd(i + 70, j + 9) - 0.5) * 0.1 * k : 0)), q = A.at(i / n)([x, high(X[j], i + 70, j, k, f), 0]); return [q[0], q[1] - off, q[2]]; }); };
  for (const A of arcs) if (A.flat) bow(A, 1, 0.5); else slope.push(A);
  // covering (0.5.218): points outside the covered stretches sink into the belt, so the mound can end anywhere
  const parts = [], part = (mesh, full) => { const it = { mesh, full, low: lows.slice(), along: along.slice(), buf: new Float32Array(full) }; parts.push(it); return it; };
  let seen = null, shown = null;
  const paint = (it) => { for (let i = 0; i < it.along.length; i++) { const w = seen ? +seen(it.along[i]) : 1, lo = it.low[i] / it.mesh.scaling.y; it.buf[i * 3 + 1] = lo + (it.full[i * 3 + 1] - lo) * w; } it.mesh.updateVerticesData('position', it.buf); };
  const m = make('beltBed', false);
  const main = part(m, pos.slice());
  m.cover = (key, fn) => { if (key === shown) return; shown = key; seen = fn; for (const it of parts) paint(it); };
  if (!slope.length) return m;
  const fill = (f) => { pos = []; ind = []; uv = []; along = []; lows = []; for (const A of slope) bow(A, f, 0); };
  fill(1); const sm = make('beltBedBow', true), up = part(sm, pos.slice()); let was = 1;
  m.bow = { mesh: sm, set(f) { if (Math.abs(f - was) < 0.02) return; was = f; fill(f); up.full = pos.slice(); up.buf = new Float32Array(pos); if (main) paint(up); } };
  return m;
}

// The heap on the belt is a flat mound (BED_FLAT of the full height) with many lumps lying on it (0.5.217).
export const BED_FLAT = 0.85;
export const ROCKS = { perMetre: 150, heavyPerMetre: 130, max: 600 };
// share of the lumps that is drawn, by distance to the camera (further than about 35 m building.js hides them)
export const rockThin = (dist) => (dist < 16 ? 1 : dist < 26 ? 0.55 : 0.3);

// lumps riding along: thin instances of one stone (one draw call per piece), only their place changes while the belt runs
// colour of a lump of material m on a belt whose surface material is dom: factor on top of that surface (linear colours)
const SURFACE = { erde: '#5c4129', lehm: '#9a5f38', feldstein: '#8d8a84' }; // as their heap materials (materials.js)
const LUMP = { sand: '#ab9466' }; // as a lump between darker ones the catalog colour of sand glares
const tints = new Map(), ONE = [1, 1, 1];
function tint(m, dom) {
  if (!m || !dom || m === dom) return ONE;
  let f = tints.get(m + '/' + dom);
  if (!f) {
    const lin = (hex) => BABYLON.Color3.FromHexString(hex || '#8d8a84').toLinearSpace(), own = (k) => SURFACE[k] || (MATERIALS[k] && MATERIALS[k].color);
    const a = lin(LUMP[m] || own(m)), b = lin(own(dom));
    tints.set(m + '/' + dom, (f = ['r', 'g', 'b'].map((c) => Math.max(0.08, Math.min(12, a[c] / Math.max(0.01, b[c]))))));
  }
  return f;
}
export function makeRocks(scene, heavy, L, seed, J = {}) {
  // way of a lump: along the straight part, through the round bends this piece carries (s = metres along the belt)
  const ca = J.len ? J.len / L : 1, sa = (J.h || 0) / L, A0 = J.len && arcOf(J, 0, J.len, J.h || 0), A1 = J.len && arcOf(J, 1, J.len, J.h || 0), za = -L / 2 + (J.cIn || 0) / ca, zb = L / 2 - (J.cOut || 0) / ca, s0 = za - (A0 ? A0.len : 0), s1 = zb + (A1 ? A1.len : 0), W = s1 - s0;
  const put = (i, s, x, y) => { let q = [x, y, s]; const A = s < za ? A0 : s > zb ? A1 : null; if (A) { const r = A.at(Math.max(0, Math.min(1, A === A0 ? (s - s0) / A.len : (s - zb) / A.len)))([x, y, 0]), d = r[1] - 0.5; q = [r[0], d * ca - r[2] * sa, r[2] * ca + d * sa]; } buf[i * 16 + 12] = q[0]; buf[i * 16 + 13] = q[1]; buf[i * 16 + 14] = q[2]; };
  const S = beltSize(heavy), n = Math.min(ROCKS.max, Math.max(12, Math.round(W * (heavy ? ROCKS.heavyPerMetre : ROCKS.perMetre)))), xs = new Float32Array(n), m = BABYLON.MeshBuilder.CreateIcoSphere('beltRock', { radius: 1, subdivisions: 1, flat: true }, scene), buf = new Float32Array(n * 16), col = new Float32Array(n * 4);
  const at0 = new Float32Array(n), top = new Float32Array(n), floor = new Float32Array(n), up = new Float32Array(n), half = (S.W - S.f) / 2;
  const rnd = (i, k) => { const v = Math.sin((i + 1) * 127.1 + k * 311.7 + seed * 5.3) * 43758.5; return v - Math.floor(v); }, q = new BABYLON.Quaternion(), mt = new BABYLON.Matrix(), V = (x, y, w) => new BABYLON.Vector3(x, y, w);
  for (let i = 0; i < n; i++) { const r = (heavy ? 0.05 : 0.034) * (0.6 + rnd(i, 1) ** 2 * 1.3), x = (rnd(i, 2) - 0.5) * 0.86, t = 0.75 + rnd(i, 7) * 0.5;
    // golden-ratio places: any first part of the lumps is spread over the whole belt, so fewer lumps never leave a gap
    xs[i] = x * S.W; at0[i] = ((i * 0.6180339887 + seed * 0.137) % 1 + 1) % 1 * W; top[i] = S.rise * 0.6 + Math.cos(x / 0.45 * Math.PI / 2) ** 0.7 * S.W * 0.2; floor[i] = Math.max(0, (Math.abs(x) * S.W - S.f / 2) / half) * S.rise; up[i] = r * 0.15;
    BABYLON.Quaternion.RotationYawPitchRollToRef(rnd(i, 4) * 6, rnd(i, 5) * 6, rnd(i, 6) * 6, q); BABYLON.Matrix.ComposeToRef(V(r * 1.15, r * 0.75, r), q, V(x * S.W, 0, s0 + at0[i]), mt); mt.copyToArray(buf, i * 16); col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = t; col[i * 4 + 3] = 1; }
  m.thinInstanceSetBuffer('color', col, 4, false);
  m.thinInstanceSetBuffer('matrix', buf, 16, false); m.isPickable = false; m.alwaysSelectAsActiveMesh = false; m.isVisible = false;
  let run = 0;
  const shape = buf.slice(); // turn and size of every lump, to bring a hidden one back
  // mixed load: a lump takes its material where it enters (or while it cannot be seen) and keeps it on its way
  const kind = new Array(n), last = new Float32Array(n), shade = col.slice(); let dom = null;
  const paint = (i, s, w, tone) => {
    const fresh = !kind[i] || !(w > 0) || s < last[i] - W / 2; last[i] = s;
    if (fresh) kind[i] = lumpMaterial(tone.shares, ((i * 0.7548776662 + seed * 0.31) % 1 + 1) % 1) || tone.dom;
    const f = tint(kind[i], tone.dom); let changed = false;
    for (let k = 0; k < 3; k++) { const c = Math.fround(shade[i * 4 + k] * f[k]); if (col[i * 4 + k] !== c) { col[i * 4 + k] = c; changed = true; } }
    return changed;
  };
  const set = (fill, count, seen, tone) => { let dirty = false; for (let i = 0; i < count; i++) { const s = (at0[i] + run) % W, w = seen ? +seen(s) : 1; if (tone && paint(i, s, w, tone)) dirty = true; for (let k = 0; k < 12; k++) buf[i * 16 + k] = shape[i * 16 + k] * w; put(i, s0 + s, xs[i], Math.max(floor[i], top[i] * fill * BED_FLAT) + up[i]); } m.thinInstanceBufferUpdated('matrix'); if (dirty) m.thinInstanceBufferUpdated('color'); };
  set(1, n); if (m.thinInstanceRefreshBoundingInfo) m.thinInstanceRefreshBoundingInfo(true);
  return { mesh: m, n, s0, len: W, step: (dz, fill, thin = 1, seen = null, tone = null) => { run = (run + dz) % W; const count = Math.max(3, Math.round(n * Math.min(1, 0.35 + fill * 0.65) * thin)); set(fill, count, seen, tone); m.thinInstanceCount = count; } };
}
