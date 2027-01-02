// Hopper, vibrating screen, jaw crusher and gravel press in the look of the excavator and its belts (yellow paint, dark stands, red wheels, blue motors).
// Origin on the ground, +z = flow. Belts arrive and leave with their surface 0.5 m above the ports (logistics.js); the hopper is fed at 1.0 m.
// `build…` = fixed part (also the preview), `makeMover` = everything that moves: heaps, flywheel, press ram, shaking screen, level gauge.
import { collector, rotZ, UP } from './belt.js';
import { emit, id, SIDE, ALONG, rotX } from './becher.js';
import { addCaster } from './geo.js';
import { MOVING2, makeMover2 } from './maschinen2.js';

const PI = Math.PI;
export function kit(ghost) {
  const G = collector(!!ghost), K = { G };
  K.box = (mat, w, h, d, x, y, z, c = 0.01, r = null) => G.box(mat, w, h, d, x, y, z, id, c, r);
  K.plate = (mat, zy, x, t) => G.extrude(mat, zy, () => x - t / 2, () => x + t / 2, SIDE);            // sheet standing across x, outline in z/y
  K.bolt = (x, y, z, s = 0.035) => ghost || G.cyl('steel', s, 0.02, x, y, z, id, 6);                  // head facing ±x
  K.boltZ = (x, y, z, s = 0.035) => ghost || G.cyl('steel', s, 0.02, x, y, z, id, 6, ALONG);
  K.boltY = (x, y, z, s = 0.035) => ghost || G.cyl('steel', s, 0.02, x, y, z, id, 6, UP);
  K.haz = (pts, n, u) => G.face('hazard', pts, n, id, [[0, 0], [u, 0], [u, 1], [0, 1]]);
  // four sloping sheets between two rectangles, seen from both sides: a = [half x, half z, y], b likewise
  K.funnel = (mat, a, b, cz = 0, inner = mat) => { const c = (q, i) => [[q[0], q[2], q[1]], [-q[0], q[2], q[1]], [-q[0], q[2], -q[1]], [q[0], q[2], -q[1]]][i % 4];
    for (let i = 0; i < 4; i++) { const N = [[0, 1], [-1, 0], [0, -1], [1, 0]][i], d = i % 2 ? a[0] - b[0] : a[1] - b[1], h = a[2] - b[2], l = Math.hypot(d, h), n = [N[0] * h / l, -d / l, N[1] * h / l], P = [c(a, i), c(a, i + 1), c(b, i + 1), c(b, i)].map((p) => [p[0], p[1], p[2] + cz]);
      G.face(mat, P, n, id); G.face(inner, P.map((p) => [p[0] - n[0] * 0.012, p[1] - n[1] * 0.012, p[2] - n[2] * 0.012]), n.map((v) => -v), id); } };
  K.foot = (x, z, y = 0) => { K.box('frame', 0.2, 0.025, 0.2, x, y + 0.0125, z, 0.004); for (const a of [-1, 1]) K.boltY(x + a * 0.07, y + 0.035, z + a * 0.07); };
  // finned motor lying along x (dir = side of the fan)
  K.motor = (x, y, z, d, l, dir = 1, R = null) => { const tf = R ? (q, k) => { const r = R(k ? [q[0] - x, q[1] - y, q[2] - z] : q); return k ? [r[0] + x, r[1] + y, r[2] + z] : r; } : id;
    G.cyl('motor', d, l, x, y, z, tf, 20); if (!ghost) for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; G.box('motor', l * 0.86, 0.03, 0.013, x, y + Math.cos(a) * d * 0.54, z + Math.sin(a) * d * 0.54, tf, 0.003, rotX(a)); }
    G.cyl('dark', d * 1.08, 0.07, x + dir * (l / 2 + 0.03), y, z, tf, 20); G.cyl('grey', d * 1.04, 0.05, x - dir * (l / 2 + 0.02), y, z, tf, 20); G.box('dark', 0.15, 0.07, 0.12, x, y + d * 0.62, z, tf, 0.01); };
  // switch box with lamps on a side wall (sx = which side)
  K.cabinet = (x, y, z, s) => { K.box('grey', 0.11, 0.34, 0.26, x, y, z, 0.012); K.box('dark', 0.008, 0.29, 0.21, x + s * 0.056, y, z, 0.002); K.box('grey', 0.01, 0.275, 0.195, x + s * 0.06, y, z, 0.003); G.cyl('screen', 0.03, 0.02, x + s * 0.07, y + 0.09, z - 0.04, id, 10); G.cyl('lampRed', 0.03, 0.02, x + s * 0.07, y + 0.09, z + 0.04, id, 10); };
  return K;
}
export const finish = (scene, K, type, ghost) => { const root = new BABYLON.TransformNode('pl_' + type, scene); for (const m of emit(scene, K.G, root, ghost, type + '_')) if (!ghost && m.name.endsWith('lack')) addCaster(m); return root; };

// ---------------------------------------------------------------- hopper
// wide square mouth just below the belts (they end 0.8 m from the centre, surface 1.0 m), splash guards on the corners, slide gate with hand wheel
export const HOP = { half: 0.78, top: 0.93, throat: 0.24, rim: 0.78, low: 0.56, post: 0.64 }; // low mouth (built before 0.5.141)
export const HOP_TOP = { ...HOP, top: 1.14, rim: 0.96 }; // deeper bunker, filled from above: belts end over it with their surface at 1.4 m
export function buildTrichter(scene, ghost, opts = {}) {
  const K = kit(ghost), { G, box, bolt, boltZ } = K, lg = Math.max(0, opts.lg || 0), H = opts.low ? HOP : HOP_TOP, P = H.post;
  // frame
  for (const x of [-P, P]) for (const z of [-P, P]) { box('frame', 0.1, H.top - 0.05 + lg, 0.1, x, (H.top - 0.05 - lg) / 2, z, 0.012); K.foot(x, z, -lg); const s = Math.sign(x); box('paint', 0.02, 0.2, 0.15, x + s * 0.06, 0.78, z, 0.004); for (const a of [-0.06, 0.06]) bolt(x + s * 0.075, 0.78 + a, z); }
  for (const s of [-P, P]) { box('frame', 2 * P, 0.06, 0.05, 0, 0.14, s, 0.008); if (s < 0) box('frame', 2 * P, 0.06, 0.05, 0, 0.46, s, 0.008); box('frame', 0.05, 0.06, 2 * P, s, 0.14, 0, 0.008); box('frame', 0.05, 0.06, 2 * P, s, 0.46, 0, 0.008); }
  if (lg >= 0.5) { const n = Math.max(1, Math.round(lg / 1.2)), sg = lg / n, l = Math.hypot(2 * P, sg) - 0.1, a = Math.atan2(sg, 2 * P); for (let i = 0; i < n; i++) { const y = -(i + 0.5) * sg, k = i % 2 ? 1 : -1; for (const s of [-P, P]) { box('frame', 2 * P, 0.05, 0.05, 0, y - sg / 2 + 0.1, s, 0.008); box('frame', 0.05, 0.05, 2 * P, s, y - sg / 2 + 0.1, 0, 0.008); box('frame', l, 0.045, 0.03, 0, y, s, 0.006, rotZ(k * a)); box('frame', 0.03, 0.045, l, s, y, 0, 0.006, rotX(k * a)); } } }
  // bunker: short upright collar, sloping sheets with ribs, throat
  K.funnel('paint', [H.half, H.half, H.top], [H.half, H.half, H.rim], 0, 'bucket'); K.funnel('paint', [H.half, H.half, H.rim], [H.throat, H.throat, H.low], 0, 'bucket');
  for (const s of [-1, 1]) { box('paint', 2 * H.half + 0.06, 0.04, 0.05, 0, H.rim, s * (H.half + 0.012), 0.008); box('paint', 0.05, 0.04, 2 * H.half + 0.06, s * (H.half + 0.012), H.rim, 0, 0.008); for (const q of [-0.5, -0.25, 0, 0.25, 0.5]) { boltZ(q, H.rim + 0.08, s * (H.half + 0.02)); bolt(s * (H.half + 0.02), H.rim + 0.08, q); } }
  for (const s of [-1, 1]) { box('paint', 2 * H.half + 0.1, 0.07, 0.06, 0, H.top, s * (H.half + 0.02), 0.012); box('paint', 0.06, 0.07, 2 * H.half + 0.1, s * (H.half + 0.02), H.top, 0, 0.012); }
  const dl = H.half - H.throat, dh = H.rim - H.low, rl = Math.hypot(dl, dh) - 0.05, ra = Math.atan2(dh, dl), mr = (H.half + H.throat) / 2 + 0.012, my = (H.rim + H.low) / 2 - 0.03;
  for (const s of [-1, 1]) for (const q of [-0.22, 0.22]) { box('paint', 0.035, 0.05, rl, q, my, s * mr, 0.006, rotX(-s * ra)); box('paint', rl, 0.05, 0.035, s * mr, my, q, 0.006, rotZ(s * ra)); }
  // corner splash guards (belts of any width pass between them) with a hazard band on top
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const h = 0.34, w = 0.2, e = H.half + 0.02, y = H.top + h / 2; box('paint', w, h, 0.022, x * (e - w / 2), y, z * e, 0.005); box('paint', 0.022, h, w, x * e, y, z * (e - w / 2), 0.005); box('paint', 0.05, h + 0.03, 0.05, x * e, y, z * e, 0.01);
    const y0 = H.top + h - 0.1, y1 = H.top + h - 0.01; K.haz([[x * (e + 0.012), y0, z * (e - w)], [x * (e + 0.012), y0, z * e], [x * (e + 0.012), y1, z * e], [x * (e + 0.012), y1, z * (e - w)]], [x, 0, 0], 1.1); K.haz([[x * (e - w), y0, z * (e + 0.012)], [x * e, y0, z * (e + 0.012)], [x * e, y1, z * (e + 0.012)], [x * (e - w), y1, z * (e + 0.012)]], [0, 0, z], 1.1);
    for (const a of [0.07, 0.2]) { bolt(x * (e + 0.02), H.top + a, z * (e - 0.11)); boltZ(x * (e - 0.11), H.top + a, z * (e + 0.02)); } }
  // safety grid in the mouth
  for (let i = -2; i <= 2; i++) box('steel', 0.022, 0.035, 2 * H.half - 0.02, i * 0.26, H.top - 0.045, 0, 0.004); for (const z of [-0.39, 0, 0.39]) box('steel', 2 * H.half - 0.02, 0.022, 0.022, 0, H.top - 0.07, z, 0.004);
  // throat with slide gate, hand wheel on the right
  box('frame', 0.58, 0.06, 0.58, 0, H.low - 0.01, 0, 0.01); box('steel', 0.5, 0.016, 0.62, 0.06, H.low - 0.05, 0.02, 0.003); for (const z of [-0.26, 0.26]) box('frame', 0.75, 0.05, 0.04, 0.1, H.low - 0.05, z, 0.006);
  G.cyl('steel', 0.03, 0.52, 0.55, H.low - 0.05, 0, id, 10); box('frame', 0.05, 0.12, 0.12, P + 0.02, H.low - 0.05, 0, 0.01); G.turn('wheelPaint', [[0.13, -0.014], [0.16, -0.014], [0.16, 0.014], [0.13, 0.014]], 0, 2 * PI, P + 0.2, 0, (q, k) => [q[1], q[2] + (k ? H.low - 0.05 : 0), q[0]]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; box('wheelPaint', 0.016, 0.14, 0.02, P + 0.2, H.low - 0.05 + Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.003, rotX(a)); } G.cyl('steel', 0.03, 0.24, P + 0.1, H.low - 0.05, 0, id, 10); G.cyl('wheelPaint', 0.05, 0.05, P + 0.2, H.low - 0.05, 0, id, 12);
  // outlet chute onto the belt in front (surface 0.5 m, starts 0.9 m ahead)
  const an = Math.atan2(0.06, 0.8); for (const s of [-1, 1]) { K.plate('paint', [[0.22, 0.5], [0.22, 0.66], [0.62, 0.76], [1.0, 0.72], [1.0, 0.535]], s * 0.28, 0.022); for (const z of [0.5, 0.75]) bolt(s * 0.295, 0.62, z); }
  box('steel', 0.55, 0.018, 0.8, 0, 0.545, 0.6, 0.003, rotX(an)); box('black', 0.5, 0.1, 0.012, 0, 0.7, 0.99, 0.002); box('frame', 0.62, 0.04, 0.04, 0, 0.765, 0.62, 0.006); box('frame', 2 * P, 0.06, 0.05, 0, 0.43, P, 0.008);
  // level gauge on the back left post (the bar itself is in the mover)
  box('grey', 0.1, 0.56, 0.05, -P - 0.02, 0.62, -P - 0.075, 0.01); box('black', 0.05, 0.48, 0.01, -P - 0.02, 0.62, -P - 0.102, 0.002);
  const root = finish(scene, K, 'trichter', ghost); root.metadata = { hopper: true }; return root;
}

// ---------------------------------------------------------------- jaw crusher (keeps the outline of Julian's concept: hopper at the back, motor on top, flywheel right, sloping front)
export function buildBrecher(scene, ghost) {
  const K = kit(ghost), { G, box, bolt, boltZ } = K;
  for (const x of [-0.46, 0.46]) { for (const z of [-0.7, 0.66]) { box('frame', 0.14, 0.4, 0.14, x, 0.2, z, 0.014); K.foot(x, z); } box('frame', 0.13, 0.08, 1.6, x, 0.4, -0.02, 0.012); box('frame', 0.06, 0.06, 1.3, x, 0.13, -0.02, 0.008); }
  for (const z of [-0.7, 0.66]) box('frame', 0.9, 0.08, 0.1, 0, 0.4, z, 0.01);
  // housing in one piece
  const prof = [[-0.8, 0.44], [-0.8, 1.38], [0.3, 1.38], [0.76, 0.98], [0.76, 0.44]]; G.extrude('paint', prof, () => -0.43, () => 0.43, SIDE);
  for (const s of [-1, 1]) { const x = s * 0.44; // frame profile, ribs, bolts, hazard band, inspection door
    box('paint', 0.05, 0.07, 1.6, x, 0.475, -0.02, 0.01); box('paint', 0.05, 0.06, 1.12, x, 1.36, -0.25, 0.01); for (const z of [-0.77, 0.73]) box('paint', 0.05, z < 0 ? 0.92 : 0.54, 0.06, x, z < 0 ? 0.91 : 0.72, z, 0.01); box('paint', 0.05, 0.06, 0.62, x, 1.17, 0.53, 0.01, rotX(Math.atan2(0.4, 0.46)));
    for (const z of [0.12, 0.42]) box('paint', 0.045, z > 0.3 ? 0.72 : 0.86, 0.05, x, z > 0.3 ? 0.84 : 0.92, z, 0.008);
    for (let i = 0; i < 6; i++) bolt(x + s * 0.03, 0.475, -0.7 + i * 0.27); for (let i = 0; i < 4; i++) bolt(x + s * 0.03, 1.36, -0.7 + i * 0.28);
    const X = s * 0.4315; K.haz([[X, 0.52, -0.73], [X, 0.52, 0.7], [X, 0.61, 0.7], [X, 0.61, -0.73]], [s, 0, 0], 7.5); }
  // intake at belt height behind: dark mouth with rubber strips between two cheeks
  box('black', 0.7, 0.5, 0.02, 0, 0.76, -0.805, 0.002); box('paint', 0.86, 0.07, 0.16, 0, 1.05, -0.87, 0.012); for (const s of [-1, 1]) { box('paint', 0.05, 0.6, 0.16, s * 0.405, 0.76, -0.87, 0.01); for (const y of [0.6, 0.78, 0.96]) boltZ(s * 0.405, y, -0.955); }
  box('steel', 0.74, 0.02, 0.17, 0, 0.455, -0.87, 0.004); if (!ghost) for (let i = 0; i < 6; i++) box('belt', 0.112, 0.34, 0.01, -0.29 + i * 0.116, 0.85 - (i % 2) * 0.01, -0.86 - (i % 2) * 0.012, 0.002, rotX(0.05 + (i % 3) * 0.03));
  // hopper on top with liner, rim and ribs
  K.funnel('paint', [0.56, 0.5, 1.92], [0.38, 0.32, 1.4], -0.34, 'bucket'); for (const s of [-1, 1]) { box('paint', 1.2, 0.06, 0.05, 0, 1.93, -0.34 + s * 0.51, 0.01); box('paint', 0.05, 0.06, 1.07, s * 0.575, 1.93, -0.34, 0.01); for (const q of [-0.2, 0.2]) { box('paint', 0.04, 0.52, 0.04, q, 1.66, -0.34 + s * 0.425, 0.006, rotX(s * 0.33)); box('paint', 0.04, 0.52, 0.04, s * 0.485, 1.66, -0.34 + q, 0.006, rotZ(-s * 0.33)); } }
  box('frame', 0.86, 0.05, 0.74, 0, 1.4, -0.34, 0.01); box('black', 0.72, 0.01, 0.6, 0, 1.43, -0.34, 0.002);
  // drive: motor on top, V-belts under a guard on the left down to the crusher shaft
  box('frame', 0.62, 0.04, 0.34, 0.0, 1.4, 0.22, 0.008); K.motor(0.02, 1.58, 0.2, 0.28, 0.42, 1); { const a = [0.2, 1.58], b = [-0.1, 0.98], d = Math.hypot(a[0] - b[0], a[1] - b[1]), w = Math.atan2(a[1] - b[1], a[0] - b[0]); G.cyl('steel', 0.05, 0.24, -0.35, a[1], a[0], id, 10);
    box('paint', 0.09, 0.3, d, -0.5, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, 0.02, rotX(-w)); for (const q of [a, b]) { G.cyl('paint', 0.3, 0.09, -0.5, q[1], q[0], id, 22); G.cyl('dark', 0.1, 0.02, -0.552, q[1], q[0], id, 14); for (let i = 0; i < 5; i++) bolt(-0.55, q[1] + Math.sin(i * 1.257) * 0.11, q[0] + Math.cos(i * 1.257) * 0.11, 0.024); } }
  // bearing of the flywheel shaft (right), switch box, outlet
  box('frame', 0.08, 0.26, 0.28, 0.47, 0.98, -0.1, 0.03); G.cyl('steel', 0.14, 0.05, 0.52, 0.98, -0.1, id, 18); for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(0.515, 0.98 + a * 0.09, -0.1 + b * 0.1); K.cabinet(-0.5, 0.82, 0.56, -1);
  box('black', 0.62, 0.3, 0.02, 0, 0.72, 0.765, 0.002); box('paint', 0.78, 0.06, 0.1, 0, 0.9, 0.79, 0.01); for (const s of [-1, 1]) { K.plate('paint', [[0.74, 0.5], [0.74, 0.88], [0.86, 0.86], [1.04, 0.68], [1.04, 0.53]], s * 0.34, 0.024); for (const y of [0.6, 0.76]) bolt(s * 0.356, y, 0.82); }
  box('steel', 0.67, 0.018, 0.32, 0, 0.55, 0.89, 0.003, rotX(0.12)); G.cyl('dark', 0.1, 0.03, 0.3, 1.42, -0.02 + 0.5 - 0.12, id, 12, UP); G.cyl('amber', 0.08, 0.1, 0.3, 1.48, 0.36, id, 14, UP);
  const root = finish(scene, K, 'brecher', ghost); if (ghost) flywheel(scene, root, ghost); root.metadata = { crusher: true }; return root;
}
function flywheel(scene, parent, ghost) { const G = collector(!!ghost), n = new BABYLON.TransformNode('brWheel', scene) , ring = (mat, r0, r1, w, x) => G.turn(mat, [[r0, -w / 2], [r1, -w / 2], [r1, w / 2], [r0, w / 2]], 0, 2 * PI, x, 0, (q) => [q[1], q[2], q[0]]);
  ring('wheelPaint', 0.37, 0.47, 0.11, 0); ring('steel', 0.468, 0.476, 0.1, 0); G.cyl('wheelPaint', 0.2, 0.13, 0, 0, 0, id, 20); G.cyl('steel', 0.1, 0.2, 0.02, 0, 0, id, 14);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; G.box('wheelPaint', 0.05, 0.31, 0.075, 0, Math.cos(a) * 0.235, Math.sin(a) * 0.235, id, 0.01, rotX(a)); if (!ghost) G.cyl('steel', 0.028, 0.02, 0.07, Math.cos(a + 0.5) * 0.07, Math.sin(a + 0.5) * 0.07, id, 6); }
  G.box('wheelPaint', 0.1, 0.14, 0.22, 0, -0.3, 0, id, 0.02); // counterweight
  n.parent = parent; n.position.x = 0.62; n.position.y = 0.98; n.position.z = -0.1; emit(scene, G, n, ghost, 'brW_'); return n; }

// ---------------------------------------------------------------- gravel press (0.5.370): four columns, a heavy ram on two hydraulic cylinders, feed hopper behind, gravel chute in front, power pack on the left
const RAM = { top: 1.2, stroke: 0.34, z: 0.06, time: 1.7 }; // centre of the raised ram plate, way down, middle along the flow, seconds per stroke
export function buildKiespresse(scene, ghost) {
  const K = kit(ghost), { G, box, bolt, boltZ } = K, Z = RAM.z, CX = 0.35, CZ = [Z - 0.33, Z + 0.33];
  // a hose along a cubic curve (it never runs exactly along z, so z serves as reference for its frame)
  const hose = (a, b, c, d, r = 0.021) => { const m = ghost ? 4 : 7, prof = Array.from({ length: m }, (_, i) => [Math.cos(i / m * 2 * PI) * r, Math.sin(i / m * 2 * PI) * r]);
    G.sweep('cable', prof, (t) => { const u = 1 - t, P = [0, 1, 2].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]), T = [0, 1, 2].map((i) => u * u * (b[i] - a[i]) + 2 * u * t * (c[i] - b[i]) + t * t * (d[i] - c[i])), l = Math.hypot(...T), f = T.map((v) => v / l), h = Math.hypot(f[0], f[1]), X = [f[1] / h, -f[0] / h, 0], Y = [f[1] * X[2] - f[2] * X[1], f[2] * X[0] - f[0] * X[2], f[0] * X[1] - f[1] * X[0]];
      return (q, k = 1) => [0, 1, 2].map((i) => k * P[i] + X[i] * q[0] + Y[i] * q[1] + f[i] * q[2]); }, ghost ? 6 : 12); };
  // stand
  for (const x of [-0.37, 0.37]) { for (const z of [-0.74, 0.62]) { box('frame', 0.13, 0.36, 0.13, x, 0.18, z, 0.014); K.foot(x, z); } box('frame', 0.13, 0.08, 1.6, x, 0.36, -0.05, 0.012); box('frame', 0.05, 0.05, 1.25, x, 0.12, -0.06, 0.008); }
  for (const z of [-0.74, 0.62]) box('frame', 0.7, 0.08, 0.1, 0, 0.36, z, 0.01);
  // press bed: heavy yellow block with a hazard band, steel anvil on top, low sills between the columns
  box('paint', 0.9, 0.17, 0.96, 0, 0.465, Z, 0.018); box('steel', 0.62, 0.03, 0.92, 0, 0.56, Z, 0.005);
  for (const s of [-1, 1]) { box('paint', 0.03, 0.1, 0.54, s * 0.34, 0.6, Z, 0.006); const X = s * 0.4515; K.haz([[X, 0.42, Z - 0.44], [X, 0.42, Z + 0.44], [X, 0.51, Z + 0.44], [X, 0.51, Z - 0.44]], [s, 0, 0], 5); }
  // four chromed columns with collars and big nuts, crosshead with ribs
  for (const x of [-CX, CX]) for (const z of CZ) { G.cyl('chrome', 0.095, 1.2, x, 1.15, z, id, ghost ? 10 : 16, UP, false); G.cyl('dark', 0.16, 0.06, x, 0.58, z, id, 6, UP); G.cyl('dark', 0.15, 0.05, x, 1.425, z, id, 6, UP); G.cyl('dark', 0.16, 0.08, x, 1.75, z, id, 6, UP); G.cyl('steel', 0.08, 0.05, x, 1.81, z, id, 12, UP); }
  box('paint', 0.92, 0.26, 0.9, 0, 1.58, Z, 0.02);
  for (const s of [-1, 1]) { for (const e of [-0.1, 0.1]) { box('paint', 0.05, 0.05, 0.94, s * 0.465, 1.58 + e, Z, 0.01); box('paint', 0.98, 0.05, 0.05, 0, 1.58 + e, Z + s * 0.455, 0.01); } for (const q of [-0.3, 0, 0.3]) { box('paint', 0.045, 0.17, 0.045, s * 0.462, 1.58, Z + q, 0.006); box('paint', 0.045, 0.17, 0.045, q, 1.58, Z + s * 0.452, 0.006); }
    for (const q of [-0.38, 0.38]) { bolt(s * 0.495, 1.48, Z + q); boltZ(q, 1.48, Z + s * 0.485); } }
  // two hydraulic cylinders through the crosshead
  for (const x of [-0.17, 0.17]) { G.cyl('motor', 0.2, 0.25, x, 1.835, Z, id, ghost ? 10 : 22, UP); G.cyl('dark', 0.25, 0.045, x, 1.73, Z, id, 18, UP); G.cyl('dark', 0.215, 0.05, x, 1.965, Z, id, 18, UP); G.cyl('dark', 0.21, 0.1, x, 1.405, Z, id, 18, UP); for (let i = 0; i < 6; i++) K.boltY(x + Math.sin(i * 1.047) * 0.108, 1.76, Z + Math.cos(i * 1.047) * 0.108, 0.026); G.cyl('steel', 0.05, 0.05, x, 1.9, Z - 0.115, id, 8, ALONG); }
  // feed box behind: mouth at belt height with rubber strips, open hopper on top
  G.extrude('paint', [[-0.9, 0.4], [-0.9, 1.06], [-0.42, 1.06], [-0.42, 0.4]], () => -0.4, () => 0.4, SIDE);
  box('black', 0.7, 0.4, 0.02, 0, 0.7, -0.905, 0.002); box('paint', 0.86, 0.17, 0.06, 0, 0.98, -0.93, 0.01); for (const s of [-1, 1]) { box('paint', 0.05, 0.5, 0.06, s * 0.405, 0.65, -0.93, 0.01); for (const y of [0.48, 0.68]) boltZ(s * 0.405, y, -0.965); }
  box('steel', 0.74, 0.02, 0.12, 0, 0.455, -0.9, 0.004); if (!ghost) for (let i = 0; i < 6; i++) box('belt', 0.112, 0.28, 0.01, -0.29 + i * 0.116, 0.76 - (i % 2) * 0.01, -0.93 - (i % 2) * 0.012, 0.002, rotX(0.05 + (i % 3) * 0.03));
  box('black', 0.62, 0.3, 0.02, 0, 0.74, -0.415, 0.002);
  for (const s of [-1, 1]) { box('paint', 0.04, 0.05, 0.5, s * 0.41, 1.03, -0.66, 0.008); for (const z of [-0.87, -0.45]) { box('paint', 0.04, 0.58, 0.05, s * 0.41, 0.73, z, 0.008); for (const y of [0.55, 0.9]) bolt(s * 0.435, y, z); } }
  K.funnel('paint', [0.46, 0.265, 1.34], [0.32, 0.17, 1.06], -0.67, 'bucket'); box('black', 0.64, 0.01, 0.34, 0, 1.068, -0.67, 0.002);
  for (const s of [-1, 1]) { box('paint', 0.98, 0.05, 0.045, 0, 1.345, -0.67 + s * 0.268, 0.008); box('paint', 0.045, 0.05, 0.58, s * 0.47, 1.345, -0.67, 0.008); for (const q of [-0.2, 0.2]) box('paint', 0.035, 0.3, 0.035, q, 1.2, -0.67 + s * 0.235, 0.006, rotX(s * 0.33)); }
  K.cabinet(0.48, 0.76, -0.66, 1);
  // gravel chute in front
  for (const s of [-1, 1]) { K.plate('paint', [[0.5, 0.5], [0.5, 0.76], [0.62, 0.76], [1.04, 0.67], [1.04, 0.51]], s * 0.34, 0.024); for (const z of [0.62, 0.84]) bolt(s * 0.356, 0.64, z); }
  box('steel', 0.67, 0.018, 0.56, 0, 0.55, 0.77, 0.003, rotX(0.07)); box('frame', 0.72, 0.04, 0.05, 0, 0.5, 0.8, 0.006);
  // power pack on the left: oil tank, motor with pump, gauge, two hoses up to the cylinders
  for (const z of [Z - 0.2, Z + 0.24]) { box('frame', 0.3, 0.05, 0.06, -0.6, 0.085, z, 0.008); for (const x of [-0.5, -0.71]) box('frame', 0.05, 0.08, 0.06, x, 0.04, z, 0.006); }
  box('grey', 0.27, 0.34, 0.6, -0.615, 0.28, Z + 0.02, 0.02); box('dark', 0.29, 0.025, 0.62, -0.615, 0.46, Z + 0.02, 0.006); G.cyl('dark', 0.07, 0.05, -0.68, 0.49, Z + 0.26, id, 12, UP); box('dark', 0.006, 0.18, 0.045, -0.753, 0.3, Z + 0.2, 0.002); box('screen', 0.006, 0.09, 0.022, -0.757, 0.28, Z + 0.2, 0.001);
  { const m = [-0.61, 0.58, Z - 0.1], turn = (q, k) => { const a = k ? [q[0] - m[0], q[1] - m[1], q[2] - m[2]] : q, r = [a[2], a[1], -a[0]]; return k ? [r[0] + m[0], r[1] + m[1], r[2] + m[2]] : r; };
    G.cyl('motor', 0.18, 0.24, ...m, turn, 18); if (!ghost) for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; G.box('motor', 0.21, 0.022, 0.011, m[0], m[1] + Math.cos(a) * 0.098, m[2] + Math.sin(a) * 0.098, turn, 0.003, rotX(a)); }
    G.cyl('dark', 0.19, 0.05, m[0] + 0.145, m[1], m[2], turn, 18); G.cyl('dark', 0.13, 0.13, m[0] - 0.19, m[1], m[2], turn, 14); box('dark', 0.1, 0.05, 0.1, m[0], m[1] + 0.115, m[2], 0.008); }
  box('steel', 0.13, 0.1, 0.1, -0.61, 0.585, Z + 0.17, 0.01); G.cyl('grey', 0.075, 0.025, -0.68, 0.61, Z + 0.17, id, 14); G.cyl('steel', 0.03, 0.05, -0.6, 0.65, Z + 0.17, id, 8, UP);
  hose([-0.63, 0.63, Z + 0.15], [-0.72, 1.25, Z + 0.1], [-0.66, 2.0, Z - 0.22], [-0.17, 1.9, Z - 0.14]); hose([-0.58, 0.63, Z + 0.2], [-0.6, 1.2, Z + 0.26], [-0.74, 2.2, Z - 0.34], [0.17, 1.9, Z - 0.14]);
  G.cyl('dark', 0.1, 0.03, 0.37, 1.725, Z + 0.12, id, 12, UP); G.cyl('amber', 0.08, 0.1, 0.37, 1.785, Z + 0.12, id, 14, UP);
  const root = finish(scene, K, 'kiespresse', ghost); if (ghost) pressRam(scene, root, ghost); root.metadata = { press: true }; return root;
}
// the ram: heavy plate guided by the four columns, toothed platen below, two chromed rods that slide into the cylinders
function pressRam(scene, parent, ghost) {
  const K = kit(ghost), { G, box } = K, n = new BABYLON.TransformNode('kpRam', scene);
  box('paint', 0.58, 0.16, 0.9, 0, 0, 0, 0.018); box('paint', 0.9, 0.16, 0.52, 0, 0, 0, 0.018);
  for (const x of [-0.35, 0.35]) for (const z of [-0.33, 0.33]) { G.cyl('paint', 0.19, 0.2, x, 0, z, id, ghost ? 10 : 20, UP); G.cyl('steel', 0.13, 0.22, x, 0, z, id, 14, UP); }
  for (const s of [-1, 1]) { K.haz([[s * 0.4515, -0.055, -0.23], [s * 0.4515, -0.055, 0.23], [s * 0.4515, 0.055, 0.23], [s * 0.4515, 0.055, -0.23]], [s, 0, 0], 2.6); K.haz([[-0.25, -0.055, s * 0.4515], [0.25, -0.055, s * 0.4515], [0.25, 0.055, s * 0.4515], [-0.25, 0.055, s * 0.4515]], [0, 0, s], 2.8); }
  box('steel', 0.6, 0.07, 0.62, 0, -0.11, 0, 0.008); for (let i = 0; i < 5; i++) box('steel', 0.58, 0.04, 0.05, 0, -0.155, -0.24 + i * 0.12, 0.014);
  for (const x of [-0.17, 0.17]) { G.cyl('steel', 0.19, 0.05, x, 0.1, 0, id, 16, UP); G.cyl('chrome', 0.11, 0.5, x, 0.36, 0, id, ghost ? 10 : 18, UP); }
  n.parent = parent; n.position.y = RAM.top; n.position.z = RAM.z; for (const m of emit(scene, G, n, ghost, 'kpR_')) if (!ghost && m.name.endsWith('lack')) addCaster(m); return n;
}
// how far down the ram is at t (0 … 1 = one stroke): quick down, a short squeeze, slower up again
export const ramAt = (t) => { const e = (x) => x * x * (3 - 2 * x); return t < 0.28 ? e(t / 0.28) ** 1.4 : t < 0.42 ? 1 : 1 - e((t - 0.42) / 0.58); };

// ---------------------------------------------------------------- vibrating screen
export function buildSieb(scene, ghost) {
  const K = kit(ghost), { G, box, bolt, boltZ } = K;
  for (const x of [-0.5, 0.5]) { for (const z of [-0.56, 0.5]) { box('frame', 0.1, 0.44, 0.1, x, 0.22, z, 0.012); K.foot(x, z); box('frame', 0.15, 0.03, 0.15, x, 0.455, z, 0.006); } box('frame', 0.08, 0.07, 1.16, x, 0.4, -0.03, 0.01); box('frame', 0.05, 0.05, 1.0, x, 0.13, -0.03, 0.008); }
  for (const z of [-0.56, 0.5]) box('frame', 0.94, 0.06, 0.07, 0, 0.13, z, 0.01);
  // feed box behind (belt comes in through rubber strips)
  for (const s of [-1, 1]) { K.plate('paint', [[-0.86, 0.42], [-0.86, 0.94], [-0.64, 1.2], [-0.6, 1.2], [-0.6, 0.42]], s * 0.4, 0.028); for (const y of [0.55, 0.75, 0.95]) bolt(s * 0.42, y, -0.66); box('frame', 0.07, 0.42, 0.07, s * 0.4, 0.21, -0.8, 0.01); K.foot(s * 0.4, -0.8); }
  box('paint', 0.8, 0.34, 0.026, 0, 1.07, -0.75, 0.008, rotX(0.7)); box('paint', 0.8, 0.08, 0.03, 0, 0.92, -0.855, 0.008); box('steel', 0.78, 0.018, 0.26, 0, 0.455, -0.74, 0.003); box('black', 0.76, 0.46, 0.015, 0, 0.68, -0.64, 0.002); if (!ghost) for (let i = 0; i < 6; i++) box('belt', 0.118, 0.3, 0.01, -0.305 + i * 0.122, 0.75, -0.84 - (i % 2) * 0.012, 0.002, rotX(0.04 + (i % 3) * 0.03));
  // chute for the coarse part to the right (belt there starts at 0.95 m, surface 0.5 m), fines chute in front
  for (const s of [-1, 1]) G.extrude('paint', [[0.5, 0.58], [0.5, 0.86], [0.68, 0.86], [1.05, 0.68], [1.05, 0.52]], () => s * 0.27 - 0.012, () => s * 0.27 + 0.012, id); box('steel', 0.58, 0.018, 0.53, 0.77, 0.575, 0, 0.003, rotZ(-0.12)); box('frame', 0.06, 0.5, 0.06, 0.78, 0.26, -0.2, 0.008); box('frame', 0.06, 0.5, 0.06, 0.78, 0.26, 0.2, 0.008); K.foot(0.78, -0.2); K.foot(0.78, 0.2); for (const x of [0.58, 0.72]) for (const s of [-1, 1]) boltZ(x, 0.76, s * 0.288);
  for (const s of [-1, 1]) K.plate('paint', [[0.5, 0.44], [0.5, 0.6], [0.68, 0.64], [0.9, 0.62], [0.9, 0.5]], s * 0.37, 0.024); box('steel', 0.72, 0.018, 0.42, 0, 0.525, 0.7, 0.003, rotX(0.06)); box('frame', 0.8, 0.05, 0.05, 0, 0.47, 0.56, 0.008);
  K.cabinet(-0.6, 0.36, 0.2, -1); K.haz([[-0.541, 0.37, -0.5], [-0.541, 0.37, 0.05], [-0.541, 0.43, 0.05], [-0.541, 0.43, -0.5]], [-1, 0, 0], 4.5);
  const root = finish(scene, K, 'sieb', ghost); if (ghost) siebBox(scene, root, ghost); root.metadata = { screen: true }; return root;
}
const DECK = { z0: -0.62, y0: 0.9, z1: 0.6, y1: 0.74 }; // sieve cloth, falling to the front
function siebBox(scene, parent, ghost) {
  const K = kit(ghost), { G, box, bolt } = K, a = Math.atan2(DECK.y0 - DECK.y1, DECK.z1 - DECK.z0), yd = (z) => DECK.y0 + (DECK.y1 - DECK.y0) * (z - DECK.z0) / (DECK.z1 - DECK.z0), l = Math.hypot(DECK.z1 - DECK.z0, DECK.y0 - DECK.y1);
  const side = (z0, z1, lo, hi) => [[z0, yd(z0) + lo], [z0, yd(z0) + hi], [z1, yd(z1) + hi], [z1, yd(z1) + lo]];
  K.plate('paint', side(-0.62, 0.64, -0.2, 0.2), -0.44, 0.03); K.plate('paint', side(-0.62, -0.26, -0.2, 0.2), 0.44, 0.03); K.plate('paint', side(0.26, 0.64, -0.2, 0.2), 0.44, 0.03); K.plate('paint', side(-0.26, 0.26, -0.2, -0.015), 0.44, 0.03); // (window for the coarse part)
  for (const s of [-1, 1]) { for (const e of [0.2, -0.2]) if (s < 0 || e < 0) box('paint', 0.06, 0.045, l + 0.04, s * 0.45, (DECK.y0 + DECK.y1) / 2 + e, -0.01, 0.008, rotX(a)); if (s > 0) for (const z of [-0.44, 0.45]) box('paint', 0.06, 0.045, 0.38, 0.45, yd(z) + 0.2, z, 0.008, rotX(a));
    for (const z of [-0.6, -0.28, 0.28, 0.62]) { box('paint', 0.045, 0.4, 0.045, s * 0.465, yd(z), z, 0.008); for (const q of [-0.13, 0.13]) bolt(s * 0.495, yd(z) + q, z); } }
  box('paint', 0.88, 0.4, 0.03, 0, yd(-0.62), -0.62, 0.008); box('paint', 0.88, 0.1, 0.03, 0, yd(0.62) + 0.06, 0.63, 0.008);
  for (const z of [-0.4, 0.45]) G.cyl('steel', 0.07, 0.9, 0, yd(z) - 0.12, z, id, 12);
  // cloth: fine wires on a dark sheet, pan below
  box('black', 0.85, 0.008, l, 0, yd(0) - 0.004, -0.01, 0.002, rotX(a)); if (!ghost) { for (let i = 0; i <= 16; i++) box('steel', 0.011, 0.012, l, -0.4 + i * 0.05, yd(0) + 0.004, -0.01, 0.002, rotX(a)); for (let i = 0; i <= 22; i++) { const z = -0.59 + i * 0.054; box('steel', 0.84, 0.011, 0.01, 0, yd(z) + 0.01, z, 0.002); } }
  box('steel', 0.84, 0.015, l + 0.16, 0, yd(0) - 0.19, 0.06, 0.003, rotX(a)); { const L2 = 0.86; box('paint', L2, 0.09, 0.025, -0.06, yd(0.22) + 0.05, 0.16, 0.005, (q) => { const c = Math.cos(0.42), s = Math.sin(0.42); return [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; }); } // deflector
  // two unbalance motors on a bridge
  for (const s of [-1, 1]) box('paint', 0.05, 0.22, 0.26, s * 0.44, yd(-0.34) + 0.28, -0.34, 0.01); box('paint', 0.92, 0.1, 0.18, 0, yd(-0.34) + 0.36, -0.34, 0.016); for (const x of [-0.22, 0.22]) { box('frame', 0.3, 0.025, 0.2, x, yd(-0.34) + 0.42, -0.34, 0.004); K.motor(x, yd(-0.34) + 0.52, -0.34, 0.17, 0.2, Math.sign(x)); }
  // springs (they stand on the frame, 0.47 m)
  for (const x of [-0.5, 0.5]) for (const z of [-0.56, 0.5]) { const t = yd(z) - 0.17; box('paint', 0.13, 0.03, 0.14, x, t, z, 0.006); const n = 5, h = t - 0.49; for (let i = 0; i < n; i++) G.cyl('steel', 0.095, h / n * 0.5, x, 0.475 + h * (i + 0.5) / n, z, id, 14, UP); G.cyl('dark', 0.06, h, x, 0.475 + h / 2, z, id, 10, UP); }
  const n = new BABYLON.TransformNode('siebBox', scene); n.parent = parent; for (const m of emit(scene, G, n, ghost, 'sbB_')) if (!ghost && m.name.endsWith('lack')) addCaster(m); return n;
}

// ---------------------------------------------------------------- moving parts and material
const HOP_LOW = HOP;
// sheets of material: [x0, x1, z0, y0, z1, y1, height of the heap]
const SHEETS = {
  trichter: [[-0.25, 0.25, 0.3, 0.57, 1.0, 0.55, 0.06]],
  brecher: [[-0.33, 0.33, -0.97, 0.5, -0.8, 0.47, 0.06], [-0.31, 0.31, 0.76, 0.6, 1.05, 0.56, 0.07]],
  kiespresse: [[-0.33, 0.33, -0.97, 0.5, -0.9, 0.5, 0.06], [-0.3, 0.3, -0.38, 0.575, 0.48, 0.575, 0.12]],
  sieb: [[-0.36, 0.36, -0.86, 0.5, -0.64, 0.48, 0.05], [-0.4, 0.4, -0.56, 0.9, 0.1, 0.815, 0.05], [-0.34, 0.34, 0.5, 0.56, 0.92, 0.535, 0.04]],
};
const GRAVEL = [[-0.31, 0.31, 0.5, 0.58, 1.05, 0.545, 0.07]]; // what leaves the press has already become gravel: its own sheet
const OWN = new Set(['trichter', 'brecher', 'kiespresse', 'sieb']);
export const MOVING = { has: (t) => OWN.has(t) || MOVING2.has(t) }; // (asked when needed: the two files import each other)
export function makeMover(scene, type, p = null) {
  if (MOVING2.has(type)) return makeMover2(scene, type, p);
  const HOP = p && p.top ? HOP_TOP : HOP_LOW;
  const root = new BABYLON.TransformNode('mvRoot', scene), wheel = type === 'brecher' ? flywheel(scene, root, null) : null, shake = type === 'sieb' ? siebBox(scene, root, null) : null, ram = type === 'kiespresse' ? pressRam(scene, root, null) : null;
  const pos = [], ind = [], uv = [], nor = [], rnd = (i, k) => { const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return v - Math.floor(v); };
  const grid = (nx, nz, at) => { const b = pos.length / 3; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const p = at(j / nx, i / nz, i, j); pos.push(...p); uv.push(p[0] * 2, p[2] * 2); } for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const q = b + i * (nx + 1) + j, r = q + nx + 1; ind.push(q, q + 1, r, q + 1, r + 1, r); } };
  const mesh = (name) => { BABYLON.VertexData.ComputeNormals(pos, ind, nor); const m = new BABYLON.Mesh(name, scene), vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos.slice(), normals: nor.slice(), uvs: uv.slice(), indices: ind.slice() }); vd.applyToMesh(m); m.parent = root; m.isPickable = false; m.isVisible = false; m.receiveShadows = true; pos.length = ind.length = uv.length = nor.length = 0; return m; };
  const sheets = (list) => { for (const [x0, x1, z0, y0, z1, y1, h] of list) grid(7, 6, (u, v, i, j) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v + h * Math.sin(PI * u) ** 0.7 * (0.7 + rnd(i * 9 + j, 3) * 0.5), z0 + (z1 - z0) * v]); };
  sheets(p && p.rl ? [...SHEETS[type], [-0.22, 0.22, 0.99, 0.55, 1.07, -0.25, 0.03]] : SHEETS[type]); const flow = mesh('mvFlow'); let done = null; if (ram) { sheets(GRAVEL); done = mesh('mvGravel'); }
  let heap = null, bar = null;
  if (type === 'trichter') { // heap that rises in the mouth, level bar in the gauge
    grid(12, 12, (u, v, i, j) => { const x = u * 2 - 1, z = v * 2 - 1, e = Math.max(Math.abs(x), Math.abs(z)); return [x, (1 - e) * 0.3 + (e < 0.95 ? rnd(i * 13 + j, 5) * 0.05 : 0), z]; }); heap = mesh('mvHeap');
    const G = collector(); G.box('screen', 0.04, 1, 0.012, 0, 0.5, 0, id, 0.002); bar = new BABYLON.TransformNode('mvBar', scene); bar.parent = root; bar.position.x = -HOP.post - 0.02; bar.position.y = 0.39; bar.position.z = -HOP.post - 0.108; bar.scaling.y = 0.01; emit(scene, G, bar, null, 'mvB_'); }
  let v = 0, a = 0, t = 0, last = null, lvl = -1;
  return { root, step(dt, on, mat, fill, _p, _eye, out) {
    v += ((on ? 1 : 0) - v) * Math.min(1, dt * (wheel ? 0.8 : ram ? 5 : 2.5)); if (!on && v < 0.004) v = 0;
    flow.isVisible = !!mat && (type !== 'trichter' || on); if (mat && mat !== last) { last = mat; flow.material = mat; if (heap) heap.material = mat; }
    if (heap) { const f = Math.max(0, Math.min(1, fill)); heap.isVisible = !!mat && f > 0.01; if (Math.abs(f - lvl) > 0.004) { lvl = f; const k = f ** 0.45, y = HOP.low + (HOP.top - HOP.low) * k, w = HOP.throat + (HOP.half - HOP.throat) * Math.min(1, (y - HOP.low) / (HOP.rim - HOP.low)) - 0.015; heap.scaling.x = heap.scaling.z = w; heap.scaling.y = 0.25 + k * 0.6; heap.position.y = y - 0.03; bar.scaling.y = Math.max(0.01, 0.46 * f); } }
    if (done) { done.isVisible = !!mat && on; if (out) done.material = out; if (v > 0) { a = (a + dt * v / RAM.time) % 1; ram.position.y = RAM.top - RAM.stroke * ramAt(a); } } // (it stays where it is when the power goes)
    if (v > 0) { t = (t + dt) % 60; if (wheel) { a = (a + dt * v * 5.5) % (2 * PI); wheel.rotation.x = a; } if (shake) { shake.position.y = Math.sin(t * 62) * 0.007 * v; shake.position.z = Math.cos(t * 62) * 0.006 * v; } }
  } };
}
