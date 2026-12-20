// Heaps on the ground (0.5.205): one flattened dome per heap, in the colour of its main material. Only heaps near the player are drawn.
import { loadMat } from '../game/containers.js';
import { heapKg, heapSize } from '../game/haufen.js';

export class HeapViews {
  constructor(scene, game) { this.scene = scene; this.game = game; this.views = new Map(); this.t = 0; }
  // called every frame; the heaps are only compared a few times a second
  update(dt, px, pz) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.2;
    const hs = this.game.s.heaps || [], seen = new Set();
    for (const h of hs) {
      seen.add(h.id);
      let v = this.views.get(h.id);
      if (Math.hypot(h.x - px, h.z - pz) > 90) { if (v) v.mesh.setEnabled(false); continue; }
      const kg = heapKg(h);
      if (!v) {
        const mesh = BABYLON.MeshBuilder.CreateSphere('heap' + h.id, { diameter: 2, segments: 8 }, this.scene);
        mesh.isPickable = false; mesh.rotation.y = (h.id * 2.399) % 6.283;
        v = { mesh, kg: -1 }; this.views.set(h.id, v);
      }
      v.mesh.setEnabled(true);
      if (Math.abs(kg - v.kg) > 0.01 * Math.max(1, v.kg) || v.y !== h.y) {
        const z = heapSize(kg);
        v.mesh.scaling.set(z.r, z.h, z.r); v.mesh.position.set(h.x, h.y, h.z); v.kg = kg; v.y = h.y;
      }
      v.mesh.material = loadMat(h.load);
    }
    for (const [id, v] of this.views) if (!seen.has(id)) { v.mesh.dispose(); this.views.delete(id); }
  }
}
