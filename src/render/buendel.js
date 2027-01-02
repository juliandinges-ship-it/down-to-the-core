// 0.5.262: equal machines are drawn together. Every part of a wind turbine, junction box, hopper, cart … that has the same shape and
// material becomes one mesh with thin instances: 15 turbines cost as many draw calls as one – in the picture and in every shadow cascade.
// The parts of each machine stay as they are (aiming, colliders, wheels and rotors use them), they are only not drawn themselves.
import { inPicture } from './bandgurt.js';

export const BUNDLE = new Set(['windrad', 'solar', 'akku', 'bleispeicher', 'generator', 'verteiler', 'strommast', 'geothermie', 'trichter', 'sieb', 'brecher', 'kiespresse', 'sortierer2', 'sortierer3', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3', 'lore', 'lok', 'pumpe']);
// same shape? name, number of points and a sum over all places (hoppers with other legs get their own bundle)
export function shapeKey(name, pos, count, mat) {
  let s = 0; for (let i = 0; i < pos.length; i++) s = (s * 31 + Math.round(pos[i] * 1000)) | 0;
  return [name, pos.length, count, s, mat].join('|');
}
// things that look different from machine to machine (load, material stream, glow) are never bundled
export const bundled = (type, name) => BUNDLE.has(type) && !/^(mv|lump|belt|heap)|glow/i.test(name || '');
// near things outside the picture still throw their shadow into it (as in schatten.js)
export const wanted = (planes, x, y, z, r, eye, shadows) => inPicture(planes, x, y, z, r + 0.5) || (!!shadows && !!eye && Math.hypot(x - eye.x, y - eye.y, z - eye.z) - r < 14 + 22 * r);

// one place into the buffer: the machine's matrix w, or own (copy on the machine) × w. true = something changed
export function write(buf, k, own, j, w) {
  let diff = false;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const v = Math.fround(own ? own[j + r * 4] * w[c] + own[j + r * 4 + 1] * w[4 + c] + own[j + r * 4 + 2] * w[8 + c] + own[j + r * 4 + 3] * w[12 + c] : w[r * 4 + c]);
    if (buf[k + r * 4 + c] !== v) { buf[k + r * 4 + c] = v; diff = true; }
  }
  return diff;
}

export class Bundles {
  // caster(mesh) = does it throw a shadow?, addCaster(mesh), shadows() = are shadows on?
  constructor(scene, opts = {}) { this.scene = scene; this.o = opts; this.groups = new Map(); this.of = new Map(); this.stats = { parts: 0, groups: 0, drawn: 0 }; }
  add(o) {
    const list = [];
    for (const m of o.node.getChildMeshes(false)) {
      if (!bundled(o.p.t, m.name) || !m.material || !m.getVerticesData || m.isVisible === false || (m.hasThinInstances && !m.dttcCopies)) continue; // (dttcCopies: a part that shows several times on one machine, e.g. the wheels)
      const pos = m.getVerticesData('position'), ind = m.getIndices && m.getIndices(); if (!pos || !(pos.length > 0) || !ind || !(ind.length > 0)) continue;
      const key = shapeKey(m.name, pos, ind.length, m.material.uniqueId) + (this.o.caster && this.o.caster(m) ? '|s' : '');
      let g = this.groups.get(key); if (!g) this.groups.set(key, (g = { key, items: [], mesh: null, on: false, buf: null, n: -1 }));
      const it = { o, m, g, own: m.dttcCopies || null, k: m.dttcCopies ? m.dttcCopies.length / 16 : 1 }; g.items.push(it); list.push(it); if (g.on) m.isVisible = false;
    }
    if (list.length) this.of.set(o, list);
  }
  remove(o) {
    for (const it of this.of.get(o) || []) { const g = it.g, i = g.items.indexOf(it); if (i >= 0) g.items.splice(i, 1);
      if (g.items.length < 2 && g.on) { g.on = false; g.mesh.isVisible = false; for (const q of g.items) q.m.isVisible = true; }
      if (!g.items.length) { if (g.mesh) g.mesh.dispose(); this.groups.delete(g.key); } }
    this.of.delete(o);
  }
  make(g) {
    const src = g.items[0].m, m = new BABYLON.Mesh('buendel_' + src.name, this.scene), vd = BABYLON.VertexData.ExtractFromMesh(src, true, true); vd.applyToMesh(m);
    m.material = src.material; m.receiveShadows = src.receiveShadows; m.hasVertexAlpha = src.hasVertexAlpha; m.useVertexColors = src.useVertexColors; m.sideOrientation = src.sideOrientation; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true;
    if (g.key.endsWith('|s') && this.o.addCaster) this.o.addCaster(m);
    return m;
  }
  // just before the picture is put together: the camera of this very frame counts
  update(planes, eye) {
    const S = this.stats, sh = !!(this.o.shadows && this.o.shadows()); S.parts = S.groups = S.drawn = 0;
    for (const g of this.groups.values()) {
      if (g.items.length < 2) continue;
      if (!g.mesh) { g.mesh = this.make(g); g.mesh.isVisible = false; }
      const need = g.items.reduce((a, it) => a + it.k, 0);
      if (!g.buf || g.buf.length < need * 16) { g.buf = new Float32Array(Math.ceil(need * 1.5) * 16); g.mesh.thinInstanceSetBuffer('matrix', g.buf, 16, false); g.n = -1; }
      let n = 0, fresh = g.n < 0;
      for (const it of g.items) {
        if (!it.o.node.isEnabled()) continue;
        const w = it.m.computeWorldMatrix(), b = it.m.getBoundingInfo().boundingSphere, c = b.centerWorld;
        if (!wanted(planes, c.x, c.y, c.z, b.radiusWorld, eye, sh)) continue;
        for (let j = 0; j < it.k; j++, n++) if (write(g.buf, n * 16, it.own, j * 16, w.m)) fresh = true;
      }
      if (fresh && n) { if (g.n < 0 || !g.mesh.thinInstancePartialBufferUpdate) g.mesh.thinInstanceBufferUpdated('matrix'); else g.mesh.thinInstancePartialBufferUpdate('matrix', n, 0); }
      if (n !== g.n) { g.n = n; g.mesh.thinInstanceCount = n; }
      // the single parts stay on show until the shader for the bundle is ready (otherwise they would blink)
      if (!g.on) { if (!n || !g.mesh.isReady(true, true)) continue; g.on = true; for (const it of g.items) it.m.isVisible = false; }
      g.mesh.isVisible = n > 0; S.groups++; S.parts += g.items.length; S.drawn += n;
    }
  }
}
