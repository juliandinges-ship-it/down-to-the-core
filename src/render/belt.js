// Conveyor belts in the look of the bucket-wheel excavator's belt (0.5.134): dark troughed belt, strong yellow C-section rails,
// carrying idlers in sets of three, big end drums, dark legs. Everything of one piece goes straight into a few vertex lists
// (colour = vertex colour), so a piece is only one mesh per material family – cheap to build and to draw.
// Local frame: +z = flow, belt surface at y 0.5 (the ports), origin on the ground in the middle of the piece.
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
    const P = pts.map((q) => tf(q, 1)), N = tf(n, 0), U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    P.forEach((q, k) => { g.p.push(q[0], q[1], q[2]); g.n.push(N[0], N[1], N[2]); const w = U[k % U.length]; g.u.push(w[0], w[1]); g.c.push(c[0], c[1], c[2], 1); });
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
  return { fam, face, box, cyl, extrude, turn };
}
// the C-section is not convex: split it for its end caps (other profiles are passed through)
const convex = (p) => (p.length === 8 ? [[p[0], p[1], p[2], p[3]], [p[0], p[3], p[4], p[7]], [p[4], p[5], p[6], p[7]]] : [p]);
export const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; };
export const UP = (q) => [q[2], q[0], q[1]]; // cylinder standing upright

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
  const z0 = (x) => -L / 2 - (bi ? 0 : OV) + (bi * x > 0 ? Math.abs(x) * mi(bi) : 0), z1 = (x) => L / 2 + (bo ? 0 : OV) - (bo * x > 0 ? Math.abs(x) * mi(bo) : 0);
  const f2 = S.f / 2, w2 = S.W / 2, th = 0.022, rise = S.rise, a = S.a, o = S.out, t = heavy ? 0.035 : 0.028;
  const mid = [[-f2, 0], [f2, 0], [f2, -th], [-f2, -th]], side = (s) => [[s * f2, 0], [s * w2, rise], [s * w2, rise - th], [s * f2, -th]];
  const rail = (s) => [[s * a, S.bot], [s * o, S.bot], [s * o, S.bot + t], [s * (a + t), S.bot + t], [s * (a + t), S.top - t], [s * o, S.top - t], [s * o, S.top], [s * a, S.top]];
  G.extrude('belt', mid, z0, z1, tl);
  for (const s of [-1, 1]) {
    G.extrude('belt', side(s), z0, z1, tl); G.extrude('paint', rail(s), z0, z1, tl);
    if (heavy) { const x = s * (a + t + 0.004), y0 = S.bot + t, y1 = S.top - t, A = z0(x) + 0.02, B = z1(x) - 0.02, u = (B - A) / (y1 - y0) / 2; if (B > A) G.face('hazard', [[x, y0, A], [x, y0, B], [x, y1, B], [x, y1, A]], [s, 0, 0], tl, [[0, 0], [u, 0], [u, 1], [0, 1]]); }
  }
  // corner of a bend: the trough and the rail run round the outside
  const corner = (z, y, b, end) => { const s = Math.sign(b) || 1, A = -s * PI / 2, B = end ? A + b : A - b; if (Math.abs(b) < 0.03) return;
    G.turn('belt', [[0, 0], [f2, 0], [w2, rise], [w2, rise - th], [f2, -th], [0, -th]], A, B, y, z, id); G.turn('paint', rail(1), A, B, y, z, id);
    G.cyl('frame', S.W * 0.8, 0.07, 0, y - 0.1, z, id, 20, UP); G.cyl('steel', S.W * 0.5, 0.05, 0, y - 0.16, z, id, 18, UP); };
  if (opts.hubIn) corner(-len / 2, 0.5 - h / 2, bi, 0);
  if (opts.hubOut) corner(len / 2, 0.5 + h / 2, bo, 1);
  // plates with a bolt over the seams of the rails
  for (const [z, b, sl] of [[-L / 2, bi, opts.hubIn || opts.nIn], [L / 2, bo, opts.hubOut || opts.nOut]]) if (!b && sl) for (const s of [-1, 1]) { const e = Math.sign(z); G.cyl('paint', S.top - S.bot + 0.03, 0.02, s * (o + 0.006), (S.top + S.bot) / 2, z, tl, 18); G.cyl('steel', 0.055, 0.02, s * (o + 0.022), (S.top + S.bot) / 2, z - e * 0.001, tl, 6); }
  // carrying idlers: sets of three on a cross bar, return belt and its rollers below
  const n = Math.max(1, Math.round(L)), wing = Math.hypot(w2 - f2, rise), rd = heavy ? 0.1 : 0.08;
  for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * L / n, y = -th - rd / 2 - 0.004;
    G.cyl('steel', rd, S.f * 0.96, 0, y, z, tl, 12);
    for (const s of [-1, 1]) { G.cyl('steel', rd, wing * 0.92, s * (f2 + w2) / 2 + s * 0.012, y + rise / 2, z, tl, 10, rotZ(s * 0.42)); G.box('frame', 0.03, rise + 0.1, 0.05, s * (f2 + 0.004), y - 0.02, z, tl, 0.004); }
    G.box('frame', 2 * a + 0.01, 0.045, 0.06, 0, S.bot + 0.04, z, tl, 0.006);
    for (const s of [-1, 1]) G.cyl('steel', 0.036, 0.016, s * (a + t + 0.008), S.bot + 0.06, z, tl, 6);
    if (!steil && i % 2 === 0) G.cyl('steel', 0.07, S.W * 0.94, 0, S.bot - 0.075, z, tl, 10); }
  if (!steil) { G.box('belt', S.W * 0.9, 0.016, Math.max(0.1, L - 0.1), 0, S.bot - 0.03, 0, tl, 0.003); if (heavy || n > 1) for (const s of [-1, 1]) for (let i = 0; i < n; i += 2) G.box('frame', 0.03, 0.12, 0.05, s * (S.W * 0.49), S.bot - 0.045, -L / 2 + (i + 0.5) * L / n, tl, 0.004); }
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
  const S = beltSize(heavy), X = [-0.45, -0.34, -0.2, -0.07, 0.07, 0.2, 0.34, 0.45], pos = [], uv = [], ind = [], H = S.W * 0.2;
  const rnd = (i, k) => { const v = Math.sin((i + 1) * 12.9898 + k * 78.233 + seed * 3.7) * 43758.5453; return v - Math.floor(v); };
  // k = 0 at the ends and corner seams: there every piece has the same height, so neighbouring heaps meet without a step
  const high = (x, i, j, k = 1) => (Math.abs(x) > 0.44 ? S.rise * 0.7 : S.rise * 0.6 + Math.cos(x / 0.45 * Math.PI / 2) ** 0.7 * H * (0.97 + (rnd(i, j) - 0.5) * 0.5 * k));
  // a sheet of rows × columns; at(i, j) → [x, y, z]
  const sheet = (rows, nj, at, flip) => { const b = pos.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j < nj; j++) { const p = at(i, j); pos.push(...p); uv.push(p[0] * 2, p[2] * 2); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < nj - 1; j++) { const a = b + i * nj + j, c = a + nj; ind.push(...(flip ? [a, c, a + 1, a + 1, c, c + 1] : [a, a + 1, c, a + 1, c + 1, c])); } };
  const nz = Math.max(2, Math.round(L / 0.11)), mit = (b, x) => (b * x > 0 ? Math.abs(x) * S.W * Math.min(2.4, Math.tan(Math.min(2.5, Math.abs(b)) / 2)) : 0), bi = J.bendIn || 0, bo = J.bendOut || 0;
  sheet(nz, X.length, (i, j) => { const k = i && i < nz ? 1 : 0, x = X[j], a = -L / 2 + mit(bi, x), e = L / 2 - mit(bo, x); return [x * S.W * (1 + (j && j < 7 ? (rnd(i, j + 9) - 0.5) * 0.1 * k : 0)), high(x, i, j, k), a + (e - a) * i / nz]; });
  // outside of a bend: the heap goes round the corner
  for (const [hub, b, z, end] of [[J.hubIn, bi, -L / 2, 0], [J.hubOut, bo, L / 2, 1]]) if (hub && Math.abs(b) > 0.03) { const A = -Math.sign(b) * Math.PI / 2, B = end ? A + b : A - b, n = Math.max(2, Math.ceil(Math.abs(b) / 0.18)), R = [0, 0.07, 0.2, 0.34, 0.45];
    sheet(n, R.length, (i, j) => { const w = A + (B - A) * i / n; return [Math.sin(w) * R[j] * S.W, high(R[j], i + 50, j, j && i && i < n ? 1 : 0), z + Math.cos(w) * R[j] * S.W]; }, B > A); }
  const m = new BABYLON.Mesh('beltBed', scene), vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.uvs = uv; const nr = []; BABYLON.VertexData.ComputeNormals(pos, ind, nr); vd.normals = nr; vd.applyToMesh(m); m.isPickable = false; return m;
}

// lumps riding along: thin instances of one stone (one draw call per piece), only their z changes while the belt runs
export function makeRocks(scene, heavy, L, seed) {
  const S = beltSize(heavy), n = Math.min(140, Math.max(6, Math.round(L * (heavy ? 13 : 9)))), m = BABYLON.MeshBuilder.CreateIcoSphere('beltRock', { radius: 1, subdivisions: 1, flat: true }, scene), buf = new Float32Array(n * 16), z = new Float32Array(n), hy = new Float32Array(n);
  const rnd = (i, k) => { const v = Math.sin((i + 1) * 127.1 + k * 311.7 + seed * 5.3) * 43758.5; return v - Math.floor(v); }, q = new BABYLON.Quaternion(), mt = new BABYLON.Matrix(), V = (x, y, w) => new BABYLON.Vector3(x, y, w);
  for (let i = 0; i < n; i++) { const r = (heavy ? 0.052 : 0.036) * (0.6 + rnd(i, 1) ** 2 * 1.5), x = (rnd(i, 2) - 0.5) * 0.66; z[i] = -L / 2 + (i + rnd(i, 3)) * L / n; hy[i] = Math.cos(x / 0.45 * Math.PI / 2) ** 0.7 * S.W * 0.2;
    BABYLON.Quaternion.RotationYawPitchRollToRef(rnd(i, 4) * 6, rnd(i, 5) * 6, rnd(i, 6) * 6, q); BABYLON.Matrix.ComposeToRef(V(r * 1.15, r * 0.8, r), q, V(x * S.W, 0, z[i]), mt); mt.copyToArray(buf, i * 16); }
  m.thinInstanceSetBuffer('matrix', buf, 16, false); m.isPickable = false; m.alwaysSelectAsActiveMesh = false; m.isVisible = false;
  const set = (fill) => { for (let i = 0; i < n; i++) { buf[i * 16 + 13] = S.rise * 0.5 * fill + hy[i] * fill * 0.95 + 0.012; buf[i * 16 + 14] = z[i]; } m.thinInstanceBufferUpdated('matrix'); };
  set(1); if (m.thinInstanceRefreshBoundingInfo) m.thinInstanceRefreshBoundingInfo(true);
  return { mesh: m, n, step: (dz, fill) => { for (let i = 0; i < n; i++) { z[i] += dz; if (z[i] > L / 2) z[i] -= L; } set(fill); m.thinInstanceCount = Math.max(3, Math.round(n * Math.min(1, 0.35 + fill * 0.65))); } };
}
