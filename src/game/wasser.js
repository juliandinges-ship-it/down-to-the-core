// 0.5.330: rain gathers at the lowest spots of what was dug and runs on when somebody digs deeper (Julian's variant A). Looks only: nobody gets slower,
// nothing is lost. Like the weather it follows from seed, day and clock, so nothing is saved. Pure numbers, src/render/pfuetzen.js draws it.
import { weatherAt } from './wetter.js';
export const NASS = { cell: 0.4, depth: 0.2, in: 45, out: 300, deep: 45, hops: 6, pools: 14, cells: 700, thin: 0.02 };

// how much water has gathered, 0 … 1: full after 45 minutes of steady rain, gone about five hours (game time) after it
export function soak(seed, day, minute, rainAt = (d, m) => weatherAt(seed, d, m).rain) {
  const t = (day - 1) * 1440 + minute; let w = 0;
  for (let q = Math.max(0, Math.floor(t / 10) * 10 - 720); q < t; q += 10) { const d = Math.min(10, t - q), a = q + d / 2, r = rainAt(Math.floor(a / 1440) + 1, a % 1440); w = Math.min(1, Math.max(0, w + (r > 0.03 ? r / NASS.in : -1 / NASS.out) * d)); }
  return w;
}

class Heap { constructor() { this.a = []; } get size() { return this.a.length; }
  push(n) { const a = this.a; let i = a.push(n) - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].y <= n.y) break; a[i] = a[p]; i = p; } a[i] = n; }
  pop() { const a = this.a, top = a[0], n = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1].y < a[c].y) c++; if (a[c].y >= n.y) break; a[i] = a[c]; i = c; } a[i] = n; } return top; } }
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Wasser {
  constructor(grid) {
    this.g = grid; this.c = NASS.cell; this.n = Math.floor(grid.nx * grid.vs / this.c); this.x0 = grid.x0 + this.c / 2; this.z0 = grid.z0 + this.c / 2;
    this.sky = new Float32Array(this.n * this.n); this.dug = new Uint8Array(this.n * this.n); this.row = 0; this.rev = -1; this.ready = false; this.pools = []; this.streams = [];
  }
  X(i) { return this.x0 + i * this.c; } Z(k) { return this.z0 + k * this.c; }
  // the ground as the rain sees it, a few rows at a time (all of it: about 10 ms). true = one round is complete
  scan(rows = 8) {
    if (this.row === 0) { if (this.rev === this.g.rev && this.ready) return false; this.rev = this.g.rev; }
    for (let e = Math.min(this.n, this.row + rows); this.row < e; this.row++) for (let i = 0; i < this.n; i++) {
      const x = this.X(i), z = this.Z(this.row), h = this.g.heightAt(x, z), o = i + this.n * this.row;
      if (this.g.sample(x, h - 0.12, z) > 0) { this.sky[o] = h; this.dug[o] = 0; continue; }
      const r = this.g.raycast(x, h + 0.2, z, 0, -1, 0, NASS.deep, 0.12); this.sky[o] = r ? r.y : h - NASS.deep; this.dug[o] = r ? 1 : 2;   // 2: a deep shaft, the water is gone
    }
    if (this.row < this.n) return false; this.row = 0; this.ready = true; return true;
  }
  // hollows of the dug ground: [{ i, k, y, area }], the largest first. (Fill everything from the rim inwards: what lies lower than the filling is a hollow.)
  hollows() {
    const n = this.n, F = this.sky, L = new Float32Array(n * n).fill(1e9), H = new Heap(), done = new Uint8Array(n * n), out = [];
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (!i || !k || i === n - 1 || k === n - 1) { const o = i + n * k; L[o] = F[o]; H.push({ y: F[o], o }); }
    while (H.size) { const { o } = H.pop(); if (done[o]) continue; done[o] = 1; const i = o % n, k = (o / n) | 0; for (const [a, b] of N4) { const u = i + a, v = k + b; if (u < 0 || v < 0 || u >= n || v >= n) continue; const q = u + n * v; if (done[q]) continue; const l = Math.max(F[q], L[o]); if (l < L[q]) { L[q] = l; H.push({ y: l, o: q }); } } }
    const seen = new Uint8Array(n * n);   // every lowest point of its own (no lower neighbour) inside a hollow
    for (let s = 0; s < n * n; s++) { if (seen[s] || this.dug[s] !== 1 || L[s] - F[s] < 0.04) continue; const i = s % n, k = (s / n) | 0; let low = true;
      for (let b = -1; b <= 1 && low; b++) for (let a = -1; a <= 1; a++) { const u = i + a, v = k + b; if ((a || b) && u >= 0 && v >= 0 && u < n && v < n) { const q = u + n * v; if (F[q] < F[s] - 1e-4 || (Math.abs(F[q] - F[s]) <= 1e-4 && seen[q] === 2)) { low = false; break; } } }
      if (!low) continue; seen[s] = 2; out.push({ i, k, y: F[s], area: L[s] - F[s] }); }
    return out.sort((a, b) => a.y - b.y).slice(0, 60);
  }
  // the floor of the column (i, k), coming from the side at height y. null = wall, -Infinity = a hole without an end
  floor(i, k, y) {
    if (i < 0 || k < 0 || i >= this.n || k >= this.n) return null; const x = this.X(i), z = this.Z(k); let t = y;
    while (this.g.sample(x, t, z) > 0) { t += 0.1; if (t > y + 0.45) return null; }
    const r = this.g.raycast(x, t, z, 0, -1, 0, NASS.deep, 0.12); return r ? r.y : -Infinity;
  }
  // pour water in at a spot until it stands `depth` high. Runs over → on to the next lower place. Returns { pools, streams }
  pour(seed, depth) {
    const pools = [], streams = []; let at = { ...seed, up: null }, way = [], full = 0;
    for (let step = 0; step < 160 && full < NASS.hops; step++) {   // (downhill it goes on cell by cell, only real pools count)
      const H = new Heap(), seen = new Map(), cells = []; let level = at.y, out = null; const goal = at.y + depth, key = (i, k) => i + 1000 * k; H.push(at); seen.set(key(at.i, at.k), 1);
      while (H.size) {
        const c = H.pop(); if (c.y >= goal || cells.length >= NASS.cells) { level = goal; break; }
        if (c.y < at.y - 0.03) { out = c; break; }
        level = Math.max(level, c.y); cells.push(c);
        for (const [a, b] of N8) { const i = c.i + a, k = c.k + b, q = key(i, k); if (seen.has(q)) continue;
          if (a && b && this.floor(c.i + a, c.k, Math.max(level, c.y) + 0.06) === null && this.floor(c.i, c.k + b, Math.max(level, c.y) + 0.06) === null) continue;   // not through a corner of rock
          seen.set(q, 1); const y = this.floor(i, k, Math.max(level, c.y) + 0.06); if (y !== null) H.push({ i, k, y, up: c }); }
        if (!H.size) level = goal;
      }
      const wet = cells.filter((c) => c.y < level - 0.004);
      if (level - at.y > NASS.thin && wet.length) full++, pools.push({ i: at.i, k: at.k, bottom: at.y, level, cells: wet.map((c) => ({ i: c.i, k: c.k, y: c.y })) });
      if (!out) break;
      const path = []; for (let c = out; c; c = c.up) path.push({ x: this.X(c.i), y: Number.isFinite(c.y) ? c.y : (c.up ? c.up.y : at.y) - 6, z: this.Z(c.k) }); path.reverse(); way.push(...(way.length ? path.slice(1) : path));
      if (!Number.isFinite(out.y)) break; at = { i: out.i, k: out.k, y: out.y, up: null };
    }
    if (way.length > 1) streams.push(way); return { pools, streams };
  }
  // where water stands now, q = 0 … 1 (soak)
  find(q) {
    const depth = NASS.depth * q, pools = [], streams = []; if (depth < NASS.thin || !this.ready) return { pools, streams };
    const own = new Set(), id = (i, k, y) => i + 1000 * k + 1e6 * Math.round((y + 500) * 2);
    for (const h of this.hollows()) { if (pools.length >= NASS.pools) break; if (own.has(id(h.i, h.k, h.y))) continue;
      const r = this.pour(h, depth); for (const p of r.pools) { if (own.has(id(p.i, p.k, p.bottom)) || pools.some((o) => Math.abs(o.level - p.level) < 0.3 && o.cells.some((c) => c.i === p.i && c.k === p.k))) continue; pools.push(p); for (const c of p.cells) own.add(id(c.i, c.k, c.y)); } if (r.pools.length) streams.push(...r.streams); }
    return { pools, streams: streams.slice(0, 8) };
  }
  // a natural line instead of steps from cell to cell: rounded, laid on the ground again
  soft(P) {
    let Q = P; for (let n = 0; n < 3; n++) Q = Q.map((q, i) => { const a = Q[i - 1], b = Q[i + 1]; return a && b ? { x: (a.x + q.x * 2 + b.x) / 4, y: q.y, z: (a.z + q.z * 2 + b.z) / 4 } : q; });
    const out = []; Q.forEach((q, i) => { const n = Q[i + 1]; for (const f of n ? [0, 0.5] : [0]) { const x = q.x + (n ? (n.x - q.x) * f : 0) + Math.sin((i + f) * 1.7) * 0.05, z = q.z + (n ? (n.z - q.z) * f : 0) + Math.cos((i + f) * 1.3) * 0.05, y = Math.max(q.y, n ? n.y : -1e9) + 0.3, r = this.g.sample(x, y, z) > 0 ? null : this.g.raycast(x, y, z, 0, -1, 0, 8, 0.08); if (r) out.push({ x, y: r.y, z }); } });
    return out;
  }
  // every picture. q: soak, rain 0 … 1. The levels move slowly: a pool that lost its place drains, the new one fills
  update(dt, q, rain) {
    this.t = (this.t || 0) - dt; const fresh = this.scan(); if (q * NASS.depth < NASS.thin && !this.pools.length) { this.streams = []; return; }
    if (this.ready && (fresh || (this.t <= 0 && Math.abs(q - (this.last ?? -1)) > 0.02) || (q === 0 && this.last)) && this.row === 0) {
      this.t = 2; this.last = q; const first = !this.begun; this.begun = true; const r = this.find(q), old = this.pools.filter((p) => !p.gone), left = new Set(old);
      const next = r.pools.map((p) => { const o = old.find((a) => left.has(a) && Math.abs(a.now - p.level) < 1.2 && a.cells.some((c) => c.i === p.i && c.k === p.k)); if (o) left.delete(o); return { ...p, now: first ? p.level : o ? o.now : p.bottom }; });
      if (left.size) this.run = 6;   // it runs on to somewhere: the way there shows
      this.pools = [...next, ...[...left].map((p) => ({ ...p, gone: true, level: p.bottom - 0.02 })), ...this.pools.filter((p) => p.gone)]; this.streams = r.streams.map((p) => this.soft(p)); this.ver = (this.ver || 0) + 1;
    }
    this.run = Math.max(0, (this.run || 0) - dt); this.flow = Math.min(1, Math.max(rain > 0.05 ? 0.35 + rain * 0.65 : 0, this.run / 3));
    for (const p of this.pools) { const v = p.gone ? 0.09 : p.now > p.level ? 0.07 : 0.035, d = p.level - p.now; if (Math.abs(d) > 1e-4) { p.now += Math.sign(d) * Math.min(Math.abs(d), v * dt); this.moved = true; } }
    if (this.pools.some((p) => p.gone && p.now <= p.bottom)) { this.pools = this.pools.filter((p) => !(p.gone && p.now <= p.bottom)); this.ver++; }
  }
  // how deep the water is at somebody's feet
  depthAt(x, y, z) { const i = Math.floor((x - this.x0) / this.c + 0.5), k = Math.floor((z - this.z0) / this.c + 0.5); for (const p of this.pools) if (Math.abs(p.now - y) < 0.5) { const c = p.cells.find((q) => q.i === i && q.k === k); if (c && p.now > c.y) return p.now - c.y; } return 0; }
}
