// 0.5.243: the shaft of the boring machine – walkable, with a lift (0.5.244), rings, lamps and side chambers ("Sohlen").
// Pure logic. A shaft is stored on its own in state.shafts, so it stays when the machine is taken down.
// shaft: { id, x, z, yaw, top, bottom, lb (lowest point of the lift), soles: [depths built], cage (height of the cage floor), go (where it drives to) }
export const SCHACHT = { R: 2.3, S: 1.6, sump: 6, ladderTop: 5.6, speed: 50, acc: 15, cageAt: 0.775, cageHalf: 0.75, cageDeep: 1.325, lampStep: 8, ringStep: 4 };
export const SOHLEN = [
  { d: 40, de: 'Sand und Kies', en: 'sand and gravel' }, { d: 100, de: 'Kohle', en: 'coal' }, { d: 200, de: 'Kupfer', en: 'copper' },
  { d: 350, de: 'Eisen und Metalle', en: 'iron and metals' }, { d: 550, de: 'Silber', en: 'silver' }, { d: 850, de: 'Gold', en: 'gold' },
  { d: 1200, de: 'Rubin und Saphir', en: 'ruby and sapphire' }, { d: 1700, de: 'Diamant', en: 'diamond' }, { d: 2300, de: 'Magma', en: 'magma' }, { d: 2750, de: 'Kernmetall', en: 'core metal' },
];
export const ROOM = { near: 1.8, far: 10.3, half: 4, h: 2.8, v: 2 }; // behind the lift: 8 x 8 m behind the shaft wall

const back = (sh) => [-Math.sin(sh.yaw), -Math.cos(sh.yaw)]; // from the middle towards the ladder wall
export const roomSpot = (sh, d, dist = 3.6) => { const [bx, bz] = back(sh); return [sh.x + bx * dist, sh.top - d + 0.03, sh.z + bz * dist]; };
// a point given as (sideways, distance from the middle towards the chambers)
export const liftPoint = (sh, side, q) => { const [bx, bz] = back(sh); return [sh.x + bx * q - bz * side, sh.z + bz * q + bx * side]; };
export const liftLocal = (sh, x, z) => { const [bx, bz] = back(sh), dx = x - sh.x, dz = z - sh.z; return { side: -dx * bz + dz * bx, q: dx * bx + dz * bz }; };
export const roomSpec = (sh, d) => { const [bx, bz] = back(sh), m = (ROOM.near + ROOM.far) / 2; return { x: sh.x + bx * m, y: sh.top - d, z: sh.z + bz * m, yaw: sh.yaw, hw: ROOM.half, hl: (ROOM.far - ROOM.near) / 2, h: ROOM.h }; };

// ---- the lift: a cage that drives between the surface, the soles and the foot of the shaft ----
export const cageY = (sh) => sh.cage ?? sh.top;
export function stopsOf(sh) {
  const out = [{ d: 0, y: sh.top, kind: 'top' }, ...[...sh.soles].sort((a, b) => a - b).map((d) => ({ d, y: sh.top - d, kind: 'sole' }))];
  if (sh.lb < out[out.length - 1].y - 8) out.push({ d: Math.round(sh.top - sh.lb), y: sh.lb, kind: 'bottom' }); // down to the boring head
  return out;
}
const landings = (sh) => stopsOf(sh).filter((q) => q.kind !== 'bottom');
const at = (sh, y) => Math.abs(cageY(sh) - y) < 0.05;
const nearSh = (sh, x, z) => Math.abs(x - sh.x) < SCHACHT.R + 9 && Math.abs(z - sh.z) < SCHACHT.R + 9;
export function inCage(shafts, pos) {
  const [x, y, z] = pos, h = SCHACHT.cageHalf;
  for (const sh of shafts || []) {
    if (!nearSh(sh, x, z) || sh.top - sh.lb < 2 || Math.abs(y - cageY(sh)) > 0.7) continue;
    const l = liftLocal(sh, x, z);
    if (Math.abs(l.side) < h && Math.abs(l.q - SCHACHT.cageAt) < SCHACHT.cageDeep) return sh;
  }
  return null;
}
// standing at a gate while the cage is somewhere else: E calls it
export function atLanding(shafts, pos) {
  const [x, y, z] = pos, edge = SCHACHT.cageAt + SCHACHT.cageDeep;
  for (const sh of shafts || []) {
    if (!nearSh(sh, x, z) || sh.top - sh.lb < 2) continue;
    const stop = landings(sh).find((q) => Math.abs(y - q.y) < 1.2); if (!stop || at(sh, stop.y)) continue;
    const l = liftLocal(sh, x, z);
    if (Math.abs(l.side) < 2 && l.q > edge && l.q < edge + 2) return { sh, stop };
  }
  return null;
}
// does the wheelbarrow you hold (d ahead, z0 … z1 long) fit in behind you? fx, fz: where you look
export function barrowInCage(sh, pos, b) {
  for (const w of [b.d + b.z0, b.d + b.z1]) { const l = liftLocal(sh, pos[0] + b.fx * w, pos[2] + b.fz * w); if (Math.abs(l.side) > SCHACHT.cageHalf + 0.05 || Math.abs(l.q - SCHACHT.cageAt) > SCHACHT.cageDeep + 0.05) return false; }
  return true;
}
// buckets and wheelbarrows standing on the cage floor ride along (0.5.248); call right after the cage has moved from y0
export function carryConts(sh, conts, y0) {
  const y1 = cageY(sh); let n = 0; if (y0 === y1) return n;
  for (const c of conts || []) {
    if (c.where !== 'world' || c.y === null || Math.abs(c.y - y0) > 0.35 || !nearSh(sh, c.x, c.z)) continue;
    const l = liftLocal(sh, c.x, c.z); if (Math.abs(l.side) > SCHACHT.cageHalf || Math.abs(l.q - SCHACHT.cageAt) > SCHACHT.cageDeep) continue;
    c.y = Math.round((y1 + c.y - y0) * 1000) / 1000; n++;
  }
  return n;
}
export function sendCage(sh, y) { if (Math.abs(cageY(sh) - y) < 0.05) return false; sh.cage = cageY(sh); sh.go = y; sh.v = 0; return true; }
// drive all cages; returns those that have just arrived
export function tickCages(shafts, dt, conts) {
  const out = [];
  for (const sh of shafts || []) {
    if (sh.go === undefined || sh.go === null) continue;
    const dist = Math.abs(sh.go - sh.cage), y0 = sh.cage;
    sh.v = Math.min(SCHACHT.speed, (sh.v || 0) + SCHACHT.acc * dt, Math.sqrt(2 * SCHACHT.acc * dist) + 0.3);
    if (dist <= sh.v * dt + 0.01) { sh.cage = sh.go; sh.go = null; sh.v = 0; out.push(sh); } else sh.cage += Math.sign(sh.go - sh.cage) * sh.v * dt;
    carryConts(sh, conts, y0);
  }
  return out;
}
// the floor of the cage and a short bridge at every stop
export function shaftFloors(shafts, x, y, z) {
  const out = [], h = SCHACHT.cageHalf, edge = SCHACHT.cageAt + SCHACHT.cageDeep;
  for (const sh of shafts || []) {
    if (!nearSh(sh, x, z) || sh.top - sh.lb < 2) continue;
    if (Math.abs(y - cageY(sh)) < 3) { const [cx, cz] = liftPoint(sh, 0, SCHACHT.cageAt); out.push({ x: cx, y: cageY(sh), z: cz, yaw: sh.yaw, half: h, halfZ: SCHACHT.cageDeep }); }
    const [bx, bz] = liftPoint(sh, 0, edge + 0.25);
    for (const q of landings(sh)) if (Math.abs(y - q.y) < 3) out.push({ x: bx, y: q.y, z: bz, yaw: sh.yaw, half: 1, halfZ: 0.35 });
  }
  return out;
}
// walls of the cage, gates and hand rails at the stops. Always the same list for the same soles, so that it can be updated in place.
export function liftSegs(sh) {
  const out = [], h = SCHACHT.cageHalf, e = SCHACHT.cageDeep, c = SCHACHT.cageAt, cy = cageY(sh);
  const seg = (s1, q1, s2, q2, y, hi, on = true) => out.push({ seg: [...liftPoint(sh, s1, q1), ...liftPoint(sh, s2, q2)], r: 0.04, minY: on ? y - 0.3 : 1e9, maxY: on ? y + hi : 1e9, prop: true });
  const built = sh.top - sh.lb >= 2, docked = landings(sh).some((q) => at(sh, q.y)) && (sh.go === undefined || sh.go === null);
  seg(-h, c - e, h, c - e, cy, 2.2, built);
  for (const s of [-h, h]) seg(s, c - e, s, c + e, cy, 2.2, built);
  seg(-h, c + e, h, c + e, cy, 2.2, built && !docked); // the door: open only while it stands at a stop
  for (const q of landings(sh)) {
    const gq = q.kind === 'top' ? SCHACHT.R + 0.15 : SCHACHT.R + 0.05;
    seg(-h, gq, h, gq, q.y, 1.5, built && !(at(sh, q.y) && (sh.go === undefined || sh.go === null)));
    if (q.kind === 'sole') for (const s of [-1, 1]) seg(s * h, gq, s * 2.05, gq, q.y, 1.2);
  }
  return out;
}

// 0.5.246: what every shaft with soles brings along, as normal parts that cannot be taken down:
// a junction and a loading hopper ("Füllort") at every sole, a junction and the head bunker at the top.
// Whatever goes into a sole's hopper is carried up by the bucket belt in the shaft into the head bunker.
export const CONVEY = { side: -1.25, q: 1.7 }; // where the bucket belt runs in the shaft
export function partsOf(sh) {
  if (!sh.soles.length) return [];
  const at = (t, sole, side, q, yaw, more) => { const [x, z] = liftPoint(sh, side, q); return { t, x: Math.round(x * 1000) / 1000, y: Math.round((sh.top - sole) * 1000) / 1000, z: Math.round(z * 1000) / 1000, yaw, fixed: 1, shaft: sh.id, sole, ...more }; };
  const out = [at('verteiler', 0, 3.7, 0.9, sh.yaw), at('trichter', 0, -4.1, 1.7, sh.yaw - Math.PI / 2, { top: 1, load: {} })];
  for (const d of sh.soles) out.push(at('verteiler', d, 3.3, 3.2, sh.yaw), at('trichter', d, -2.7, 3.8, sh.yaw, { top: 1, load: {} }));
  return out;
}

// 0.5.266: ground around the shaft that carries railing, headframe, bunker and chute: a ring 1.5 m wide, 3 m deep – it cannot be dug away
export function rimPointsOf(sh) {
  const out = [];
  for (const r of [SCHACHT.R + 0.35, SCHACHT.R + 0.9, SCHACHT.R + 1.4]) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; for (const d of [0.3, 1, 1.8, 2.6]) out.push({ x: sh.x + Math.sin(a) * r, y: sh.top - d, z: sh.z + Math.cos(a) * r }); }
  if (sh.soles.length) for (const [s, q] of [[3.7, 0.9], [-4.1, 1.7]]) for (const a of [-0.8, 0, 0.8]) for (const b of [-0.8, 0, 0.8]) { const [x, z] = liftPoint(sh, s + a, q + b); for (const d of [0.3, 1, 1.8, 2.6]) out.push({ x, y: sh.top - d, z }); }
  // 0.5.272: the ground in front of the gate at every sole
  for (const d of sh.soles) for (const s of [-1.6, -0.8, 0, 0.8, 1.6]) for (const q of [SCHACHT.R + 0.4, SCHACHT.R + 0.9, SCHACHT.R + 1.4]) { const [x, z] = liftPoint(sh, s, q); for (const k of [0.3, 1]) out.push({ x, y: sh.top - d - k, z }); }
  return out;
}

// railing around the hole at the surface (open only at the lift)
export function railSegs(sh) {
  const out = [], n = 20, r = SCHACHT.R + 0.2, a0 = Math.atan2(-Math.sin(sh.yaw), -Math.cos(sh.yaw));
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * Math.PI * 2, b = a0 + (i + 1) / n * Math.PI * 2;
    if (i === 0 || i === n - 1) continue;
    out.push({ seg: [sh.x + Math.sin(a) * r, sh.z + Math.cos(a) * r, sh.x + Math.sin(b) * r, sh.z + Math.cos(b) * r], r: 0.05, minY: sh.top - 0.6, maxY: sh.top + 1.1, prop: true });
  }
  return out;
}
export function lampsOf(sh, y) {
  const out = [], [bx, bz] = back(sh), R = SCHACHT.R - 0.35, st = SCHACHT.lampStep;
  const k0 = Math.max(1, Math.floor((sh.top - y - 30) / st)), k1 = Math.ceil((sh.top - y + 30) / st);
  for (let k = k0; k <= k1; k++) { const h = sh.top - k * st; if (h < sh.lb - 2) break; const s = k % 2 ? 1 : -1; out.push({ x: sh.x + bz * R * s, y: h, z: sh.z - bx * R * s, r: 9 }); }
  for (const d of sh.soles) { const f = sh.top - d; if (Math.abs(f - y) < 30) for (const q of [3.5, 6.5]) out.push({ x: sh.x + bx * q, y: f + ROOM.h - 0.4, z: sh.z + bz * q, r: 8 }); }
  return out;
}
