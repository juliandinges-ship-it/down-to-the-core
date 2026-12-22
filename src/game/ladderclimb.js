// 0.5.229: ladders are climbed with one press of E – all the way up or down, the same for every ladder
// (wooden ladder and silo ladder; the excavator ladder works with E as before). Pure logic, tested in node.
import { ladderLine, ladderLanding, ladderStand } from './leiter.js';
import { TOWER } from '../render/maschinen2.js';
import { siloLadder } from './building.js';

export const CLIMB = { speed: 2.2, walk: 1.7, back: 0.4 };

function ladderOf(p) {
  if (p.t === 'leiter') return ladderLine(p);
  if (p.t === 'lager' && p.top) { const q = siloLadder(p); return { p, x: q.x, y: p.y, z: q.z, fx: q.fx, fz: q.fz, H: TOWER.rim, k: 0, silo: true }; }
  return null;
}
// the body's position on the ladder at height h (a little in front of the rungs)
const at = (L, h, back = CLIMB.back) => { const d = h * L.k - back; return [L.x + L.fx * d, L.y + h, L.z + L.fz * d]; };

// a place to step off at the top: { pos } or null. env: { ground(x, fromY, z) -> y | null, free(x, y, z) -> bool }
function landing(L, env) {
  if (L.silo) return [L.p.x - L.fx * 1.2, L.y + L.H + 0.02, L.p.z - L.fz * 1.2];
  return ladderLanding(L, env);
}

function path(points) {
  const legs = []; let T = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], flat = Math.hypot(b[0] - a[0], b[2] - a[2]), up = Math.abs(b[1] - a[1]);
    const d = Math.max(flat / CLIMB.walk, up / CLIMB.speed);
    if (d < 1e-3) continue;
    legs.push({ a, b, t0: T, d }); T += d;
  }
  return { T, end: points[points.length - 1], at(t) { for (const l of legs) if (t < l.t0 + l.d) { const k = Math.max(0, (t - l.t0) / l.d); return l.a.map((v, i) => v + (l.b[i] - v) * k); } return points[points.length - 1]; } };
}

// climb down from wherever you are on this ladder to its foot
export function climbDown(L, pos, env) {
  const h = Math.max(0, Math.min(L.H, pos[1] - L.y)), top = at(L, h), foot = at(L, 0, 0.45);
  const st = !L.silo && ladderStand(L, env), gy = env.ground(foot[0], L.y + 0.6, foot[2]); foot[1] = gy === null || gy > L.y + 0.7 ? L.y : gy;
  if (st) foot.splice(0, 3, ...st.pos); // (0.5.248: never into the wall of a narrow hole)
  const pts = [pos, [top[0], pos[1], top[2]], top, at(L, 0), foot];
  return { up: false, ladder: L, hang: false, t: 0, path: path(pts) };
}
function climbUp(L, pos, env) {
  const land = landing(L, env), h0 = Math.max(0, Math.min(1, pos[1] - L.y));
  const h1 = land ? Math.max(h0, Math.min(L.H, land[1] - L.y + 0.1)) : L.H - 0.35;
  const top = at(L, h1), pts = [pos, at(L, h0), top];
  if (land) pts.push([top[0], Math.max(top[1], land[1] + 0.1), top[2]], land);
  return { up: true, ladder: L, hang: !land, t: 0, path: path(pts) };
}

// what E would do here: the climb to start, or null (no ladder within reach)
export function findClimb(placed, pos, env) {
  const [px, py, pz] = pos;
  let best = null;
  for (const p of placed || []) {
    if ((p.t !== 'leiter' && p.t !== 'lager') || Math.abs(p.x - px) > 5 || Math.abs(p.z - pz) > 5) continue;
    const L = ladderOf(p); if (!L) continue;
    const t = py - L.y, dx = px - L.x, dz = pz - L.z, l = dx * L.fx + dz * L.fz, w = dx * L.fz - dz * L.fx, zl = Math.max(0, t) * L.k;
    // at the foot
    if (t > -0.6 && t < 1.0 && Math.abs(w) < 0.6 && l > zl - 1.1 && l < zl + 0.35) {
      const c = climbUp(L, pos, env), d = Math.hypot(dx, dz);
      if (!best || d < best.d) best = { d, c };
      continue;
    }
    // at the top
    if (t < 1.0 || t > L.H + 0.5) continue;
    let d = Infinity;
    if (L.silo) { if (t > L.H - 0.5 && Math.hypot(px - p.x, pz - p.z) < 1.8) d = Math.hypot(dx, dz); }
    else { const tip = at(L, Math.min(t, L.H), 0), r = Math.hypot(px - tip[0], pz - tip[2]); if (r < 1.5) d = r; }
    if (d < Infinity && (!best || d < best.d)) best = { d, c: climbDown(L, pos, env) };
  }
  return best ? best.c : null;
}
