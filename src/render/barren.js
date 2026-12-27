// Metal bars (0.5.292): cast ingots with sloping sides. Loose in heaps, barrows, buckets, carts and on belts; in order on pallets.
import { pbr, M } from './materials.js';
import { BAR } from '../game/haufen.js';
export const isBar = (m) => !!m && m.endsWith('barren');
// colour (as polished metal reflects) and roughness
const LOOK = { eisenbarren: ['#8b8d91', 0.6], kupferbarren: ['#c9724c', 0.5], zinnbarren: ['#c6cacd', 0.52], bleibarren: ['#6f7680', 0.66], zinkbarren: ['#a7b4bd', 0.56], nickelbarren: ['#b9b39f', 0.5], silberbarren: ['#dfe2e6', 0.42], goldbarren: ['#eab03a', 0.44], platinbarren: ['#cfd2d6', 0.46] };
const mats = {}; let owner = null;
export function barMat(m) {
  const k = LOOK[m] ? m : 'eisenbarren', sc = M().steel && M().steel.getScene ? M().steel.getScene() : null; if (owner !== sc) { owner = sc; for (const q in mats) delete mats[q]; }
  if (!mats[k]) { mats[k] = pbr('barren_' + k, { color: LOOK[k][0], metallic: 0.92, roughness: LOOK[k][1] }); mats[k].barren = k; mats[k].directIntensity = 0.3; /* cast metal: the low sun must not make the flat tops glow */ }
  return mats[k];
}
// the dark inside of a heap of bars, seen between them
let dark = null;
export function barCoreMat() { const sc = M().steel.getScene ? M().steel.getScene() : null; if (!dark || dark.sc !== sc) dark = { sc, m: pbr('barrenKern', { color: '#2b2c2e', roughness: 1 }) }; return dark.m; }
// ingot, long axis = x, origin = middle of the bottom
const RINGS = [[0.119, 0.037, 0], [0.125, 0.043, 0.007], [0.113, 0.033, 0.049], [0.106, 0.026, BAR.h]];
export function ingot() {
  const pos = [], nor = [], ind = [], P = ([x, z, y]) => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
  const quad = (a, b, c, d) => { const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]); let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...N) || 1, m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4 - (i === 1 ? BAR.h / 2 : 0)), out = N[0] * m[0] + N[1] * m[1] + N[2] * m[2] > 0; N = N.map((v) => v / l * (out ? 1 : -1));
    const n = pos.length / 3; for (const q of [a, b, c, d]) { pos.push(...q); nor.push(...N); } ind.push(...(out ? [n, n + 2, n + 1, n, n + 3, n + 2] : [n, n + 1, n + 2, n, n + 2, n + 3])); };
  const R = RINGS.map(P); quad(...R[0]); quad(...R[3]); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) quad(R[i][k], R[i][(k + 1) % 4], R[i + 1][(k + 1) % 4], R[i + 1][k]);
  return { positions: pos, normals: nor, indices: ind };
}
export function meshOf(scene, name, g) { const m = new BABYLON.Mesh(name, scene), v = new BABYLON.VertexData(); v.positions = g.positions; v.normals = g.normals; v.indices = g.indices; if (g.uvs) v.uvs = g.uvs; v.applyToMesh(m); m.isPickable = false; m.receiveShadows = true; return m; }
export const ingotMesh = (scene, name) => meshOf(scene, name, ingot());
// many ingots in one geometry: list of { x, y, z, yaw, tilt (about the short axis) }
export function ingots(list) {
  const I = ingot(), pos = [], nor = [], ind = [];
  for (const b of list) { const n = pos.length / 3, c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), ct = Math.cos(b.tilt || 0), st = Math.sin(b.tilt || 0);
    const T = (x, y, z) => { const x1 = x * ct - y * st, y1 = x * st + y * ct; return [x1 * c + z * s, y1, -x1 * s + z * c]; };
    for (let i = 0; i < I.positions.length; i += 3) { const p = T(I.positions[i], I.positions[i + 1], I.positions[i + 2]); pos.push(p[0] + b.x, p[1] + b.y, p[2] + b.z); nor.push(...T(I.normals[i], I.normals[i + 1], I.normals[i + 2])); }
    for (const i of I.indices) ind.push(n + i); }
  return { positions: pos, normals: nor, indices: ind };
}
const rnd = (a, b) => { const v = Math.sin((a + 1) * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };
// bars lying across each other in a tub: wide(y) / long(y) = half size at height y (above its floor), h = height when full
export function tubBars(f, h, wide, long) {
  const out = [], layers = []; let total = 0;
  for (let k = 0; total < 400 && k * BAR.h < Math.max(0.01, h); k++) { const y = k * BAR.h, w = wide(y), l = long(y), row = [];
    const across = k % 2 === 1 && w > 0.17, A = across ? w : l, B = across ? l : w, na = Math.max(1, Math.floor((2 * A + 0.02) / 0.27)), nb = Math.max(1, Math.floor((2 * B + 0.01) / 0.105));
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const a = (i + 0.5 - na / 2) * 0.27, b = (j + 0.5 - nb / 2) * 0.105, q = row.length + k * 50; row.push({ x: (across ? a : b) + (rnd(q, 1) - 0.5) * 0.012, z: (across ? b : a) + (rnd(q, 2) - 0.5) * 0.02, y, yaw: (across ? 0 : Math.PI / 2) + (rnd(q, 3) - 0.5) * 0.3, tilt: (rnd(q, 4) - 0.5) * 0.08, o: rnd(q, 5) }); }
    row.sort((u, v) => u.o - v.o); layers.push(row); total += row.length; }
  const n = Math.max(1, Math.ceil(total * Math.min(1, f))); for (const r of layers) for (const b of r) if (out.length < n) out.push(b);
  const top = out[out.length - 1]; if (top && out.length > 2) { top.yaw += 0.7; top.tilt = 0.12; top.y += 0.012; } // the last one was thrown on
  return out;
}
// bars standing in a bucket, leaning on the rim. r = radius at the floor, h = height of the bucket
export function bucketBars(f, r, h) {
  const n = Math.max(1, Math.round(7 * Math.min(1, f))), out = [], a0 = 0.4;
  for (let i = 0; i < n; i++) { const a = a0 + i * 2.39996, d = i ? r * 0.55 : 0; out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.125 + Math.min(0, h - 0.24), yaw: -a, tilt: Math.PI / 2 - 0.16 - rnd(i, 1) * 0.1 }); }
  return out;
}
// show bars instead of the heap in a barrow / bucket model; make(f) → list. Rebuilt only when the number changes.
export function barFill(model, f, mat, make) {
  const on = !!(mat && mat.barren) && f > 0.001; if (!on) { if (model.bars) model.bars.isVisible = false; return false; }
  const list = make(f), key = list.length + ':' + Math.round((list[0] ? list[0].y : 0) * 1000);
  if (!model.bars || model.barKey !== key) { const was = model.bars; model.bars = meshOf(model.fill.getScene(), 'barrowFillBars', ingots(list)); model.bars.parent = model.fill.parent; model.bars.renderingGroupId = model.fill.renderingGroupId; model.bars.layerMask = model.fill.layerMask; model.barKey = key; if (was) was.dispose(); }
  if (model.bars.material !== mat) model.bars.material = mat; model.bars.isVisible = true; model.fill.isVisible = false; return true;
}
// EUR pallet 1.2 × 0.8 × 0.144 m: boards, blocks and runners
export function palletMesh(scene) {
  const B = BABYLON.MeshBuilder, parts = [], b = (w, h, d, x, y, z) => { const m = B.CreateBox('palB', { width: w, height: h, depth: d }, scene); m.position.set(x, y, z); parts.push(m); };
  for (const [z, d] of [[-0.3275, 0.145], [-0.164, 0.1], [0, 0.145], [0.164, 0.1], [0.3275, 0.145]]) b(1.2, 0.022, d, 0, 0.133, z);
  for (const x of [-0.5275, 0, 0.5275]) { b(0.145, 0.022, 0.8, x, 0.111, 0); for (const z of [-0.35, 0, 0.35]) b(0.145, 0.078, 0.1, x, 0.061, z); }
  for (const z of [-0.35, 0, 0.35]) b(1.2, 0.022, 0.1, 0, 0.011, z);
  const m = B.CreateBox && BABYLON.Mesh.MergeMeshes(parts, true, true); m.name = 'heapPallet'; m.isPickable = false; m.receiveShadows = true; m.material = M().wood; return m;
}
