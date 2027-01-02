// 0.5.230: nothing stands on the tracks except carts and locos. Machines that fill or empty carts may stand right next
// to them, everything else keeps a wider gap. Pure logic (no Babylon), used by the preview and by game.dispatch('place').
// Things already standing there in old saves stay (built things never vanish by themselves).
import { isTrack, isVehicle, pieceLen, pointAt } from './rails.js';
import { deviceHit } from './hitbox.js';
import { isSrad } from './srad.js';
import { kranOf, kranAt } from './kran.js';

export const RAILGAP = {
  dock: 0.65,    // machines, belts, lifts, silos: free half width beside the track centre (a cart is ~0.5 m)
  other: 0.9,    // everything else (junctions, masts, ladders, lamps, generators …)
  end: 0.75,     // at a buffer (open track end) a machine may stand close up: carts stop 0.9 m before it
  top: 1.5,      // clear height over the rails (loco)
};
const DOCK = new Set(['trichter', 'sieb', 'brecher', 'kiespresse', 'raeumer', 'zusammen', 'teiler', 'sortierer2', 'sortierer3', 'ofen1', 'ofen2', 'ofen3', 'lager', 'aufzug', 'becherwerk', 'eimerzug', 'band', 'bagger', 'tbm', 'grubenlampe']);
export const gapFor = (t) => (DOCK.has(t) ? RAILGAP.dock : RAILGAP.other);

const circle = (x, z, r, y0, y1) => ({ x, z, r, y0, y1 });
const rect = (x, z, yaw, x0, x1, z0, z1, y0, y1) => ({ x, z, c: Math.cos(yaw), s: Math.sin(yaw), x0, x1, z0, z1, y0, y1 });
// the parts of a placed object that stand in the way: circles and turned rectangles, each with a height range
export function footprint(p) {
  const { x, y, z } = p, yaw = p.yaw || 0;
  if (isTrack(p.t) || isVehicle(p.t) || isSrad(p.t) || (p.t === 'verteiler' && p.m)) return []; // (excavators check their whole field themselves)
  switch (p.t) {
    case 'band': {
      const L = Math.max(0.05, p.len || 2), h = p.h || 0, n = Math.max(1, Math.ceil(Math.hypot(L, h) / 0.5)), w = 0.34, out = [];
      for (let i = 0; i < n; i++) {
        const a = -L / 2 + L * i / n, b = a + L / n, ya = y + 0.5 + h * a / L, yb = y + 0.5 + h * b / L;
        out.push(rect(x, z, yaw, -w, w, a, b, Math.min(ya, yb) - 0.25, Math.max(ya, yb) + 0.05));
      }
      return out;
    }
    case 'lager': { // four posts: carts pass between them
      if (!p.top) break;
      return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const [px, pz] = kranAt(x, z, yaw, a * 0.88, b * 0.88); return circle(px, pz, 0.1, y - 0.3, y + 3); });
    }
    case 'eimerzug': return kranOf(p).solid.map(([a, b, r]) => { const [px, pz] = kranAt(x, z, yaw, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return circle(px, pz, r + Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, y - 0.3, y + 1.6); });
    case 'aufzug': return [rect(x, z, yaw, -0.75, 0.75, -0.75, 1.65, y - 0.3, y + 3)];
    case 'becherwerk': return [circle(x, z, 0.6, y - 0.3, y + (p.len || 3) + 1.7)];
    case 'tbm': return [rect(p.ox ?? x, p.oz ?? z, yaw, -3.8, 3, -2.5, 2.5, (p.oy ?? y) - 0.3, (p.oy ?? y) + 7)];
    case 'bagger': return [rect(x, z, yaw, -1.4, 1.4, -1.75, 2.4, y - 0.3, y + 2.4)];
    case 'leiter': return [rect(x, z, yaw, -0.27, 0.27, -0.04, 0.55, y - 0.1, y + 3 * Math.max(1, p.n || 1) - 0.1)];
    case 'grubenlampe': return [circle(x, z, 0.12, y - 0.2, y + 0.2)];
    default: break;
  }
  const d = deviceHit(p); if (!d) return [];
  const y0 = y - 0.3 - (p.t === 'trichter' ? p.lg || 0 : 0);
  return [d.obb ? { x, z, c: d.c, s: d.s, x0: d.x0, x1: d.x1, z0: d.z0, z1: d.z1, y0, y1: d.maxY } : circle(x, z, d.r, y0, d.maxY)];
}
function dist(f, x, z) {
  const dx = x - f.x, dz = z - f.z;
  if (f.r !== undefined) return Math.max(0, Math.hypot(dx, dz) - f.r);
  const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c;
  return Math.hypot(Math.max(f.x0 - lx, 0, lx - f.x1), Math.max(f.z0 - lz, 0, lz - f.z1));
}
const size = (p) => (p.t === 'band' ? (p.len || 2) / 2 : 4);
// does this end of track q lead nowhere? tracks = all track pieces around
const openAt = (q, P, tracks) => !tracks.some((o) => o !== q && [0, pieceLen(o)].some((s) => { const E = pointAt(o, s); return Math.hypot(E.x - P.x, E.z - P.z) < 0.3 && Math.abs(E.y - P.y) < 0.4; }));
// does the outlet of hopper p point at the curve q?
const fills = (p, q) => { const M = pointAt(q, pieceLen(q) / 2), d = Math.hypot(M.x - p.x, M.z - p.z) || 1; return (Math.sin(p.yaw || 0) * (M.x - p.x) + Math.cos(p.yaw || 0) * (M.z - p.z)) / d > 0.6; };
// stands object p in the way of track piece q?
function clash(p, fp, q, tracks) {
  const L = pieceLen(q); if (!fp.length || Math.hypot(p.x - q.x, p.z - q.z) > L + size(p) + 1.5) return false;
  const w = gapFor(p.t); let a = 0, b = L;
  if (w === RAILGAP.dock) { if (openAt(q, pointAt(q, 0), tracks)) a = Math.min(RAILGAP.end, L / 2); if (openAt(q, pointAt(q, L), tracks)) b = Math.max(L - RAILGAP.end, L / 2); }
  const n = Math.max(1, Math.ceil((b - a) / 0.12));
  // 0.5.272: long carts swing out with their corners on the outside of a curve (hoppers stay close, so that carts can tip into them)
  // 0.5.331: a hopper that only takes from the carts keeps that distance too; one that fills them has to stay close to reach them
  const bow = q.t === 'gleis_kurve' && !(p.t === 'trichter' && fills(p, q)) ? (w === RAILGAP.dock ? 0.3 : 0.06) : 0, sg = (q.a ?? 1) < 0 ? -1 : 1;
  for (let i = 0; i <= n; i++) {
    const P = pointAt(q, a + (b - a) * i / n);
    for (const f of fp) if (f.y0 < P.y + RAILGAP.top && f.y1 > P.y - 0.05 && (dist(f, P.x, P.z) < w - 1e-6 || (bow && dist(f, P.x - sg * Math.cos(P.yaw) * bow, P.z + sg * Math.sin(P.yaw) * bow) < w - 1e-6))) return true;
  }
  return false;
}
// may p be put here? true = it would stand in the way of a track
export function onRails(p, placed) {
  const fp = footprint(p); if (!fp.length) return false;
  const tracks = placed.filter((q) => isTrack(q.t)); return tracks.some((q) => clash(p, fp, q, tracks));
}
// may the track piece q be laid here? → the object in its way, or null. more = other pieces laid together with it
export function railObstacle(q, placed, more = []) {
  const tracks = [...placed.filter((o) => isTrack(o.t)), ...more];
  return placed.find((p) => !isTrack(p.t) && !isVehicle(p.t) && clash(p, footprint(p), q, tracks)) || null;
}
// is the point (x, z) on a track (for belt legs)?
export function inTrack(placed, x, y, z, w = 0.62) {
  return placed.some((q) => { if (!isTrack(q.t)) return false; const L = pieceLen(q); if (Math.hypot(q.x - x, q.z - z) > L + w) return false;
    for (let s = 0, n = Math.ceil(L / 0.15); s <= n; s++) { const P = pointAt(q, L * s / n); if (Math.abs(P.y - y) < 0.6 && Math.hypot(P.x - x, P.z - z) < w) return true; } return false; });
}
// a hopper aimed at a track moves beside it (square to it, on the side you aim at / stand on), close enough to tip carts into it
export function besideTrack(p, placed, from) {
  if (!onRails(p, placed)) return null;
  let best = null;
  for (const q of placed) { if (!isTrack(q.t)) continue; const L = pieceLen(q);
    for (let s = 0; s <= L + 1e-6; s += 0.1) { const P = pointAt(q, Math.min(s, L)), d = Math.hypot(P.x - p.x, P.z - p.z); if (Math.abs(P.y - p.y) < 1 && (!best || d < best.d)) best = { P, d }; } }
  if (!best) return null;
  const { P } = best, rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), l = (p.x - P.x) * rx + (p.z - P.z) * rz;
  const side = Math.abs(l) > 0.25 ? Math.sign(l) : Math.sign((from.x - P.x) * rx + (from.z - P.z) * rz) || 1;
  const yaw = P.yaw + Math.round(((p.yaw || 0) - P.yaw) / (Math.PI / 2)) * Math.PI / 2;
  for (let d = 1.4; d <= 2.0; d += 0.04) { const c = { ...p, x: P.x + rx * side * d, z: P.z + rz * side * d, yaw }; if (!onRails(c, placed)) return { ...c, feeds: -(Math.sin(yaw) * rx + Math.cos(yaw) * rz) * side > 0.7 }; } // (feeds: its outlet points at the track, it fills carts; otherwise carts tip into it)
  return null;
}
