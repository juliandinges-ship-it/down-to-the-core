// Bucket elevator in the look of the excavator's hoist tower: open yellow lattice tower, steel buckets on a dark belt that
// really run up and down inside, closed boot with feed hopper (−z) and a head with grey hood, drive and discharge chute (+z).
// Origin = floor of the shaft, centred. Ports (logistics.js): in = 1.1 m behind the foot, out = 1.15 m in front at height len;
// belts run 0.5 m above both points.
import { collector, rotZ, UP, rubberMat } from './belt.js';
import { sradMats } from './srad.js';
import { addCaster } from './geo.js';

const R = 0.22, STEP = 0.48, BW = 0.54, Y0 = 0.5, HEAD = 1.05; // drum radius, bucket spacing / width, height of the lower drum, upper drum above len
const PX = 0.42, PZ = 0.46; // tower posts
export const id = (q) => q, SIDE = (q) => [q[2], q[1], q[0]], ALONG = (q) => [q[1], q[2], q[0]];
export const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c]; };

export function emit(scene, G, parent, ghost, name) {
  const M = ghost ? null : sradMats(scene), out = [];
  for (const k in G.fam) { const g = G.fam[k], m = new BABYLON.Mesh(name + k, scene), v = new BABYLON.VertexData(); v.positions = g.p; v.normals = g.n; v.uvs = g.u; v.indices = g.i; if (!ghost) v.colors = g.c; v.applyToMesh(m);
    m.parent = parent; m.material = ghost || (k === 'gurt' ? rubberMat(scene) : M[k]); m.receiveShadows = !ghost; m.isPickable = false; out.push(m); }
  return out;
}

export function buildBecherwerk(scene, opts = {}) {
  const ghost = opts.ghostMat, L = Math.max(3, opts.len || 3), root = new BABYLON.TransformNode('becherwerk', scene), G = collector(!!ghost), PI = Math.PI;
  const box = (mat, w, h, d, x, y, z, c = 0.01, r = null) => G.box(mat, w, h, d, x, y, z, id, c, r);
  const plate = (mat, zy, x, t) => G.extrude(mat, zy, () => x - t / 2, () => x + t / 2, SIDE); // flat sheet cut to a shape, standing across x
  const bolt = (x, y, z, s = 0.035) => ghost || G.cyl('steel', s, 0.02, x, y, z, id, 6);
  const boltZ = (x, y, z, s = 0.035) => ghost || G.cyl('steel', s, 0.02, x, y, z, id, 6, ALONG);
  const top = L + 0.5, y1 = 0.98;

  // ---- tower: four posts, rings, crossed braces on the sides; front and back stay open so the buckets can be seen
  for (const x of [-PX, PX]) for (const z of [-PZ, PZ]) box('paint', 0.085, top - 0.9, 0.085, x, 0.9 + (top - 0.9) / 2, z, 0.012);
  const n = Math.max(1, Math.round((top - y1) / 1.25)), sg = (top - y1) / n, dl = Math.hypot(sg, 2 * PZ) - 0.1, da = Math.atan2(sg, 2 * PZ);
  for (let i = 0; i <= n; i++) { const y = y1 + i * sg, jt = !ghost && i > 0 && i < n; // the preview is rebuilt while you aim: no small parts there
    for (const z of [-PZ, PZ]) box('paint', 2 * PX, 0.06, 0.05, 0, y, z, 0.008);
    for (const x of [-PX, PX]) { box('paint', 0.05, 0.06, 2 * PZ, x, y, 0, 0.008);
      if (jt) for (const z of [-PZ, PZ]) { const s = Math.sign(x), e = Math.sign(z); box('paint', 0.018, 0.24, 0.2, x + s * 0.048, y, z - e * 0.055, 0.004); for (const a of [-0.075, 0.075]) for (const b of [-0.02, -0.11]) bolt(x + s * 0.064, y + a, z + e * b); box('paint', 0.12, 0.16, 0.016, x - s * 0.02, y, z + e * 0.046, 0.004); for (const a of [-0.045, 0.045]) boltZ(x - s * 0.03, y + a, z + e * 0.06); } }
    if (i < n) for (const x of [-PX, PX]) { const s = Math.sign(x); for (const k of [-1, 1]) box('paint', 0.022, 0.05, dl, x + s * (k > 0 ? 0.012 : -0.014), y + sg / 2, 0, 0.005, rotX(-k * da)); if (!ghost) G.cyl('paint', 0.15, 0.02, x + s * 0.03, y + sg / 2, 0, id, 14); bolt(x + s * 0.046, y + sg / 2, 0, 0.045); } }
  // power cable clipped to a post
  G.cyl('cable', 0.035, top + 0.4 - 0.75, -PX - 0.065, 0.75 + (top + 0.4 - 0.75) / 2, PZ - 0.02, id, 8, UP); for (let i = 0; i <= n; i++) box('steel', 0.05, 0.03, 0.06, -PX - 0.06, y1 + (i + 0.5) * sg - (i === n ? sg : 0) - 0.2, PZ - 0.02, 0.004);
  // the belt itself (both runs) between the drums
  for (const s of [-1, 1]) box('belt', BW + 0.06, L + HEAD - Y0, 0.016, 0, (L + HEAD + Y0) / 2, s * R, 0.003);

  // ---- boot
  box('frame', 1.12, 0.07, 0.12, 0, 0.035, 0.5); box('frame', 1.12, 0.07, 0.12, 0, 0.035, -0.5); for (const s of [-1, 1]) { box('frame', 0.12, 0.07, 1.12, s * 0.5, 0.035, 0); for (const z of [-0.5, 0.5]) { box('frame', 0.2, 0.025, 0.2, s * 0.53, 0.0125, z * 1.06); G.cyl('steel', 0.045, 0.05, s * 0.58, 0.045, z * 1.16, id, 6, UP); } }
  for (const s of [-1, 1]) { const x = s * 0.48;
    box('paint', 0.04, 0.9, 0.98, x, 0.52, 0, 0.012);
    for (const z of [-0.47, 0.47]) box('paint', 0.07, 0.92, 0.07, x + s * 0.012, 0.52, z, 0.012);
    box('paint', 0.07, 0.06, 1.0, x + s * 0.012, 0.95, 0, 0.012); for (const z of [-0.36, -0.12, 0.12, 0.36]) bolt(x + s * 0.052, 0.95, z);
    G.face('hazard', [[x + s * 0.0215, 0.09, -0.43], [x + s * 0.0215, 0.09, 0.43], [x + s * 0.0215, 0.2, 0.43], [x + s * 0.0215, 0.2, -0.43]], [s, 0, 0], id, [[0, 0], [3.9, 0], [3.9, 1], [0, 1]]);
    // bearing with tensioning spindle
    box('frame', 0.03, 0.46, 0.06, x + s * 0.035, 0.52, -0.13); box('frame', 0.03, 0.46, 0.06, x + s * 0.035, 0.52, 0.13); box('frame', 0.08, 0.2, 0.2, x + s * 0.055, Y0, 0, 0.03); G.cyl('steel', 0.11, 0.04, x + s * 0.105, Y0, 0, id, 16); G.cyl('dark', 0.06, 0.06, x + s * 0.11, Y0, 0, id, 12);
    for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(x + s * 0.1, Y0 + a * 0.072, b * 0.072, 0.03); G.cyl('steel', 0.028, 0.28, x + s * 0.06, 0.72, 0, id, 8, UP); G.cyl('steel', 0.055, 0.03, x + s * 0.06, 0.8, 0, id, 6, UP); box('frame', 0.07, 0.03, 0.32, x + s * 0.05, 0.76, 0, 0.006); }
  box('paint', 0.94, 0.9, 0.04, 0, 0.52, 0.48, 0.012); box('paint', 1.0, 0.06, 0.07, 0, 0.95, 0.492, 0.012); // front wall with inspection door
  box('grey', 0.56, 0.5, 0.03, 0, 0.52, 0.512, 0.012); for (const x of [-0.24, 0.24]) for (const y of [0.32, 0.52, 0.72]) boltZ(x, y, 0.535, 0.032); box('dark', 0.2, 0.03, 0.03, 0, 0.66, 0.555, 0.008); for (const x of [-0.085, 0.085]) box('dark', 0.03, 0.03, 0.05, x, 0.66, 0.535, 0.004);
  box('paint', 0.94, 0.16, 0.04, 0, 0.13, -0.48, 0.012); box('paint', 0.94, 0.22, 0.04, 0, 0.87, -0.48, 0.012);
  box('dark', 0.94, 0.02, 0.94, 0, 0.065, 0, 0.004); for (const s of [-1, 1]) box('paint', 0.085, 0.6, 0.03, s * 0.44, 0.48, -0.482, 0.006);
  // feed hopper: takes over from the belt behind, slides into the rising buckets
  for (const s of [-1, 1]) { plate('paint', [[-1.06, 0.4], [-1.06, 0.76], [-0.46, 0.76], [-0.46, 0.18]], s * 0.41, 0.025); box('paint', 0.06, 0.04, 0.62, s * 0.42, 0.765, -0.77, 0.01); box('paint', 0.05, 0.34, 0.04, s * 0.428, 0.57, -0.8, 0.008); box('frame', 0.07, 0.42, 0.07, s * 0.41, 0.21, -0.93, 0.012); box('frame', 0.17, 0.02, 0.17, s * 0.41, 0.01, -0.93, 0.004); for (const z of [-0.98, -0.88]) bolt(s * 0.43, 0.44, z); }
  box('steel', 0.8, 0.02, 0.68, 0, 0.315, -0.765, 0.004, rotX(Math.atan2(0.2, 0.62))); box('frame', 0.8, 0.05, 0.05, 0, 0.33, -0.93);

  // ---- head: side panels, round hood, drum shaft, drive
  const yd = L + HEAD;
  for (const s of [-1, 1]) { const x = s * 0.44, arc = Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + i / 12 * PI; return [Math.sin(a) * 0.5, yd + Math.cos(a) * 0.5]; });
    plate('paint', [[-0.5, L + 0.5], [-0.5, yd], [0.5, yd], [0.5, L + 0.5]], x, 0.035); plate('grey', arc, x, 0.035);
    box('paint', 0.075, 0.07, 1.04, x + s * 0.01, L + 0.5, 0, 0.012); box('paint', 0.07, 0.05, 1.02, x + s * 0.012, yd, 0, 0.01); for (const z of [-0.4, -0.2, 0.2, 0.4]) bolt(x + s * 0.055, L + 0.5, z);
    for (const z of [-0.47, 0.47]) box('paint', 0.06, 0.5, 0.06, x + s * 0.012, L + 0.76, z, 0.01);
    box('frame', 0.07, 0.2, 0.24, x + s * 0.05, yd, 0, 0.03); G.cyl('steel', 0.12, 0.04, x + s * 0.1, yd, 0, id, 16); for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(x + s * 0.09, yd + a * 0.07, b * 0.085, 0.03); }
  const hood = (a0, a1) => { const k = 14, r = 0.5, t = 0.02; for (let i = 0; i < k; i++) { const A = a0 + (a1 - a0) * i / k, B = a0 + (a1 - a0) * (i + 1) / k, m = (A + B) / 2, P = (a, q) => [Math.sin(a) * q, yd + Math.cos(a) * q];
    for (const [q, o] of [[r, 1], [r - t, -1]]) { const p = P(A, q), w = P(B, q); G.face('grey', [[-0.46, p[1], p[0]], [0.46, p[1], p[0]], [0.46, w[1], w[0]], [-0.46, w[1], w[0]]], [0, o * Math.cos(m), o * Math.sin(m)], id, [[0.5, 0.5]]); }
    for (const x of [-0.44, 0, 0.44]) { const p = P(m, r + 0.012); box('grey', 0.045, 0.026, r * (a1 - a0) / k + 0.012, x, p[1], p[0], 0.004, rotX(m)); } } };
  hood(-PI / 2, PI * 0.36); box('paint', 0.9, 0.55, 0.035, 0, L + 0.775, -0.48, 0.012);
  box('frame', 0.9, 0.05, 0.06, 0, yd + Math.cos(PI * 0.36) * 0.5, Math.sin(PI * 0.36) * 0.5, 0.01);
  G.cyl('steel', 2 * R - 0.01, BW + 0.08, 0, yd, 0, id, 24); G.cyl('steel', 0.1, 1.16, 0, yd, 0, id, 14);
  // discharge chute onto the belt in front
  const fl = [[0.36, L + 0.97], [1.1, L + 0.68]], an = Math.atan2(fl[0][1] - fl[1][1], fl[1][0] - fl[0][0]);
  box('steel', 0.76, 0.02, Math.hypot(0.74, 0.29), 0, L + 0.825, 0.73, 0.004, rotX(an)); box('paint', 0.86, 0.36, 0.035, 0, L + 0.68, 0.48, 0.012);
  for (const s of [-1, 1]) { plate('paint', [[0.47, L + 0.84], [0.47, yd + 0.16], [0.72, yd + 0.1], [1.12, L + 0.9], [1.12, L + 0.62]], s * 0.39, 0.025); box('paint', 0.05, 0.035, 0.46, s * 0.4, L + 1.025, 0.92, 0.008, rotX(Math.atan2(0.25, 0.4))); box('frame', 0.05, 0.05, 0.64, s * 0.38, L + 0.655, 0.74, 0.008, rotX(0.28)); for (const z of [0.54, 0.64]) bolt(s * 0.41, L + 0.93, z); }
  box('black', 0.74, 0.11, 0.012, 0, L + 0.635, 1.115, 0.002); // rubber apron under the lip
  // gearbox, finned motor, belt guard; amber light, lamp, switch cabinet
  { const x = 0.63, zm = -0.4; box('grey', 0.2, 0.32, 0.36, x, yd, -0.03, 0.04); for (const z of [-0.12, -0.03, 0.06]) box('grey', 0.215, 0.33, 0.018, x, yd, z, 0.003); G.cyl('grey', 0.2, 0.04, x + 0.11, yd, -0.03, id, 18); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; bolt(x + 0.135, yd + Math.sin(a) * 0.075, -0.03 + Math.cos(a) * 0.075, 0.022); }
    G.cyl('motor', 0.26, 0.4, x, yd + 0.01, zm, id, 20, ALONG); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; box('motor', 0.014, 0.035, 0.34, x + Math.sin(a) * 0.14, yd + 0.01 + Math.cos(a) * 0.14, zm, 0.003, rotZ(-a)); }
    G.cyl('dark', 0.28, 0.07, x, yd + 0.01, zm - 0.22, id, 20, ALONG); box('dark', 0.12, 0.08, 0.14, x, yd + 0.18, zm + 0.02, 0.012); box('frame', 0.24, 0.04, 0.82, x, yd - 0.19, -0.2, 0.008); for (const z of [-0.45, 0.05]) box('frame', 0.22, 0.04, 0.05, x - 0.03, yd - 0.27, z, 0.006, rotZ(0.55)); }
  G.cyl('dark', 0.13, 0.04, 0, yd + 0.53, 0, id, 16, UP); G.cyl('amber', 0.1, 0.12, 0, yd + 0.6, 0, id, 16, UP); G.cyl('dark', 0.11, 0.02, 0, yd + 0.67, 0, id, 16, UP);
  box('grey', 0.14, 0.42, 0.3, -0.585, 0.62, 0.3, 0.015); box('dark', 0.01, 0.36, 0.24, -0.658, 0.62, 0.3, 0.002); box('grey', 0.012, 0.34, 0.22, -0.662, 0.62, 0.3, 0.003); G.cyl('screen', 0.035, 0.02, -0.672, 0.74, 0.25, id, 10); G.cyl('lampRed', 0.035, 0.02, -0.672, 0.74, 0.35, id, 10); box('dark', 0.03, 0.08, 0.025, -0.68, 0.6, 0.22, 0.004);
  if (ghost) for (let y = y1 + 0.2; y < top; y += STEP * 2) for (const s of [-1, 1]) box('bucket', BW, 0.18, 0.17, 0, y, s * (R + 0.09));
  for (const m of emit(scene, G, root, ghost, 'bw_')) if (!ghost && (m.name === 'bw_lack' || m.name === 'bw_gurt')) addCaster(m);
  root.metadata = { becher: true, len: L };
  return root;
}

// n buckets on one run of a belt, `step` apart: dir 1 = rising (at −z, open side up), −1 = returning (at +z, upside down, built downwards).
// r = distance of the belt from the middle, hw = half the bucket width. Also used by the excavator's hoist tower.
export function bucketRun(scene, parent, dir, n, step, r, hw, name) {
  const prof = [[0.008, 0.2], [0.008, 0.02], [0.05, 0], [0.12, 0.03], [0.185, 0.15]], lip = prof[prof.length - 1]; // [away from the belt, up]
  const G = collector(), tf = (q) => [q[0], q[1] * dir, q[2]]; // dir 1 = rising
    for (let i = 0; i < n; i++) { const y = i * step, P = (p, x, o = 0) => [x, p[1] + y, -dir * (r + p[0] + o)], Tn = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [0, (a[0] - b[0]) / l, -dir * ((b[1] - a[1]) / l)]; };
      for (let k = 0; k < prof.length - 1; k++) { const a = prof[k], b = prof[k + 1], N = Tn(a, b); // the sheet from outside and inside
        const out = k === 0 ? [0, 0, dir] : [0, -Math.abs(N[1]), -dir * Math.abs(N[2])];
        G.face('bucket', [P(a, -hw), P(a, hw), P(b, hw), P(b, -hw)], out, tf); G.face('bucket', [P(a, -hw), P(a, hw), P(b, hw), P(b, -hw)].map((q) => [q[0], q[1] - out[1] * 0.006, q[2] - out[2] * 0.006]), out.map((v) => -v), tf); }
      for (const s of [-1, 1]) for (const e of [1, -1]) G.face('bucket', prof.map((p) => P(p, s * (hw - (e > 0 ? 0 : 0.006)))), [s * e, 0, 0], tf);
      const Q = P(lip, 0); G.box('bucketEdge', 2 * hw + 0.02, 0.04, 0.014, 0, Q[1] - 0.012, Q[2], tf, 0.004);
      for (const x of [-0.16, 0.16]) G.cyl('steel', 0.035, 0.02, x, P([0, 0.12], 0)[1], -dir * (r + 0.018), tf, 6, ALONG); }
  return emit(scene, G, parent, null, name);
}

// The moving part: the rising buckets (behind, open side up) and the returning ones (in front, upside down). Each run is one mesh that
// shifts by less than one spacing and jumps back – the jump is hidden inside the boot and the head.
export function makeBuckets(scene, len) {
  const L = Math.max(3, len || 3), root = new BABYLON.TransformNode('bwRun', scene), n = Math.floor((L + HEAD - Y0) / STEP), hw = BW / 2;
  const run = (dir) => { const node = new BABYLON.TransformNode('bwRunN', scene); node.parent = root; node.position.y = dir > 0 ? Y0 : L + HEAD; return { node, meshes: bucketRun(scene, node, dir, n, STEP, R, hw, 'bwB_') }; };
  const up = run(1), down = run(-1); let fill = null;
  { // heap in the rising buckets
    const pos = [], ind = [], nor = [], uv = [], ring = [[-hw + 0.02, 0.012], [hw - 0.02, 0.012], [hw - 0.02, 0.17], [-hw + 0.02, 0.17]];
    for (let i = 0; i < n; i++) { const r = (k) => { const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return v - Math.floor(v); }, y = i * STEP, b0 = ring.map(([x, d], k) => [x, y + 0.135 + r(k) * 0.015, -(R + d)]), tops = [[-0.12, 0.09], [0.1, 0.1]].map(([x, d], k) => [x + r(k + 5) * 0.05, y + 0.19 + r(k + 7) * 0.035, -(R + d)]);
      for (const t of [[b0[0], b0[1], tops[1]], [b0[0], tops[1], tops[0]], [b0[1], b0[2], tops[1]], [b0[2], b0[3], tops[0]], [b0[2], tops[0], tops[1]], [b0[3], b0[0], tops[0]]]) { const b = pos.length / 3, [a, c, d] = t, u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...N) || 1, f = N[1] < 0 ? -1 : 1; N = N.map((q) => q * f / l);
        for (const q of t) { pos.push(...q); nor.push(...N); uv.push(q[0] * 2, q[2] * 2 + i * 0.37); } ind.push(b, ...(f > 0 ? [b + 2, b + 1] : [b + 1, b + 2])); } }
    fill = new BABYLON.Mesh('bwFill', scene); const vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, normals: nor, uvs: uv, indices: ind }); vd.applyToMesh(fill); fill.parent = up.node; fill.isPickable = false; fill.isVisible = false; }
  // material in the feed hopper and on the discharge chute, with a few lumps sliding along
  const slides = [[-1.08, 0.5, -0.5, 0.37, 0.36], [0.4, L + 1.0, 1.1, L + 0.75, 0.34]]; let flowM = null, lumps = null; const buf = new Float32Array(16 * 16);
  { const pos = [], ind = [], uv = [], nor = []; for (const [za, ya, zb, yb, w] of slides) { const b = pos.length / 3, nx = 6, nz = 7;
      for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const f = i / nz, x = (j / nx - 0.5) * 2, h = (1 - x * x) * 0.06 * Math.sin(Math.PI * (0.15 + f * 0.7)) + Math.sin(i * 2.3 + j * 1.7) * 0.008; pos.push(x * w, ya + (yb - ya) * f + h, za + (zb - za) * f); uv.push(x * w * 2, f * 1.4); }
      for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const q = b + i * (nx + 1) + j, r = q + nx + 1; ind.push(q, q + 1, r, q + 1, r + 1, r); } }
    BABYLON.VertexData.ComputeNormals(pos, ind, nor); flowM = new BABYLON.Mesh('bwFlow', scene); const vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, normals: nor, uvs: uv, indices: ind }); vd.applyToMesh(flowM); flowM.parent = root; flowM.isPickable = false; flowM.isVisible = false;
    lumps = BABYLON.MeshBuilder.CreateIcoSphere('bwLump', { radius: 1, subdivisions: 1, flat: true }, scene); lumps.parent = root; lumps.isPickable = false; lumps.isVisible = false; lumps.alwaysSelectAsActiveMesh = true; lumps.thinInstanceSetBuffer('matrix', buf, 16, false); }
  const q = new BABYLON.Quaternion(), mt = new BABYLON.Matrix(), sc = new BABYLON.Vector3(), pv = new BABYLON.Vector3(); let tm = 0;
  const slide = () => { for (let i = 0; i < 16; i++) { const [za, ya, zb, yb, w] = slides[i % 2], r = (k) => { const x = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return x - Math.floor(x); }, f = (i / 16 + r(1) * 0.1 + tm * 0.75) % 1, z = 0.022 + r(2) * 0.03;
      pv.set((r(3) - 0.5) * 1.5 * w, ya + (yb - ya) * f + 0.06 * Math.sin(Math.PI * (0.15 + f * 0.7)) * (1 - (r(3) * 1.5 - 0.75) ** 2) + z * 0.4, za + (zb - za) * f); sc.set(z * 1.2, z, z); BABYLON.Quaternion.RotationYawPitchRollToRef(r(4) * 6, r(5) * 6, 0, q); BABYLON.Matrix.ComposeToRef(sc, q, pv, mt); mt.copyToArray(buf, i * 16); }
    lumps.thinInstanceBufferUpdated('matrix'); };
  slide();
  let ph = 0, v = 0, last = null;
  return { root, n, fill, step(dt, on, mat, eye) { // runs up and slows down softly
    v += ((on ? 1 : 0) - v) * Math.min(1, dt * 2.5); if (!on && v < 0.01) v = 0;
    const near = (y) => !eye || Math.hypot(eye.x - root.parent.position.x, eye.y - root.parent.position.y - y, eye.z - root.parent.position.z) < 34;
    if (fill) { fill.isVisible = flowM.isVisible = !!mat; lumps.isVisible = !!mat && (near(0) || near(L)); if (mat && mat !== last) { last = mat; fill.material = flowM.material = lumps.material = mat; } }
    if (v > 0) { ph = (ph + dt * 0.95 * v) % STEP; up.node.position.y = Y0 + ph; down.node.position.y = L + HEAD - ph; if (lumps && lumps.isVisible) { tm = (tm + dt * v) % 4; slide(); } } } };
}
