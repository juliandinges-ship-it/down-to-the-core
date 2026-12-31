// Procedural human character (natural proportions, ~1.80 m) with code-driven animation.
// Placeholder until a rigged model (e.g. Quaternius Universal Animation Library) is imported.
import { SMALL } from '../render/kleinwerkzeug.js';
import { capsule, sphere, box } from '../render/geo.js';
import { M, pbr } from '../render/materials.js';
import { gloveMaterials } from '../render/glove.js';
import { hasHands, buildFigureHand } from '../render/hand.js';
import { addCaster as castShadow } from '../render/geo.js';
import { buildTool, buildCarry, setBucketFill, attachPlayerBarrow, setBarrowFill, fitBarrowToHands } from '../render/models.js';
import { CONTAINERS } from '../data/catalog.js';

export function buildCharacter(scene) {
  const m = M();
  const node = (name, parent, x, y, z) => { const n = new BABYLON.TransformNode(name, scene); n.parent = parent; n.position.set(x, y, z); return n; };
  const root = node('player', null, 0, 0, 0);
  const hips = node('hips', root, 0, 0.96, 0);
  const pelvis = capsule('pelvis', 0.32, 0.165, hips, [0, 0.02, 0], m.trousers, [0, 0, Math.PI / 2]);
  pelvis.scaling.set(1, 1.2, 0.85);
  box('belt', 0.36, 0.05, 0.24, hips, [0, 0.12, 0], m.boots);
  const spine = node('spine', hips, 0, 0.1, 0);
  const torso = capsule('torso', 0.6, 0.19, spine, [0, 0.27, 0], m.shirt); torso.scaling.set(1.1, 1, 0.7);
  const vest = capsule('vest', 0.46, 0.196, spine, [0, 0.29, 0], m.vest); vest.scaling.set(1.12, 1, 0.73);
  const stripe = BABYLON.MeshBuilder.CreateCylinder('stripe', { diameter: 0.4, height: 0.045, tessellation: 24 }, scene);
  stripe.parent = spine; stripe.position.y = 0.33; stripe.scaling.set(1.14, 1, 0.76); stripe.material = m.lampOn;
  capsule('neck', 0.14, 0.05, spine, [0, 0.6, 0], m.skin);
  const head = node('head', spine, 0, 0.7, 0);
  const skull = sphere('skull', 0.225, head, [0, 0.08, 0], m.skin, 20); skull.scaling.set(0.9, 1.08, 1);
  const hair = sphere('hair', 0.235, head, [0, 0.115, -0.018], m.hair, 18); hair.scaling.set(0.94, 0.82, 1.0);
  sphere('eyeL', 0.024, head, [-0.04, 0.09, 0.098], m.eye, 8); sphere('eyeR', 0.024, head, [0.04, 0.09, 0.098], m.eye, 8);
  capsule('nose', 0.06, 0.016, head, [0, 0.06, 0.108], m.skin, [0.3, 0, 0]);
  sphere('earL', 0.05, head, [-0.1, 0.08, 0], m.skin, 8).scaling.set(0.5, 1, 0.8); sphere('earR', 0.05, head, [0.1, 0.08, 0], m.skin, 8).scaling.set(0.5, 1, 0.8);
  // helmet (hard hat)
  const helmet = sphere('helmet', 0.26, head, [0, 0.14, 0], m.yellow, 18); helmet.scaling.set(0.95, 0.6, 1.05);
  box('brim', 0.26, 0.015, 0.31, head, [0, 0.12, 0.015], m.yellow);

  const arm = (side) => {
    const s = side === 'L' ? -1 : 1;
    const sh = node('sh' + side, spine, 0.215 * s, 0.5, 0);
    capsule('upper' + side, 0.34, 0.058, sh, [0, -0.16, 0], m.shirt);
    const el = node('el' + side, sh, 0, -0.305, 0);
    capsule('fore' + side, 0.3, 0.05, el, [0, -0.14, 0], m.shirt); // long sleeves (work shirt)
    const hand = node('hand' + side, el, 0, -0.285, 0);
    let glove = null;
    if (hasHands()) glove = buildFigureHand(scene, s, hand, (ms) => { ms.isPickable = false; ms.receiveShadows = true; castShadow(ms); }); // the gloves of the first-person view (0.5.264)
    else sphere('palm' + side, 0.095, hand, [0, 0, 0.01], gloveMaterials(pbr, scene).leather, 10).scaling.set(0.8, 1.05, 0.6); // work glove
    return { sh, el, hand, glove };
  };
  const leg = (side) => {
    const s = side === 'L' ? -1 : 1;
    const hip = node('hip' + side, hips, 0.1 * s, -0.02, 0);
    capsule('thigh' + side, 0.47, 0.078, hip, [0, -0.22, 0], m.trousers);
    const knee = node('knee' + side, hip, 0, -0.44, 0);
    capsule('shin' + side, 0.45, 0.064, knee, [0, -0.2, 0], m.trousers);
    const foot = node('foot' + side, knee, 0, -0.44, 0);
    capsule('boot' + side, 0.28, 0.062, foot, [0, -0.005, 0.05], m.boots, [Math.PI / 2, 0, 0]);
    return { hip, knee, foot };
  };
  const L = arm('L'), R = arm('R'), LL = leg('L'), RL = leg('R');
  const rig = { root, hips, spine, head, L, R, LL, RL, phase: 0, tool: null, toolId: null, bucket: null, bucketId: null, digT: -1, digDur: 0.5, land: 0 };
  return rig;
}

export function setTool(rig, scene, id) {
  if (rig.skinned) return rig.setTool(id);

  if (rig.toolId === id) return;
  if (rig.tool) rig.tool.dispose();
  rig.tool = null; rig.toolId = id;
  if (id === 'haende') return;
  const t = buildTool(id, scene, 'held');
  t.parent = rig.R.hand; SMALL.includes(id) || POWER.includes(id) ? t.position.set(0, -0.13, 0.03) : t.position.set(0, -0.02, 0.02); // (0.5.325: in the fist, no longer above it)
  // long tools hang along the arm (head down), small hand tools point forward
  t.rotation.x = ['schaufel', 'spaten', 'spitzhacke', 'spitzhacke_plus'].includes(id) ? -0.3 : id === 'presslufthammer' ? -0.15 : POWER.includes(id) ? -1.25 : -1.1;
  rig.tool = t;
}

export function setBucket(rig, scene, id) {
  if (rig.skinned) return rig.setBucket(id);

  if (rig.bucketId === id) return;
  if (rig.bucket) rig.bucket.root.dispose();
  rig.bucket = null; rig.bucketId = id;
  if (id === 'haende') return;
  const it = CONTAINERS.find((x) => x.id === id);
  if (it && it.barrow) {
    rig.bucket = attachPlayerBarrow(scene, it.barrow, rig.root);
    rig.barrowAnim = rig.pendingPick ? { mode: 'up', t: 0, from: rig.pendingPick } : null;
    rig.pendingPick = null; rig.barrowDropReady = false;
    return;
  }
  rig.bucket = buildCarry(scene, id, true);
  rig.bucket.root.parent = rig.root;
  rig.bucket.root.position.set(-0.3, 0.98, 0.02);
}

export function updateBucket(rig, fill, mat, load) {
  if (rig.skinned) return rig.updateBucket(fill, mat, load);
  if (!rig.bucket) return;
  if (rig.bucket.barrow) {
    setBarrowFill(rig.bucket, fill, mat, load);
    return;
  }
  setBucketFill(rig.bucket, fill, mat, load);
}

export function startDig(rig, dur) {
  if (rig.skinned) return rig.startDig(dur);
 rig.digT = 0; rig.digDur = Math.max(0.3, dur); }

const lerp = (a, b, t) => a + (b - a) * t;
const POWER = ['presslufthammer', 'bohrmaschine', 'bohrer_profi', 'bohrer_industrie', 'thermobohrer', 'sauger', 'sauger_industrie'];
// s: { dt, speed, sprint, grounded, vy, pitch, time, low (target below waist), hands }
export function animate(rig, s) {
  if (rig.skinned) return rig.animate(s);

  const { dt } = s;
  const walkAmp = Math.min(1, s.speed / 4.2);
  rig.phase += dt * (s.climbing ? Math.abs(s.vy) * 2.2 : s.speed > 0.15 ? 2.1 + s.speed * 1.35 : 0);
  const ph = rig.phase, sw = Math.sin(ph) * walkAmp * (s.sprint ? 1.25 : 1);
  let hipL = -sw * 0.6, hipR = sw * 0.6;
  let kneeL = (0.1 + Math.max(0, Math.sin(ph + 1.6))) * 0.85 * walkAmp, kneeR = (0.1 + Math.max(0, Math.sin(ph + 1.6 + Math.PI))) * 0.85 * walkAmp;
  let shL = sw * 0.55, shR = -sw * 0.55, elL = -0.25 - walkAmp * 0.25, elR = -0.25 - walkAmp * 0.25;
  let spineX = 0.05 * walkAmp + (s.sprint ? 0.14 : 0) + Math.sin(s.time * 1.7) * 0.012;
  let hipsY = 0.96 - Math.abs(Math.cos(ph)) * 0.045 * walkAmp;
  let shLz = -0.08, shRz = 0.08;

  if (!s.grounded && !s.climbing) {
    const up = s.vy > 0 ? 1 : 0.6;
    hipL = -0.55 * up; hipR = 0.15; kneeL = 0.9 * up; kneeR = 0.5; shL = -0.5; shR = -0.5; shLz = -0.4; shRz = 0.4;
  }
  // crouching: low stance, short steps
  if (s.crouch && !s.climbing) {
    hipsY -= 0.19; spineX += 0.32; // hip drop matches the bent legs (thigh+shin 0.44 m each) so feet stay on the ground
    hipL = hipL * 0.6 - 0.85; hipR = hipR * 0.6 - 0.85; kneeL = kneeL * 0.6 + 1.25; kneeR = kneeR * 0.6 + 1.25;
  }
  if (rig.land > 0) { rig.land = Math.max(0, rig.land - dt * 3.5); hipsY -= rig.land * 0.18; kneeL += rig.land * 0.7; kneeR += rig.land * 0.7; hipL -= rig.land * 0.35; hipR -= rig.land * 0.35; }

  // digging
  if (rig.digT >= 0) {
    rig.digT += dt / rig.digDur;
    const t = Math.min(1, rig.digT);
    const low = s.low;
    if (s.hands || rig.toolId === 'loeffel' || rig.toolId === 'kinderschaufel' || rig.toolId === 'gartenschaufel') {
      // crouch and scoop with both hands
      const k = Math.sin(t * Math.PI);
      const reach = low ? 1 : 0.35;
      spineX += (0.55 * reach) * Math.min(1, t * 3) * (1 - Math.max(0, t - 0.8) * 5);
      hipsY -= 0.32 * reach * Math.min(1, t * 3) * (1 - Math.max(0, t - 0.8) * 5);
      kneeL = Math.max(kneeL, 1.0 * reach); kneeR = Math.max(kneeR, 1.0 * reach); hipL = Math.min(hipL, -0.9 * reach); hipR = Math.min(hipR, -0.9 * reach);
      shR = lerp(-0.6, -1.5, k) - (low ? 0 : 0.4); elR = lerp(-0.3, -0.9, 1 - k);
      shL = s.hands ? lerp(-0.6, -1.45, k) - (low ? 0 : 0.4) : -0.3; elL = s.hands ? lerp(-0.3, -0.8, 1 - k) : -0.4;
    } else if (rig.toolId === 'schaufel' || rig.toolId === 'spaten') {
      // shovel/spade: aim -> thrust into the ground -> lever and lift -> back
      const seg = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
      const aimK = seg(0, 0.25), thrust = seg(0.25, 0.45), lift = seg(0.5, 0.78), back = seg(0.8, 1);
      const reach = low ? 1 : 0.5;
      let sh = lerp(0, -0.75, aimK); sh = lerp(sh, -0.45, thrust); sh = lerp(sh, -1.25, lift); sh = lerp(sh, 0, back);
      let tilt = lerp(0, 0.65, aimK); tilt = lerp(tilt, 0.75, thrust); tilt = lerp(tilt, -0.15, lift); tilt = lerp(tilt, 0, back);
      let bend = lerp(0, 0.2, aimK); bend = lerp(bend, 0.5 * reach, thrust); bend = lerp(bend, 0.15, lift); bend = lerp(bend, 0, back);
      shR = sh; shL = sh + 0.1; elR = -0.25; elL = -0.55; shLz = 0.28; shRz = 0.06;
      spineX += bend; hipsY -= bend * 0.25;
      hipL = Math.min(hipL, -0.35 * bend * 2); kneeL = Math.max(kneeL, 0.6 * bend * 2); kneeR = Math.max(kneeR, 0.3 * bend * 2);
      if (rig.tool) rig.tool.rotation.x = -0.3 + tilt;
    } else if (POWER.includes(rig.toolId)) {
      // power tools: both hands on the tool, lean into it, vibration while it runs
      const on = Math.min(1, t * 6) * Math.min(1, (1 - t) * 6);
      const jit = Math.sin(rig.digT * 90) * 0.03 * on;
      const hammer = rig.toolId === 'presslufthammer';
      const lowK = low ? 1 : 0.4;
      shR = (hammer ? -0.55 : -1.05) + jit; shL = shR + 0.05 - jit; elR = hammer ? -0.35 : -0.45; elL = elR - 0.1; shLz = 0.25; shRz = -0.02;
      spineX += (hammer ? 0.35 : 0.15) * lowK * on; hipsY -= 0.12 * lowK * on;
      kneeL = Math.max(kneeL, 0.45 * lowK * on); kneeR = Math.max(kneeR, 0.45 * lowK * on); hipL = Math.min(hipL, -0.4 * lowK * on); hipR = Math.min(hipR, -0.4 * lowK * on);
      if (rig.tool) { rig.tool.rotation.x = (hammer ? -0.15 : -1.25) + jit * 2; const pw = rig.tool.metadata && rig.tool.metadata.power; if (pw) pw.step(dt, on); }
    } else {
      // pickaxe: overhead swing
      const wind = t < 0.45 ? t / 0.45 : 1 - (t - 0.45) / 0.55;
      const a = t < 0.45 ? lerp(-0.5, -2.4, wind) : lerp(-0.4, -2.4, Math.max(0, wind));
      shR = a; shL = a + 0.15; elR = -0.35; elL = -0.6; shLz = -0.05; shRz = 0.05;
      spineX += t < 0.45 ? -0.12 * wind : 0.35 * (1 - wind) * (low ? 1 : 0.4);
      hipL -= 0.25; kneeL += 0.3; hipR += 0.15;
    }
    if (rig.digT >= 1) { rig.digT = -1; if (rig.tool && ['schaufel', 'spaten', 'spitzhacke', 'spitzhacke_plus'].includes(rig.toolId)) rig.tool.rotation.x = -0.3; if (rig.tool && POWER.includes(rig.toolId)) rig.tool.rotation.x = rig.toolId === 'presslufthammer' ? -0.15 : -1.25; }
  }
  if (s.climbing) {
    const c = Math.sin(rig.phase * 1.2);
    shL = -2.4 + c * 0.35; shR = -2.4 - c * 0.35; elL = -0.4; elR = -0.4; hipL = -0.7 - c * 0.4; hipR = -0.7 + c * 0.4; kneeL = 1.0; kneeR = 1.0; spineX = 0;
  }
  const barrow = rig.bucket && rig.bucket.barrow;
  { const full = !!rig.tool || (!!rig.bucket && !barrow); if (rig.R.glove) { rig.R.glove.close(!!barrow || !!rig.tool); rig.L.glove.close(!!barrow || full); } }
  if (barrow && rig.digT < 0 && !s.climbing) {
    // arms reach forward-down to the grips; spread them sideways to the grip width
    const gx = (rig.bucket.dims.gripX || 0.25) - 0.215;
    const spread = Math.asin(Math.max(-0.6, Math.min(0.6, gx / 0.6)));
    const pu = rig.pourUp || 0; shL = shR = -0.36 - pu * 1.05; elL = elR = -0.1; spineX += 0.1 * pu; shLz = -0.08 - spread; shRz = 0.08 + spread; spineX += 0.16;
  }
  // pick up / put down: crouch to the parked barrow (cr = 1 → hands down at the grips)
  const BA = barrow ? rig.barrowAnim : null;
  let baE = 1;
  if (BA) {
    BA.t = Math.min(1, BA.t + dt / 0.5);
    baE = BA.t * BA.t * (3 - 2 * BA.t);
    const cr = BA.mode === 'up' ? 1 - baE : baE;
    spineX += 0.5 * cr; hipsY -= 0.3 * cr;
    kneeL = Math.max(kneeL, 1.1 * cr); kneeR = Math.max(kneeR, 1.1 * cr); hipL = Math.min(hipL, -0.75 * cr); hipR = Math.min(hipR, -0.75 * cr);
    shL = shR = -0.36 - 0.25 * cr;
  }
  else if (s.push && rig.digT < 0 && !s.climbing) { shL = -0.98; shR = -0.98; elL = elR = -0.16; shLz = -0.12; shRz = 0.12; spineX += 0.24 + 0.06 * walkAmp; hipsY -= 0.03; } // both hands on the rim of the mine cart (0.5.346)
  else if (rig.bucket && !barrow && !(rig.digT >= 0 && s.hands) && !s.climbing) { shL = 0.05 + sw * 0.1; elL = -0.05; shLz = -0.18; }

  // apply (smoothed)
  const k = Math.min(1, dt * 18);
  const set = (n, prop, v) => { n.rotation[prop] = lerp(n.rotation[prop], v, k); };
  set(rig.LL.hip, 'x', hipL); set(rig.RL.hip, 'x', hipR); set(rig.LL.knee, 'x', kneeL); set(rig.RL.knee, 'x', kneeR);
  set(rig.L.sh, 'x', shL); set(rig.R.sh, 'x', shR); set(rig.L.el, 'x', elL); set(rig.R.el, 'x', elR);
  set(rig.L.sh, 'z', shLz); set(rig.R.sh, 'z', shRz);
  set(rig.spine, 'x', spineX);
  rig.LL.foot.rotation.x = -rig.LL.knee.rotation.x * 0.5 - rig.LL.hip.rotation.x * 0.3;
  rig.RL.foot.rotation.x = -rig.RL.knee.rotation.x * 0.5 - rig.RL.hip.rotation.x * 0.3;
  rig.hips.position.y = lerp(rig.hips.position.y, hipsY, k);
  rig.head.rotation.x = lerp(rig.head.rotation.x, Math.max(-0.6, Math.min(0.7, s.pitch * 0.55)) - spineX * 0.6, k);
  if (barrow) {
    // grips follow the actual hand positions (so the hands always touch them)
    for (const n of [rig.root, rig.hips, rig.spine, rig.L.sh, rig.L.el, rig.L.hand, rig.R.sh, rig.R.el, rig.R.hand]) n.computeWorldMatrix(true);
    const inv = rig.root.getWorldMatrix().clone().invert();
    const hl = BABYLON.Vector3.TransformCoordinates(rig.L.hand.getAbsolutePosition(), inv);
    const hr = BABYLON.Vector3.TransformCoordinates(rig.R.hand.getAbsolutePosition(), inv);
    rig.fitZ = (hl.z + hr.z) / 2 + 0.02; fitBarrowToHands(rig.bucket, (hl.y + hr.y) / 2 - 0.03, (hl.z + hr.z) / 2 + 0.02, BA ? 0 : rig.barrowG || 0, rig.pourUp ? 0.95 : 0.75); if (rig.pourUp) rig.bucket.pivot && (rig.bucket.pivot.rotation.x += rig.pourShake || 0);
    const br = rig.bucket.root;
    if (BA && BA.mode === 'up' && BA.from) {
      // slide from where it was parked into the hands
      const lp = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(BA.from.x, rig.root.position.y, BA.from.z), inv);
      let dyaw = BA.from.yaw - rig.root.rotation.y; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      br.position.x = lerp(lp.x, 0, baE); br.position.z = lerp(lp.z, br.position.z, baE); br.rotation.y = lerp(dyaw, 0, baE);
    } else { br.position.x = 0; br.rotation.y = 0; }
    if (BA && BA.t >= 1) { if (BA.mode === 'down') rig.barrowDropReady = true; else rig.barrowAnim = null; }
    rig.bucket.wheel.rotation.x += s.speed * dt / rig.bucket.dims.wheelR;
    rig.bucket.root.setEnabled(!s.climbing);
  } else if (rig.bucket) { rig.bucket.root.rotation.x = Math.sin(ph) * 0.08 * walkAmp; rig.bucket.root.position.y = rig.hips.position.y + 0.02; }
}
