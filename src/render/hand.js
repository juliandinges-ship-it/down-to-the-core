// First-person hands (0.5.264): a real hand with fingers, taken from the player figure (Quaternius, CC0) and dressed in a mechanic's glove.
// Two fixed shapes: 'griff' (closed around a handle) and 'locker' (relaxed). Made by tools/hand/baue.py. Hand space as in glove.js:
// +z = wrist → knuckles, +y = back of the hand, x = right; right hand, the left one is mirrored.
export const HAND = { scale: 1.06, thick: 0.0028, hold: [0, -0.036, 0.033], wrist: [0.002, 0.002, -0.066] }; // hold = middle of the handle in the closed hand
export function readHand(buf) {
  const h = new Uint32Array(buf, 0, 3); if (h[0] !== 0x4448) throw new Error('hand.bin');
  const nv = h[1], ni = h[2]; let o = 12;
  const take = (T, n, s) => { const a = new T(buf, o, n), r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = a[i] * s; o += n * 2; return r; };
  const poses = {}; for (const k of ['griff', 'locker']) { const p = take(Int16Array, nv * 3, 0.25 / 32767), n = take(Int16Array, nv * 3, 1 / 32767); poses[k] = { p, n }; }
  const uvs = take(Uint16Array, nv * 2, 1 / 65535); return { nv, poses, uvs, indices: Array.from(new Uint16Array(buf, o, ni)) };
}
// points of one hand: inflated by the thickness of the glove, mirrored for the left side
export function handShape(H, pose, side) {
  const P = H.poses[pose], n = P.p.length, p = new Float32Array(n), q = new Float32Array(n);
  for (let i = 0; i < n; i++) { const s = i % 3 === 0 ? side : 1; q[i] = P.n[i] * s; p[i] = (P.p[i] + P.n[i] * HAND.thick) * s; }
  return { positions: p, normals: q, uvs: H.uvs, indices: side > 0 ? H.indices.slice() : H.indices.map((_, i, a) => a[i - (i % 3) + [0, 2, 1][i % 3]]) };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, less = (a, b, k) => a.map((v, i) => v - b[i] * k);
// axes of the hand. f = direction of the forearm, axis = direction of the handle towards the forefinger (null = nothing held), roll = 0 … 1 palm turned up
export function handAxes(f, side, axis, roll = 0) {
  if (axis) {
    const x = norm(axis).map((v) => -v * side); let z = less(f, x, dot(f, x)); if (Math.hypot(...z) < 0.05) z = less([0, 1, 0], x, x[1]);
    z = norm(z); return { x, y: cross(z, x), z };
  }
  const z = norm([f[0], f[1] + 0.12, f[2]]), a = 0.34 + roll * 2.5, u = [Math.sin(a) * side, Math.cos(a), 0], y = norm(less(u, z, dot(u, z)));
  return { x: cross(y, z), y, z };
}
export const turn = (A, v) => [0, 1, 2].map((i) => A.x[i] * v[0] + A.y[i] * v[1] + A.z[i] * v[2]);

let data = null, mats = null;
export const hasHands = () => !!data;
export async function loadHands(scene) {
  data = null; // (a new world has new materials; should loading fail, the simple gloves are used)
  const r = await fetch('assets/hands/hand.bin'); if (!r.ok) throw new Error('hand.bin ' + r.status);
  data = readHand(await r.arrayBuffer());
  const mat = (name, file, rough, bump) => { const m = new BABYLON.PBRMaterial(name, scene); m.metallic = 0; m.roughness = rough; m.albedoTexture = new BABYLON.Texture(`assets/hands/${file}.jpg`, scene); m.bumpTexture = new BABYLON.Texture(`assets/hands/${file}_n.jpg`, scene); m.bumpTexture.level = bump; m.maxSimultaneousLights = 8; return m; };
  const g = mat('handGlove', 'handschuh', 0.68, 1), s = mat('handSleeve', 'aermel', 0.92, 1), c = new BABYLON.PBRMaterial('handCuff', scene); g.backFaceCulling = false; c.metallic = 0; c.roughness = 0.88; c.backFaceCulling = false; c.maxSimultaneousLights = 8;
  mats = { glove: g, sleeve: s, cuff: c };
}
const mesh = (scene, name, d, mat) => { const m = new BABYLON.Mesh(name, scene), v = new BABYLON.VertexData(); Object.assign(v, d); v.applyToMesh(m); m.material = mat; return m; };
// tube along z (rings = [z, radius, colour]) for the cuff
export function cuffShape() {
  const dark = [0.019, 0.022, 0.026], orange = [0.604, 0.144, 0.007], grey = [0.045, 0.055, 0.066], R = [[-0.06, 0.0405, grey]], N = 32, d = { positions: [], colors: [], indices: [], normals: [] };
  for (let i = 0; i <= 16; i++) { const t = i / 16, band = t > 0.45 && t < 0.72; R.push([-0.062 + t * 0.082, 0.0465 - 0.011 * t + (band ? 0.0018 : 0) - (i === 0 || i === 16 ? 0.0012 : 0), band ? orange : dark]); }
  for (const [z, r, c] of R) for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2; d.positions.push(Math.cos(a) * r, Math.sin(a) * r * 0.93, z); d.normals.push(Math.cos(a), Math.sin(a), 0); d.colors.push(...c, 1); }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; d.indices.push(a, a + 1, b, b, a + 1, b + 1); }
  return d;
}
// sleeve: like a cylinder of height 1 along y (it is stretched between two joints), with creases that run around the arm
export function sleeveShape(d, seed = 1) {
  const N = 28, M = 26, o = { positions: [], normals: [], uvs: [], indices: [] };
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) {
    const t = i / M, a = j / N * Math.PI * 2, crease = Math.sin(t * 31 + Math.sin(a + seed) * 1.7) * 0.5 + Math.sin(t * 17 + Math.sin(a * 2 + seed * 2) * 1.1) * 0.5;
    const r = d / 2 * (1 - 0.15 * t) + crease * 0.0017 * Math.sin(Math.PI * Math.min(1, t * 1.05)); o.positions.push(Math.cos(a) * r, t - 0.5, Math.sin(a) * r); o.normals.push(Math.cos(a), 0, Math.sin(a)); o.uvs.push(j / N, t * 1.6);
  }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; o.indices.push(a, a + 1, b, b, a + 1, b + 1); }
  return o;
}
export const buildSleeve = (scene, name, d, seed) => mesh(scene, name, sleeveShape(d, seed), mats.sleeve);
// one gloved hand: node with both shapes, the cuff hangs on the arm (it follows the forearm, the hand bends at the wrist)
export function buildHand(scene, side, handNode, armNode, onMesh) {
  const root = new BABYLON.TransformNode('hand' + (side > 0 ? 'R' : 'L'), scene); root.parent = handNode; root.scaling.setAll(HAND.scale);
  const o = { side, root }; for (const k of ['griff', 'locker']) { const m = mesh(scene, 'hand_' + k, handShape(data, k, side), mats.glove); m.parent = root; onMesh(m); o[k] = m; }
  o.cuff = mesh(scene, 'handCuff', cuffShape(), mats.cuff); o.cuff.parent = armNode; o.cuff.scaling.setAll(HAND.scale); onMesh(o.cuff); return o;
}
// places the hand at the hand node and the cuff at the wrist; returns the wrist (arm space)
export function placeHand(o, at, f, axis, roll) {
  const A = handAxes(f, o.side, axis, roll), s = HAND.scale, V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]);
  o.griff.setEnabled(!!axis); o.locker.setEnabled(!axis);
  o.root.rotationQuaternion = BABYLON.Quaternion.RotationQuaternionFromAxis(V(A.x), V(A.y), V(A.z));
  const p = turn(A, axis ? [HAND.hold[0] * o.side, HAND.hold[1], HAND.hold[2]] : [0, 0, 0.02]).map((v) => -v * s); o.root.position.set(p[0], p[1], p[2]);
  const w = turn(A, [HAND.wrist[0] * o.side, HAND.wrist[1], HAND.wrist[2]]); return at.map((v, i) => v + p[i] + w[i] * s);
}
export function placeCuff(o, wrist, dir) {
  const z = norm(dir), x = norm(cross([0, 1, 0], z)), y = cross(z, x), V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]);
  o.cuff.position.set(wrist[0], wrist[1], wrist[2]); o.cuff.rotationQuaternion = BABYLON.Quaternion.RotationQuaternionFromAxis(V(x), V(y), V(z));
}
// the same hands on the player figure (seen while pushing a wheelbarrow and in the shoulder view). handNode: forearm along -y, front = +z
export function buildFigureHand(scene, side, handNode, onMesh) {
  const o = buildHand(scene, side, handNode, handNode, onMesh), f = [0, -1, 0], A = handAxes(f, side, [0, 0, 1]), V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]), s = HAND.scale;
  o.root.rotationQuaternion = BABYLON.Quaternion.RotationQuaternionFromAxis(V(A.x), V(A.y), V(A.z));
  // closed: the handle runs through the hand node; open: the hand hangs from the same wrist
  const p = turn(A, [HAND.hold[0] * side, HAND.hold[1], HAND.hold[2]]).map((v) => -v * s); o.root.position.set(p[0], p[1], p[2]);
  placeCuff(o, turn(A, [HAND.wrist[0] * side, HAND.wrist[1], HAND.wrist[2]]).map((v, i) => p[i] + v * s), f);
  o.close = (on) => { if (o.closed === on) return; o.closed = on; o.griff.setEnabled(on); o.locker.setEnabled(!on); }; o.close(false); return o;
}
