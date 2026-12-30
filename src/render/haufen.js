// Heaps on the ground: a pile of single chunks (0.5.214). All heaps together share one mesh per material (thin instances),
// so the number of draw calls depends on the kinds of material, not on the number of heaps.
import { loadMat } from '../game/containers.js';
import { heapKg, shapeOf } from '../game/haufen.js';
import { ingotMesh, palletMesh, isBar, barCoreMat, meshOf } from './barren.js';
import { stoneMesh, stoneMat, moundMesh, setStoneQuality } from './schutt.js';
import { applyCut, liveHeap, biteHeap, settle, follow, trim, sag } from './schuttform.js';
import { setLoadQuality } from './ladung.js';
import { isCrystal, crystal } from './brocken.js';
import { sideStock } from '../game/palette.js';
import { heapChunks, chunkMatrix, coreHeight, palletTop, fallChunks, tossAt, suckAt, carsAt, HEAP_CHUNKS } from './haufenform.js';

export class HeapViews {
  constructor(scene, game, colliders = null, quality = 'hoch') { setStoneQuality(quality); setLoadQuality(quality); this.max = { niedrig: 800, mittel: 1300, ultra: 2400 }[quality] || 1700; this.ver = 0; this.col = colliders; this.hits = new Map(); this.scene = scene; this.game = game; this.views = new Map(); this.meshes = new Map(); this.t = 0; this.sig = ''; this.falls = new Map(); this.flying = []; this.flyers = new Map(); }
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
  // a shovel went into heap id at (x, z); it bites after `wait` seconds, when the blade is really there
  bite(id, x, z, kg, wait = 0, y = 0, roll = true) { (this.bites = this.bites || []).push({ id, x, z, kg, y, roll, t: wait }); }
  shovel(dt) {
    for (const b of this.bites || []) if ((b.t -= dt) <= 0) { b.done = true; const v = this.views.get(b.id), h = (this.game.s.heaps || []).find((q) => q.id === b.id); if (!v || !h || (!v.live && !h.cut)) continue;
      if (!h.cut) { biteHeap(v, b.x, b.z, b.kg, heapKg(h)); v.moving = true; } const m = Object.keys(h.load)[0], ox = b.x - h.x, oz = b.z - h.z, l = Math.hypot(ox, oz) || 1, R = shapeOf(h).r;   // some roll down over the rim of the hollow
      for (let i = 0; b.roll && i < 7 && this.flying.length < 60; i++) { const w = (Math.random() - 0.5) * 0.5, up = 0.12 + Math.random() * 0.16, go = Math.min(0.75, Math.max(0.15, R - l + 0.15)) * (0.35 + Math.random() * 0.65); const at = (d, s) => [b.x + ox / l * d - oz / l * s, b.z + oz / l * d + ox / l * s], p = at(-up, w), q = at(go, w * 1.6); this.flying.push({ m, t: -Math.random() * 0.18, dur: 0.45 + Math.random() * 0.35, a: [p[0], b.y + 0.12, p[1]], b: [q[0], Math.max(h.y + 0.04, b.y - go * 0.75), q[1]], s: 0.018 + Math.random() ** 2 * 0.035, side: 0, slope: true, spin: Math.random() * 6 }); } }
    if (this.bites) this.bites = this.bites.filter((b) => !b.done); let on = false;
    for (const v of this.views.values()) if (v.live) { const was = v.live.on; v.live.on = settle(v.live, dt); if (was || v.live.on) { v.moving = true; on = true; } } return on;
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
  // one broken stone (or crystal), turned and stretched its own way in every place
  stone(mat) {
    if (isCrystal(mat)) { const c = meshOf(this.scene, 'heapLump_' + mat, crystal(mat)); c.material = loadMat({ [mat]: 1 }); c.alwaysSelectAsActiveMesh = true; return c; }
    return stoneMesh(this.scene, mat, false);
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
    mesh.material = isBar(mat) ? barCoreMat() : stoneMat(this.scene, mat, true); mesh.isPickable = false; mesh.receiveShadows = true; mesh.alwaysSelectAsActiveMesh = true;
    return mesh;
  }
  // the ground around a heap, sampled on a small grid and smoothed between the points
  ground(h) {
    const g = this.game.world && this.game.world.floorY;
    if (!g) return null;
    const R = shapeOf(h).r * 1.3, N = 6, v = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const y = g.call(this.game.world, h.x - R + 2 * R * i / N, h.y + 0.6, h.z - R + 2 * R * j / N); v.push(Number.isFinite(y) ? y : h.y - 2.5); }
    return (x, z) => {
      const u = Math.max(0, Math.min(N - 1e-6, (x - h.x + R) / (2 * R) * N)), w = Math.max(0, Math.min(N - 1e-6, (z - h.z + R) / (2 * R) * N));
      const i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, at = (p, q) => v[p * (N + 1) + q];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  }
  // a heap you have shovelled into: its stones stay where they are, the cut grows to where the rules say it is (0.5.345)
  cutView(h, v, thin, cars, key, kg, dt) {
    const { r } = shapeOf(h), bk = [h.k0, h.x, h.y, h.z, thin, key.split('|').slice(3).join()].join(), wait = (this.bites || []).some((b) => b.id === h.id), old = v && v.shown;
    const shown = h.cut.map((c) => { const q = old && old.find((o) => o.x === c.x && o.z === c.z), R0 = q ? q.R : v && !v.fresh && (old || v.live) ? Math.min(c.R, 0.1) : c.R, f = wait ? 0 : 1 - Math.exp(-Math.min(0.05, dt) * 6); return { x: c.x, z: c.z, R: Math.abs(c.R - R0) < 0.002 ? c.R : R0 + (c.R - R0) * f }; });
    if (shown.some((c, i) => c.R !== h.cut[i].R)) this.cutting = true;
    const sk = shown.map((c) => c.x + ',' + c.z + ',' + c.R).join(); if (v && v.bk === bk && v.sk === sk) return v;
    const base = v && v.bk === bk ? v.base : heapChunks(h, thin, this.ground(h), cars, null, this.max), n = { key, kg, bk, sk, base, shown, ver: ++this.ver, chunks: applyCut(h, r, base[0].sy, base, shown) };
    this.views.set(h.id, n); return n;
  }
  // called every frame; the heaps are only compared a few times a second, but drawn every frame while something falls
  update(dt, px, pz) {
    this.drawToss(dt);
    const falling = this.falls.size > 0;
    for (const f of this.falls.values()) f.t += Math.min(0.05, dt);
    const sliding = this.shovel(dt) || this.cutting; this.cutting = false; this.t -= dt; if (this.t > 0 && !falling && !sliding) return; this.t = 0.2;
    const hs = [...(this.game.s.heaps || []), ...sideStock(this.game.s)], seen = new Set();
    let sig = '';
    for (const h of hs) {
      seen.add(h.id); if (h.pal) this.hit(h);
      const d = Math.hypot(h.x - px, h.z - pz), thin = d > 90 ? 0 : d > 32 ? 0.16 : d > 18 ? 0.3 : d > 10 ? 0.55 : 1;
      const cars = thin && !h.pal ? carsAt(h, this.game.s.placed) : [];
      const kg = heapKg(h), key = `${Math.round(kg * 2)}|${h.y}|${thin}|${Object.keys(h.load).map((m) => (h.pal ? m[0] + Math.round(h.load[m]) : '')).join() + Object.keys(h.load).length}|${cars.map((c) => Math.round(c.x * 4) + ':' + Math.round(c.z * 4)).join()}`;
      let v = this.views.get(h.id);
      if (h.cut && thin) { v = this.cutView(h, v, thin, cars, key, kg, dt); sig += v.ver + ':' + h.id + ';'; continue; }
      if (!v || v.key !== key || v.moving) {
        this.ver++;
        if (thin === 1 && !h.pal && !Object.keys(h.load).some(isBar)) {   // near you: it knows which stones are gone and lets the others slide
          let L = v && v.live; if (!L || kg > L.kg0 * 1.02) L = liveHeap(kg, shapeOf(h).r); const on = L.on; if (!on || !L.gr) L.gr = this.ground(h);
          const bk = key + L.gone.size + ',' + L.turns; let C = on && L.bk === bk ? L.base : heapChunks(h, 1, L.gr, cars, L, this.max); if (!L.n0) L.n0 = C.length - 1; else if (!on) C = trim(L, C, kg);
          L.base = C; L.bk = bk; C = sag(C, L.dents); C[0] = { ...C[0], dents: L.dents };
          v = { key, kg, ver: this.ver, live: L, chunks: follow(L, C, on ? Math.min(0.05, dt) : Infinity) };
        } else v = { key, kg, ver: this.ver, chunks: thin ? heapChunks(h, thin, h.pal ? null : this.ground(h), cars, null, this.max) : [] };
        this.views.set(h.id, v);
      }
      if (v.live && v.live.on) sig += v.ver;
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
      if (!f) { shown.push({ v, C: v.chunks }); continue; }
      const r = fallChunks(v.chunks, f.parts, f.t, v.kg);
      shown.push({ v, C: r.chunks });
      if (r.done) this.falls.delete(id);
    }
    let want = 0;
    for (const q of shown) want += q.C.length;
    const keep = Math.min(1, HEAP_CHUNKS.total / Math.max(1, want));   // too much at once: every heap gets thinner
    const by = new Map(), sigs = new Map();   // every mesh is only filled again when one of its own heaps has changed
    for (const q of shown) {
      if (!q.v.by || q.v.keep !== keep || q.C !== q.v.chunks) { const g = new Map(); for (const c of q.C.slice(0, Math.ceil(q.C.length * keep))) { const k = c.pallet ? 'pallet:' : (c.core ? (c.own ? 'mound:' : 'core:') : c.grit ? 'grit:' : c.bar ? 'bar:' : '') + c.m; let a = g.get(k); if (!a) g.set(k, (a = [])); a.push(c); } q.v.by = g; q.v.keep = q.C === q.v.chunks ? keep : -1; q.v.gver = ++this.ver; }
      for (const [k, a] of q.v.by) { let l = by.get(k); if (!l) by.set(k, (l = [])); for (const c of a) l.push(c); sigs.set(k, (sigs.get(k) || '') + q.v.gver + ','); }
    }
    for (const m of by.keys()) if (!this.meshes.has(m)) this.meshes.set(m, m.startsWith('mound:') ? moundMesh(this.scene, m.slice(6), by.get(m).map((c) => ({ h: c.h, r: c.sx, hh: c.sy, dents: c.dents, holes: c.holes, tint: c.tint }))) : m.startsWith('grit:') ? stoneMesh(this.scene, m.slice(5), true) : m === 'pallet:' ? this.pallet() : m.startsWith('core:') ? this.core(m.slice(5)) : m.startsWith('bar:') ? this.bar(m.slice(4)) : this.stone(m));
    for (const [m, mesh] of this.meshes) {
      const list = by.get(m);
      mesh.setEnabled(!!list);
      if (!list) { mesh.dttcSig = ''; continue; }
      if (mesh.dttcSig === sigs.get(m)) continue; mesh.dttcSig = sigs.get(m);
      if (m.startsWith('mound:')) { moundMesh(this.scene, m.slice(6), list.map((c) => ({ h: c.h, r: c.sx, hh: c.sy, dents: c.dents, holes: c.holes, tint: c.tint })), mesh); continue; }
      const mats = new Float32Array(list.length * 16), cols = new Float32Array(list.length * 4);
      list.forEach((c, i) => { chunkMatrix(c, mats, i * 16); const w = c.warm || 0; cols[i * 4] = c.tint * (1 + w); cols[i * 4 + 1] = c.tint; cols[i * 4 + 2] = c.tint * (1 - w * 1.2); cols[i * 4 + 3] = 1; });
      mesh.thinInstanceSetBuffer('matrix', mats, 16, false);
      mesh.thinInstanceSetBuffer('color', cols, 4, false);
    }
  }
}
