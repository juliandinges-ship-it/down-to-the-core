// Walking on the bucket-wheel excavator (0.5.139). The player's place is kept in the machine's own coordinates – the upper part ("sup": side
// walkways, passage, stairs, platform) or the boom ("boom": walkway of the SR 100) – so it carries him along however it drives and slews.
// Only the marked strips can be walked on; their edges are the railings. All numbers come from the same table as the 3D model.
import { SPECS } from './srad.js';

export const STAIR_H = 1.18; // deck → walkway on the boom (SR 100)
// strips [x0, x1, z0, z1, y0, y1]: height y0 at z0 … y1 at z1, relative to the deck
export function deckPlan(t) {
  const S = SPECS[t], big = S.key === 'B', { deckW: dW, deckL: dL, hs } = S, yD = hs * 0.5 + 0.06, hx = dW / 2 + 0.5, zr = -dL * 0.58, zf = dL * 0.42, yT = S.th * 1.2 + 0.18, zP = zf - 0.5;
  const ze = S.L - S.D * 0.56, wi = dW / 2 + 0.22, wo = hx - 0.1, left = big ? 1.1 : 0.45;
  const sup = [[wi, wo, zr + 0.2, zf - 0.15, 0, 0], [-wo, -wi, zr + 0.2, left, 0, 0], [-wo, wo, 0.1, 0.35, 0, 0]], boom = [];
  if (big) { sup.push([1.5, 1.74, 0.3, 1.5, 0, STAIR_H], [0.98, 1.74, 1.5, 2.2, STAIR_H, STAIR_H], [0.9, 1.15, 1.9, zP + 0.42, STAIR_H, STAIR_H]); boom.push([0.9, 1.15, 0.12, ze - 0.55, 0, 0]); }
  const zc = zr + 0.45;
  return { t, yD, hx, zP, yP: yD + (big ? 1.2 : 0.8), ground: -(yT + 0.18 + 0.45), sup, boom, joint: big ? { z: zP + 0.3, zb: 0.3 } : null, ladder: { x: hx + 0.1, out: hx + 0.5, in: hx - 0.2, z: zc } };
}
const at = (list, x, z, e = 1e-6) => { let y = null; for (const [x0, x1, z0, z1, a, b] of list) if (x >= x0 - e && x <= x1 + e && z >= z0 - e && z <= z1 + e) y = Math.max(y ?? -9, a + (b - a) * (z - z0) / (z1 - z0)); return y; };
export const deckY = (P, pos) => at(P[pos.f], pos.x, pos.z);
// one step (dx, dz in the coordinates of the part you stand on). Slides along the railings; steps no higher than a stair
export function deckMove(P, pos, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05)); let q = pos;
  for (let i = 0; i < n; i++) { const y0 = deckY(P, q) ?? 0; let next = null;
    for (const [a, b] of [[dx / n, dz / n], [dx / n, 0], [0, dz / n]]) { if (!a && !b) continue; const y = at(P[q.f], q.x + a, q.z + b); if (y !== null && Math.abs(y - y0) < 0.3) { next = { f: q.f, x: q.x + a, z: q.z + b }; break; } }
    if (!next) break; q = next;
    if (P.joint) { if (q.f === 'sup' && q.z > P.joint.z - 0.03 && at(P.boom, q.x, P.joint.zb) !== null && dz > 0) q = { f: 'boom', x: q.x, z: P.joint.zb }; else if (q.f === 'boom' && q.z < P.joint.zb - 0.02 && dz < 0) q = { f: 'sup', x: q.x, z: P.joint.z - 0.05 }; } }
  return q;
}
// climbing: 0 … 1 → place at the ladder in the coordinates of the upper part (s = 0 ground, 1 deck); y relative to the upper part's origin
export function ladderAt(P, k) { const L = P.ladder, g = P.ground, top = P.yD; if (k < 0.1) return [L.out, g, L.z]; if (k < 0.85) return [L.out, g + (top - g) * (k - 0.1) / 0.75, L.z]; const f = (k - 0.85) / 0.15; return [L.out + (L.in - L.out) * f, top, L.z]; }
const tp = (m, x, y, z) => [x * m[0] + y * m[4] + z * m[8] + m[12], x * m[1] + y * m[5] + z * m[9] + m[13], x * m[2] + y * m[6] + z * m[10] + m[14]];
const yawOf = (m) => Math.atan2(m[8], m[10]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* The player on board. matrices() → { sup, boom } world matrices (16 numbers) of this frame; free(x, y, z) → y of firm ground to stand on there, or null */
export function boardDeck(t, matrices, from) {
  const P = deckPlan(t), T = 2.6; let pos = { f: 'sup', x: P.ladder.in, z: P.ladder.z }, climb = { k: 0, dir: 1 }, hop = 0, vy = 0, yaw = yawOf(matrices().sup), start = from, blend = 0, vel = 0;
  const me = {
    plan: P, get pos() { return pos; }, get climbing() { return !!climb; },
    atLadder: () => !climb && pos.f === 'sup' && Math.hypot(pos.x - P.ladder.in, pos.z - P.ladder.z) < 0.7,
    // where you would get off: beside the machine, on firm ground at about the height of its tracks (nearest to the ladder first)
    exit(free) { const m = matrices().sup, f = tp(m, P.ladder.out, P.ground, P.ladder.z), c = tp(m, 0, P.ground, 0), a0 = Math.atan2(f[0] - c[0], f[2] - c[2]), r0 = Math.hypot(f[0] - c[0], f[2] - c[2]);
      for (const r of [r0, r0 + 0.5, r0 + 1.1, r0 + 1.8, r0 + 2.6]) for (let i = 0; i < 25; i++) { const a = a0 + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.13 * 2, x = c[0] + Math.sin(a) * r, z = c[2] + Math.cos(a) * r, y = free(x, f[1], z); if (y !== null && Math.abs(y - f[1]) < 2.6) return [x, y, z]; } return null; },
    leave(free) { const e = me.exit(free); if (!e) return false; climb = { k: 1, dir: -1, e }; return true; },
    // jump: a hop on the spot or while walking, the railings still hold. mx, mz = wished direction in the world (length ≤ 1). Returns { x, y, z, dyaw, v, off }
    step(dt, mx, mz, speed, jump = false) {
      const M = matrices(), y1 = yawOf(M.sup), dyaw = wrap(y1 - yaw); yaw = y1; let w, off = false, jumped = false; if (climb) hop = vy = 0; else { if (jump && hop <= 0) { vy = 5; jumped = true; } if (hop > 0 || vy > 0) { hop += vy * dt; vy -= 22 * dt; if (hop <= 0) hop = vy = 0; } }
      if (climb) { climb.k += climb.dir * dt / T; vel = 0; const L = ladderAt(P, Math.max(0, Math.min(1, climb.k))); w = tp(M.sup, ...L);
        if (start) { blend = Math.min(1, blend + dt / 0.35); w = w.map((v, i) => start[i] + (v - start[i]) * blend); if (blend >= 1) start = null; }
        if (climb.dir > 0 && climb.k >= 1) { climb = null; pos = { f: 'sup', x: P.ladder.in, z: P.ladder.z }; }
        else if (climb.dir < 0 && climb.k < 0.1) { const f = Math.min(1, (0.1 - climb.k) / 0.2); w = w.map((v, i) => v + (climb.e[i] - v) * f); off = f >= 1; } }
      else { const m = M[pos.f], a = yawOf(m), c = Math.cos(a), s = Math.sin(a), lean = Math.max(0.5, Math.hypot(m[8], m[10])), d = speed * dt, q = deckMove(P, pos, (mx * c - mz * s) * d, (mx * s + mz * c) * d / (pos.f === 'boom' ? lean : 1));
        vel = pos.f === q.f ? Math.hypot(q.x - pos.x, q.z - pos.z) / Math.max(dt, 1e-4) : vel; pos = q; w = tp(M[pos.f], pos.x, deckY(P, pos) + (pos.f === 'sup' ? P.yD : 0), pos.z); }
      return { x: w[0], y: w[1] + hop, z: w[2], dyaw, v: vel, off, jumped };
    },
  };
  return me;
}
// is the foot of the ladder within reach?
export function nearLadder(t, sup, x, y, z) { const P = deckPlan(t), f = tp(sup, P.ladder.out, P.ground, P.ladder.z); return Math.hypot(f[0] - x, f[2] - z) < 2 && Math.abs(f[1] - y) < 2; }
