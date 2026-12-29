// The running belt (0.5.222): fine cross ribs on the rubber that travel with the material. Only looks.
// All ribs of all belts are thin instances of one mesh, so the whole line costs one draw call.
import { arcOf, beltSize, freeEnds, flatLen, troughAt, END } from './belt.js';
import { pbr } from './materials.js';

// 0.5.260: how often a belt is drawn anew: every frame near you, every 2nd / 3rd further away, every 6th when it is out of the picture
export const beltPace = (dist, inView = true) => (!inView ? 6 : dist < 18 ? 1 : dist < 28 ? 2 : 3);
// is the ball (x, y, z, r) inside the picture? planes = scene.frustumPlanes
export const inPicture = (planes, x, y, z, r) => { if (planes) for (const q of planes) { const n = q.normal; if (n && n.x * x + n.y * y + n.z * z + q.d < -r) return false; } return true; };

export const RIB = { spacing: 0.4, length: 0.035, near: 30 };

// where the middle of the belt is, s metres along a piece (frame of its tilted part, like the lumps): origin and axes
export function beltPath(L, J = {}) {
  const ca = J.len ? J.len / L : 1, sa = (J.h || 0) / L, A0 = J.len && arcOf(J, 0, J.len, J.h || 0), A1 = J.len && arcOf(J, 1, J.len, J.h || 0);
  const za = -L / 2 + (J.cIn || 0) / ca, zb = L / 2 - (J.cOut || 0) / ca, s0 = za - (A0 ? A0.len : 0), W = zb + (A1 ? A1.len : 0) - s0;
  const tilt = (v) => [v[0], v[1] * ca - v[2] * sa, v[2] * ca + v[1] * sa];
  // free ends (0.5.231): the ribs go flat with the trough, round the drum and a little way back underneath
  const free = J.len ? freeEnds(J) : [false, false], R = END.R, more = Math.PI * R + 0.25 - R, zd = [-L / 2 + R, L / 2 - R];
  // between these two the belt is straight and its trough full: a rib there is only moved along (0.5.307)
  const F = flatLen(L), lo = Math.max(A0 ? za : -Infinity, free[0] ? -L / 2 + R + F : -Infinity) - s0, hi = Math.min(A1 ? zb : Infinity, free[1] ? L / 2 - R - F : Infinity) - s0;
  return { s0, W, lo, hi, pre: free[0] ? more : 0, post: free[1] ? more : 0, at(u) {
    const s = s0 + u;
    for (const k of [0, 1]) { const e = k ? 1 : -1, d = (s - zd[k]) * e; if (!free[k] || d <= 0) continue;
      const w = Math.min(Math.PI, d / R), rest = Math.max(0, d - Math.PI * R), c = Math.cos(w), n = Math.sin(w);
      return { o: [0, -R + c * (R + 0.003), zd[k] + e * n * (R + 0.003) - e * rest], x: [1, 0, 0], y: [0, c * 0.02, e * n * 0.02], z: [0, -e * n, c] }; }
    const q = troughAt(s, L, free); if (q < 1) return { o: [0, 0.005 * (1 - q), s], x: [1, 0, 0], y: [0, Math.max(0.02, q), 0], z: [0, 0, 1] };
    const A = s < za ? A0 : s > zb ? A1 : null;
    if (!A) return { o: [0, 0, s], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    const F = A.at(Math.max(0, Math.min(1, A === A0 ? (s - s0) / A.len : (s - zb) / A.len))), o = F([0, 0, 0]);
    return { o: tilt([o[0], o[1] - 0.5, o[2]]), x: tilt(F([1, 0, 0], 0)), y: tilt(F([0, 1, 0], 0)), z: tilt(F([0, 0, 1], 0)) };
  } };
}

// writes the ribs of one piece into buf (from index n on), world = 16 numbers of the piece; returns the new count
export function ribs(path, phase, world, buf, n) {
  const count = Math.max(1, Math.round(path.W / RIB.spacing)), step = path.W / count, w = world;
  const pre = path.pre || 0, end = path.W + (path.post || 0);
  for (let k = -Math.ceil(pre / step) - 1; (n + 1) * 16 <= buf.length; k++) {
    const u = (k + (phase % 1)) * step; if (u >= end - 1e-6) break; if (u < -pre) continue;
    if (u > path.lo && u < path.hi) { const s = path.s0 + u, o = n * 16; for (let q = 0; q < 12; q++) buf[o + q] = w[q]; for (let q = 0; q < 4; q++) buf[o + 12 + q] = s * w[8 + q] + w[12 + q]; n++; continue; }
    const f = path.at(u), rows = [[...f.x, 0], [...f.y, 0], [...f.z, 0], [...f.o, 1]];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const r = rows[i]; buf[n * 16 + i * 4 + j] = r[0] * w[j] + r[1] * w[4 + j] + r[2] * w[8 + j] + r[3] * w[12 + j]; }
    n++;
  }
  return n;
}

// only the part of the buffer that is drawn goes to the graphics card
export const upload = (mesh, n) => (mesh.thinInstancePartialBufferUpdate ? mesh.thinInstancePartialBufferUpdate('matrix', n, 0) : mesh.thinInstanceBufferUpdated('matrix'));

export class BeltRibs {
  constructor(scene, max = 2400, tall = false) { this.tall = tall;   // tall: the cleats of a steep belt (0.5.331)
    this.scene = scene; this.max = max; this.one = null; }
  set() {
    if (this.one) return this.one;
    // the rib follows the trough: flat in the middle, up the two sides
    const S = beltSize(), xs = [-S.W / 2 + 0.015, -S.f / 2, S.f / 2, S.W / 2 - 0.015], half = (S.W - S.f) / 2, pos = [], ind = [], nor = [];
    for (const z of [-RIB.length / 2, RIB.length / 2]) for (const x of xs) pos.push(x, Math.max(0, (Math.abs(x) - S.f / 2) / half) * S.rise + 0.005, z);
    for (let i = 0; i < 3; i++) ind.push(i, i + 4, i + 1, i + 1, i + 4, i + 5);
    for (let i = 0; i < 8; i++) nor.push(0, 1, 0);
    if (this.tall) { pos.length = ind.length = nor.length = 0; const y = (x) => Math.max(0, (Math.abs(x) - S.f / 2) / half) * S.rise, t = 0.0125, H = 0.095, X = [xs[0] * 0.92, xs[1], xs[2], xs[3] * 0.92];
      const quad = (a, b, c, d, n) => { const o = pos.length / 3; for (const v of [a, b, c, d]) { pos.push(...v); nor.push(...n); } ind.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      for (let i = 0; i < 3; i++) { const p = X[i], q = X[i + 1], a = y(p), b = y(q); for (const s of [-1, 1]) quad([p, a, s * t], [q, b, s * t], [q, b + H, s * t], [p, a + H, s * t], [0, 0, s]); quad([p, a + H, -t], [q, b + H, -t], [q, b + H, t], [p, a + H, t], [0, 1, 0]); } }
    const mesh = new BABYLON.Mesh('beltRibs', this.scene), vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.normals = nor; vd.applyToMesh(mesh);
    const mat = pbr(this.tall ? 'beltCleat' : 'beltRib', { color: this.tall ? '#2b2b2e' : '#55555a', roughness: 0.85 }); mat.backFaceCulling = false;
    mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
    const buf = new Float32Array(this.max * 16);
    mesh.thinInstanceSetBuffer('matrix', buf, 16, false); mesh.thinInstanceCount = 0; mesh.isVisible = false;
    return (this.one = { mesh, buf, n: 0 });
  }
  begin() { if (this.one) this.one.n = 0; }
  // the ribs of one piece are kept and only worked out anew when it is its turn
  keep(o, path, phase, world, fresh) {
    const s = this.set(); let k = o.ribs;
    if (!k || k.path !== path || (fresh && k.phase !== phase)) { if (!k || k.path !== path) k = o.ribs = { path, buf: new Float32Array((Math.ceil((path.W + (path.pre || 0) + (path.post || 0)) / RIB.spacing) + 6) * 16), n: 0 }; k.phase = phase; k.n = ribs(path, phase, world, k.buf, 0); }
    const n = Math.min(k.n, this.max - s.n); if (n > 0) { s.buf.set(k.buf.subarray(0, n * 16), s.n * 16); s.n += n; }
  }
  end() { const s = this.one; if (!s) return; s.mesh.isVisible = s.n > 0; s.mesh.thinInstanceCount = s.n; if (s.n) upload(s.mesh, s.n); }
}
