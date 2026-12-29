// Tunnel excavator as a roadheader (0.5.298, Julian: B1): low crawler, telescopic boom with a spiral cutter head that sweeps the face,
// loading apron with gathering stars, chain conveyor through the machine to the belt behind it.
import { collector } from './bahnkit.js';
import { emit, id, SIDE, ALONG } from './becher.js';
import { UP } from './belt.js';
import { fold, bar } from './strom.js';
import { trackAt, trackLen } from './srad.js';
import { addCaster } from './geo.js';
import { TB, headAt, boomTo, cylAt, wayAt, wayLen, apronLen, LOAD, loadLen, lumpAt, paceAt } from './fraese.js';
import { lumpMat, markOf, lumpScale } from './brocken.js';
import { FAM } from './srad.js';
import { pbr } from './materials.js';
import { usedTex, lay } from './gebraucht.js';
import { buildDrums, latheZ, tube } from './fraeskopf.js';

const PI = Math.PI, TAU = PI * 2;
// colours of its own (0.5.327): two yellows, rubbed edges, cast head, hard metal
const BGF = { bg: ['lack', '#dcae2e'], bgTief: ['lack', '#c0931f'], kante: ['lack', '#8f8672'], plane: ['eisen', '#3f4447'], schild: ['lack', '#cfcfc6'], schlauch: ['eisen', '#1c1d1f'], muffe: ['eisen', '#9a9da0'], feuer: ['lack', '#a3241a'],
  kopf: ['eisen', '#66676a'], kopfHell: ['eisen', '#94969a'], kopfBox: ['eisen', '#46433f'], meissel: ['eisen', '#b4b6b8'], spitze: ['eisen', '#f0ede4'], messing: ['eisen', '#b08a3e'] };
for (const k in BGF) FAM[k] = BGF[k];
let own = null;
function bgMats(scene) {
  if (own && own.scene === scene) return own; const steel = pbr('bgStahl', { tex: usedTex(scene, 'metall'), metallic: 0.42, roughness: 0.52 });
  return (own = { scene, lack: pbr('bgLack', { tex: usedTex(scene, 'blech'), metallic: 0.12, roughness: 0.62 }), steel });
}
// dried mud from below: y0 = clean, y1 = full
const muddy = (g, y0, y1, k) => { for (let i = 0; i < g.p.length / 3; i++) { const f = Math.max(0, Math.min(1, (y0 - g.p[i * 3 + 1]) / (y0 - y1))) * k; for (let j = 0; j < 3; j++) g.c[i * 4 + j] = g.c[i * 4 + j] * (1 - f) + [0.13, 0.075, 0.035][j] * f; } };
function kit(ghost) {
  const G = collector(!!ghost), K = { G, ghost };
  K.box = (mat, w, h, d, x, y, z, c = 0.012, r = null) => G.box(mat, w, h, d, x, y, z, id, c, r);
  K.cyl = (mat, d, l, x, y, z, seg = 16, R = null) => G.cyl(mat, d, l, x, y, z, id, seg, R);
  K.side = (mat, zy, x0, x1) => G.extrude(mat, zy, () => x0, () => x1, SIDE);       // outline in z/y, across x
  K.bolt = (x, y, z, R = null, s = 0.03) => ghost || G.cyl('tread', s, 0.02, x, y, z, id, 6, R);
  K.bar = (mat, a, b, t) => bar(G, mat, a, b, t);
  // hydraulic hose or pipe through points, rounded, with a sleeve at both ends
  K.hose = (mat, d, P, n = 14, ends = true) => { if (ghost) return; const at = (t) => { const m = P.length - 1, f = Math.min(m - 1e-6, t * m), i = Math.floor(f), u = f - i, g = (k) => P[Math.max(0, Math.min(m, k))], [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u * u * u)); };
    for (let i = 0; i < n; i++) tube(G, mat, at(i / n), at((i + 1.06) / n), d / 2, d / 2, id, 8, false); if (ends) for (const [a, b] of [[0, 0.045], [1, 0.955]]) tube(G, 'muffe', at(a), at(b), d * 0.75, d * 0.75, id, 8); };
  // raised cover plate on a side wall: s = side, x = wall, with rubbed edge and screws
  K.cover = (mat, s, x, y, z, h, l, o = {}) => { G.box('kante', 0.012, h, l, s * (x + 0.004), y, z, id, 0.002); G.box(mat, 0.016, h - 0.016, l - 0.016, s * (x + 0.008), y, z, id, 0.003); if (ghost || o.plain) return; for (const a of [-1, 1]) for (const b of [-1, 1]) G.cyl('tread', 0.022, 0.012, s * (x + 0.02), y + a * (h / 2 - 0.035), z + b * (l / 2 - 0.035), id, 6); };
  // hand rail through points
  K.rail = (P, d = 0.028) => { if (!ghost) for (let i = 0; i < P.length - 1; i++) tube(G, 'tread', P[i], P[i + 1], d / 2, d / 2, id, 8); };
  K.haz = (pts, n, u) => { const [a, b, c, d] = pts, at = (p, q, t) => p.map((v, i) => v + (q[i] - v) * Math.max(0, Math.min(1, t))), N = Math.max(4, Math.round(u * 8)), sk = 0.9 / N; for (let i = -1; i <= N; i++) G.face(i & 1 ? 'dark' : 'paint', [at(a, b, i / N), at(a, b, (i + 1) / N), at(d, c, (i + 1) / N + sk), at(d, c, i / N + sk)], n, id); };
  return K;
}
const slopeOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const tiltX = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0], q[1] * c + q[2] * s, -q[1] * s + q[2] * c]; };   // forward end up by a

const MUD = { tb_: [0.8, 0.0, 0.6], tbShoe_: [1, -1, 0.7], tbS_: [0.5, -0.2, 0.5], tbBar_: [0.4, -0.3, 0.4], tbH_: [0.5, -0.5, 0.3] };
const SIG = [-0.36, 0, -1.02];
function body(K) {
  const { G, box, cyl, side, bolt, haz, ghost } = K, X = TB.trackX;
  for (const s of [-1, 1]) {
    const x = s * X;                                                                                            // track frame, wheels, rollers
    box('frame', 0.16, 0.22, 1.5, x, 0.26, 0); box('bg', 0.03, 0.15, 1.24, x + s * 0.1, 0.27, 0, 0.006); for (let i = -2; i <= 2; i++) cyl('dark', 0.09, 0.02, x + s * 0.12, 0.27, i * 0.24, 12);
    for (const z of [-TB.hl, TB.hl]) { cyl('dark', 0.36, 0.2, x, 0.25, z, 22); cyl('tread', 0.16, 0.28, x, 0.25, z, 14); if (!ghost) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bolt(x + s * 0.145, 0.25 + Math.cos(a) * 0.055, z + Math.sin(a) * 0.055, null, 0.022); } }
    for (let i = 0; i < 5; i++) cyl('tread', 0.13, 0.26, x, 0.12, -0.56 + i * 0.28, 12);
    box('bg', 0.42, 0.03, 1.55, x + s * 0.02, 0.56, 0, 0.008); haz([[x + s * 0.232, 0.5, -0.77], [x + s * 0.232, 0.5, 0.77], [x + s * 0.232, 0.57, 0.77], [x + s * 0.232, 0.57, -0.77]], [s, 0, 0], 1.6); box('bg', 0.012, 0.08, 1.55, x + s * 0.224, 0.535, 0, 0.002);
    // side bodies left and right of the open conveyor channel
    side('bg', [[-1.32, 0.68], [0.86, 0.6], [1.0, 0.78], [0.96, 1.12], [0.8, 1.2], [-1.24, 1.2], [-1.34, 1.08]], s > 0 ? 0.28 : -0.84, s > 0 ? 0.84 : -0.28);
    box('frame', 0.03, 0.5, 2.1, s * 0.268, 0.93, -0.2, 0.004); box('frame', 0.5, 0.1, 0.24, s * 0.5, 0.62, 0.45); box('frame', 0.5, 0.1, 0.24, s * 0.5, 0.62, -0.5);
    box('plane', 0.02, 0.13, 2.14, s * 0.842, 0.735, -0.2, 0.004); K.cover('bgTief', s, 0.842, 0.985, -0.98, 0.3, 0.5); K.cover('bg', s, 0.842, 0.985, 0.62, 0.3, 0.52); K.cover('plane', s, 0.842, 0.96, -0.2, 0.36, 0.56, { plain: 1 });
    for (const z of [-1.16, -0.8, 0.44, 0.8]) box('frame', 0.022, 0.05, 0.028, s * 0.868, 1.115, z, 0.004);                                                    // hinges
    K.rail([[s * 0.855, 0.93, -1.08], [s * 0.9, 0.93, -1.08], [s * 0.9, 0.93, -0.9], [s * 0.855, 0.93, -0.9]], 0.02); K.rail([[s * 0.855, 0.93, 0.54], [s * 0.9, 0.93, 0.54], [s * 0.9, 0.93, 0.72], [s * 0.855, 0.93, 0.72]], 0.02);
    K.rail([[s * 0.8, 1.19, 0.68], [s * 0.8, 1.42, 0.66], [s * 0.8, 1.42, 0.2], [s * 0.8, 1.19, 0.18]]);                                                         // rail in front
    if (!ghost) { for (let i = 0; i < 3; i++) K.hose('schlauch', 0.034, [[s * (0.42 + i * 0.05), 1.2, 0.1 - i * 0.05], [s * (0.42 + i * 0.05), 1.36, 0.14], [s * 0.36, 1.4 + i * 0.02, 0.24], [s * 0.27, 1.36, 0.34 + i * 0.03]], 10); }
    box('schlauch', 0.36, 0.2, 0.014, s * 0.66, 0.42, -1.12, 0.003); K.bar('frame', [s * 0.5, 0.5, 1.03], [s * 0.62, 0.5, 1.03], 0.05);                                  // mud flap, towing eye
    for (let i = 0; i < 6; i++) { bolt(s * 0.85, 1.15, -1.1 + i * 0.37); bolt(s * 0.85, 0.73, -1.1 + i * 0.37); }
    box('dark', 0.008, 0.26, 0.44, s * 0.862, 0.95, -0.2, 0.002); for (let i = 0; i < 7; i++) box('tread', 0.02, 0.014, 0.42, s * 0.868, 0.85 + i * 0.033, -0.2, 0.003);   // louvres
       // doors with handle
    box('frame', 0.26, 0.03, 0.16, s * 0.98, 0.5, -0.95, 0.005);                                                 // step
  }
  // bridge that carries the turret, over the channel
  side('bg', [[0.02, 1.2], [0.8, 1.2], [0.72, 1.32], [0.1, 1.32]], -0.66, 0.66); cyl('dark', 0.72, 0.05, 0, 1.345, TB.pivot[2], 28, UP); if (!ghost) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; bolt(Math.sin(a) * 0.32, 1.375, TB.pivot[2] + Math.cos(a) * 0.32, UP, 0.035); }
  // fire extinguisher, tool box, name plate, lamp guards
  cyl('feuer', 0.11, 0.3, -0.2, 1.62, -1.0, 14, UP); cyl('dark', 0.05, 0.06, -0.2, 1.8, -1.0, 8, UP); box('frame', 0.05, 0.03, 0.13, -0.24, 1.66, -1.0, 0.003); box('plane', 0.3, 0.16, 0.34, 0.56, 1.28, 0.32, 0.012); box('kante', 0.31, 0.016, 0.35, 0.56, 1.335, 0.32, 0.003); for (const z of [0.22, 0.42]) box('tread', 0.02, 0.05, 0.03, 0.72, 1.32, z, 0.003);
  box('schild', 0.42, 0.1, 0.01, 0, 1.262, 0.768, 0.002, tiltX(-0.59)); if (!ghost) { box('dark', 0.24, 0.022, 0.012, -0.06, 1.28, 0.76, 0.001, tiltX(-0.59)); box('dark', 0.34, 0.014, 0.012, 0, 1.25, 0.78, 0.001, tiltX(-0.59)); for (const s of [-1, 1]) for (const d of [-0.03, 0.03]) K.rail([[s * 0.62 + d, 1.335, 0.79], [s * 0.62 + d, 1.35, 0.812], [s * 0.62 + d, 1.45, 0.812], [s * 0.62 + d, 1.465, 0.79]], 0.012); }
  // front lamps on the bridge
  for (const s of [-1, 1]) { box('dark', 0.13, 0.13, 0.1, s * 0.62, 1.4, 0.72, 0.015); cyl('grey', 0.1, 0.012, s * 0.62, 1.4, 0.777, 16, ALONG); box('frame', 0.03, 0.06, 0.03, s * 0.62, 1.33, 0.7, 0.003); }
  // chain conveyor: trough with side walls, tail boom with drum over the belt
  const seg = (a, b, w, h) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = slopeOf([a[1], a[0]], [b[1], b[0]]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = tiltX(Math.atan2(b[0] - a[0], b[1] - a[1])); void t;
    box('dark', w, 0.03, l, 0, m[0] - 0.035, m[1], 0.003, R); for (const s of [-1, 1]) box('frame', 0.025, h, l + 0.04, s * (w / 2 + 0.01), m[0] + h / 2 - 0.05, m[1], 0.004, R); };
  seg([0.72, 0.45], [0.3, 1.2], 0.44, 0.2); seg([1.12, -2.08], [0.72, 0.45], 0.44, 0.2);
  { const R = tiltX(-0.157); for (const s of [-1, 1]) { box('bg', 0.035, 0.2, 0.85, s * 0.27, 1.09, -1.74, 0.006, R); K.bar('frame', [s * 0.3, 0.75, -1.3], [s * 0.27, 1.02, -1.95], 0.045); } cyl('dark', 0.19, 0.46, 0, 1.06, -2.08, 18); cyl('tread', 0.09, 0.6, 0, 1.06, -2.08, 12); cyl('motor', 0.17, 0.2, 0.4, 1.06, -2.06, 16); haz([[-0.29, 0.98, -2.165], [0.29, 0.98, -2.165], [0.29, 1.06, -2.165], [-0.29, 1.06, -2.165]], [0, 0, -1], 0.6); box('bg', 0.58, 0.09, 0.012, 0, 1.02, -2.155, 0.002); }
  // driver's place on the left: seat, levers, screen, canopy
  box('dark', 0.36, 0.06, 0.36, -0.54, 1.34, -0.72, 0.02); box('dark', 0.34, 0.34, 0.07, -0.54, 1.52, -0.9, 0.025, tiltX(0.12)); box('frame', 0.2, 0.12, 0.2, -0.54, 1.26, -0.72);
  box('grey', 0.4, 0.3, 0.13, -0.54, 1.38, -0.2, 0.015); box('screen', 0.2, 0.12, 0.01, -0.54, 1.47, -0.27, 0.002); for (const x of [-0.68, -0.6, -0.48, -0.4]) { cyl('tread', 0.016, 0.16, x, 1.58, -0.24, 6, UP); cyl('red', 0.035, 0.035, x, 1.67, -0.24, 8, UP); }
  for (const x of [-0.76, -0.3]) for (const z of [-1.08, -0.1]) box('frame', 0.045, 0.7, 0.045, x, 1.54, z, 0.008);
  box('bg', 0.56, 0.045, 1.14, -0.53, 1.89, -0.59, 0.015); for (const x of [-0.7, -0.53, -0.36]) box('bg', 0.05, 0.018, 1.04, x, 1.92, -0.59, 0.004); box('frame', 0.045, 0.045, 0.98, -0.76, 1.45, -0.59, 0.006);
  if (!ghost) for (let i = 0; i < 5; i++) K.bar('tread', [-0.76, 1.56 + i * 0.07, -0.1], [-0.3, 1.56 + i * 0.07, -0.1], 0.012);                                                 // guard in front
  box('dark', 0.12, 0.1, 0.09, -0.32, 1.81, 0.02, 0.012); cyl('grey', 0.085, 0.012, -0.32, 1.81, 0.07, 14, ALONG); box('dark', 0.12, 0.09, 0.08, -0.55, 1.81, -1.19, 0.012); cyl('red', 0.07, 0.012, -0.55, 1.81, -1.235, 12, ALONG);
  // signal light on the canopy: amber on top, green below (both dark here; the lit glasses are meshes of their own)
  cyl('dark', 0.1, 0.03, SIG[0], 1.925, SIG[2], 14, UP); cyl('grey', 0.075, 0.05, SIG[0], 1.965, SIG[2], 14, UP); cyl('dark', 0.082, 0.012, SIG[0], 1.996, SIG[2], 14, UP); cyl('grey', 0.075, 0.05, SIG[0], 2.027, SIG[2], 14, UP); cyl('dark', 0.082, 0.014, SIG[0], 2.059, SIG[2], 14, UP);
  // right: power pack with cooler, exhaust-free electric motor, cabinet, cable reel
  side('bg', [[-0.75, 1.2], [0.1, 1.2], [0.02, 1.52], [-0.68, 1.52]], 0.32, 0.8); box('dark', 0.36, 0.012, 0.5, 0.56, 1.527, -0.34, 0.002); for (let i = 0; i < 9; i++) box('tread', 0.34, 0.02, 0.014, 0.56, 1.535, -0.55 + i * 0.053, 0.003);
  box('grey', 0.012, 0.22, 0.3, 0.8, 1.36, -0.36, 0.003); cyl('screen', 0.03, 0.02, 0.81, 1.42, -0.42, 10); cyl('lampRed', 0.03, 0.02, 0.81, 1.42, -0.32, 10);
  cyl('motor', 0.3, 0.42, 0.56, 1.36, -1.0, 20, ALONG); if (!ghost) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box('motor', 0.012, 0.03, 0.36, 0.56 + Math.sin(a) * 0.16, 1.36 + Math.cos(a) * 0.16, -1.0, 0.002, (q) => [q[0] * Math.cos(a) + q[1] * Math.sin(a), -q[0] * Math.sin(a) + q[1] * Math.cos(a), q[2]]); }
  for (const x of [0.4, 0.72]) cyl('bg', 0.5, 0.025, x, 0.98, -1.58, 24); cyl('cable', 0.4, 0.3, 0.56, 0.98, -1.58, 20); cyl('tread', 0.09, 0.42, 0.56, 0.98, -1.58, 10); for (const x of [0.36, 0.76]) K.bar('frame', [x, 0.86, -1.3], [x, 0.98, -1.58], 0.045);
  // stabilisers at the back
  for (const s of [-1, 1]) { box('frame', 0.12, 0.34, 0.12, s * 0.62, 0.62, -1.36, 0.01); cyl('chrome', 0.06, 0.3, s * 0.62, 0.4, -1.36, 10, UP); box('dark', 0.24, 0.04, 0.24, s * 0.62, 0.24, -1.36, 0.01); }
  // loading apron: middle plate and two wings that follow the round tunnel
  const A = (x, y, z) => [x, y, z], top = (P, n) => { G.face('kopf', P, n, id); G.face('frame', P.map((q) => [q[0], q[1] - 0.035, q[2]]), n.map((v) => -v), id); };
  const zr = 1.02, zf = 1.95, yr = 0.34, yf = 0.07;
  top([A(-0.3, yr, zr), A(0.3, yr, zr), A(0.42, yf, zf), A(-0.42, yf, zf)], [0, 0.96, 0.28]);
  for (const s of [-1, 1]) { top([A(s * 0.3, yr, zr), A(s * 0.42, yf, zf), A(s * 0.98, yf + 0.2, zf - 0.12), A(s * 0.72, yr + 0.18, zr)], [-s * 0.34, 0.9, 0.26]);
    K.bar('bg', [s * 0.98, yf + 0.24, zf - 0.12], [s * 0.74, yr + 0.24, zr - 0.02], 0.06); K.bar('bg', [s * 0.42, yf, zf], [s * 0.98, yf + 0.2, zf - 0.12], 0.045); K.bar('chrome', [s * 0.62, 0.62, 0.92], [s * 0.56, 0.36, 1.2], 0.05); }
  K.bar('bg', [-0.42, yf, zf], [0.42, yf, zf], 0.045);
  if (!ghost) for (let i = -6; i <= 6; i++) { const x = i * 0.14, w = Math.max(0, Math.abs(x) - 0.42) / 0.56; box('tread', 0.05, 0.03, 0.11, x, yf + w * 0.2 - 0.005, zf + 0.05 - w * 0.12, 0.006); }
}
// gathering star: disc with five curved arms, turning on the apron
function star(K, s) { const { G, cyl } = K; cyl('dark', 0.2, 0.05, 0, 0.02, 0, 18, UP); cyl('tread', 0.1, 0.05, 0, 0.06, 0, 12, UP); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, P = (r, b) => [Math.sin(a + b) * r, 0.035, Math.cos(a + b) * r]; bar(G, 'bg', P(0.07, 0), P(0.17, s * 0.18), 0.05); bar(G, 'tread', P(0.17, s * 0.18), P(0.27, s * 0.5), 0.045); } }
function turret(K) { const { side, cyl, box } = K; cyl('bg', 0.62, 0.1, 0, -0.08, 0, 28, UP); for (const s of [-1, 1]) { side('bg', [[-0.24, -0.12], [0.26, -0.12], [0.12, 0.13], [-0.1, 0.13]], s > 0 ? 0.17 : -0.23, s > 0 ? 0.23 : -0.17); cyl('tread', 0.12, 0.05, s * 0.25, 0, 0, 14); box('frame', 0.09, 0.1, 0.12, s * 0.3, -0.12, 0.12, 0.01); } cyl('tread', 0.09, 0.52, 0, 0, 0, 14); }
// boom, along +z from the pivot; the inner part slides in it
function boomOut(K) { const { side, box, cyl, bolt, haz } = K; side('bg', [[-0.42, -0.11], [0.05, -0.15], [1.1, -0.12], [1.1, 0.12], [0.05, 0.15], [-0.42, 0.11]], -0.15, 0.15); box('dark', 0.36, 0.3, 0.09, 0, 0, 1.08, 0.015); box('frame', 0.34, 0.28, 0.07, 0, 0, 0.62, 0.012);
  for (const s of [-1, 1]) { haz([[s * 0.153, -0.06, 0.68], [s * 0.153, -0.06, 1.1], [s * 0.153, 0.06, 1.1], [s * 0.153, 0.06, 0.68]], [s, 0, 0], 0.7); for (const z of [-0.2, 0.15, 0.45]) for (const y of [-0.08, 0.08]) bolt(s * 0.155, y, z); box('frame', 0.05, 0.1, 0.12, s * 0.2, -0.12, 0.98, 0.01); cyl('tread', 0.06, 0.06, s * 0.23, -0.12, 0.98, 10); }
  for (const x of [-0.075, -0.025, 0.025, 0.075]) K.hose('schlauch', 0.032, [[x * 1.6, 0.1, -0.44], [x * 1.4, 0.26, -0.3], [x, 0.2, 0.02], [x, 0.172, 0.4], [x, 0.168, 1.02]], 14); for (const s of [-1, 1]) { box('bgTief', 0.012, 0.13, 0.62, s * 0.157, 0, 0.16, 0.003); box('kante', 0.012, 0.012, 1.5, s * 0.151, 0.125, 0.34, 0.002); box('kante', 0.012, 0.012, 1.5, s * 0.151, -0.125, 0.34, 0.002); } box('frame', 0.2, 0.03, 0.05, 0, 0.17, 0.45, 0.004); box('frame', 0.2, 0.03, 0.05, 0, 0.168, 0.8, 0.004); }
function boomIn(K) { const L = TB.lref, { G, box, cyl, ghost } = K; latheZ(G, 'muffe', [[L - 2.15, 0], [L - 2.15, 0.095], [L - 0.7, 0.095]], id, ghost ? 12 : 26); latheZ(G, 'dark', [[L - 0.9, 0.095], [L - 0.895, 0.108], [L - 0.87, 0.108], [L - 0.86, 0.1]], id, ghost ? 12 : 26);
  const ring = (z, r, n, s) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; K.bolt(Math.sin(a) * r, Math.cos(a) * r, z, ALONG, s); } };
  // motor housing with cooling ribs, then the gearbox
  latheZ(G, 'bg', [[L - 0.86, 0.0], [L - 0.86, 0.115], [L - 0.84, 0.13], [L - 0.62, 0.13]], id, ghost ? 12 : 24); if (!ghost) for (let i = 0; i < 6; i++) latheZ(G, 'plane', [[L - 0.815 + i * 0.03, 0.13], [L - 0.813 + i * 0.03, 0.146], [L - 0.799 + i * 0.03, 0.146], [L - 0.797 + i * 0.03, 0.13]], id, 24); box('plane', 0.1, 0.06, 0.16, 0, 0.15, L - 0.73, 0.008); K.hose('schlauch', 0.03, [[0.03, 0.17, L - 0.8], [0.03, 0.22, L - 0.95], [0.05, 0.15, L - 1.12], [0.05, 0.1, L - 1.25]], 8);
  // the gearbox reaches between the drums and carries their axle
  latheZ(G, 'bgTief', [[L - 0.62, 0.15], [L - 0.6, 0.158], [L - 0.56, 0.158], [L - 0.54, 0.14], [L - 0.535, 0]], id, 24); ring(L - 0.535, 0.13, 10, 0.026);
  G.extrude('bg', [[L - 0.56, -0.12], [L - 0.3, -0.13], [L - 0.05, -0.125], [L + 0.07, -0.06], [L + 0.09, 0], [L + 0.07, 0.06], [L - 0.05, 0.125], [L - 0.3, 0.13], [L - 0.56, 0.12]], () => -0.052, () => 0.052, SIDE); for (const s of [-1, 1]) { box('bg', 0.05, 0.2, 0.16, s * 0.07, 0, L - 0.46, 0.012); cyl('kopf', 0.25, 0.03, s * 0.062, 0, L, 24); K.bar('plane', [s * 0.1, 0.09, L - 0.54], [s * 0.055, 0.1, L - 0.2], 0.03); } box('kante', 0.04, 0.012, 0.3, 0, 0.13, L - 0.36, 0.003);
}
export function buildTunnelbagger(scene, ghost) {
  const node = (n, p) => { const t = new BABYLON.TransformNode(n, scene); t.parent = p; return t; }, root = node('pl_bagger', null), hull = node('tbHull', root);
  const part = (name, parent, fill, cast = true, one = true) => { const K = kit(ghost); fill(K); if (one && !ghost) fold(K.G); const mud = MUD[name]; if (!ghost) { for (const k in K.G.fam) { if (mud && K.G.fam[k].c) muddy(K.G.fam[k], ...mud); if (k === 'lack') lay(K.G.fam[k], 1.15); } }
    const list = emit(scene, K.G, parent, ghost, name), B = ghost ? null : bgMats(scene); if (B) for (const m of list) if (m.name === name + 'lack') m.material = name === 'tbH_' || name === 'tbShoe_' || name === 'tbBar_' ? B.steel : B.lack; if (!ghost && cast) for (const m of list) if (m.name.endsWith('lack')) addCaster(m); return list; };
  part('tb_', hull, body, true, false);
  const yaw = node('tbYaw', hull); yaw.position.set(...TB.pivot); part('tbT_', yaw, turret);
  const pitch = node('tbPitch', yaw); part('tbB_', pitch, boomOut);
  const slide = node('tbSlide', pitch); part('tbI_', slide, boomIn, false);
  const head = node('tbHead', slide); head.position.z = TB.lref; part('tbH_', head, (K) => buildDrums(K.G, ghost));
  const cylB = node('tbCyl', yaw), rod = node('tbRod', cylB); part('tbC_', cylB, (K) => { for (const s of [-1, 1]) { K.cyl('bg', 0.09, 0.52, s * 0.3, 0, 0.26, 14, ALONG); K.cyl('dark', 0.105, 0.05, s * 0.3, 0, 0.5, 14, ALONG); K.hose('schlauch', 0.022, [[s * 0.3, 0.05, 0.06], [s * 0.31, 0.1, 0.0], [s * 0.26, 0.12, -0.1]], 5); } }, false); part('tbR_', rod, (K) => { for (const s of [-1, 1]) K.cyl('chrome', 0.05, 0.6, s * 0.3, 0, -0.3, 12, ALONG); for (const s of [-1, 1]) K.cyl('tread', 0.09, 0.1, s * 0.27, 0, 0, 12); }, false);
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
  const M = { head, t: 6, lag: 0, run: 0, sig: 'off',
    // rock that enters the apron now (null = nothing is cut); fill: a loaded machine starts with its conveyor full
    mat: null, near: true, fill(mat) { if (ls && mat) { for (let i = 0; i < LOAD.n; i++) { lk[i] = mat; lc[i * 4 + 3] = markOf(mat); last[i] = 0; } if (laid) rocks.thinInstanceBufferUpdated('color'); layRocks(mat); } },
    carries: () => lk.filter(Boolean).length, kinds: () => [...new Set(lk.filter(Boolean))],
    lights(sig, on, blink) { M.sig = sig; for (const [m, v] of [[lamps, on], [green, sig === 'run'], [amber, sig === 'wait' && blink]]) if (m && m.isEnabled(false) !== v) m.setEnabled(v); },
    show(v) { if (rocks && ls && rocks.isVisible !== v) rocks.isVisible = v; },
    headWorld() { root.computeWorldMatrix(true); return BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(M.at[0], M.at[1] + (M.lift || 0), M.at[2] + hull.position.z), root.getWorldMatrix()); },
    // dt, forward: metres driven since the last call, run: 0 … 1, lag / lift: see fraese.js
    step(dt, forward, run, lag, lift, slope = 0) {
      M.lag = lag; M.lift = lift; if (run > 0) M.t += dt * paceAt(M.t) * run; M.time = (M.time || 0) + dt * run; hull.position.y = lift; hull.position.z = -lag * Math.hypot(1, slope);
      M.at = headAt(M.t, lag, lift, slope); const w = M.time * TAU, k = run * (M.mat ? 1 : 0.25), before = yaw.rotation.y; pose([M.at[0] + Math.sin(w * 8.7) * 0.005 * k, M.at[1] + Math.sin(w * 11.3 + 1) * 0.007 * k, M.at[2] + Math.sin(w * 6.1 + 2) * 0.006 * k]);
      // the machine leans against its arm: it rolls a little when the head swings and trembles while it cuts
      const push = dt > 0 ? Math.max(-1, Math.min(1, (yaw.rotation.y - before) / dt * 1.6)) : 0; M.lean = (M.lean || 0) + (push * k - (M.lean || 0)) * Math.min(1, dt * 3); hull.rotation.z = M.lean * 0.011 + Math.sin(w * 9.3) * 0.0012 * k; hull.rotation.x = Math.sin(w * 7.1 + 1) * 0.0011 * k;
      head.rotation.x = (head.rotation.x + dt * 8 * run) % TAU; stars.forEach((q, i) => { q.rotation.y += (i ? -1 : 1) * dt * 3.2 * run; });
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
