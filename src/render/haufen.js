// Heaps on the ground: a pile of single chunks (0.5.214). All heaps together share one mesh per material (thin instances),
// so the number of draw calls depends on the kinds of material, not on the number of heaps.
import { loadMat } from '../game/containers.js';
import { heapKg, heapShape } from '../game/haufen.js';
import { ingotMesh, palletMesh, isBar, barCoreMat, meshOf } from './barren.js';
import { isCrystal, crystal } from './brocken.js';
import { sideStock } from '../game/palette.js';
import { heapChunks, chunkMatrix, coreHeight, palletTop, fallChunks, tossAt, suckAt, carsAt, HEAP_CHUNKS } from './haufenform.js';

export class HeapViews {
  constructor(scene, game, colliders = null) { this.col = colliders; this.hits = new Map(); this.scene = scene; this.game = game; this.views = new Map(); this.meshes = new Map(); this.t = 0; this.sig = ''; this.falls = new Map(); this.flying = []; this.flyers = new Map(); }
  // loosened rock on its way from the face to the pile beside / behind you (0.5.275): a few stones per strike hop low over the ground
  toss(m, from, to, n = 4) {
    for (let i = 0; i < n && this.flying.length < 48; i++) {
      const a = Math.random() * 6.28, r = Math.random() * 0.5, d = Math.hypot(to.x - from.x, to.z - from.z);
      this.flying.push({ m, t: -i * 0.05, dur: 0.45 + Math.min(0.6, d * 0.08), a: [from.x + (Math.random() - 0.5) * 0.4, from.y, from.z + (Math.random() - 0.5) * 0.4], b: [to.x + Math.cos(a) * r, to.y + 0.25, to.z + Math.sin(a) * r], s: 0.03 + Math.random() * 0.04, side: (0.55 + Math.random() * 0.25) * (Math.random() < 0.5 ? -1 : 1), spin: Math.random() * 6 });
    }
  }
  // into the vacuum: from the heap at `from` into the nozzle; mouth() = where that is right now
  suck(m, from, mouth, n = 5, big = 1) {
    for (let i = 0; i < n && this.flying.length < 90; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.5 * big; this.flying.push({ m, mouth, t: -Math.random() * 0.16, dur: 0.34 + Math.random() * 0.24, a: [from.x + Math.cos(a) * r, from.y + 0.04 + Math.random() * 0.08, from.z + Math.sin(a) * r], b: mouth(), s: 0.02 + Math.random() ** 2 * 0.035 * big, w: (0.1 + Math.random() * 0.14) * big, spin: Math.random() * 6 }); }
  }
  drawToss(dt) {
    if (!this.flying.length && !this.tossOn) return;
    for (const f of this.flying) f.t += Math.min(0.05, dt);
    this.flying = this.flying.filter((f) => f.t < f.dur);
    this.tossOn = this.flying.length > 0;
    const by = new Map();
    for (const f of this.flying) if (f.t > 0) { let l = by.get(f.m); if (!l) by.set(f.m, (l = [])); if (f.mouth) f.b = f.mouth(); l.push(f.mouth ? suckAt(f) : tossAt(f)); }
    for (const m of by.keys()) if (!this.flyers.has(m)) this.flyers.set(m, this.stone(m));
    for (const [m, mesh] of this.flyers) {
      const l = by.get(m); mesh.setEnabled(!!l); if (!l) continue;
      const mats = new Float32Array(l.length * 16), cols = new Float32Array(l.length * 4).fill(1);
      l.forEach((c, i) => chunkMatrix(c, mats, i * 16));
      mesh.thinInstanceSetBuffer('matrix', mats, 16, false); mesh.thinInstanceSetBuffer('color', cols, 4, false);
    }
  }
  // piece p was taken down, its load went into these heaps: [{ id, share }]
  fall(p, list) {
    for (const { id, share, at } of list) {
      let f = this.falls.get(id);
      if (!f) this.falls.set(id, (f = { t: 0, parts: [] }));
      else { for (const q of f.parts) q.share *= 1 - share; f.t = 0; }
      f.parts.push({ p, share, at });
    }
    this.t = 0;
  }
  // one stone with uneven corners, the same for all materials
  stone(mat) {
    if (isCrystal(mat)) { const c = meshOf(this.scene, 'heapLump_' + mat, crystal(mat)); c.material = loadMat({ [mat]: 1 }); c.alwaysSelectAsActiveMesh = true; return c; }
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
  bar(mat) { const m = ingotMesh(this.scene, 'heapLumpBar_' + mat); m.material = loadMat({ [mat]: 1 }); m.alwaysSelectAsActiveMesh = true; return m; }
  pallet() { const m = palletMesh(this.scene); m.alwaysSelectAsActiveMesh = true; return m; }
  // you walk around a pallet
  hit(h) {
    if (!this.col) return; let c = this.hits.get(h.id); if (!c) { this.hits.set(h.id, (c = { obb: true, x0: -0.6, x1: 0.6, z0: -0.4, z1: 0.4, prop: true })); this.col.push(c); }
    c.x = h.x; c.z = h.z; c.c = Math.cos(h.yaw || 0); c.s = Math.sin(h.yaw || 0); c.minY = h.y - 0.3; c.maxY = h.y + palletTop(heapKg(h));
  }
  // the solid mound under the pieces: radius 1, height 1, with a skirt that reaches into the ground (slopes, edges)
  core(mat) {
    const mesh = new BABYLON.Mesh('heapLumpCore_' + mat, this.scene);
    const seg = 20, rings = [0, 0.2, 0.4, 0.55, 0.7, 0.83, 0.93, 1], pos = [], uv = [], ind = [], nor = [];
    const all = [...rings.map((r) => [r, coreHeight(r)]), [1.02, -0.6]];
    for (const [r, y] of all) for (let j = 0; j <= seg; j++) { const a = (j % seg) / seg * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(Math.cos(a) * r, Math.sin(a) * r); }
    for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < seg; j++) { const p = i * (seg + 1) + j, q = p + seg + 1; ind.push(p, q, p + 1, p + 1, q, q + 1); }
    BABYLON.VertexData.ComputeNormals(pos, ind, nor);
    const vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.normals = nor; vd.uvs = uv; vd.applyToMesh(mesh);
    mesh.material = isBar(mat) ? barCoreMat() : loadMat({ [mat]: 1 }); mesh.isPickable = false; mesh.receiveShadows = true; mesh.alwaysSelectAsActiveMesh = true;
    return mesh;
  }
  // the ground around a heap, sampled on a small grid and smoothed between the points
  ground(h) {
    const g = this.game.world && this.game.world.floorY;
    if (!g) return null;
    const R = heapShape(h.load).r * 1.3, N = 6, v = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const y = g.call(this.game.world, h.x - R + 2 * R * i / N, h.y + 0.6, h.z - R + 2 * R * j / N); v.push(Number.isFinite(y) ? y : h.y - 2.5); }
    return (x, z) => {
      const u = Math.max(0, Math.min(N - 1e-6, (x - h.x + R) / (2 * R) * N)), w = Math.max(0, Math.min(N - 1e-6, (z - h.z + R) / (2 * R) * N));
      const i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, at = (p, q) => v[p * (N + 1) + q];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  }
  // called every frame; the heaps are only compared a few times a second, but drawn every frame while something falls
  update(dt, px, pz) {
    this.drawToss(dt);
    const falling = this.falls.size > 0;
    for (const f of this.falls.values()) f.t += Math.min(0.05, dt);
    this.t -= dt; if (this.t > 0 && !falling) return; this.t = 0.2;
    const hs = [...(this.game.s.heaps || []), ...sideStock(this.game.s)], seen = new Set();
    let sig = '';
    for (const h of hs) {
      seen.add(h.id); if (h.pal) this.hit(h);
      const d = Math.hypot(h.x - px, h.z - pz), thin = d > 90 ? 0 : d > 30 ? 0.45 : 1;
      const cars = thin && !h.pal ? carsAt(h, this.game.s.placed) : [];
      const kg = heapKg(h), key = `${Math.round(kg * 2)}|${h.y}|${thin}|${Object.keys(h.load).map((m) => (h.pal ? m[0] + Math.round(h.load[m]) : '')).join() + Object.keys(h.load).length}|${cars.map((c) => Math.round(c.x * 4) + ':' + Math.round(c.z * 4)).join()}`;
      let v = this.views.get(h.id);
      if (!v || v.key !== key) { v = { key, kg, chunks: thin ? heapChunks(h, thin, h.pal ? null : this.ground(h), cars) : [] }; this.views.set(h.id, v); }
      sig += h.id + ':' + key + ';';
    }
    for (const [id, c] of this.hits) if (!seen.has(id)) { const i = this.col.indexOf(c); if (i >= 0) this.col.splice(i, 1); this.hits.delete(id); }
    for (const id of this.views.keys()) if (!seen.has(id)) this.views.delete(id);
    for (const id of this.falls.keys()) if (!seen.has(id)) this.falls.delete(id);
    if (sig === this.sig && !falling) return;
    this.sig = sig;
    const shown = [];
    for (const [id, v] of this.views) {
      const f = this.falls.get(id);
      if (!f) { shown.push(v.chunks); continue; }
      const r = fallChunks(v.chunks, f.parts, f.t, v.kg);
      shown.push(r.chunks);
      if (r.done) this.falls.delete(id);
    }
    let want = 0;
    for (const c of shown) want += c.length;
    const keep = Math.min(1, HEAP_CHUNKS.total / Math.max(1, want));   // too much at once: every heap gets thinner
    const by = new Map();
    for (const list of shown) for (const c of list.slice(0, Math.ceil(list.length * keep))) { const k = c.pallet ? 'pallet:' : (c.core ? 'core:' : c.bar ? 'bar:' : '') + c.m; let a = by.get(k); if (!a) by.set(k, (a = [])); a.push(c); }
    for (const m of by.keys()) if (!this.meshes.has(m)) this.meshes.set(m, m === 'pallet:' ? this.pallet() : m.startsWith('core:') ? this.core(m.slice(5)) : m.startsWith('bar:') ? this.bar(m.slice(4)) : this.stone(m));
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
