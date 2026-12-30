// Heaps of broken rock (0.5.329): where which stone lies, what a stone looks like, what happens when a shovel goes in. Pure numbers, no graphics;
// schutt.js draws them, the tests check them.
import { MATERIALS } from '../data/catalog.js';
import { moundAt, wob, cutAt } from '../game/haufenprofil.js';

// p: how sharp the edges are · big / grit: stones per m² · s: radius of the smallest big stone (m) · wide: how much bigger the biggest is · few: exponent, high = few big ones
export const ROCK = { n: 9, p: 60, big: 50, grit: 120, s: 0.052, wide: 2.0, few: 3.0, gs: 0.03, flat: 0.72 };
const rnd = (a, b) => { let v = Math.imul(a + 1, 0x27d4eb2d) ^ Math.imul(b + 1, 0x165667b1); v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d); v = Math.imul(v ^ (v >>> 12), 0x297a2d39); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };

// A stone: a ball cut by planes on all sides. The normal comes from the planes themselves, so few triangles already look like clean break faces with worn edges.
export function cutStone(dirs, seed, p = ROCK.p, N = ROCK.n) {
  const P = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, a = i * 2.39996 + (rnd(seed, i) - 0.5) * 1.1, q = Math.max(-0.96, Math.min(0.96, y + (rnd(seed, i + 40) - 0.5) * 0.3)), r = Math.sqrt(1 - q * q); P.push([Math.cos(a) * r, q, Math.sin(a) * r, 0.62 + rnd(seed, i + 80) * 0.36]); }
  const pos = [], nor = [];
  for (let i = 0; i < dirs.length; i += 3) {
    const l = Math.hypot(dirs[i], dirs[i + 1], dirs[i + 2]) || 1, d = [dirs[i] / l, dirs[i + 1] / l, dirs[i + 2] / l]; let S = 0; const n = [0, 0, 0];
    for (const q of P) { const t = Math.max(0, d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / q[3], w = Math.pow(t, p - 1); S += w * t; for (let k = 0; k < 3; k++) n[k] += w * q[k] / q[3]; }
    const r = Math.min(1.25, Math.pow(S, -1 / p)), m = Math.hypot(...n) || 1; pos.push(d[0] * r, d[1] * r, d[2] * r); nor.push(n[0] / m, n[1] / m, n[2] / m);
  }
  return { pos, nor };
}

export { moundAt, wob } from '../game/haufenprofil.js';
const hardOf = (m) => ((MATERIALS[m] || {}).hardness || 1) >= 3;
// the pieces of a heap: [{ m, grit, x, y, z, sx, sy, sz, ax, ay, az, tint }]
export function rubble(h, r, hh, thin, ground, matAt, live = null, max = 1700, aside = null) {
  const r0 = live ? live.r0 : r, Q = ROCK, out = [], area = Math.PI * r0 * r0 * 1.18, k0 = Math.min(1.08, 0.62 + r0 * 0.24), want = area * (Q.big + Q.grit) / (k0 * k0), sc = Math.min(1, max / want) * thin;
  const put = (grit, n) => { for (let i = 0; i < n; i++) {
    const nr = grit ? i + 50000 : i; if (live && live.gone.has(nr)) continue; const gen = (live && live.gen.get(nr)) || 0, k = h.id * 4099 + nr + gen * 104729, stray = grit ? i % 7 === 6 : i % 24 === 23, u = (0.5 + i * 0.7548776662 + h.id * 0.13) % 1, v = (0.5 + i * 0.5698402910 + h.id * 0.37) % 1, a = v * Math.PI * 2;
    const rho = stray ? 1 + rnd(k, 2) ** 1.6 * 0.34 : Math.sqrt(u) * 1.01, R = rho * r * wob(h.id, a) + (gen ? (rnd(k, 15) - 0.5) * 0.14 : 0), m = matAt(rnd(k, 1)); let x = h.x + Math.cos(a) * R, z = h.z + Math.sin(a) * R; const hard = hardOf(m);
    const e = Math.pow(rnd(k, 4), Q.few), foot = grit ? 1 : 0.86 + 0.3 * Math.min(1, rho) , s = (grit ? Q.gs * (0.7 + rnd(k, 4) * 1.1) : Q.s * (1 + e * Q.wide) * foot) * k0 * (hard ? 1 : m === 'sand' ? 0.5 : 0.72) / Math.sqrt(Math.max(0.62, sc / thin)) / Math.pow(thin, 0.3); if (aside) [x, z] = aside(x, z, s, rnd(k, 11));
    const sy = s * (Q.flat + rnd(k, 12) * 0.22), g = ground ? ground(x, z) : h.y, up = moundAt(h, r, hh, x, z), gy = (Number.isFinite(g) ? Math.max(h.y - 2.5, Math.min(h.y + 0.4, g)) : h.y), on = up > 0.02 ? Math.max(gy, h.y + up) : gy, off = sy * (stray ? 0.45 : 0.18 + rnd(k, 5) * 0.3), roll = stray ? 0.5 : 1.5;
    out.push({ nr, m, grit, x, z, y: on + off, gy, top: up > 0.02 ? h.y + up : -1e9, off, sx: s * (0.85 + rnd(k, 6) * 0.45), sy, sz: s * (0.85 + rnd(k, 13) * 0.25), ax: (rnd(k, 7) - 0.5) * roll, ay: rnd(k, 8) * 6.28, az: (rnd(k, 9) - 0.5) * roll, tint: (0.74 + rnd(k, 10) * 0.42) * (grit ? 0.88 : 1), warm: 0.02 + rnd(k, 14) * 0.09 });
  } };
  put(false, Math.round(area * Q.big / (k0 * k0) * sc)); put(true, Math.round(area * Q.grit / (k0 * k0) * sc)); return out;
}

// ---- shovelling: stones leave where the blade goes in, the ones around it slide after, the hollow fills up again
export const BITE_ = { r: 0.34, d: 0.17, max: 6, wait: 0.7, heal: 1.1 };
export const liveHeap = (kg, r) => ({ kg0: kg, r0: r, dents: [], gone: new Set(), gen: new Map(), sink: new Map(), cur: new Map(), n0: 0, rest: 9 });
export function biteHeap(v, x, z, kg, k) {   // k: kg left in the heap
  const L = v.live, old = L.dents.find((d) => Math.hypot(d.x - x, d.z - z) < 0.26), big = Math.min(1.5, 0.7 + Math.cbrt(kg) * 0.22);
  if (old) { old.d = Math.min(0.32, old.d + BITE_.d * 0.55 * big); old.x += (x - old.x) * 0.4; old.z += (z - old.z) * 0.4; old.r = Math.min(0.6, old.r + 0.03); } else { L.dents.push({ x, z, r: BITE_.r * big, d: BITE_.d * big }); if (L.dents.length > BITE_.max) L.dents.shift(); }
  const D = L.dents.reduce((a, d) => (Math.hypot(d.x - x, d.z - z) < Math.hypot(a.x - x, a.z - z) ? d : a)); L.rest = 0; L.turns = (L.turns || 0) + 1;
  const P = v.chunks.filter((c) => !c.core && !L.sink.has(c.nr)), want = Math.round(L.n0 * Math.pow(Math.max(0, k) / L.kg0, 2 / 3)), out = [];
  for (const c of P) if (Math.hypot(c.x - x, c.z - z) < D.r * (c.grit ? 0.95 : 1.05)) { L.gen.set(c.nr, (L.gen.get(c.nr) || 0) + 1); L.cur.delete(c.nr); L.fresh = (L.fresh || new Set()).add(c.nr); } else out.push(c);   // taken away: what lay underneath shows
  // the heap has become smaller: stones all over it sink in between the others (nothing pops)
  const n = Math.max(0, P.length - want); out.map((c) => [rnd(c.nr, 31 + L.gen.size) + Math.min(1, Math.hypot(c.x - x, c.z - z)) * 0.4, c]).sort((a, b) => a[0] - b[0]).slice(0, n).forEach(([, c]) => L.sink.set(c.nr, 0));
}
// taken away without a shovel (clearing belt, bucket elevator): as many pieces fewer as the heap got smaller
export function trim(L, C, kg) {
  let n = C.length - 1 - Math.round(L.n0 * Math.pow(Math.min(1, kg / L.kg0), 2 / 3)); if (n < Math.max(6, C.length * 0.03)) return C;
  const out = new Set(C.filter((c) => !c.core).map((c) => [rnd(c.nr, 41), c.nr]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1])); for (const nr of out) { L.gone.add(nr); L.cur.delete(nr); } return C.filter((c) => c.core || !out.has(c.nr));
}
// the pieces around the hollows: they slide towards it and lie lower. All others stay the same objects (cheap: only a few hundred change).
export function sag(C, dents) {
  if (!dents.length) return C;
  return C.map((c) => { if (c.core) return c; let x = c.x, z = c.z, low = 0, hit = false;
    for (const d of dents) { const u = Math.hypot(x - d.x, z - d.z) / d.r; if (u >= 1.8) continue; hit = true; low += d.d * (Math.exp(-u * u * 2.6) - 0.16 * Math.exp(-((u - 1.15) ** 2) * 22)); if (u > 0.05) { const f = 0.35 * d.d * Math.sin(u / 1.8 * Math.PI) / (u * d.r); x += (d.x - x) * f; z += (d.z - z) * f; } }
    return hit ? { ...c, x, z, y: Math.max(c.gy, c.top - low) + c.off } : c; });
}
export function settle(L, dt) { L.rest += dt; for (const [nr, t] of L.sink) if (t > 0.6) { L.sink.delete(nr); L.gone.add(nr); L.cur.delete(nr); } else L.sink.set(nr, t + dt); if (L.rest > BITE_.wait) { const f = Math.exp(-dt / BITE_.heal); for (const d of L.dents) d.d *= f; L.dents = L.dents.filter((d) => d.d > 0.012); } return L.dents.length > 0 || L.sink.size > 0 || L.rest < BITE_.wait + 1.2; }
// where each piece is drawn right now: it follows its place in the heap, big ones slower, and rolls while it moves
export function follow(L, C, dt) {   // (dt = Infinity: at once)
  const seen = L.cur, out = C.map((c) => { if (c.core) return c; const q = L.cur.get(c.nr); if (!q) { const f0 = L.fresh && L.fresh.has(c.nr), n = [c.x, c.y - (f0 ? 0.12 : 0), c.z, 0]; seen.set(c.nr, n); return f0 ? { ...c, y: n[1] } : c; } const down = (L.sink.get(c.nr) || 0) * c.sy * 3;
    if (!down && Math.abs(c.x - q[0]) + Math.abs(c.y - q[1]) + Math.abs(c.z - q[2]) < 0.0015) return q[3] || q[0] !== c.x ? { ...c, x: q[0], y: q[1], z: q[2], ax: c.ax + q[3] } : c; const f = 1 - Math.exp(-dt * (c.grit ? 9 : 6) * (0.6 + rnd(c.nr, 21) * 0.8)), dx = (c.x - q[0]) * f, dy = (c.y - down - q[1]) * f, dz = (c.z - q[2]) * f; q[0] += dx; q[1] += dy; q[2] += dz; q[3] += Math.hypot(dx, dy, dz) / Math.max(0.03, c.sy) * 0.7; seen.set(c.nr, q);
    return { ...c, x: q[0], y: q[1], z: q[2], ax: c.ax + q[3] }; });
  L.fresh = null; return out;
}

// ---- a heap that you have shovelled into (0.5.345): the stones above the bite slide down its face towards you, the ones it has passed are gone but for a few.
// Everything follows from the radius of the cuts alone, so it moves as smoothly as that grows. Stones out of its way stay the same objects.
export function applyCut(h, r, hh, C, cuts) {
  return C.map((c) => {
    if (c.core) return { ...c, dents: cuts }; let d = null, s = 1e9; for (const q of cuts) { const y = cutAt(q, c.x, c.z); if (y < s) { s = y; d = q; } }
    const was = moundAt(h, r, hh, c.x, c.z), drop = was < 0.004 ? 0 : was - Math.min(was, s), pass = was < 0.004 || rnd(c.nr, 61) <= (c.grit ? 0.2 : 0.05) ? 0 : Math.max(0, (0.1 - Math.hypot(c.x - d.x, c.z - d.z) + d.R) / 0.24);
    if (pass >= 1) return null; if (drop <= 0 && !pass) return c;   // (pass: the edge of the bite goes by, the stone sinks away)
    const l = Math.hypot(d.x - c.x, d.z - c.z) || 1, go = Math.min(0.32, drop * 0.5, l * 0.5), x = c.x + (d.x - c.x) / l * go, z = c.z + (d.z - c.z) / l * go, now = moundAt(h, r, hh, x, z, cuts);
    const y = Math.max(c.gy, h.y + now) + c.off - pass * (c.sy * 1.4 + c.off), roll = { x, z, ax: c.ax + drop * 5, ay: c.ay + drop * 1.5 };
    return { ...c, ...roll, y };
  }).filter(Boolean);
}
