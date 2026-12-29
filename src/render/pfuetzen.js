// 0.5.330: the rain water in the pit (game/wasser.js): muddy pools with soft edges and rings of drops, thin streams on the way to the next lower place.
// One mesh and one material for all of it.
import { pbr, canvasTexture } from './materials.js';
import { paintNormal } from './textures.js';
class PoolPlugin extends BABYLON.MaterialPluginBase {
  constructor(m) { super(m, 'DttcPool', 240, { DTTC_POOL: false }); this._enable(true); }
  prepareDefines(d) { d.DTTC_POOL = true; } getClassName() { return 'DttcPoolPlugin'; }
}
const s01 = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// geometry of the pools and streams: positions, uv, colours (green 1: under the open sky, drops fall in; alpha: soft edge), indices. Pure, tested
export function poolGeo(W, flow) {
  const pos = [], uv = [], col = [], ind = [];
  for (const p of W.pools) {
    const id = new Map(), key = (i, k) => i + 1000 * k, deep = new Map(p.cells.map((c) => [key(c.i, c.k), p.now - c.y])); if (p.now - p.bottom < 0.004) continue;
    const at = (i, k) => { const q = key(i, k); if (id.has(q)) return id.get(q); const d = deep.get(q), x = W.X(i), z = W.Z(k); let a = d === undefined || d <= 0 ? 0 : 0.42 + 0.5 * s01(0, 0.1, d);
      if (a === 0 && W.g.sample(x, p.now + 0.12, z) > 0) a = 0.7;                    // a steep wall: the water goes right up to it
      const o = i + W.n * k, open = W.dug[o] < 2 && W.sky[o] < p.now + 0.3; pos.push(x, p.now, z); uv.push(x * 0.9, z * 0.9); col.push(1, open ? 1 : 0.9, 1, a); id.set(q, pos.length / 3 - 1); return pos.length / 3 - 1; };
    const quads = new Set(); for (const c of p.cells) for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) quads.add(key(c.i + a + 1, c.k + b + 1));
    for (const q of quads) { const k = Math.floor(q / 1000) - 1, i = q % 1000 - 1, a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1); ind.push(a, c, b, a, d, c); }
  }
  if (flow > 0.02) for (const s of W.streams) {
    const P = []; s.forEach((q, i) => { const n = s[i + 1]; P.push([q.x, q.y + 0.014, q.z]); if (n && q.y - n.y > 0.2) P.push([q.x * 0.4 + n.x * 0.6, q.y + 0.01, q.z * 0.4 + n.z * 0.6], [q.x * 0.35 + n.x * 0.65, n.y + 0.03, q.z * 0.35 + n.z * 0.65]); }); if (P.length < 3) continue;
    let len = 0, base = pos.length / 3; P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1, w = 0.085 + 0.035 * Math.sin(i * 0.9), e = Math.min(1, i / 2, (P.length - 1 - i) / 1.5 + 0.35); if (i) len += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1], q[2] - P[i - 1][2]);
      for (const [o, al] of [[-1, 0], [0, 0.6], [1, 0]]) { pos.push(q[0] - dz / h * w * o, q[1] - (o ? 0.012 : 0), q[2] + dx / h * w * o); uv.push(o * 0.12, -len * 0.1); col.push(1, 0.9, 1, al * flow * e); }
      if (i) for (const j of [0, 1]) { const n = base + i * 3 + j, m = n - 3; ind.push(m, n, m + 1, m + 1, n, n + 1); } });
  }
  return { pos, uv, col, ind };
}
export class PoolViews {
  constructor(scene, water, quality = 'hoch') { this.scene = scene; this.w = water; this.q = quality; this.mesh = null; this.ver = -1; this.flow = 0; this.t = 0; }
  build() {
    const m = pbr('regenwasser', { color: '#6b6352', roughness: 0.07, alpha: 0.96 }); m.metallic = 0; m.backFaceCulling = false; m.environmentIntensity = 1.25;
    if (this.q !== 'niedrig') { const n = this.tex = canvasTexture('pfuetzeN', paintNormal(128, (u, v) => { const T = Math.PI * 2; return (Math.sin(u * T * 2 + Math.sin(v * T) * 1.7) + Math.sin(v * T * 3 + Math.sin(u * T * 2) * 1.4) * 0.8 + Math.sin((u * 5 - v * 4) * T) * 0.35) * 0.2; }, 1.6), { linear: true }); n.level = 0.22; m.bumpTexture = n; }
    try { m.dttcPool = new PoolPlugin(m); } catch (e) { console.warn('no rings on the pools', e); }
    const q = this.mesh = new BABYLON.Mesh('regenwasser', this.scene); q.material = m; q.isPickable = false; q.receiveShadows = false; q.hasVertexAlpha = true; q.alwaysSelectAsActiveMesh = true;
  }
  update(dt, near = true) {
    const W = this.w, any = near && (W.pools.length > 0 || (W.flow > 0.02 && W.streams.length > 0)); if (!any) { if (this.mesh) this.mesh.setEnabled(false); return; }
    if (!this.mesh) this.build(); this.mesh.setEnabled(true); this.t -= dt; if (this.tex) this.tex.vOffset = (this.tex.vOffset + dt * 0.055) % 1;
    if (this.ver === W.ver && (this.t > 0 || (!W.moved && Math.abs(this.flow - W.flow) < 0.01))) return;
    this.t = 0.08; this.ver = W.ver; this.flow = W.flow; W.moved = false; const g = poolGeo(W, W.flow); if (!g.ind.length) { this.mesh.setEnabled(false); return; }
    const vd = new BABYLON.VertexData(); vd.positions = g.pos; vd.uvs = g.uv; vd.colors = g.col; vd.indices = g.ind; vd.normals = g.pos.map((_, i) => (i % 3 === 1 ? 1 : 0)); vd.applyToMesh(this.mesh, true); this.mesh.hasVertexAlpha = true;
  }
}
