// The preview while building (0.5.348, Julian): it is always there, green = fits, red = does not fit, and big machines stay clear of your eyes.
import { HIT } from './hitbox.js';
export const REACH = 10;      // metres you can build away from you (before: 4 to 6, so you had to stand inside big machines)
export const REACH_UP = 5;    // … and up or down
const FAR = 8;                // where the piece floats along when you look past the ground
const DEEP = { bagger: { z0: -2.2, z1: 2.2, x: 1.2, h: 2.6 }, tbm: { z0: -2.6, z1: 2.6, x: 2.6, h: 5 } }; // not in HIT

const floorAt = (grid, x, y, z, down) => { if (grid.solid && grid.solid(x, y, z)) return null; const h = grid.raycast(x, y, z, 0, -1, 0, down, 0.05); return h ? { x, y: h.y, z, n: grid.normalAt ? grid.normalAt(x, h.y, z) : [0, 1, 0] } : null; };

// nothing in reach of the look (sky, far meadow, over the edge of a pit): the ground ahead of you instead
export function farAim(grid, ray, camYaw, px, py, pz) {
  const l = Math.hypot(ray.d.x, ray.d.z), dx = l > 0.05 ? ray.d.x / l : Math.sin(camYaw), dz = l > 0.05 ? ray.d.z / l : Math.cos(camYaw);
  for (let d = FAR; d >= 2; d -= 1) { const q = floorAt(grid, px + dx * d, py + 2.2, pz + dz * d, 14); if (q) return { ...q, dist: d }; }
  return null;
}

// how far the piece reaches from its middle towards you (turned by rot against the look)
export function frontOf(id, rot) {
  const D = DEEP[id], H = HIT[id]; if (!D && !H) return null;
  if (H && H.r !== undefined) return { f: H.r, h: H.h };
  const [x0, x1, z0, z1] = D ? [-D.x, D.x, D.z0, D.z1] : H.box, c = Math.cos(rot), s = Math.sin(rot);
  let f = 0; for (const x of [x0, x1]) for (const z of [z0, z1]) f = Math.max(f, -(z * c - x * s)); // depth along the look, towards you
  return { f, h: D ? D.h : H.h };
}
// aimed closer than you can see it from outside → the same place moved away from you, or null (far enough, or no level ground there: narrow pits)
export function standOff(grid, id, aim, camYaw, rot, px, pz) {
  const F = frontOf(id, rot); if (!F || F.f < 0.35) return null;
  const need = F.f + (F.h > 2.3 ? 1.8 : 1.3), sx = Math.sin(camYaw), sz = Math.cos(camYaw), d = (aim.x - px) * sx + (aim.z - pz) * sz;
  if (d >= need) return null;
  const x = aim.x + sx * (need - d), z = aim.z + sz * (need - d), q = floorAt(grid, x, aim.y + 0.7, z, 1.3);
  return q && q.n[1] > 0.55 ? { ...aim, ...q } : null;
}

// a line that cannot be built (curve too tight, too steep, too long): still shown, straight and red
export function redLine(id, S, E) {
  const dx = E.x - S.x, dz = E.z - S.z, d = Math.hypot(dx, dz), len = Math.max(0.8, Math.min(40, d)), yaw = d > 0.05 ? Math.atan2(dx, dz) : S.out || 0;
  const h = Math.max(-len, Math.min(len, E.y - S.y)), rail = id === 'gleis', k = rail ? 0 : 0.5;
  return { t: rail ? 'gleis' : 'band', ...(id === 'steilband' ? { steil: true } : {}), x: S.x + Math.sin(yaw) * len * k, y: S.y + h * k, z: S.z + Math.cos(yaw) * len * k, yaw, h, len };
}
