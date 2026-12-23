// 0.5.270: the ground under a machine carries its whole footprint, not only its middle.
// Pure logic (no Babylon): used when digging (nothing may be dug away under a machine), by the tunnel excavator and by the build preview.
import { footprint } from './gleisabstand.js';
import { liftColliders } from './hitbox.js';
import { isTrack, isVehicle } from './rails.js';
import { isSrad } from './srad.js';

export const STAND = {
  depth: [0.3, 0.7],  // this deep below the feet the ground stays (scraping off a little at the edge is fine, a tunnel keeps 0.7 m of roof)
  step: 0.35,         // spacing of the points over the footprint
  air: 0.2,           // at most this share of the footprint may hang over an edge when it is put up …
  drop: 0.5,          // … where the ground is more than this far below
};
// not here: belts (their trestle grows), tracks (trackBed), carts, bucket-wheel excavators and shaft heads (rimPoints), things without a footing
const none = (p) => p.t === 'band' || p.t === 'tbm' || p.t === 'grubenlampe' || p.t === 'leiter' || isTrack(p.t) || isVehicle(p.t) || isSrad(p.t) || (!!p.fixed && !p.sole) || (p.t === 'verteiler' && !!p.m);
// points under the feet of p: [{ x, z, y }] (y = level it stands on)
export function footPoints(p) {
  if (none(p)) return [];
  const out = [], y0 = p.y - (p.t === 'trichter' ? p.lg || 0 : 0), put = (x, z) => out.push({ x, z, y: y0 });
  const disc = (x, z, r) => { put(x, z); for (let q = r; q > 0.12; q -= STAND.step) { const n = Math.max(4, Math.ceil(q * 6.3 / STAND.step)); for (let i = 0; i < n; i++) put(x + Math.sin(i / n * 6.2832) * q, z + Math.cos(i / n * 6.2832) * q); } };
  if (p.t === 'aufzug') { for (const c of liftColliders(p)) { if (c.seg) for (const k of [0, 0.5, 1]) disc(c.seg[0] + (c.seg[2] - c.seg[0]) * k, c.seg[1] + (c.seg[3] - c.seg[1]) * k, c.r); else put(c.x, c.z); } return out; }
  for (const f of footprint(p)) {
    if (f.r !== undefined) { disc(f.x, f.z, f.r); continue; }
    const nx = Math.max(1, Math.ceil((f.x1 - f.x0) / STAND.step)), nz = Math.max(1, Math.ceil((f.z1 - f.z0) / STAND.step));
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const a = f.x0 + (f.x1 - f.x0) * i / nx, b = f.z0 + (f.z1 - f.z0) * k / nz; put(f.x + a * f.c + b * f.s, f.z - a * f.s + b * f.c); }
  }
  // the tunnel excavator may stand on a slope
  if (p.t === 'bagger' && p.slope) for (const q of out) q.y = p.y + p.slope * ((q.x - p.x) * Math.sin(p.yaw || 0) + (q.z - p.z) * Math.cos(p.yaw || 0));
  return out;
}
// the points in the ground that a dig at (x, y, z) with radius R must leave alone for p
export function guardPoints(p, x, y, z, R) {
  if (Math.hypot(p.x - x, p.z - z) > R + 5 || y - R > p.y + 0.5 || y + R < p.y - (p.lg || 0) - 1.5) return [];
  // the shaft of a lift is dug right under its platform; only from outside its feet are safe
  if (p.t === 'aufzug') { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw || 0), s = Math.sin(p.yaw || 0); if (Math.abs(dx * c - dz * s) < 0.65 && Math.abs(dx * s + dz * c) < 0.65) return []; }
  const out = [];
  for (const q of footPoints(p)) for (const d of STAND.depth) if (Math.hypot(q.x - x, q.y - d - y, q.z - z) < R + 0.3) out.push({ x: q.x, y: q.y - d, z: q.z });
  return out;
}
// may it be put up here, or does it hang over an edge? solid(x, y, z) -> bool
export function standsFirm(p, solid) {
  if (p.t === 'aufzug' || p.t === 'eimerzug' || p.t === 'becherwerk' || p.t === 'trichter' && p.lg) return true; // (over a shaft on purpose; own rules)
  const pts = footPoints(p); if (!pts.length) return true;
  let air = 0; for (const q of pts) if (![0.12, 0.3, STAND.drop].some((d) => solid(q.x, q.y - d, q.z))) air++;
  return air <= pts.length * STAND.air;
}
