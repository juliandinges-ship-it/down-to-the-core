// Skinned player character (Quaternius Universal Base Character + Universal Animation Library, CC0).
// Clothes are painted in the shader from the bind pose (work trousers, hi-vis shirt, boots).
import { M } from '../render/materials.js';
import { buildTool, buildBucket, setBucketFill, buildWheelbarrow } from '../render/models.js';
import { sphere, box } from '../render/geo.js';

// ---- workwear painted onto the body (bind-pose masks, glTF space: y up, height ~1.81 m) ----
class WorkwearPlugin extends BABYLON.MaterialPluginBase {
  constructor(material) { super(material, 'DttcWorkwear', 210, { DTTC_WORKWEAR: false }); this._enable(true); }
  prepareDefines(d) { d.DTTC_WORKWEAR = true; }
  getClassName() { return 'DttcWorkwearPlugin'; }
  getCustomCode(type) {
    if (type === 'vertex') return {
      CUSTOM_VERTEX_DEFINITIONS: 'varying vec3 vDttcBind;',
      CUSTOM_VERTEX_MAIN_BEGIN: 'vDttcBind = position;',
    };
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: 'varying vec3 vDttcBind;',
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef DTTC_WORKWEAR
        {
          vec3 p = vDttcBind; float ax = abs(p.x);
          float weave = 0.92 + 0.08 * sin(p.y * 900.0) * sin(p.x * 900.0 + p.z * 700.0);
          vec3 c = surfaceAlbedo; bool cloth = false;
          if (p.y < 0.13) { c = vec3(0.075, 0.045, 0.025); cloth = true; }                                   // boots
          else if (p.y < 1.01 && ax < 0.36) {                                                                 // work trousers
            c = vec3(0.035, 0.06, 0.11) * weave; cloth = true;
            if (p.y > 0.44 && p.y < 0.6 && p.z > 0.02) c = vec3(0.02, 0.02, 0.025);                          // knee pads
          }
          else if (p.y < 1.05 && ax < 0.36) { c = vec3(0.03, 0.025, 0.02); cloth = true; }                    // belt
          else if (p.y < 1.555 && ax < 0.235) {                                                               // hi-vis shirt
            c = vec3(0.85, 0.22, 0.02) * weave; cloth = true;
            if ((p.y > 1.13 && p.y < 1.16) || (p.y > 1.30 && p.y < 1.33)) c = vec3(0.6, 0.6, 0.58);           // reflective stripes
          }
          else if (p.y > 1.33 && p.y < 1.6 && ax >= 0.235 && ax < 0.62) { c = vec3(0.5, 0.12, 0.02) * weave; cloth = true; } // sleeves
          if (cloth) surfaceAlbedo = c;
        }
        #endif`,
    };
  }
}

export async function loadSkinned(scene, shadow) {
  const res = await BABYLON.SceneLoader.ImportMeshAsync('', 'assets/character/', 'worker.gltf', scene);
  const gltfRoot = res.meshes[0];
  const nodes = new Map();
  for (const n of gltfRoot.getDescendants(false)) if (!nodes.has(n.name)) nodes.set(n.name, n);
  for (const m of res.meshes) {
    if (!m.getTotalVertices || !m.getTotalVertices()) continue;
    m.receiveShadows = true; m.isPickable = false;
    shadow && shadow.addShadowCaster(m);
    if (m.material && /Superhero/.test(m.material.name)) { m.material.dttcWear = new WorkwearPlugin(m.material); m.material.maxSimultaneousLights = 8; }
  }
  const anims = {};
  for (const file of ['animations.glb', 'animations2.glb']) {
  const cont = await BABYLON.SceneLoader.LoadAssetContainerAsync('assets/character/', file, scene);
  for (const ag of cont.animationGroups) {
    const g = new BABYLON.AnimationGroup(ag.name, scene);
    for (const ta of ag.targetedAnimations) { const t = nodes.get(ta.target.name); if (t) g.addTargetedAnimation(ta.animation, t); }
    g.normalize(ag.from, ag.to);
    g.enableBlending = true; g.blendingSpeed = 0.12;
    anims[ag.name] = g;
  }
  cont.dispose();
  }
  for (const ag of res.animationGroups || []) ag.stop();
  return { gltfRoot, nodes, anims, meshes: res.meshes };
}

const V = BABYLON.Vector3;
export class SkinnedRig {
  constructor(scene, L) {
    this.skinned = true; this.scene = scene;
    this.root = new BABYLON.TransformNode('player', scene);
    L.gltfRoot.parent = this.root;
    this.n = L.nodes; this.anims = L.anims;
    this.cur = null; this.curName = ''; this.digT = -1; this.digDur = 0.5; this.land = 0; this.phase = 0;
    this.tool = null; this.toolId = null; this.bucket = null; this.bucketId = null;
    // hard hat (round shell, ridge, round brim with longer peak) follows the head
    const m = M();
    this.hat = new BABYLON.TransformNode('hat', scene);
    const shell = BABYLON.MeshBuilder.CreateSphere('hatShell', { diameter: 0.27, segments: 24, slice: 0.5 }, scene);
    shell.parent = this.hat; shell.material = m.yellow; shell.scaling.set(0.93, 0.9, 1.06);
    const ridge = BABYLON.MeshBuilder.CreateTorus('hatRidge', { diameter: 0.25, thickness: 0.022, tessellation: 32, arc: 0.5 }, scene);
    ridge.parent = this.hat; ridge.material = m.yellow; ridge.rotation.set(0, Math.PI / 2, Math.PI / 2); ridge.scaling.set(1, 1.06, 0.95); ridge.position.y = 0.005;
    const brim = BABYLON.MeshBuilder.CreateCylinder('hatBrim', { diameter: 0.3, height: 0.012, tessellation: 40 }, scene);
    brim.parent = this.hat; brim.material = m.yellow; brim.scaling.set(0.95, 1, 1.12); brim.position.set(0, -0.004, 0.022);
    for (const x of [shell, ridge, brim]) { x.receiveShadows = true; x.isPickable = false; }
    this.hatHeadOffset = null;
    this.toolNode = new BABYLON.TransformNode('toolHold', scene);
    this.tmp = { a: new V(), b: new V(), q: new BABYLON.Quaternion() };
    this.play('Idle_Loop');
    this.lastS = { speed: 0, climbing: false, dt: 0 };
    scene.onAfterAnimationsObservable.add(() => this.attach());
  }
  play(name, loop = true, speed = 1) {
    const a = this.anims[name]; if (!a) return;
    if (this.curName === name) { a.speedRatio = speed; return; }
    if (this.cur) this.cur.stop();
    a.start(loop, speed, a.from, a.to, false);
    this.cur = a; this.curName = name;
  }
  duration(name) { const a = this.anims[name]; if (!a) return 1; const fps = a.targetedAnimations[0]?.animation.framePerSecond || 30; return (a.to - a.from) / fps; }

  setTool(id) {
    if (this.toolId === id) return;
    if (this.tool) this.tool.dispose();
    this.tool = null; this.toolId = id;
    if (id === 'haende') return;
    this.tool = buildTool(id, this.scene, 'held'); this.tool.parent = this.toolNode;
    this.tool.rotation.x = ['schaufel', 'spaten', 'spitzhacke'].includes(id) ? 0 : -0.6;
  }
  setBucket(id) {
    if (this.bucketId === id) return;
    if (this.bucket) this.bucket.root.dispose();
    this.bucket = null; this.bucketId = id;
    if (id === 'haende') return;
    if (id === 'schubkarre') { this.bucket = buildWheelbarrow(this.scene); this.bucket.barrow = true; this.bucket.root.parent = this.root; this.bucket.root.position.set(0, 0, 0.98); return; }
    this.bucket = buildBucket(this.scene, id === 'eimer_gross');
  }
  updateBucket(fill, mat) {
    const b = this.bucket; if (!b) return;
    if (b.barrow) { const f = b.fill, k = Math.max(0, Math.min(1, fill)); f.isVisible = k > 0.01; f.scaling.y = (0.02 + k * 0.3) / 0.02; f.position.y = 0.38 + (0.02 + k * 0.3) / 2; if (mat) f.material = mat; return; }
    setBucketFill(b, fill, mat);
  }
  startDig(dur) { this.digUntil = performance.now() / 1000 + dur + 0.35; this.digT = 0; }

  animate(s) {
    const { dt } = s;
    const barrow = this.bucket && this.bucket.barrow;
    let name = 'Idle_Loop', loop = true, speed = 1;
    const now = performance.now() / 1000;
    this.digging = now < (this.digUntil || 0);
    if (this.digging) {
      // work animations loop while the player keeps digging
      if (!this.digAnim) {
        const id = this.toolId;
        this.digAnim = id === 'spitzhacke' ? 'TreeChopping_Loop' : (id === 'schaufel' || id === 'spaten') ? 'Farm_Harvest' : s.low ? 'Farm_PlantSeed' : 'Interact';
      }
      name = this.digAnim; loop = true;
      speed = { TreeChopping_Loop: 1.0, Farm_Harvest: 1.6, Farm_PlantSeed: 1.5, Interact: 1.6 }[name] || 1;
    } else {
      this.digAnim = null; this.digT = -1;
      if (s.climbing) { name = 'Jump_Loop'; }
      else if (!s.grounded) { name = s.vy > 1 ? 'Jump_Start' : 'Jump_Loop'; loop = name === 'Jump_Loop'; speed = name === 'Jump_Start' ? 1.6 : 1; }
      // natural speeds measured from the root motion of each clip: walk 0.97, carry 0.65, jog 5.36 m/s
      else if (barrow && s.speed > 0.15) { name = 'Walk_Carry_Loop'; speed = s.speed / 0.65; }
      else if (s.speed > 0.15) {
        if (s.sprint || s.speed > 2.6) { name = 'Jog_Fwd_Loop'; speed = Math.max(0.6, s.speed / 5.36); }
        else { name = 'Walk_Loop'; speed = s.speed / 0.97; }
      }
    }
    this.play(name, loop, Math.max(0.3, Math.min(2.5, speed)));
    this.lastS = s;
  }

  // runs after the skeleton was animated this frame, so attachments never lag behind
  attach() {
    const s = this.lastS, dt = s.dt || 0;
    const barrow = this.bucket && this.bucket.barrow;
    this.root.computeWorldMatrix(true);
    for (const k of ['hand_r', 'lowerarm_r', 'hand_l', 'Head']) { const nn = this.n.get(k); if (nn) nn.computeWorldMatrix(true); }
    // held items follow the hands (orientation from the forearm, independent of bone axes)
    const n = this.n, t = this.tmp;
    const handR = n.get('hand_r'), armR = n.get('lowerarm_r'), handL = n.get('hand_l'), head = n.get('Head');
    const yaw = this.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (handR && armR) {
      const hp = handR.getAbsolutePosition(), ap = armR.getAbsolutePosition();
      const dir = hp.subtract(ap).normalize();
      let q;
      if (this.digging) {
        // working: tool continues the forearm
        const y = dir.scale(-1);
        let z = new V(fx, 0, fz); z = z.subtract(y.scale(V.Dot(z, y))); if (z.lengthSquared() < 1e-4) z = new V(0, 1, 0); z.normalize();
        q = BABYLON.Quaternion.RotationQuaternionFromAxis(V.Cross(y, z), y, z);
      } else {
        // walking/standing: carried calmly, hanging forward-down beside the leg (no swinging with the arm)
        const long = ['schaufel', 'spaten', 'spitzhacke'].includes(this.toolId);
        q = BABYLON.Quaternion.RotationYawPitchRoll(yaw, long ? -0.7 : -0.2, 0);
      }
      this.toolQ = this.toolQ ? BABYLON.Quaternion.Slerp(this.toolQ, q, Math.min(1, dt * 14)) : q;
      this.toolNode.rotationQuaternion = this.toolQ;
      this.toolNode.position.copyFrom(hp.add(dir.scale(0.06)));
    }
    if (this.bucket && !barrow && handL) {
      const hp = handL.getAbsolutePosition();
      this.bucket.root.position.set(hp.x, hp.y - 0.02, hp.z); this.bucket.root.rotation.set(0, yaw, 0);
    }
    if (barrow) { this.bucket.wheel.rotation.x += s.speed * dt / 0.19; this.bucket.root.setEnabled(!s.climbing); }
    if (head) {
      // keep the hat rigidly on the head: store the offset in head space once (bind pose), then reapply each frame
      const wm = head.getWorldMatrix();
      if (!this.hatHeadOffset) {
        const inv = wm.clone().invert();
        const hp = head.getAbsolutePosition();
        const worldHat = BABYLON.Matrix.Compose(new V(1, 1, 1), BABYLON.Quaternion.RotationYawPitchRoll(yaw, -0.08, 0), new V(hp.x + fx * 0.012, hp.y + 0.125, hp.z + fz * 0.012));
        this.hatHeadOffset = worldHat.multiply(inv);
      }
      const w = this.hatHeadOffset.multiply(wm);
      const sc = new V(), rq = new BABYLON.Quaternion(), tr = new V();
      w.decompose(sc, rq, tr);
      this.hat.position.copyFrom(tr); this.hat.rotationQuaternion = rq;
    }
  }
}
