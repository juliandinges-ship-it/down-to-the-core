// Heaps on the ground (0.5.205): whatever a piece carried when you take it down does not vanish – it falls to the ground below as a heap,
// stays there (and in the save) until you pick it up again with the shovel. Pure logic, no graphics; the game core and the tests use it.
// A heap is { id, x, y, z, load: { material: kg } } in s.heaps; y is the ground it lies on.
import { fitCut, cutInto, rayCut } from './haufenprofil.js';
export const HEAP = {
  mergeR: 1.6,    // loads dropped this close to an existing heap (horizontally) join it
  mergeDy: 1.6,   // ... and not further apart than this in height
  max: 150,       // more than that: the smallest heaps are merged into their neighbours (the save stays slim)
  minKg: 0.02,    // dust below this is not worth a heap
  beltCap: 500,   // an open belt end drops its load into a heap up to this size, then the belt backs up (0.5.227)
  seg: 4,         // a long belt drops its load in a heap about every 4 m
};
const r3 = (v) => Math.round(v * 1000) / 1000;
export const sumKg = (load) => { let t = 0; for (const k in load) t += load[k]; return r3(t); };
export const heapKg = (h) => sumKg(h.load);
// size of the heap on the ground: radius and height grow with the cube root of the mass (a dome)
export function heapSize(kg) { const r = Math.min(3.2, 0.3 + 0.25 * Math.cbrt(Math.max(0, kg))); return { r, h: 0.6 * r }; }
// 0.5.292: metal bars are heavy, a heap of them is small. BAR = one bar (m, kg); PAL = pallet: kg it holds, reach of your hands, radius around a boring machine
export const BAR = { kg: 8, h: 0.056 };
export const PAL = { cap: 2000, w: 0.6, d: 0.4, h: 0.144, join: 0.9, reach: 1.9, work: 7 };
const isBar = (m) => m.endsWith('barren');
export const onlyBars = (load) => { let n = 0; for (const m in load) if (load[m] > 0.0005) { if (!isBar(m)) return false; n++; } return n > 0; };
// size of a heap by what lies in it
export function heapShape(load) {
  let bars = 0, rest = 0; for (const m in load) if (isBar(m)) bars += load[m]; else rest += load[m];
  if (!bars) return heapSize(rest);
  const rb = 0.12 + 0.075 * Math.cbrt(bars); if (!rest) return { r: Math.min(3.2, rb), h: 0.5 * Math.min(3.2, rb) };
  const r = Math.min(3.2, Math.cbrt(rb ** 3 + heapSize(rest).r ** 3)); return { r, h: 0.6 * r };
}
// the size of the whole heap; one you have shovelled from keeps the size it had (0.5.345)
export const shapeOf = (h) => (h.cut ? heapSize(h.k0) : heapShape(h.load));
// you took something out of heap h from where you stand (was = kg before): it gets smaller on that side
export function digInto(h, px, pz, was) { const kg = heapKg(h); if (h.pal || kg < 0.001 || Object.keys(h.load).some(isBar)) return; cutInto(h, px, pz, was, kg, heapSize); }
export const heapDominant = (load) => { let dom = 'erde', best = -1; for (const k in load) if (load[k] > best) { best = load[k]; dom = k; } return dom; };

function join(into, load) { for (const m in load) if (load[m] > 0) into.load[m] = r3((into.load[m] || 0) + load[m]); if (into.cut) { if (Object.keys(into.load).some(isBar)) { delete into.cut; delete into.k0; delete into.kf; } else fitCut(into, heapKg(into), heapSize); } }

// the heap that a load dropped at (x, y, z) would join (same rule as addHeap), or null. A pallet only takes bars, and only right above it.
export function heapNear(s, x, y, z, load = null) {
  let best = null, bd = 1e9; const bars = !!load && onlyBars(load);
  for (const h of s.heaps || []) {
    if (h.pal && !bars) continue;
    const d = Math.hypot(h.x - x, h.z - z), reach = h.pal ? PAL.join : Math.max(HEAP.mergeR, shapeOf(h).r + 0.4), e = h.pal ? d - 5 : d;
    if (d < reach && Math.abs(h.y - y) < HEAP.mergeDy && e < bd) { bd = e; best = h; }
  }
  return best;
}
// room left for a belt end at this spot (kg)
export const endRoom = (s, x, y, z, load = null) => { const h = heapNear(s, x, y, z, load); return Math.max(0, (h && h.pal ? PAL.cap : HEAP.beltCap) - (h ? heapKg(h) : 0)); };

// put a load on the ground at (x, y, z): joins a heap nearby or starts a new one. Returns the heap (or null for dust).
export function addHeap(s, x, y, z, load) {
  if (!s.heaps) s.heaps = [];
  if (!s.nextHeap) s.nextHeap = 1;
  if (sumKg(load) < HEAP.minKg) return null;
  const best = heapNear(s, x, y, z, load);
  if (best) { join(best, load); return best; }
  const h = { id: s.nextHeap++, x: r3(x), y: r3(y), z: r3(z), load: {} };
  join(h, load);
  s.heaps.push(h);
  if (s.heaps.length > HEAP.max) compact(s);
  return h;
}

// Where loosened rock collects (0.5.275): on one pile 2 to 3 m beside you, in a narrow tunnel behind you – never in front of the face you work on.
// The spot stays the same while you work near it, so that one big pile grows; further away a new one begins.
export const SPOIL = { dist: 2.8, near: 2.2, keep: 10, keepDy: 6, strike: 1.8, step: 2.3, flat: 0.55, eye: 1.4 };
const SPOIL_DIRS = [100, -100, 135, -135, 160, -160, 180];   // degrees away from where you look: beside, diagonally behind, behind
// q: { px, py, pz } player, { x, z } strike, old: last spot. avoid(x, z) = number: > 0 a piece stands there, < 0 a clearing machine reaches it.
// Returns { x, y, z } or null when there is no room anywhere (a tight shaft): then the rock falls down where it was loosened.
export function spoilSpot(q, old, world, avoid = () => 0) {
  if (!world.floorY) return null;
  const { px, py, pz } = q, solid = world.solidAt || (() => false);
  const clear = (x, y, z) => {   // nothing solid between you and the spot
    const d = Math.hypot(x - px, z - pz), n = Math.max(1, Math.ceil(d / 0.35));
    for (let i = 1; i < n; i++) { const u = i / n; if (solid(px + (x - px) * u, py + SPOIL.eye + (y - py) * u, pz + (z - pz) * u)) return false; }
    return true;
  };
  const floor = (x, z) => { for (const h of [0.5, 1.9, -0.8]) { const f = world.floorY(x, py + h, z); if (f !== null && f !== undefined) return f; } return null; };   // (ramps: the ground behind you is higher or lower)
  const okY = (f, y, dy) => f !== null && f !== undefined && Math.abs(f - y) <= dy;
  if (old && Math.hypot(old.x - px, old.z - pz) < SPOIL.keep && Math.abs(old.y - py) < SPOIL.keepDy && Math.hypot(old.x - q.x, old.z - q.z) > SPOIL.strike) {
    const f = world.floorY(old.x, old.y + 0.5, old.z);
    if (okY(f, old.y, 2.5) && Math.abs(f - py) < SPOIL.keepDy && clear(old.x, f, old.z)) return { x: old.x, y: f, z: old.z };
  }
  let fx = q.x - px, fz = q.z - pz; const l = Math.hypot(fx, fz);
  if (l < 0.2) { fx = 0; fz = 1; } else { fx /= l; fz /= l; }
  let best = null, bs = 1e9;
  for (const [k, dist] of [[0, SPOIL.dist], [4, SPOIL.near]]) SPOIL_DIRS.forEach((deg, i) => {
    const a = deg * Math.PI / 180, x = px + (fx * Math.cos(a) + fz * Math.sin(a)) * dist, z = pz + (fz * Math.cos(a) - fx * Math.sin(a)) * dist;
    if (Math.hypot(x - q.x, z - q.z) < SPOIL.strike) return;
    const sc0 = i + k + avoid(x, z);
    if (sc0 >= bs) return;
    const f = floor(x, z);
    if (!okY(f, py, SPOIL.step) || !clear(x, f, z)) return;
    const around = (d) => [[d, 0], [-d, 0], [0, d], [0, -d]].filter(([u, v]) => okY(floor(x + u, z + v), f, SPOIL.flat * Math.max(1, d))).length;
    if (around(0.6) < 3) return;   // not on a ledge at the foot of a wall
    const sc = sc0 + 2 * (4 - around(1.4)) + 2 * Math.abs(f - py);   // rather where the pile has room, rather level with you
    if (sc >= bs) return;
    bs = sc; best = { x, y: f, z };
  });
  return best;
}

// too many heaps: the smallest one is poured onto the nearest other one (repeat until the limit holds)
export function compact(s) {
  while (s.heaps.length > HEAP.max) {
    let si = 0, sk = 1e18;
    s.heaps.forEach((h, i) => { const k = h.pal ? 1e17 : heapKg(h); if (k < sk) { sk = k; si = i; } });
    const small = s.heaps[si];
    let near = null, nd = 1e18;
    for (const h of s.heaps) { if (h === small || h.pal !== small.pal) continue; const d = Math.hypot(h.x - small.x, h.z - small.z, (h.y - small.y) * 2); if (d < nd) { nd = d; near = h; } }
    if (near) join(near, small.load);
    s.heaps.splice(si, 1);
  }
}

// the load of a piece you take down falls to the ground. floorY(x, y, z) says where the ground below is (default: where the piece hung).
// A long belt drops its load along its length. The fuel of a generator (coal) comes down too.
export function dropPieceLoad(s, p, floorY) {
  const fy0 = floorY || ((x, y) => y), fy = (x, y, z) => { const v = fy0(x, y, z); return v === null || v === undefined ? y : v; };
  const load = {};
  if (p.load) for (const m in p.load) if (p.load[m] > 0) load[m] = p.load[m];
  if (p.t === 'generator' && p.fuel > 0) load.kohle = r3((load.kohle || 0) + p.fuel);
  if (p.melt && p.melt.kg > 0) load[p.melt.m] = r3((load[p.melt.m] || 0) + p.melt.kg);        // the charge in the furnace (0.5.304)
  if (p.load2) for (const m in p.load2) if (p.load2[m] > 0) load[m] = r3((load[m] || 0) + p.load2[m]); // the second cage of a lift
  if (sumKg(load) < HEAP.minKg) { return []; }
  const out = [];
  const len = p.t === 'band' ? (p.len || 2) : 0;
  if (len > HEAP.seg * 1.25) {
    const n = Math.ceil(len / HEAP.seg), ux = Math.sin(p.yaw || 0), uz = Math.cos(p.yaw || 0), hl = len / 2;
    for (let i = 0; i < n; i++) {
      const t = -hl + (i + 0.5) * len / n, part = {};
      for (const m in load) part[m] = load[m] / n;
      const x = p.x + ux * t, z = p.z + uz * t, y = p.y + (p.h || 0) * t / (2 * hl);
      const h = addHeap(s, x, fy(x, y, z), z, part); if (h && !out.includes(h)) out.push(h);
    }
  } else {
    const h = addHeap(s, p.x, fy(p.x, p.y, p.z), p.z, load); if (h) out.push(h);
  }
  if (p.load) p.load = {}; if (p.load2) p.load2 = {}; if (p.melt) p.melt = null;
  if (p.t === 'generator') p.fuel = 0;
  return out;
}

// take up to `kg` from a heap (every material in the share it has in the heap). Returns { taken, kg }; an empty heap is removed.
// from = [x, z]: where you stand with the shovel, the heap gets smaller on that side
export function takeFromHeap(s, id, kg, from = null) {
  const i = s.heaps.findIndex((h) => h.id === id);
  if (i < 0) return { taken: {}, kg: 0 };
  const h = s.heaps[i], tot = heapKg(h), want = Math.min(kg, tot), taken = {};
  if (want <= 0) return { taken, kg: 0 };
  if (want >= tot - 0.001) { Object.assign(taken, h.load); s.heaps.splice(i, 1); return { taken, kg: tot }; }
  const f = want / tot;
  for (const m in h.load) { const k = r3(h.load[m] * f); if (k > 0) taken[m] = k; h.load[m] = r3(h.load[m] - k); if (h.load[m] <= 0.0005) delete h.load[m]; }
  if (heapKg(h) < 0.001) s.heaps.splice(i, 1); else if (from) digInto(h, from[0], from[1], tot); else if (h.cut) fitCut(h, heapKg(h), heapSize);
  return { taken, kg: sumKg(taken) };
}

// ray (unit direction) against the heaps (domes): the nearest one hit within maxDist, or null.
// Returns { heap, t, x, y, z, n } with the surface normal at the hit.
export function rayHeaps(s, ox, oy, oz, dx, dy, dz, maxDist) {
  let best = null;
  for (const h of s.heaps || []) {
    if (h.pal) continue;   // (bars on a pallet are taken by hand, not dug)
    const { r, h: hh } = shapeOf(h);
    if (Math.hypot(h.x - ox, h.z - oz) > maxDist + r + 1) continue;
    if (h.cut) { const q = rayCut(h, r, hh, ox, oy, oz, dx, dy, dz, best ? Math.min(best.t, maxDist) : maxDist); if (q) best = { heap: h, ...q }; continue; }
    // ellipsoid -> unit sphere
    const px = (ox - h.x) / r, py = (oy - h.y) / hh, pz = (oz - h.z) / r, vx = dx / r, vy = dy / hh, vz = dz / r;
    const a = vx * vx + vy * vy + vz * vz, b = 2 * (px * vx + py * vy + pz * vz), c = px * px + py * py + pz * pz - 1;
    const disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    const sq = Math.sqrt(disc);
    for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
      if (t < 0 || t > maxDist) continue;
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      if (y < h.y - 0.05) continue;                       // only the part above the ground counts
      if (!best || t < best.t) {
        const nx = (x - h.x) / (r * r), ny = (y - h.y) / (hh * hh), nz = (z - h.z) / (r * r), l = Math.hypot(nx, ny, nz) || 1;
        best = { heap: h, t, x, y, z, n: [nx / l, ny / l, nz / l] };
      }
      break;
    }
  }
  return best;
}

// the ground under heaps changed (you dug away beneath them): they sink down to the new ground
export function settleHeaps(s, floorY, x, y, z, R) {
  let n = 0;
  for (const h of s.heaps || []) {
    if (Math.hypot(h.x - x, h.z - z) > R + 1.2 || Math.abs(h.y - y) > R + 2.5) continue;
    const f = floorY(h.x, h.y + 0.4, h.z);
    if (f !== null && f !== undefined && f < h.y - 0.1) { h.y = r3(f); n++; }
  }
  return n;
}
