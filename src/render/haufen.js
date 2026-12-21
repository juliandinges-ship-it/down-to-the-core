// Heaps on the ground: a pile of single chunks (0.5.214). All heaps together share one mesh per material (thin instances),
// so the number of draw calls depends on the kinds of material, not on the number of heaps.
import { loadMat } from '../game/containers.js';
import { heapKg } from '../game/haufen.js';
import { heapChunks, chunkMatrix, HEAP_CHUNKS } from './haufenform.js';

export class HeapViews {
  constructor(scene, game) { this.scene = scene; this.game = game; this.views = new Map(); this.meshes = new Map(); this.t = 0; this.sig = ''; }
  // one stone with uneven corners, the same for all materials
  stone(mat) {
    const mesh = BABYLON.MeshBuilder.CreateIcoSphere('heapLump_' + mat, { radius: 1, subdivisions: 1, flat: true }, this.scene);
    const pos = mesh.getVerticesData && mesh.getVerticesData('position');
    if (pos && (ArrayBuffer.isView(pos) || Array.isArray(pos))) {   // corners that belong together move together
      for (let i = 0; i < pos.length; i += 3) {
        const v = Math.sin(Math.round(pos[i] * 100) * 12.9 + Math.round(pos[i + 1] * 100) * 78.2 + Math.round(pos[i + 2] * 100) * 37.7) * 43758.5;
        const f = 0.7 + (v - Math.floor(v)) * 0.6;
        pos[i] *= f; pos[i + 1] *= f; pos[i + 2] *= f;
      }
      mesh.updateVerticesData('position', pos);
      const nor = []; BABYLON.VertexData.ComputeNormals(pos, mesh.getIndices(), nor); mesh.updateVerticesData('normal', nor);
    }
    mesh.material = loadMat({ [mat]: 1 }); mesh.isPickable = false; mesh.receiveShadows = true; mesh.alwaysSelectAsActiveMesh = true;
    return mesh;
  }
  // called every frame; the heaps are only compared a few times a second
  update(dt, px, pz) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.2;
    const hs = this.game.s.heaps || [], seen = new Set();
    let sig = '';
    for (const h of hs) {
      seen.add(h.id);
      const d = Math.hypot(h.x - px, h.z - pz), thin = d > 90 ? 0 : d > 30 ? 0.45 : 1;
      const kg = heapKg(h), key = `${Math.round(kg * 2)}|${h.y}|${thin}|${Object.keys(h.load).length}`;
      let v = this.views.get(h.id);
      if (!v || v.key !== key) { v = { key, chunks: thin ? heapChunks(h, thin) : [] }; this.views.set(h.id, v); }
      sig += h.id + ':' + key + ';';
    }
    for (const id of this.views.keys()) if (!seen.has(id)) this.views.delete(id);
    if (sig === this.sig) return;
    this.sig = sig;
    let want = 0;
    for (const v of this.views.values()) want += v.chunks.length;
    const keep = Math.min(1, HEAP_CHUNKS.total / Math.max(1, want));   // too much at once: every heap gets thinner
    const by = new Map();
    for (const v of this.views.values()) for (const c of v.chunks.slice(0, Math.ceil(v.chunks.length * keep))) { let a = by.get(c.m); if (!a) by.set(c.m, (a = [])); a.push(c); }
    for (const m of by.keys()) if (!this.meshes.has(m)) this.meshes.set(m, this.stone(m));
    for (const [m, mesh] of this.meshes) {
      const list = by.get(m);
      mesh.setEnabled(!!list);
      if (!list) continue;
      const mats = new Float32Array(list.length * 16), cols = new Float32Array(list.length * 4);
      list.forEach((c, i) => { chunkMatrix(c, mats, i * 16); cols[i * 4] = cols[i * 4 + 1] = cols[i * 4 + 2] = c.tint; cols[i * 4 + 3] = 1; });
      mesh.thinInstanceSetBuffer('matrix', mats, 16, false);
      mesh.thinInstanceSetBuffer('color', cols, 4, false);
    }
  }
}
