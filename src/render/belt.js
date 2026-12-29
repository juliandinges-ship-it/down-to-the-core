// Conveyor belts in the look of the bucket-wheel excavator's belt (0.5.134): dark troughed belt, strong yellow C-section rails,
// carrying idlers in sets of three, big end drums, dark legs. Everything of one piece goes straight into a few vertex lists
// (colour = vertex colour), so a piece is only one mesh per material family – cheap to build and to draw.
// Local frame: +z = flow, belt surface at y 0.5 (the ports), origin on the ground in the middle of the piece.
import { cutMesh } from './schutt.js';
import { lumpMaterial } from './bandfluss.js';
import { markOf, lumpScale, crystal } from './brocken.js';
import { ingotMesh, meshOf } from './barren.js';
import { pbr } from './materials.js';
import { wear } from './wear.js';
import { sradMats, FAM } from './srad.js';

// 0.5.231: one belt for everything – 60 cm wide, black and yellow warning stripes, the rubber runs round the end drums
export const BELT = { W: 0.6, top: 0.05, bot: -0.16, leg: 0.075 }; // W belt width · rail: height top/bottom
const SIZE = (() => { const B = BELT, W = B.W, f = W * 0.5; return { ...B, f, rise: (W - f) / 2 * Math.tan(0.42), a: W / 2 + 0.02, out: W / 2 + 0.09 }; })(); // f flat middle · rail from a to out
export const beltSize = () => SIZE;
// free ends: radius R of the rubber round the drum (its centre lies R before the end of the piece); over FLAT metres before it the trough flattens
export const END = { R: (0.038 - BELT.bot) / 2, flat: 0.5 };
export const freeEnds = (J) => [!J.hubIn && !J.nIn, !J.hubOut && !J.nOut];
export const flatLen = (L) => Math.min(END.flat, L * 0.3);
// how much of the trough is left at z (1 = all, 0 = flat over the drum); L length of the piece along the belt
export function troughAt(z, L, free) { const F = flatLen(L), k = (d) => Math.max(0, Math.min(1, (d - END.R) / F)); return Math.min(free[0] ? k(z + L / 2) : 1, free[1] ? k(L / 2 - z) : 1); }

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
const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c]; };
export const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; };
export const UP = (q) => [q[2], q[0], q[1]]; // cylinder standing upright

/* Round bends (0.5.142): both belts of a joint end `cut` metres before it, the later-built one carries the arc in between.
   arcOf(J, end, len, h): end 0 = at the start (bendIn), 1 = at the end → { R, B, len, at(t) } in the piece's frame, t = 0 … 1 with the flow; null = no arc */
export const ARC = 0.95;
export function arcOf(J, end, len, h = 0) {
  const b = end ? J.bendOut : J.bendIn, d = end ? J.cOut : J.cIn; if (!d || !b || !(end ? J.hubOut : J.hubIn)) return null;
  const s = Math.sign(b), B = Math.abs(b), R = d / Math.tan(B / 2), own = h / len, m0 = end ? own : J.mIn || 0, m1 = end ? J.mOut || 0 : own, yJ = 0.5 + (end ? h : -h) / 2, ya = yJ - m0 * d, yb = yJ + m1 * d;
  return { R, B, len: R * B, flat: !m0 && !m1, at(t) {
    const a = end ? B * t : B * (1 - t), x = s * R * (1 - Math.cos(a)), z = end ? len / 2 - d + R * Math.sin(a) : -len / 2 + d - R * Math.sin(a), H = end ? s * a : -s * a, y = (1 - t) * (1 - t) * ya + 2 * t * (1 - t) * yJ + t * t * yb, w = Math.atan(m0 + (m1 - m0) * t);
    const sH = Math.sin(H), cH = Math.cos(H), sw = Math.sin(w), cw = Math.cos(w);
    return (q, k = 1) => [k * x + q[0] * cH - q[1] * sH * sw + q[2] * sH * cw, k * y + q[1] * cw + q[2] * sw, k * z - q[0] * sH - q[1] * cH * sw + q[2] * cH * cw]; } };
}

/* opts: len, h (rise), steil, legs [{s, len}], lg, hubIn/hubOut (this piece carries the joint),
   bendIn/bendOut (turn at that end, + = to the right), nIn/nOut (a belt is connected there) */
export function buildBelt(scene, ghost, opts = {}) {
  const steil = !!opts.steil, S = beltSize(), h = opts.h || 0, len = opts.len || 2, real = !ghost;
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
  const f2 = S.f / 2, w2 = S.W / 2, th = 0.022, rise = S.rise, a = S.a, o = S.out, t = 0.028;
  const mid = [[-f2, 0], [f2, 0], [f2, -th], [-f2, -th]], side = (s) => [[s * f2, 0], [s * w2, rise], [s * w2, rise - th], [s * f2, -th]];
  const rail = (s) => [[s * a, S.bot], [s * o, S.bot], [s * o, S.bot + t], [s * (a + t), S.bot + t], [s * (a + t), S.top - t], [s * o, S.top - t], [s * o, S.top], [s * a, S.top]];
  const free = real ? freeEnds(opts) : [false, false], R = END.R, F = flatLen(L);
  const b0 = free[0] ? () => -L / 2 + R + F : z0, b1 = free[1] ? () => L / 2 - R - F : z1; // the trough itself
  const r0 = free[0] ? () => -L / 2 + R * 0.55 : z0, r1 = free[1] ? () => L / 2 - R * 0.55 : z1; // the rails
  // slanted black stripes on the web of a rail (dark paint in the same mesh as the rubber: no extra draw call)
  const PITCH = 0.36, y0 = S.bot + t, y1 = S.top - t, lean = y1 - y0;
  G.extrude('belt', mid, b0, b1, tl);
  for (const s of [-1, 1]) {
    G.extrude('belt', side(s), b0, b1, tl); G.extrude('paint', rail(s), r0, r1, tl);
    if (real) { const x = s * (a + t + 0.004), A = r0(x) + 0.03, B = r1(x) - 0.03, m = Math.floor((B - A - lean) / PITCH + 0.5), d = m > 0 ? (B - A - lean - PITCH / 2) / Math.max(1, m - 1) : 0;
      for (let i = 0; i < m; i++) { const z = A + (m > 1 ? d * i : d / 2); G.face('black', [[x, y0, z], [x, y0, z + PITCH / 2], [x, y1, z + PITCH / 2 + lean], [x, y1, z + lean]], [s, 0, 0], tl); } }
  }
  // free end: the trough flattens, the rubber runs round the drum and back underneath
  const wrap = (e) => { const zc = e * (L / 2 - R), zt = zc - e * F, hw = w2 * 0.97, N = 12, both = (P, n) => { G.face('belt', P, n, tl); G.face('belt', P, n.map((c) => -c), tl); };
    both([[-f2, 0, zt], [f2, 0, zt], [f2, 0, zc], [-f2, 0, zc]], [0, 1, 0]);
    for (const s of [-1, 1]) both([[s * f2, 0, zt], [s * w2, rise, zt], [s * hw, 0, zc], [s * f2, 0, zc]], [-s * 0.3, 0.954, 0]);
    const at = (w, r) => [-R + Math.cos(w) * r, zc + e * Math.sin(w) * r];
    for (let k = 0; k < N; k++) { const A = PI * k / N, B = PI * (k + 1) / N, [ya, za2] = at(A, R), [yb, zb2] = at(B, R), [yc, zc2] = at(A, R - th), [yd, zd2] = at(B, R - th), nA = [0, Math.cos(A), e * Math.sin(A)], nB = [0, Math.cos(B), e * Math.sin(B)];
      G.face('belt', [[-hw, ya, za2], [hw, ya, za2], [hw, yb, zb2], [-hw, yb, zb2]], [nA, nA, nB, nB], tl);
      for (const s of [-1, 1]) G.face('belt', [[s * hw, ya, za2], [s * hw, yb, zb2], [s * hw, yd, zd2], [s * hw, yc, zc2]], [s, 0, 0], tl); }
    G.cyl('steel', 2 * (R - th), S.W * 0.99, 0, -R, zc, tl, 20); G.cyl('frame', 0.06, 2 * o + 0.08, 0, -R, zc, tl, 10);
    for (const s of [-1, 1]) { G.box('frame', 0.05, 0.15, 0.2, s * (o + 0.02), -R, zc, tl, 0.02); G.cyl('steel', 0.08, 0.035, s * (o + 0.055), -R, zc, tl, 12); for (const q of [-1, 1]) G.cyl('steel', 0.03, 0.02, s * (o + 0.05), -R + 0.05 * q, zc + 0.07 * q, tl, 6); }
    G.box('belt', 2 * hw, 0.016, Math.min(0.4, L * 0.3), 0, S.bot - 0.03, zc - e * Math.min(0.2, L * 0.15), tl, 0.003); };
  if (free[0]) wrap(-1); if (free[1]) wrap(1);
  // corner of a bend: the trough and the rail run round the outside
  const corner = (z, y, b, end) => { const s = Math.sign(b) || 1, A = -s * PI / 2, B = end ? A + b : A - b; if (Math.abs(b) < 0.03) return;
    G.turn('belt', [[0, 0], [f2, 0], [w2, rise], [w2, rise - th], [f2, -th], [0, -th]], A, B, y, z, id); G.turn('paint', rail(1), A, B, y, z, id);
    G.cyl('frame', S.W * 0.8, 0.07, 0, y - 0.1, z, id, 20, UP); G.cyl('steel', S.W * 0.5, 0.05, 0, y - 0.16, z, id, 18, UP); };
  // round bend: trough, rails and return belt swept along the arc, idlers on cross bars underneath
  const bow = (A) => { const N = Math.max(3, Math.ceil(A.B / 0.11)), k = Math.max(1, Math.round(A.len / 0.6)), yr = S.bot - 0.03, hw = S.W * 0.45, y = -th - 0.044, rr = 0.08;
    G.sweep('belt', mid, A.at, N); for (const s of [-1, 1]) { G.sweep('belt', side(s), A.at, N); G.sweep('paint', rail(s), A.at, N); }
    G.sweep('belt', [[-hw, yr - 0.008], [hw, yr - 0.008], [hw, yr + 0.008], [-hw, yr + 0.008]], A.at, N);
    for (const s of [-1, 1]) { const x = s * (a + t + 0.004), m = Math.max(1, Math.round(A.len / PITCH)), q = lean / A.len, cl = (v) => Math.max(0, Math.min(1, v)); // stripes
      for (let i = 0; i < m; i++) for (const h of [0, 0.5]) { const u = (i + h * 0.5 + 0.1) / m, w = 0.25 / m, P = A.at(cl(u)), Q = A.at(cl(u + w)), P1 = A.at(cl(u + q)), Q1 = A.at(cl(u + w + q)); G.face('black', [P([x, y0, 0]), Q([x, y0, 0]), Q1([x, y1, 0]), P1([x, y1, 0])], P([s, 0, 0], 0), id); } }
    for (let i = 0; i < k; i++) { const T = A.at((i + 0.5) / k); G.cyl('steel', rr, S.f * 0.96, 0, y, 0, T, 12); for (const s of [-1, 1]) G.cyl('steel', rr, Math.hypot(w2 - f2, rise) * 0.92, s * (f2 + w2) / 2 + s * 0.012, y + rise / 2, 0, T, 10, rotZ(s * 0.42)); G.box('frame', 2 * a + 0.01, 0.045, 0.06, 0, S.bot + 0.04, 0, T, 0.006); for (const s of [-1, 1]) G.cyl('steel', 0.036, 0.016, s * (a + t + 0.008), S.bot + 0.06, 0, T, 6); } };
  const A0 = real && arcOf(opts, 0, len, h), A1 = real && arcOf(opts, 1, len, h);
  if (A0) bow(A0); else if (opts.hubIn && !ci) corner(-len / 2, 0.5 - h / 2, bi, 0);
  if (A1) bow(A1); else if (opts.hubOut && !co) corner(len / 2, 0.5 + h / 2, bo, 1);
  // plates with a bolt over the seams of the rails
  for (const [z, b, sl] of [[za, ci ? 0 : bi, opts.hubIn || opts.nIn], [zb, co ? 0 : bo, opts.hubOut || opts.nOut]]) if (!b && sl) for (const s of [-1, 1]) { const e = Math.sign(z); G.cyl('paint', S.top - S.bot + 0.03, 0.02, s * (o + 0.006), (S.top + S.bot) / 2, z, tl, 18); G.cyl('steel', 0.055, 0.02, s * (o + 0.022), (S.top + S.bot) / 2, z - e * 0.001, tl, 6); }
  // carrying idlers: sets of three on a cross bar, return belt and its rollers below
  const n = Math.max(1, Math.round(Ls)), wing = Math.hypot(w2 - f2, rise), rd = 0.08;
  for (let i = 0; i < n; i++) { const z = za + (i + 0.5) * Ls / n, y = -th - rd / 2 - 0.004; if (z < b0(0) - 0.02 && free[0] || z > b1(0) + 0.02 && free[1]) continue; // (the trough is already flat there)
    G.cyl('steel', rd, S.f * 0.96, 0, y, z, tl, 12);
    for (const s of [-1, 1]) { G.cyl('steel', rd, wing * 0.92, s * (f2 + w2) / 2 + s * 0.012, y + rise / 2, z, tl, 10, rotZ(s * 0.42)); G.box('frame', 0.03, rise + 0.1, 0.05, s * (f2 + 0.004), y - 0.02, z, tl, 0.004); }
    G.box('frame', 2 * a + 0.01, 0.045, 0.06, 0, S.bot + 0.04, z, tl, 0.006);
    for (const s of [-1, 1]) G.cyl('steel', 0.036, 0.016, s * (a + t + 0.008), S.bot + 0.06, z, tl, 6);
    if (!steil && i % 2 === 0) G.cyl('steel', 0.07, S.W * 0.94, 0, S.bot - 0.075, z, tl, 10); }
  if (!steil) { G.box('belt', S.W * 0.9, 0.016, Math.max(0.1, Ls - (ci ? 0 : 0.05) - (co ? 0 : 0.05)), 0, S.bot - 0.03, zm, tl, 0.003); if (n > 1) for (const s of [-1, 1]) for (let i = 0; i < n; i += 2) G.box('frame', 0.03, 0.12, 0.05, s * (S.W * 0.49), S.bot - 0.045, za + (i + 0.5) * Ls / n, tl, 0.004); }
  // end drums with bearing blocks; the free head of a line carries the drive
  const drum = (z, d) => { G.cyl('steel', d, S.W * 0.98, 0, -th - d / 2, z, tl, 20); G.cyl('frame', d * 0.32, 2 * o + 0.06, 0, -th - d / 2, z, tl, 10);
    for (const s of [-1, 1]) { const y = -th - d / 2; G.box('frame', 0.06, 0.13, 0.17, s * (o + 0.02), y, z, tl, 0.02); G.cyl('steel', 0.07, 0.03, s * (o + 0.055), y, z, tl, 12); for (const q of [-1, 1]) G.cyl('steel', 0.03, 0.02, s * (o + 0.055), y + 0.045 * q, z + 0.06 * q, tl, 6); } };
  const D = 0.17;
  if (!real && !opts.hubIn && !opts.nIn) drum(-L / 2 + D * 0.55, D);
  if (!opts.hubOut && !opts.nOut) { if (!real) drum(L / 2 - D * 0.55, D);
    if (real && L > 1.2 && !opts.noDrive) { const k = 1, x = o + 0.05, z = L / 2 - 0.2, y = -th - D / 2; // gearbox, motor with cooling fins, belt guard
      G.box('grey', 0.13 * k, 0.2 * k, 0.24 * k, x + 0.07 * k, y, z, tl, 0.03); G.cyl('motor', 0.19 * k, 0.3 * k, x + 0.07 * k, y + 0.01, z - 0.28 * k, tl, 16, (q) => [q[1], q[2], q[0]]);
      for (let i = 0; i < 10; i++) { const w = i / 10 * 2 * PI; G.box('motor', 0.014, 0.03, 0.25 * k, x + 0.07 * k + Math.sin(w) * 0.1 * k, y + 0.01 + Math.cos(w) * 0.1 * k, z - 0.28 * k, tl, 0.003, rotZ(-w)); }
      G.cyl('dark', 0.2 * k, 0.05, x + 0.07 * k, y + 0.01, z - 0.45 * k, tl, 16, (q) => [q[1], q[2], q[0]]); G.box('dark', 0.09, 0.06, 0.1, x + 0.07 * k, y + 0.13 * k, z - 0.27 * k, tl, 0.01); G.box('frame', 0.2 * k, 0.03, 0.5 * k, x + 0.04 * k, y - 0.115 * k, z - 0.2 * k, tl, 0.006); } }
  if (steil) { // steep belt: higher side walls and cleats keep the material from sliding back; hung on wall brackets
    for (const s of [-1, 1]) { G.box('paint', 0.03, 0.15, L, s * (a + 0.015), S.top + 0.07, 0, tl, 0.006); for (let i = 0; i <= n; i++) G.box('paint', 0.03, 0.17, 0.05, s * (a + 0.04), S.top + 0.06, -L / 2 + 0.06 + (L - 0.12) * i / n, tl, 0.006); }
    const nc = real ? 0 : Math.max(2, Math.round(L / 0.45)); for (let i = 0; i < nc; i++)   /* (0.5.331: on a built one they run with the belt, bandgurt.js) */ { const z = -L / 2 + 0.2 + (L - 0.4) * i / (nc - 1); if (troughAt(z, L, free) < 0.7) continue; G.box('black', S.f + 0.04, 0.1, 0.025, 0, 0.045, z, tl, 0.006); for (const s of [-1, 1]) G.box('black', wing * 0.8, 0.08, 0.025, s * (f2 + w2) / 2, rise / 2 + 0.035, z, tl, 0.006, rotZ(s * 0.42)); }
    const nb = Math.max(2, Math.round(L / 2.5) + 1); for (let i = 0; i < nb; i++) { const z = -L / 2 + 0.3 + (L - 0.6) * i / (nb - 1); G.box('frame', 2 * o + 0.1, 0.07, 0.07, 0, S.bot - 0.03, z, tl, 0.01); for (const s of [-1, 1]) G.box('frame', 0.12, 0.02, 0.16, s * (o + 0.01), S.bot + 0.012, z, tl, 0.004); }
  }
  // legs from the real ground (opts.legs), braced when they are long; previews get simple short ones
  const lx = (a + o) / 2, lw = S.leg, tower = (s, H, tf, top) => { // tall stand (0.5.332): two frames one behind the other, braced to each other like a head frame
    const d = Math.min(0.55, len * 0.3), w = 0.09, m = Math.max(2, Math.round(H / 2.2)), t = h / len, y0 = top - Math.abs(t) * d, sg = (H - 0.3 - Math.abs(t) * d) / m;
    for (const q of [-d, d]) { for (const x of [-lx, lx]) { G.box('frame', w, H + 0.35 + t * q, w, x, top - 0.02 + t * q - (H + 0.35 + t * q) / 2, s + q, tf, 0.012); G.box('frame', w + 0.14, 0.03, w + 0.14, x, top - H + 0.015, s + q, tf, 0.006); } }
    for (let k = 0; k <= m; k++) { const y = y0 - 0.2 - k * sg; for (const q of [-d, d]) G.box('frame', 2 * lx, 0.05, 0.05, 0, y, s + q, tf, 0.008); for (const x of [-lx, lx]) G.box('frame', 0.05, 0.05, 2 * d, x, y, s, tf, 0.008);
      if (k === m) break; const a1 = Math.atan2(sg, 2 * lx), a2 = Math.atan2(sg, 2 * d), f = k % 2 ? 1 : -1; for (const q of [-d, d]) G.box('frame', Math.hypot(2 * lx, sg), 0.04, 0.03, 0, y - sg / 2, s + q, tf, 0.006, rotZ(f * a1)); for (const x of [-lx, lx]) G.box('frame', 0.03, 0.04, Math.hypot(2 * d, sg), x, y - sg / 2, s, tf, 0.006, rotX(f * a2)); }
  }, leg = (s, H, tf, top) => {
    if (H > 5) return tower(s, H, tf, top);
    for (const x of [-lx, lx]) { G.box('frame', lw, H, lw, x, top - H / 2, s, tf, 0.012); G.box('frame', lw + 0.11, 0.025, lw + 0.11, x, top - H + 0.0125, s, tf, 0.006); G.box('paint', 0.022, 0.15, lw + 0.12, x + Math.sign(x) * (lw / 2 + 0.008), top - 0.055, s, tf, 0.006);
      if (real) for (const q of [-1, 1]) { G.cyl('steel', 0.035, 0.018, x + Math.sign(x) * (lw / 2 + 0.026), top - 0.06, s + q * lw * 0.75, tf, 6); G.cyl('steel', 0.035, 0.03, x + Math.sign(x) * (lw / 2 + 0.03), top - H + 0.035, s + q * (lw / 2 + 0.02), tf, 6, UP); } }
    if (H > 0.2) G.box('frame', 2 * lx, 0.05, 0.05, 0, top - Math.min(0.16, H * 0.5), s, tf, 0.008);
    if (H > 1.0) { const m = Math.max(1, Math.round((H - 0.2) / 1.3)), sg = (H - 0.25) / m, dl = Math.hypot(2 * lx, sg), da = Math.atan2(sg, 2 * lx); for (let k = 0; k < m; k++) { const y = top - 0.16 - (k + 0.5) * sg; G.box('frame', 2 * lx, 0.045, 0.045, 0, y - sg / 2, s, tf, 0.008); G.box('frame', dl, 0.04, 0.03, 0, y, s + (k % 2 ? 0.02 : -0.02), tf, 0.006, rotZ((k % 2 ? 1 : -1) * da)); } } };
  if (steil) { for (const q of opts.legs || []) if (q.len > 0.1) leg(q.s, q.len, id, 0.5 + h * q.s / len - 0.16 / ca - 0.04 * Math.abs(h) / len); }
  else {
    if (opts.legs) for (const q of opts.legs) { const top = 0.5 + h * q.s / len + S.bot / Math.max(0.6, ca), H = q.len + (S.bot + 0.17); if (H > 0.03) leg(q.s, H, id, top); }
    else { const lg = Math.max(0, opts.lg || 0), H = 0.5 + S.bot + lg, m = Math.max(1, Math.round(L / 3)); if (lg < 0.05) for (let i = 0; i < m; i++) leg(-L / 2 + L * (i + 0.5) / m, H, ghost ? id : up, S.bot); else leg(0, H, ghost ? id : up, S.bot); }
  }
  const M = ghost ? null : sradMats(scene);
  for (const k in G.fam) { const g = G.fam[k], m = new BABYLON.Mesh('belt_' + k, scene), v = new BABYLON.VertexData(); v.positions = g.p; v.normals = g.n; v.uvs = g.u; v.indices = g.i; if (!ghost) v.colors = g.c; v.applyToMesh(m); m.parent = ghost ? T : root; m.material = ghost || (k === 'gurt' ? rubberMat(scene) : M[k]); m.receiveShadows = !ghost; m.isPickable = false; }
  return root;
}

// heap on the belt: one mound following the trough, scaled by how full it is
export function makeBed(scene, L, seed, J = {}) {
  const free = J.len ? freeEnds(J) : [false, false], S = beltSize(), X = [-0.45, -0.34, -0.2, -0.07, 0.07, 0.2, 0.34, 0.45], H = S.W * 0.2;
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
  sheet(nz, X.length, (i, j) => { const k = Math.min(1, i / 3, (nz - i) / 3), x = X[j], a = -L / 2 + (ci || (free[0] ? END.R * 0.6 : 0) || mit(bi, x)), e = L / 2 - (co || (free[1] ? END.R + 0.02 : 0) || mit(bo, x)), z = a + (e - a) * i / nz;
    // over the flattened end the heap comes down with the trough and runs out thin before the drum
    const u = troughAt(z, L, free), y = sunk ? trough(x) * u - (u < 1 ? 0.05 : 0.016) : (() => { const end = free[1] ? Math.min(1, Math.max(0, (e - z) / 0.22)) : 1; return (high(x, i, j, k) - S.rise * 0.6 * (1 - u)) * (0.12 + 0.88 * end); })();
    return [x * S.W * (1 + (j && j < 7 ? (rnd(i, j + 9) - 0.5) * 0.1 * k : 0)), y, z]; });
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
export const ROCKS = { perMetre: 150, max: 600 };
// 0.5.231: at a free end the lumps leave the belt at the top of the drum and fall in a curve. They keep the spacing they had,
// so the stream starts with the front of the material and ends with its tail. ext = belt metres that pass during the longest fall.
export const DROP = { g: 9.81, v: 1.2, ext: 0.95, high: 1.6 };
export const dropAt = (d) => DROP.g / 2 * (d / DROP.v) ** 2; // metres fallen, d metres after the top of the drum
// share of the lumps that is drawn, by distance to the camera (further than about 35 m building.js hides them)
export const rockThin = (dist) => (dist < 16 ? 1 : dist < 26 ? 0.55 : 0.3);

// lumps riding along: thin instances of one stone (one draw call per piece), only their place changes while the belt runs
export const BAR_GAP = 0.33; // metres of belt per metal bar
export function makeRocks(scene, L, seed, J = {}, bars = false, gem = null) {
  // way of a lump: along the straight part, through the round bends this piece carries (s = metres along the belt)
  const ca = J.len ? J.len / L : 1, sa = (J.h || 0) / L, A0 = J.len && arcOf(J, 0, J.len, J.h || 0), A1 = J.len && arcOf(J, 1, J.len, J.h || 0), za = -L / 2 + (J.cIn || 0) / ca, zb = L / 2 - (J.cOut || 0) / ca, s0 = za - (A0 ? A0.len : 0), s1 = zb + (A1 ? A1.len : 0), W0 = s1 - s0, free = J.len ? freeEnds(J) : [false, false], falls = free[1] && !J.steil, W = W0 + (falls ? (J.lg > 2.5 ? DROP.high : DROP.ext) : 0), zd = L / 2 - END.R;
  const put = (i, s, x, y) => { let q = [x, y, s]; const A = s < za ? A0 : s > zb ? A1 : null; if (A) { const r = A.at(Math.max(0, Math.min(1, A === A0 ? (s - s0) / A.len : (s - zb) / A.len)))([x, y, 0]), d = r[1] - 0.5; q = [r[0], d * ca - r[2] * sa, r[2] * ca + d * sa]; } else if (falls && s > zd) { const d = dropAt(s - zd); q[1] -= d * ca; q[2] -= d * sa; } buf[i * 16 + 12] = q[0]; buf[i * 16 + 13] = q[1]; buf[i * 16 + 14] = q[2]; };
  const S = beltSize(), n = bars ? Math.max(2, Math.round(W / BAR_GAP)) : Math.min(ROCKS.max, Math.max(12, Math.round(W * ROCKS.perMetre))), xs = new Float32Array(n), m = bars ? ingotMesh(scene, 'beltRockBars') : gem ? meshOf(scene, 'beltRockGems', crystal(gem)) : cutMesh(scene, 'beltRock', 1, 5), buf = new Float32Array(n * 16), col = new Float32Array(n * 4);
  const at0 = new Float32Array(n), top = new Float32Array(n), floor = new Float32Array(n), up = new Float32Array(n), half = (S.W - S.f) / 2;
  const rnd = (i, k) => { const v = Math.sin((i + 1) * 127.1 + k * 311.7 + seed * 5.3) * 43758.5; return v - Math.floor(v); }, q = new BABYLON.Quaternion(), mt = new BABYLON.Matrix(), V = (x, y, w) => new BABYLON.Vector3(x, y, w);
  // bars: one behind the other, a little askew; a fixed step through the places, so that fewer of them are spread too
  let hop = 1; if (bars && n > 2) { const gcd = (a, b) => (b ? gcd(b, a % b) : a); hop = Math.max(1, Math.round(n * 0.618)); while (gcd(hop, n) !== 1) hop++; }
  if (bars) for (let i = 0; i < n; i++) { const x = (rnd(i, 2) - 0.5) * 0.07, t = 0.92 + rnd(i, 7) * 0.16; xs[i] = x; at0[i] = ((i * hop) % n + 0.5 + (rnd(i, 3) - 0.5) * 0.12) / n * W; top[i] = 0; floor[i] = 0; up[i] = 0.004;
    BABYLON.Quaternion.RotationYawPitchRollToRef(Math.PI / 2 + (rnd(i, 4) - 0.5) * 0.35, 0, 0, q); BABYLON.Matrix.ComposeToRef(V(1, 1, 1), q, V(x, 0, s0 + at0[i]), mt); mt.copyToArray(buf, i * 16); col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = t; col[i * 4 + 3] = 1; }
  else for (let i = 0; i < n; i++) { const r = 0.034 * (0.6 + rnd(i, 1) ** 2 * 1.3), x = (rnd(i, 2) - 0.5) * 0.86, t = 0.75 + rnd(i, 7) * 0.5;
    // golden-ratio places: any first part of the lumps is spread over the whole belt, so fewer lumps never leave a gap
    xs[i] = x * S.W; at0[i] = ((i * 0.6180339887 + seed * 0.137) % 1 + 1) % 1 * W; top[i] = S.rise * 0.6 + Math.cos(x / 0.45 * Math.PI / 2) ** 0.7 * S.W * 0.2; floor[i] = Math.max(0, (Math.abs(x) * S.W - S.f / 2) / half) * S.rise; up[i] = r * 0.15;
    BABYLON.Quaternion.RotationYawPitchRollToRef(rnd(i, 4) * 6, rnd(i, 5) * 6, rnd(i, 6) * 6, q); BABYLON.Matrix.ComposeToRef(V(r * 1.15, r * 0.75, r), q, V(x * S.W, 0, s0 + at0[i]), mt); mt.copyToArray(buf, i * 16); col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = t; col[i * 4 + 3] = 1; }
  m.thinInstanceSetBuffer('color', col, 4, false);
  m.thinInstanceSetBuffer('matrix', buf, 16, false); m.isPickable = false; m.alwaysSelectAsActiveMesh = false; m.isVisible = false;
  let run = 0;
  const shape = buf.slice(); // turn and size of every lump, to bring a hidden one back
  // mixed load: a lump takes its material where it enters (or while it cannot be seen) and keeps it on its way
  const kind = new Array(n), last = new Float32Array(n);
  const sizeOf = new Float32Array(n).fill(1), size = new Float32Array(n).fill(1); // size by material · size written into the matrix
  const paint = (i, s, w, tone) => {
    const fresh = !kind[i] || !(w > 0) || s < last[i] - W / 2; last[i] = s;
    if (!fresh) return false; // (it names its material already)
    const m0 = kind[i], m1 = kind[i] = lumpMaterial(tone.shares, ((i * 0.7548776662 + seed * 0.31) % 1 + 1) % 1) || tone.dom; if (m0 === m1) return false;
    if (!bars) sizeOf[i] = lumpScale(m1);
    const a = bars ? 1 : markOf(m1); if (col[i * 4 + 3] === a) return false; col[i * 4 + 3] = a; return true; // the lump names its material (brocken.js)
  };
  // seen(s): how much material lies s metres along the belt; a falling lump keeps what it had when it left. depth: how far it falls before it is gone
  const had = new Float32Array(n), zone = L / 2 - END.R - flatLen(L);
  // 0.5.307: runs for every lump in every picture. Turn and size are only written when they change, and on the straight stretch nothing but three numbers
  // is worked out (before: all sixteen, through two small arrays). The result is the same to the last digit.
  const L2 = Math.min(zb, falls ? zd : Infinity), zone0 = free[0] ? -zone : -Infinity;
  const set = (fill, count, seen, tone, depth = 9) => { let dirty = false; const f6 = S.rise * 0.6;
    for (let i = 0; i < count; i++) {
      const s = (at0[i] + run) % W, z = s0 + s, out = falls && z > zd, o = i * 16; let w = seen ? +seen(s < W0 ? s : W0) : 1;
      if (falls) { if (out) w = had[i]; else had[i] = w; if (out && (w <= 0 || dropAt(z - zd) - (z - zd) * sa - top[i] * fill * BED_FLAT > depth)) w = 0; }
      if (tone && paint(i, s, w, tone)) dirty = true;
      const k = (w * 4 < 1 ? w * 4 : 1) * sizeOf[i];
      if (k !== size[i]) { size[i] = k; for (let c = 0; c < 12; c++) buf[o + c] = shape[o + c] * k; } // (full size already on the slope at the front)
      const u = z > zone || z < zone0 ? troughAt(z < zd ? z : zd, L, free) : 1, lo = floor[i] * u;
      let y = lo; if (!bars) { const h = (top[i] - f6 * (1 - u)) * fill * BED_FLAT; if (h > lo) y = lo + (h - lo) * (out || w > 1 ? 1 : w); }
      if (z >= za && z <= L2) { buf[o + 12] = xs[i]; buf[o + 13] = y + up[i]; buf[o + 14] = z; } else put(i, z, xs[i], y + up[i]);
    }
    if (m.thinInstancePartialBufferUpdate) m.thinInstancePartialBufferUpdate('matrix', count, 0); else m.thinInstanceBufferUpdated('matrix'); if (dirty) m.thinInstanceBufferUpdated('color'); };
  set(1, n); if (m.thinInstanceRefreshBoundingInfo) m.thinInstanceRefreshBoundingInfo(true);
  return { mesh: m, n, s0, len: W0, falls, step: (dz, fill, thin = 1, seen = null, tone = null, depth = 9) => { run = (run + dz) % W; const count = bars ? Math.max(1, Math.round(n * Math.min(1, 0.4 + fill * 0.8))) : Math.max(3, Math.round(n * Math.min(1, 0.35 + fill * 0.65) * thin)); set(fill, count, seen, tone, depth); m.thinInstanceCount = count; } };
}
