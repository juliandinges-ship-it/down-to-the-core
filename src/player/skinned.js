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
  const cont = await BABYLON.SceneLoader.LoadAssetContainerAsync('assets/character/', 'animations.glb', scene);
  const anims = {};
  for (const ag of cont.animationGroups) {
    const g = new BABYLON.AnimationGroup(ag.name, scene);
    for (const ta of ag.targetedAnimations) { const t = nodes.get(ta.target.name); if (t) g.addTargetedAnimation(ta.animation, t); }
    g.normalize(ag.from, ag.to);
    g.enableBlending = true; g.blendingSpeed = 0.12;
    anims[ag.name] = g;
  }
  cont.dispose();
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
    // hard hat follows the head
    const m = M();
    this.hat = new BABYLON.TransformNode('hat', scene);
    const shell = sphere('hatShell', 0.27, this.hat, [0, 0, 0], m.yellow, 18); shell.scaling.set(0.95, 0.62, 1.05);
    box('hatBrim', 0.27, 0.014, 0.33, this.hat, [0, -0.035, 0.02], m.yellow);
    this.toolNode = new BABYLON.TransformNode('toolHold', scene);
    this.tmp = { a: new V(), b: new V(), q: new BABYLON.Quaternion() };
    this.play('Idle_Loop');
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
    this.tool.rotation.x = ['schaufel', 'spaten', 'spitzhacke'].includes(id) ? -0.25 : -1.0;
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
  startDig(dur) { this.digT = 0; this.digDur = Math.max(0.3, dur); this.digAnim = null; }

  animate(s) {
    const { dt } = s;
    const barrow = this.bucket && this.bucket.barrow;
    let name = 'Idle_Loop', loop = true, speed = 1;
    if (this.digT >= 0) {
      this.digT += dt / this.digDur;
      if (!this.digAnim) {
        const long = ['schaufel', 'spaten', 'spitzhacke'].includes(this.toolId);
        this.digAnim = long ? 'Sword_Attack' : s.low ? 'PickUp_Table' : 'Interact';
        if (this.curName === this.digAnim) { this.cur.stop(); this.curName = ''; }
      }
      name = this.digAnim; loop = false; speed = this.duration(name) / this.digDur;
      if (this.digT >= 1) this.digT = -1;
    } else if (s.climbing) { name = 'Jump_Loop'; }
    else if (!s.grounded) { name = s.vy > 1 ? 'Jump_Start' : 'Jump_Loop'; loop = name === 'Jump_Loop'; speed = name === 'Jump_Start' ? 1.6 : 1; }
    else if (barrow && s.speed > 0.2) { name = 'Push_Loop'; speed = s.speed / 1.5; }
    else if (s.speed > 0.25) {
      if (s.sprint) { name = 'Sprint_Loop'; speed = s.speed / 6.5; }
      else if (s.speed > 2.6) { name = 'Jog_Fwd_Loop'; speed = s.speed / 3.9; }
      else { name = 'Walk_Loop'; speed = s.speed / 1.5; }
    }
    this.play(name, loop, Math.max(0.3, Math.min(2.5, speed)));

    // held items follow the hands (orientation from the forearm, independent of bone axes)
    const n = this.n, t = this.tmp;
    const handR = n.get('hand_r'), armR = n.get('lowerarm_r'), handL = n.get('hand_l'), head = n.get('Head');
    const yaw = this.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (handR && armR) {
      const hp = handR.getAbsolutePosition(), ap = armR.getAbsolutePosition();
      const dir = hp.subtract(ap).normalize();
      const y = dir.scale(-1);                              // tool's +y points back along the forearm (tool extends along -y)
      let z = new V(fx, 0, fz); z = z.subtract(y.scale(V.Dot(z, y))); if (z.lengthSquared() < 1e-4) z = new V(0, 1, 0); z.normalize();
      const x = V.Cross(y, z);
      this.toolNode.rotationQuaternion = BABYLON.Quaternion.RotationQuaternionFromAxis(x, y, z);
      this.toolNode.position.copyFrom(hp.add(dir.scale(0.06)));
    }
    if (this.bucket && !barrow && handL) {
      const hp = handL.getAbsolutePosition();
      this.bucket.root.position.set(hp.x, hp.y - 0.02, hp.z); this.bucket.root.rotation.set(0, yaw, 0);
    }
    if (barrow) { this.bucket.wheel.rotation.x += s.speed * dt / 0.19; this.bucket.root.setEnabled(!s.climbing); }
    if (head) {
      const hp = head.getAbsolutePosition();
      this.hat.position.set(hp.x + fx * 0.01, hp.y + 0.13, hp.z + fz * 0.01);
      this.hat.rotation.set(0, yaw, 0);
    }
  }
}
