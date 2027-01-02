// The ringing tablet in your own hands (0.5.371): while the call opens, both gloves lift it into view until it lies exactly where the call window (ui/anruf.js) appears,
// afterwards they put it away again. Only the picture in first person; the rules of the call are in game/anruf.js.
export const LIFT = { up: 0.62, down: 0.34, z: 0.27 }; // seconds · how far in front of the eyes it ends up (m)
const ease = (k) => k * k * (3 - 2 * k);
// k = 0 (below the picture) … 1 (in front of you). R: the call window { x, y, w, h } in pixels, H: height of the picture, W: its width, fov: of the camera (upright)
export function liftPose(k, R, W, H, fov) {
  const m = Math.tan(fov / 2) * LIFT.z / (H / 2), e = ease(Math.max(0, Math.min(1, k))), r = 1 - e;
  return { w: R.w * m, h: R.h * m, x: (R.x + R.w / 2 - W / 2) * m + 0.05 * r, y: (H / 2 - R.y - R.h / 2) * m - 0.36 * r, z: LIFT.z + 0.1 * r, tilt: 0.95 * r, roll: -0.22 * r };
}
// slab with round corners, front = -z (towards the eyes); inner: only the front face
export function slab(w, h, r, d, flat = false) {
  const o = { positions: [], normals: [], uvs: [], indices: [] }, P = [], N = 7;
  for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= N; i++) { const a = (a0 + i / N) * Math.PI / 2; P.push([cx * (w / 2 - r) + Math.cos(a) * r, cy * (h / 2 - r) + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
  const face = (z, n) => { const b = o.positions.length / 3; o.positions.push(0, 0, z); o.normals.push(0, 0, n); o.uvs.push(0.5, 0.5); for (const p of P) { o.positions.push(p[0], p[1], z); o.normals.push(0, 0, n); o.uvs.push(p[0] / w + 0.5, p[1] / h + 0.5); } for (let i = 0; i < P.length; i++) { const a = b + 1 + i, c = b + 1 + (i + 1) % P.length; o.indices.push(...(n < 0 ? [b, a, c] : [b, c, a])); } };
  face(-d / 2, -1); if (flat) return o; face(d / 2, 1);
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], b = o.positions.length / 3; for (const [v, z] of [[p, -d / 2], [q, -d / 2], [q, d / 2], [p, d / 2]]) { o.positions.push(v[0], v[1], z); o.normals.push(v[2], v[3], 0); o.uvs.push(0, 0); } o.indices.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  return o;
}
export class AnrufHand {
  constructor(scene, vm) { Object.assign(this, { scene, vm, k: 0, node: null, key: '' }); }
  get active() { return this.k > 0; }
  // picture and materials, loaded as soon as it rings
  ready() {
    const S = this.scene;
    if (!this.node) {
      this.node = new BABYLON.TransformNode('ruftablet', S); this.node.parent = this.vm.root; const c = this.mat = new BABYLON.StandardMaterial('ruftabletRand', S), s = this.glas = new BABYLON.StandardMaterial('ruftabletBild', S);
      c.diffuseColor = new BABYLON.Color3(0.03, 0.035, 0.04); c.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25); c.emissiveColor = new BABYLON.Color3(0.012, 0.014, 0.016); c.backFaceCulling = s.backFaceCulling = false;
      s.disableLighting = true; s.emissiveTexture = new BABYLON.Texture('assets/tablet/hanne_ruf.webp', S);
    }
  }
  build(w, h) {
    this.ready(); const key = w.toFixed(3) + h.toFixed(3); if (this.key === key) return; this.key = key; const S = this.scene;
    for (const m of this.parts || []) m.dispose();
    this.parts = [[slab(w, h, h * 0.07, 0.009), this.mat, 0], [slab(w - h * 0.05, h * 0.95, h * 0.05, 0, true), this.glas, -0.0052]].map(([d, mat, z], i) => { const m = new BABYLON.Mesh('ruftablet' + i, S), v = new BABYLON.VertexData(); Object.assign(v, d); v.applyToMesh(m); m.material = mat; m.parent = this.node; m.position.z = z; m.applyFog = false; this.vm.flag(m); return m; });
  }
  // open: the call window is there. R, W, H: see liftPose. Returns true if it has set the hands
  step(dt, open, R, W, H, fov) {
    this.k = Math.max(0, Math.min(1, this.k + (open ? dt / LIFT.up : -dt / LIFT.down))); if (R) this.R = R;
    if (!this.k || !this.R) { if (this.node) this.node.setEnabled(false); return false; }
    const q = liftPose(this.k, this.R, W, H, fov); this.build(q.w, q.h); this.node.setEnabled(true); this.node.position.set(q.x, q.y, q.z); this.node.rotation.set(q.tilt, 0, q.roll);
    this.vm.holdTablet(q); return true;
  }
}
