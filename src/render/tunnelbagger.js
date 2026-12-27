// Tunnel excavator as a roadheader (0.5.298, Julian: B1): low crawler, telescopic boom with a spiral cutter head that sweeps the face,
// loading apron with gathering stars, chain conveyor through the machine to the belt behind it.
import { collector } from './bahnkit.js';
import { emit, id, SIDE, ALONG } from './becher.js';
import { UP } from './belt.js';
import { fold, bar } from './strom.js';
import { trackAt, trackLen } from './srad.js';
import { addCaster } from './geo.js';
import { TB, headAt, boomTo, cylAt, wayAt, wayLen, apronLen, LOAD, loadLen, lumpAt } from './fraese.js';
import { lumpMat, markOf, lumpScale } from './brocken.js';

const PI = Math.PI, TAU = PI * 2;
function kit(ghost) {
  const G = collector(!!ghost), K = { G, ghost };
  K.box = (mat, w, h, d, x, y, z, c = 0.012, r = null) => G.box(mat, w, h, d, x, y, z, id, c, r);
  K.cyl = (mat, d, l, x, y, z, seg = 16, R = null) => G.cyl(mat, d, l, x, y, z, id, seg, R);
  K.side = (mat, zy, x0, x1) => G.extrude(mat, zy, () => x0, () => x1, SIDE);       // outline in z/y, across x
  K.bolt = (x, y, z, R = null, s = 0.03) => ghost || G.cyl('tread', s, 0.02, x, y, z, id, 6, R);
  K.bar = (mat, a, b, t) => bar(G, mat, a, b, t);
  // round bar between two points (sleeve of rings)
  K.haz = (pts, n, u) => { const [a, b, c, d] = pts, at = (p, q, t) => p.map((v, i) => v + (q[i] - v) * Math.max(0, Math.min(1, t))), N = Math.max(4, Math.round(u * 8)), sk = 0.9 / N; for (let i = -1; i <= N; i++) G.face(i & 1 ? 'dark' : 'paint', [at(a, b, i / N), at(a, b, (i + 1) / N), at(d, c, (i + 1) / N + sk), at(d, c, i / N + sk)], n, id); };
  return K;
}
const slopeOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const tiltX = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0], q[1] * c + q[2] * s, -q[1] * s + q[2] * c]; };   // forward end up by a

const SIG = [-0.36, 0, -1.02];
function body(K) {
  const { G, box, cyl, side, bolt, haz, ghost } = K, X = TB.trackX;
  for (const s of [-1, 1]) {
    const x = s * X;                                                                                            // track frame, wheels, rollers
    box('frame', 0.16, 0.22, 1.5, x, 0.26, 0); box('paint', 0.03, 0.15, 1.24, x + s * 0.1, 0.27, 0, 0.006); for (let i = -2; i <= 2; i++) cyl('dark', 0.09, 0.02, x + s * 0.12, 0.27, i * 0.24, 12);
    for (const z of [-TB.hl, TB.hl]) { cyl('dark', 0.36, 0.2, x, 0.25, z, 22); cyl('tread', 0.16, 0.28, x, 0.25, z, 14); if (!ghost) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bolt(x + s * 0.145, 0.25 + Math.cos(a) * 0.055, z + Math.sin(a) * 0.055, null, 0.022); } }
    for (let i = 0; i < 5; i++) cyl('tread', 0.13, 0.26, x, 0.12, -0.56 + i * 0.28, 12);
    box('paint', 0.42, 0.03, 1.55, x + s * 0.02, 0.56, 0, 0.008); haz([[x + s * 0.232, 0.5, -0.77], [x + s * 0.232, 0.5, 0.77], [x + s * 0.232, 0.57, 0.77], [x + s * 0.232, 0.57, -0.77]], [s, 0, 0], 1.6); box('paint', 0.012, 0.08, 1.55, x + s * 0.224, 0.535, 0, 0.002);
    // side bodies left and right of the open conveyor channel
    side('paint', [[-1.32, 0.68], [0.86, 0.6], [1.0, 0.78], [0.96, 1.12], [0.8, 1.2], [-1.24, 1.2], [-1.34, 1.08]], s > 0 ? 0.28 : -0.84, s > 0 ? 0.84 : -0.28);
    box('frame', 0.03, 0.5, 2.1, s * 0.268, 0.93, -0.2, 0.004); box('frame', 0.5, 0.1, 0.24, s * 0.5, 0.62, 0.45); box('frame', 0.5, 0.1, 0.24, s * 0.5, 0.62, -0.5);
    for (let i = 0; i < 6; i++) { bolt(s * 0.85, 1.15, -1.1 + i * 0.37); bolt(s * 0.85, 0.73, -1.1 + i * 0.37); }
    box('dark', 0.008, 0.26, 0.44, s * 0.843, 0.93, -0.2, 0.002); for (let i = 0; i < 7; i++) box('tread', 0.02, 0.014, 0.42, s * 0.85, 0.83 + i * 0.033, -0.2, 0.003);   // louvres
    box('dark', 0.006, 0.34, 0.012, s * 0.843, 0.92, 0.3, 0.001); box('dark', 0.006, 0.34, 0.012, s * 0.843, 0.92, -0.72, 0.001); box('tread', 0.02, 0.03, 0.1, s * 0.852, 0.95, 0.42, 0.004);   // doors with handle
    box('frame', 0.26, 0.03, 0.16, s * 0.98, 0.5, -0.95, 0.005);                                                 // step
  }
  // bridge that carries the turret, over the channel
  side('paint', [[0.02, 1.2], [0.8, 1.2], [0.72, 1.32], [0.1, 1.32]], -0.66, 0.66); cyl('dark', 0.72, 0.05, 0, 1.345, TB.pivot[2], 28, UP); if (!ghost) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; bolt(Math.sin(a) * 0.32, 1.375, TB.pivot[2] + Math.cos(a) * 0.32, UP, 0.035); }
  // front lamps on the bridge
  for (const s of [-1, 1]) { box('dark', 0.13, 0.13, 0.1, s * 0.62, 1.4, 0.72, 0.015); cyl('grey', 0.1, 0.012, s * 0.62, 1.4, 0.777, 16, ALONG); box('frame', 0.03, 0.06, 0.03, s * 0.62, 1.33, 0.7, 0.003); }
  // chain conveyor: trough with side walls, tail boom with drum over the belt
  const seg = (a, b, w, h) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = slopeOf([a[1], a[0]], [b[1], b[0]]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = tiltX(Math.atan2(b[0] - a[0], b[1] - a[1])); void t;
    box('dark', w, 0.03, l, 0, m[0] - 0.035, m[1], 0.003, R); for (const s of [-1, 1]) box('frame', 0.025, h, l + 0.04, s * (w / 2 + 0.01), m[0] + h / 2 - 0.05, m[1], 0.004, R); };
  seg([0.72, 0.45], [0.3, 1.2], 0.44, 0.2); seg([1.12, -2.08], [0.72, 0.45], 0.44, 0.2);
  { const R = tiltX(-0.157); for (const s of [-1, 1]) { box('paint', 0.035, 0.2, 0.85, s * 0.27, 1.09, -1.74, 0.006, R); K.bar('frame', [s * 0.3, 0.75, -1.3], [s * 0.27, 1.02, -1.95], 0.045); } cyl('dark', 0.19, 0.46, 0, 1.06, -2.08, 18); cyl('tread', 0.09, 0.6, 0, 1.06, -2.08, 12); cyl('motor', 0.17, 0.2, 0.4, 1.06, -2.06, 16); haz([[-0.29, 0.98, -2.165], [0.29, 0.98, -2.165], [0.29, 1.06, -2.165], [-0.29, 1.06, -2.165]], [0, 0, -1], 0.6); box('paint', 0.58, 0.09, 0.012, 0, 1.02, -2.155, 0.002); }
  // driver's place on the left: seat, levers, screen, canopy
  box('dark', 0.36, 0.06, 0.36, -0.54, 1.34, -0.72, 0.02); box('dark', 0.34, 0.34, 0.07, -0.54, 1.52, -0.9, 0.025, tiltX(0.12)); box('frame', 0.2, 0.12, 0.2, -0.54, 1.26, -0.72);
  box('grey', 0.4, 0.3, 0.13, -0.54, 1.38, -0.2, 0.015); box('screen', 0.2, 0.12, 0.01, -0.54, 1.47, -0.27, 0.002); for (const x of [-0.68, -0.6, -0.48, -0.4]) { cyl('tread', 0.016, 0.16, x, 1.58, -0.24, 6, UP); cyl('red', 0.035, 0.035, x, 1.67, -0.24, 8, UP); }
  for (const x of [-0.76, -0.3]) for (const z of [-1.08, -0.1]) box('frame', 0.045, 0.7, 0.045, x, 1.54, z, 0.008);
  box('paint', 0.56, 0.045, 1.14, -0.53, 1.89, -0.59, 0.015); for (const x of [-0.7, -0.53, -0.36]) box('paint', 0.05, 0.018, 1.04, x, 1.92, -0.59, 0.004); box('frame', 0.045, 0.045, 0.98, -0.76, 1.45, -0.59, 0.006);
  if (!ghost) for (let i = 0; i < 5; i++) K.bar('tread', [-0.76, 1.56 + i * 0.07, -0.1], [-0.3, 1.56 + i * 0.07, -0.1], 0.012);                                                 // guard in front
  box('dark', 0.12, 0.1, 0.09, -0.32, 1.81, 0.02, 0.012); cyl('grey', 0.085, 0.012, -0.32, 1.81, 0.07, 14, ALONG); box('dark', 0.12, 0.09, 0.08, -0.55, 1.81, -1.19, 0.012); cyl('red', 0.07, 0.012, -0.55, 1.81, -1.235, 12, ALONG);
  // signal light on the canopy: amber on top, green below (both dark here; the lit glasses are meshes of their own)
  cyl('dark', 0.1, 0.03, SIG[0], 1.925, SIG[2], 14, UP); cyl('grey', 0.075, 0.05, SIG[0], 1.965, SIG[2], 14, UP); cyl('dark', 0.082, 0.012, SIG[0], 1.996, SIG[2], 14, UP); cyl('grey', 0.075, 0.05, SIG[0], 2.027, SIG[2], 14, UP); cyl('dark', 0.082, 0.014, SIG[0], 2.059, SIG[2], 14, UP);
  // right: power pack with cooler, exhaust-free electric motor, cabinet, cable reel
  side('paint', [[-0.75, 1.2], [0.1, 1.2], [0.02, 1.52], [-0.68, 1.52]], 0.32, 0.8); box('dark', 0.36, 0.012, 0.5, 0.56, 1.527, -0.34, 0.002); for (let i = 0; i < 9; i++) box('tread', 0.34, 0.02, 0.014, 0.56, 1.535, -0.55 + i * 0.053, 0.003);
  box('grey', 0.012, 0.22, 0.3, 0.8, 1.36, -0.36, 0.003); cyl('screen', 0.03, 0.02, 0.81, 1.42, -0.42, 10); cyl('lampRed', 0.03, 0.02, 0.81, 1.42, -0.32, 10);
  cyl('motor', 0.3, 0.42, 0.56, 1.36, -1.0, 20, ALONG); if (!ghost) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box('motor', 0.012, 0.03, 0.36, 0.56 + Math.sin(a) * 0.16, 1.36 + Math.cos(a) * 0.16, -1.0, 0.002, (q) => [q[0] * Math.cos(a) + q[1] * Math.sin(a), -q[0] * Math.sin(a) + q[1] * Math.cos(a), q[2]]); }
  for (const x of [0.4, 0.72]) cyl('paint', 0.5, 0.025, x, 0.98, -1.58, 24); cyl('cable', 0.4, 0.3, 0.56, 0.98, -1.58, 20); cyl('tread', 0.09, 0.42, 0.56, 0.98, -1.58, 10); for (const x of [0.36, 0.76]) K.bar('frame', [x, 0.86, -1.3], [x, 0.98, -1.58], 0.045);
  // stabilisers at the back
  for (const s of [-1, 1]) { box('frame', 0.12, 0.34, 0.12, s * 0.62, 0.62, -1.36, 0.01); cyl('chrome', 0.06, 0.3, s * 0.62, 0.4, -1.36, 10, UP); box('dark', 0.24, 0.04, 0.24, s * 0.62, 0.24, -1.36, 0.01); }
  // loading apron: middle plate and two wings that follow the round tunnel
  const A = (x, y, z) => [x, y, z], top = (P, n) => { G.face('tread', P, n, id); G.face('frame', P.map((q) => [q[0], q[1] - 0.035, q[2]]), n.map((v) => -v), id); };
  const zr = 1.02, zf = 1.95, yr = 0.34, yf = 0.07;
  top([A(-0.3, yr, zr), A(0.3, yr, zr), A(0.42, yf, zf), A(-0.42, yf, zf)], [0, 0.96, 0.28]);
  for (const s of [-1, 1]) { top([A(s * 0.3, yr, zr), A(s * 0.42, yf, zf), A(s * 0.98, yf + 0.2, zf - 0.12), A(s * 0.72, yr + 0.18, zr)], [-s * 0.34, 0.9, 0.26]);
    K.bar('paint', [s * 0.98, yf + 0.24, zf - 0.12], [s * 0.74, yr + 0.24, zr - 0.02], 0.06); K.bar('paint', [s * 0.42, yf, zf], [s * 0.98, yf + 0.2, zf - 0.12], 0.045); K.bar('chrome', [s * 0.62, 0.62, 0.92], [s * 0.56, 0.36, 1.2], 0.05); }
  K.bar('paint', [-0.42, yf, zf], [0.42, yf, zf], 0.045);
  if (!ghost) for (let i = -6; i <= 6; i++) { const x = i * 0.14, w = Math.max(0, Math.abs(x) - 0.42) / 0.56; box('tread', 0.05, 0.03, 0.11, x, yf + w * 0.2 - 0.005, zf + 0.05 - w * 0.12, 0.006); }
}
// gathering star: disc with five curved arms, turning on the apron
function star(K, s) { const { G, cyl } = K; cyl('dark', 0.2, 0.05, 0, 0.02, 0, 18, UP); cyl('tread', 0.1, 0.05, 0, 0.06, 0, 12, UP); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, P = (r, b) => [Math.sin(a + b) * r, 0.035, Math.cos(a + b) * r]; bar(G, 'paint', P(0.07, 0), P(0.17, s * 0.18), 0.05); bar(G, 'tread', P(0.17, s * 0.18), P(0.27, s * 0.5), 0.045); } }
function turret(K) { const { side, cyl, box } = K; cyl('paint', 0.62, 0.1, 0, -0.08, 0, 28, UP); for (const s of [-1, 1]) { side('paint', [[-0.24, -0.12], [0.26, -0.12], [0.12, 0.13], [-0.1, 0.13]], s > 0 ? 0.17 : -0.23, s > 0 ? 0.23 : -0.17); cyl('tread', 0.12, 0.05, s * 0.25, 0, 0, 14); box('frame', 0.09, 0.1, 0.12, s * 0.3, -0.12, 0.12, 0.01); } cyl('tread', 0.09, 0.52, 0, 0, 0, 14); }
// boom, along +z from the pivot; the inner part slides in it
function boomOut(K) { const { side, box, cyl, bolt, haz } = K; side('paint', [[-0.42, -0.11], [0.05, -0.15], [1.1, -0.12], [1.1, 0.12], [0.05, 0.15], [-0.42, 0.11]], -0.15, 0.15); box('dark', 0.36, 0.3, 0.09, 0, 0, 1.08, 0.015); box('frame', 0.34, 0.28, 0.07, 0, 0, 0.62, 0.012);
  for (const s of [-1, 1]) { haz([[s * 0.153, -0.06, 0.68], [s * 0.153, -0.06, 1.1], [s * 0.153, 0.06, 1.1], [s * 0.153, 0.06, 0.68]], [s, 0, 0], 0.7); for (const z of [-0.2, 0.15, 0.45]) for (const y of [-0.08, 0.08]) bolt(s * 0.155, y, z); box('frame', 0.05, 0.1, 0.12, s * 0.2, -0.12, 0.98, 0.01); cyl('tread', 0.06, 0.06, s * 0.23, -0.12, 0.98, 10); }
  for (const x of [-0.06, 0, 0.06]) { K.bar('cable', [x, 0.17, 0.1], [x, 0.165, 1.0], 0.028); } box('frame', 0.2, 0.03, 0.05, 0, 0.17, 0.45, 0.004); box('frame', 0.2, 0.03, 0.05, 0, 0.168, 0.8, 0.004); }
function boomIn(K) { const L = TB.lref, { G, box, cyl } = K; G.cyl('chrome', 0.2, 1.92, 0, 0, L - 1.16, id, 22, ALONG); box('paint', 0.27, 0.27, 0.2, 0, 0, L - 0.33, 0.03); cyl('dark', 0.26, 0.09, 0, 0, L - 0.23, 24, ALONG); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.bolt(Math.sin(a) * 0.105, Math.cos(a) * 0.105, L - 0.19, ALONG, 0.025); } }
// cutter head: bulb with picks in three spirals, middle at the origin
function cutter(K) {
  const { G, ghost } = K, prof = [[-0.2, 0.14], [-0.12, 0.2], [0, 0.215], [0.1, 0.185], [0.19, 0.11], [0.23, 0.0]], n = ghost ? 12 : 26;
  for (let k = 0; k < prof.length - 1; k++) { const [z0, r0] = prof[k], [z1, r1] = prof[k + 1], l = Math.hypot(z1 - z0, r1 - r0), nr = (z1 - z0) / l, nz = (r0 - r1) / l; for (let i = 0; i < n; i++) { const A = i / n * TAU, B = (i + 1) / n * TAU, P = (r, z, a) => [Math.sin(a) * r, Math.cos(a) * r, z], N = (a) => [Math.sin(a) * nr, Math.cos(a) * nr, nz]; G.face('dark', r1 < 1e-6 ? [P(r0, z0, A), P(r0, z0, B), P(0, z1, A)] : [P(r0, z0, A), P(r0, z0, B), P(r1, z1, B), P(r1, z1, A)], r1 < 1e-6 ? [N(A), N(B), N(A)] : [N(A), N(B), N(B), N(A)], id); } }
  const R = (z) => { for (let k = 0; k < prof.length - 1; k++) if (z <= prof[k + 1][0]) { const f = (z - prof[k][0]) / (prof[k + 1][0] - prof[k][0]); return prof[k][1] + (prof[k + 1][1] - prof[k][1]) * f; } return 0; };
  for (let s = 0; s < 3; s++) for (let i = 0; i < (ghost ? 4 : 10); i++) { const f = i / (ghost ? 3 : 9), z = -0.15 + f * 0.34, a = s / 3 * TAU + f * 3.4, r = R(z), up = 0.35 + f * 0.9, o = [Math.sin(a) * Math.cos(up - 0.35), Math.cos(a) * Math.cos(up - 0.35), Math.sin(up - 0.35)], t = [Math.cos(a) * 0.45, -Math.sin(a) * 0.45, 0], P = (q) => [Math.sin(a) * r + (o[0] + t[0]) * q, Math.cos(a) * r + (o[1] + t[1]) * q, z + o[2] * q];
    bar(G, 'rust', P(-0.03), P(0.035), 0.05); bar(G, 'tread', P(0.03), P(0.075), 0.03); }
}
export function buildTunnelbagger(scene, ghost) {
  const node = (n, p) => { const t = new BABYLON.TransformNode(n, scene); t.parent = p; return t; }, root = node('pl_bagger', null), hull = node('tbHull', root);
  const part = (name, parent, fill, cast = true, one = true) => { const K = kit(ghost); fill(K); if (one && !ghost) fold(K.G); const list = emit(scene, K.G, parent, ghost, name); if (!ghost && cast) for (const m of list) if (m.name.endsWith('lack')) addCaster(m); return list; };
  part('tb_', hull, body, true, false);
  const yaw = node('tbYaw', hull); yaw.position.set(...TB.pivot); part('tbT_', yaw, turret);
  const pitch = node('tbPitch', yaw); part('tbB_', pitch, boomOut);
  const slide = node('tbSlide', pitch); part('tbI_', slide, boomIn, false);
  const head = node('tbHead', slide); head.position.z = TB.lref; part('tbH_', head, cutter);
  const cylB = node('tbCyl', yaw), rod = node('tbRod', cylB); part('tbC_', cylB, (K) => { for (const s of [-1, 1]) { K.cyl('paint', 0.09, 0.52, s * 0.3, 0, 0.26, 14, ALONG); K.cyl('dark', 0.105, 0.05, s * 0.3, 0, 0.5, 14, ALONG); } }, false); part('tbR_', rod, (K) => { for (const s of [-1, 1]) K.cyl('chrome', 0.05, 0.6, s * 0.3, 0, -0.3, 12, ALONG); for (const s of [-1, 1]) K.cyl('tread', 0.09, 0.1, s * 0.27, 0, 0, 12); }, false);
  const stars = [-1, 1].map((s) => { const q = node('tbStar', hull), t = node('tbStarT', q); q.position.set(s * 0.42, 0.29, 1.5); q.rotation.set(0.28, 0, s * 0.2); part('tbS_', t, (K) => star(K, s), false); return t; });
  // chain shoes and conveyor bars: one mesh each, moved as copies
  let shoes = null, bars = null, sb = null, bb = null; const NB = 15;
  if (ghost) for (const s of [-1, 1]) part('tbG_', hull, (K) => K.box('track', 0.36, 0.5, 2.1, s * TB.trackX, 0.25, 0));
  else {
    const one = (name, fill) => { const l = part(name, hull, fill, false)[0]; return l; };
    shoes = one('tbShoe_', (K) => { const l = trackLen(TB.hl, TB.th) / TB.shoes; K.box('track', 0.36, 0.03, l * 0.93, 0, 0, 0, 0.004); K.box('track', 0.36, 0.035, 0.022, 0, -0.028, 0, 0.004); });
    bars = one('tbBar_', (K) => { K.box('tread', 0.4, 0.035, 0.03, 0, 0, 0, 0.005); for (const s of [-1, 1]) K.box('dark', 0.04, 0.03, 0.1, s * 0.17, -0.004, 0, 0.004); });
    if (shoes && shoes.thinInstanceSetBuffer) { sb = new Float32Array(TB.shoes * 32); bb = new Float32Array(NB * 16); }
  }
  // lit glasses: headlamps + tail lamp, green, amber. Switched as whole meshes (one draw call each, only while lit)
  const lit = (name, fill) => { if (ghost) return null; const m = part(name, hull, fill, false)[0]; m.receiveShadows = false; m.setEnabled(false); return m; };
  const lamps = lit('tbL_', ({ cyl }) => { for (const s of [-1, 1]) cyl('lamp', 0.104, 0.014, s * 0.62, 1.4, 0.779, 16, ALONG); cyl('lamp', 0.089, 0.014, -0.32, 1.81, 0.072, 14, ALONG); cyl('lampRed', 0.074, 0.014, -0.55, 1.81, -1.237, 12, ALONG); });
  const green = lit('tbG_', ({ cyl }) => cyl('led', 0.08, 0.05, SIG[0], 1.965, SIG[2], 14, UP)), amber = lit('tbA_', ({ cyl }) => cyl('amber', 0.08, 0.05, SIG[0], 2.027, SIG[2], 14, UP));
  // the rock on apron and conveyor: thin instances of one stone, each names its material (brocken.js)
  let rocks = null, lb = null, lc = null, ls = null; const lk = new Array(LOAD.n).fill(null), last = new Float32Array(LOAD.n), rnd = (i, k) => { const v = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
  if (!ghost && BABYLON.MeshBuilder.CreateIcoSphere) { rocks = BABYLON.MeshBuilder.CreateIcoSphere('tbRock', { radius: 1, subdivisions: 1, flat: true }, scene); rocks.parent = hull; rocks.material = lumpMat('erde'); rocks.isPickable = false; rocks.receiveShadows = true; if (!rocks.thinInstanceSetBuffer) rocks.setEnabled(false); }
  if (rocks && rocks.thinInstanceSetBuffer) { lb = new Float32Array(LOAD.n * 16); lc = new Float32Array(LOAD.n * 4); const q = new BABYLON.Quaternion(), mt = new BABYLON.Matrix(), V = (x, y, z) => new BABYLON.Vector3(x, y, z);
    for (let i = 0; i < LOAD.n; i++) { const r = 0.034 * (0.7 + rnd(i, 1) ** 2 * 1.4), t = 0.75 + rnd(i, 7) * 0.5; BABYLON.Quaternion.RotationYawPitchRollToRef(rnd(i, 4) * 6, rnd(i, 5) * 6, rnd(i, 6) * 6, q); BABYLON.Matrix.ComposeToRef(V(r * 1.15, r * 0.8, r), q, V(0, 0, 0), mt); mt.copyToArray(lb, i * 16); lc.set([t, t, t, 2], i * 4); } ls = lb.slice(); }
  let rode = 0, laid = false;
  const layRocks = (mat) => { let dye = false; for (let i = 0; i < LOAD.n; i++) { const s = (i * 0.6180339887 + rode / loadLen) % 1 * loadLen; if (s < last[i]) { lk[i] = mat; if (mat) { lc[i * 4 + 3] = markOf(mat); dye = true; } } last[i] = s;   // a lump takes its material where it enters and keeps it
      const m = lk[i], k = m ? lumpScale(m) * Math.min(1, s * 6, (loadLen - s) * 12) : 0, [x, y, z] = lumpAt(s, (rnd(i, 2) - 0.5) * 1.84); for (let j = 0; j < 12; j++) lb[i * 16 + j] = ls[i * 16 + j] * k; lb[i * 16 + 12] = x; lb[i * 16 + 13] = y; lb[i * 16 + 14] = z; }
    if (!laid) { rocks.thinInstanceSetBuffer('color', lc, 4, false); rocks.thinInstanceSetBuffer('matrix', lb, 16, false); if (rocks.thinInstanceRefreshBoundingInfo) { for (let i = 0; i < LOAD.n; i++) lb[i * 16] = lb[i * 16] || 0; rocks.thinInstanceRefreshBoundingInfo(true); } rocks.alwaysSelectAsActiveMesh = false; laid = true; } else { rocks.thinInstanceBufferUpdated('matrix'); if (dye) rocks.thinInstanceBufferUpdated('color'); } };
  const put = (buf, k, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); buf.set([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, x, y, z, 1], k * 16); };
  let drove = 0, chain = 0, first = true;
  const layShoes = () => { const per = trackLen(TB.hl, TB.th); [-1, 1].forEach((s, j) => { for (let i = 0; i < TB.shoes; i++) { const [y, z, a] = trackAt(i / TB.shoes * per - drove, TB.hl, TB.th); put(sb, j * TB.shoes + i, s * TB.trackX, y, z, a); } }); };
  const layBars = () => { const L = wayLen - apronLen; for (let i = 0; i < NB; i++) { const [y, z, a] = wayAt(apronLen + (i / NB * L + chain) % L); put(bb, i, 0, y + 0.012, z, -a); } };
  const pose = (h) => { const q = boomTo(h), c = cylAt(q.pitch); yaw.rotation.y = q.yaw; pitch.rotation.x = -q.pitch; slide.position.z = q.len - TB.lref; cylB.position.set(0, -0.34, 0.12); cylB.rotation.x = -c.ang; rod.position.z = c.len; };
  const M = { hull, head, t: 6, lag: 0, run: 0, sig: 'off',
    // rock that enters the apron now (null = nothing is cut); fill: a loaded machine starts with its conveyor full
    mat: null, near: true, fill(mat) { if (ls && mat) { for (let i = 0; i < LOAD.n; i++) { lk[i] = mat; lc[i * 4 + 3] = markOf(mat); last[i] = 0; } if (laid) rocks.thinInstanceBufferUpdated('color'); layRocks(mat); } },
    carries: () => lk.filter(Boolean).length, kinds: () => [...new Set(lk.filter(Boolean))],
    lights(sig, on, blink) { M.sig = sig; for (const [m, v] of [[lamps, on], [green, sig === 'run'], [amber, sig === 'wait' && blink]]) if (m && m.isEnabled(false) !== v) m.setEnabled(v); },
    show(v) { if (rocks && ls && rocks.isVisible !== v) rocks.isVisible = v; },
    headWorld() { root.computeWorldMatrix(true); return BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(M.at[0], M.at[1] + (M.lift || 0), M.at[2] + hull.position.z), root.getWorldMatrix()); },
    // dt, forward: metres driven since the last call, run: 0 … 1, lag / lift: see fraese.js
    step(dt, forward, run, lag, lift, slope = 0) {
      M.lag = lag; M.lift = lift; if (run > 0) M.t += dt * 1.15 * run; hull.position.y = lift; hull.position.z = -lag * Math.hypot(1, slope);
      M.at = headAt(M.t, lag, lift, slope); pose(M.at); head.rotation.z -= dt * 9 * run; stars.forEach((q, i) => { q.rotation.y += (i ? -1 : 1) * dt * 3.2 * run; });
      if (sb && (first || Math.abs(forward) > 1e-6)) { drove += forward; layShoes(); if (first) shoes.thinInstanceSetBuffer('matrix', sb, 16, false); else shoes.thinInstanceBufferUpdated('matrix'); }
      if (bb && (first || run > 0)) { chain = (chain + dt * 0.55 * run) % (wayLen - apronLen); layBars(); if (first) bars.thinInstanceSetBuffer('matrix', bb, 16, false); else bars.thinInstanceBufferUpdated('matrix'); }
      if (ls && (first || run > 0)) { if (!first) rode = (rode + dt * LOAD.v * run) % (loadLen * 1000); if (M.near || first) layRocks(M.mat); }
      if (first && bb) for (const m of [shoes, bars]) if (m.thinInstanceRefreshBoundingInfo) m.thinInstanceRefreshBoundingInfo(true);
      first = false;
    } };
  root.metadata = { head, tb: M };
  M.step(0, 0, 0, 0, 0); pose([0, 1.25, 3.0]); M.rest = true;
  return root;
}
