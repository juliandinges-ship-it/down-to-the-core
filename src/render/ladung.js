// What lies in buckets and wheelbarrows (0.5.345, Julian chose variant B): a fine fill that follows the inside of the tub, broken stones stuck in it, every material
// in its share. Little rock lies there as single stones. One mesh per container, built anew only when the load changes visibly.
// Pure numbers down to `showLoad`, checked by tests/sim/paket345.test.mjs.
import { MATERIALS } from '../data/catalog.js';
import { cutStone } from './schuttform.js';
import { markOf } from './brocken.js';
import { isGem, under } from './haufenform.js';
import { stoneMix } from './schutt.js';
const rnd = (a, b) => { let v = Math.imul(a + 1, 0x27d4eb2d) ^ Math.imul(b + 1, 0x165667b1); v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d); v = Math.imul(v ^ (v >>> 12), 0x297a2d39); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };
export const SKIN = 100;   // added to the material number in the vertex colour: fine fill instead of a stone (schutt.js, brocken.js)

// ---- the inside of a tub as heights on a grid: { nx, nz, c (cell), x0, z0, H (floor, Infinity = wall or outside), rim }
export function finish(S) {   // distance to the wall in cells, list of the cells inside, volume up to the rim
  const { nx, H } = S, R = (S.R = new Float32Array(H.length)); let q = []; S.cells = [];
  for (let k = 0; k < H.length; k++) if (H[k] < 1e8) { S.cells.push(k); if ([k - 1, k + 1, k - nx, k + nx].some((w) => !(H[w] < 1e8))) { R[k] = 1; q.push(k); } }
  while (q.length) { const n = []; for (const k of q) for (const w of [k - 1, k + 1, k - nx, k + nx]) if (H[w] < 1e8 && !R[w]) { R[w] = R[k] + 1; n.push(w); } q = n; }
  S.Rm = S.cells.reduce((a, k) => Math.max(a, R[k]), 1); S.low = S.cells.reduce((a, k) => Math.min(a, H[k]), 1e9); S.vol = S.cells.reduce((a, k) => a + Math.max(0, S.rim - H[k]), 0) * S.c * S.c; S.wide = Math.sqrt(S.cells.length) * S.c; return S;
}
// from its triangles (9 numbers each), seen from above. box = [x0, x1, z0, z1]
export function tubShape(tris, box, rim, c = 0.016) {
  const nx = Math.ceil((box[1] - box[0]) / c), nz = Math.ceil((box[3] - box[2]) / c), T = new Float32Array(nx * nz).fill(-1), S = { nx, nz, c, x0: box[0], z0: box[2], rim };
  for (let t = 0; t < tris.length; t += 9) {
    const ax = tris[t], ay = tris[t + 1], az = tris[t + 2], bx = tris[t + 3], by = tris[t + 4], bz = tris[t + 5], dx = tris[t + 6], dy = tris[t + 7], dz = tris[t + 8], D = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(D) < 1e-9) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, dx) - S.x0) / c)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, dx) - S.x0) / c)), j0 = Math.max(0, Math.floor((Math.min(az, bz, dz) - S.z0) / c)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, dz) - S.z0) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = S.x0 + (i + 0.5) * c, z = S.z0 + (j + 0.5) * c, u = ((bz - dz) * (x - dx) + (dx - bx) * (z - dz)) / D, v = ((dz - az) * (x - dx) + (ax - dx) * (z - dz)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = u * ay + v * by + (1 - u - v) * dy; if (y > T[j * nx + i]) T[j * nx + i] = y; }
  }
  // inside is what you reach from the middle without ever going down again (over the rim it drops)
  const mid = Math.floor(nz / 2) * nx + Math.floor(nx / 2), H = (S.H = new Float32Array(nx * nz).fill(Infinity)), todo = [mid]; if (!(T[mid] > 0)) return null; H[mid] = T[mid];
  while (todo.length) { const k = todo.pop(), i = k % nx; for (const q of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (q >= 0 && q < nx * nz && H[q] === Infinity && T[q] > 0 && T[q] < rim + 0.05 && T[q] > T[k] - 0.015) { H[q] = T[q]; todo.push(q); } }
  finish(S); return S;
}
export function coneShape(rBot, rTop, bottom, rim, c = 0.009) {
  const n = Math.ceil(rTop * 2 / c) + 2, H = new Float32Array(n * n).fill(Infinity), o = n * c / 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.hypot((i + 0.5) * c - o, (j + 0.5) * c - o); if (r < rTop * 1.05) H[j * n + i] = bottom + Math.max(0, (r - rBot) / (rTop - rBot)) * (rim - bottom); }
  return finish({ nx: n, nz: n, c, x0: -o, z0: -o, H, rim });
}
export function boxShape(w, d, cz, bottom, rim, c = 0.02) { const nx = Math.ceil(w / c) + 2, nz = Math.ceil(d / c) + 2, H = new Float32Array(nx * nz).fill(Infinity); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) H[j * nx + i] = bottom; return finish({ nx, nz, c, x0: -nx * c / 2, z0: cz - nz * c / 2, H, rim }); }

// the surface for the share f: level at the wall, heaped up towards the middle
export function surface(S, f) {
  const { H, R, cells, c, rim } = S, up = (k, L) => L + (0.03 + 0.14 * f) * S.wide * 1.5 * Math.pow(Math.min(1, R[k] / (S.Rm * 0.95)), 0.8), want = S.vol * 1.06 * f;
  let lo = S.low - 0.1, hi = rim + 0.1; for (let n = 0; n < 22; n++) { const L = (lo + hi) / 2; let V = 0; for (const k of cells) V += Math.max(0, up(k, L) - H[k]); if (V * c * c > want) hi = L; else lo = L; }
  return (k) => Math.min(up(k, lo), rim + 0.3 * S.wide);
}
// a stone as directions: corners of a cube-like ball (20 triangles) and the same divided once (80)
const T5 = (1 + Math.sqrt(5)) / 2, V0 = [[-1, T5, 0], [1, T5, 0], [-1, -T5, 0], [1, -T5, 0], [0, -1, T5], [0, 1, T5], [0, -1, -T5], [0, 1, -T5], [T5, 0, -1], [T5, 0, 1], [-T5, 0, -1], [-T5, 0, 1]].map((v) => v.map((w) => w / Math.hypot(1, T5)));
const F0 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const BALL = [{ v: V0, f: F0 }, (() => { const v = V0.slice(), f = [], mid = new Map(), m = (a, b) => { const k = Math.min(a, b) * 100 + Math.max(a, b); if (!mid.has(k)) { const q = v[a].map((w, i) => w + v[b][i]), l = Math.hypot(...q); mid.set(k, v.push(q.map((w) => w / l)) - 1); } return mid.get(k); }; for (const [a, b, c] of F0) { const x = m(a, b), y = m(b, c), z = m(c, a); f.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } return { v, f }; })()];
const cuts = new Map(), stone = (i, big) => { const k = i % 14 + (big ? 100 : 0); if (!cuts.has(k)) cuts.set(k, cutStone(BALL[big ? 1 : 0].v.flat(), 20 + i % 14)); return cuts.get(k); };

export { BALL, stone, rnd };
const hard = (m) => ((MATERIALS[m] || {}).hardness || 1) >= 3;
// which stones lie where: { stones: [{ m, x, y, z, s, i }], top (surface or null), soil }
export function layout(S, load, f, few = false) {
  const N = Object.keys(load).filter((m) => load[m] > 0 && !m.endsWith('barren')).sort((a, b) => load[b] - load[a]), sum = N.reduce((a, m) => a + load[m], 0); if (!sum) return { stones: [], top: null };
  const pick = (r) => { let s = 0; for (const m of N) { s += load[m] / sum; if (r <= s) return m; } return N[0]; }, rock = N.filter(hard).reduce((a, m) => a + load[m], 0) / sum, { nx, H, c, x0, z0, cells, R } = S, stones = [], base = Math.min(0.055, S.wide * 0.085);
  const at = (x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); return i < 0 || j < 0 || i >= nx || j >= S.nz ? -1 : j * nx + i; };
  const room = (x, z, r, y) => { for (let a = 0; a < 6.28; a += 0.785) { const k = at(x + Math.cos(a) * r, z + Math.sin(a) * r); if (k < 0 || !(H[k] <= y)) return false; } return true; };
  if (rock > 0.85 && f < 0.4) {   // single stones: one after the other drops to the lowest place that has room
    const Y = Float32Array.from(H), cap = S.vol * f * 0.62; let V = 0;
    for (let i = 0; i < 260 && V < cap; i++) {
      const m = pick(rnd(i, 1)), s = base * (hard(m) ? 0.55 + 0.85 * rnd(i, 4) ** 2 : 0.35); let b = null;
      for (let q = 0; q < 30; q++) { const k = cells[Math.floor(rnd(i * 31 + q, 2) * cells.length)], x = x0 + (k % nx + 0.5) * c, z = z0 + (Math.floor(k / nx) + 0.5) * c; if (!room(x, z, s * 1.02, 1e8)) continue; let y = Y[k]; for (const r of [0.45, 0.72, 0.95]) for (let a = 0; a < 6.28; a += 1.05) y = Math.max(y, Y[at(x + Math.cos(a) * s * r, z + Math.sin(a) * s * r)] - s * 0.78 * (1 - Math.sqrt(1 - r * r))); if (!b || y < b.y) b = { x, z, y }; }
      if (!b) continue; const w = Math.ceil(s / c); for (let p = -w; p <= w; p++) for (let q = -w; q <= w; q++) { const d = Math.hypot(p, q) * c / s, k = at(b.x + p * c, b.z + q * c); if (d < 1 && k >= 0) Y[k] = Math.max(Y[k], b.y + s * 0.78 * (0.75 + Math.sqrt(1 - d * d))); }
      V += 3.1 * s ** 3; stones.push({ m, x: b.x, z: b.z, y: b.y + s * 0.7, s, i });
    }
    return { stones, top: null };
  }
  const top = surface(S, f), want = (few ? 110 : 230) * (S.dense || 1);
  for (let i = 0; i < want * 1.6; i++) {
    const m = pick(rnd(i, 1)), s = base * (hard(m) ? 0.42 + 1.05 * rnd(i, 4) ** 2.6 : m === 'sand' ? 0.12 : 0.15 + 0.32 * rnd(i, 4) ** 3), k = cells[Math.floor(rnd(i, 2) * cells.length)], x = x0 + (k % nx + rnd(i, 5)) * c, z = z0 + (Math.floor(k / nx) + rnd(i, 6)) * c, y = top(k);
    if (y < H[k] + 0.004 || !room(x, z, s * 1.05, y + s * 0.1)) continue; stones.push({ m, x, z, y: y + s * (0.05 + rnd(i, 7) * 0.3), s, i });
  }
  return { stones, top, soil: under(rock > 0.6 ? N.find(hard) : N.find((m) => !hard(m)) || N[0]) };
}
// all of it as one mesh: { positions, normals, colors, indices }
export function loadGeo(S, load, f, few = false) {
  const L = layout(S, load, f, few), pos = [], nor = [], col = [], ind = [], { nx, H, R, c, cells } = S;
  if (L.top) {
    const id = new Int32Array(H.length).fill(-1), mk = markOf(L.soil) + SKIN, Y = new Map(); for (const k of cells) Y.set(k, L.top(k) + (R[k] < 2 ? 0 : (rnd(k, 3) - 0.5) * 0.006));
    for (const k of cells) { if (![k, k - 1, k + 1, k - nx, k + nx, k - nx - 1, k - nx + 1, k + nx - 1, k + nx + 1].some((q) => Y.get(q) >= H[q])) continue; const y = Y.get(k), g = (a, b) => ((Y.get(b) ?? y) - (Y.get(a) ?? y)) / (2 * c), sx = g(k - 1, k + 1), sz = g(k - nx, k + nx), l = Math.hypot(sx, 1, sz), q = (0.8 + rnd(k, 4) * 0.25) * (0.7 + 0.3 * Math.min(1, R[k] / 3));
      let px = k % nx, pz = Math.floor(k / nx), py = y;
      if (y < H[k]) { let n = 0, ax = 0, az = 0, ay = 0; for (const d of [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -1 - nx]) { const o = k + d, over = Y.has(o) ? Y.get(o) - H[o] : -1; if (over < 0) continue; const t = Math.min(1, over / (over + H[k] - y + 1e-6) + 0.12), ox = o % nx, oz = Math.floor(o / nx); n++; ax += ox + (px - ox) * t; az += oz + (pz - oz) * t; ay += Y.get(o) + (y - Y.get(o)) * t; } if (n) { px = ax / n; pz = az / n; py = ay / n; } }   // the edge runs where the fill meets the wall, not along the grid
      id[k] = pos.length / 3; pos.push(S.x0 + (px + 0.5) * c, py, S.z0 + (pz + 0.5) * c); nor.push(-sx / l, 1 / l, -sz / l); col.push(q, q, q, mk); }
    for (const k of cells) { const a = id[k], b = id[k + 1], d = id[k + nx + 1], e = id[k + nx]; if (a < 0 || b < 0 || d < 0 || e < 0 || [k, k + 1, k + nx, k + nx + 1].every((q) => Y.get(q) < H[q] - 0.004)) continue; ind.push(a, b, d, a, d, e); }
  }
  for (const s of L.stones) {
    const big = !few && s.s > 0.034, st = stone(s.i, big), gem = isGem(s.m), ay = rnd(s.i, 20) * 6.28, ax = (rnd(s.i, 21) - 0.5) * 1.4, ca = Math.cos(ay), sa = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax), q = (0.72 + rnd(s.i, 22) * 0.42) * 0.86, w = 0.02 + rnd(s.i, 23) * 0.09, fl = gem ? 0.6 : 0.7 + rnd(s.i, 24) * 0.2, o = pos.length / 3, mk = markOf(s.m);
    const turn = (x, y, z) => { const y1 = y * cx - z * sx, z1 = y * sx + z * cx; return [x * ca + z1 * sa, y1, -x * sa + z1 * ca]; };
    for (let j = 0; j < st.pos.length; j += 3) { const p = turn(st.pos[j] * s.s * (gem ? 0.6 : 1), st.pos[j + 1] * s.s * fl, st.pos[j + 2] * s.s * (gem ? 1.1 : 0.95)), n = turn(st.nor[j], st.nor[j + 1], st.nor[j + 2]), ao = 0.5 + 0.5 * Math.min(1, Math.max(0, p[1] / s.s * 0.8 + 0.6)) ; pos.push(s.x + p[0], s.y + p[1], s.z + p[2]); nor.push(n[0], n[1], n[2]); col.push(q * ao * (1 + w), q * ao, q * ao * (1 - w), mk); }
    for (const [a, b, d] of BALL[big ? 1 : 0].f) ind.push(o + a, o + d, o + b);
  }
  return { positions: pos, normals: nor, colors: col, indices: ind, stones: L.stones, top: L.top };
}
// how finely a change shows: 1/40 of the tub, shares of the materials in tenths
export function loadKey(load, f) { const sum = Object.keys(load).reduce((a, m) => a + load[m], 0) || 1; return Math.max(1, Math.round(f * 40)) + '|' + Object.keys(load).filter((m) => load[m] > 0).sort().map((m) => m + Math.round(load[m] / sum * 10)).join(); }
let few = false; export const setLoadQuality = (q) => { few = q === 'niedrig'; }, fewStones = () => few;
export function showLoad(fill, S, load, f) {
  fill.isVisible = f > 0.001; if (!fill.isVisible) return; const key = loadKey(load, f); if (fill.dttcLoad === key) return; fill.dttcLoad = key;
  const g = loadGeo(S, load, Math.max(1, Math.round(f * 40)) / 40, few), vd = new BABYLON.VertexData(); vd.positions = g.positions; vd.normals = g.normals; vd.colors = g.colors; vd.indices = g.indices; vd.applyToMesh(fill, true); fill.material = stoneMix(fill.getScene());
}
