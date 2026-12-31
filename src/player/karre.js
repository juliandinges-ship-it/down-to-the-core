// Wheelbarrow and mine cart in your hands (0.5.346): gloves on the grips / on the rim, the barrow rolls up a bank instead of sticking in it, is held closer in front
// of a wall and is tipped out to the front. Rules and numbers: game/kippen.js, what falls: render/schuettung.js.
import { POUR, pourAt, gripTilt, tilted } from '../game/kippen.js';
import { Schuettung } from '../render/schuettung.js';
export const HOLD = { hy: 0.8, hz: 0.56, eye: 1.49, eyeCart: 1.52, d: 0.98, wrist: 0.075 };
const mix = (a, b, k) => a + (b - a) * k, sum = (l) => { let a = 0; for (const m in l || {}) a += l[m]; return a; };
export class Karre {
  constructor(scene, ctrl, camera, vm) { Object.assign(this, { scene, ctrl, camera, vm, g: 0, more: 0, P: null, streams: [] }); }
  get busy() { return !!this.P && this.P.t < 0.8; }
  // what lies in it before it is emptied (the game takes it out at once, the picture follows)
  static snap(c, cap) { return c ? { uid: c.uid, load: { ...c.load }, cap } : null; }
  // T: { x, z, half (a pit you may stand in), top (height of what it goes into, above y), y, stay, turn }
  pour(snap, left, T, onFlow) {
    const all = sum(snap.load); if (all < 0.01) return; if (this.P && this.P.stream) this.streams.push(this.P.stream);
    const c = this.ctrl; let turn = 0; if (T.turn && !(T.half && Math.abs(c.x - T.x) < T.half - 0.4 && Math.abs(c.z - T.z) < T.half - 0.4)) { const h = T.half ? T.half - 0.6 : 0, tx = Math.max(T.x - h, Math.min(T.x + h, c.x)), tz = Math.max(T.z - h, Math.min(T.z + h, c.z)); turn = Math.atan2(tx - c.x, tz - c.z) - this.camera.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (Math.abs(turn) < 0.25) turn = 0; }
    this.P = { t: 0, snap, all, left: sum(left), T, turn, turned: 0, onFlow, up: 0, lift: Math.max(0, Math.min(POUR.lift, (T.top || 0) + (T.y ?? c.y) - c.y - 0.4)) };
  }
  // share and mixture to show in the barrow while it is being emptied
  shown(c, f) { const P = this.P; return P && P.snap.uid === c.uid ? { f: mix(P.all, P.left, pourAt(P.t).out) / P.snap.cap, load: P.snap.load } : { f, load: c.load }; }
  // before the figure is moved. held: the barrow in your hands or null, B: its sizes
  before(dt, rig, held, B) {
    const P = this.P, c = this.ctrl; if (P && (!held || held.uid !== P.snap.uid)) { if (P.stream) this.streams.push(P.stream); this.P = null; }
    if (this.P) { P.t += dt / POUR.dur; const a = pourAt(P.t); P.up = a.up; P.shake = a.shake; P.rate = Math.max(0, a.out - (P.out || 0)) / Math.max(dt, 1e-3) * POUR.dur * 0.3; P.out = a.out; const k = Math.min(1, P.t / 0.25) * P.turn; this.camera.yaw += k - P.turned; P.turned = k; if (P.t >= 1) { if (P.stream) this.streams.push(P.stream); this.P = null; } }
    rig.pourUp = this.P ? this.P.up : 0; rig.pourShake = this.P ? this.P.shake : 0;
    if (!held || !B) { this.g = 0; this.more = 0; rig.barrowG = 0; return; }
    const near = HOLD.d + B.gripZ, far = c.barrow ? c.barrowRoom(HOLD.hz - near) : 0; this.more += (far - this.more) * Math.min(1, dt * (far < this.more ? 14 : 5)); this.hz = near + this.more;
    const wz = (this.camera.mode === 'fp' ? this.hz : rig.fitZ || this.hz) + B.wheelZ - B.gripZ, s = Math.sin(rig.root.rotation.y), k = Math.cos(rig.root.rotation.y); let g = 0; if (!this.P) for (const o of [-0.04, 0.1, B.wheelR + 0.1]) { const q = c.rise(c.x + s * (wz + o), c.z + k * (wz + o), 1.2); if (q < 1.18) g = Math.max(g, q); } if (g < 0.05) g = 0;
    this.g += (g - this.g) * Math.min(1, dt * 11); rig.barrowG = this.g < 0.004 ? 0 : this.g; if (this.P) rig.barrowG = this.P.lift * this.P.up;
  }
  // after it: hands and barrow in first person. returns true if it has set the hands
  hold(rig, walk, phase, calm) {
    const m = rig.bucket, B = m.dims, P = this.P, yaw = rig.root.rotation.y, s = Math.sin(yaw), c = Math.cos(yaw), o = rig.root.position, W = (x, y, z) => [o.x + c * x + s * z, o.y + y, o.z - s * x + c * z], cam = this.camera.cam;
    const st = Math.abs(Math.cos(phase)), g = rig.barrowG || 0, up = P ? P.up : 0, gy = P ? 0 : g; let hy = HOLD.hy + st * 0.012 * walk, hz = this.hz + Math.sin(phase * 2) * 0.012 * walk;
    let th = gripTilt(B, hy, gy); const axle = hz - tilted(B, B.gripY, B.gripZ, th)[1] - (P ? POUR.back - P.lift * 0.5 : 0) * up; if (P) th = mix(th, POUR.tilt - P.lift * 0.5, up) + P.shake;
    m.root.position.set(0, g, axle - B.wheelZ); m.root.rotation.y = 0; m.pivot.rotation.x = th;
    const [y, z] = tilted(B, B.gripY, B.gripZ + HOLD.wrist, th), lean = up * Math.max(0, 0.2 - (P ? P.lift : 0) * 0.4); cam.position.x += s * lean; cam.position.z += c * lean; cam.position.y += up * 0.24; if (!calm) cam.rotation.z += Math.sin(phase) * 0.006 * walk;
    const sh = (k) => { const e = cam.position; return [e.x + c * k * 0.21 - s * 0.1, e.y - 0.25, e.z - s * k * 0.21 - c * 0.1]; };
    this.vm.holdAt({ side: [c, 0, -s], sh: [sh(1), sh(-1)], hands: [1, -1].map((k) => ({ p: W(k * B.gripX, g + y + 0.004, axle + z), axis: [s * Math.cos(th), -Math.sin(th), c * Math.cos(th)] })) });
  }
  // v: the cart you push, node: its model, dir: +1 = you stand behind it. false = its rim is out of reach
  holdCart(v, node, dir, walk, phase, calm) {
    const big = !!v.big, lok = v.t === 'lok', R = lok ? [0.3, 1.0, 0.69] : big ? [0.32, 1.158, 0.98] : [0.3, 1.04, 0.642], cam = this.camera.cam; node.computeWorldMatrix(true);
    const M = node.getWorldMatrix(), at = (x, y, z) => { const q = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(x, y, z), M); return [q.x, q.y, q.z]; }, H = [1, -1].map((k) => at(k * dir * R[0], R[1], -dir * R[2])), side = H[0].map((a, i) => (a - H[1][i]) / (2 * R[0])), f = [-side[2], 0, side[0]];
    const e = cam.position, d = Math.hypot((H[0][0] + H[1][0]) / 2 - e.x, (H[0][2] + H[1][2]) / 2 - e.z); if (d > 1.0 || Math.sin(this.camera.yaw) * f[0] + Math.cos(this.camera.yaw) * f[2] < 0.35) return false;
    if (!calm) { const surge = 0.03 * walk + Math.sin(phase * 2) * 0.02 * walk; e.x += f[0] * surge; e.z += f[2] * surge; e.y -= Math.abs(Math.cos(phase)) * 0.015 * walk; cam.rotation.z += Math.sin(phase) * 0.007 * walk; }
    this.vm.holdAt({ side, sh: [1, -1].map((k) => [e.x + side[0] * k * 0.21 - f[0] * 0.08, e.y - 0.24, e.z + side[2] * k * 0.21 - f[2] * 0.08]), hands: H.map((p, i) => ({ p, axis: side.map((a) => (i ? a : -a)) })) }); return true;
  }
  // what falls out of it (both views)
  fall(dt, rig, floorAt) {
    const P = this.P, m = rig.bucket;
    if (P && m && m.barrow && m.pivot) {
      const B = m.dims; for (const n of [rig.root, m.root, m.pivot]) n.computeWorldMatrix(true); const q = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, B.rim - 0.03 - B.wheelR, B.cz + B.d / 2 - B.wheelZ), m.pivot.getWorldMatrix()), yaw = rig.root.rotation.y, d = [Math.sin(yaw), Math.cos(yaw)];
      if (!P.stream) P.stream = new Schuettung(this.scene, { load: P.snap.load, half: B.w * 0.36, v: P.T.stay ? 2.4 : 0.8, n: 260, stay: P.T.stay ? 1 : 0, size: 0.95 }); if (P.fl === undefined || P.t < 0.45) P.fl = P.T.stay ? floorAt(q.x + d[0] * 0.5, q.y - 0.05, q.z + d[1] * 0.5) : (P.T.y ?? this.ctrl.y) + (P.T.top || 0);
      const rate = Math.min(1, P.rate); if (rate > 0.02) { P.onFlow(!P.ran, q, rate); P.ran = true; } P.stream.step(dt, { p: [q.x, q.y, q.z], a: [d[1], -d[0]], d, floor: Math.min(P.fl, q.y - 0.06) }, rate); this.lip = { p: [q.x, q.y, q.z], a: [d[1], -d[0]], d, floor: Math.min(P.fl, q.y - 0.06) };
    }
    for (const S of this.streams.slice()) { S.step(dt, S.H.length ? S.H[S.H.length - 1] : this.lip, 0); if (S.done || S.first === undefined) { S.dispose(); this.streams.splice(this.streams.indexOf(S), 1); } }
  }
}
