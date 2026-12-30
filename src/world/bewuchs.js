// 0.5.293: no grass grows through what stands on the ground: machines, tracks and pallets. Pure logic, asked whenever the grass around you is laid out anew.
import { deviceHit } from '../game/hitbox.js';
import { pieceLen, pointAt } from '../game/rails.js';
import { PAL } from '../game/haufen.js';
import { sideStock } from '../game/palette.js';
const M = 0.22;   // half a tuft
// → (x, z, y) => true where nothing may grow; only things within R of (px, pz) are looked at
export function coverOf(s, px, pz, R = 60) {
  const near = (p) => Math.abs(p.x - px) < R + 5 && Math.abs(p.z - pz) < R + 5, boxes = [], rounds = [];
  const box = (x, z, yaw, x0, x1, z0, z1, y) => boxes.push([x, z, Math.cos(yaw || 0), Math.sin(yaw || 0), x0 - M, x1 + M, z0 - M, z1 + M, y]);
  for (const p of s.placed || []) {
    if (!near(p)) continue; if (/^gleis/.test(p.t)) { if (p.y > -1.2) { const L = pieceLen(p); for (let a = 0; a < L + 0.4; a += 0.4) { const P = pointAt(p, Math.min(a, L)); rounds.push([P.x, P.z, 0.94, p.y]); } } continue; }
    if (p.t === 'lore' || p.t === 'lok') continue;
    if (p.t === 'bagger') { box(p.x, p.z, p.yaw, -0.9, 0.9, -1.4, 2, p.y); continue; }
    const h = deviceHit(p); if (!h) continue; if (h.obb) box(h.x, h.z, p.yaw, h.x0, h.x1, h.z0, h.z1, p.y); else rounds.push([h.x, h.z, h.r + M * 0.5, p.y]);
  }
  for (const h of [...(s.heaps || []), ...sideStock(s)]) if (h.pal && near(h)) box(h.x, h.z, h.yaw, -PAL.w, PAL.w, -PAL.d, PAL.d, h.y);
  if (!boxes.length && !rounds.length) return null;
  // sorted into squares of 4 m, so a big mine costs no more than a small one
  const sq = new Map(), put = (x, z, r, kind, o) => { for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let k = Math.floor((z - r) / 4); k <= Math.floor((z + r) / 4); k++) { const key = i * 4096 + k; let q = sq.get(key); if (!q) sq.set(key, q = { b: [], r: [] }); q[kind].push(o); } };
  for (const b of boxes) put(b[0], b[1], Math.hypot(Math.max(-b[4], b[5]), Math.max(-b[6], b[7])), 'b', b);
  for (const r of rounds) put(r[0], r[1], r[2], 'r', r);
  return (x, z, y = 0) => {
    const q = sq.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)); if (!q) return false;
    for (const b of q.b) { if (Math.abs(y - b[8]) > 1.5) continue; const dx = x - b[0], dz = z - b[1], u = dx * b[2] - dz * b[3], v = dx * b[3] + dz * b[2]; if (u > b[4] && u < b[5] && v > b[6] && v < b[7]) return true; }
    for (const r of q.r) if (Math.abs(y - r[3]) < 1.5 && Math.hypot(x - r[0], z - r[1]) < r[2]) return true;
    return false;
  };
}
// remembers the answer for every spot until something is put up, moved or taken away (digging lays the grass out anew all the time)
export function coverCache(s) {
  let key = '', known = new Map();
  return (px, pz) => {
    const k = coverKey(s); if (k !== key) { key = k; known = new Map(); } else if (known.size > 60000) known.clear();
    let f, made = false;
    return (x, z, y) => { const id = Math.round(x * 100) * 1e6 + Math.round(z * 100); let v = known.get(id); if (v === undefined) { if (!made) { f = coverOf(s, px, pz, 130); made = true; } v = !!f && f(x, z, y); known.set(id, v); } return v; };
  };
}
// changes whenever something was put up, moved or taken away
export const coverKey = (s) => { let k = (s.placed || []).length, n = 0; for (const p of s.placed || []) if (p.t !== 'lore' && p.t !== 'lok') n += p.x * 3.1 + p.z * 7.7 + (p.yaw || 0); for (const h of [...(s.heaps || []), ...sideStock(s)]) if (h.pal) { k += 1000; n += h.x * 3.1 + h.z * 7.7; } return k + ':' + n.toFixed(2); };
