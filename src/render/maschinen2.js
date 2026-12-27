// Sorter, splitter, merger, storage silo and furnaces in the look of the excavator (second part of maschinen.js, same rules:
// origin on the ground, +z = flow, belt surface 0.5 m above the ports; the merger is fed at 0.8 m, the silo at 0.9 m from every side).
import { ingotMesh } from './barren.js';
import { TOWER } from '../game/tower.js';
import { collector, rotZ, UP } from './belt.js';
import { emit, id, ALONG, rotX } from './becher.js';
import { kit, finish } from './maschinen.js';

const PI = Math.PI;
export const MOVING2 = new Set(['sortierer2', 'sortierer3', 'teiler', 'zusammen', 'lager', 'ofen1', 'ofen2', 'ofen3']);
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; };
// chute with two cheeks leaving the machine in direction a (0 = front, π/2 = right …): r0 → r1 from the centre, floor y0 → y1
function chute(K, a, r0, r1, y0, y1, hw, h = 0.16, mat = 'paint') {
  const { G } = K, T = rotY(a), l = Math.hypot(r1 - r0, y0 - y1), tilt = Math.atan2(y0 - y1, r1 - r0), rm = (r0 + r1) / 2, ym = (y0 + y1) / 2;
  G.box('steel', 2 * hw, 0.018, l, 0, ym, rm, T, 0.003, rotX(tilt));
  for (const s of [-1, 1]) { G.extrude(mat, [[r0, y0 - 0.02], [r0, y0 + h], [r1, y1 + h * 0.75], [r1, y1 - 0.02]], () => s * hw - 0.012, () => s * hw + 0.012, (q, k) => T([q[2], q[1], q[0]], k)); if (!K.ghost) for (const f of [0.25, 0.7]) G.cyl('steel', 0.03, 0.02, s * (hw + 0.018), y0 + (y1 - y0) * f + h * 0.45, r0 + (r1 - r0) * f, T, 6); }
  G.box('frame', 2 * hw + 0.06, 0.035, 0.035, 0, y1 - 0.035, r1 - 0.05, T, 0.005);
}
const curtain = (K, hw, y0, y1, z, dir = 1) => { const n = Math.max(3, Math.round(hw * 2 / 0.115)), w = 2 * hw / n; if (!K.ghost) for (let i = 0; i < n; i++) K.box('belt', w - 0.006, y1 - y0, 0.01, -hw + (i + 0.5) * w, (y0 + y1) / 2 + (i % 2) * 0.008, z - dir * (i % 2) * 0.012, 0.002, rotX(dir * (0.04 + (i % 3) * 0.025))); };
const legs = (K, xs, zs, h, w = 0.1) => { for (const x of xs) for (const z of zs) { K.box('frame', w, h, w, x, h / 2, z, 0.012); K.foot(x, z); } };

// ---------------------------------------------------------------- optical sorter: short belt, scanner tunnel, air jets, one or two side chutes
function sorter(K, two) {
  const { G, box, bolt } = K;
  legs(K, [-0.44, 0.44], [-0.68, 0.68], 0.36); for (const x of [-0.44, 0.44]) box('frame', 0.06, 0.06, 1.3, x, 0.13, 0, 0.008); for (const z of [-0.68, 0.68]) box('frame', 0.84, 0.06, 0.06, 0, 0.13, z, 0.008);
  // belt with rails like the conveyors
  G.extrude('belt', [[-0.15, 0.5], [0.15, 0.5], [0.15, 0.478], [-0.15, 0.478]], () => -0.86, () => 0.86, id); for (const s of [-1, 1]) G.extrude('belt', [[s * 0.15, 0.5], [s * 0.3, 0.567], [s * 0.3, 0.545], [s * 0.15, 0.478]], () => -0.86, () => 0.86, id);
  for (const s of [-1, 1]) for (const [z0, z1] of s > 0 || two ? [[-0.86, 0.1], [0.56, 0.86]] : [[-0.86, 0.86]]) { box('paint', 0.07, 0.19, z1 - z0, s * 0.36, 0.445, (z0 + z1) / 2, 0.012); for (let z = z0 + 0.12; z < z1; z += 0.3) bolt(s * 0.402, 0.43, z); }
  for (const z of [-0.78, 0.78]) { G.cyl('steel', 0.16, 0.58, 0, 0.395, z, id, 18); for (const s of [-1, 1]) { box('frame', 0.06, 0.13, 0.16, s * 0.41, 0.395, z, 0.02); G.cyl('steel', 0.065, 0.03, s * 0.445, 0.395, z, id, 12); } } for (const z of [-0.4, 0, 0.4]) G.cyl('steel', 0.07, 0.3, 0, 0.44, z, id, 12);
  for (const s of two ? [-1, 1] : [1]) if (s < 0 || !two || two) box('frame', 0.06, 0.06, 0.5, s * 0.36, 0.36, 0.33, 0.008);
  // scanner tunnel
  const z0 = -0.62, z1 = 0.0, zm = (z0 + z1) / 2, d = z1 - z0; for (const s of [-1, 1]) { box('paint', 0.05, 0.62, d, s * 0.43, 0.83, zm, 0.012); for (const z of [z0 + 0.03, z1 - 0.03]) box('paint', 0.07, 0.64, 0.06, s * 0.435, 0.83, z, 0.01); box('glass', 0.012, 0.17, 0.34, s * 0.462, 0.9, zm, 0.002); box('dark', 0.02, 0.22, 0.39, s * 0.457, 0.9, zm, 0.006); K.haz([[s * 0.4565, 0.56, z0 + 0.07], [s * 0.4565, 0.56, z1 - 0.07], [s * 0.4565, 0.63, z1 - 0.07], [s * 0.4565, 0.63, z0 + 0.07]], [s, 0, 0], 3.2); for (const z of [z0 + 0.03, z1 - 0.03]) for (const y of [0.62, 0.84, 1.06]) bolt(s * 0.478, y, z); }
  box('grey', 0.96, 0.07, d + 0.08, 0, 1.17, zm, 0.02); for (const z of [z0, z1]) box('paint', 0.84, 0.1, 0.04, 0, 1.09, z, 0.008); curtain(K, 0.38, 0.72, 1.04, z0 - 0.005); curtain(K, 0.38, 0.72, 1.04, z1 + 0.005, -1);
  box('grey', 0.4, 0.14, 0.34, -0.14, 1.27, zm, 0.02); if (!K.ghost) for (let i = 0; i < 5; i++) box('dark', 0.36, 0.014, 0.02, -0.14, 1.345, zm - 0.12 + i * 0.06, 0.002); G.cyl('amber', 0.08, 0.1, 0.3, 1.255, zm + 0.18, id, 14, UP); G.cyl('dark', 0.1, 0.02, 0.3, 1.215, zm + 0.18, id, 14, UP);
  // screen on an arm
  box('frame', 0.05, 0.34, 0.05, -0.46, 1.32, z0 + 0.06, 0.006); box('dark', 0.03, 0.24, 0.34, -0.5, 1.5, z0 + 0.12, 0.012); box('screen', 0.006, 0.19, 0.29, -0.517, 1.5, z0 + 0.12, 0.001);
  // air-jet gantry after the tunnel
  for (const s of [-1, 1]) box('frame', 0.05, 0.4, 0.06, s * 0.43, 0.75, 0.13, 0.008); box('frame', 0.9, 0.07, 0.08, 0, 0.93, 0.13, 0.012); G.cyl('steel', 0.05, 0.8, 0, 0.86, 0.16, id, 12); if (!K.ghost) for (let k = -4; k <= 4; k++) { G.cyl('motor', 0.035, 0.07, k * 0.085, 0.82, 0.17, id, 8, UP); G.cyl('dark', 0.016, 0.05, k * 0.085, 0.77, 0.175, id, 6, UP); }
  G.cyl('motor', 0.2, 0.46, -0.1, 0.22, -0.02, id, 18, ALONG); for (const z of [-0.26, 0.22]) G.cyl('dark', 0.17, 0.03, -0.1, 0.22, z, id, 16, ALONG); // air tank below
  for (const s of two ? [1, -1] : [1]) chute(K, s * PI / 2, 0.33, 1.02, 0.56, 0.535, 0.23); // (shifted to the jets below)
}
// ---------------------------------------------------------------- splitter: closed box, inlet behind, outlets in front and right, dial on top shows where it goes
function splitter(K) {
  const { G, box, bolt, boltZ } = K, w = 0.5;
  legs(K, [-0.42, 0.42], [-0.42, 0.42], 0.4); for (const s of [-0.42, 0.42]) { box('frame', 0.8, 0.06, 0.06, 0, 0.14, s, 0.008); box('frame', 0.06, 0.06, 0.8, s, 0.14, 0, 0.008); box('frame', 0.96, 0.07, 0.09, 0, 0.39, s, 0.01); box('frame', 0.09, 0.07, 0.96, s, 0.39, 0, 0.01); }
  box('paint', 2 * w, 0.6, 2 * w, 0, 0.73, 0, 0.02); for (const x of [-1, 1]) for (const z of [-1, 1]) { box('paint', 0.08, 0.63, 0.08, x * w, 0.73, z * w, 0.012); for (const y of [0.52, 0.73, 0.94]) { bolt(x * (w + 0.045), y, z * w); boltZ(x * w, y, z * (w + 0.045)); } }
  box('grey', 2 * w + 0.12, 0.06, 2 * w + 0.12, 0, 1.06, 0, 0.018);
  K.haz([[-w - 0.002, 0.46, -0.44], [-w - 0.002, 0.46, 0.44], [-w - 0.002, 0.55, 0.44], [-w - 0.002, 0.55, -0.44]], [-1, 0, 0], 4.8); box('grey', 0.02, 0.32, 0.42, -w - 0.012, 0.77, 0.08, 0.01); for (const y of [0.65, 0.89]) for (const z of [-0.09, 0.25]) bolt(-w - 0.03, y, z, 0.03); K.cabinet(-w - 0.07, 0.8, -0.32, -1);
  // mouths: dark opening, frame, rubber strips at the inlet
  box('black', 0.72, 0.36, 0.02, 0, 0.7, -w - 0.006, 0.002); box('paint', 0.86, 0.06, 0.14, 0, 0.92, -w - 0.06, 0.01); for (const s of [-1, 1]) box('paint', 0.05, 0.44, 0.14, s * 0.405, 0.7, -w - 0.06, 0.01); curtain(K, 0.36, 0.6, 0.89, -w - 0.07); chute(K, PI, w - 0.02, 0.96, 0.47, 0.485, 0.38, 0.1);
  for (const a of [0, PI / 2]) { const T = rotY(a); G.box('black', 0.6, 0.3, 0.02, 0, 0.73, w + 0.006, T, 0.002); G.box('paint', 0.74, 0.05, 0.08, 0, 0.905, w + 0.03, T, 0.01); chute(K, a, w - 0.02, 1.03, 0.585, 0.54, 0.31, 0.2); }
  // dial plate, servo motor
  G.cyl('dark', 0.62, 0.02, 0.06, 1.1, 0.06, id, 28, UP); G.cyl('grey', 0.56, 0.02, 0.06, 1.112, 0.06, id, 28, UP); K.motor(-0.34, 1.2, -0.36, 0.17, 0.22, -1); box('frame', 0.3, 0.03, 0.22, -0.34, 1.1, -0.36, 0.005);
}
// ---------------------------------------------------------------- merger: round dish under the belt ends with a slowly turning rake
export const DISH = { r: 0.77, top: 0.72, low: 0.575 };
function merger(K) {
  const { G, box, boltY } = K, D = DISH;
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, x = Math.sin(a) * 0.72, z = Math.cos(a) * 0.72; box('frame', 0.09, 0.56, 0.09, x, 0.28, z, 0.012); K.foot(x, z); } for (const s of [-0.51, 0.51]) { box('frame', 0.94, 0.05, 0.05, 0, 0.16, s, 0.008); box('frame', 0.05, 0.05, 0.94, s, 0.16, 0, 0.008); }
  G.turn('paint', [[D.r, D.low - 0.03], [D.r + 0.03, D.low - 0.03], [D.r + 0.03, D.top], [D.r, D.top]], 0, 2 * PI, 0, 0, id); G.turn('paint', [[D.r - 0.02, D.top - 0.03], [D.r + 0.07, D.top - 0.03], [D.r + 0.07, D.top], [D.r - 0.02, D.top]], 0, 2 * PI, 0, 0, id); G.cyl('bucket', 2 * D.r, 0.02, 0, D.low - 0.02, 0, id, 32, UP); G.turn('frame', [[D.r - 0.06, D.low - 0.08], [D.r + 0.01, D.low - 0.08], [D.r + 0.01, D.low - 0.03], [D.r - 0.06, D.low - 0.03]], 0, 2 * PI, 0, 0, id);
  if (!K.ghost) for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; boltY(Math.sin(a) * (D.r + 0.048), D.top + 0.008, Math.cos(a) * (D.r + 0.048), 0.03); }
  // drive under the dish, hazard plates on the rim, outlet
  G.cyl('grey', 0.3, 0.16, 0, 0.44, 0, id, 20, UP); G.cyl('motor', 0.22, 0.22, 0, 0.26, 0, id, 20, UP); G.cyl('dark', 0.24, 0.05, 0, 0.14, 0, id, 20, UP);
  for (const a of [PI * 0.25, PI * 0.75, PI * 1.25, PI * 1.75]) { const T = rotY(a), z = D.r + 0.036; G.box('paint', 0.34, 0.13, 0.02, 0, D.top - 0.085, z, T, 0.006); const p = [[-0.15, D.top - 0.13, z + 0.011], [0.15, D.top - 0.13, z + 0.011], [0.15, D.top - 0.045, z + 0.011], [-0.15, D.top - 0.045, z + 0.011]].map((q) => T(q)); K.haz(p, T([0, 0, 1]), 1.7); }
  chute(K, 0, D.r - 0.12, 1.03, 0.565, 0.54, 0.3, 0.14); K.cabinet(-0.84, 0.42, 0.0, -1); box('frame', 0.16, 0.05, 0.2, -0.76, 0.42, 0, 0.006);
}
// ---------------------------------------------------------------- storage: receiving tray below (belts from every side), screw column, round silo above on four posts
export const SILO = { tray: 1.06, rim: 0.82, y0: 1.95, y1: 3.75, r: 0.98 };
function silo(K) {
  const { G, box, bolt, boltZ } = K, S = SILO, P = 1.0, top = S.y0 + 0.35;
  for (const x of [-P, P]) for (const z of [-P, P]) { box('frame', 0.13, top, 0.13, x, top / 2, z, 0.014); K.foot(x, z); const sx = Math.sign(x), sz = Math.sign(z); box('paint', 0.02, 0.3, 0.24, x + sx * 0.075, S.y0 - 0.05, z - sz * 0.05, 0.004); for (const a of [-0.1, 0.1]) for (const b of [0, -0.1]) bolt(x + sx * 0.09, S.y0 - 0.05 + a, z + sz * b); }
  for (const s of [-P, P]) { box('frame', 2 * P, 0.1, 0.08, 0, S.y0 - 0.02, s, 0.01); box('frame', 0.08, 0.1, 2 * P, s, S.y0 - 0.02, 0, 0.01); if (s < 0) box('frame', 2 * P, 0.07, 0.06, 0, 0.2, s, 0.008); box('frame', 0.06, 0.07, 2 * P, s, 0.2, 0, 0.008); }
  // tray with sloping sheets
  K.funnel('paint', [S.tray, S.tray, S.rim], [0.3, 0.3, 0.56], 0, 'bucket'); for (const s of [-1, 1]) { box('paint', 2 * S.tray + 0.08, 0.07, 0.06, 0, S.rim, s * (S.tray + 0.015), 0.012); box('paint', 0.06, 0.07, 2 * S.tray + 0.08, s * (S.tray + 0.015), S.rim, 0, 0.012); } box('frame', 0.7, 0.05, 0.7, 0, 0.54, 0, 0.01);
  // screw column lifts the material into the silo
  G.cyl('paint', 0.42, S.y0 - 0.86, 0, (S.y0 + 0.86) / 2, 0, id, 22, UP); for (const y of [0.92, 1.4, 1.86]) G.cyl('dark', 0.5, 0.05, 0, y, 0, id, 22, UP); for (let i = 0; i < 4; i++) G.box('black', 0.2, 0.13, 0.02, 0, 0.79, 0.2, rotY(i * PI / 2), 0.004);
  // silo: cone, ribbed shell, roof
  const shell = (r, y0, y1, m, t = 0.02) => G.turn(m, [[r - t, y0], [r, y0], [r, y1], [r - t, y1]], 0, 2 * PI, 0, 0, id); G.turn('paint', [[0.24, S.y0 + 0.02], [S.r, S.y0 + 0.45], [S.r - 0.03, S.y0 + 0.47], [0.2, S.y0 + 0.03]], 0, 2 * PI, 0, 0, id);
  shell(S.r, S.y0 + 0.44, S.y1, 'paint'); for (const y of [S.y0 + 0.46, S.y0 + 0.9, S.y0 + 1.35, S.y1 - 0.03]) shell(S.r + 0.035, y - 0.035, y + 0.035, 'paint', 0.05); if (!K.ghost) for (let i = 0; i < 24; i++) { const T = rotY(i / 24 * 2 * PI); for (const y of [S.y0 + 0.9, S.y0 + 1.35]) G.cyl('steel', 0.03, 0.02, 0, y, S.r + 0.04, T, 6, ALONG); }
  G.turn('grey', [[0.16, S.y1 + 0.3], [S.r + 0.06, S.y1], [S.r + 0.06, S.y1 - 0.03], [0.1, S.y1 + 0.24]], 0, 2 * PI, 0, 0, id); G.cyl('grey', 0.36, 0.14, 0, S.y1 + 0.33, 0, id, 20, UP); G.cyl('dark', 0.4, 0.03, 0, S.y1 + 0.41, 0, id, 20, UP); K.motor(0, S.y1 + 0.55, 0, 0.22, 0.3, 1); G.cyl('amber', 0.09, 0.11, -0.42, S.y1 + 0.25, 0.3, id, 14, UP);
  for (const i of [0, 1, 2, 3]) { const T = rotY(PI / 4 + i * PI / 2); G.box('frame', 0.1, 0.42, 0.34, 0, S.y0 + 0.2, 1.16, T, 0.01); }
  // ladder with cage (left), big level gauge (front right), hazard band
  const lx = -S.r - 0.13; for (const z of [-0.2, 0.2]) box('rail', 0.04, S.y1 - 0.25, 0.05, lx, (S.y1 + 0.75) / 2, z, 0.006); const n = Math.round((S.y1 - 0.5) / 0.28); for (let i = 0; i < n; i++) G.cyl('steel', 0.028, 0.4, lx, 0.5 + i * 0.28, 0, id, 8, ALONG);
  if (!K.ghost) for (let y = 2.2; y < S.y1 + 0.5; y += 0.5) for (let k = 0; k < 6; k++) { const a0 = k / 6 * PI, a1 = (k + 1) / 6 * PI, p = [lx - Math.sin(a0) * 0.42, -Math.cos(a0) * 0.27], q = [lx - Math.sin(a1) * 0.42, -Math.cos(a1) * 0.27]; G.box('rail', 0.012, 0.045, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.01, (p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2, id, 0.003, rotY(Math.atan2(q[0] - p[0], q[1] - p[1]))); } for (const a of [0.25, 0.5, 0.75]) box('rail', 0.012, 1.9, 0.035, lx - Math.sin(a * PI) * 0.42, 3.15, -Math.cos(a * PI) * 0.27, 0.003);
  { const T = rotY(0.42); G.box('grey', 0.2, 1.2, 0.06, 0, S.y0 + 1.1, S.r + 0.05, T, 0.012); G.box('black', 0.1, 1.08, 0.01, 0, S.y0 + 1.1, S.r + 0.084, T, 0.002); if (!K.ghost) for (let i = 0; i <= 4; i++) G.box('rail', 0.05, 0.012, 0.006, 0.072, S.y0 + 0.57 + i * 0.265, S.r + 0.084, T, 0.001); }
  if (!K.ghost) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, b = (i + 1) / 24 * 2 * PI, r = S.r + 0.004, y = S.y0 + 0.53; K.haz([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y, Math.cos(b) * r], [Math.sin(b) * r, y + 0.12, Math.cos(b) * r], [Math.sin(a) * r, y + 0.12, Math.cos(a) * r]], [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)], 1); }
  chute(K, 0, 0.28, 1.5, 0.6, 0.54, 0.31, 0.14); K.cabinet(P + 0.12, 0.95, 0.62, 1); box('steel', 0.62, 0.016, 0.3, 0, 0.6, 0.35, 0.003); box('frame', 2 * P, 0.07, 0.06, 0, 0.42, P, 0.008);
}
// ---------------------------------------------------------------- silo filled from above (0.5.141): open mouth on top, cone with a double gate, free passage for carts and belts below
export { TOWER };
// level gauge on two opposite sides, readable from every direction but the ladder (0.5.306): a lit bar as high as the silo is full
export const GAUGE = { at: [0.42, 3], w: 0.18, y: TOWER.shell + 0.1, h: TOWER.rim - TOWER.shell - 0.38 };
const levelMat = (scene, full) => { const k = 'siloLevel' + (full ? 'Full' : 'Ok'); let m = scene.getMaterialByName && scene.getMaterialByName(k); if (!m) { m = new BABYLON.StandardMaterial(k, scene); m.disableLighting = true; m.emissiveColor = full ? new BABYLON.Color3(1, 0.5, 0.1) : new BABYLON.Color3(0.2, 0.75, 0.38); } return m; };
function tower(K) {
  const { G, box, bolt, boltZ } = K, S = TOWER, P = S.post, top = S.shell + 0.35, shell = (r, y0, y1, m, t = 0.02) => G.turn(m, [[r - t, y0], [r, y0], [r, y1], [r - t, y1]], 0, 2 * PI, 0, 0, id);
  for (const x of [-P, P]) for (const z of [-P, P]) { box('frame', 0.14, top, 0.14, x, top / 2, z, 0.014); K.foot(x, z); const sx = Math.sign(x), sz = Math.sign(z); box('paint', 0.02, 0.32, 0.24, x + sx * 0.08, S.shell - 0.12, z - sz * 0.05, 0.004); for (const a of [-0.1, 0.1]) for (const b of [0, -0.1]) bolt(x + sx * 0.095, S.shell - 0.12 + a, z + sz * b);
    for (const y of [0.35, 0.55]) K.haz([[x + sx * 0.0715, y - 0.2, z - 0.06], [x + sx * 0.0715, y - 0.2, z + 0.06], [x + sx * 0.0715, y, z + 0.06], [x + sx * 0.0715, y, z - 0.06]], [sx, 0, 0], 0.4); }
  // ring beam and knee braces – nothing lower than 1.7 m, so all four sides stay open
  for (const s of [-P, P]) { box('frame', 2 * P, 0.12, 0.09, 0, S.shell - 0.1, s, 0.012); box('frame', 0.09, 0.12, 2 * P, s, S.shell - 0.1, 0, 0.012); for (const q of [-1, 1]) { box('frame', 0.46, 0.06, 0.05, q * (P - 0.2), S.shell - 0.32, s, 0.008, rotZ(-q * 0.75)); box('frame', 0.05, 0.06, 0.46, s, S.shell - 0.32, q * (P - 0.2), 0.008, rotX(q * 0.75)); } }
  for (let i = 0; i < 4; i++) G.box('frame', 0.12, 0.34, 0.3, 0, S.shell + 0.14, 1.1, rotY(PI / 4 + i * PI / 2), 0.012);
  // body: cone, ribbed shell, flared mouth with a grid
  G.turn('paint', [[0.2, S.cone], [S.r, S.shell], [S.r - 0.03, S.shell + 0.02], [0.17, S.cone + 0.02]], 0, 2 * PI, 0, 0, id); if (!K.ghost) for (let i = 0; i < 8; i++) { const a = Math.atan2(S.shell - S.cone, S.r - 0.2); G.box('paint', 0.03, 0.05, 0.82, 0, (S.cone + S.shell) / 2 - 0.02, (S.r + 0.2) / 2 + 0.015, rotY((i + 0.5) / 8 * 2 * PI), 0.005, rotX(-a)); }
  shell(S.r, S.shell - 0.01, S.rim - 0.24, 'paint'); for (const y of [S.shell + 0.03, S.shell + 0.42, S.shell + 0.82]) shell(S.r + 0.035, y - 0.035, y + 0.035, 'paint', 0.05); if (!K.ghost) for (let i = 0; i < 24; i++) { const T = rotY(i / 24 * 2 * PI); for (const y of [S.shell + 0.42, S.shell + 0.82]) G.cyl('steel', 0.03, 0.02, 0, y, S.r + 0.04, T, 6, ALONG); }
  G.turn('paint', [[S.r, S.rim - 0.25], [1.12, S.rim - 0.03], [1.1, S.rim - 0.02], [S.r - 0.02, S.rim - 0.24]], 0, 2 * PI, 0, 0, id); shell(1.15, S.rim - 0.06, S.rim, 'paint', 0.06); G.cyl('bucket', 2 * S.r - 0.05, 0.02, 0, S.shell + 0.25, 0, id, 28, UP);
  for (let i = -3; i <= 3; i++) { const l = 2 * Math.sqrt(1.08 ** 2 - (i * 0.29) ** 2); box('steel', 0.025, 0.04, l, i * 0.29, S.rim - 0.06, 0, 0.004); } for (const q of [-0.5, 0, 0.5]) box('steel', 2 * Math.sqrt(1.08 ** 2 - q * q), 0.025, 0.025, 0, S.rim - 0.09, q, 0.004);
  // gate: flange, two jaws with a blue drive and lever
  box('frame', 0.56, 0.06, 0.56, 0, S.cone, 0, 0.01); for (const a of [-1, 1]) for (const b of [-1, 1]) G.cyl('steel', 0.04, 0.03, a * 0.23, S.cone + 0.04, b * 0.23, id, 6, UP); for (const s of [-1, 1]) { box('paint', 0.02, 0.12, 0.4, s * 0.19, S.gate + 0.05, 0, 0.004, rotZ(-s * 0.25)); box('paint', 0.4, 0.12, 0.02, 0, S.gate + 0.05, s * 0.2, 0.004); } K.motor(0.42, S.cone + 0.02, 0.0, 0.14, 0.16, 1); G.cyl('wheelPaint', 0.16, 0.03, -0.36, S.cone, 0, id, 16);
  // level gauge, hazard band, ladder on a corner, switch box on a post
  for (const a of GAUGE.at) { const T = rotY(a), m = GAUGE.y + GAUGE.h / 2; G.box('grey', GAUGE.w + 0.12, GAUGE.h + 0.12, 0.06, 0, m, S.r + 0.05, T, 0.012); G.box('black', GAUGE.w, GAUGE.h, 0.01, 0, m, S.r + 0.084, T, 0.002);
    if (!K.ghost) for (let i = 1; i < 4; i++) G.box('grey', 0.05, 0.012, 0.012, GAUGE.w / 2 - 0.02, GAUGE.y + GAUGE.h * i / 4, S.r + 0.096, T, 0.002); }
  if (!K.ghost) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, b = (i + 1) / 24 * 2 * PI, r = S.r + 0.004, y = S.shell + 0.09; K.haz([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y, Math.cos(b) * r], [Math.sin(b) * r, y + 0.12, Math.cos(b) * r], [Math.sin(a) * r, y + 0.12, Math.cos(a) * r]], [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)], 1); }
  { const T = rotY(-PI * 0.75), z = 1.42; G.box('steel', 0.5, 0.03, 0.32, 0, S.rim - 0.015, 1.27, T, 0.005); if (!K.ghost) for (let i = 0; i < 5; i++) G.box('dark', 0.46, 0.006, 0.02, 0, S.rim + 0.002, 1.16 + i * 0.055, T, 0.001); for (const s of [-1, 1]) { G.box('rail', 0.05, S.rim - 0.2, 0.04, s * 0.19, (S.rim + 0.3) / 2 + 0.05, z, T, 0.006); G.box('frame', 0.05, 0.05, 0.3, s * 0.19, S.rim - 0.3, z - 0.14, T, 0.006); G.box('frame', 0.05, 0.05, 0.24, s * 0.19, S.shell, z - 0.12, T, 0.006); } const n = Math.round((S.rim - 0.4) / 0.28); for (let i = 0; i < n; i++) G.cyl('steel', 0.028, 0.38, 0, 0.42 + i * 0.28, z, T, 8);
    if (!K.ghost) { for (let y = 2.0; y < S.rim + 0.1; y += 0.45) for (let k = 0; k < 6; k++) { const a0 = k / 6 * PI, a1 = (k + 1) / 6 * PI, p = [-Math.cos(a0) * 0.27, Math.sin(a0) * 0.42], q = [-Math.cos(a1) * 0.27, Math.sin(a1) * 0.42], cx = (p[0] + q[0]) / 2, cz = z + (p[1] + q[1]) / 2, w = Math.atan2(q[0] - p[0], q[1] - p[1]); G.box('rail', 0.012, 0.045, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.01, cx, y, cz, T, 0.003, rotY(w)); } for (const a of [0.25, 0.5, 0.75]) G.box('rail', 0.035, S.rim - 1.95, 0.012, -Math.cos(a * PI) * 0.27, (S.rim + 2.05) / 2, z + Math.sin(a * PI) * 0.42, T, 0.003); } }
  K.cabinet(P + 0.14, 1.25, P, 1);
}
// ---------------------------------------------------------------- furnaces: chamber furnace, shaft furnace, small blast furnace
export const FURN = { ofen1: { w: 0.6, h: 1.28, door: 0.3 }, ofen2: { w: 0.68, h: 1.2, door: 0.32, r: 0.6, top: 2.7 }, ofen3: { w: 0.95, h: 1.25, door: 0.36, r: 0.86, top: 4.0 } };
function furnace(K, t) {
  const { G, box, bolt, boltZ } = K, F = FURN[t], w = F.w, big = t === 'ofen3', y0 = 0.2, U = 1 / 0.9; // brick texture: 0.9 m per repeat
  const brick = (P, n, u, v) => G.face('brick', P, n, id, [[0, 0], [u * U, 0], [u * U, v * U], [0, v * U]]);
  box('frame', 2 * w + 0.16, 0.12, 2 * w + 0.16, 0, 0.14, 0, 0.015); for (const x of [-w, w]) for (const z of [-w, w]) { box('frame', 0.16, 0.1, 0.16, x * 0.92, 0.05, z * 0.92, 0.01); K.foot(x * 0.92, z * 0.92); }
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = [nx * w - nz * w, nz * w + nx * w], b = [nx * w + nz * w, nz * w - nx * w]; brick([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], F.h, b[1]], [a[0], F.h, a[1]]], [nx, 0, nz], 2 * w, F.h - y0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box('dark', 0.09, F.h - y0 + 0.02, 0.09, x * w, (F.h + y0) / 2, z * w, 0.012); for (const y of [0.4, 0.75, 1.1]) { bolt(x * (w + 0.05), y, z * w); boltZ(x * w, y, z * (w + 0.05)); } }
  for (const y of [0.5, 1.05]) for (const s of [-1, 1]) box('dark', 0.03, 0.07, 2 * w, s * (w + 0.012), y, 0, 0.006); box('dark', 2 * w, 0.07, 0.03, 0, 1.12, w + 0.012, 0.006); box('dark', 2 * w, 0.07, 0.03, 0, 1.12, -w - 0.012, 0.006);
  box('grey', 2 * w + 0.14, 0.07, 2 * w + 0.14, 0, F.h + 0.02, 0, 0.018);
  const duct = (x, z, y, yt, r, mat = 'rust') => { G.cyl(mat, 2 * r, yt - y, x, (y + yt) / 2, z, id, 20, UP); for (let q = y + 0.06; q < yt; q += 0.75) G.cyl('dark', 2 * r + 0.06, 0.05, x, q, z, id, 20, UP); G.cyl('dark', 2 * r + 0.05, 0.06, x, yt, z, id, 20, UP); for (const a of [0.3, 2.4, 4.5]) box('dark', 0.02, 0.2, 0.02, x + Math.sin(a) * r, yt + 0.1, z + Math.cos(a) * r, 0.003); G.turn('grey', [[0.01, yt + 0.3], [r + 0.1, yt + 0.18], [r + 0.1, yt + 0.165], [0.01, yt + 0.27]], 0, 2 * PI, 0, z, (q, k) => [q[0] + (k ? x : 0), q[1], q[2]]); };
  if (F.r) { // round brick shaft with steel bands, hood
    const n = 28, ys = F.h + 0.05, ye = F.top - 0.5, r0 = F.r, r1 = F.r * 0.8, sl = (r0 - r1) / (ye - ys); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, m = (a + b) / 2, u0 = i / n * Math.round(2 * PI * r0 * U), u1 = (i + 1) / n * Math.round(2 * PI * r0 * U), P = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r], l = Math.hypot(1, sl); G.face('brick', [P(a, r0, ys), P(b, r0, ys), P(b, r1, ye), P(a, r1, ye)], [Math.sin(m) / l, sl / l, Math.cos(m) / l], id, [[u0, 0], [u1, 0], [u1, (ye - ys) * U], [u0, (ye - ys) * U]]); }
    const k = big ? 5 : 3; for (let i = 0; i <= k; i++) { const y = ys + 0.04 + (ye - ys - 0.06) * i / k, r = r0 + (r1 - r0) * i / k + 0.025; G.turn('dark', [[r - 0.05, y - 0.035], [r, y - 0.035], [r, y + 0.035], [r - 0.05, y + 0.035]], 0, 2 * PI, 0, 0, id); if (!K.ghost) for (const a of [0.8, 2.4, 4, 5.5]) G.box('dark', 0.1, 0.1, 0.05, 0, y, r + 0.015, rotY(a), 0.006); }
    G.turn('grey', [[0.2, F.top], [r1 + 0.07, ye + 0.04], [r1 + 0.07, ye - 0.03], [0.14, F.top - 0.06]], 0, 2 * PI, 0, 0, id); }
  if (big) { // ring main with tuyeres, gallery, two gas pipes
    const R = 1.06, ry = 1.75; G.turn('steel', Array.from({ length: 8 }, (_, i) => [R + Math.cos(i / 8 * 2 * PI) * 0.1, ry + Math.sin(i / 8 * 2 * PI) * 0.1]), 0, 2 * PI, 0, 0, id); for (let i = 0; i < 8; i++) { const T = rotY((i + 0.5) / 8 * 2 * PI); G.box('steel', 0.07, 0.07, 0.34, 0, ry - 0.14, R - 0.17, T, 0.02, rotX(-0.75)); G.box('dark', 0.12, 0.12, 0.05, 0, ry - 0.25, R - 0.26, T, 0.01); }
    const gy = 2.75, gr = 1.05; G.turn('frame', [[0.7, gy - 0.04], [gr, gy - 0.04], [gr, gy], [0.7, gy]], 0, 2 * PI, 0, 0, id); for (let i = 0; i < 12; i++) { const T = rotY(i / 12 * 2 * PI); G.cyl('rail', 0.035, 0.9, 0, gy + 0.45, gr - 0.03, T, 8, UP); G.box('frame', 0.05, 0.05, 0.36, 0, gy - 0.14, gr - 0.2, T, 0.006, rotX(-0.6)); } for (const y of [0.45, 0.9]) G.turn('rail', [[gr - 0.05, gy + y - 0.02], [gr - 0.01, gy + y - 0.02], [gr - 0.01, gy + y + 0.02], [gr - 0.05, gy + y + 0.02]], 0, 2 * PI, 0, 0, id);
    G.cyl('rust', 0.34, 0.6, 0, F.top + 0.25, 0, id, 18, UP); G.cyl('dark', 0.4, 0.06, 0, F.top + 0.52, 0, id, 18, UP); duct(-0.62, -0.78, F.h, 4.6, 0.15); G.cyl('rust', 0.26, 0.98, -0.31, F.top + 0.38, -0.39, id, 16, (q) => rotY(-0.9 + PI)([q[0], q[1], q[2]]));
    for (const x of [-0.52, 0.52]) K.motor(x, 0.55, -w - 0.24, 0.24, 0.26, Math.sign(x)); }
  else if (F.r) { duct(0.48, -0.5, F.h, 3.35, 0.12); G.cyl('rust', 0.2, 0.72, 0.24, F.top - 0.16, -0.25, id, 14, rotY(0.8)); G.cyl('rust', 0.3, 0.3, 0, F.top + 0.05, 0, id, 16, UP); }
  else duct(0.3, -0.28, F.h, 2.55, 0.13);
  // blower on the left with an air pipe, switch box right
  { const x = -w - 0.22; G.cyl('grey', 0.46, 0.16, x, 0.52, -0.2, id, 24); G.cyl('dark', 0.24, 0.02, x - 0.09, 0.52, -0.2, id, 18); K.motor(x + 0.0, 0.52, 0.2, 0.2, 0.2, -1); box('frame', 0.3, 0.05, 0.75, x, 0.25, 0, 0.008); box('steel', 0.26, 0.13, 0.13, x + 0.14, 0.72, -0.2, 0.02); } K.cabinet(w + 0.09, 0.82, 0.3, 1);
  K.haz([[w + 0.047, 0.24, -w + 0.06], [w + 0.047, 0.24, w - 0.06], [w + 0.047, 0.33, w - 0.06], [w + 0.047, 0.33, -w + 0.06]], [1, 0, 0], w * 10);
  // mouth in front: thick frame, raised door with counterweight; intake behind with a steel flap
  const d = F.door; box('black', 2 * d, 0.42, 0.02, 0, 0.79, w + 0.005, 0.002); for (const s of [-1, 1]) { box('dark', 0.09, 0.56, 0.1, s * (d + 0.045), 0.79, w + 0.04, 0.014); box('frame', 0.05, 0.95, 0.05, s * (d + 0.045), 1.2, w + 0.11, 0.008); } box('dark', 2 * d + 0.2, 0.09, 0.1, 0, 1.03, w + 0.04, 0.014); box('dark', 2 * d + 0.16, 0.4, 0.05, 0, 1.3, w + 0.1, 0.012); for (const x of [-0.5, 0, 0.5]) box('frame', 0.05, 0.42, 0.03, x * d, 1.3, w + 0.135, 0.006); box('frame', 2 * d + 0.16, 0.06, 0.06, 0, 1.66, w + 0.11, 0.008);
  if (1.18 > w + 0.12) { chute(K, 0, w, 1.28, 0.575, 0.54, 0.26, 0.12, 'dark'); chute(K, PI, w, 1.24, 0.47, 0.485, 0.38, 0.22); } box('black', 0.7, 0.4, 0.02, 0, 0.7, -w - 0.005, 0.002); box('paint', 0.86, 0.07, 0.14, 0, 0.94, -w - 0.05, 0.01); for (const s of [-1, 1]) box('paint', 0.06, 0.5, 0.14, s * 0.4, 0.7, -w - 0.05, 0.01); box('steel', 0.66, 0.3, 0.02, 0, 0.76, -w - 0.07, 0.004, rotX(0.12));
}
export function buildMachine2(scene, type, ghost, opts = {}) {
  const K = kit(ghost); K.ghost = !!ghost;
  if (type === 'sortierer2' || type === 'sortierer3') sorter(K, type === 'sortierer3'); else if (type === 'teiler') splitter(K); else if (type === 'zusammen') merger(K); else if (type === 'lager') (opts.low ? silo : tower)(K); else furnace(K, type);
  return finish(scene, K, type, ghost);
}

// ---------------------------------------------------------------- moving parts, light and material
let hot = null, cold = null, beam = null; const seen = { t: 0 };
const lightMats = (scene) => { if (hot && hot.getScene && hot.getScene() === scene) return; const mk = (n, r, g, b) => { const m = new BABYLON.StandardMaterial(n, scene); m.disableLighting = true; m.emissiveColor = new BABYLON.Color3(r, g, b); return m; }; hot = mk('furnHot', 1.05, 0.58, 0.15); cold = mk('furnCold', 0.16, 0.05, 0.02); beam = mk('scanBeam', 0.35, 0.95, 1); };
// sheets: [direction, r0, r1, y0, y1, half width, heap]
const FLOW = {
  sortierer2: [[PI, 0.9, -0.9, 0.51, 0.51, 0.27, 0.09], [PI / 2, 0.36, 1.0, 0.575, 0.55, 0.2, 0.04]], teiler: [[PI, 0.96, 0.5, 0.5, 0.49, 0.34, 0.07], [0, 0.5, 1.02, 0.6, 0.555, 0.28, 0.05], [PI / 2, 0.5, 1.02, 0.6, 0.555, 0.28, 0.05]],
  zusammen: [[0, 0.62, 1.02, 0.58, 0.555, 0.27, 0.05]], lager: [[0, 0.5, 1.48, 0.61, 0.555, 0.28, 0.05], ...[PI / 2, PI, -PI / 2].map((a) => [a, 0.98, 0.2, 0.8, 0.63, 0.42, 0.1])], ofen1: [[PI, 1.24, 0.6, 0.5, 0.49, 0.35, 0.07]], ofen2: [[PI, 1.24, 0.68, 0.5, 0.49, 0.35, 0.07]], ofen3: [[PI, 1.24, 0.95, 0.5, 0.49, 0.35, 0.07]],
};
FLOW.sortierer3 = [...FLOW.sortierer2, [-PI / 2, 0.36, 1.0, 0.575, 0.55, 0.2, 0.04]];
// splitter arrows (0.5.224): what each outlet shows, [straight on, to the side]. 0 = off, 1 = lit, 2 = bright (running)
export function splitterLights(mode, on, t) {
  const open = [mode !== 2, mode !== 1];
  return open.map((o, i) => {
    if (!o) return 0;
    if (!on) return 1;
    if (mode === 4 && i === 1) return 1;                                   // overflow: the side only waits
    const phase = (t * 1.6 + (mode === 0 ? i * 0.5 : 0)) % 1;              // 50/50 takes turns
    return phase < 0.5 ? 2 : 1;
  });
}
let lamps = null;
function arrowMats(scene) {
  if (lamps && lamps[0].getScene && lamps[0].getScene() === scene) return lamps;
  const mk = (n, r, g, b) => { const m = new BABYLON.StandardMaterial(n, scene); m.disableLighting = true; m.emissiveColor = new BABYLON.Color3(r, g, b); m.backFaceCulling = false; return m; };
  return (lamps = [mk('arrowOff', 0.07, 0.09, 0.07), mk('arrowLit', 0.18, 0.85, 0.32), mk('arrowBright', 0.6, 1.3, 0.7)]);
}
// two flat chevrons on the lid, pointing to the outlet in direction a
function arrow(scene, a, parent) {
  const T = rotY(a), pos = [], ind = [], nor = [];
  for (const z of [0.37, 0.47]) {
    const b = pos.length / 3;
    for (const [x, dz] of [[-0.18, 0], [0, 0.075], [0.18, 0], [0.18, 0.05], [0, 0.125], [-0.18, 0.05]]) { pos.push(...T([x, 1.096, z + dz])); nor.push(0, 1, 0); }
    ind.push(b, b + 1, b + 5, b + 1, b + 4, b + 5, b + 1, b + 2, b + 4, b + 2, b + 3, b + 4);
  }
  const m = new BABYLON.Mesh('splitArrow', scene), vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, normals: nor, indices: ind }); vd.applyToMesh(m);
  m.parent = parent; m.isPickable = false; return m;
}
// soft grey puffs from the chimney, only while ore is really being melted
export const CHIMNEY = { ofen1: [0.3, 2.72, -0.28, 1], ofen2: [0.48, 3.55, -0.5, 1.3], ofen3: [0, 4.6, 0, 2] };
let puffTex = null;
function makeSmoke(scene, type, parent) {
  const [x, y, z, k] = CHIMNEY[type], at = new BABYLON.TransformNode('smokeAt', scene), C = BABYLON.Color4, V = BABYLON.Vector3; at.parent = parent; at.position.x = x; at.position.y = y; at.position.z = z; at.computeWorldMatrix(true);
  if (!puffTex || puffTex.getScene() !== scene) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); puffTex = new BABYLON.DynamicTexture('puff', c, scene, false); puffTex.hasAlpha = true; puffTex.update(); }
  const s = new BABYLON.ParticleSystem('ofenRauch', Math.round(34 * k), scene); s.particleTexture = puffTex; s.disposeOnStop = false; s.emitter = at.getAbsolutePosition().clone(); s.emitRate = 0; s.minEmitBox = new V(-0.05, 0, -0.05); s.maxEmitBox = new V(0.05, 0.05, 0.05); s.direction1 = new V(-0.1, 0.8, -0.1); s.direction2 = new V(0.35, 1.2, 0.2); s.minEmitPower = 0.5; s.maxEmitPower = 0.9; s.gravity = new V(0.18, 0.06, 0.08);
  s.minSize = 0.28 * k; s.maxSize = 0.5 * k; s.minLifeTime = 2.6; s.maxLifeTime = 4.4; s.minAngularSpeed = -0.4; s.maxAngularSpeed = 0.4; s.addSizeGradient && s.addSizeGradient(0, 0.25 * k, 0.4 * k); s.addSizeGradient && s.addSizeGradient(1, 1.1 * k, 1.8 * k); s.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD; s.start();
  return { set(rate) { s.emitRate = rate * 7 * Math.sqrt(k); if (rate > 0) { const env = scene.environmentIntensity, l = 0.12 + 0.88 * Math.max(0, Math.min(1, ((typeof env === 'number' ? env : 0.85) - 0.15) / 0.7)); s.color1 = new C(0.5 * l, 0.49 * l, 0.48 * l, 0.42); s.color2 = new C(0.34 * l, 0.33 * l, 0.33 * l, 0.3); s.colorDead = new C(0.5 * l, 0.5 * l, 0.5 * l, 0); } }, dispose() { s.dispose(false); } };
}
export const melting = (p) => !!(p && p.melt && p.st === 'run');
export function makeMover2(scene, type, p0 = null) {
  const open = type === 'lager' && !!(p0 && p0.top);
  lightMats(scene); const root = new BABYLON.TransformNode('mvRoot', scene), rnd = (i, k) => { const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return v - Math.floor(v); }, furn = FURN[type], node = (n, par = root) => { const q = new BABYLON.TransformNode(n, scene); q.parent = par; return q; };
  const sheet = (name, list, off = [0, 0]) => { const pos = [], ind = [], uv = [], nor = []; for (const [a, r0, r1, y0, y1, hw, h] of list) { const T = rotY(a), b = pos.length / 3, nx = 7, nz = Math.max(4, Math.round(Math.abs(r1 - r0) / 0.13)), fl = r1 < r0 ? -1 : 1; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const u = j / nx, v = i / nz, p = T([(u * 2 - 1) * hw, y0 + (y1 - y0) * v + h * Math.sin(PI * u) ** 0.7 * (0.7 + rnd(i * 9 + j, 3) * 0.5), r0 + (r1 - r0) * v]); pos.push(p[0] + off[0], p[1], p[2] + off[1]); uv.push(p[0] * 2, p[2] * 2); }
      for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const q = b + i * (nx + 1) + j, r = q + nx + 1; ind.push(...(fl > 0 ? [q, q + 1, r, q + 1, r + 1, r] : [q, r, q + 1, q + 1, r, r + 1])); } }
    BABYLON.VertexData.ComputeNormals(pos, ind, nor); const m = new BABYLON.Mesh(name, scene), vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, normals: nor, uvs: uv, indices: ind }); vd.applyToMesh(m); m.parent = root; m.isPickable = false; m.isVisible = false; m.receiveShadows = true; return m; };
  const lit = (name, w, h, d, x, y, z, mat, par = root) => { const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene); m.parent = par; m.position.x = x; m.position.y = y; m.position.z = z; m.material = mat; m.isPickable = false; return m; };
  const flow = open ? null : sheet('mvFlow', FLOW[type]); let smoke = null, stream = null, heap = null, turn = null, bar = null, barM = [], barFull = false, fire = [], bars = [], scan = null, dish = null;
  if (type === 'teiler') { const G = collector(); G.box('wheelPaint', 0.1, 0.04, 0.28, 0, 0, -0.07, id, 0.008); G.extrude('wheelPaint', [[-0.13, 0.06], [0.13, 0.06], [0, 0.25]], () => -0.02, () => 0.02, (q) => [q[0], q[2], q[1]]); G.cyl('steel', 0.1, 0.07, 0, 0.005, 0, id, 14, UP); turn = node('tlArrow'); turn.position.x = 0.06; turn.position.y = 1.145; turn.position.z = 0.06; emit(scene, G, turn, null, 'tlA_'); }
  if (type === 'zusammen') { const G = collector(), r = DISH.r - 0.04; for (const s of [0, 1, 2]) { const T = rotY(s * 2 * PI / 3); G.box('wheelPaint', 0.07, 0.05, r, 0, 0.115, r / 2, T, 0.01); for (let i = 1; i < 5; i++) G.box('steel', 0.14, 0.11, 0.018, 0, 0.05, i * r / 4.6, T, 0.003, rotY(0.5)); } G.cyl('wheelPaint', 0.24, 0.14, 0, 0.1, 0, id, 20, UP); G.cyl('steel', 0.1, 0.06, 0, 0.19, 0, id, 12, UP); turn = node('zsRake'); turn.position.y = DISH.low; emit(scene, G, turn, null, 'zsR_');
    const pos = [], ind = [], uv = [], nor = [], n = 26, R = [0, 0.2, 0.42, 0.62, DISH.r - 0.015]; R.forEach((q, k) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; pos.push(Math.sin(a) * q, DISH.low + 0.05 + (k < 4 ? rnd(i + k * 31, 2) * 0.035 : 0.01), Math.cos(a) * q); uv.push(Math.sin(a) * q * 2, Math.cos(a) * q * 2); } }); for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; ind.push(a, b, a + n, b, b + n, a + n); }
    BABYLON.VertexData.ComputeNormals(pos, ind, nor); dish = new BABYLON.Mesh('mvDish', scene); const vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, normals: nor, uvs: uv, indices: ind }); vd.applyToMesh(dish); dish.parent = root; dish.isPickable = false; dish.isVisible = false; dish.receiveShadows = true; }
  if (open) { // falling stream below the gate, heap that rises inside the mouth
    const ring = (name, rs, n, fy) => { const pos = [], ind = [], uv = [], nor = []; rs.forEach(([r, y], k) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = r * (fy ? 1 : 0.8 + rnd(i + k * 17, 6) * 0.4); pos.push(Math.sin(a) * q, y + (fy && k < rs.length - 1 ? rnd(i + k * 31, 2) * 0.05 : 0), Math.cos(a) * q); uv.push(i / n * 2, y * 2 + r); } }); for (let k = 0; k < rs.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; ind.push(...(fy ? [a, b, a + n, b, b + n, a + n] : [a, b, a + n, b, b + n, a + n])); } BABYLON.VertexData.ComputeNormals(pos, ind, nor); const m = new BABYLON.Mesh(name, scene), vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, normals: nor, uvs: uv, indices: ind }); vd.applyToMesh(m); m.parent = root; m.isPickable = false; m.isVisible = false; m.receiveShadows = true; return m; };
    stream = ring('mvStream', [[0.15, 1.55], [0.13, 1.3], [0.12, 1.05], [0.14, 0.8], [0.18, 0.56]], 12, false); heap = ring('mvHeap', [[0, 0.3], [0.3, 0.22], [0.62, 0.1], [0.955, 0]], 26, true); }
  if (type === 'lager') { const G = collector(); for (const a of open ? GAUGE.at : [0.42]) G.box('screen', open ? GAUGE.w - 0.05 : 0.08, 1, 0.012, 0, 0.5, SILO.r + 0.092, rotY(a), 0.002); bar = node('mvBar'); bar.position.y = open ? GAUGE.y : SILO.y0 + 0.57; bar.scaling.y = 0.01; barM = emit(scene, G, bar, null, 'mvB_'); if (open) for (const m of barM) { m.material = levelMat(scene, false); m.useVertexColors = false; } }
  if (type[0] === 's') scan = lit('scan', 0.8, 0.012, 0.03, 0, 1.0, -0.31, beam);
  if (furn) { const G = collector(); G.box('fire', 2 * furn.door - 0.04, 0.34, 0.012, 0, 0.78, furn.w + 0.02, id, 0.002); for (const s of [-1, 1]) G.box('fire', 0.012, 0.05, furn.w * 0.5, s * (furn.w + 0.002), 0.78, s > 0 ? -0.22 : 0.35, id, 0.002); if (type === 'ofen3') for (let i = 0; i < 8; i++) G.box('fire', 0.05, 0.05, 0.02, 0, 1.49, 0.845, rotY((i + 0.5) / 8 * 2 * PI), 0.002);
    fire = emit(scene, G, root, null, 'fire_'); for (const q of fire) q.material = cold; // (one mesh, its material switches between embers and fire)
    for (let i = 0; i < 2; i++) { const q = ingotMesh(scene, 'bar'); q.parent = root; q.material = hot; q.rotation.y = PI / 2; q.receiveShadows = false; bars.push(q); } /* glowing cast bars on their way out */ for (const b of bars) b.isVisible = false; }
  let v = 0, t = rnd(type.length, 4) * 9, last = null, lvl = -1, ang = 0;
  if (furn && root.onDisposeObservable && root.onDisposeObservable.add) root.onDisposeObservable.add(() => { if (smoke) smoke.dispose(); });
  const arrows = type === 'teiler' ? [arrow(scene, 0, root), arrow(scene, PI / 2, root)] : null;
  return { root, step(dt, on, mat, fill, p, eye) {
    t = (t + dt) % 600; const work = furn ? melting(p) : on; v += ((work ? 1 : 0) - v) * Math.min(1, dt * 2); if (!work && v < 0.004) v = 0;
    if (stream) { stream.isVisible = !!mat && on; stream.rotation.y = t * 9 % (2 * PI); heap.isVisible = !!mat; if (mat && mat !== last) stream.material = heap.material = mat; }
    if (flow) flow.isVisible = !!mat && !(furn && mat.barren) && (on || !!furn || type === 'teiler'); if (dish) dish.isVisible = !!mat; if (mat && mat !== last) { last = mat; if (flow) flow.material = mat; if (dish) dish.material = mat; }
    if (type === 'zusammen' && v > 0) { ang = (ang + dt * v * 1.1) % (2 * PI); turn.rotation.y = ang; }
    if (type === 'teiler') { const m = (p && p.mode) || 0, want = m === 1 ? 0 : m === 2 ? PI / 2 : m === 0 && v > 0.1 ? (Math.sin(t * 1.6) > 0 ? 0 : PI / 2) : PI / 4; ang += (want - ang) * Math.min(1, dt * 6); turn.rotation.y = ang;
      const M2 = arrowMats(scene), lit = splitterLights(m, on && !(p && p.st === 'noPower'), t); arrows.forEach((q, i) => { if (q.material !== M2[lit[i]]) q.material = M2[lit[i]]; }); }
    if (bar) { const f = Math.max(0, Math.min(1, fill)); if (Math.abs(f - lvl) > 0.002) { lvl = f; bar.scaling.y = Math.max(0.01, (open ? GAUGE.h : 1.06) * f); if (open && barFull !== f > 0.95) { barFull = f > 0.95; for (const m of barM) m.material = levelMat(scene, barFull); } if (heap) heap.position.y = TOWER.shell + 0.22 + (TOWER.rim - TOWER.shell - 0.45) * f; } }
    if (scan) { scan.isVisible = v > 0.1; scan.position.z = -0.31 + Math.sin(t * 5) * 0.2; }
    if (furn) { const d = eye && p ? Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z) : 0; if (!smoke && work && d < 70 && p) smoke = makeSmoke(scene, type, root); if (smoke) smoke.set(work && d < 80 ? 1 : 0);
      const h = v > 0.15; for (const q of fire) if (q.material !== (h ? hot : cold)) q.material = h ? hot : cold; if (h && t - seen.t !== 0) { seen.t = t; const k = 0.86 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 17.1); hot.emissiveColor.set(1.1 * k, 0.62 * k, 0.16 * k); }
      bars.forEach((b, i) => { const f = (t * 0.22 + i / bars.length) % 1; b.isVisible = h; b.position.z = furn.w + 0.05 + f * (1.22 - furn.w); b.position.y = 0.587 - f * 0.035; }); }
  } };
}
