// 0.5.343: the lever of a switch: a stand on two long sleepers with a lamp box; the arrow on top turns towards the way that is set.
import { collector } from './bahnkit.js';
import { sradMats } from './srad.js';
import { pbr } from './materials.js';
import { addCaster } from './geo.js';
import { leverAt, pieceLen, pointAt } from '../game/rails.js';
let arrow = null;
const arrowMat = (scene) => (arrow && arrow.getScene() === scene ? arrow : (arrow = pbr('weichePfeil', { color: '#b9b4a4', roughness: 0.9 })));
const add = (scene, G, name, M, parent) => { for (const k in G.fam) { const g = G.fam[k], m = new BABYLON.Mesh(name + '_' + k, scene), v = new BABYLON.VertexData(); v.positions = g.p; v.normals = g.n; v.uvs = g.u; v.indices = g.i; v.colors = g.c; v.applyToMesh(m); m.parent = parent; m.material = M[k] || M.lack; m.receiveShadows = true; m.isPickable = false; addCaster(m); } };
const id = (q) => q, UP = (q) => [q[1], q[0], q[2]];
function build(scene, side) {
  const M = sradMats(scene), root = new BABYLON.TransformNode('weiche', scene), G = collector(), s = side;
  for (const z of [-0.14, 0.14]) G.box('dark', 1.1, 0.05, 0.09, -s * 0.33, 0.085, z, id, 0.008);          // carriers under the rails out to the lever
  G.box('dark', 0.34, 0.02, 0.44, 0, 0.12, 0, id, 0.006); G.box('grey', 0.2, 0.2, 0.26, 0, 0.23, 0, id, 0.02); // plate and housing
  G.cyl('dark', 0.045, 0.62, 0, 0.62, 0, id, 10, UP); G.box('red', 0.03, 0.46, 0.05, s * 0.13, 0.44, -0.02, id, 0.008, (q) => [q[0], q[1] * 0.92 - q[2] * 0.38, q[1] * 0.38 + q[2] * 0.92]); G.cyl('dark', 0.06, 0.14, s * 0.13, 0.66, 0.07, id, 10);
  G.box('steel', 0.6, 0.022, 0.05, -s * 0.42, 0.135, 0, id, 0.006);                                        // rod to the point
  add(scene, G, 'weiche', M, root);
  const head = new BABYLON.TransformNode('weicheKopf', scene); head.parent = root; head.position.y = 0.98;
  const H = collector(); H.box('dark', 0.2, 0.18, 0.2, 0, 0, 0, id, 0.02); H.box('dark', 0.3, 0.03, 0.56, 0, 0.105, 0, id, 0.01); add(scene, H, 'weicheKopf', M, head);
  // white arrow, seen from above and from both sides
  const P = [], I = [], N = [], shape = [[-0.045, -0.24], [0.045, -0.24], [0.045, 0.04], [0.12, 0.04], [0, 0.25], [-0.12, 0.04], [-0.045, 0.04]], fan = [[0, 1, 2], [0, 2, 6], [3, 4, 5]];
  const face = (f, n) => { const b = P.length / 3; for (const q of shape) { P.push(...f(q)); N.push(...n); } for (const t of fan) I.push(b + t[0], b + t[1], b + t[2], b + t[0], b + t[2], b + t[1]); };
  face(([x, z]) => [x, 0.124, z], [0, 1, 0]); for (const q of [-1, 1]) face(([x, z]) => [q * 0.104, x * 0.6, z * 0.36], [q, 0, 0]);
  const m = new BABYLON.Mesh('weichePfeil', scene), v = new BABYLON.VertexData(); v.positions = P; v.normals = N; v.indices = I; v.applyToMesh(m); m.parent = head; m.material = arrowMat(scene); m.isPickable = false; m.receiveShadows = true;
  return { root, head };
}
// heading of the arrow, seen from the toe: straight on, or to where the branch leads after 2.5 m
export function arrowYaw(net, sw) { const q = sw.alts[sw.i], pc = net.pcs[q.k], s = Math.min(2.5, pieceLen(pc.p)), P = pointAt(pc.p, q.e === 0 ? s : pieceLen(pc.p) - s), dx = P.x - sw.x, dz = P.z - sw.z, a = Math.atan2(dx, dz) - sw.yaw, r = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(r) < 0.03 ? 0 : Math.max(-1.2, Math.min(1.2, r * 2)); }
export function makeSwitchViews(scene) {
  const have = new Map();
  return { have, update(net, dt, px, py, pz) {
    const seen = new Set();
    for (const sw of (net && net.switches) || []) { const P = leverAt(sw), k = `${sw.x},${sw.y},${sw.z},${sw.yaw.toFixed(2)},${P.side}`; seen.add(k); let v = have.get(k);
      const yaw = arrowYaw(net, sw); if (!v) { v = build(scene, P.side); v.root.position.set(P.x, P.y, P.z); v.root.rotation.y = sw.yaw; v.a = yaw; have.set(k, v); }
      const d = Math.hypot(P.x - px, P.y - py, P.z - pz) < 60; if (v.on !== d) { v.on = d; v.root.setEnabled(d); }
      v.a += (yaw - v.a) * Math.min(1, dt * 9); v.head.rotation.y = v.a; }
    for (const [k, v] of have) if (!seen.has(k)) { v.root.dispose(false, false); have.delete(k); }
  } };
}
