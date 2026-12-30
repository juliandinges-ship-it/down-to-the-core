// 0.5.342 (A62): a fixed point for tracks at the two drop pits. A track arrives straight at the edge of the grate and runs on over it,
// so that a cart comes to rest right above the middle. Pure logic.
import { LAYOUT } from '../world/generator.js';
import { isTrack, pieceLen, pointAt } from './rails.js';
export const PIT_RAIL = { edge: 2.1, over: 0.9, reach: 2.7, taken: 1.2 }; // edge of the frame (m from the middle), end behind the middle (a cart stops 0.9 m before the end), how far away you may aim
const HALL = LAYOUT.buyer.rot;
// the three sides one can come from (towards the hall stand the posts of the sign)
export const SIDES = [0, 1, -1].map((k) => HALL + k * Math.PI / 2);
const near = (tracks, x, z, d) => tracks.some((p) => { const L = pieceLen(p), n = Math.max(1, Math.ceil(L / 0.4)); if (Math.hypot(p.x - x, p.z - z) > L + d + 1) return false; for (let i = 0; i <= n; i++) { const P = pointAt(p, L * i / n); if (Math.hypot(P.x - x, P.z - z) < d) return true; } return false; });
// free places at a pit: { x, y, z, out (away from the pit), tail (length over the grate, 0 = ends at the edge because another track already lies on it), pit }
export function pitJoints(pit, placed) {
  const T = placed.filter((p) => isTrack(p.t) && Math.hypot(p.x - pit.x, p.z - pit.z) < 60), full = near(T, pit.x, pit.z, PIT_RAIL.taken), J = [];
  for (const out of SIDES) { const x = pit.x + Math.sin(out) * PIT_RAIL.edge, z = pit.z + Math.cos(out) * PIT_RAIL.edge; if (!near(T, x, z, 0.8)) J.push({ x, y: pit.y, z, out, tail: full ? 0 : PIT_RAIL.edge + PIT_RAIL.over, pit }); }
  return J;
}
export const pitAimed = (pits, aim, reach = PIT_RAIL.reach) => (pits || []).find((p) => Math.abs(p.x - aim.x) < reach && Math.abs(p.z - aim.z) < reach && Math.abs(p.y - aim.y) < 1.5) || null;
export const onPit = (pits, e) => (pits || []).some((p) => Math.hypot(p.x - e.x, p.z - e.z) < PIT_RAIL.edge - 0.3 && Math.abs(p.y - e.y) < 1);
// the straight piece over the grate. inward: it ends there (route towards the pit), else it begins there
export function pitTail(J, inward) {
  if (!J.tail) return null; const s = Math.sin(J.out), c = Math.cos(J.out);
  return inward ? { t: 'gleis', x: J.x, y: J.y, z: J.z, yaw: J.out + Math.PI, len: J.tail, h: 0 } : { t: 'gleis', x: J.x - s * J.tail, y: J.y, z: J.z - c * J.tail, yaw: J.out, len: J.tail, h: 0 };
}
// which side is meant when a route begins at the pit: where you aim, and else the side you stand on (you look the other way)
export const pickSide = (joints, pit, aim, camYaw) => { const vx = aim.x - pit.x - Math.sin(camYaw), vz = aim.z - pit.z - Math.cos(camYaw); return joints.reduce((b, J) => { const v = vx * Math.sin(J.out) + vz * Math.cos(J.out); return !b || v > b.v ? { J, v } : b; }, null)?.J || null; };
// a piece that lies on the grate of one of the pits (its own drawing: rails only)
export const onGrate = (p) => { const L = pieceLen(p); if (p.t !== 'gleis' || L > 4) return false; const M = pointAt(p, L / 2); return [LAYOUT.sellPit, LAYOUT.cartPit].some((q) => Math.hypot(q.x - M.x, q.z - M.z) < 1.3) && Math.abs(p.y) < 1.5; };
