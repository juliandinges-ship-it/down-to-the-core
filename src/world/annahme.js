// 0.5.240: the Annahme as a real pit: a drive-over grate level with the ground, a concrete shaft with chute plates below it and the belt that
// starts at the bottom of the shaft and climbs through a trench into the hall. Coordinates of the buyer's hall (front looks to +z).
import { box, cyl, plane } from '../render/geo.js';
import { wbox, signTex } from './hallteile.js';
import { SHAFT, SHAFTS, GANTRY } from './schachtmass.js';
export { SHAFT, SHAFTS, GANTRY };
export const BELT = { x: 3.6, y0: -1.55, z0: 9.7, y1: 3.45, z1: -2.3 };
export const beltY = (z) => BELT.y0 + (BELT.z0 - z) / (BELT.z0 - BELT.z1) * (BELT.y1 - BELT.y0);
export function buildPit(scene, r, m) { SHAFTS.forEach((_, i) => buildShaft(scene, r, m, i)); buildTrench(r, m); }
function buildShaft(scene, r, m, k) {
  const { in: a, out: b, top, deep, slot } = SHAFT, { x: X, z: Z } = SHAFTS[k], w = b - a, h = 0.4, y = top - h / 2, zf = Z - a; // zf = side of the shaft towards the hall
  // frame level with the ground (towards the hall it is narrower: there the belt passes below)
  wbox('pitFrame', 2 * b, h, w, r, [X, y, Z + (a + b) / 2], m.concrete); for (const s of [-1, 1]) wbox('pitFrame', w, h, 2 * a + 0.45, r, [X + s * (a + b) / 2, y, Z - 0.22], m.concrete); wbox('pitFrame', 2 * a, h, 0.43, r, [X, y, zf - 0.215], m.concrete);
  const n = 8, len = 2 * a + 0.32; for (const [dx, dz, al] of [[-1, 0, 1], [1, 0, 1], [0, -1, 0], [0, 1, 0]]) for (let i = 0; i < n; i++) { const l = (al ? len : 2 * a) / n, o = (i + 0.5 - n / 2) * l; /* (the corners belong to two sides only, else both lie in the same place and flicker, 0.5.333) */ box('pitStripe', al ? 0.16 : l, 0.014, al ? l : 0.16, r, [X + dx * (a + 0.08) + (al ? 0 : o), top + 0.006, Z + dz * (a + 0.08) + (al ? o : 0)], i % 2 ? m.yellow : m.anthracite, null, false); }
  // grate: flat bars on edge, wide enough apart to look down
  const nb = 14; for (let i = 0; i <= nb; i++) box('pitBar', 0.03, 0.11, 2 * a, r, [X - a + i * 2 * a / nb, top - 0.035, Z], m.steel, null, false); for (let i = 0; i <= 6; i++) box('pitRod', 2 * a, 0.025, 0.03, r, [X, top + 0.01, Z - a + i * 2 * a / 6], m.steel, null, false); for (const dz of [-a / 3, a / 3]) box('pitBeam', 2 * a, 0.2, 0.1, r, [X, top - 0.2, Z + dz], m.steelDark);
  // shaft
  const H = -deep, yc = deep / 2 - 0.1; wbox('pitWall', 2 * a + 0.4, H, 0.2, r, [X, yc, Z + a + 0.1], m.concrete); for (const s of [-1, 1]) { wbox('pitWall', 0.2, H, 2 * a, r, [X + s * (a + 0.1), yc, Z], m.concrete); wbox('pitWallF', a - slot, H, 0.2, r, [X + s * (a + slot) / 2, yc, zf - 0.1], m.concrete); }
  wbox('pitWallF', 2 * slot, 1.0, 0.2, r, [X, SHAFT.floor - 0.5, zf - 0.1], m.concrete); wbox('pitFloor', 2 * a + 0.4, 0.2, 2 * a + 0.4, r, [X, deep - 0.05, Z], m.concrete);
  // chute plates guide everything onto the belt
  const z1 = Z + a, z0 = zf, V = (x, yy, z) => new BABYLON.Vector3(x, yy, z), rib = (A, B) => { const q = BABYLON.MeshBuilder.CreateRibbon('pitChute', { pathArray: [A, B], sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene); if (!q) return; q.parent = r; q.material = m.steel; q.receiveShadows = true; q.isPickable = false; };
  const low = () => SHAFT.belt + 0.2; for (const s of [-1, 1]) rib([V(X + s * a, -0.3, z0), V(X + s * a, -0.3, z1)], [V(X + s * 0.4, low(z0), z0), V(X + s * 0.4, low(z1), z1)]); rib([V(X - a, -0.3, z1), V(X + a, -0.3, z1)], [V(X - 0.4, low(z1 - 0.5), z1 - 0.6), V(X + 0.4, low(z1 - 0.5), z1 - 0.6)]);
  // the belt at the bottom carries it off underground, into the dark
  box('pitBelt', 0.72, 0.05, 2 * a + 1.0, r, [X, SHAFT.belt, Z - 0.55], m.anthracite, null, false); cyl('pitDrum', 0.2, 0.2, 0.74, r, [X, SHAFT.belt - 0.08, Z + a - 0.12], m.steel, [0, 0, Math.PI / 2], 12);
  for (const s of [-1, 1]) box('pitDark', 0.06, 1.1, 1.2, r, [X + s * (slot + 0.03), -0.7, zf - 0.8], m.anthracite, null, false); box('pitDark', 2 * slot, 1.1, 0.06, r, [X, -0.7, zf - 1.35], m.anthracite, null, false); box('pitDark', 2 * slot, 0.06, 1.2, r, [X, -0.26, zf - 0.8], m.anthracite, null, false);
  // sign on two posts on the hall's side
  const G = GANTRY, gz = Z + G.dz; for (const s of [-1, 1]) { box('pitPost', 2 * G.w, 3.9, 2 * G.w, r, [X + s * G.half, 1.75, gz], m.steelDark); box('pitPostFoot', 0.4, 0.08, 0.4, r, [X + s * G.half, 0.05, gz], m.steelDark, null, false); }
  box('pitSignBox', 2 * G.half + 0.2, 0.72, 0.12, r, [X, 3.42, gz], m.steelDark); box('pitSignTop', 2 * G.half + 0.26, 0.06, 0.18, r, [X, 3.81, gz], m.orange, null, false);
  plane('pitSign', 2.9, 0.63, r, [X, 3.42, gz + 0.066], k ? signTex('pitSign2', '▼  LOREN-ANNAHME  ▼', 'Gleis · Band · Schubkarre', 1280, 280) : signTex('pitSign', '▼  ANNAHME  ▼', 'Band · Lore · Schubkarre', 1280, 280), [0, Math.PI, 0]);
}
function buildTrench(r, m) {
  const { slot, trench, end, top } = SHAFT, X = SHAFT.x;
  // lid between the hall and the ground, and the dark end below it
  wbox('trenchLid', 2 * slot + 0.5, 0.4, 0.5, r, [X, top - 0.2, 7.36], m.concrete); box('pitDark', 2 * slot, 1.5, 0.06, r, [X, -0.95, end + 0.16], m.anthracite, null, false);
  const t0 = trench, t1 = end - 0.2, tz = (t0 + t1) / 2, tl = t1 - t0, f = SHAFT.floor; for (const s of [-1, 1]) { wbox('trenchWall', 0.12, 0.15 - f, tl, r, [X + s * (slot + 0.06), (0.15 + f) / 2, tz], m.concrete); box('trenchEdge', 0.1, 0.05, 2.15, r, [X + s * (slot + 0.07), 0.17, t0 + 1.08], m.yellow, null, false);
    for (const z of [t0 + 0.05, t0 + 1.1, t0 + 2.1]) box('trenchRail', 0.05, 1.0, 0.05, r, [X + s * (slot + 0.1), 0.65, z], m.yellow); for (const yy of [0.68, 1.12]) box('trenchRail', 0.045, 0.045, 2.1, r, [X + s * (slot + 0.1), yy, t0 + 1.08], m.yellow, null, false); }
  wbox('trenchFloor', 2 * slot + 0.24, 0.15, tl, r, [X, f - 0.07, tz], m.concrete); wbox('trenchEnd', 2 * slot + 0.24, 0.13 - f, 0.12, r, [X, (0.13 + f) / 2, t0 - 0.06], m.concrete);
}
// solid parts [x0, x1, z0, z1, top] of the belt and the trench
export const PIT_SOLIDS = [[2.86, 4.34, 1.1, 7.05, 2.4], [3.1, 4.1, -1.8, 0.7, 2.4],
  ...SHAFTS.flatMap((q) => [-1, 1].map((s) => [q.x + s * GANTRY.half - GANTRY.w, q.x + s * GANTRY.half + GANTRY.w, q.z + GANTRY.dz - GANTRY.w, q.z + GANTRY.dz + GANTRY.w, 3.8]))];
