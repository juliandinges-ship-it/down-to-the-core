// Schaufelradbagger (bucket-wheel excavator, 0.5.130): pure logic, no rendering.
// The machine digs a fixed field slice by slice. Every slice ("Scheibe", height h) follows the same timetable:
//   1 it stands on the old floor, reaches down and cuts the far half while backing off · 2 turns round, drives down a ramp
//   3 cuts the other half from the new floor while driving forward. The next slice is the mirror image, so it never travels far.
// The timetable (plan) is worked out once per model; state.placed only stores slice number `lay`, time `q` and finished steps `si`.
import { MATERIALS } from '../data/catalog.js';

// W/Lf field (m) · h slice height · rate kg/s · cap buffer · a/Ro rounded field ends · pivY/zP/L/R boom geometry · tail radius of the ballast
export const SRAD = {
  srad_a: { no: '45', W: 14, Lf: 18, h: 2.0, rate: 45, cap: 600, kw: 35, zP: 1.516, pivY: 3.18, L: 5.6, R: 2.1, bw: 0.62, tl: 4.4, half: 1.75, tail: 4.1, bite: 1.0 },
  srad_b: { no: '100', W: 20, Lf: 26, h: 2.8, rate: 100, cap: 1300, kw: 60, zP: 1.936, pivY: 3.97, L: 8.6, R: 2.85, bw: 0.8, tl: 5.8, half: 2.25, tail: 5.6, bite: 1.3 },
};
// 0.5.235: bigger wheel (1.5 x) and higher slices. Pits begun before finish their current slice with the old numbers, and old digs in a save are
// replayed with them. Everything that carries `g: 1` (machine, left pit, dig) uses the new ones; the shape of the field is the same for both.
const SRAD0 = {
  srad_a: { no: '45', W: 14, Lf: 18, h: 1.6, rate: 45, cap: 600, kw: 35, zP: 1.516, pivY: 3.18, L: 5.6, R: 1.4, bw: 0.62, tl: 4.4, half: 1.75, tail: 4.1, bite: 1.0 },
  srad_b: { no: '100', W: 20, Lf: 26, h: 2.2, rate: 100, cap: 1300, kw: 60, zP: 1.936, pivY: 3.97, L: 8.6, R: 1.9, bw: 0.8, tl: 5.8, half: 2.25, tail: 5.6, bite: 1.3 },
};
// 0.5.237: the two drive upgrades of the SR 100 (`g: 2`, `g: 3`): higher slices, wider bites, faster driving; `dig` = cutting speed the timetable is
// built with (kg/s of ground), `rate` = what really comes out, `v` = driving and slewing speed. From stage 2 on there is a second outlet.
const FAST = {
  2: { ...SRAD.srad_b, h: 3.4, bite: 2.6, ramp: 2.2, v: 1.2, dig: 250, rate: 120, cap: 2000 },
  3: { ...SRAD.srad_b, h: 3.4, bite: 2.6, ramp: 2.2, v: 1.9, dig: 560, rate: 240, cap: 3600 },
};
export const SRAD_UP = ['srx1', 'srx2']; // gear ids
export const sradStage = (t, gear) => (t === 'srad_b' ? (gear.includes('srx2') ? 3 : gear.includes('srx1') ? 2 : 1) : 1);
const specOf = (o) => (typeof o === 'string' ? SRAD[o] : !o.g ? SRAD0[o.t] : o.g > 1 && o.t === 'srad_b' ? FAST[o.g] : SRAD[o.t]);
export const sradSpec = specOf;
export const sliceH = (o) => specOf(o).h;
export const pitDepth = (p) => (p.lay || 0) * specOf(p).h - (p.up || 0); // depth of the floor below the start
export const isSrad = (t) => t === 'srad_a' || t === 'srad_b';
export const SR = { kgM3: 27, beltPer: 80, hard: 4, maxDepth: 160, outside: 1.5 }; // kgM3 like tunnel excavator / boring machine
const r3 = (v) => Math.round(v * 1000) / 1000, HP = Math.PI / 2;

// derived numbers of a model
function derive(S) {
  if (S.Wc) return S;
  S.Wc = S.W / 2;
  S.lT = Math.asin((S.R - S.h - S.pivY) / S.L); S.lH = Math.asin((S.R - S.pivY) / S.L); S.lUp = 0.95;
  S.rT = S.zP + S.L * Math.cos(S.lT); S.rH = S.zP + S.L * Math.cos(S.lH);
  S.Ro = S.rT + S.R * 0.9; S.a = S.Lf / 2 - S.Ro;
  { const o = SRAD0[S.no === '45' ? 'srad_a' : 'srad_b']; if (o !== S) derive(o); S.fa = o.a; S.fRo = o.Ro; } // rounded ends of the field
  S.zE = S.Lf / 2 - S.tail - 0.3;
  S.beltV = -(S.Wc - 1.1); S.zT = S.zE + 0.75;        // floor belt along the side wall, lift tower at its end
  S.outV = -(S.Wc + SR.outside);
  return S;
}
// signed distance to the edge of the field (positive inside)
export function inField(t, v, z) { const S = derive(SRAD[t]), az = Math.abs(z) - S.fa; return Math.min(S.Wc - Math.abs(v), az > 0 ? S.fRo - Math.hypot(v, az) : 99); }

const C = 0.5; // plan grid (m)
const plans = new Map(); // by spec
// built twice: the second pass starts exactly where the slice before it ended (mirrored), so nothing jumps
// (o: a type → new machine, or a machine / pit / dig)
export function planOf(o) { const S = specOf(o), t = o.t || o; let P = plans.get(S); if (!P) { const e = build(t, S, null).steps.at(-1).b; plans.set(S, P = build(t, S, { z: -e.z, y: Math.PI - e.y, l: e.l, f: 0 })); } return P; }
function build(t, S, start) {
  derive(S);
  const nv = Math.ceil(S.W / C), nz = Math.ceil(S.Lf / C), rem = new Float32Array(nv * nz);
  const cv = (i) => -S.W / 2 + (i + 0.5) * S.W / nv, cz = (k) => -S.Lf / 2 + (k + 0.5) * S.Lf / nz, A = (S.W / nv) * (S.Lf / nz);
  let left = 0; for (let k = 0; k < nz; k++) for (let i = 0; i < nv; i++) if (inField(t, cv(i), cz(k)) > 0) { rem[k * nv + i] = 1; left++; }
  const area = left * A, steps = [], pose = start || { z: 0, y: 0, l: S.lUp, f: 0 };
  const sp = S.v || 1, dig = S.dig || S.rate; let T = 0;
  // f: 0 = old floor, 1 = new floor, 'r' = on the ramp
  const push = (to, dur, extra = {}) => { const s = { t0: T, t1: T + Math.max(0.05, dur), a: { ...pose }, b: { ...pose, ...to }, kg: 0, cells: null, ...extra }; T = s.t1; Object.assign(pose, to); steps.push(s); return s; };
  const move = (to, extra) => push(to, Math.max(0.6 / sp, Math.abs((to.z ?? pose.z) - pose.z) / (0.7 * sp), Math.abs((to.y ?? pose.y) - pose.y) / (0.3 * sp), Math.abs((to.l ?? pose.l) - pose.l) / (0.16 * sp)), extra);
  const take = (fn) => { const list = []; for (let k = 0; k < nz; k++) for (let i = 0; i < nv; i++) { const q = k * nv + i; if (rem[q] > 0 && fn(cv(i), cz(k))) list.push(q); } return list; };
  const cut = (to, minDur, cells) => { let m = 0; for (const q of cells) { m += rem[q]; rem[q] = 0; } const kg = m * A * S.h * SR.kgM3; return push(to, Math.max(minDur / sp, kg / dig), { kg, cells, cut: true }); };
  const slewAt = (rc, side) => Math.asin(Math.min(0.9, Math.max(0.2, (S.Wc - (side < 0 ? 2.0 : 1.1)) / rc)));
  // 0.5.235: towards the pit belt the wheel swings only as far as it stays clear of belt and tower (dz = 1 looks to +z, −1 to −z);
  // the strip beside them falls with the last cut. Mirrored slices: both ends count as the tower.
  const safe = S !== SRAD0[t], free = (a, rc, zM, dz) => { for (let r = rc - S.R * 1.05; r <= rc + S.R * 1.05; r += 0.12) for (const o of [-S.bw / 2 - 0.05, S.bw / 2 + 0.05]) { const v = -Math.sin(a) * r + Math.cos(a) * o, z = Math.abs(zM + dz * (Math.cos(a) * r + Math.sin(a) * o)), d = Math.abs(v - S.beltV); if ((d < 0.42 && z < S.zT + 0.1) || (d < 0.75 && Math.abs(z - S.zT) < 0.65)) return false; } return true; };
  const slewBelt = (rc, zM, dz) => { let a = slewAt(rc, -1); if (safe) while (a > 0.2 && !(free(a, rc, zM, dz) && free(a, rc, zM + dz * S.bite * 0.6, dz) && free(a, rc, zM - dz * S.bite * 0.6, dz))) a -= 0.02; return a; };
  // 1: far half from above, backing off. yaw 0 = towards +z
  let dir = 1;
  const z1s = []; for (let z = S.a; z > -S.zE; z -= S.bite) z1s.push(z); z1s.push(-S.zE);
  const rI = S.rT - S.R * 0.5;
  z1s.forEach((zM, n) => {
    const s0 = -slewBelt(S.rT, zM, 1), s1 = slewAt(S.rT, 1), N = Math.ceil((s1 - s0) * S.rT / 0.8), from = dir > 0 ? s0 : s1, to = dir > 0 ? s1 : s0;
    move({ z: zM, y: from, l: S.lT }, n === 0 ? {} : undefined);
    for (let j = 1; j <= N; j++) { const y1 = from + (to - from) * j / N, y0 = from + (to - from) * (j - 1) / N, lo = Math.min(y0, y1), hi = Math.max(y0, y1), first = j === 1, last = j === N;
      const cells = take((v, z) => { const dz = z - zM; if (dz <= 0 || Math.hypot(v, dz) < rI) return false; const a = Math.atan2(v, dz); return (a >= lo || (dir > 0 ? first : last)) && (a < hi || (dir > 0 ? last : first)); });
      cut({ y: y1 }, 0.45, cells); }
    dir = -dir;
  });
  // 2: boom up, forward to the middle, turn round, down the ramp (the tracks with their blades push it free)
  const edge = -S.zE + rI, zTurn = Math.min(0, edge - S.tl / 2);
  move({ y: 0, l: S.lUp }); move({ z: zTurn }); move({ y: Math.PI });
  const zr1 = Math.min(edge + 0.6, S.zE - S.tl / 2), zr0 = zr1 - S.h * (S.ramp || 2.7); // ramp: old floor at zr0 … new floor at zr1
  const ramp = { z0: zr0, z1: zr1, w: S.half + 0.6 };
  const rs = Math.ceil((S.zE - zTurn) / 0.7);
  for (let j = 1; j <= rs; j++) { const z = zTurn + (S.zE - zTurn) * j / rs, list = [], lim = z + S.tl / 2 + 0.4; let m = 0;
    for (let k = 0; k < nz; k++) for (let i = 0; i < nv; i++) { const q = k * nv + i, d = Math.min(1, Math.max(0, (cz(k) - zr0) / (zr1 - zr0))); if (rem[q] > 1 - d + 0.01 && Math.abs(cv(i)) < ramp.w && cz(k) < lim) { m += rem[q] - (1 - d); rem[q] = Math.max(0, 1 - d); list.push(q); } }
    const kg = m * A * S.h * SR.kgM3; push({ z, f: 'r' }, Math.max(1.4 / sp, kg / dig), { kg, cells: list.length ? list : null, ramp: list.length > 0 }); }
  // 3: the other half from the new floor, driving towards -z
  pose.f = 1; move({ l: S.lH, y: Math.PI + slewBelt(S.rH, S.zE, -1) });
  dir = 1; const zEnd = -(S.Lf / 2 - S.rH - S.R * 0.95), z3 = []; for (let z = S.zE; z > zEnd; z -= S.bite) z3.push(z); z3.push(zEnd);
  z3.forEach((zM, n) => {
    const sn = slewBelt(S.rH, zM, -1), sp = slewAt(S.rH, 1), N = Math.ceil((sn + sp) * S.rH / 0.8), from = dir > 0 ? -sn : sp, to = dir > 0 ? sp : -sn, lastS = n === z3.length - 1;
    move({ z: zM, y: Math.PI - from, l: S.lH, f: 1 });
    for (let j = 1; j <= N; j++) { const y1 = from + (to - from) * j / N, y0 = from + (to - from) * (j - 1) / N, lo = Math.min(y0, y1), hi = Math.max(y0, y1), first = j === 1, last = j === N;
      const cells = take((v, z) => { const dz = zM - z, r = Math.hypot(v, dz); if (!lastS && z < zM - S.tl / 2 - 1.2 - S.bite && (dz <= 0 || r < S.rH - S.R * 0.95 || r > S.rH + S.R * 0.95)) return false; const a = Math.atan2(v, dz); return (a >= lo || (dir > 0 ? first : last)) && (a < hi || (dir > 0 ? last : first)); });
      cut({ y: Math.PI - y1 }, 0.45, cells); }
    dir = -dir;
  });
  // driving and turning give nothing: the yield of the cuts is raised so that the machine really averages `rate` kg/s over a slice
  const raw = steps.reduce((s, x) => s + x.kg, 0), k = S.rate * T / raw; for (const s of steps) s.kg = r3(s.kg * k);
  return { steps, T, area, nv, nz, ramp, zTurn, kg: raw * k };
}
export const rampY = (t, z) => { const R = planOf(t).ramp, S = specOf(t); return -S.h * Math.min(1, Math.max(0, (z - R.z0) / (R.z1 - R.z0))); };

// local (v across, z along) → world
export const toWorld = (p, v, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.ox + v * c + z * s, p.oz - v * s + z * c]; };
export const toLocal = (p, x, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.ox, dz = z - p.oz; return [dx * c - dz * s, dx * s + dz * c]; };
export const floorY = (p) => p.oy - p.lay * specOf(p).h; // old floor of the current slice

// where the machine stands right now (local z, height, pitch, yaw of the upper part, boom angle) – from the saved clock
export function poseOf(p) {
  const S = derive(specOf(p)), P = planOf(p), st = P.steps[Math.min(p.si, P.steps.length - 1)], m = p.lay % 2 ? -1 : 1;
  const f = Math.min(1, Math.max(0, (p.q - st.t0) / (st.t1 - st.t0))), e = st.cut || st.b.f === 'r' ? f : f * f * (3 - 2 * f), L = (a, b) => a + (b - a) * e;
  const z = L(st.a.z, st.b.z), y = L(st.a.y, st.b.y);
  const sink = Math.min(1, Math.max(0, (z - P.zTurn) / 2.5)); // it pushes itself down onto the ramp bit by bit
  const hAt = (zz) => (st.b.f === 'r' ? rampY(p, zz) * sink : st.b.f === 1 ? -S.h : 0);
  const h0 = hAt(z - S.tl * 0.32), h1 = hAt(z + S.tl * 0.32);
  return { z: z * m, y: floorY(p) + (h0 + h1) / 2, pitch: -Math.atan2(h1 - h0, S.tl * 0.64) * m, yaw: m > 0 ? y : Math.PI - y, luff: L(st.a.l, st.b.l), cut: !!st.cut && st.kg > 0, step: st };
}
// output of the lift tower (a belt takes the yield from there)
// 0.5.234: how much light an excavator needs: at night always, in its pit the deeper it stands (from 1.5 m, full at 7 m), also by day
export const sradDark = (p, night = 0) => { const d = Math.max(0, Math.min(1, ((p.ry ?? p.oy ?? p.y) - p.y - 1.5) / 5.5)); return Math.max(night, d * d * (3 - 2 * d)); };
// what it sends to its outlets (kg/s); an upgrade bought in the middle of a slice counts at once (p.bo: stage it runs with until the slice is done)
export const sradRate = (p) => Math.max(specOf(p).rate, p.bo ? FAST[p.bo].rate : 0);
const BOOST = { 2: 1.6, 3: 2.4 };
// (side 1: the second outlet of the fast SR 100, 1.3 m further along the rim)
export const OUT2 = 1.3;
export const sradOut = (p, side = 0) => { const S = derive(specOf(p)), [x, z] = toWorld(p, S.outV, S.zT + side * OUT2); return { x, y: p.ry ?? p.oy, z }; };

// half width and half length of the field
const halves = {};
export function fieldHalf(t) { return halves[t] || (halves[t] = fieldLoop(t, 48).reduce((h, [v, z]) => [Math.max(h[0], Math.abs(v)), Math.max(h[1], Math.abs(z))], [0, 0])); }
// points on and inside the field border (local)
export function fieldLoop(t, n = 48) { const S = derive(SRAD[t]), out = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, dv = Math.sin(a), dz = Math.cos(a); let lo = 0, hi = S.Lf; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (inField(t, dv * m, dz * m) > 0) lo = m; else hi = m; } out.push([dv * lo, dz * lo]); } return out; }
const trackPts = (q) => { if (q.t !== 'band' && q.t !== 'gleis') return [[q.x, q.z, q.y]]; const hl = (q.len || 2) / 2, n = Math.max(1, Math.ceil(hl)), o = []; for (let i = -n; i <= n; i++) { const d = hl * i / n; o.push([q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d, q.y + (q.h || 0) * d / (2 * hl)]); } return o; };
const r1 = (v) => Math.round(v * 10) / 10;
// something built inside the field, above the depth `y`?
export function builtInField(p, placed, y, margin = 0.7) {
  for (const q of placed) {
    if (q === p) continue;
    if (isSrad(q.t)) { if (fieldLoop(p.t, 24).some(([v, z]) => { const [x, zz] = toWorld(p, v, z); return inField(q.t, ...toLocal(q, x, zz)) > -0.5; }) || inField(p.t, ...toLocal(p, q.ox, q.oz)) > 0) return q; continue; }
    if (trackPts(q).some(([x, z, h]) => h > y && inField(p.t, ...toLocal(p, x, z)) > -margin)) return q;
  }
  return null;
}
// may a machine be set up here? f = { t, ox, oz, yaw }; returns { ok, reason, oy, ry }
export function fieldCheck(f, world, placed) {
  const S = derive(SRAD[f.t]), G = (v, z) => { const [x, zz] = toWorld(f, v, z); return world.groundAt ? world.groundAt(x, zz) : 0; };
  const loop = fieldLoop(f.t, 32);
  if (world.insideProperty && loop.some(([v, z]) => !world.insideProperty(...toWorld(f, v, z)))) return { ok: false, reason: 'srOutside', oy: G(0, 0), ry: G(S.outV, S.zT) };
  const hs = []; for (let v = -S.Wc + 0.5; v < S.Wc; v += 1) for (let z = -S.Lf / 2 + 0.5; z < S.Lf / 2; z += 1) if (inField(f.t, v, z) > 0.4) hs.push(G(v, z));
  const so = [...hs].sort((a, b) => a - b), oy = r3(so[so.length >> 1]), ry = r3(G(S.outV, S.zT));
  const deep = hs.filter((h) => h < oy - S.h - 1).length, high = hs.filter((h) => h > oy + 1.8).length;
  const reason = deep > 8 ? 'srHoles' : high > 6 || ry < oy - 2 ? 'srUneven' : builtInField({ ...f, oy }, placed, oy - S.h - 3) ? 'srBuilt' : '';
  return { ok: !reason, reason, oy, ry: Math.max(ry, oy) };
}

// dig one finished step into the voxel grid (also replayed from state.digs). whole: level the complete slice
export function carve(grid, d) {
  const S = derive(specOf(d)), P = planOf(d), m = d.lay % 2 ? -1 : 1, fl = d.oy - (d.lay + 1) * S.h, st = d.si < 0 ? null : P.steps[d.si];
  if (st && !st.cells) return null;
  const set = st ? new Set(st.cells) : null; let v0 = 1e9, v1 = -1e9, z0 = 1e9, z1 = -1e9; const dv = S.W / P.nv, dz = S.Lf / P.nz;
  if (st) for (const q of st.cells) { const v = -S.W / 2 + (q % P.nv + 0.5) * dv, z = (-S.Lf / 2 + (Math.floor(q / P.nv) + 0.5) * dz) * m; v0 = Math.min(v0, v); v1 = Math.max(v1, v); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  else { v0 = -S.W / 2; v1 = S.W / 2; z0 = -S.Lf / 2; z1 = S.Lf / 2; }
  const cs = [[v0, z0], [v1, z0], [v0, z1], [v1, z1]].map(([v, z]) => toWorld(d, v, z)), pad = 0.8, vs = grid.vs;
  const gi = (x, o) => Math.round((x - o) / vs), xs = cs.map((c) => c[0]), zs = cs.map((c) => c[1]);
  const i0 = Math.max(0, gi(Math.min(...xs) - pad, grid.x0)), i1 = Math.min(grid.nx, gi(Math.max(...xs) + pad, grid.x0)), k0 = Math.max(0, gi(Math.min(...zs) - pad, grid.z0)), k1 = Math.min(grid.nz, gi(Math.max(...zs) + pad, grid.z0));
  const top = d.lay === 0 || !st ? d.oy + (d.lay ? 1.5 : 4.5) - (d.lay ? d.lay * S.h : 0) : fl + S.h + 1.6, j0 = Math.max(grid.coreJ + 1, Math.floor((fl - 1 - grid.y0) / vs)), j1 = Math.min(grid.ny, Math.ceil((top - grid.y0) / vs));
  const B = { i0: 1e9, i1: -1, j0: 1e9, j1: -1, k0: 1e9, k1: -1 }; let any = false;
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
    const [v, z] = toLocal(d, grid.x0 + i * vs, grid.z0 + k * vs), sd = inField(d.t, v, z); if (sd < -0.9) continue;
    if (set) { // column belongs to this step? (columns on the rim: look at the cell a little further inside)
      const len = Math.hypot(v, z) || 1, b = sd < 0.35 ? (0.35 - sd) / len * 1.5 : 0, vi = v * (1 - b), zi = z * m * (1 - b);
      const ci = Math.min(P.nv - 1, Math.max(0, Math.floor((vi + S.W / 2) / dv))), ck = Math.min(P.nz - 1, Math.max(0, Math.floor((zi + S.Lf / 2) / dz)));
      if (!set.has(ck * P.nv + ci)) continue;
    }
    const f2 = st && st.ramp ? fl + S.h + rampY(d, z * m) : fl;
    for (let j = j0; j <= j1; j++) {
      const y = grid.y0 + j * vs, nv = Math.max(-1, -Math.min(y - f2, sd)), old = grid.pv(i, j, k);
      if (nv < old - 1e-4) { grid.setPv(i, j, k, nv); any = true; if (i < B.i0) B.i0 = i; if (i > B.i1) B.i1 = i; if (j < B.j0) B.j0 = j; if (j > B.j1) B.j1 = j; if (k < B.k0) B.k0 = k; if (k > B.k1) B.k1 = k; }
    }
  }
  return any ? B : null;
}

// small things that are left standing in the field are packed up into the inventory instead of stopping the machine
export const SMALL = ['leiter', 'grubenlampe', 'baustrahler'];
// nothing small may hang in the air: once the excavator has dug the ground away from under it, it goes back into the inventory
export function collectLoose(game) {
  const s = game.s, w = game.world; if (!w.solidAt) return;
  const dug = s.placed.filter((p) => isSrad(p.t) && (p.lay > 0 || p.si > 0)); if (!dug.length) return;
  for (const q of s.placed.filter((x) => SMALL.includes(x.t))) {
    if (w.solidAt(q.x, q.y - 0.35, q.z) || !dug.some((p) => q.y < (p.ry ?? p.oy) + 0.5 && inField(p.t, ...toLocal(p, q.x, q.z)) > -1.5)) continue;
    game.dispatch({ type: 'unplace', index: s.placed.indexOf(q), auto: true });
  }
}
// ---- running (called by Game.sradTick) ----
export function sradTick(game, dt) {
  const s = game.s, w = game.world;
  collectLoose(game);
  for (const p of s.placed) {
    if (!isSrad(p.t)) continue; const stage = sradStage(p.t, s.gear || []); if (stage === 3) p.two = 1; if (!p.on) continue;
    if (p.g !== stage && p.si === 0 && !p.paid) renew(p, stage);
    const S = specOf(p), P = planOf(p); if (!p.load) p.load = {};
    { const l = game.loadOf(p.load); if (l > S.cap - 1 || (p.state === 'full' && l > S.cap * 0.85)) { p.state = 'full'; continue; } }
    const o = sradOut(p), g = game.powerUse(p, o.x, o.y, o.z, S.kw);
    if (!g) { p.state = game.power ? game.power.fail : 'noPower'; continue; }
    // a new slice: deep enough? anything in the way? the conveyor grows with it (80 €/m)
    if (p.si === 0 && !p.paid) {
      if (pitDepth(p) + S.h > p.goal + S.h / 2) { p.on = false; p.state = 'done'; game.emit({ type: 'srad', done: true, p }); continue; }
      const cost = Math.round(S.h * SR.beltPer * 100) / 100;
      if (cost > s.money + 1e-6) { p.state = 'money'; continue; }
      const deep = floorY(p) - S.h - 1.2; let inWay;
      while ((inWay = builtInField(p, s.placed, deep)) && SMALL.includes(inWay.t)) if (!game.dispatch({ type: 'unplace', index: s.placed.indexOf(inWay), auto: true }).ok) break;
      if (inWay) { p.state = 'blocked'; p.blk = [inWay.t, r1(inWay.x), r1(inWay.z)]; continue; } delete p.blk;
      s.money = Math.round((s.money - cost) * 100) / 100; s.stats.sradSpent = Math.round(((s.stats.sradSpent || 0) + cost) * 100) / 100; p.paid = 1;
    }
    p.state = 'run';
    if (stage > (p.g || 1)) p.bo = stage; else delete p.bo;
    const fast = p.bo ? BOOST[p.bo] / (p.g === 2 ? 1.6 : 1) : 1, gain = p.bo ? FAST[p.bo].rate / (S.rate * fast) : 1;
    let left = dt * fast;
    while (left > 1e-6 && p.si < P.steps.length) {
      const st = P.steps[p.si], k = Math.min(left, Math.max(0, st.t1 - p.q));
      if (st.kg > 0) { // the yield comes in bit by bit while the wheel swings through this piece
        const mix = sample(game, p, S, P);
        if (mix.hard) { p.on = false; p.state = 'hard'; game.emit({ type: 'srad', hard: true, p }); break; }
        const kg = st.kg * gain * k / (st.t1 - st.t0); for (const m in mix.f) p.load[m] = (p.load[m] || 0) + kg * mix.f[m];
      }
      p.q += k; left -= k;
      if (p.q >= st.t1 - 1e-6) finishStep(game, w, s, p, S, P, gain);
    }
    for (const m in p.load) p.load[m] = r3(p.load[m]);
    if (p.on && p.si >= P.steps.length) {
      dig(w, s, p, -1); p.q = 0; p.si = 0; p.lay += 1; delete p.paid; // level the slice, next one
    }
    const A = poseOf(p), [x, z] = toWorld(p, 0, A.z); p.x = r3(x); p.y = r3(A.y); p.z = r3(z);
  }
}
// between two slices a pit goes over to other slice heights (older saves, drive upgrades): the floor stays where it is
function renew(p, g) { const h0 = specOf(p).h; p.g = g; const up = r3(p.lay * (specOf(p).h - h0)); p.oy = r3(p.oy + up); if (up) p.up = r3((p.up || 0) + up); }
function dig(w, s, p, si) { const d = { c: 1, t: p.t, ox: p.ox, oy: p.oy, oz: p.oz, yaw: p.yaw, lay: p.lay, si }; if (p.g) d.g = p.g; if (w.carve) w.carve(d); s.digs.push(d); }
// what the current step consists of: shares per material (places that are already dug out give nothing)
const mixes = new WeakMap();
function sample(game, p, S, P) {
  const key = p.lay * 10000 + p.si + (p.g || 0) * 0.1, c = mixes.get(p); if (c && c.key === key) return c;
  const st = P.steps[p.si], w = game.world, m = p.lay % 2 ? -1 : 1, fl = floorY(p) - S.h, out = { key, f: {}, hard: false, at: null, air: 0 }; let hard = 0, n = 0;
  for (const f of [0.15, 0.5, 0.85]) { const q = st.cells[Math.floor(f * st.cells.length)], v = -S.W / 2 + (q % P.nv + 0.5) * S.W / P.nv, z = (-S.Lf / 2 + (Math.floor(q / P.nv) + 0.5) * S.Lf / P.nz) * m, [x, zz] = toWorld(p, v, z);
    for (const y of [fl + S.h * 0.25, fl + S.h * 0.7]) { n++; if (w.solidAt && !w.solidAt(x, y, zz)) { out.air++; continue; } const mat = w.materialAt(x, y, zz); if (((MATERIALS[mat] || {}).hardness ?? 99) > SR.hard) hard++; out.f[mat] = (out.f[mat] || 0) + 1; out.at = [x, y, zz]; } }
  for (const k in out.f) out.f[k] /= n;
  out.hard = hard > 3; mixes.set(p, out); return out;
}
function finishStep(game, w, s, p, S, P, gain = 1) {
  const st = P.steps[p.si];
  if (st.kg > 0 && st.cells) {
    const mix = sample(game, p, S, P), kg = st.kg * gain * Object.values(mix.f).reduce((a, b) => a + b, 0);
    if (!s.stats.found) s.stats.found = {};
    for (const m in mix.f) { p.lm = m; if (!s.stats.found[m]) { s.stats.found[m] = 1; game.emit({ type: 'found', mat: m }); } }
    if (mix.at) {
      s.stats.dugKg = r3((s.stats.dugKg || 0) + kg); p.kg = r3((p.kg || 0) + kg);
      if (w.depthAt) { const dep = w.depthAt(...mix.at); game.findRoll(kg, dep, 'bagger'); s.stats.maxDepth = Math.max(s.stats.maxDepth || 0, r3(dep)); }
      s.stats.minY = Math.min(s.stats.minY ?? 1e9, r3(floorY(p) - S.h));
    }
    dig(w, s, p, p.si);
  }
  p.si += 1;
}
export function sradInit(p, chk, old) { Object.assign(p, { ox: p.x, oz: p.z, oy: chk.oy, ry: chk.ry, g: 1, lay: 0, q: 0, si: 0, goal: SR.maxDepth, on: false, state: 'off', load: {}, id: 1 + Math.floor(Math.random() * 1e9) }); if (old) Object.assign(p, { ox: old.ox, oz: old.oz, yaw: old.yaw, oy: old.oy, ry: old.ry, lay: old.lay, q: old.q, si: old.si, goal: old.goal, g: old.g, up: old.up }); const A = poseOf(p), [x, z] = toWorld(p, 0, A.z); p.x = r3(x); p.y = r3(A.y); p.z = r3(z); }
// an own pit left behind by a machine of the same kind near this spot (it can be continued)
export const oldPit = (s, t, x, z, r = 4) => (s.srPits || []).find((o) => o.t === t && Math.hypot(o.ox - x, o.oz - z) < r) || null;

// solid parts of the pit conveyor (0.5.256): the belt along the side wall (0.5 m high: walk around it or jump over it) and the lift tower at its end.
// Both follow the pit floor; measures as in render/srad.js
export function pitColliders(p) {
  const S = derive(specOf(p)), fl = floorY(p), a = toWorld(p, S.beltV, -S.zE - 0.7), b = toWorld(p, S.beltV, S.zT - 0.44), t = toWorld(p, S.beltV, S.zT), hx = (p.t === 'srad_b' ? 1.1 : 0.85) * 0.62 + 0.06;
  return [{ seg: [a[0], a[1], b[0], b[1]], r: 0.36, minY: fl - S.h - 0.5, maxY: fl + 0.53, prop: true },
    { obb: true, x: t[0], z: t[1], c: Math.cos(p.yaw), s: Math.sin(p.yaw), x0: -hx, x1: hx, z0: -0.56, z1: 0.56, minY: fl - S.h - 0.5, maxY: (p.ry ?? p.oy) + 2.6, prop: true }];
}

// the short discharge belt at the rim as a piece like any other belt (0.5.257), so belts can join it in a curve. side 1 = second outlet of the fast SR 100
const DIS = new WeakMap();
export function dischargeBelt(p, side = 0) {
  const S = derive(specOf(p)), L = S.beltV - S.outV - 0.66, u = sradOut(p, side), k = [u.x, u.y, u.z].join(); let c = DIS.get(p); if (!c) DIS.set(p, c = []);
  if (c[side] && c[side].key === k) return c[side];
  const yaw = Math.atan2(Math.sin(p.yaw - Math.PI / 2), Math.cos(p.yaw - Math.PI / 2)), b = { t: 'band', x: u.x - Math.sin(yaw) * L / 2, y: u.y, z: u.z - Math.cos(yaw) * L / 2, yaw, len: L, h: 0, load: {}, side };
  Object.defineProperty(b, 'srad', { value: p }); Object.defineProperty(b, 'key', { value: k }); return (c[side] = b);
}

// 0.5.266: ground that carries the parts at the rim (tower head, discharge belt, switch box; the second outlet when it is there): it cannot be dug away.
// Points below the rim, down to 3 m; the pit side stays free because the machine itself digs there.
export function rimPoints(p) {
  const S = derive(specOf(p)), y = p.ry ?? p.oy, out = [];
  for (let v = S.outV - 0.5; v <= -S.Wc + 0.01; v += 0.5) for (let z = S.zT - 1.7; z <= S.zT + (p.two ? OUT2 : 0) + 0.9; z += 0.5) { const [x, zz] = toWorld(p, v, z); for (const d of [0.3, 1, 1.8, 2.6]) out.push({ x, y: y - d, z: zz }); }
  return out;
}

// ---- people lift on the conveyor tower (0.5.132): the way out of the pit ----
// may you call it from here? anywhere along the pit conveyor (it passes both halves of the field, whatever step is dug right now)
export function liftSpot(p, x, y, z, r = 3.2) { const S = derive(specOf(p)), [v, l] = toLocal(p, x, z); return y < (p.ry ?? p.oy) - 1.2 && y > floorY(p) - S.h - 2 && v < S.beltV + r && v > S.beltV - 2 && Math.abs(l) < S.zT + 2; }
// where you get off: up = solid ground next to the switch box, outside the field; down = floor of the pit at the foot of the tower
export function liftEnds(p, world) {
  const S = derive(specOf(p)), G = (x, z) => (world.groundAt ? world.groundAt(x, z) : p.ry), ry = p.ry ?? p.oy; let up = null, best = 1e9;
  for (const dv of [0.9, 1.4, 2, 2.8, 4]) for (const dz of [-1.6, 1.6, -2.4, 2.4, -3.5, 3.5, -5, 5]) { const [x, z] = toWorld(p, -(S.Wc + dv), S.zT + dz), y = G(x, z); if (Math.abs(y - ry) > 0.8) continue;
    const c = dv + Math.abs(dz) * 0.3 + (world.insideProperty && !world.insideProperty(x, z) ? 20 : 0); if (c < best) { best = c; up = [x, y + 0.06, z]; } }
  if (!up) { const [x, z] = toWorld(p, S.outV - 0.8, S.zT - 1.6); up = [x, Math.max(ry, G(x, z)) + 0.06, z]; }
  const [dx, dz] = toWorld(p, S.beltV + 1.5, S.zT - 1.2); return { up, down: [dx, G(dx, dz) + 0.06, dz], shaft: toWorld(p, S.beltV + 1.0, S.zT) };
}
// position on the way (t in seconds): over to the tower, up or down along it, off to the side
export function liftPath(a, b, shaft) {
  const top = Math.max(a[1], b[1]) + 0.9, ts = 1, tv = Math.max(1.2, Math.abs(b[1] - a[1]) / 9), y0 = b[1] > a[1] ? a[1] + 0.2 : top, y1 = b[1] > a[1] ? top : b[1] + 0.2, e = (f) => f * f * (3 - 2 * f), L = (u, v, f) => u + (v - u) * e(Math.max(0, Math.min(1, f)));
  return { T: ts * 2 + tv, at: (t) => (t < ts ? [L(a[0], shaft[0], t / ts), L(a[1], y0, t / ts), L(a[2], shaft[1], t / ts)] : t < ts + tv ? [shaft[0], L(y0, y1, (t - ts) / tv), shaft[1]] : [L(shaft[0], b[0], (t - ts - tv) / ts), L(y1, b[1], (t - ts - tv) / ts), L(shaft[1], b[2], (t - ts - tv) / ts)]) };
}
// safe place to appear at: the usual spot in front of the shop, or the nearest firm ground if that spot has been dug away
export function safeSpot(spot, heightAt, groundAt, placed, blocked = () => false) {
  const ok = (x, z) => { const h = heightAt(x, z); for (const [a, b] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) if (Math.abs(groundAt(x + a, z + b) - heightAt(x + a, z + b)) > 0.5) return false; return !placed.some((p) => isSrad(p.t) && inField(p.t, ...toLocal(p, x, z)) > -0.8) && !blocked(x, h + 0.05, z); };
  if (ok(spot.x, spot.z)) return [spot.x, spot.z];
  for (let r = 1; r < 40; r += 1) { const n = Math.ceil(r * 6); for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, x = spot.x + Math.sin(a) * r, z = spot.z - Math.cos(a) * r; if (ok(x, z)) return [x, z]; } }
  return [spot.x, spot.z];
}
