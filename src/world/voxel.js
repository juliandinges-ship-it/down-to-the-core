// Voxel density field + Surface-Nets mesher. Pure JS (server/test friendly).
// density > 0 = solid, <= 0 = air. Initial density = signed distance to surface (h - y).
import { REGION, BEDROCK_Y } from './generator.js';

export const CHUNK = { x: 15, y: 16, z: 15 };
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];

export class VoxelGrid {
  constructor(gen) {
    const R = REGION;
    this.gen = gen;
    this.vs = R.vs; this.x0 = R.x0; this.y0 = R.y0; this.z0 = R.z0;
    this.nx = Math.round(R.size / R.vs); this.nz = this.nx;
    this.ny = Math.round((R.y1 - R.y0) / R.vs);
    this.px = this.nx + 1; this.py = this.ny + 1; this.pz = this.nz + 1;
    this.h0 = new Float32Array(this.px * this.pz);
    this.d = new Float32Array(this.px * this.py * this.pz);
    for (let k = 0; k < this.pz; k++) for (let i = 0; i < this.px; i++) {
      const h = gen.height(this.x0 + i * this.vs, this.z0 + k * this.vs);
      this.h0[i + this.px * k] = h;
      for (let j = 0; j < this.py; j++) {
        const v = h - (this.y0 + j * this.vs);
        this.d[i + this.px * (j + this.py * k)] = v > 2 ? 2 : v < -2 ? -2 : v;
      }
    }
    this.chunksX = Math.ceil(this.nx / CHUNK.x);
    this.chunksY = Math.ceil(this.ny / CHUNK.y);
    this.chunksZ = Math.ceil(this.nz / CHUNK.z);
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
    const px = this.px, pxy = this.px * this.py, d = this.d;
    const o = i + px * j + pxy * k;
    const c000 = d[o], c100 = d[o + 1], c010 = d[o + px], c110 = d[o + px + 1];
    const c001 = d[o + pxy], c101 = d[o + pxy + 1], c011 = d[o + pxy + px], c111 = d[o + pxy + px + 1];
    const x00 = c000 + (c100 - c000) * u, x10 = c010 + (c110 - c010) * u;
    const x01 = c001 + (c101 - c001) * u, x11 = c011 + (c111 - c011) * u;
    const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
    return y0 + (y1 - y0) * w;
  }

  solid(x, y, z) { return this.sample(x, y, z) > 0; }

  // Remove material with a smooth spherical falloff. Returns changed point bbox or null.
  dig(cx, cy, cz, R, amount) {
    const vs = this.vs;
    const i0 = Math.max(0, Math.floor((cx - R - this.x0) / vs)), i1 = Math.min(this.nx, Math.ceil((cx + R - this.x0) / vs));
    const j0 = Math.max(1, Math.floor((cy - R - this.y0) / vs)), j1 = Math.min(this.ny, Math.ceil((cy + R - this.y0) / vs));
    const k0 = Math.max(0, Math.floor((cz - R - this.z0) / vs)), k1 = Math.min(this.nz, Math.ceil((cz + R - this.z0) / vs));
    if (i0 > i1 || j0 > j1 || k0 > k1) return null;
    let changed = false;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) {
      const y = this.y0 + j * vs;
      if (y < BEDROCK_Y + 0.35) continue;
      for (let i = i0; i <= i1; i++) {
        const x = this.x0 + i * vs, z = this.z0 + k * vs;
        const dist = Math.hypot(x - cx, y - cy, z - cz);
        const f = 1 - dist / R;
        if (f <= 0) continue;
        const s = f * f * (3 - 2 * f);
        const o = i + this.px * (j + this.py * k);
        const nv = Math.max(-1, this.d[o] - amount * s);
        if (nv !== this.d[o]) { this.d[o] = nv; changed = true; }
      }
    }
    return changed ? { i0, i1, j0, j1, k0, k1 } : null;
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
  const { nx, ny, nz, vs, x0, y0, z0, d, px, py } = g;
  const ci0 = Math.max(0, i0 - 1), cj0 = Math.max(0, j0 - 1), ck0 = Math.max(0, k0 - 1);
  const ci1 = Math.min(nx - 1, i1 - 1), cj1 = Math.min(ny - 1, j1 - 1), ck1 = Math.min(nz - 1, k1 - 1);
  const sx = ci1 - ci0 + 1, sy = cj1 - cj0 + 1, sz = ck1 - ck0 + 1;
  if (sx <= 0 || sy <= 0 || sz <= 0) return null;
  const vmap = new Int32Array(sx * sy * sz).fill(-1);
  const pos = [], nor = [], col = [];
  const cd = new Float32Array(8);
  for (let k = ck0; k <= ck1; k++) for (let j = cj0; j <= cj1; j++) for (let i = ci0; i <= ci1; i++) {
    let mask = 0;
    for (let q = 0; q < 8; q++) {
      const v = d[(i + (q & 1)) + px * ((j + ((q >> 1) & 1)) + py * (k + ((q >> 2) & 1)))];
      cd[q] = v; if (v > 0) mask |= 1 << q;
    }
    if (mask === 0 || mask === 255) continue;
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
    const nn = g.normalAt(wx, wy, wz);
    vmap[(i - ci0) + sx * ((j - cj0) + sy * (k - ck0))] = pos.length / 3;
    pos.push(wx, wy, wz); nor.push(nn[0], nn[1], nn[2]);
    const w = weightFn(wx, wy, wz, nn[0], nn[1], nn[2], g.heightAt(wx, wz));
    col.push(w[0], w[1], w[2], w[3]);
  }
  if (pos.length === 0) return null;
  const idx = [];
  const V = (i, j, k) => (i < ci0 || j < cj0 || k < ck0 || i > ci1 || j > cj1 || k > ck1) ? -1 : vmap[(i - ci0) + sx * ((j - cj0) + sy * (k - ck0))];
  const quad = (p, q, r, s, flip) => {
    if (p < 0 || q < 0 || r < 0 || s < 0) return;
    if (flip) idx.push(p, r, q, p, s, r); else idx.push(p, q, r, p, r, s);
  };
  for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const s0 = d[i + px * (j + py * k)] > 0;
    if (j > 0 && k > 0 && (d[(i + 1) + px * (j + py * k)] > 0) !== s0) quad(V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k), s0);
    if (i > 0 && k > 0 && (d[i + px * ((j + 1) + py * k)] > 0) !== s0) quad(V(i - 1, j, k - 1), V(i - 1, j, k), V(i, j, k), V(i, j, k - 1), s0);
    if (i > 0 && j > 0 && (d[i + px * (j + py * (k + 1))] > 0) !== s0) quad(V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k), s0);
  }
  if (idx.length === 0) return null;
  return {
    positions: new Float32Array(pos), normals: new Float32Array(nor), weights: new Float32Array(col),
    indices: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
  };
}
