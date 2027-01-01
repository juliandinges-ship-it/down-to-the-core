// The finds lying about (game/funde.js): per kind the parts of the model are merged by material and drawn as thin instances. Built the first time a kind is near you.
import { buildFund } from './fundmodelle.js';
import { FUNDE } from '../data/funde.js';
const NEAR = 16, LIFT = 0.006;   // m: small things are not drawn further away; they lie a little above the ground or they would sink into the relief
const size = (k) => (FUNDE[k].coin ? 2.2 : 1.15);   // a little larger than real, or you would not find them in the soil
export class FundViews {
  constructor(scene, game) { this.scene = scene; this.game = game; this.t = 0; this.kinds = {}; }
  parts(k) {
    if (this.kinds[k]) return this.kinds[k];
    const root = buildFund(k, this.scene, false), by = new Map(), out = [];
    for (const m of root.getChildMeshes(false)) { m.computeWorldMatrix(true); by.set(m.material, [...(by.get(m.material) || []), m]); }
    for (const [mat, L] of by) { const m = BABYLON.Mesh.MergeMeshes(L, true, true); if (!m) continue; m.name = 'fund_' + k; m.material = mat; m.receiveShadows = true; m.isPickable = false; m.setEnabled(false); out.push(m); }
    root.dispose(); return (this.kinds[k] = out);
  }
  // the drawn ground is a few centimetres above the calculated one (rounded corners): height and slope come from the triangles you see
  ground(L) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of L) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
    const best = new Map();
    for (const m of this.scene.meshes) {
      if (!m.name.startsWith('tgroup_')) continue; const B = m.getBoundingInfo().boundingBox; if (B.minimumWorld.x > x1 || B.maximumWorld.x < x0 || B.minimumWorld.z > z1 || B.maximumWorld.z < z0) continue;
      const P = m.getVerticesData('position'), I = m.getIndices(), o = m.position; if (!P || !I) continue;
      for (let i = 0; i < I.length; i += 3) {
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a] + o.x, bx = P[b] + o.x, cx = P[c] + o.x; if (ax < x0 && bx < x0 && cx < x0 || ax > x1 && bx > x1 && cx > x1) continue;
        const az = P[a + 2] + o.z, bz = P[b + 2] + o.z, cz = P[c + 2] + o.z; if (az < z0 && bz < z0 && cz < z0 || az > z1 && bz > z1 && cz > z1) continue;
        const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(det) < 1e-9) continue; const ay = P[a + 1] + o.y, by = P[b + 1] + o.y, cy = P[c + 1] + o.y;
        for (const q of L) {
          const u = ((q.x - ax) * (cz - az) - (cx - ax) * (q.z - az)) / det, v = ((bx - ax) * (q.z - az) - (q.x - ax) * (bz - az)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
          const y = ay + (by - ay) * u + (cy - ay) * v, was = best.get(q); if (Math.abs(y - q.y) > 0.3 || was && was.y > y) continue;
          best.set(q, { y, nx: -((by - ay) * (cz - az) - (cy - ay) * (bz - az)) / det, nz: -((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / det });
        }
      }
    }
    return best;
  }
  moved() { this.key = null; }   // the ground was drawn anew
  update(dt, x, z) {
    this.t -= dt; const v = this.game.findV; if (v === this.v && this.t > 0) return; this.v = v; this.t = 0.3;
    const L = (this.game.s.finds || []).filter((q) => Math.hypot(q.x - x, q.z - z) < NEAR), key = v + ':' + L.map((q) => q.id).join(); if (key === this.key) return; this.key = key;
    const G = L.length ? this.ground(L) : null;
    for (const k in FUNDE) {
      const l = L.filter((q) => q.k === k); if (!l.length) { for (const m of this.kinds[k] || []) m.setEnabled(false); continue; }
      const M = new Float32Array(l.length * 16), S = new BABYLON.Vector3(), P = new BABYLON.Vector3(), Q = new BABYLON.Quaternion(), A = new BABYLON.Quaternion(), N = new BABYLON.Vector3(), up = BABYLON.Vector3.Up();
      l.forEach((q, i) => {   // lying on the slope of the hole, turned its own way
        const g = G.get(q) || { y: q.y, nx: 0, nz: 0 }; N.set(g.nx, 1, g.nz).normalize(); S.setAll(size(k)); BABYLON.Quaternion.FromUnitVectorsToRef(up, N, A); BABYLON.Quaternion.RotationYawPitchRollToRef(q.id * 2.399, 0, 0, Q); A.multiplyToRef(Q, Q); P.set(q.x + N.x * LIFT, g.y + LIFT, q.z + N.z * LIFT);
        BABYLON.Matrix.Compose(S, Q, P).copyToArray(M, i * 16);
      });
      for (const m of this.parts(k)) { m.thinInstanceSetBuffer('matrix', M, 16, false); m.thinInstanceRefreshBoundingInfo(false); m.setEnabled(true); }
    }
  }
}
