// 0.5.341: the meadow in three rings around you (fine tufts – patches – wide patches). Every ring shrinks and grows steadily with the distance (in the shader),
// so no blade ever pops up. Pure logic: which patches stand where; the drawing is in nature.js.
// mid/far: how far the patches reach (m), midCell/farCell: one patch per so many metres
export const RINGS = {
  niedrig: { near: 16, mid: 24, far: 45, midCell: 1.5, farCell: 2.4 },
  mittel: { near: 20, mid: 32, far: 75, midCell: 1.15, farCell: 2 },
  hoch: { near: 26, mid: 40, far: 95, midCell: 1.05, farCell: 1.9 },
  ultra: { near: 40, mid: 54, far: 120, midCell: 1.05, farCell: 1.8 },
};
export const STEP = { near: 4, mid: 5, far: 9 };   // laid out anew after so many metres; each ring is gone that far before its edge
// [grown from … to, shrinks from … to] in metres of distance
export function fades(R) {
  return { near: [-2, -1, R.near - STEP.near - 9, R.near - STEP.near], mid: [-2, -1, R.mid - STEP.mid - 10, R.mid - STEP.mid], far: [R.mid - STEP.mid - 11, R.mid - STEP.mid - 1, R.far - STEP.far - 28, R.far - STEP.far] };
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const sizeAt = (f, d) => sm(f[0], f[1], d) * (1 - sm(f[2], f[3], d));   // the same as in the shader
const hash = (ix, iz, k) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(k, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// one ring of patches. env: { height(x, z), free(x, z), dense(x, z) 0…1 }, gone(x, z, y) = dug away or covered
export function makeRing(cell, env, seed) {
  const cells = new Map(), e = cell * 0.4;
  const at = (ix, iz) => {
    const key = ix * 131072 + iz; let c = cells.get(key); if (c !== undefined) return c; c = null;
    const x = (ix + 0.5 + (hash(ix, iz, seed) - 0.5) * 0.7) * cell, z = (iz + 0.5 + (hash(ix, iz, seed + 1) - 0.5) * 0.7) * cell;
    if (hash(ix, iz, seed + 2) < 0.62 + env.dense(x, z) * 0.6 && env.free(x, z)) {
      const y = env.height(x, z), a = env.height(x + e, z), b = env.height(x - e, z), p = env.height(x, z + e), q = env.height(x, z - e), gx = (a - b) / (2 * e), gz = (p - q) / (2 * e);
      if (y < 60 && Math.hypot(gx, gz) < 0.4) c = { x, y, z, gx, gz, v: hash(ix, iz, seed + 3) < 0.5 ? 0 : 1, s: 0.85 + hash(ix, iz, seed + 4) * 0.45, ry: hash(ix, iz, seed + 5) * 6.283 };
    }
    cells.set(key, c); return c;
  };
  let scan = 0;
  return {
    // works out a few places ahead in every picture, so that laying the ring out anew never makes the game stutter; → how many were new
    prepare(px, pz, r, look = 500, most = 10) {
      const n = Math.ceil(2 * r / cell) + 1, i0 = Math.floor((px - r) / cell), k0 = Math.floor((pz - r) / cell); let made = 0;
      for (let j = 0; j < look && made < most; j++) { scan = (scan + 1) % (n * n); const ix = i0 + scan % n, iz = k0 + Math.floor(scan / n); if (((ix + 0.5) * cell - px) ** 2 + ((iz + 0.5) * cell - pz) ** 2 > r * r || cells.has(ix * 131072 + iz)) continue; at(ix, iz); made++; }
      return made;
    },
    cells, clear() { cells.clear(); },
    // all patches between r0 and r1, nearest first (what is behind them then costs the graphics chip less)
    around(px, pz, r0, r1, gone) { const j = this.slowly(px, pz, r0, r1, gone); return j.next().value; },
    // the same in slices of 700 places: one slice per picture while you walk
    *slowly(px, pz, r0, r1, gone, slice = 0) {
      const out = []; let n = 0;
      for (let iz = Math.floor((pz - r1) / cell); iz <= (pz + r1) / cell; iz++) for (let ix = Math.floor((px - r1) / cell); ix <= (px + r1) / cell; ix++) {
        if (slice && ++n % slice === 0) yield;
        const X = (ix + 0.5) * cell - px, Z = (iz + 0.5) * cell - pz, D = X * X + Z * Z; if (D > (r1 + cell) ** 2 || (r0 > cell && D < (r0 - cell) ** 2)) continue;
        const c = at(ix, iz); if (!c) continue; const d = Math.hypot(c.x - px, c.z - pz); if (d > r1 || d < r0) continue;
        if (gone && (gone(c.x, c.z, c.y) || gone(c.x + e, c.z + e, c.y) || gone(c.x - e, c.z + e, c.y) || gone(c.x + e, c.z - e, c.y) || gone(c.x - e, c.z - e, c.y))) continue;
        c.d = d; out.push(c);
      }
      return out.sort((a, b) => a.d - b.d);
    },
  };
}
// place of a patch as a matrix: turned, sized and leaning with the ground, so its blades neither float nor sink
export function putPatch(buf, o, c) {
  const s = c.s, co = Math.cos(c.ry) * s, si = Math.sin(c.ry) * s;
  buf[o] = co; buf[o + 1] = c.gx * co - c.gz * si; buf[o + 2] = -si; buf[o + 3] = 0;
  buf[o + 4] = 0; buf[o + 5] = s; buf[o + 6] = 0; buf[o + 7] = 0;
  buf[o + 8] = si; buf[o + 9] = c.gx * si + c.gz * co; buf[o + 10] = co; buf[o + 11] = 0;
  buf[o + 12] = c.x; buf[o + 13] = c.y - 0.03; buf[o + 14] = c.z; buf[o + 15] = 1;
}
