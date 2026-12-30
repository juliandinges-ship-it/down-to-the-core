// Surface of a heap (0.5.345), shared by the rules (where you hit it) and the picture. A heap you shovel from keeps its shape and loses rock where you stand:
// h.k0 = kg it had when it was whole, h.cut = [{ x, z, R }]: around the point (x, z) at its foot it is gone, behind that the face rises gently. The last one is the one you work on.
export const SLOPE = 0.72, CUT = { start: 0.1, max: 4, turn: 0.85, last: 0.07, lastKg: 6 };
// uneven mound: how far the rim reaches in this direction
export const wob = (id, a) => 1 + 0.07 * Math.sin(a * 2 + id * 1.7) + 0.05 * Math.sin(a * 3 + id * 2.9) + 0.03 * Math.sin(a * 5 + id);
const TOP = (rho) => { const q = Math.max(0, 1 - rho); return rho >= 1 ? 0 : (1 - Math.pow(rho, 1.35)) * (0.93 + 0.07 * q); };
export const cutAt = (d, x, z) => { const dx = x - d.x, dz = z - d.z, l = Math.hypot(dx, dz); if (l < d.R * 0.9) return 0; const a = Math.atan2(dz, dx), q = l - d.R * (1 + 0.05 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11)); return q <= 0 ? 0 : q * SLOPE * (1 + 0.12 * Math.sin(a * 7 + 2)); };
// height above the ground at (x, z). dents: hollows that fill up again { x, z, r, d } and cuts that stay { x, z, R }
export function moundAt(h, r, hh, x, z, dents = []) {
  if (r < 0.02) return 0;
  const dx = x - h.x, dz = z - h.z, a = Math.atan2(dz, dx), rho = Math.hypot(dx, dz) / (r * wob(h.id, a)); if (rho >= 1) return 0;
  let y = hh * 0.95 * TOP(rho) * (1 + 0.07 * Math.sin(dx * 2.1 / r + h.id) * Math.sin(dz * 2.7 / r + h.id * 2)) + 0.05 * hh * Math.sin(dx * 5.3 / r) * Math.sin(dz * 4.7 / r + h.id) * Math.min(1, (1 - rho) * 5);
  for (const d of dents) { if (d.R !== undefined) { y = Math.min(y, cutAt(d, x, z)); continue; } const u = Math.hypot(x - d.x, z - d.z) / d.r; if (u < 1.5) y -= d.d * (Math.exp(-u * u * 2.6) - 0.16 * Math.exp(-((u - 1.15) ** 2) * 22)); }
  return Math.max(0, y);
}
const r3 = (v) => Math.round(v * 1000) / 1000, N = 11;
function volume(h, r, hh, cuts) { let v = 0; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) v += moundAt(h, r, hh, h.x + i / N * r * 1.1, h.z + j / N * r * 1.1, cuts); return v; }
// the last cut grows (or closes again when something is poured on) until as much is left as the heap holds. size(kg) → { r, h }
export function fitCut(h, kg, size) {
  if (!h.cut) return; if (kg >= h.k0 - 0.001 || !h.cut.length) { delete h.cut; delete h.k0; delete h.kf; return; }
  if (h.kf !== undefined && Math.abs(kg - h.kf) < Math.max(0.5, h.k0 * 0.01)) return; h.kf = r3(kg);
  const { r, h: hh } = size(h.k0), want = volume(h, r, hh, []) * kg / h.k0;
  if (kg <= Math.max(CUT.lastKg, h.k0 * CUT.last)) {   // the last few shovels lie together as a small pile
    let mx = 0, mz = 0, m = 0; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const x = h.x + i / N * r, z = h.z + j / N * r, v = moundAt(h, r, hh, x, z, h.cut); mx += x * v; mz += z * v; m += v; }
    if (m > 0) { h.x = r3(mx / m); h.z = r3(mz / m); } delete h.cut; delete h.k0; delete h.kf; return;
  }
  for (;;) {
    const c = h.cut[h.cut.length - 1], rest = h.cut.slice(0, -1); if (rest.length && volume(h, r, hh, rest) <= want) { h.cut.pop(); continue; }
    let lo = 0, hi = r * 2.6; for (let n = 0; n < 13; n++) { const R = (lo + hi) / 2; if (volume(h, r, hh, [...rest, { x: c.x, z: c.z, R }]) < want) hi = R; else lo = R; } c.R = r3(lo); return;
  }
}
// you shovel from (px, pz): the cut on that side goes on, or a new one begins. was: kg before, kg: now
export function cutInto(h, px, pz, was, kg, size) {
  if (!h.cut) { h.cut = []; h.k0 = r3(was); } const { r } = size(h.k0); let a = Math.atan2(pz - h.z, px - h.x); if (Math.hypot(px - h.x, pz - h.z) < 0.05) a = 0;
  const off = (c) => { const d = Math.atan2(c.z - h.z, c.x - h.x) - a; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  let i = -1; h.cut.forEach((c, k) => { if (i < 0 || off(c) < off(h.cut[i])) i = k; });
  if (i >= 0 && (off(h.cut[i]) < CUT.turn || h.cut.length >= CUT.max)) h.cut.push(...h.cut.splice(i, 1)); else { const R = r * wob(h.id, a) + CUT.start; h.cut.push({ x: r3(h.x + Math.cos(a) * R), z: r3(h.z + Math.sin(a) * R), R: 0 }); }
  delete h.kf; fitCut(h, kg, size);
}
// ray against a heap with cuts: { t, n } or null. The stones stick out a little.
export function rayCut(h, r, hh, ox, oy, oz, dx, dy, dz, maxDist) {
  const at = (x, z) => { const y = moundAt(h, r, hh, x, z, h.cut); return y > 0.004 ? h.y + y + 0.05 : -1e9; };
  for (let t = 0; t <= maxDist; t += 0.05) { const x = ox + dx * t, z = oz + dz * t, y = oy + dy * t; if (y > h.y + hh + 0.1 && dy >= 0) return null; if (y < h.y - 0.1) return null; if (y > at(x, z)) continue;
    const e = 0.06, g = (u, v) => moundAt(h, r, hh, u, v, h.cut), nx = g(x - e, z) - g(x + e, z), nz = g(x, z - e) - g(x, z + e), l = Math.hypot(nx, 2 * e, nz); return { t, x, y, z, n: [nx / l, 2 * e / l, nz / l] }; }
  return null;
}
