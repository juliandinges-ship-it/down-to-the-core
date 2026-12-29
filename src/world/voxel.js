// Voxel density field + Surface-Nets mesher. Pure JS (server/test friendly).
// density > 0 = solid, <= 0 = air. Initial density = signed distance to surface (h - y).
import { REGION, BEDROCK_Y } from './generator.js';

export const CHUNK = { x: 15, y: 16, z: 15 };
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];

// Sparse storage: the field is only stored in 16³-point pages that were dug into. Untouched points are
// computed from the generator (h0 - y), so the grid can reach down to the core (3,000 m) without memory cost.
const P = 16, PM = 15;
const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode.apply(null, bytes.slice(i, i + 4096)); return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64')); };
const unb64 = (str) => { const s = typeof atob === 'function' ? atob(str) : Buffer.from(str, 'base64').toString('binary'); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
// how "solid" a density value counts for yield measuring (anything more than 0.25 m below a surface is fully solid)
const occ = (v) => (v <= 0 ? 0 : v >= 0.25 ? 1 : v * 4);
export class VoxelGrid {
  constructor(gen) {
    const R = REGION;
    this.gen = gen;
    this.vs = R.vs; this.x0 = R.x0; this.y0 = R.y0; this.z0 = R.z0;
    this.nx = Math.round(R.size / R.vs); this.nz = this.nx;
    this.ny = Math.round((R.y1 - R.y0) / R.vs);
    this.px = this.nx + 1; this.py = this.ny + 1; this.pz = this.nz + 1;
    this.h0 = new Float32Array(this.px * this.pz);
    for (let k = 0; k < this.pz; k++) for (let i = 0; i < this.px; i++) this.h0[i + this.px * k] = gen.height(this.x0 + i * this.vs, this.z0 + k * this.vs);
    this.pages = new Map(); this.rev = 0;   // (rev: goes up with every change, see game/wasser.js)
    this.coreJ = Math.ceil((BEDROCK_Y - this.y0) / this.vs); // below this: indestructible core floor
    this.chunksX = Math.ceil(this.nx / CHUNK.x);
    this.chunksY = Math.ceil(this.ny / CHUNK.y);
    this.chunksZ = Math.ceil(this.nz / CHUNK.z);
  }
  // undug value at a grid point
  base(i, j, k) {
    if (j <= 0) return 2;
    if (i > this.nx) i = this.nx; if (k > this.nz) k = this.nz;
    const v = this.h0[i + this.px * k] - (this.y0 + j * this.vs);
    return v > 2 ? 2 : v < -2 ? -2 : v;
  }
  // value at a grid point (stored page or generated)
  pv(i, j, k) {
    const pg = this.pages.get(((j >> 4) * 64 + (k >> 4)) * 64 + (i >> 4));
    return pg ? pg[(i & PM) | ((j & PM) << 4) | ((k & PM) << 8)] : this.base(i, j, k);
  }
  page(i, j, k) {
    const key = ((j >> 4) * 64 + (k >> 4)) * 64 + (i >> 4);
    let pg = this.pages.get(key);
    if (!pg) {
      pg = new Float32Array(P * P * P);
      const bi = i & ~PM, bj = j & ~PM, bk = k & ~PM;
      for (let lk = 0; lk < P; lk++) for (let lj = 0; lj < P; lj++) for (let li = 0; li < P; li++) pg[li | (lj << 4) | (lk << 8)] = this.base(bi + li, bj + lj, bk + lk);
      this.pages.set(key, pg);
    }
    return pg;
  }
  setPv(i, j, k, v) {
    this.page(i, j, k)[(i & PM) | ((j & PM) << 4) | ((k & PM) << 8)] = v;
    this.rev++; if (this.dirty) this.dirty.add(((j >> 4) * 64 + (k >> 4)) * 64 + (i >> 4));
  }
  // ---- compact save: only pages that were dug into, stored as the difference to the untouched ground,
  // quantised to 1/40 and run-length encoded (untouched parts are long runs of zeros) ----
  exportPages() {
    if (!this.enc) this.enc = new Map();
    if (!this.dirty) this.dirty = new Set(this.pages.keys());
    for (const key of this.dirty) {
      const pg = this.pages.get(key); if (!pg) continue;
      const pi = key % 64, pk = Math.floor(key / 64) % 64, pj = Math.floor(key / 4096);
      const bytes = [];
      let runV = null, runN = 0;
      for (let idx = 0; idx < P * P * P; idx++) {
        const li = idx & PM, lj = (idx >> 4) & PM, lk = idx >> 8;
        const b = Math.round(this.base(pi * P + li, pj * P + lj, pk * P + lk) * 40);
        const d = Math.max(-127, Math.min(127, Math.round(pg[idx] * 40) - b));
        if (d === runV && runN < 255) runN++;
        else { if (runN) bytes.push(runN, runV & 255); runV = d; runN = 1; }
      }
      bytes.push(runN, runV & 255);
      // all zero → page is back to untouched ground (refilled): no need to store it
      this.enc.set(key, bytes.length === 2 * Math.ceil(4096 / 255) && bytes.every((v, i) => i % 2 === 1 ? v === 0 : true) ? null : b64(bytes));
    }
    this.dirty = new Set();
    const out = {};
    for (const [k, v] of this.enc) if (v) out[k] = v;
    return { q: 40, p: out };
  }
  importPages(vox) {
    if (!vox || !vox.p) return; this.rev++;
    for (const key in vox.p) {
      const kk = +key, pi = kk % 64, pk = Math.floor(kk / 64) % 64, pj = Math.floor(kk / 4096);
      const bytes = unb64(vox.p[key]), pg = new Float32Array(P * P * P);
      let idx = 0;
      for (let n = 0; n < bytes.length; n += 2) {
        const cnt = bytes[n], d = bytes[n + 1] > 127 ? bytes[n + 1] - 256 : bytes[n + 1];
        for (let c = 0; c < cnt && idx < P * P * P; c++, idx++) {
          const li = idx & PM, lj = (idx >> 4) & PM, lk = idx >> 8;
          pg[idx] = (Math.round(this.base(pi * P + li, pj * P + lj, pk * P + lk) * 40) + d) / 40;
        }
      }
      this.pages.set(kk, pg);
      if (!this.enc) this.enc = new Map();
      this.enc.set(kk, vox.p[key]);
    }
    if (!this.dirty) this.dirty = new Set();
  }
  // all chunks [a, b, c] that touch a stored (dug) page, including the neighbour ring (their meshes share the border)
  dugChunks() {
    const out = new Map(), r = (lo, hi, size, n) => [Math.max(0, Math.floor((lo - 1) / size)), Math.min(n - 1, Math.floor((hi + 1) / size))];
    for (const key of this.pages.keys()) {
      const pi = key % 64, pk = Math.floor(key / 64) % 64, pj = Math.floor(key / 4096);
      const [a0, a1] = r(pi * P, pi * P + P - 1, CHUNK.x, this.chunksX), [b0, b1] = r(pj * P, pj * P + P - 1, CHUNK.y, this.chunksY), [c0, c1] = r(pk * P, pk * P + P - 1, CHUNK.z, this.chunksZ);
      for (let c = c0; c <= c1; c++) for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) out.set(a + '_' + b + '_' + c, [a, b, c]);
    }
    return out.values();
  }
  // y-range of chunk rows that contain the original surface in column (a, c)
  surfaceRows(a, c) {
    let lo = 1e9, hi = -1e9;
    const i0 = a * CHUNK.x, k0 = c * CHUNK.z, i1 = Math.min(this.nx, i0 + CHUNK.x), k1 = Math.min(this.nz, k0 + CHUNK.z);
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const h = this.h0[i + this.px * k]; if (h < lo) lo = h; if (h > hi) hi = h; }
    const b0 = Math.max(0, Math.floor(((lo - 2.2 - this.y0) / this.vs) / CHUNK.y));
    const b1 = Math.min(this.chunksY - 1, Math.floor(((hi + 2.2 - this.y0) / this.vs) / CHUNK.y));
    return [b0, b1];
  }

  inRegion(x, z) {
    return x >= this.x0 && z >= this.z0 && x <= this.x0 + this.nx * this.vs && z <= this.z0 + this.nz * this.vs;
  }

  // Original (undug) surface height.
  heightAt(x, z) {
    if (!this.inRegion(x, z)) return this.gen.height(x, z);
    const fx = (x - this.x0) / this.vs, fz = (z - this.z0) / this.vs;
    const i = Math.min(this.nx - 1, Math.floor(fx)), k = Math.min(this.nz - 1, Math.floor(fz));
    const u = fx - i, v = fz - k, p = this.px, h = this.h0;
    const a = h[i + p * k], b = h[i + 1 + p * k], c = h[i + p * (k + 1)], d = h[i + 1 + p * (k + 1)];
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }

  sample(x, y, z) {
    const fx = (x - this.x0) / this.vs, fz = (z - this.z0) / this.vs;
    if (fx < 0 || fz < 0 || fx > this.nx || fz > this.nz) return this.gen.height(x, z) - y;
    const fy = (y - this.y0) / this.vs;
    if (fy <= 0) return 2;
    if (fy >= this.ny) return -2;
    const i = Math.min(this.nx - 1, Math.floor(fx)), j = Math.min(this.ny - 1, Math.floor(fy)), k = Math.min(this.nz - 1, Math.floor(fz));
    const u = fx - i, v = fy - j, w = fz - k;
    const c000 = this.pv(i, j, k), c100 = this.pv(i + 1, j, k), c010 = this.pv(i, j + 1, k), c110 = this.pv(i + 1, j + 1, k);
    const c001 = this.pv(i, j, k + 1), c101 = this.pv(i + 1, j, k + 1), c011 = this.pv(i, j + 1, k + 1), c111 = this.pv(i + 1, j + 1, k + 1);
    const x00 = c000 + (c100 - c000) * u, x10 = c010 + (c110 - c010) * u;
    const x01 = c001 + (c101 - c001) * u, x11 = c011 + (c111 - c011) * u;
    const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
    return y0 + (y1 - y0) * w;
  }

  solid(x, y, z) { return this.sample(x, y, z) > 0; }

  // Dry run of dig(): fn() sees the field as it would be after the dig, then everything is as before.
  previewDig(cx, cy, cz, R, amount, fn) {
    const vs = this.vs, over = new Map(), W = this.nx + 1, H = this.ny + 1;
    const i0 = Math.max(0, Math.floor((cx - R - this.x0) / vs)), i1 = Math.min(this.nx, Math.ceil((cx + R - this.x0) / vs));
    const j0 = Math.max(this.coreJ + 1, Math.floor((cy - R - this.y0) / vs)), j1 = Math.min(this.ny, Math.ceil((cy + R - this.y0) / vs));
    const k0 = Math.max(0, Math.floor((cz - R - this.z0) / vs)), k1 = Math.min(this.nz, Math.ceil((cz + R - this.z0) / vs));
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const f = 1 - Math.hypot(this.x0 + i * vs - cx, this.y0 + j * vs - cy, this.z0 + k * vs - cz) / R;
      if (f <= 0) continue;
      const s = f * f * (3 - 2 * f), old = this.pv(i, j, k);
      const nv = amount > 0 ? Math.max(-1, old - amount * s) : Math.min(2, old - amount * s);
      if (nv !== old) over.set((k * H + j) * W + i, nv);
    }
    if (!over.size) return fn();
    const base = Object.getPrototypeOf(this).pv;
    this.pv = (i, j, k) => { const v = over.get((k * H + j) * W + i); return v === undefined ? base.call(this, i, j, k) : v; };
    try { return fn(); } finally { delete this.pv; }
  }

  // Remove material with a smooth spherical falloff. Returns changed point bbox or null.
  dig(cx, cy, cz, R, amount) {
    const vs = this.vs;
    const i0 = Math.max(0, Math.floor((cx - R - this.x0) / vs)), i1 = Math.min(this.nx, Math.ceil((cx + R - this.x0) / vs));
    const j0 = Math.max(this.coreJ + 1, Math.floor((cy - R - this.y0) / vs)), j1 = Math.min(this.ny, Math.ceil((cy + R - this.y0) / vs));
    const k0 = Math.max(0, Math.floor((cz - R - this.z0) / vs)), k1 = Math.min(this.nz, Math.ceil((cz + R - this.z0) / vs));
    if (i0 > i1 || j0 > j1 || k0 > k1) return null;
    let changed = false;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) {
      const y = this.y0 + j * vs;
      for (let i = i0; i <= i1; i++) {
        const x = this.x0 + i * vs, z = this.z0 + k * vs;
        const dist = Math.hypot(x - cx, y - cy, z - cz);
        const f = 1 - dist / R;
        if (f <= 0) continue;
        const s = f * f * (3 - 2 * f);
        const old = this.pv(i, j, k);
        // amount > 0 removes material, amount < 0 fills it back in (cave-ins)
        const nv = amount > 0 ? Math.max(-1, old - amount * s) : Math.min(2, old - amount * s);
        if (nv !== old) { this.setPv(i, j, k, nv); changed = true; }
      }
    }
    return changed ? { i0, i1, j0, j1, k0, k1 } : null;
  }

  // remove everything where sdf(x, y, z) < 0 (metres, signed distance) – exact round shafts and flat-floored rooms
  carveField(x0, y0, z0, x1, y1, z1, sdf) {
    const vs = this.vs;
    const i0 = Math.max(0, Math.floor((x0 - this.x0) / vs) - 1), i1 = Math.min(this.nx, Math.ceil((x1 - this.x0) / vs) + 1);
    const j0 = Math.max(this.coreJ + 1, Math.floor((y0 - this.y0) / vs) - 1), j1 = Math.min(this.ny, Math.ceil((y1 - this.y0) / vs) + 1);
    const k0 = Math.max(0, Math.floor((z0 - this.z0) / vs) - 1), k1 = Math.min(this.nz, Math.ceil((z1 - this.z0) / vs) + 1);
    if (i0 > i1 || j0 > j1 || k0 > k1) return null;
    let changed = false;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.max(-1, sdf(this.x0 + i * vs, this.y0 + j * vs, this.z0 + k * vs));
      if (d >= this.vs) continue;
      const old = this.pv(i, j, k);
      if (d < old) { this.setPv(i, j, k, d); changed = true; }
    }
    return changed ? { i0, i1, j0, j1, k0, k1 } : null;
  }
  // round shaft between the heights y0 and y1
  shaft(cx, cz, r, y0, y1) {
    return this.carveField(cx - r, y0, cz - r, cx + r, y1, cz + r, (x, y, z) => Math.max(Math.hypot(x - cx, z - cz) - r, y0 - y, y - y1));
  }
  // box-shaped room: floor at o.y, height o.h, half width o.hw, half length o.hl along o.yaw
  room(o) {
    const s = Math.sin(o.yaw), c = Math.cos(o.yaw), e = o.hw + o.hl;
    return this.carveField(o.x - e, o.y, o.z - e, o.x + e, o.y + o.h, o.z + e, (x, y, z) => {
      const dx = x - o.x, dz = z - o.z;
      return Math.max(Math.abs(dx * c - dz * s) - o.hw, Math.abs(dx * s + dz * c) - o.hl, o.y - y, y - o.y - o.h);
    });
  }

  // How much of a bucket-wheel/tunnel dig step is NEW rock (0..1)? 1 = as much as a step through untouched ground,
  // 0 = the cutter only passes through already dug air. Measured before dig() on the same arguments.
  // step = distance to the previous cutter position (the previous dig sphere overlaps the new one).
  removedFraction(cx, cy, cz, R, amount, step) {
    const vs = this.vs;
    const i0 = Math.max(0, Math.floor((cx - R - this.x0) / vs)), i1 = Math.min(this.nx, Math.ceil((cx + R - this.x0) / vs));
    const j0 = Math.max(this.coreJ + 1, Math.floor((cy - R - this.y0) / vs)), j1 = Math.min(this.ny, Math.ceil((cy + R - this.y0) / vs));
    const k0 = Math.max(0, Math.floor((cz - R - this.z0) / vs)), k1 = Math.min(this.nz, Math.ceil((cz + R - this.z0) / vs));
    let sum = 0;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const f = 1 - Math.hypot(this.x0 + i * vs - cx, this.y0 + j * vs - cy, this.z0 + k * vs - cz) / R;
      if (f <= 0) continue;
      const old = this.pv(i, j, k), nv = Math.max(-1, old - amount * f * f * (3 - 2 * f));
      sum += occ(old) - occ(nv);
    }
    const ref = VoxelGrid.refRemoval(R, amount, step);
    return ref > 1e-9 ? Math.min(1, sum * vs * vs * vs / ref) : 1;
  }
  // Volume (occupancy units × m³) that one step removes in a long straight tunnel through untouched ground:
  // the earlier steps lie `step` apart behind the new one and have already carved their share.
  static refRemoval(R, amount, step) {
    const key = R + '|' + amount + '|' + Math.round(step * 1000), c = VoxelGrid._ref || (VoxelGrid._ref = new Map());
    if (c.has(key)) return c.get(key);
    const h = 0.1, ss = (f) => (f <= 0 ? 0 : f * f * (3 - 2 * f)), back = Math.ceil(2 * R / Math.max(step, 0.05)); let sum = 0;
    for (let z = -R; z <= R; z += h) for (let y = -R; y <= R; y += h) for (let x = -R; x <= R; x += h) {
      const fb = 1 - Math.hypot(x, y, z) / R; if (fb <= 0) continue;
      let v = 2;
      for (let n = back; n >= 1; n--) { const fa = 1 - Math.hypot(x + n * step, y, z) / R; if (fa > 0) v = Math.max(-1, v - amount * ss(fa)); }
      const nv = Math.max(-1, v - amount * ss(fb));
      sum += occ(v) - occ(nv);
    }
    const r = sum * h * h * h; c.set(key, r); return r;
  }

  // Ray march against the density field.
  raycast(ox, oy, oz, dx, dy, dz, maxDist, step = 0.04) {
    if (this.sample(ox, oy, oz) > 0) return { t: 0, x: ox, y: oy, z: oz };
    let tPrev = 0;
    for (let t = step; t <= maxDist; t += step) {
      if (this.sample(ox + dx * t, oy + dy * t, oz + dz * t) > 0) {
        let a = tPrev, b = t;
        for (let n = 0; n < 7; n++) {
          const m = (a + b) * 0.5;
          if (this.sample(ox + dx * m, oy + dy * m, oz + dz * m) > 0) b = m; else a = m;
        }
        return { t: b, x: ox + dx * b, y: oy + dy * b, z: oz + dz * b };
      }
      tPrev = t;
    }
    return null;
  }

  normalAt(x, y, z) {
    const e = this.vs * 0.5;
    const gx = this.sample(x + e, y, z) - this.sample(x - e, y, z);
    const gy = this.sample(x, y + e, z) - this.sample(x, y - e, z);
    const gz = this.sample(x, y, z + e) - this.sample(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    return [-gx / l, -gy / l, -gz / l];
  }

  // Chunks affected by a changed point bbox.
  chunksForBox(b) {
    const out = [];
    const ca = (v, c, n) => Math.max(0, Math.min(n - 1, Math.floor(v / c)));
    const x0 = ca(b.i0 - 1, CHUNK.x, this.chunksX), x1 = ca(b.i1 + 1, CHUNK.x, this.chunksX);
    const y0 = ca(b.j0 - 1, CHUNK.y, this.chunksY), y1 = ca(b.j1 + 1, CHUNK.y, this.chunksY);
    const z0 = ca(b.k0 - 1, CHUNK.z, this.chunksZ), z1 = ca(b.k1 + 1, CHUNK.z, this.chunksZ);
    for (let c = z0; c <= z1; c++) for (let bb = y0; bb <= y1; bb++) for (let a = x0; a <= x1; a++) out.push(a + '_' + bb + '_' + c);
    return out;
  }
}

// Surface Nets for chunk (a,b,c). weightFn(x,y,z,nx,ny,nz,h0) -> [4 weights].
export function meshChunk(g, a, b, c, weightFn) {
  const i0 = a * CHUNK.x, j0 = b * CHUNK.y, k0 = c * CHUNK.z;
  const i1 = Math.min(g.nx, i0 + CHUNK.x), j1 = Math.min(g.ny, j0 + CHUNK.y), k1 = Math.min(g.nz, k0 + CHUNK.z);
  const { nx, ny, nz, vs, x0, y0, z0 } = g;
  const ci0 = Math.max(0, i0 - 1), cj0 = Math.max(0, j0 - 1), ck0 = Math.max(0, k0 - 1);
  const ci1 = Math.min(nx - 1, i1 - 1), cj1 = Math.min(ny - 1, j1 - 1), ck1 = Math.min(nz - 1, k1 - 1);
  const sx = ci1 - ci0 + 1, sy = cj1 - cj0 + 1, sz = ck1 - ck0 + 1;
  if (sx <= 0 || sy <= 0 || sz <= 0) return null;
  // copy the needed points into a local block once – pages/generator are slower to read. 0.5.307: one point more on every side, so that the
  // directions of the surface (six samples per point) come from it too; read page by page. Same result to the last digit, about half the time.
  const oi = ci0 - 1, oj = cj0 - 1, ok = ck0 - 1, bx = sx + 4, by = sy + 4, bz = sz + 4, bxy = bx * by, blk = new Float32Array(bxy * bz), own = Object.prototype.hasOwnProperty.call(g, 'pv');
  let pos0 = false, neg0 = false;
  for (let k = 0; k < bz; k++) { const pk = Math.min(nz, ok + k); if (pk < 0) continue;
    for (let j = 0; j < by; j++) { const pj = Math.min(ny, oj + j); if (pj < 0) continue;
      let last = -1, pg = null, o = bx * (j + by * k); const kk = (pj >> 4) * 64 + (pk >> 4), lo = ((pj & PM) << 4) | ((pk & PM) << 8);
      for (let i = 0; i < bx; i++, o++) { const pi = Math.min(nx, oi + i); if (pi < 0) continue;
        if (own) { blk[o] = g.pv(pi, pj, pk); } else { const q = pi >> 4; if (q !== last) { last = q; pg = g.pages.get(kk * 64 + q); } blk[o] = pg ? pg[(pi & PM) | lo] : g.base(pi, pj, pk); }
        if (blk[o] > 0) pos0 = true; else neg0 = true; } } }
  if (!pos0 || !neg0) return null; // all solid or all air
  const at = (i, j, k) => (i - oi) + bx * ((j - oj) + by * (k - ok));
  // like g.sample, out of the block
  const smp = (x, y, z) => {
    const fx = (x - x0) / vs, fy = (y - y0) / vs, fz = (z - z0) / vs; if (fx < 0 || fz < 0 || fx > nx || fz > nz || fy <= 0 || fy >= ny) return g.sample(x, y, z);
    const i = Math.min(nx - 1, Math.floor(fx)), j = Math.min(ny - 1, Math.floor(fy)), k = Math.min(nz - 1, Math.floor(fz));
    if (i < oi || j < oj || k < ok || i + 1 >= oi + bx || j + 1 >= oj + by || k + 1 >= ok + bz) return g.sample(x, y, z);
    const u = fx - i, v = fy - j, w = fz - k, o = at(i, j, k), q = o + bxy;
    const x00 = blk[o] + (blk[o + 1] - blk[o]) * u, x10 = blk[o + bx] + (blk[o + bx + 1] - blk[o + bx]) * u, x01 = blk[q] + (blk[q + 1] - blk[q]) * u, x11 = blk[q + bx] + (blk[q + bx + 1] - blk[q + bx]) * u;
    const a0 = x00 + (x10 - x00) * v, a1 = x01 + (x11 - x01) * v; return a0 + (a1 - a0) * w;
  }, ee = vs * 0.5;
  const vmap = new Int32Array(sx * sy * sz).fill(-1);
  const pos = [], nor = [], col = [], roc = [];
  const cd = new Float32Array(8);
  const skin = []; // cells the surface runs through: only these can have faces
  for (let k = ck0; k <= ck1; k++) for (let j = cj0; j <= cj1; j++) for (let i = ci0, o = at(ci0, j, k), next = ((blk[o] > 0 ? 1 : 0) | (blk[o + bx] > 0 ? 4 : 0) | (blk[o + bxy] > 0 ? 16 : 0) | (blk[o + bxy + bx] > 0 ? 64 : 0)); i <= ci1; i++, o++) {
    const o2 = o + bx, o4 = o + bxy, o6 = o4 + bx;
    const far = (blk[o + 1] > 0 ? 2 : 0) | (blk[o2 + 1] > 0 ? 8 : 0) | (blk[o4 + 1] > 0 ? 32 : 0) | (blk[o6 + 1] > 0 ? 128 : 0), mask = next | far; next = far >> 1; // (the far side is the near side of the next cell)
    if (mask === 0 || mask === 255) continue;
    skin.push(i, j, k, o);
    cd[0] = blk[o]; cd[1] = blk[o + 1]; cd[2] = blk[o2]; cd[3] = blk[o2 + 1]; cd[4] = blk[o4]; cd[5] = blk[o4 + 1]; cd[6] = blk[o6]; cd[7] = blk[o6 + 1];
    let ax = 0, ay = 0, az = 0, n = 0;
    for (let e = 0; e < 12; e++) {
      const p = EDGES[e * 2], r = EDGES[e * 2 + 1];
      if (((mask >> p) & 1) === ((mask >> r) & 1)) continue;
      const t = cd[p] / (cd[p] - cd[r]);
      ax += (p & 1) + t * ((r & 1) - (p & 1));
      ay += ((p >> 1) & 1) + t * (((r >> 1) & 1) - ((p >> 1) & 1));
      az += ((p >> 2) & 1) + t * (((r >> 2) & 1) - ((p >> 2) & 1));
      n++;
    }
    const wx = x0 + (i + ax / n) * vs, wy = y0 + (j + ay / n) * vs, wz = z0 + (k + az / n) * vs;
    const gx = smp(wx + ee, wy, wz) - smp(wx - ee, wy, wz), gy = smp(wx, wy + ee, wz) - smp(wx, wy - ee, wz), gz = smp(wx, wy, wz + ee) - smp(wx, wy, wz - ee), gl = Math.hypot(gx, gy, gz) || 1, n0 = -gx / gl, n1 = -gy / gl, n2 = -gz / gl;
    vmap[(i - ci0) + sx * ((j - cj0) + sy * (k - ck0))] = pos.length / 3;
    pos.push(wx, wy, wz); nor.push(n0, n1, n2);
    const w = weightFn(wx, wy, wz, n0, n1, n2, g.heightAt(wx, wz));
    col.push(w[0], w[1], w[2], w[3]); for (let q = 4; q < 12; q++) roc.push(w[q] || 0);
  }
  if (pos.length === 0) return null;
  const idx = [];
  const V = (i, j, k) => (i < ci0 || j < cj0 || k < ck0 || i > ci1 || j > cj1 || k > ck1) ? -1 : vmap[(i - ci0) + sx * ((j - cj0) + sy * (k - ck0))];
  const quad = (p, q, r, s, flip) => {
    if (p < 0 || q < 0 || r < 0 || s < 0) return;
    if (flip) idx.push(p, r, q, p, s, r); else idx.push(p, q, r, p, r, s);
  };
  for (let q = 0; q < skin.length; q += 4) {
    const i = skin[q], j = skin[q + 1], k = skin[q + 2], o = skin[q + 3]; if (i < i0 || j < j0 || k < k0) continue;
    const s0 = blk[o] > 0;
    if (j > 0 && k > 0 && (blk[o + 1] > 0) !== s0) quad(V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k), s0);
    if (i > 0 && k > 0 && (blk[o + bx] > 0) !== s0) quad(V(i - 1, j, k - 1), V(i - 1, j, k), V(i, j, k), V(i, j, k - 1), s0);
    if (i > 0 && j > 0 && (blk[o + bxy] > 0) !== s0) quad(V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k), s0);
  }
  if (idx.length === 0) return null;
  return {
    positions: new Float32Array(pos), normals: new Float32Array(nor), weights: new Float32Array(col), rock: new Float32Array(roc),
    indices: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
  };
}
