// 0.5.238: the drive-on scale at the raw material buyer (design 2): chequered steel deck in a concrete frame, ramp, railing, big display.
// Coordinates are those of the buyer's hall (its front looks to +z). The deck and the ramp are walkable (scaleFloors → controller, containers).
import { box, cyl, plane, prism } from '../render/geo.js';
import { LAYOUT } from './generator.js';
import { SHAFT, SHAFTS } from './annahme.js';
export const SCALE = { x: -2.3, z0: 8.5, z1: 12.9, half: 1.7, top: 0.2, ramp: 1.1 };
const N = 9; // ramp strips
export function buildScale(scene, r, m, scrMat) {
  const { x: X, z0, z1, half: h, top } = SCALE, zc = (z0 + z1) / 2, L = z1 - z0;
  box('waageRahmen', 2 * h, 0.36, L, r, [X, top - 0.22, zc], m.concrete);
  box('waagePlatte', 2.9, 0.05, L - 0.5, r, [X, top - 0.025, zc], m.steel);
  for (let i = 0; i < 17; i++) for (let k = 0; k < 13; k++) box('waageRiffel', 0.1, 0.008, 0.022, r, [X - 1.32 + k * 0.22, top + 0.002, z0 + 0.44 + i * 0.22], m.steelDark, [0, (i + k) % 2 ? 0.78 : -0.78, 0], false);
  for (const s of [-1, 1]) { box('waageKante', 0.14, 0.12, L, r, [X + s * 1.62, top + 0.02, zc], m.steelDark); for (let i = 0; i < 5; i++) box('waageWarn', 0.15, 0.125, 0.42, r, [X + s * 1.62, top + 0.021, z0 + 0.3 + i * 0.95], m.yellow, null, false); }
  { const q = prism('waageRampe', [[0, top - 0.03], [0, -0.2], [SCALE.ramp, -0.2], [SCALE.ramp, -0.06]], 2.9, r, [X, 0, z1], m.concrete, [0, -Math.PI / 2, 0]); if (q) q.receiveShadows = true; }
  // railing on the side of the board
  const gx = X - 1.62; for (const z of [z0 + 0.15, zc, z1 - 0.15]) cyl('waageGel', 0.06, 0.06, 1.05, r, [gx, top + 0.55, z], m.yellow, null, 10); for (const y of [0.55, 1.05]) cyl('waageGel', 0.05, 0.05, L - 0.24, r, [gx, top + y, zc], m.yellow, [Math.PI / 2, 0, 0], 10);
  // display on a mast at the far corner, away from the board, turned towards whoever stands on the scale
  const mx = X + 1.62, mz = z0 + 0.12, d = new BABYLON.TransformNode('waageAnzeige', scene); d.parent = r; d.position.set(mx - 0.3, 2.1, mz + 0.05); d.rotation.set(-0.05, -0.3, 0);
  box('waageMast', 0.18, 2.3, 0.18, r, [mx, 1.15, mz], m.steelDark); cyl('waageLampe', 0.16, 0.16, 0.1, r, [mx, 2.6, mz], m.orange, null, 14); box('waageMast2', 0.1, 0.3, 0.1, r, [mx, 2.4, mz], m.steelDark);
  box('waageKasten', 1.26, 0.71, 0.16, d, [0, 0, 0], m.steelDark); box('waageBlende', 1.32, 0.04, 0.26, d, [0, 0.375, 0.05], m.orange); plane('waageBild', 1.1, 0.55, d, [0, 0, 0.083], scrMat, [0, Math.PI, 0]);
}
// solid parts [x0, x1, z0, z1, top]: railing and mast
export const SCALE_SOLIDS = [[SCALE.x - 1.68, SCALE.x - 1.56, SCALE.z0, SCALE.z1, 1.3], [SCALE.x + 1.5, SCALE.x + 1.74, SCALE.z0, SCALE.z0 + 0.24, 2.6]];
const toW = (lx, lz) => { const L = LAYOUT.buyer, c = Math.cos(L.rot), s = Math.sin(L.rot); return [L.x + lx * c + lz * s, L.z - lx * s + lz * c]; };
let floors = null;
// walkable slabs (world); y0 = height of the hall's ground
export function scaleFloors(y0) {
  if (floors && floors.y0 === y0) return floors; const S = SCALE, yaw = LAYOUT.buyer.rot, F = (z, hz, hx, y) => { const [x, zz] = toW(S.x, z); return { x, y: y0 + y, z: zz, yaw, half: hx, halfZ: hz }; };
  floors = [F((S.z0 + S.z1) / 2, (S.z1 - S.z0) / 2, S.half, S.top)]; for (let i = 0; i < N; i++) floors.push(F(S.z1 + S.ramp * (i + 0.5) / N, S.ramp / N / 2 + 0.01, 1.45, (S.top - 0.03) + (-0.06 - S.top + 0.03) * (i + 0.5) / N));
  { const L = LAYOUT.buyer; floors.push({ x: L.x, y: y0 + 0.15, z: L.z, yaw, half: 6.1, halfZ: 7.1 }); } // floor of the open hall
  for (const q of SHAFTS) { const [x, z] = toW(q.x, q.z); floors.push({ x, y: y0 + SHAFT.top + 0.03, z, yaw, half: SHAFT.out }); } // grate of the Annahme
  { const [x, z] = toW(SHAFT.x, 7.36); floors.push({ x, y: y0 + SHAFT.top + 0.03, z, yaw, half: 0.85, halfZ: 0.28 }); } // lid between hall and ground (0.5.289)
  floors.y0 = y0; return floors;
}
export const nearScale = (x, z) => Math.hypot(x - LAYOUT.buyerScale.x, z - LAYOUT.buyerScale.z) < 9 || Math.hypot(x - LAYOUT.buyer.x, z - LAYOUT.buyer.z) < 11;
// no grass on (and just beside) deck and ramp
export function onScale(x, z, margin = 0.45) { const L = LAYOUT.buyer, c = Math.cos(L.rot), s = Math.sin(L.rot), dx = x - L.x, dz = z - L.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return (Math.abs(lx) < 6.6 && Math.abs(lz) < 7.5) || SHAFTS.some((q) => Math.abs(lx - q.x) < SHAFT.out + margin && Math.abs(lz - q.z) < SHAFT.out + margin) || Math.abs(lx - SCALE.x) < SCALE.half + margin && lz > SCALE.z0 - margin && lz < SCALE.z1 + SCALE.ramp + margin; }
