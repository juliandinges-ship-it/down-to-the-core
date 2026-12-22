// 0.5.243: the shaft of the boring machine – walkable, with ladder, rings, lamps and side chambers ("Sohlen").
// Pure logic. A shaft is stored on its own in state.shafts, so it stays when the machine is taken down.
// shaft: { id, x, z, yaw, top, bottom, lb (lowest point of the ladder), soles: [depths built] }
export const SCHACHT = { R: 2.3, S: 1.6, sump: 6, ladderTop: 5.6, climb: 4, lampStep: 8, ringStep: 4 };
export const SOHLEN = [
  { d: 40, de: 'Sand und Kies', en: 'sand and gravel' }, { d: 100, de: 'Kohle', en: 'coal' }, { d: 200, de: 'Kupfer', en: 'copper' },
  { d: 350, de: 'Eisen und Metalle', en: 'iron and metals' }, { d: 550, de: 'Silber', en: 'silver' }, { d: 850, de: 'Gold', en: 'gold' },
  { d: 1200, de: 'Rubin und Saphir', en: 'ruby and sapphire' }, { d: 1700, de: 'Diamant', en: 'diamond' }, { d: 2300, de: 'Magma', en: 'magma' }, { d: 2750, de: 'Kernmetall', en: 'core metal' },
];
export const ROOM = { near: 1.8, far: 8, half: 2, h: 2.8 }; // behind the ladder: from inside the wall to 8 m from the middle

const back = (sh) => [-Math.sin(sh.yaw), -Math.cos(sh.yaw)]; // from the middle towards the ladder wall
export const ladderAt = (sh) => { const [bx, bz] = back(sh), r = SCHACHT.R - 0.12; return { x: sh.x + bx * r, z: sh.z + bz * r, fx: bx, fz: bz }; };
export const bodyAt = (sh, y) => { const L = ladderAt(sh); return [L.x - L.fx * 0.4, y, L.z - L.fz * 0.4]; };
export const roomSpot = (sh, d, dist = 3.6) => { const [bx, bz] = back(sh); return [sh.x + bx * dist, sh.top - d + 0.03, sh.z + bz * dist]; };
export const topSpot = (sh) => { const [bx, bz] = back(sh), r = SCHACHT.R + 0.9; return [sh.x + bx * r, sh.top + 0.05, sh.z + bz * r]; };
export const roomSpec = (sh, d) => { const [bx, bz] = back(sh), m = (ROOM.near + ROOM.far) / 2; return { x: sh.x + bx * m, y: sh.top - d, z: sh.z + bz * m, yaw: sh.yaw, hw: ROOM.half, hl: (ROOM.far - ROOM.near) / 2, h: ROOM.h }; };

// gratings over the ladder half of the shaft at every sole
export function shaftFloors(shafts, x, y, z) {
  const out = [], R = SCHACHT.R;
  for (const sh of shafts || []) {
    if (Math.abs(x - sh.x) > R + 9 || Math.abs(z - sh.z) > R + 9) continue;
    const [bx, bz] = back(sh);
    for (const d of sh.soles) { const f = sh.top - d; if (Math.abs(y - f) < 3) out.push({ x: sh.x + bx * R / 2, y: f, z: sh.z + bz * R / 2, yaw: sh.yaw, half: R, halfZ: R / 2 + 0.25 }); }
  }
  return out;
}
// railing around the hole at the surface (open only where the ladder comes up)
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
  for (let k = k0; k <= k1; k++) { const h = sh.top - k * st; if (h < sh.lb) break; const s = k % 2 ? 1 : -1; out.push({ x: sh.x + bz * R * s, y: h, z: sh.z - bx * R * s, r: 9 }); }
  for (const d of sh.soles) { const f = sh.top - d; if (Math.abs(f - y) < 30) for (const q of [3.5, 6.5]) out.push({ x: sh.x + bx * q, y: f + ROOM.h - 0.4, z: sh.z + bz * q, r: 8 }); }
  return out;
}

// ---- climbing: E starts, E stops, E goes on; it stops by itself at every sole and at both ends ----
export function nearShaft(shafts, pos) {
  const [x, y, z] = pos;
  for (const sh of shafts || []) {
    const L = ladderAt(sh), top = y > sh.top - 1 && y < sh.top + 1.6;
    if (sh.top - sh.lb < 2) continue;
    if (top ? Math.hypot(x - L.x, z - L.z) < 1.7 : (y > sh.lb - 1.5 && y < sh.top && Math.hypot(x - L.x, z - L.z) < 1.4)) return sh;
  }
  return null;
}
export function startClimb(sh, pos, lookDown) {
  const atTop = pos[1] > sh.top - 1, atEnd = pos[1] < sh.lb + 0.6;
  const dir = atTop ? -1 : atEnd ? 1 : lookDown ? -1 : 1;
  return { sh, y: Math.min(sh.top, Math.max(sh.lb, pos[1])), dir, stop: false };
}
// one step; returns { pos, done } – done = stepped off the ladder
export function stepClimb(c, dt) {
  const sh = c.sh;
  if (c.stop) return { pos: bodyAt(sh, c.y), done: false };
  const y0 = c.y, y1 = Math.min(sh.top, Math.max(sh.lb, y0 + c.dir * SCHACHT.climb * dt));
  c.y = y1;
  for (const d of sh.soles) { // passing a sole: step off into the chamber
    const f = sh.top - d;
    if ((c.dir < 0 && y0 > f + 0.3 && y1 <= f + 0.3) || (c.dir > 0 && y0 < f - 0.3 && y1 >= f - 0.3)) return { pos: roomSpot(sh, d, 2.6), done: true, sole: d };
  }
  if (c.dir > 0 && y1 >= sh.top) return { pos: topSpot(sh), done: true };
  if (c.dir < 0 && y1 <= sh.lb) c.stop = true; // bottom end of the ladder: hang there
  return { pos: bodyAt(sh, c.y), done: false };
}
