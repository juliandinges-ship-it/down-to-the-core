// the loose stones of 0.5.316: two rounded shapes, every stone turned and squashed its own way. Two draw calls for all of them.
import { lumpMat, markOf } from './brocken.js';
import { STONES } from '../game/steine.js';
const NEAR = 28;
export const stoneR = (kg) => 0.058 * Math.cbrt(kg / 0.5) * 1.35; // a little larger than real, or you would not find them in the grass
const rnd = (id, k) => { const v = Math.sin(id * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
export class StoneViews {
  constructor(scene, game) {
    this.game = game; this.t = 0; this.meshes = [0, 1].map((k) => {
      const m = BABYLON.MeshBuilder.CreateIcoSphere('stein' + k, { radius: 1, subdivisions: 3, flat: false, updatable: true }, scene), p = m.getVerticesData('position'), i = m.getIndices();
      for (let v = 0; v < p.length; v += 3) { const [x, y, z] = [p[v], p[v + 1], p[v + 2]], f = 1 + 0.13 * Math.sin(x * 2.6 + k * 2 + z) + 0.1 * Math.sin(y * 3.1 - x * 1.7 + k) + 0.07 * Math.sin(z * 4.3 + y * 2 + k * 3); p[v] = x * f; p[v + 1] = y * f; p[v + 2] = z * f; }
      const n = []; BABYLON.VertexData.ComputeNormals(p, i, n); m.setVerticesData('position', p); m.setVerticesData('normal', n);
      m.material = lumpMat(STONES.mat); m.isPickable = false; m.receiveShadows = true; m.setEnabled(false); m.thinInstanceRegisterAttribute('color', 4); return m; });
  }
  update(dt, x, z) {
    this.t -= dt; const v = this.game.stoneV; if (v === this.v && this.t > 0) return; this.v = v; this.t = 1;
    const L = (this.game.s.stones || []).filter((q) => Math.hypot(q.x - x, q.z - z) < NEAR), key = v + ':' + L.length + ':' + (L[0] ? L[0].id : 0) + ':' + (L.length ? L[L.length - 1].id : 0); if (key === this.key) return; this.key = key;
    this.meshes.forEach((m, k) => {
      const l = L.filter((q) => q.id % 2 === k); if (!l.length) { m.setEnabled(false); return; }
      const M = new Float32Array(l.length * 16), C = new Float32Array(l.length * 4), S = new BABYLON.Vector3(), P = new BABYLON.Vector3(), Q = new BABYLON.Quaternion();
      l.forEach((q, i) => { const r = stoneR(q.kg), a = (n) => rnd(q.id, n); S.set(r * (0.95 + 0.3 * a(1)), r * (0.62 + 0.2 * a(2)), r * (0.8 + 0.25 * a(3))); BABYLON.Quaternion.RotationYawPitchRollToRef(a(4) * 6.28, (a(5) - 0.5) * 0.5, (a(6) - 0.5) * 0.5, Q); P.set(q.x, q.y + S.y * 0.55, q.z);
        BABYLON.Matrix.Compose(S, Q, P).copyToArray(M, i * 16); const g = 0.82 + 0.45 * a(7), w = (a(8) - 0.4) * 0.16; C.set([g * (1 + w), g, g * (1 - w * 1.3), markOf(STONES.mat)], i * 4); });
      m.thinInstanceSetBuffer('matrix', M, 16, false); m.thinInstanceSetBuffer('color', C, 4, false); m.thinInstanceRefreshBoundingInfo(false); m.setEnabled(true); });
  }
}
