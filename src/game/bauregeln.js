// 0.5.251 (Julian: variant B): machines do not stand inside each other, and buildings, the scale and entrances stay clear.
// Pure logic (no Babylon), used by the preview (building.js) and by game.dispatch('place'). What already stands stays.
import { ports } from './logistics.js';
import { footprint } from './gleisabstand.js';
import { isTrack, isVehicle, pieceLen, pointAt } from './rails.js';
import { isSrad } from './srad.js';
import { liftPoint, stopsOf, SCHACHT } from './schacht.js';
import { TOWER } from './tower.js';
import { LAYOUT } from '../world/generator.js';
import { SHAFTS, GANTRY } from '../world/schachtmass.js';

export const SLACK = 0.06; // touching is fine
// two machines side by side: footprints are 4 cm smaller than the models on each side, so this makes them touch, not overlap (0.5.270)
const GAP = -0.08;
// the operator's place and the outlet behind the tunnel excavator: belts and hoppers go there, nothing else
const rearOf = (p) => ({ x: p.x, z: p.z, c: Math.cos(p.yaw || 0), s: Math.sin(p.yaw || 0), x0: -1.2, x1: 1.2, z0: -2.55, z1: -1.7, y0: p.y - 0.3, y1: p.y + 2.4, of: p });
const SMALL = new Set(['leiter', 'grubenlampe']); // fit in anywhere (only not into the very same spot, see building.js)
// no belt may run into or over these … (not the silo: a belt may leave it at any angle, also past a post)
const PASSIVE = new Set(['akku', 'bleispeicher', 'solar', 'geothermie', 'windrad', 'strommast', 'verteiler', 'pumpe', 'luefter', 'baustrahler']);
// … and these take belts at their openings, but no belt runs right through them
const SHUT = ['ofen1', 'ofen2', 'ofen3', 'brecher', 'kiespresse', 'generator'];
export const THROUGH = new Set([...SHUT, 'sieb', 'teiler', 'sortierer2', 'sortierer3']); // (the last four since 0.5.273: a belt from the front ran out through the outlet; they may still be put over a belt that lies there)

// ---- shapes: circles { x, z, r } and turned rectangles { x, z, c, s, x0, x1, z0, z1 }, each with a height range y0 … y1 ----
const corners = (f) => [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]].map(([a, b]) => [f.x + a * f.c + b * f.s, f.z - a * f.s + b * f.c]);
// signed distance of a point to a shape (< 0 inside)
export function depthAt(f, x, z) {
  const dx = x - f.x, dz = z - f.z; if (f.r !== undefined) return Math.hypot(dx, dz) - f.r;
  const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c, ex = Math.max(f.x0 - lx, lx - f.x1), ez = Math.max(f.z0 - lz, lz - f.z1);
  return ex > 0 || ez > 0 ? Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) : Math.max(ex, ez);
}
export function shapesHit(a, b, slack = SLACK) {
  if (a.y1 <= b.y0 + 0.02 || b.y1 <= a.y0 + 0.02) return false;
  if (a.r !== undefined) return depthAt(b, a.x, a.z) < a.r - slack;
  if (b.r !== undefined) return depthAt(a, b.x, b.z) < b.r - slack;
  const A = corners(a), B = corners(b);
  for (const f of [a, b]) for (const [ux, uz] of [[f.c, -f.s], [f.s, f.c]]) {
    const pa = A.map((q) => q[0] * ux + q[1] * uz), pb = B.map((q) => q[0] * ux + q[1] * uz);
    if (Math.max(...pa) - slack <= Math.min(...pb) || Math.max(...pb) - slack <= Math.min(...pa)) return false;
  }
  return true;
}
// everything an object takes up: its footprint, plus what the plain footprint leaves open for carts and belts
export function bodyOf(p) {
  const out = [...footprint(p)];
  if (p.t === 'lager' && p.top) out.push({ x: p.x, z: p.z, r: 1.3, y0: p.y + TOWER.shell, y1: p.y + TOWER.rim }); // round tank above the posts
  if (p.t === 'tbm') { // places of the head bunker and the junction that come with the first sole
    const sh = { x: p.ox ?? p.x, z: p.oz ?? p.z, yaw: p.yaw || 0 }, y = p.oy ?? p.y;
    for (const [side, q, r] of [[-4.1, 1.7, 1.05], [3.7, 0.9, 0.3]]) { const [x, z] = liftPoint(sh, side, q); out.push({ x, z, r, y0: y - 0.3, y1: y + 1.8 }); }
  }
  return out;
}
const solid = (p) => p.t !== 'band' && !isTrack(p.t) && !isVehicle(p.t) && !isSrad(p.t) && !SMALL.has(p.t) && !(p.t === 'verteiler' && p.m);
const far = (p) => (p.t === 'tbm' ? 5.6 : p.t === 'geothermie' ? 3.2 : p.t === 'bagger' ? 2.9 : 2);
const place = (p) => (p.t === 'tbm' ? [p.ox ?? p.x, p.oz ?? p.z] : [p.x, p.z]);

// does belt b run through object p? belts = all belts around (to know where a line ends)
export function beltThrough(b, p, belts) {
  const pas = PASSIVE.has(p.t); if (!pas && !THROUGH.has(p.t)) return false;
  const L = b.len || 2; if (Math.hypot(b.x - p.x, b.z - p.z) > L / 2 + far(p) + 0.5) return false;
  const fp = footprint(p); if (pas) return footprint(b).some((f) => fp.some((g) => shapesHit(f, g, 0.1)));
  const s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), h = b.h || 0, at = (t) => [b.x + s * t, b.y + h * t / L, b.z + c * t];
  const ends = (q) => { const l = (q.len || 2) / 2, u = Math.sin(q.yaw || 0) * l, w = Math.cos(q.yaw || 0) * l, v = (q.h || 0) / 2; return [[q.x - u, q.y - v, q.z - w], [q.x + u, q.y + v, q.z + w]]; };
  const open = (e, k) => !belts.some((q) => { if (q === b || Math.hypot(q.x - e[0], q.z - e[2]) > (q.len || 2) / 2 + 0.4) return false; const E = ends(q)[k]; return Math.hypot(E[0] - e[0], E[2] - e[2]) < 0.35 && Math.abs(E[1] - e[1]) < 0.6; });
  let a = -L / 2, z = L / 2; const E = ends(b); if (open(E[0], 1)) a += 0.95; if (open(E[1], 0)) z -= 0.95;
  for (let t = a; t <= z + 1e-6; t += 0.1) { const P = at(t); if (fp.some((f) => f.y0 < P[1] + 0.5 && f.y1 > P[1] + 0.2 && depthAt(f, P[0], P[2]) < -0.2)) return true; }
  return false;
}

// 0.5.313: belts do not run through each other. Allowed: joining end to start, meeting at a hopper or merger, and crossing with room above.
const lineOfBelt = (b) => { const L = b.len || 2, s = Math.sin(b.yaw || 0), c = Math.cos(b.yaw || 0), h = b.h || 0; return { b, L, s, c, h, x: b.x - s * L / 2, y: b.y - h / 2, z: b.z - c * L / 2, X: b.x + s * L / 2, Y: b.y + h / 2, Z: b.z + c * L / 2 }; };
const meets = (A, B, r = 0.95) => Math.hypot(A.X - B.x, A.Z - B.z) < r && Math.abs(A.Y - B.y) < 0.85; // the end of A lies at the start of B
export const beltGap = (a, b) => 0.55 + 0.3 * Math.min(3, Math.max(Math.abs(a.h || 0) / (a.len || 2), Math.abs(b.h || 0) / (b.len || 2))); // height one needs above the other
export function beltCross(p, belts) {
  const P = lineOfBelt(p), near = []; for (const q of belts) if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < ((q.len || 2) + P.L) / 2 + 1 && Math.abs(q.y - p.y) < (Math.abs(q.h || 0) + Math.abs(P.h)) / 2 + 2) near.push(lineOfBelt(q));
  // how much of an end is left out: nothing where the line goes on, a bit at an open end (they may stand side by side at a hopper), more at the shared joint
  const trim = (A, B) => { const on = (k) => [P, ...near].some((q) => q !== A && q !== B && (k ? meets(A, q, 0.4) : meets(q, A, 0.4))), a = meets(B, A), z = meets(A, B); return [a ? 1.3 : on(0) ? 0 : 0.6, A.L - (z ? 1.3 : on(1) ? 0 : 0.6)]; };
  // sideways distance of a point to line B between u0 and u1, and how far apart in height
  const off = (B, x, y, z, u0, u1) => { const u = Math.max(u0, Math.min(u1, (x - B.x) * B.s + (z - B.z) * B.c)); return [Math.hypot(B.x + B.s * u - x, B.z + B.c * u - z), Math.abs(B.y + B.h * u / B.L - y), u]; };
  for (const Q of near) {
    const gap = beltGap(p, Q.b), [a, e] = trim(P, Q), [c, f] = trim(Q, P);
    if (f >= c) for (let t = a; t <= e + 1e-6; t += 0.15) { const [d, h] = off(Q, P.x + P.s * t, P.y + P.h * t / P.L, P.z + P.c * t, c, f); if (d < 0.55 && h < gap) return Q.b; }
    if (meets(P, Q) || meets(Q, P)) continue;
    // an open end in the middle of the other belt hands nothing on
    for (const [A, B] of [[P, Q], [Q, P]]) for (const [x, y, z] of [[A.x, A.y, A.z], [A.X, A.Y, A.Z]]) { const [d, h, u] = off(B, x, y, z, 0, B.L); if (d < 0.35 && h < gap && u > 0.45 && u < B.L - 0.45) return Q.b; }
  }
  return null;
}
// does belt p end at an inlet that another belt feeds already? One inlet, one belt: belts are only brought together by a merger (Julian, 01.01.2027).
// Round mouths (merger, hopper, silo, generator, drop pit) still take any number. → what is fed there, or null
export function beltJoins(p, belts, placed = []) {
  const P = lineOfBelt(p); let best = null, bd = 0.95;
  const look = (b, I, s, c) => { const d = Math.hypot(I.x - P.X, I.z - P.Z); if (d < bd && Math.abs(I.y - P.Y) < 0.8) { bd = d; best = { b, x: I.x, y: I.y, z: I.z, s, c }; } };
  for (const q of belts) if (q !== p) { const Q = lineOfBelt(q); look(q, Q, Q.s, Q.c); }
  for (const q of placed) if (q.t !== 'band' && Math.hypot(q.x - P.X, q.z - P.Z) < 3) { const I = (ports(q) || {}).in; if (I && !I.r) look(q, I, 0, 0); }
  if (!best || best.s * P.s + best.c * P.c > 0.85) return null; // (side by side in the same direction: two lines)
  return belts.some((r) => { if (r === p || r === best.b) return false; const R = lineOfBelt(r); return Math.hypot(R.X - best.x, R.Z - best.z) < 0.4 && Math.abs(R.Y - best.y) < 0.8; }) ? best.b : null;
}
// is there a belt under this point, between y0 and y1? (the legs of a belt above leave it out)
export const beltAt = (belts, x, z, y0, y1) => belts.some((q) => { if (Math.hypot(q.x - x, q.z - z) > (q.len || 2) / 2 + 0.6) return false; const Q = lineOfBelt(q), u = (x - Q.x) * Q.s + (z - Q.z) * Q.c; if (u < 0 || u > Q.L) return false; const y = Q.y + Q.h * u / Q.L; return Math.hypot(Q.x + Q.s * u - x, Q.z + Q.c * u - z) < 0.45 && y > y0 - 0.3 && y < y1; });

// ---- places that stay clear ----
const box = (x0, x1, z0, z1) => ({ x: 0, z: 0, c: 1, s: 0, x0, x1, z0, z1, y0: -3, y1: 60 });
// local rectangle of a building (its front looks to local +z) → world
const inB = (B, x0, x1, z0, z1) => { const c = Math.round(Math.cos(B.rot)), s = Math.round(Math.sin(B.rot)), P = [[x0, z0], [x1, z1]].map(([a, b]) => [B.x + a * c + b * s, B.z - a * s + b * c]); return box(Math.min(P[0][0], P[1][0]), Math.max(P[0][0], P[1][0]), Math.min(P[0][1], P[1][1]), Math.max(P[0][1], P[1][1])); };
const S = LAYOUT.shop, H = LAYOUT.buyer, W = LAYOUT.spawn;
// all: nothing at all; otherwise belts, steep belts and tracks may pass
export const ZONES = [
  { id: 'shop', all: true, f: inB(S, -6.4, 6.4, -4.8, 7.1) }, { id: 'shopDoor', all: true, f: inB(S, -3.4, 3.4, 7.1, 9.1) },
  { id: 'spawn', all: true, f: { x: W.x, z: W.z, r: 1.2, y0: -3, y1: 60 } },
  { id: 'hall', all: true, f: inB(H, -6.2, 6.2, -7.15, 7.1) }, { id: 'hall', all: true, f: inB(H, 7.0, 9.8, -6.6, -0.2) },
  { id: 'hallGate', f: inB(H, -6.0, 1.6, 7.1, 8.5) },
  { id: 'scale', all: true, f: inB(H, -4.0, -0.6, 8.5, 14.0) }, { id: 'scale', f: inB(H, -4.0, -0.6, 14.0, 15.6) }, { id: 'board', all: true, f: inB(H, -7.2, -4.2, 8.0, 11.0) },
  ...[LAYOUT.sellPit, LAYOUT.cartPit].map((P) => ({ id: 'pit', f: box(P.x - P.half, P.x + P.half, P.z - P.half, P.z + P.half) })),
  ...SHAFTS.flatMap((q) => [-1, 1].map((s) => ({ id: 'pit', all: true, f: inB(H, q.x + s * GANTRY.half - 0.12, q.x + s * GANTRY.half + 0.12, q.z + GANTRY.dz - 0.12, q.z + GANTRY.dz + 0.12) }))), // posts of the signs
];
// the kept-clear place at a point (r = radius), or null
export const zoneAt = (x, z, r = 0.3) => { const Z = ZONES.find((q) => q.id !== 'pit' && shapesHit({ x, z, r, y0: -2, y1: 50 }, q.f)); return Z ? Z.id : null; };
const trackShapes = (q) => { const L = pieceLen(q), n = Math.max(1, Math.ceil(L / 0.5)); return Array.from({ length: n + 1 }, (_, i) => { const A = pointAt(q, L * i / n); return { x: A.x, z: A.z, r: 0.55, y0: A.y - 0.1, y1: A.y + 1.5 }; }); };
export function zoneOf(p, shafts = []) {
  const line = p.t === 'band' || isTrack(p.t); if (isVehicle(p.t) || isSrad(p.t)) return null;
  const fs = isTrack(p.t) ? trackShapes(p) : bodyOf(p);
  for (const Z of ZONES) if ((Z.all || !line) && fs.some((f) => shapesHit(f, Z.f))) return Z.id;
  if (!line && !SMALL.has(p.t) && p.t !== 'tbm') for (const sh of shafts) for (const q of stopsOf(sh)) { // the gates of the shaft lift
    if (q.kind === 'bottom' || Math.abs(q.y - p.y) > 2.5 || Math.hypot(sh.x - p.x, sh.z - p.z) > 8) continue;
    const [x, z] = liftPoint(sh, 0, SCHACHT.R + 0.95), c = Math.cos(sh.yaw), s = Math.sin(sh.yaw), g = { x, z, c, s, x0: -0.9, x1: 0.9, z0: -0.8, z1: 0.8, y0: q.y - 0.2, y1: q.y + 2 };
    if (fs.some((f) => shapesHit(f, g))) return 'liftGate';
  }
  return null;
}
// may p be put here? → null, or { reason: 'keepClear', zone } / { reason: 'overlap', by }. more = belts laid together with it
export function buildClash(p, placed, { shafts = [], skip = null, more = [] } = {}) {
  const zone = zoneOf(p, shafts); if (zone) return { reason: 'keepClear', zone };
  if (p.t === 'band') { const belts = [...placed.filter((q) => q.t === 'band'), ...more]; const by = placed.find((q) => solid(q) && beltThrough(p, q, belts)); if (by) return { reason: 'overlap', by }; const x = beltCross(p, belts) || beltJoins(p, belts, placed); return x ? { reason: 'beltCross', by: x } : null; }
  if (!solid(p)) return null;
  const [px, pz] = place(p), body = bodyOf(p); let belts = null;
  for (const q of placed) {
    if (q === skip || q === p) continue;
    const [qx, qz] = place(q), d = Math.hypot(qx - px, qz - pz);
    if (q.t === 'band') { if (d < (q.len || 2) / 2 + far(p) + 0.5 && (PASSIVE.has(p.t) || SHUT.includes(p.t))) { belts = belts || placed.filter((o) => o.t === 'band'); if (beltThrough(q, p, belts)) return { reason: 'overlap', by: q }; } continue; }
    if (d > far(p) + far(q) || !solid(q)) continue;
    const other = bodyOf(q), rear = p.t === 'bagger' && PASSIVE.has(q.t) ? rearOf(p) : q.t === 'bagger' && PASSIVE.has(p.t) ? rearOf(q) : null;
    if (body.some((f) => other.some((g) => shapesHit(f, g, f.r === undefined && g.r === undefined ? GAP : SLACK))) || (rear && (rear.of === p ? other : body).some((f) => shapesHit(f, rear)))) return { reason: 'overlap', by: q };
  }
  return null;
}
// 0.5.307: what can be moved with T and keeps its load, charge and settings (belts, tracks, lifts, cranes and the big diggers belong to their place)
export const MOVABLE = new Set(['trichter', 'sieb', 'brecher', 'kiespresse', 'sortierer2', 'sortierer3', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3', 'raeumer', 'generator', 'verteiler', 'strommast', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie', 'pumpe', 'luefter', 'baustrahler']);
export const canMove = (p) => !!p && MOVABLE.has(p.t) && !p.fixed && !p.m;
export const MOVE_FULL = 15; // metres a loaded one may go: moving is for setting things right, not for carrying five tonnes to the buyer
const loadKg = (p) => { let n = p.melt ? p.melt.kg || 0 : 0; for (const m in p.load || {}) n += p.load[m]; return n; };
export const tooFarFull = (p, x, y, z) => loadKg(p) > 1 && Math.hypot(x - p.x, y - p.y, z - p.z) > MOVE_FULL;
export const onPoleOf = (placed, p) => (p.t !== 'strommast' ? [] : placed.filter((q) => q.m && q.t === 'verteiler' && Math.hypot(q.x - p.x, q.z - p.z) < 0.3 && Math.abs(q.y - p.y) < 0.5)); // junctions bolted to a pole come along
// does it fit under the roof here (tunnel, sole)? solid(x, y, z) -> bool
export function roomAbove(p, isSolid) {
  if (p.t === 'becherwerk' || p.t === 'aufzug' || p.t === 'band' || isTrack(p.t) || SMALL.has(p.t)) return true;
  const fs = bodyOf(p), top = Math.max(...fs.map((f) => f.y1), p.y); if (!(top > p.y)) return true;
  const w = p.t === 'lager' ? 0.5 : 0.3;
  for (let y = p.y + 0.6; y < Math.min(top, p.y + 12); y += 0.3) for (const [a, b] of y < p.y + 2 ? [[0, 0]] : [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) if (isSolid(p.x + a, y, p.z + b)) return false;
  return true;
}
