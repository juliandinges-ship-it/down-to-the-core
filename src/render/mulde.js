// The tub of a mine cart that tips over its long side and lets the load run out (0.5.346). While the cart just rolls it stays one body with the frame (no extra
// draw calls); only for the tipping it is exchanged for a frame and a loose tub, and the load for one whose surface stays at its natural slope and slides.
import { loadGeo, finish, fewStones, BALL, rnd } from './ladung.js';
import { TUB, TIP, level, slopeAt, tipStep, FULL, cut } from '../game/kippen.js';
import { Schuettung } from './schuettung.js';
import { stoneMix } from './schutt.js';
const Z = 0.64;
let shape = null;
export function tubLoadShape() {
  if (shape) return shape; const c = 0.03, nx = Math.ceil(1 / c) + 2, nz = Math.ceil((2 * Z - 0.05) / c) + 2, H = new Float32Array(nx * nz).fill(Infinity);
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const x = Math.abs((i + 0.5) * c - nx * c / 2); for (let q = 1; q < TUB.length; q++) if (x <= TUB[q][0]) { const a = TUB[q - 1], b = TUB[q]; H[j * nx + i] = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) + 0.004; break; } }
  shape = finish({ nx, nz, c, x0: -nx * c / 2, z0: -nz * c / 2, H, rim: 0.96 }); shape.dense = 1.7; return shape;
}
export const shownShare = (f) => Math.max(1, Math.round(f * 20)) / 20;   // (the load is drawn anew in steps of a twentieth)
const sum = (l) => { let a = 0; for (const m in l || {}) a += l[m]; return a; };
export class Kippmulde {
  // body: node the tub belongs to, whole: the merged meshes, split(): builds { frame: meshes, tub: meshes }, big: scale of the body
  constructor(scene, root, body, split, len = 1) { this.scene = scene; this.root = root; this.split = split; this.len = len; this.pin = new BABYLON.TransformNode('mulde', scene); this.pin.parent = body; this.pin.position.y = TIP.pin; this.tub = new BABYLON.TransformNode('muldeInnen', scene); this.tub.parent = this.pin; this.tub.position.y = -TIP.pin; this.K = null; }
  get busy() { return !!this.K; }
  // before / after: load of the cart; env: { side, floor(x, y, z), stay, onFlow(first, at, rate) }
  start(before, cap, env) {
    const f = Math.min(1, sum(before) / cap); if (f < 0.004) return; if (this.K) { this.K.hold = 0.4; this.K.cap = cap; return; }
    if (!this.parts) { this.whole = this.root.getChildMeshes(false).filter((m) => m.name.startsWith(this.name)); this.parts = this.split(this.tub); }
    this.env = env; const S = tubLoadShape(), g = loadGeo(S, before, shownShare(f), fewStones()), corners = (q) => BALL[!fewStones() && q.s > 0.034 ? 1 : 0].v.length, s = env.side; this.base = sum(before);
    const sheet = g.positions.length / 3 - g.stones.reduce((a, q) => a + corners(q), 0), P = g.positions; let e = 0, n = 0; const mid = []; for (let i = 0; i < sheet; i++) { const x = Math.abs(P[i * 3]); if (x > 0.3) { e += P[i * 3 + 1]; n++; } mid.push(P[i * 3 + 1]); }
    const y0 = n ? e / n : mid.length ? mid.reduce((a, b) => a + b, 0) / mid.length : 0.6, v0 = Math.max(0.02, Math.min(1, cut(0, y0).area / FULL));
    const lay = (x, y, z) => { const L = level(0, v0), w = Math.max(0.05, L.b[0]); return { u: Math.max(-1, Math.min(1, x / w)), h: y - L.a[1], z }; };
    this.g = g; this.sheet = sheet; this.v0 = v0; this.sk = []; for (let i = 0; i < sheet; i++) this.sk.push(lay(P[i * 3] * s, P[i * 3 + 1], P[i * 3 + 2])); this.st = g.stones.map((q) => ({ ...lay(q.x * s, q.y, q.z), x: q.x, y: q.y, m: corners(q), r: rnd(q.i, 77) })); this.slid = 0;
    this.pos = new Float32Array(P); this.nor = new Float32Array(g.normals); const d = new BABYLON.VertexData(); d.positions = this.pos; d.normals = this.nor; d.colors = g.colors; d.indices = g.indices;
    if (this.mesh) this.mesh.dispose(); this.mesh = new BABYLON.Mesh('muldeLadung', this.scene); d.applyToMesh(this.mesh, true); this.mesh.material = stoneMix(this.scene); this.mesh.parent = this.tub; this.mesh.receiveShadows = true; this.mesh.isPickable = false;
    this.K = { q: 0, k: 0, v: 1, real: 1, hold: 0.5, cap }; this.wob = 0;
    this.stream = new Schuettung(this.scene, { load: before, half: 0.57 * this.len, v: 0.95, n: 340, stay: env.stay, size: 1.1 });
    for (const m of this.whole) m.setEnabled(false); for (const m of [...this.parts.frame, ...this.parts.tub]) m.setEnabled(true);
  }
  // one frame; load = what the cart really holds now
  step(dt, load, node) {
    const K = this.K; if (!K) return false; K.real = Math.min(1, sum(load) / this.base); const was = K.q; tipStep(K, dt); const s = this.env.side;
    // it strikes the stop at the end of its way, and once more when it drops back
    if (was < 1 && K.q >= 1 || was > 0 && K.q <= 0) this.wob = 1; this.wt = this.wob === 1 ? 0 : (this.wt || 0) + dt; if (this.wob) this.wob = Math.max(0, 0.999 - this.wt / 0.5); const shake = this.wob ? Math.sin(this.wt * 38) * 0.035 * this.wob ** 2 : 0;
    const a = K.k * TIP.angle + shake * (K.q > 0.5 ? -1 : 1); this.pin.rotation.z = -s * a; this.pin.position.x = s * TIP.out * K.k; this.pin.position.y = TIP.pin + TIP.rise * K.k;
    this.slid += K.rate * 2.6; this.surface(a, K.v, s);
    const flow = Math.min(1, K.rate / Math.max(dt, 1e-3) / TIP.fast); node.computeWorldMatrix(true); this.pin.computeWorldMatrix(true); this.tub.computeWorldMatrix(true); const W = this.tub.getWorldMatrix(), V = (x, y, z) => BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(x, y, z), W);
    const p = V(s * 0.53, 1.05, 0), e = V(s * 0.53, 1.05, 1), l = Math.hypot(e.x - p.x, e.z - p.z) || 1, A = [(e.x - p.x) / l, (e.z - p.z) / l], D = [A[1] * s, -A[0] * s];
    if (this.flT === undefined || (this.flT -= dt) <= 0) { this.flT = 0.1; this.fl = this.env.floor(p.x + D[0] * 0.25, p.y - 0.05, p.z + D[1] * 0.25); }
    if (flow > 0.02) { this.env.onFlow(!this.ran, p, flow, dt); this.ran = true; } this.stream.step(dt, { p: [p.x, p.y, p.z], a: A, d: D, floor: Math.min(this.fl, p.y - 0.06) }, flow);
    if (K.q <= 0 && !this.wob && this.stream.done | !this.ran) { this.end(); return false; } return true;
  }
  end() { if (!this.K) return; this.K = null; this.ran = false; this.flT = undefined; this.stream.dispose(); this.mesh.dispose(); this.mesh = null; this.pin.rotation.z = 0; this.pin.position.set(0, TIP.pin, 0); for (const m of this.whole) m.setEnabled(true); for (const m of [...this.parts.frame, ...this.parts.tub]) m.setEnabled(false); }
  surface(angle, v, s) {
    const slope = slopeAt(angle), L = level(slope, v * this.v0), a = L.a, b = L.b, n = [-Math.sin(slope), Math.cos(slope)], left = Math.min(1, v * 1.15) * (1 - 0.35 * Math.min(1, slope)), { pos, nor, g } = this, P = g.positions, Q = g.normals, on = v > 0.012; this.mesh.isVisible = on; if (!on) return;
    const put = (u, h) => { const q = (u + 1) / 2; return [a[0] + (b[0] - a[0]) * q + n[0] * h, a[1] + (b[1] - a[1]) * q + n[1] * h]; }, cs = Math.cos(slope), sn = Math.sin(slope), sl = this.slid;
    this.sk.forEach((q, i) => { const r = Math.sin(q.u * 9 - sl * 8 + q.z * 5) * Math.sin(q.z * 11 + q.u * 4 - sl * 5) * 0.012 * Math.min(1, sl * 4) * (1 - q.u * q.u), [x, y] = put(q.u, q.h * left + r), k = i * 3; pos[k] = x * s; pos[k + 1] = y; pos[k + 2] = q.z; nor[k] = (Q[k] * s * cs - Q[k + 1] * sn) * s; nor[k + 1] = Q[k] * s * sn + Q[k + 1] * cs; nor[k + 2] = Q[k + 2]; });
    let k = this.sheet * 3;
    for (const q of this.st) { // stones ride on the sliding surface; over the lip they are gone (they go on in the falling stream), new ones come up at the top while there is enough left
      const w = (q.u + 1) / 2 + sl * (0.8 + q.r * 0.4), lap = Math.floor(w); let u = (w - lap) * 2 - 1, gr = lap ? Math.min(1, (u + 1) * 4) : 1; if (lap && q.r > v * 1.1) gr = 0; const c = put(u, q.h * left), t = slope - (sl ? (w - (q.u + 1) / 2) * 5 : 0), ct = Math.cos(t), st = Math.sin(t);
      for (let j = 0; j < q.m; j++, k += 3) { const dx = (P[k] - q.x) * gr * s, dy = (P[k + 1] - q.y) * gr; pos[k] = (c[0] + dx * ct - dy * st) * s; pos[k + 1] = c[1] + dx * st + dy * ct; pos[k + 2] = q.z + (P[k + 2] - q.z) * gr; nor[k] = (Q[k] * s * ct - Q[k + 1] * st) * s; nor[k + 1] = Q[k] * s * st + Q[k + 1] * ct; nor[k + 2] = Q[k + 2]; }
    }
    this.mesh.updateVerticesData('position', pos); this.mesh.updateVerticesData('normal', nor);
  }
}
