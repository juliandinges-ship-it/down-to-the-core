// Shape of a heap (0.5.214): which chunks lie where. Pure numbers, no graphics – render/haufen.js draws them, the tests check them.
import { deviceHit } from '../game/hitbox.js';
import { MATERIALS } from '../data/catalog.js';
import { rubble, moundAt } from './schuttform.js';
import { heapKg, heapSize, shapeOf, BAR, PAL } from '../game/haufen.js';

// (crystals: bigger pieces, dark between them; the same list as KIND 'crystal' in brocken.js – checked by a test)
const GEMS = new Set(['schwefel', 'quarz', 'amethyst', 'topas', 'smaragd', 'saphir', 'rubin', 'diamant', 'magmakristall']);
export const isGem = (m) => GEMS.has(m);
export const under = (m) => (isGem(m) ? 'erzgestein' : m);   // what lies between the crystals: rock
const rnd = (a, b) => {   // integer hash: the values for different b must not depend on each other
  let v = Math.imul(a + 1, 0x27d4eb2d) ^ Math.imul(b + 1, 0x165667b1);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d); v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
};
// limits, so that many big heaps stay affordable: pieces per heap and for all heaps together
export const HEAP_CHUNKS = { perHeap: 1700, total: 7000 };
// height of the heap at distance rho (0 = middle, 1 = rim): a poured cone with a round top, not a ball
export const heapProfile = (rho) => Math.max(0, 1 - Math.pow(Math.min(1, rho), 1.5));

// Gravity (0.5.216): the solid core has exactly this height, and every piece lies on it or on the ground – nothing hangs in the air.
export const CORE_H = 0.9;
export const coreHeight = (rho) => CORE_H * heapProfile(rho);

// Wagons (0.5.225): a heap does not stick into a cart or loco standing in it. Only looks: the pieces make room to both sides.
export const CAR = { lore: { w: 0.6, l: 0.75 }, lore_gross: { w: 0.68, l: 1.12 }, lok: { w: 0.7, l: 1.3 }, floor: 0.4 };
// the wagons (from the placed pieces) that stand in heap h
export function carsAt(h, placed) {
  const { r, h: hh } = shapeOf(h), out = [];
  for (const p of placed) {
    if (p.t !== 'lore' && p.t !== 'lok') continue;
    const s = CAR[p.t === 'lore' && p.big ? 'lore_gross' : p.t], floor = p.y + CAR.floor;
    if (Math.hypot(p.x - h.x, p.z - h.z) > r * 1.3 + s.l || floor > h.y + hh + 0.3 || p.y + 1.2 < h.y) continue;
    out.push({ x: p.x, z: p.z, sin: Math.sin(p.yaw || 0), cos: Math.cos(p.yaw || 0), w: s.w, l: s.l, floor });
  }
  // machines (0.5.331): the stones lie around them, not inside. solid: it stands on the ground, the mound may be as high as it likes there
  for (const p of placed) {
    if (Math.abs(p.x - h.x) > 7 || Math.abs(p.z - h.z) > 7 || !BULKY.has(p.t)) continue; const d = deviceHit(p); if (!d || d.minY > h.y + hh || d.maxY < h.y + 0.1) continue;
    if (p.t === 'trichter' && (p.lg || 0) > hh) continue;   // it stands on legs above the heap
    const c = Math.cos(p.yaw || 0), s = Math.sin(p.yaw || 0), b = d.obb ? [d.x0, d.x1, d.z0, d.z1] : [-d.r, d.r, -d.r, d.r], mx = (b[0] + b[1]) / 2, mz = (b[2] + b[3]) / 2, w = (b[1] - b[0]) / 2, l = (b[3] - b[2]) / 2, x = p.x + mx * c + mz * s, z = p.z - mx * s + mz * c;
    if (Math.hypot(x - h.x, z - h.z) < r * 1.15 + Math.max(w, l)) out.push({ x, z, sin: s, cos: c, w, l, top: d.maxY, floor: 1e9, solid: true });
  }
  return out;
}
const BULKY = new Set(['trichter', 'sieb', 'brecher', 'kiespresse', 'raeumer', 'zusammen', 'teiler', 'sortierer2', 'sortierer3', 'pumpe', 'luefter', 'ofen1', 'ofen2', 'ofen3', 'generator', 'akku', 'bleispeicher', 'geothermie', 'lager']);
// across / along the wagon
const local = (c, x, z) => [(x - c.x) * c.cos - (z - c.z) * c.sin, (x - c.x) * c.sin + (z - c.z) * c.cos];

// chunks of one heap: [{ m, x, y, z (world), sx, sy, sz, ax, ay, az, tint }]. thin < 1 = fewer pieces (far away).
export function heapChunks(h, thin = 1, ground = null, cars = [], live = null, max = HEAP_CHUNKS.perHeap) {
  const floor = (x, z) => { const y = ground && ground(x, z); return Number.isFinite(y) ? Math.max(h.y - 2.5, Math.min(h.y + 0.4, y)) : h.y; };
  if (h.pal) return palletChunks(h);
  const kg = heapKg(h), { r, h: full } = shapeOf(h), out = [];
  let hh = full;   // under a wagon the mound stays below its floor
  for (const c of cars) {
    if (c.solid) continue;
    const [u, v] = local(c, h.x, h.z), near = Math.hypot(Math.max(0, Math.abs(u) - c.w), Math.max(0, Math.abs(v) - c.l)) / r;
    if (near < 1) hh = Math.min(hh, Math.max(0.05, c.floor - h.y) / Math.max(0.05, coreHeight(near)));
  }
  const mats = Object.keys(h.load).filter((m) => h.load[m] > 0).sort((a, b) => h.load[b] - h.load[a]);
  if (!mats.length) return out;
  const matAt = (v) => { let t = 0; for (const m of mats) { t += h.load[m] / kg; if (v <= t) return m; } return mats[0]; };
  const bar = (m) => m.endsWith('barren'), bars = bar(mats[0]);   // (metal bars: 0.5.292)
  const hard = (m) => ((MATERIALS[m] || {}).hardness || 1) >= 3;
  // rock breaks into bigger pieces than soil; a small heap has smaller pieces than a big one
  const size = (m) => (hard(m) ? 0.078 : m === 'sand' ? 0.022 : 0.042) * (isGem(m) ? 1.45 : 1) * Math.min(1.4, 0.6 + r * 0.35);
  const s0 = size(mats[0]);
  const real = Math.ceil(kg / BAR.kg), n = bars ? Math.max(1, Math.round(Math.min(HEAP_CHUNKS.perHeap, real <= 12 ? real : Math.max(Math.min(real, 40), r * r * 420)) * (real > 40 ? thin : 1))) : Math.max(24, Math.round(Math.min(HEAP_CHUNKS.perHeap, (isGem(mats[0]) ? 4.4 : hard(mats[0]) ? 2.2 : 1) * r * r / (s0 * s0)) * thin));
  if (!mats.some(bar)) {   // (0.5.329: real broken rock, see schuttform.js)
    const aside = cars.length ? (x, z, s, q) => { for (const c of cars) { const [u, v] = local(c, x, z); if (Math.abs(u) >= c.w + s || Math.abs(v) >= c.l + s || (c.solid && h.y + moundAt(h, r, hh, x, z) > c.top)) continue;   // (buried machine: the stones go on over it)
      if (c.solid && c.l - Math.abs(v) < c.w - Math.abs(u)) { const to = (v < 0 ? -1 : 1) * (c.l + s + q * 0.25); x += (to - v) * c.sin; z += (to - v) * c.cos; continue; }   // (out by the nearer side)
      const to = (u < 0 ? -1 : 1) * (c.w + s + q * 0.25); x += (to - u) * c.cos; z -= (to - u) * c.sin; } return [x, z]; } : null;
    if (cars.some((c) => !c.solid)) hh *= 0.84; const C = rubble(h, r, hh, thin, ground ? floor : null, matAt, live, max, aside);
    if (isGem(mats[0])) for (const c of C) if (c.grit) c.m = under(mats[0]);
    C.unshift({ core: true, own: true, holes: cars.some((c) => c.solid) ? cars.filter((c) => c.solid) : null, m: under(mats[0]), h, dents: live ? live.dents : [], x: h.x, y: h.y, z: h.z, sx: r, sy: hh, sz: r, ax: 0, ay: 0, az: 0, tint: 0.8 }); return C;
  }
  // with metal bars in it: the older way (0.5.292)
  // the core: a solid mound, the pieces lie on its surface
  if (!bars || real > 40) out.push({ core: true, m: under(mats[0]), x: h.x, y: h.y, z: h.z, sx: r, sy: hh, sz: r, ax: 0, ay: h.id * 2.4, az: 0, tint: bars ? 1 : mats[0] === 'sand' ? 0.95 : 0.7 });
  for (let i = 0; i < n; i++) {
    const k = h.id * 4099 + i;
    const stray = i % 13 === 12;                       // a few pieces that rolled down and lie around the foot
    const rho = stray ? 1 + rnd(k, 2) * 0.22 : Math.sqrt(rnd(k, 2)), a = rnd(k, 3) * Math.PI * 2;
    const m = matAt(rnd(k, 1)), s = size(m) * (0.6 + rnd(k, 4) ** 2 * 1.2), sy = s * (hard(m) ? 0.72 : 0.7);
    if (bars && real <= 40 && bar(m)) {   // a few bars: lying across each other in up to three layers
      const l1 = Math.ceil(n * 0.58), l2 = l1 + Math.ceil(n * 0.3), k3 = i < l1 ? 0 : i < l2 ? 1 : 2, w = Math.sqrt(rnd(k, 2)) * [1, 0.6, 0.3][k3] * r, bx = h.x + Math.cos(a) * w, bz = h.z + Math.sin(a) * w;
      out.push({ m, bar: true, x: bx, z: bz, y: floor(bx, bz) + k3 * BAR.h + rnd(k, 5) * 0.012, sx: 1, sy: 1, sz: 1, ax: 0, ay: rnd(k, 8) * 6.28, az: (rnd(k, 9) - 0.5) * (k3 ? 0.16 : 0.05), tint: 0.88 + rnd(k, 10) * 0.24 });
      continue;
    }
    if (bar(m)) {   // a cast bar, thrown on: it lies along the slope, a few have slid to the foot
      const w = stray ? 1.05 + rnd(k, 2) * 0.25 : rho * 0.97, bx = h.x + Math.cos(a) * w * r, bz = h.z + Math.sin(a) * w * r, g = floor(bx, bz), up = hh * coreHeight(w), flat = stray || w > 0.92 ? 0.12 : 0.7;
      out.push({ m, bar: true, x: bx, z: bz, y: (w < 0.9 ? Math.max(g, h.y + up) : g + up) + 0.004 + rnd(k, 5) * 0.03, sx: 1, sy: 1, sz: 1, ax: (rnd(k, 7) - 0.5) * flat, ay: rnd(k, 8) * 6.28, az: (rnd(k, 9) - 0.5) * flat, tint: 0.88 + rnd(k, 10) * 0.24 });
      continue;
    }
    let x = h.x + Math.cos(a) * rho * r, z = h.z + Math.sin(a) * rho * r;
    for (const c of cars) {   // inside a wagon: aside, next to its long wall
      const [u, v] = local(c, x, z);
      if (Math.abs(u) >= c.w + s || Math.abs(v) >= c.l + s) continue;
      const to = (u < 0 ? -1 : 1) * (c.w + s + rnd(k, 11) * 0.25);
      x += (to - u) * c.cos; z -= (to - u) * c.sin;
    }
    // height of what is underneath: the mound (it stands flat on the ground of its middle), at the foot the ground itself
    const at = cars.length ? Math.hypot(x - h.x, z - h.z) / r : rho;
    const on = at < 0.9 ? Math.max(floor(x, z), h.y + hh * coreHeight(at)) : floor(x, z) + hh * coreHeight(at);
    out.push({
      m, x, z, y: on + sy * 0.3,                        // the lower half sits in the pile
      sx: s * (0.85 + rnd(k, 6) * 0.45), sy, sz: s,
      ax: (rnd(k, 7) - 0.5) * 1.6, ay: rnd(k, 8) * 6.28, az: (rnd(k, 9) - 0.5) * 1.6, tint: 0.75 + rnd(k, 10) * 0.5,
    });
  }
  return out;
}

// Bars in order on a pallet (0.5.292): layer on layer crosswise, one metal after the other. Bars nobody can see inside the stack are left out.
export const LAYERS = [[4, 7], [11, 3]];   // [along the pallet, across it]: bars lying lengthwise, then crosswise
export function palletChunks(h) {
  const out = [{ pallet: true, m: 'holz', x: h.x, y: h.y, z: h.z, sx: 1, sy: 1, sz: 1, ax: 0, ay: h.yaw || 0, az: 0, tint: 1 }], c = Math.cos(h.yaw || 0), s = Math.sin(h.yaw || 0), list = [];
  for (const m of Object.keys(h.load).filter((q) => h.load[q] > 0.0005).sort((a, b) => h.load[b] - h.load[a])) for (let i = 0, n = Math.max(1, Math.round(h.load[m] / BAR.kg)); i < n; i++) list.push(m);
  let i = 0;
  for (let k = 0; i < list.length; k++) {
    const [nx, nz] = LAYERS[k % 2], cross = k % 2 === 1, px = cross ? 0.108 : 0.287, pz = cross ? 0.265 : 0.112, left = list.length - i - nx * nz;   // left: bars in the layers above
    for (let a = 0; a < nx && i < list.length; a++) for (let b = 0; b < nz && i < list.length; b++, i++) {
      if (left >= LAYERS[(k + 1) % 2][0] * LAYERS[(k + 1) % 2][1] && a > 0 && a < nx - 1 && b > 0 && b < nz - 1) continue;
      const q = h.id * 977 + i, u = (a + 0.5 - nx / 2) * px + (rnd(q, 1) - 0.5) * 0.006, v = (b + 0.5 - nz / 2) * pz + (rnd(q, 2) - 0.5) * 0.006;
      out.push({ m: list[i], bar: true, x: h.x + u * c + v * s, y: h.y + PAL.h + k * BAR.h, z: h.z - u * s + v * c, sx: 1, sy: 1, sz: 1, ax: 0, ay: (h.yaw || 0) + (cross ? Math.PI / 2 : 0) + (rnd(q, 3) - 0.5) * 0.03, az: 0, tint: 0.92 + rnd(q, 4) * 0.16 });
    }
  }
  return out;
}
export const palletTop = (kg) => { let n = Math.max(0, Math.round(kg / BAR.kg)), k = 0; while (n > 0) { n -= LAYERS[k % 2][0] * LAYERS[k % 2][1]; k++; } return PAL.h + k * BAR.h; };

// Falling load (0.5.223): when you take a loaded piece down, the pieces drop from where it was onto the heap. Only looks.
export const FALL = { g: 9.81, spread: 0.3, grow: 0.6 };
const LIFT = { band: 0.75, lore: 0.9, lore_gross: 1.1, silo: 2.2, trichter: 1.3 };
// where the load of piece p was: a point for the u-th bit (u = 0..1), a belt along its whole length
export function fallSource(p, u, v, at = null) {
  if (at) return [at[0] + (u - 0.5) * 0.5, at[1], at[2] + (v - 0.5) * 0.5];   // open belt end: a point
  const len = p.t === 'band' ? p.len || 2 : 0.8, f = u - 0.5, side = (v - 0.5) * 0.45, sn = Math.sin(p.yaw || 0), cs = Math.cos(p.yaw || 0);
  return [p.x + sn * f * len + cs * side, p.y + (LIFT[p.t] || 1.2) + (p.t === 'band' ? (p.h || 0) * f : 0), p.z + cs * f * len - sn * side];
}
// the chunks of one heap t seconds after the drop. parts = [{ p, share }]: which piece, and which part of the heap is new from it.
export function fallChunks(chunks, parts, t, kg) {
  const share = Math.min(1, parts.reduce((a, q) => a + q.share, 0)), core = chunks.find((c) => c.core), f0 = Math.cbrt(Math.max(0, 1 - share)), was = share > 0.999 || !core ? { r: 0, h: 0 } : core.m.endsWith('barren') ? { r: core.sx * f0, h: core.sy * f0 } : heapSize(kg * (1 - share));
  const g = Math.max(0, Math.min(1, (t - FALL.spread) / FALL.grow)), e = g * g * (3 - 2 * g);
  let done = g >= 1;
  const out = chunks.map((c, i) => {
    if (c.pallet) return c;
    if (c.core && (c.dents || []).some((d) => d.R !== undefined)) return c;
    if (c.core) return { ...c, sx: was.r + (c.sx - was.r) * e, sz: was.r + (c.sz - was.r) * e, sy: was.h + (c.sy - was.h) * e };
    let pick = rnd(i, 11) - 0, q = null;
    for (const part of parts) { if (pick < part.share) { q = part; break; } pick -= part.share; }
    if (!q) return c;                                   // lay there before
    const [x, y, z] = fallSource(q.p, rnd(i, 12), rnd(i, 13), q.at), top = Math.max(y, c.y + 0.1);
    const u = Math.max(0, Math.min(1, (t - rnd(i, 14) * FALL.spread) / Math.sqrt(2 * (top - c.y) / FALL.g)));
    if (u < 1) done = false; else return c;
    return { ...c, x: x + (c.x - x) * u, y: top + (c.y - top) * u * u, z: z + (c.z - z) * u, ax: c.ax + (1 - u) * 4, az: c.az + (1 - u) * 3 };
  });
  return { chunks: out, done };
}

// a stone thrown from the face to the pile, f = { a, b (from, to), t, dur, s, spin }: drops to the ground first, then hops along low (you look over it), in a bow past your feet
export function tossAt(f) {
  const u = Math.max(0, Math.min(1, f.t / f.dur)), [ax, ay, az] = f.a, [bx, by, bz] = f.b, fall = Math.max(0, 1 - u / 0.3), l = Math.hypot(bx - ax, bz - az) || 1, w = (f.side || 0) * Math.sin(u * Math.PI);
  if (f.slope) return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u * (0.55 + 0.45 * u) + 0.07 * Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u), z: az + (bz - az) * u, sx: f.s, sy: f.s * 0.8, sz: f.s, ax: f.spin + u * 11, ay: f.spin, az: u * 5 };   // rolling down the side of a heap
  const y = by + (ay - by) * fall * fall + 0.22 * Math.abs(Math.sin(u * Math.PI * 2.5)) * (1 - u * 0.6);
  return { x: ax + (bx - ax) * u - (bz - az) / l * w, y, z: az + (bz - az) * u + (bx - ax) / l * w, sx: f.s, sy: f.s * 0.8, sz: f.s, ax: f.spin + u * 9, ay: f.spin, az: u * 6 };
}

// loose rock on its way into the nozzle of a vacuum (0.5.297), f = { a (from), b (nozzle), t, dur, s, spin, w (width of the swirl) }: slowly off the ground, then faster and faster, in a spiral that closes
export function suckAt(f) {
  const u = Math.max(0, Math.min(1, f.t / f.dur)), k = u * u * (1.6 - 0.6 * u), [ax, ay, az] = f.a, [bx, by, bz] = f.b, r = f.w * Math.sin(Math.min(1, u * 1.6) * Math.PI) * (1 - u), g = f.spin + u * 7, s = f.s * (1 - 0.45 * u);
  return { x: ax + (bx - ax) * k + Math.cos(g) * r, y: ay + (by - ay) * k + Math.abs(Math.sin(g)) * r, z: az + (bz - az) * k + Math.sin(g) * r, sx: s, sy: s * 0.8, sz: s, ax: f.spin + u * 12, ay: f.spin, az: u * 9 };
}

// 4x4 matrix (Babylon layout) of one chunk: scale, then turn (x, z, y), then place
export function chunkMatrix(c, buf, o) {
  const cx = Math.cos(c.ax), sx = Math.sin(c.ax), cy = Math.cos(c.ay), sy = Math.sin(c.ay), cz = Math.cos(c.az), sz = Math.sin(c.az);
  const rot = (x, y, z) => {
    const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;
    return [x2 * cy + z1 * sy, y2, -x2 * sy + z1 * cy];
  };
  const X = rot(c.sx, 0, 0), Y = rot(0, c.sy, 0), Z = rot(0, 0, c.sz);
  buf[o] = X[0]; buf[o + 1] = X[1]; buf[o + 2] = X[2]; buf[o + 3] = 0;
  buf[o + 4] = Y[0]; buf[o + 5] = Y[1]; buf[o + 6] = Y[2]; buf[o + 7] = 0;
  buf[o + 8] = Z[0]; buf[o + 9] = Z[1]; buf[o + 10] = Z[2]; buf[o + 11] = 0;
  buf[o + 12] = c.x; buf[o + 13] = c.y; buf[o + 14] = c.z; buf[o + 15] = 1;
}
