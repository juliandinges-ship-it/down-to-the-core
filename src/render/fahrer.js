// The driver in the cab of the bucket-wheel excavator: the same worker model as the player (CC0), seated by bending its bones.
// Pose: forward kinematics in the model's own space (y up, facing +z, left hand = +x); no animation files needed.
import { M as mats, pbr } from './materials.js';
import { WorkwearPlugin } from '../player/skinned.js';

const V = () => BABYLON.Vector3, Q = () => BABYLON.Quaternion;
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, sub = (a, b) => a.map((x, i) => x - b[i]), add = (a, b) => a.map((x, i) => x + b[i]), mul = (a, k) => a.map((x) => x * k), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// quaternions as [x, y, z, w]
export const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qInv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qRot = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, mul(t, q[3])), cross(q, t)); };
export const qTo = (a, b) => { const d = dot(a, b); if (d < -0.9999) { const u = nrm(cross(Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], a)); return [...u, 0]; } const c = cross(a, b), q = [...c, 1 + d], l = Math.hypot(...q); return q.map((x) => x / l); };
const qAx = (u, w) => [...mul(u, Math.sin(w / 2)), Math.cos(w / 2)];
// elbow of a two-part arm reaching from s to t, bent towards `pole`
export function elbow(s, t, l1, l2, pole) { const d = sub(t, s), L = Math.min(Math.hypot(...d), (l1 + l2) * 0.995), u = nrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = nrm(sub(pole, mul(u, dot(pole, u)))); return add(add(s, mul(u, a)), mul(p, h)); }

export async function loadDriver(scene, seat, parent) {
  const res = await BABYLON.SceneLoader.ImportMeshAsync('', 'assets/character/', 'worker.gltf', scene), root = res.meshes[0];
  for (const a of res.animationGroups || []) a.stop();
  for (const m of res.meshes) { if (!m.getTotalVertices || !m.getTotalVertices()) continue; m.receiveShadows = false; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; if (m.material && /Superhero/.test(m.material.name)) { m.material.dttcWear = new WorkwearPlugin(m.material); m.material.maxSimultaneousLights = 8; } }
  const N = new Map(); for (const n of root.getDescendants(false)) if (!N.has(n.name)) N.set(n.name, n);
  const hold = new BABYLON.TransformNode('driver', scene); hold.parent = parent; root.parent = hold; // seat cushion = origin
  const q4 = (n) => { const q = n.rotationQuaternion; return q ? [q.x, q.y, q.z, q.w] : [0, 0, 0, 1]; }, setQ = (n, q) => { const l = Math.hypot(...q); n.rotationQuaternion = new (Q())(q[0] / l, q[1] / l, q[2] / l, q[3] / l); };
  const wq = (n) => (!n || n === root ? [0, 0, 0, 1] : qMul(wq(n.parent), q4(n))), wp = (n) => (!n || n === root ? [0, 0, 0] : add(wp(n.parent), qRot(wq(n.parent), [n.position.x, n.position.y, n.position.z])));
  const G = (k) => N.get(k), turn = (n, dq) => { const p = wq(n.parent); setQ(n, qMul(qInv(p), qMul(dq, qMul(p, q4(n))))); };
  const aim = (a, b, dir) => turn(G(a), qTo(nrm(sub(wp(G(b)), wp(G(a)))), nrm(dir)));
  // hips on the cushion, back upright with a slight lean back, legs bent, feet flat
  { const h = G('pelvis'), p = wp(h), want = [0, 0.1, -0.05], d = qRot(qInv(wq(h.parent)), sub(want, p)); h.position.addInPlace(new (V())(d[0], d[1], d[2])); }
  turn(G('spine_01'), qAx([1, 0, 0], -0.07)); turn(G('neck_01'), qAx([1, 0, 0], 0.1));
  for (const [s, k] of [['l', 1], ['r', -1]]) { aim('thigh_' + s, 'calf_' + s, [0.16 * k, -0.2, 0.95]); aim('calf_' + s, 'foot_' + s, [0.02 * k, -0.97, 0.16]); aim('foot_' + s, 'ball_' + s, [0.18 * k, -0.5, 0.95]); }
  const rest = {}, reach = { l: [0.35, 0.33, 0.31], r: [-0.35, 0.33, 0.31] }, hand = (s, t) => { // put a hand on its joystick
    const k = s === 'l' ? 1 : -1, U = G('upperarm_' + s), L = G('lowerarm_' + s), H = G('hand_' + s), len = (a, b) => Math.hypot(...sub(wp(a), wp(b))), S = wp(U), E = elbow(S, t, len(U, L), len(L, H), [0.7 * k, -1, -0.5]);
    aim('upperarm_' + s, 'lowerarm_' + s, sub(E, S)); aim('lowerarm_' + s, 'hand_' + s, sub(t, wp(L))); };
  for (const s of ['l', 'r']) { hand(s, reach[s]); const k = s === 'l' ? 1 : -1; aim('hand_' + s, 'middle_01_' + s, [-0.08 * k, -0.15, 1]); for (const f of ['index', 'middle', 'ring', 'pinky']) { aim(`${f}_01_${s}`, `${f}_02_${s}`, [-0.1 * k, -0.8, 0.6]); aim(`${f}_02_${s}`, `${f}_03_${s}`, [-0.25 * k, -0.9, -0.35]); aim(`${f}_03_${s}`, `${f}_04_leaf_${s}`, [-0.3 * k, 0.1, -0.95]); } }
  const arms = ['upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'neck_01', 'Head']; for (const n of arms) rest[n] = q4(G(n));
  // hard hat on the head (same shape as the player's)
  const hat = new BABYLON.TransformNode('driverHat', scene), m = mats(), add3 = (x) => { x.parent = hat; x.material = m.yellow; x.isPickable = false; return x; }, MB = BABYLON.MeshBuilder;
  const shell = add3(MB.CreateSphere('dHat', { diameter: 0.27, segments: 16, slice: 0.5 }, scene)); shell.scaling.set(0.93, 0.9, 1.06); const brim = add3(MB.CreateCylinder('dBrim', { diameter: 0.3, height: 0.012, tessellation: 28 }, scene)); brim.scaling.set(0.95, 1, 1.12); brim.position.set(0, -0.004, 0.022);
  hat.parent = hold;
  // work boots over the bare feet of the model: sole, toe cap, shaft
  const leather = pbr('driverBoot', { color: '#3a2a1c', roughness: 0.8 }), sole = pbr('driverSole', { color: '#151515', roughness: 0.95 });
  for (const s of ['l', 'r']) { const a = wp(G('foot_' + s)), b = wp(G('ball_' + s)), c = wp(G('calf_' + s)), f = nrm([b[0] - a[0], 0, b[2] - a[2]]), n = new BABYLON.TransformNode('driverBoot', scene); n.parent = hold; n.position.set(-a[0], a[1], a[2]); n.rotation.y = -Math.atan2(f[0], f[2]);
    const part = (x, mt, y, z) => { x.parent = n; x.material = mt; x.isPickable = false; x.position.set(0, y, z); return x; }, low = Math.min(b[1] - 0.035, a[1] - 0.085) - a[1];
    part(MB.CreateBox('dSole', { width: 0.108, height: 0.028, depth: 0.31 }, scene), sole, low + 0.012, 0.075); part(MB.CreateSphere('dToe', { diameter: 1, segments: 12 }, scene), leather, low + 0.05, 0.135).scaling.set(0.112, 0.115, 0.2); part(MB.CreateSphere('dHeel', { diameter: 1, segments: 12 }, scene), leather, low + 0.07, 0.03).scaling.set(0.112, 0.15, 0.23);
    const up = nrm(sub(c, a)), q = qTo([0, 1, 0], nrm([0, up[1], up[2]])), sh = part(MB.CreateCylinder('dShaft', { diameterTop: 0.135, diameterBottom: 0.112, height: 0.22, tessellation: 18 }, scene), leather, 0.09, -0.005); sh.rotationQuaternion = new (Q())(...q); }
  hold.position.set(seat.x, seat.y, seat.z);
  let t = Math.random() * 20, look = 0, seen = null; const placeHat = () => { const p = wp(G('Head')), q = wq(G('Head')), o = qRot(qMul(q, qInv(base)), [0, 0.125, 0.012]), y = look; hat.position.set(-(p[0] + o[0]), p[1] + o[1], p[2] + o[2]); hat.rotation.set(-0.08, -y, 0); }; const base = wq(G('Head')); // (the import mirrors x)
  const update = (dt, near, pose, run = 0) => { if (near !== seen) { seen = near; hold.setEnabled(near); } if (!near) return;
    t += dt; const sw = Math.sin(t * 0.9) * run, li = Math.sin(t * 0.63 + 1) * run; // works the joysticks, looks to the wheel and now and then aside
    for (const n of arms) setQ(G(n), rest[n]); hand('l', add(reach.l, [0.018 * sw, 0.004 * Math.sin(t * 1.4), 0.016 * li])); hand('r', add(reach.r, [0.016 * li, 0, 0.018 * Math.sin(t * 0.77) * run]));
    const aside = Math.sin(t * 0.21) > 0.82 ? 0.7 * Math.sign(Math.sin(t * 0.07)) : 0.06 * Math.sin(t * 0.5); look += (aside - look) * Math.min(1, dt * 2.5); turn(G('neck_01'), qAx([0, 1, 0], look * 0.4)); turn(G('Head'), qMul(qAx([0, 1, 0], look * 0.6), qAx([1, 0, 0], 0.12 + 0.02 * Math.sin(t * 0.8)))); placeHat(); };
  update(0.01, true);
  return { hold, update, dispose: () => { hold.dispose(false, false); for (const k of res.skeletons || []) k.dispose(); } };
}
