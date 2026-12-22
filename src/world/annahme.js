// 0.5.240: the Annahme as a real pit: a drive-over grate level with the ground, a concrete shaft with chute plates below it and the belt that
// starts at the bottom of the shaft and climbs through a trench into the hall. Coordinates of the buyer's hall (front looks to +z).
import { box, plane } from '../render/geo.js';
import { wbox, signTex } from './hallteile.js';
export const SHAFT = { x: 3.6, z: 9.0, in: 1.42, out: 2.1, top: 0.12, deep: -2.1, slot: 0.6, trench: 4.9, floor: -1.05 };
export const BELT = { x: 3.6, y0: -1.55, z0: 9.7, y1: 3.45, z1: -2.3 };
export const beltY = (z) => BELT.y0 + (BELT.z0 - z) / (BELT.z0 - BELT.z1) * (BELT.y1 - BELT.y0);
export function buildPit(scene, r, m) {
  const { x: X, z: Z, in: a, out: b, top, deep, slot, trench } = SHAFT, w = b - a, h = 0.4, y = top - h / 2, zf = Z - a; // zf = side of the shaft towards the hall
  // frame level with the ground (towards the hall it is narrower: there the belt passes below)
  wbox('pitFrame', 2 * b, h, w, r, [X, y, Z + (a + b) / 2], m.concrete); for (const s of [-1, 1]) wbox('pitFrame', w, h, 2 * a + 0.45, r, [X + s * (a + b) / 2, y, Z - 0.22], m.concrete); wbox('pitFrame', 2 * a, h, 0.43, r, [X, y, zf - 0.215], m.concrete);
  const n = 8, len = 2 * a + 0.32; for (const [dx, dz, al] of [[-1, 0, 1], [1, 0, 1], [0, -1, 0], [0, 1, 0]]) for (let i = 0; i < n; i++) { const o = -len / 2 + (i + 0.5) * len / n; box('pitStripe', al ? 0.16 : len / n, 0.014, al ? len / n : 0.16, r, [X + dx * (a + 0.08) + (al ? 0 : o), top + 0.006, Z + dz * (a + 0.08) + (al ? o : 0)], i % 2 ? m.yellow : m.anthracite, null, false); }
  // grate: flat bars on edge, wide enough apart to look down
  const nb = 14; for (let i = 0; i <= nb; i++) box('pitBar', 0.03, 0.11, 2 * a, r, [X - a + i * 2 * a / nb, top - 0.035, Z], m.steel, null, false); for (let i = 0; i <= 6; i++) box('pitRod', 2 * a, 0.025, 0.03, r, [X, top + 0.01, Z - a + i * 2 * a / 6], m.steel, null, false); for (const dz of [-a / 3, a / 3]) box('pitBeam', 2 * a, 0.2, 0.1, r, [X, top - 0.2, Z + dz], m.steelDark);
  // shaft
  const H = -deep, yc = deep / 2 - 0.1; wbox('pitWall', 2 * a + 0.4, H, 0.2, r, [X, yc, Z + a + 0.1], m.concrete); for (const s of [-1, 1]) { wbox('pitWall', 0.2, H, 2 * a, r, [X + s * (a + 0.1), yc, Z], m.concrete); wbox('pitWallF', a - slot, H, 0.2, r, [X + s * (a + slot) / 2, yc, zf - 0.1], m.concrete); }
  wbox('pitWallF', 2 * slot, 1.0, 0.2, r, [X, SHAFT.floor - 0.5, zf - 0.1], m.concrete); wbox('pitFloor', 2 * a + 0.4, 0.2, 2 * a + 0.4, r, [X, deep - 0.05, Z], m.concrete);
  // chute plates guide everything onto the belt
  const z1 = Z + a, z0 = zf, V = (x, yy, z) => new BABYLON.Vector3(x, yy, z), rib = (A, B) => { const q = BABYLON.MeshBuilder.CreateRibbon('pitChute', { pathArray: [A, B], sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene); if (!q) return; q.parent = r; q.material = m.steel; q.receiveShadows = true; q.isPickable = false; };
  const low = (z) => Math.min(-0.42, beltY(z) + 0.2); for (const s of [-1, 1]) rib([V(X + s * a, -0.3, z0), V(X + s * a, -0.3, z1)], [V(X + s * 0.4, low(z0), z0), V(X + s * 0.4, low(z1), z1)]); rib([V(X - a, -0.3, z1), V(X + a, -0.3, z1)], [V(X - 0.4, low(z1 - 0.5), z1 - 0.6), V(X + 0.4, low(z1 - 0.5), z1 - 0.6)]);
  // trench into the hall
  const t0 = trench, t1 = zf - 0.2, tz = (t0 + t1) / 2, tl = t1 - t0, f = SHAFT.floor; for (const s of [-1, 1]) { wbox('trenchWall', 0.12, 0.15 - f, tl, r, [X + s * (slot + 0.06), (0.15 + f) / 2, tz], m.concrete); box('trenchEdge', 0.1, 0.05, 2.15, r, [X + s * (slot + 0.07), 0.17, t0 + 1.08], m.yellow, null, false);
    for (const z of [t0 + 0.05, t0 + 1.1, t0 + 2.1]) box('trenchRail', 0.05, 1.0, 0.05, r, [X + s * (slot + 0.1), 0.65, z], m.yellow); for (const yy of [0.68, 1.12]) box('trenchRail', 0.045, 0.045, 2.1, r, [X + s * (slot + 0.1), yy, t0 + 1.08], m.yellow, null, false); }
  wbox('trenchFloor', 2 * slot + 0.24, 0.15, tl, r, [X, f - 0.07, tz], m.concrete); wbox('trenchEnd', 2 * slot + 0.24, 0.13 - f, 0.12, r, [X, (0.13 + f) / 2, t0 - 0.06], m.concrete);
  // sign hanging from the hall above the pit
  for (const s of [-1, 1]) box('pitHang', 0.05, 0.3, 0.03, r, [X + s * 1.05, 4.0, 7.16], m.steel, null, false); box('pitSignBox', 2.6, 0.62, 0.1, r, [X, 3.56, 7.16], m.steelDark); box('pitSignTop', 2.64, 0.05, 0.14, r, [X, 3.89, 7.16], m.orange, null, false);
  plane('pitSign', 2.52, 0.55, r, [X, 3.56, 7.215], signTex('pitSign', '▼  ANNAHME  ▼', 'Band · Lore · Schubkarre', 1280, 280), [0, Math.PI, 0]);
}
// solid parts [x0, x1, z0, z1, top] of the belt and the trench
export const PIT_SOLIDS = [[2.86, 4.34, 1.1, 7.05, 2.4], [3.1, 3.2, -1.8, 0.7, 2.4], [4.0, 4.1, -1.8, 0.7, 2.4]];
