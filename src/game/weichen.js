// 0.5.343 (A69): switches. They come into being by themselves wherever a second track joins one that is already there: at a joint, or in the middle of
// a piece, which is cut in two there. toe = the end that leads into both ways. Pure logic (no Babylon).
import { pointAt, pieceLen, isTrack } from './rails.js';

export const SWITCH = { clear: 0.7, near: 3.4, apart: 2.4, snap: 0.8 }; // free length around the point · trains within this distance count · to the next switch · how exactly you have to aim (m)
const key = (e) => 'w' + e;
const heading = (E, e) => (e === 1 ? E.yaw : E.yaw + Math.PI); // away from the piece
// links of three (or more) track ends that meet in one place. ends = [{ k, e, out }]; returns { pairs: [[a, b]], toe, alts }
export function joinEnds(ends) {
  const A = ends.filter((q) => Math.cos(q.out - ends[0].out) > 0.7), B = ends.filter((q) => Math.cos(q.out - ends[0].out) < -0.7);
  if (A.length === 1 && B.length > 1) return { pairs: [], toe: A[0], alts: B };
  if (B.length === 1 && A.length > 1) return { pairs: [], toe: B[0], alts: A };
  const pairs = [], used = new Set(), all = []; for (const a of A) for (const b of B) all.push([a, b, Math.cos(a.out - b.out)]);
  for (const [a, b] of all.sort((p, q) => p[2] - q[2])) if (!used.has(a) && !used.has(b)) { used.add(a); used.add(b); pairs.push([a, b]); }
  return { pairs, toe: null, alts: [] };
}
// how far to the side the piece leads after 1.4 m, seen from the toe (+ = right)
function aside(pc, e, T) { const s = Math.min(1.4, pc.len), P = pointAt(pc.p, e === 0 ? s : pc.len - s); return (P.x - T.x) * Math.cos(T.yaw) - (P.z - T.z) * Math.sin(T.yaw); }
// adds the switches to a net: pc.alt[e] = the ways behind the toe, from left to right; pc.link[e] = the one that is set
export function addSwitches(net, groups) {
  net.switches = [];
  for (const g of groups) {
    const ends = g.map(([k, e]) => ({ k, e, out: heading(net.pcs[k].ends[e], e) })), J = joinEnds(ends);
    for (const [a, b] of J.pairs) { net.pcs[a.k].link[a.e] = { k: b.k, e: b.e }; net.pcs[b.k].link[b.e] = { k: a.k, e: a.e }; }
    if (!J.toe) continue;
    const t = net.pcs[J.toe.k], E = t.ends[J.toe.e], T = { x: E.x, y: E.y, z: E.z, yaw: J.toe.out };
    const alts = J.alts.map((q) => ({ k: q.k, e: q.e, side: aside(net.pcs[q.k], q.e, T) })).sort((a, b) => a.side - b.side);
    for (const q of alts) net.pcs[q.k].link[q.e] = { k: J.toe.k, e: J.toe.e };
    const mid = alts.reduce((b, q, i) => (Math.abs(q.side) < Math.abs(alts[b].side) - 1e-6 ? i : b), 0), was = t.p[key(J.toe.e)], i = was >= 0 && was < alts.length ? was : mid;
    if (!t.alt) t.alt = [null, null]; t.alt[J.toe.e] = alts; t.link[J.toe.e] = { k: alts[i].k, e: alts[i].e };
    net.switches.push({ k: J.toe.k, e: J.toe.e, ...T, alts, i, main: mid });
  }
}
export const wayName = (sw, i) => { const v = sw.alts[i].side, o = sw.alts.map((q) => q.side); return Math.abs(v) < 0.08 || (sw.alts.length === 2 && i === sw.main && Math.abs(v) < 0.5 * Math.max(...o.map(Math.abs))) ? 'straight' : v < 0 ? 'left' : 'right'; };
export function setWay(net, sw, i) { sw.i = i; const pc = net.pcs[sw.k]; pc.link[sw.e] = { k: sw.alts[i].k, e: sw.alts[i].e }; pc.p[key(sw.e)] = i; }
// is a train standing on it? trains = arrays of coupled vehicles. Whole trains in front of it or behind it do not count
export function onSwitch(sw, trains) {
  const s = Math.sin(sw.yaw), c = Math.cos(sw.yaw);
  return trains.some((tr) => { let lo = 9, hi = -9;
    for (const v of tr) { if (Math.abs(v.y - sw.y) > 1) continue; const dx = v.x - sw.x, dz = v.z - sw.z, a = dx * s + dz * c; if (Math.hypot(dx, dz) > SWITCH.near) continue; if (Math.abs(a) < SWITCH.clear) return true; lo = Math.min(lo, a); hi = Math.max(hi, a); }
    return lo < 0 && hi > 0; });
}
// ---- building one ----
// place on a laid track that is meant: { x, y, z, yaw, p, s } (s = null: at an existing joint, nothing has to be cut), or null
export function trackPlace(net, aim, reach = SWITCH.snap, skip = () => false) {
  let b = null;
  net.pcs.forEach((pc, k) => { if (Math.abs(pc.p.x - aim.x) > pc.len + 2 || Math.abs(pc.p.z - aim.z) > pc.len + 2) return; for (let s = 0; s <= pc.len + 1e-6; s += 0.1) { const P = pointAt(pc.p, Math.min(s, pc.len)), d = Math.hypot(P.x - aim.x, P.z - aim.z) + Math.max(0, Math.abs(P.y - aim.y) - 0.6); if (d < reach && (!b || d < b.d - 1e-6)) b = { k, s: Math.min(s, pc.len), d }; } });
  if (!b) return null; const pc = net.pcs[b.k]; let s = Math.round(b.s * 10) / 10;
  for (const e of [0, 1]) { const off = e ? pc.len - s : s; if (off < 0.7) { if (!pc.link[e]) return null; const E = pc.ends[e]; return bad(net, E, skip) ? null : { x: E.x, y: E.y, z: E.z, yaw: E.yaw, p: pc.p, s: null }; } }
  const P = pointAt(pc.p, s); return bad(net, P, skip) ? null : { x: P.x, y: P.y, z: P.z, yaw: P.yaw, p: pc.p, s };
}
const bad = (net, P, skip) => skip(P) || (net.switches || []).some((w) => Math.hypot(w.x - P.x, w.z - P.z) < SWITCH.apart && Math.abs(w.y - P.y) < 1);
// cuts piece p at s: p keeps the first part, the second one is returned
export function cutPiece(p, s) {
  const L = pieceLen(p), P = pointAt(p, s), r3 = (v) => Math.round(v * 1000) / 1000, q = { ...p, x: r3(P.x), y: r3(P.y), z: r3(P.z), yaw: r3(P.yaw) };
  q.h = r3((p.h || 0) * (L - s) / L); p.h = r3((p.h || 0) * s / L);
  if (p.t === 'gleis') { p.len = r3(s); q.len = r3(L - s); } else { const a = p.a === undefined ? Math.PI / 2 : p.a; q.r = p.r = p.r || 2; p.a = r3(a * s / L); q.a = r3(a * (L - s) / L); }
  delete q.w0; delete p.w1; return q;
}
// does the new way run on top of an old track instead of leaving it? (looked at beyond the first metres of a switch)
export function runsAlong(pieces, placed, from = null, to = null) {
  const old = placed.filter((q) => isTrack(q.t));
  for (const p of pieces) { const L = pieceLen(p); for (let s = 0.25; s < L; s += 0.5) { const P = pointAt(p, s); if ([from, to].some((J) => J && Math.hypot(J.x - P.x, J.z - P.z) < 3)) continue;
    for (const q of old) { const Q = pieceLen(q); if (Math.hypot(q.x - P.x, q.z - P.z) > Q + 1) continue; for (let u = 0; u <= Q; u += 0.25) { const R = pointAt(q, u); if (Math.hypot(R.x - P.x, R.z - P.z) < 0.6 && Math.abs(R.y - P.y) < 0.8 && Math.abs(Math.cos(R.yaw - P.yaw)) > 0.94) return true; } } } }
  return false;
}
