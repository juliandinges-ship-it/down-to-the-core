// First-person view: arms, hands and the held tool / bucket in front of the camera.
// Drawn in rendering group 1 with its own depth buffer, so it never sinks into walls.
// Pure pose maths (vmPose) is separate from the meshes so it can be tested without a renderer.
import { lumpMat } from '../render/brocken.js';
import { buildTool, buildBucket, setBucketFill } from '../render/models.js';
import { LEFT, AIM } from '../render/elektro.js';
import { M, pbr } from '../render/materials.js';
import { buildGlove, gloveMaterials } from '../render/glove.js';
import { removeCaster } from '../render/geo.js';
import { hasHands, buildHand, buildSleeve, placeHand, placeCuff } from '../render/hand.js';

export const VM_GROUP = 1;
const LONG = ['schaufel', 'spaten'];
const PICK = ['spitzhacke', 'spitzhacke_plus'];
const POWER = ['presslufthammer', 'bohrmaschine', 'bohrer_profi', 'bohrer_industrie', 'thermobohrer', 'sauger', 'sauger_industrie'];
const SMALL = ['loeffel', 'kinderschaufel', 'gartenschaufel'];
export function toolKind(id) {
  if (!id || id === 'haende') return 'hands';
  if (LONG.includes(id)) return 'shovel';
  if (PICK.includes(id)) return 'pick';
  if (POWER.includes(id)) return id === 'presslufthammer' ? 'hammer' : 'drill';
  return 'small';
}
// load on the blade during a shovel stroke: 0 = empty … 1 = full heap (fills at the end of the thrust, is tipped out at the end of the lift)
export function shovelLoad(t, kind = 'shovel') {
  if (t < 0) return 0;
  if (kind === 'small' || kind === 'hands') return seg(t, 0.3, 0.42) * (1 - seg(t, 0.62, 0.78)); // scooped, carried up, tipped out
  return seg(t, 0.3, 0.46) * (1 - seg(t, 0.66, 0.8));
}
// blade centre and size (x, y, z, width, height) in tool space for the tools that carry a visible load
const BLADE = { loeffel: [0, -0.095, 0.003, 0.038, 0.05], kinderschaufel: [0, -0.37, 0, 0.12, 0.14], schaufel: [0, -1.1, -0.03, 0.25, 0.28], spaten: [0, -0.9, -0.026, 0.17, 0.28], gartenschaufel: [0, -0.18, -0.008, 0.078, 0.13] }; // (0.5.264: measured on the models, the load used to float above the blade)
export const GLOVE_SCALE = 1.25; // glove size in first person (the sleeve is 9 cm thick)
export const HAND_FWD = 0.24; // extra forward distance of both hands (m)
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (k) => k * k * (3 - 2 * k);
const seg = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

// Pose of both hands and the tool in camera space (x right, y up, z forward), radians for the tool tilt.
// st: { kind, dig (0..1 or -1), phase, walk (0..1), sprint, time, climbing, crouch, bucket, landing }
export function vmPose(st) {
  const k = st.kind;
  // rest pose per kind
  const P = {
    R: { x: 0.25, y: -0.25, z: 0.46 }, L: { x: -0.25, y: -0.27, z: 0.46 },
    rx: -1.2, rz: -0.25, ry: 0, twoHand: false, showTool: k !== 'hands', bucket: !!st.bucket,
  };
  if (k === 'shovel') { P.rx = -1.15; P.rz = -0.45; P.twoHand = true; }
  if (k === 'pick') { P.rx = -1.42; P.rz = -0.4; P.R = { x: 0.25, y: -0.25, z: 0.4 }; P.twoHand = true; }
  if (k === 'hammer') { P.R = { x: 0.03 + (st.half || 0.17), y: -0.2, z: 0.42 }; P.rx = -1.05; P.rz = 0; P.twoHand = true; }
  if (k === 'drill') { P.R = { x: 0.03 + (st.half || 0.14), y: -0.2, z: 0.42 }; P.rx = -1.45; P.rz = 0; P.twoHand = true; }
  // machines with a D-handle and a side handle (0.5.295): held at the lower right, the tip points at what you aim at
  if (st.arm) { P.R = { x: 0.27, y: -0.29, z: 0.28 }; P.rx = -1.84 + (st.aim || 0); P.ry = -0.27; P.rz = 0; }
  if (k === 'small') { P.rx = -1.05; P.rz = -0.75; } // (pointing inwards, so it shows beside the fist)
  if (k === 'hands') { P.R = { x: 0.21, y: -0.21, z: 0.46 }; P.L = { x: -0.21, y: -0.22, z: 0.46 }; }
  // walking bob (figure-eight), a bit stronger when sprinting; tiny breathing when standing
  const w = Math.min(1, st.walk || 0) * (st.sprint ? 1.4 : 1);
  const bx = Math.sin(st.phase) * 0.014 * w, by = -Math.abs(Math.cos(st.phase)) * 0.02 * w + Math.sin(st.time * 1.6) * 0.004;
  for (const h of [P.R, P.L]) { h.x += bx; h.y += by; }
  if (st.landing) { P.R.y -= st.landing * 0.06; P.L.y -= st.landing * 0.06; }
  P.R.z += HAND_FWD; P.L.z += HAND_FWD; // hands further out in front of the camera (0.5.93)
  // digging
  const t = st.dig;
  if (t >= 0) {
    if (k === 'hands' || k === 'small') {
      // reach forward-down, scoop, bring it up
      const down = seg(t, 0, 0.4) * (1 - seg(t, 0.55, 1)), up = seg(t, 0.4, 0.7) * (1 - seg(t, 0.7, 1));
      const tipS = seg(t, 0.62, 0.76) * (1 - seg(t, 0.8, 1)); // tip it out over the container
      const carry = seg(t, 0.42, 0.6) * (1 - seg(t, 0.8, 0.95)); // the full hand/spoon is lifted into view
      P.R.y += -0.16 * down + 0.06 * up + 0.14 * carry; P.R.z += 0.2 * down + 0.08 * tipS; P.rx += 0.5 * down - 0.4 * up + 0.55 * tipS;
      if (k === 'hands') { P.L.y += -0.16 * down + 0.06 * up + 0.14 * carry; P.L.z += 0.2 * down + 0.08 * tipS; }
    } else if (k === 'shovel') {
      // aim → thrust into the ground → lever and raise the blade level so the load shows → tip it forward (into the barrow) → back
      const aim = seg(t, 0, 0.2), thrust = seg(t, 0.2, 0.4), lift = seg(t, 0.42, 0.64), tip = seg(t, 0.66, 0.8), back = seg(t, 0.82, 1);
      let z = lerp(0, -0.05, aim); z = lerp(z, 0.28, thrust); z = lerp(z, 0.12, lift); z = lerp(z, 0.2, tip); z = lerp(z, 0, back);
      let y = lerp(0, 0.04, aim); y = lerp(y, -0.14, thrust); y = lerp(y, 0.26, lift); y = lerp(y, 0.2, tip); y = lerp(y, 0, back);
      let r = lerp(0, 0.1, aim); r = lerp(r, -0.15, thrust); r = lerp(r, -0.3, lift); r = lerp(r, 0.35, tip); r = lerp(r, 0, back);
      P.R.z += z; P.R.y += y; P.rx += r;
    } else if (k === 'pick') {
      // wind up over the shoulder, strike down
      const up = seg(t, 0, 0.42), hit = seg(t, 0.42, 0.55), back = seg(t, 0.7, 1);
      let r = lerp(0, -1.75, up); r = lerp(r, 0.14, hit); r = lerp(r, 0, back);   // (0.5.295: over the shoulder; it used to swing up from below)
      let y = lerp(0, 0.2, up); y = lerp(y, -0.02, hit); y = lerp(y, 0, back);
      let z = lerp(0, -0.12, up); z = lerp(z, 0.12, hit); z = lerp(z, 0, back);
      P.rx += r; P.R.y += y; P.R.z += z;
    } else {
      // power tools: lean in, the tool rattles while it runs
      const on = st.arm ? 0 : Math.min(1, t * 6) * Math.min(1, (1 - t) * 6);
      const jit = Math.sin(t * 160) * 0.006 * on, jit2 = Math.cos(t * 210) * 0.005 * on;
      P.R.z += 0.1 * on; P.R.y -= 0.04 * on; P.R.x += jit; P.R.y += jit2; P.rx += jit * 3;
    }
  }
  // the new machines keep running from stroke to stroke: leaned in, shaking, and they settle when you let go
  if (st.arm && st.run > 0.001) {
    const on = st.run, w = st.time * 6.2832, r = k === 'hammer' ? 1 : 0.45;
    P.R.z += 0.07 * on; P.R.y -= 0.015 * on; P.rx += 0.03 * on;
    P.R.x += Math.sin(w * 11.3) * 0.004 * on * r; P.R.y += Math.sin(w * 14.1 + 1) * 0.004 * on * r; P.R.z += Math.sin(w * 17.7) * 0.007 * on * r; P.rx += Math.sin(w * 12.7 + 2) * 0.008 * on * r;
  }
  // climbing a ladder: tool away, hands reach for the rungs alternately
  if (st.climbing) {
    const c = Math.sin(st.phase * 1.2);
    P.showTool = false; P.twoHand = false; P.bucket = false;
    P.R = { x: 0.22, y: -0.05 + c * 0.12, z: 0.42 + HAND_FWD }; P.L = { x: -0.22, y: -0.05 - c * 0.12, z: 0.42 + HAND_FWD };
  }
  // a bucket hangs in the left hand (unless that hand is on the tool)
  if (P.bucket && P.twoHand) P.bucket = false;
  if (P.bucket) { P.L = { x: -0.3 + bx, y: -0.14 + by, z: 0.52 + HAND_FWD }; } // raised a little so the bucket shows at the bottom left
  return P;
}

// where the second hand grips a two-handed tool (in tool space: grip at 0, tool extends along -y)
const SECOND = { shovel: [0, -0.42, 0], pick: [0, -0.32, 0] };
// T-handles: distance of each hand from the middle, always beside the motor (its size differs), and height of the bar
export const HALF = { presslufthammer: 0.17, bohrmaschine: 0.14, bohrer_profi: 0.17, bohrer_industrie: 0.21, thermobohrer: 0.23, sauger: 0.14, sauger_industrie: 0.185 };
// the right hand is on the right end of the bar, the left one on the other (0.5.264: both were on the same end)
export const toolOfs = (id) => (LEFT[id] ? null : HALF[id] ? [-HALF[id], id === 'presslufthammer' ? 0 : -0.02, 0] : id === 'loeffel' ? [0, -0.065, 0] : id === 'gartenschaufel' ? [0, -0.035, 0] : null);
export const secondGrip = (id) => (LEFT[id] ? LEFT[id] : HALF[id] ? [-HALF[id], id === 'presslufthammer' ? 0 : 0.02, 0] : SECOND[toolKind(id)]);
// direction of the handle in tool space, towards the forefinger: along the shaft, or across for the T-handles (right hand, left hand)
export const HANDLE = { hammer: [[-1, 0, 0], [1, 0, 0]], drill: [[-1, 0, 0], [1, 0, 0]] }, SHAFT = [[0, -1, 0], [0, -1, 0]], ARM = [[0, 0, 1], [1, 0, 0]];   // ARM: D-handle upright, side handle across

// direction of the forearm (elbow → hand), normalised – the glove looks along it (testable without a renderer)
export function gloveDir(E, H) {
  const d = [H.x - E.x, H.y - E.y, H.z - E.z], l = Math.hypot(d[0], d[1], d[2]) || 1;
  return d.map((v) => v / l);
}

export class ViewModel {
  constructor(scene, cam) {
    this.scene = scene; this.cam = cam;
    scene.setRenderingAutoClearDepthStencil(VM_GROUP, true, true, false);
    const m = M();
    this.root = new BABYLON.TransformNode('vm', scene); this.root.parent = cam;
    const node = (n, p) => { const x = new BABYLON.TransformNode(n, scene); x.parent = p; return x; };
    this.hR = node('vmHandR', this.root); this.hL = node('vmHandL', this.root);
    this.grip = node('vmGrip', this.hR); // tool holder (tilted)
    // leather work gloves (0.5.105, replace the bare sphere hands); they turn with the forearm every frame
    const gm = gloveMaterials(pbr), real = hasHands(); // (the simple gloves are only the fallback when assets/hands could not be loaded)
    this.gloveR = buildGlove(scene, this.hR, 1, gm, (ms) => this.flag(ms));
    this.gloveL = buildGlove(scene, this.hL, -1, gm, (ms) => this.flag(ms));
    if (real) { this.gloveR.setEnabled(false); this.gloveL.setEnabled(false); this.handR = buildHand(scene, 1, this.hR, this.root, (ms) => this.flag(ms)); this.handL = buildHand(scene, -1, this.hL, this.root, (ms) => this.flag(ms)); }
    // heap of dirt cupped in the bare hands (only shown while digging with them)
    this.handLoad = BABYLON.MeshBuilder.CreateSphere('vmHandLoad', { diameter: 1, segments: 8 }, scene);
    this.handLoad.material = lumpMat('erde'); this.handLoad.parent = this.hR; this.handLoad.isVisible = false; this.flag(this.handLoad);
    this.gloveR.scaling.setAll(GLOVE_SCALE); this.gloveL.scaling.setAll(GLOVE_SCALE);
    // arms: long work-shirt sleeves from the shoulder to the wrist (the glove cuff covers the end) – stretched every frame
    const limb = (n, d, mat) => this.prep(BABYLON.MeshBuilder.CreateCylinder(n, { height: 1, diameterTop: d * 0.85, diameterBottom: d, tessellation: 12 }, scene), mat, this.root);
    const arm = (s, seed) => (real ? [['vmSleeve', 0.12], ['vmFore', 0.092]].map(([n, d], i) => { const x = buildSleeve(scene, n + s, d, seed + i); x.parent = this.root; this.flag(x); return x; }) : [limb('vmSleeve' + s, 0.12, m.shirt), limb('vmFore' + s, 0.092, m.shirt)]);
    this.armR = arm('R', 1); this.armL = arm('L', 4);
    this.toolId = null; this.tool = null; this.bucketId = null; this.bucket = null;
    this.enabled = true;
  }
  prep(mesh, mat, parent) {
    mesh.material = mat; mesh.parent = parent; this.flag(mesh); return mesh;
  }
  flag(mesh) {
    mesh.renderingGroupId = VM_GROUP; mesh.isPickable = false; mesh.receiveShadows = false; mesh.alwaysSelectAsActiveMesh = true;
    removeCaster(mesh);
  }
  setTool(id) {
    if (this.toolId === id) return;
    if (this.tool) this.tool.dispose();
    this.tool = null; this.toolId = id; this.load = null;
    if (!id || id === 'haende') return;
    this.tool = buildTool(id, this.scene, 'vmTool');
    this.tool.parent = this.grip;
    const o = toolOfs(id); if (o) this.tool.position.set(o[0], o[1], o[2]);
    for (const ms of this.tool.getChildMeshes(false)) this.flag(ms);
    // heap of dirt on the blade (flattened sphere, tinted by what was dug)
    this.load = null;
    const B = BLADE[id];
    if (B) {
      const m = BABYLON.MeshBuilder.CreateSphere('vmLoad', { diameter: 1, segments: 8 }, this.scene);
      m.material = lumpMat('erde');
      m.parent = this.tool; m.isVisible = false; this.flag(m); this.load = { mesh: m, blade: B };
    }
  }
  // material and size (0..1) of what the next stroke carries
  setLoad(mat, frac) { this.loadOf = mat; this.loadFrac = Math.max(0.2, Math.min(1, frac)); }
  setBucket(id, isBarrow) {
    const want = id && id !== 'haende' && !isBarrow ? id : null;
    if (this.bucketId === want) return;
    if (this.bucket) this.bucket.root.dispose();
    this.bucket = null; this.bucketId = want;
    if (!want) return;
    this.bucket = buildBucket(this.scene, want === 'eimer_gross');
    this.bucket.root.parent = this.hL; this.bucket.root.position.set(0, -0.02, 0); this.bucket.root.scaling.setAll(0.85);
    for (const ms of this.bucket.root.getChildMeshes(false)) this.flag(ms);
  }
  updateBucket(fill, mat) { if (this.bucket) setBucketFill(this.bucket, fill, mat); for (const ms of this.bucket ? this.bucket.root.getChildMeshes(false) : []) if (ms.renderingGroupId !== VM_GROUP) this.flag(ms); }
  setEnabled(on) { if (this.enabled === on) return; this.enabled = on; this.root.setEnabled(on); }
  // stretch a cylinder (height 1 along y) between a and b
  stretch(mesh, a, b) {
    const d = b.subtract(a), len = Math.hypot(d.x, d.y, d.z);
    mesh.position.copyFrom(a.add(b).scale(0.5));
    mesh.scaling.y = Math.max(0.01, len);
    // rotate +y onto the direction: axis = y × n = (n.z, 0, -n.x), angle from n.y
    const nx = d.x / (len || 1), ny = d.y / (len || 1), nz = d.z / (len || 1), s = Math.hypot(nz, nx);
    mesh.rotationQuaternion = s < 1e-5 ? BABYLON.Quaternion.Identity() : BABYLON.Quaternion.RotationAxis(new BABYLON.Vector3(nz / s, 0, -nx / s), Math.atan2(s, ny));
  }
  update(st) {
    if (!this.enabled) return;
    // how much the machine runs (0 … 1): stays on between two strokes, runs down after the last one
    this.runT = st.dig >= 0 ? 0.14 : (this.runT || 0) - st.dt; this.run = lerp(this.run || 0, this.runT > 0 ? 1 : 0, Math.min(1, st.dt / (this.runT > 0 ? 0.07 : 0.16))); if (this.run < 0.004) this.run = 0;
    const P = vmPose({ ...st, kind: toolKind(this.toolId), bucket: !!this.bucket, half: HALF[this.toolId], arm: !!LEFT[this.toolId], aim: AIM[this.toolId], run: this.run });
    const k = Math.min(1, st.dt * 20);
    const H = (n, p) => { n.position.x = lerp(n.position.x, p.x, k); n.position.y = lerp(n.position.y, p.y, k); n.position.z = lerp(n.position.z, p.z, k); };
    H(this.hR, P.R);
    this.grip.rotation.x = lerp(this.grip.rotation.x, P.rx, k); this.grip.rotation.z = lerp(this.grip.rotation.z, P.rz, k); this.grip.rotation.y = lerp(this.grip.rotation.y, P.ry, k);
    const kd = toolKind(this.toolId), hl = this.handLoad;
    if (hl) {
      const a = (!this.toolId || this.toolId === 'haende') ? shovelLoad(st.dig, 'hands') : 0;
      hl.isVisible = a > 0.02;
      if (hl.isVisible) {
        const f = (this.loadFrac || 0.6) * a;
        hl.scaling.set(0.11, 0.025 + 0.045 * f, 0.11); hl.position.set(0, 0.035, 0.06);
        if (this.loadOf) hl.material = lumpMat(this.loadOf);
      }
    }
    if (this.load) {
      const a = shovelLoad(st.dig, kd), m = this.load.mesh, B = this.load.blade;
      m.isVisible = a > 0.02;
      if (m.isVisible) {
        const f = (this.loadFrac || 0.6) * a, h = 0.03 + 0.09 * f;
        m.scaling.set(B[3] * 0.8, B[4] * 0.75, h); // z is the heap height (on the +z face of the blade)
        m.position.set(B[0], B[1] + 0.01, B[2] + 0.012 + h * 0.3);
        if (this.loadOf) m.material = lumpMat(this.loadOf);
      }
    }
    if (this.tool) {
      this.tool.setEnabled(P.showTool);
      const pw = this.tool.metadata && this.tool.metadata.power; if (pw) pw.step(st.dt, this.run);
      else for (const b of this.tool.getChildMeshes()) if (b.metadata && b.metadata.spin && st.dig >= 0) b.rotation.y += st.dt * 60;
    }
    // second hand: on the tool, else its own pose
    const sec = secondGrip(this.toolId);
    if (P.twoHand && sec && this.tool) {
      this.root.computeWorldMatrix(true); this.hR.computeWorldMatrix(true); this.grip.computeWorldMatrix(true); this.tool.computeWorldMatrix(true);
      const w = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(sec[0], sec[1], sec[2]), this.tool.getWorldMatrix());
      const inv = this.root.getWorldMatrix().clone().invert();
      this.hL.position.copyFrom(BABYLON.Vector3.TransformCoordinates(w, inv));
    } else H(this.hL, P.L);
    if (this.bucket) { this.bucket.root.setEnabled(P.bucket); this.bucket.root.rotation.x = Math.sin(st.phase) * 0.08 * Math.min(1, st.walk || 0); }
    if (this.handR) { // gloved hands (render/hand.js): closed around handle, bucket or rung, else relaxed; digging without a tool the palms turn up
      const T = LEFT[this.toolId] ? ARM : HANDLE[kd] || SHAFT, hold = this.tool && P.showTool, scoop = (!this.toolId || this.toolId === 'haende') && !P.bucket ? shovelLoad(st.dig, 'hands') : 0;
      const G = BABYLON.Matrix.RotationYawPitchRoll(this.grip.rotation.y, this.grip.rotation.x, this.grip.rotation.z), dirOf = (a) => { const v = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(a[0], a[1], a[2]), G); return [v.x, v.y, v.z]; };
      for (const [arm, node, h, sx, i] of [[this.armR, this.hR, this.handR, 1, 0], [this.armL, this.hL, this.handL, -1, 1]]) {
        const S = [0.3 * sx, -0.5, -0.05], at = [node.position.x, node.position.y, node.position.z], f = gloveDir({ x: S[0], y: S[1], z: S[2] }, node.position);
        const axis = st.climbing || (i === 1 && P.bucket) ? [-sx, 0, 0] : hold && (i === 0 || P.twoHand) ? dirOf(T[i]) : null;
        const w = placeHand(h, at, f, axis, axis ? 0 : scoop), E = S.map((v, j) => v + (w[j] - v) * 0.5), d = gloveDir({ x: E[0], y: E[1], z: E[2] }, { x: w[0], y: w[1], z: w[2] });
        const V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]); this.stretch(arm[0], V(S), V(E)); this.stretch(arm[1], V(E), V(w.map((v, j) => v - d[j] * 0.03))); placeCuff(h, w, d);
      }
      return;
    }
    // arms from just below/beside the camera to the hands
    for (const [arm, hand, sx, glove] of [[this.armR, this.hR, 1, this.gloveR], [this.armL, this.hL, -1, this.gloveL]]) {
      const S = new BABYLON.Vector3(0.3 * sx, -0.5, -0.05), Hh = hand.position.clone();
      Hh.z -= 0.03;
      const E = S.add(Hh.subtract(S).scale(0.5));
      // the glove points along the forearm, back of the hand up and turned a little inwards;
      // the sleeve ends inside the glove cuff
      const dir = gloveDir(E, Hh), D = new BABYLON.Vector3(dir[0], dir[1], dir[2]);
      this.stretch(arm[0], S, E); this.stretch(arm[1], E, Hh.subtract(D.scale(GLOVE_SCALE * 0.06)));
      glove.rotationQuaternion = BABYLON.Quaternion.FromLookDirectionLH(D.negate(), new BABYLON.Vector3(-0.25 * sx, 1, 0)) // (Babylon's look rotation maps +z to the opposite side here);
    }
  }
}
