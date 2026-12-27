// Vertical boring machine (gripper type) with the start frame that stays at the top of the shaft: winch, kibble, power cable and chute.
import { UP } from './belt.js';
import { emit, id, ALONG } from './becher.js';
import { kit } from './maschinen.js';
import { fold, bar } from './strom.js';
import { addCaster } from './geo.js';
import { FAM } from './srad.js';
import { KUEBEL, kibbleAt } from '../game/kuebel.js';

const PI = Math.PI, TAU = PI * 2;
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; };
function part(scene, name, parent, ghost, fill) {
  const K = kit(ghost); fill(K);
  const node = new BABYLON.TransformNode(name, scene); node.parent = parent;
  for (const m of emit(scene, fold(K.G), node, ghost, name + '_')) if (!ghost && m.name.endsWith('lack')) addCaster(m);
  return node;
}
const P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
// box standing on a circle, facing outwards
const at = (G, mat, a, r, y, w, h, d, c = 0.01) => G.box(mat, w, h, d, 0, y, r, rotY(a), c);
function ring(G, mat, r, y, h, t = 0.06, n = 32) { for (let i = 0; i < n; i++) at(G, mat, i / n * TAU, r, y, TAU * r / n * 1.04, h, t, 0.006); }
function rail(G, r, y, n = 14, gap = 0.35) {
  for (let i = 0; i < n; i++) { const a = gap + i / (n - 1) * (TAU - 2 * gap); G.cyl('paint', 0.04, 0.6, ...P(a, r, y + 0.3), id, 8, UP);
    if (i) { const b = gap + (i - 1) / (n - 1) * (TAU - 2 * gap); for (const h of [0.32, 0.6]) bar(G, 'paint', P(b, r, y + h), P(a, r, y + h), 0.03); } }
}
// electric drive with gearbox, standing upright
function drive(G, a, r, y) {
  G.cyl('dark', 0.34, 0.18, ...P(a, r, y + 0.09), id, 16, UP); G.cyl('motor', 0.28, 0.42, ...P(a, r, y + 0.39), id, 16, UP);
  for (let i = 0; i < 10; i++) { const b = i / 10 * TAU, c = P(a, r, y + 0.39); G.box('motor', 0.014, 0.36, 0.035, 0, 0, 0.15, (q, k) => { const v = rotY(b)(q); return k === 0 || k === false ? v : [v[0] + c[0], v[1] + c[1], v[2] + c[2]]; }, 0.002); }
  G.cyl('grey', 0.3, 0.05, ...P(a, r, y + 0.625), id, 16, UP);
}
function cab(K, a, r, y) {
  const { G } = K, T = rotY(a);
  G.box('paint', 0.78, 0.82, 0.6, 0, y + 0.41, r, T, 0.04); G.box('dark', 0.86, 0.06, 0.68, 0, y + 0.85, r, T, 0.02);
  G.box('black', 0.62, 0.36, 0.015, 0, y + 0.53, r + 0.305, T, 0.004); G.box('frame', 0.03, 0.38, 0.02, 0, y + 0.53, r + 0.315, T, 0.003);
  G.box('lamp', 0.09, 0.09, 0.09, 0.24, y + 0.93, r, T, 0.02);
}
// cutter head: hub, six spokes with disc cutters and teeth, muck openings between them
function head(K) {
  const { G } = K;
  G.cyl('dark', 2.5, 0.16, 0, 0, 0, id, 32, UP); G.cyl('rust', 0.8, 0.14, 0, -0.14, 0, id, 20, UP); G.cyl('steel', 0.3, 0.2, 0, -0.26, 0, id, 12, UP);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; at(G, 'paint', a, 0.78, -0.13, 0.24, 0.1, 0.9, 0.02);
        at(G, 'black', a + PI / 6, 0.85, -0.085, 0.3, 0.012, 0.6, 0.002);
    }
}
// what cuts: discs, teeth and the wear plates round the rim. Drawn twice, in steel and in nickel steel (0.5.301), one of them is shown
function cutters(K, mat) {
  const { G } = K;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU;
    for (const r of [0.52, 0.84, 1.14]) { const p = P(a, r, -0.22); G.cyl(mat, 0.2, 0.07, p[0], p[1], p[2], (q) => q, 14, ALONG); }
    for (const r of [0.95, 1.22]) G.cyl(mat, 0.09, 0.14, ...P(a + PI / 6, r, -0.15), id, 6, UP); }
  for (let i = 0; i < 24; i++) at(G, mat, i / 24 * TAU, 1.265, 0, 0.22, 0.15, 0.03, 0.006);
}
if (!FAM.nickel) FAM.nickel = ['blank', '#ece3bd'];
// vertical muck conveyor: a covered chain of buckets up the side
function lift(G, a, r, y0, y1) {
  const T = rotY(a), h = y1 - y0;
  for (const x of [-0.17, 0.17]) G.box('frame', 0.05, h, 0.22, x, y0 + h / 2, r, T, 0.006);
  G.box('black', 0.3, h, 0.03, 0, y0 + h / 2, r, T, 0.002);
  for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.36) { G.box('rust', 0.24, 0.14, 0.14, 0, y, r + 0.1, T, 0.03); G.box('frame', 0.4, 0.04, 0.04, 0, y + 0.16, r + 0.12, T, 0.004); }
  G.box('paint', 0.46, 0.3, 0.44, 0, y1 + 0.12, r + 0.02, T, 0.05);
}
function gripper(K) {
  const { G } = K;
  // short cutter shield, open steel frame above, four big grippers
  G.cyl('paint', 2.52, 0.5, 0, 0.3, 0, id, 40, UP); ring(G, 'dark', 1.28, 0.09, 0.09, 0.06, 40); ring(G, 'dark', 1.28, 0.55, 0.09, 0.06, 40);
  for (let i = 0; i < 24; i++) at(G, i % 2 ? 'black' : 'paint', i / 24 * TAU, 1.275, 0.31, 0.34, 0.2, 0.02, 0.002);
  G.cyl('frame', 0.55, 2.5, 0, 1.75, 0, id, 20, UP); G.cyl('chrome', 0.4, 0.5, 0, 2.3, 0, id, 20, UP);
  for (const y of [1.5, 2.75]) { G.cyl('dark', 1.1, 0.1, 0, y, 0, id, 24, UP);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; bar(G, 'paint', P(a, 0.3, y), P(a, 1.22, y), 0.16); } }
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2;
    bar(G, 'paint', P(a, 1.12, 0.55), P(a, 1.12, 2.75), 0.12);
    at(G, 'rust', a, 1.34, 1.95, 0.55, 1.0, 0.1, 0.04); for (const y of [1.6, 2.3]) { bar(G, 'frame', P(a, 0.3, y), P(a, 0.95, y), 0.14); bar(G, 'chrome', P(a, 0.9, y), P(a, 1.3, y), 0.08); }
    for (const y of [1.55, 1.95, 2.35]) G.cyl('steel', 0.08, 0.05, ...P(a, 1.4, y), id, 6, UP);
    bar(G, 'black', P(a + 0.12, 0.3, 2.9), P(a + 0.12, 1.0, 1.7), 0.04); }
  G.cyl('frame', 2.3, 0.05, 0, 0.6, 0, id, 40, UP); rail(G, 1.12, 0.62, 12, 0.5);
  for (const a of [PI * 0.83, PI * 1.17]) drive(G, a, 0.72, 0.62);
  cab(K, PI / 2, 0.74, 0.62);
  lift(G, -PI / 2, 0.8, 0.62, 3.35);
  bar(G, 'rust', [-0.8, 3.3, 0.14], [-0.34, 1.55, 0.86], 0.16); // spout into the kibble
}
const CABLE_X = 0.97; // the power cable hangs beside the lift cage, not through it (0.5.248)
// start frame at the top of the shaft; the discharge chute ends over a belt at 1.6 m in front
function frame(K) {
  const { G, box, foot } = K;
  for (const x of [-1.75, 1.75]) { for (const z of [-0.8, 0.8]) { foot(x, z); bar(G, 'paint', [x, 0.02, z], [x * 0.94, 4.5, z * 0.25], 0.12); }
    bar(G, 'frame', [x * 0.97, 1.8, -0.55], [x * 0.97, 1.8, 0.55], 0.07); }
  for (const z of [-0.2, 0.2]) box('paint', 3.5, 0.18, 0.12, 0, 4.55, z, 0.01);
  // jib with the pulley of the kibble rope, a small one for the power cable
  for (const x of [-0.09, 0.09]) box('paint', 0.07, 0.14, 1.35, x, 4.56, 0.4, 0.008);
  G.cyl('frame', 0.44, 0.09, 0, 4.78, 0.95, id, 24, ALONG); G.cyl('steel', 0.1, 0.24, 0, 4.78, 0.95, id, 10, ALONG);
  G.cyl('frame', 0.3, 0.08, CABLE_X, 4.72, 0, id, 18, ALONG);
  // winch with drum on the left side
  G.cyl('wheelPaint', 0.95, 0.06, -2.05, 0.7, -0.28, id, 24, ALONG); G.cyl('wheelPaint', 0.95, 0.06, -2.05, 0.7, 0.28, id, 24, ALONG); G.cyl('black', 0.66, 0.5, -2.05, 0.7, 0, id, 24, ALONG);
  box('frame', 0.7, 0.2, 0.75, -2.05, 0.1, 0, 0.02);
  bar(G, 'black', [-2.05, 1.03, 0], [CABLE_X - 0.1, 4.87, 0], 0.06);
  // discharge box and chute
  box('paint', 0.62, 0.34, 0.4, 0, 2.85, 1.52, 0.04);
  for (const x of [-1.68, 1.68]) bar(G, 'frame', [x, 2.75, 0.45], [x * 0.17, 2.75, 1.52], 0.07);
  bar(G, 'rust', [0, 2.68, 1.55], [0, 0.95, 1.68], 0.24);
}
function kibble(K) {
  const { G } = K; // origin = middle of the bail, where the rope hangs on
  G.cyl('rust', 0.46, 0.5, 0, -0.55, 0, id, 18, UP); G.cyl('steel', 0.5, 0.05, 0, -0.3, 0, id, 18, UP); G.cyl('steel', 0.48, 0.04, 0, -0.76, 0, id, 18, UP);
  G.cyl('black', 0.38, 0.03, 0, -0.27, 0, id, 18, UP);
  for (const x of [-0.22, 0.22]) bar(G, 'frame', [x, -0.3, 0], [0, 0, 0], 0.035);
}
const line = (scene, name, parent, ghost, x, z, d) => part(scene, name, parent, ghost, (K) => K.G.cyl('black', d, 1, x, 0, z, id, 8, UP));
const span = (node, a, b) => { node.position.y = (a + b) / 2; node.scaling.y = Math.max(0.01, a - b); };

export function buildTbm(scene, opts = {}) {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('pl_tbm', scene);
  part(scene, 'tbBody', root, ghost, gripper);
  const h = part(scene, 'tbHead', root, ghost, head); h.position.y = -0.17;
  const cut = ['steel', 'nickel'].map((mat, i) => { if (i && ghost) return null; const n = part(scene, i ? 'tbCutN' : 'tbCut', h, ghost, (K) => cutters(K, mat)); if (i) n.setEnabled(false); return n; });
  const top = new BABYLON.TransformNode('tbTop', scene); top.parent = root; // stays at the start height
  part(scene, 'tbFrame', top, ghost, frame);
  const kib = part(scene, 'tbKibble', top, ghost, kibble); kib.position.z = 0.95;
  const rope = line(scene, 'tbRope', top, ghost, 0, 0.95, 0.03), cable = line(scene, 'tbCable', top, ghost, CABLE_X, 0, 0.07);
  root.metadata = { nickel: (on) => { if (cut[1] && cut[1].isEnabled(false) !== on) { cut[1].setEnabled(on); cut[0].setEnabled(!on); } }, head: h, top, kib, rope, cable, t: 0 };
  setTbm(root, 0, 0);
  return root;
}
// depth = how far the machine stands below its start; dt > 0 only while it is boring
export function setTbm(root, depth, dt) {
  const M = root.metadata;
  M.t += dt;
  M.top.position.y = depth;
  const low = KUEBEL.low + 0.45 - depth, { k, tilt } = kibbleAt(M.t, KUEBEL.top + 0.45 - low);
  M.kib.position.y = low + (KUEBEL.top + 0.45 - low) * k;
  M.kib.rotation.x = tilt * 1.9;
  span(M.rope, 4.78, M.kib.position.y);
  span(M.cable, 4.72, 2.85 - depth);
}
