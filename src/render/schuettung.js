// What falls while something is tipped out (0.5.346): a coherent tongue of material that breaks up on its way down, and single stones and clods in it.
// Everything that leaves the lip is remembered with its time and place, so it keeps flying where it was let go while the lip moves on. One mesh, one draw call.
import { BALL, stone, rnd, SKIN } from './ladung.js';
import { markOf } from './brocken.js';
import { under } from './haufenform.js';
import { MATERIALS } from '../data/catalog.js';
import { stoneMix } from './schutt.js';
const G = 9.81, PERIOD = 1.35, NW = 20, NT = 18, clamp = (v) => Math.min(1, Math.max(0, v));
const wave = (a, b) => { const i = Math.floor(b), f = b - i, s = f * f * (3 - 2 * f); return rnd(a, i + 5000) * (1 - s) + rnd(a, i + 5001) * s; };
export class Schuettung {
  // o: { load, half (half width of the lip), v (speed at the lip), n (lumps), stay (0: gone where it lands, 1: lies on a grate for a moment, then falls through), size }
  constructor(scene, o) {
    Object.assign(this, { v: 0.9, n: 300, stay: 1, size: 1 }, o); this.t = 0; this.H = []; this.last = -9; const load = o.load, N = Object.keys(load).filter((m) => load[m] > 0).sort((a, b) => load[b] - load[a]), sum = N.reduce((a, m) => a + load[m], 0) || 1, hard = (m) => ((MATERIALS[m] || {}).hardness || 1) >= 3;
    const pick = (r) => { let s = 0; for (const m of N) { s += load[m] / sum; if (r <= s) return m; } return N[0]; }, rock = N.filter(hard).reduce((a, m) => a + load[m], 0) / sum; this.fine = 1 - 0.55 * rock; // (nearly only rock: hardly a closed tongue)
    this.p = []; const col = [], ind = [], soil = markOf(under(N.find((m) => !hard(m)) || N[0])) + SKIN; let nv = 0;
    for (let f = 0; f < 2; f++) for (let j = 0; j <= NT; j++) for (let i = 0; i <= NW; i++) { const q = 0.66 + rnd(i * 7 + f, j) * 0.3; col.push(q, q, q, soil); if (i < NW && j < NT) { const a = nv, b = a + NW + 1; ind.push(...(f ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } nv++; }
    this.sheet = nv;
    for (let i = 0; i < this.n; i++) {
      const m = pick(rnd(i, 1)), h = hard(m), s = this.size * (h ? 0.02 + 0.05 * rnd(i, 4) ** 2 : 0.011 + 0.03 * rnd(i, 4) ** 1.6), st = stone(i, false), q = (0.72 + rnd(i, 22) * 0.42) * 0.8, k0 = nv;
      this.p.push({ s, st, te: rnd(i, 5) * PERIOD, w: rnd(i, 6) * 2 - 1, v: 0.75 + rnd(i, 7) * 0.6, side: (rnd(i, 8) - 0.5) * 0.5, up: rnd(i, 9) * 0.35, ax: rnd(i, 10) * 6.28, spin: 3 + rnd(i, 11) * 8, r: rnd(i, 13), wait: h ? 0.15 + rnd(i, 12) * 0.4 : 0.05 + rnd(i, 12) * 0.25 });
      for (let j = 0; j < st.pos.length; j += 3) { col.push(q, q, q, markOf(m)); nv++; } for (const [a, b, d] of BALL[0].f) ind.push(k0 + a, k0 + d, k0 + b);
    }
    this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); const d = new BABYLON.VertexData(); d.positions = this.pos; d.normals = this.nor; d.colors = col; d.indices = ind;
    this.mesh = new BABYLON.Mesh('schuettung', scene); d.applyToMesh(this.mesh, true); this.mesh.material = stoneMix(scene); this.mesh.alwaysSelectAsActiveMesh = true; this.mesh.isPickable = false; this.mesh.receiveShadows = true; this.mesh.isVisible = false;
  }
  // one frame. lip: { p: middle of the lip [x,y,z], a: along the lip (unit, x/z), d: outwards (unit, x/z), floor }, rate 0 … 1 = how much runs over it right now
  step(dt, lip, rate) {
    this.t += dt; const H = this.H; if (rate > 0.01) { this.last = this.t; if (this.first === undefined) this.first = this.t; }
    H.push({ t: this.t, rate, ...lip }); while (H.length > 2 && H[0].t < this.t - 2.6) H.shift(); this.draw();
  }
  get done() { return this.first !== undefined && this.t - this.last > 1.6; }
  at(te) { const H = this.H; if (!H.length || te < H[0].t) return null; let i = H.length - 1; while (i > 0 && H[i].t > te) i--; return H[i]; }
  draw() {
    const t = this.t, M = this.mesh, on = (M.isVisible = this.first !== undefined && !this.done); if (!on) return; const { pos, nor } = this; let k = 0;
    // the tongue: row j left the lip age[j] seconds ago
    const old = Math.min(0.75, t - this.first), young = Math.max(0, t - this.last), rows = [];
    for (let j = 0; j <= NT; j++) { const age = young + Math.max(0, old - young) * j / NT, L = this.at(t - age) || this.H[0]; rows.push({ age, L, T: this.fall(L, 0) }); }
    for (let f = 0; f < 2; f++) for (let j = 0; j <= NT; j++) { const { age, L, T } = rows[j], a = Math.min(age, T), out = Math.min(0.3, Math.max(0, age - T)), te = t - age, end = Math.min(1, j / 3, 1) * Math.min(1, (NT - j) / 3), thin = 1 - 0.55 * clamp(age / (T + 0.01));
      for (let i = 0; i <= NW; i++, k += 3) {
        const w = i / NW * 2 - 1, n = wave(i, te * 13) * 0.6 + wave(i >> 1, te * 7 + 40) * 0.4, rag = clamp((1 - Math.abs(w)) * 5 + n * 1.4 - 0.7), th = 0.075 * this.size * L.rate ** 0.5 * this.fine * rag * thin * (0.35 + n) * (j ? Math.max(0.12, end) : 0.6) * (1 - out / 0.3), go = this.v * a * (0.9 + n * 0.25) + out * 0.8;
        const y = age < T ? L.p[1] - G / 2 * a * a : L.floor + 0.012, sg = f ? -1 : 1, W = w * this.half * (0.94 + 0.1 * n);
        pos[k] = L.p[0] + L.d[0] * (go + sg * th * 0.7) + L.a[0] * W; pos[k + 1] = Math.max(L.floor + 0.004, y + (f ? -0.2 : 0.7) * th); pos[k + 2] = L.p[2] + L.d[1] * (go + sg * th * 0.7) + L.a[1] * W; }
    }
    for (let f = 0; f < 2; f++) for (let j = 0; j <= NT; j++) for (let i = 0; i <= NW; i++) { // normals from the neighbours
      const id = (jj, ii) => (f * (NT + 1) * (NW + 1) + jj * (NW + 1) + ii) * 3, a = id(Math.max(0, j - 1), i), b = id(Math.min(NT, j + 1), i), c = id(j, Math.max(0, i - 1)), d = id(j, Math.min(NW, i + 1)), o = id(j, i), u = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], v = [pos[d] - pos[c], pos[d + 1] - pos[c + 1], pos[d + 2] - pos[c + 2]];
      let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; const L = rows[j].L, l = Math.hypot(x, y, z) || 1, out = (x * L.d[0] + y * 0.5 + z * L.d[1]) * (f ? -1 : 1) < 0 ? -1 : 1; nor[o] = x / l * out; nor[o + 1] = y / l * out; nor[o + 2] = z / l * out; }
    for (const p of this.p) {
      const n = Math.floor((t - p.te) / PERIOD); let te = p.te + n * PERIOD, L = this.at(te); if (!L || te > this.last || te < this.first || p.r > 0.25 + L.rate) L = null;
      let x = 0, y = -999, z = 0, r = p.ax;
      if (L) { const age = t - te, T = this.fall(L, p.up), c = Math.min(age, T), roll = Math.min(Math.max(0, age - T), 0.25), go = this.v * p.v * (c + roll * 0.7), sd = p.w * this.half * 0.96 + p.side * (c + roll); x = L.p[0] + L.d[0] * go + L.a[0] * sd; z = L.p[2] + L.d[1] * go + L.a[1] * sd; r += (c + roll) * p.spin;
        y = age < T ? L.p[1] + p.up * c - G / 2 * c * c : L.floor + p.s * 0.6; const over = age - T - (this.stay ? p.wait : 0); if (over > 0) { y = this.stay ? y - G / 2 * over * over : -999; if (y < L.floor - 1.7) y = -999; } }
      const cr = Math.cos(r), sr = Math.sin(r), cy = Math.cos(p.ax), sy = Math.sin(p.ax), P = p.st.pos, Q = p.st.nor;
      for (let j = 0; j < P.length; j += 3, k += 3) { let Y = P[j + 1] * cr - P[j + 2] * sr, Z = P[j + 1] * sr + P[j + 2] * cr; pos[k] = x + (P[j] * cy + Z * sy) * p.s; pos[k + 1] = y + Y * p.s; pos[k + 2] = z + (Z * cy - P[j] * sy) * p.s; Y = Q[j + 1] * cr - Q[j + 2] * sr; Z = Q[j + 1] * sr + Q[j + 2] * cr; nor[k] = Q[j] * cy + Z * sy; nor[k + 1] = Y; nor[k + 2] = Z * cy - Q[j] * sy; }
    }
    M.updateVerticesData('position', pos); M.updateVerticesData('normal', nor);
  }
  fall(L, up) { return (up + Math.sqrt(up * up + 2 * G * Math.max(0.01, L.p[1] - L.floor))) / G; }
  dispose() { this.mesh.dispose(); }
}
