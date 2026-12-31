// Mine railway in the look of the excavator: ore cart, battery locomotive and ballasted track.
// Root frame of a vehicle: y = 0.05 above the track ground, rail top at y = 0.15, +z = front. Gauge (rail centres ±0.38),
// wheel positions (±0.45), coupling distance (1.85) and outer size are those of the old models, so saves and the silo keep working.
import { TUB } from '../game/kippen.js';
import { Kippmulde, tubLoadShape, shownShare } from './mulde.js';
import { showLoad } from './ladung.js';
import { cutStone } from './schuttform.js';
import { isBar, barMat, meshOf, ingots, tubBars } from './barren.js';
import { collector } from './bahnkit.js';
import { emit, id, SIDE, ALONG, rotX } from './becher.js';
import { rotZ, UP } from './belt.js';
import { pbr } from './materials.js';
import { onGrate } from '../game/gleisannahme.js';
import { wear } from './wear.js';
import { addCaster } from './geo.js';
import { pieceLen, pointAt } from '../game/rails.js';
import { markOf } from './brocken.js';
import { isGem, under } from './haufenform.js';

const PI = Math.PI, TAU = 2 * PI;
const rnd = (i, k = 0) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const WHEEL = { r: 0.17, y: 0.32, z: 0.45, x: 0.38 };

function kit(ghost) {
  const G = collector(!!ghost), K = { G, ghost };
  K.box = (mat, w, h, d, x, y, z, c = 0.008, r = null) => G.box(mat, w, h, d, x, y, z, id, c, r);
  K.cyl = (mat, d, l, x, y, z, seg = 12, R = null) => G.cyl(mat, d, l, x, y, z, id, seg, R);
  K.boltX = (x, y, z, s = 0.03, mat = 'tread') => ghost || G.cyl(mat, s, 0.022, x, y, z, id, 6);
  K.boltY = (x, y, z, s = 0.03, mat = 'tread') => ghost || G.cyl(mat, s, 0.022, x, y, z, id, 6, UP);
  K.boltZ = (x, y, z, s = 0.03, mat = 'tread') => ghost || G.cyl(mat, s, 0.022, x, y, z, id, 6, ALONG);
  K.haz = (pts, n, u) => { const [a, b, c, d] = pts, at = (p, q, t) => p.map((v, i) => v + (q[i] - v) * Math.max(0, Math.min(1, t))), N = Math.max(2, Math.round(u * 2)) * 2, sk = 0.9 / N;
    for (let i = -1; i <= N; i++) { const t0 = i / N, t1 = (i + 1) / N; G.face(i & 1 ? 'dark' : 'paint', [at(a, b, t0), at(a, b, t1), at(d, c, t1 + sk), at(d, c, t0 + sk)], n, id); } };
  return K;
}
const finishVehicle = (scene, K, type, ghost) => {
  const root = new BABYLON.TransformNode('pl_' + type, scene);
  for (const m of emit(scene, K.G, root, ghost, type + '_')) if (!ghost && (m.name.endsWith('lack') || m.name.endsWith('eisen'))) addCaster(m);
  return root;
};

// ---------------------------------------------------------------- wheelsets: one mesh, two thin instances, turned by the distance driven
function wheelsetGeo(K) {
  const { cyl, box } = K, W = WHEEL;
  cyl('dark', 0.055, 2 * W.x + 0.14, 0, 0, 0, 10);
  for (const s of [-1, 1]) {
    cyl('tread', 2 * W.r, 0.072, s * W.x, 0, 0, 24);
    cyl('dark', 2 * W.r + 0.06, 0.018, s * (W.x - 0.045), 0, 0, 24); // flange inside the rail
    cyl('rust', 2 * W.r - 0.055, 0.008, s * (W.x + 0.039), 0, 0, 20);
    cyl('radRot', 2 * W.r - 0.085, 0.012, s * (W.x + 0.042), 0, 0, 20);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; cyl('dark', 0.052, 0.006, s * (W.x + 0.05), Math.cos(a) * 0.078, Math.sin(a) * 0.078, 10); box('radRot', 0.014, 0.085, 0.022, s * (W.x + 0.053), Math.cos(a + TAU / 10) * 0.075, Math.sin(a + TAU / 10) * 0.075, 0.003, rotX(a + TAU / 10)); }
    cyl('dark', 0.085, 0.04, s * (W.x + 0.055), 0, 0, 12); cyl('tread', 0.04, 0.03, s * (W.x + 0.085), 0, 0, 6);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; cyl('tread', 0.014, 0.012, s * (W.x + 0.078), Math.cos(a) * 0.028, Math.sin(a) * 0.028, 6); }
  }
}
function addWheels(scene, root, ghost, zs = 1) {
  const K = kit(ghost); wheelsetGeo(K);
  const meshes = emit(scene, K.G, root, ghost, 'radsatz_');
  let angle = 0;
  const buf = new Float32Array(32);
  const place = () => {
    const c = Math.cos(angle), s = Math.sin(angle);
    [-WHEEL.z * zs, WHEEL.z * zs].forEach((z, i) => buf.set([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, WHEEL.y, z, 1], i * 16));
  };
  place();
  if (ghost) { // previews: plain copies
    for (const m of meshes) { m.position.set(0, WHEEL.y, -WHEEL.z * zs); const b = m.clone(m.name + 'b'); b.parent = root; b.position.set(0, WHEEL.y, WHEEL.z * zs); }
    return () => {};
  }
  for (const m of meshes) { m.thinInstanceSetBuffer('matrix', buf, 16, false); m.dttcCopies = buf; } // (no own shadow: they sit under the body)
  return (dist) => { if (!dist) return; angle = (angle + dist / WHEEL.r) % TAU; place(); for (const m of meshes) m.thinInstanceBufferUpdated('matrix'); };
}

// ---------------------------------------------------------------- under-frame shared by cart and loco
function frame(K, halfLen, paintBeam) {
  const { box, boltX, boltZ, cyl, haz } = K, W = WHEEL;
  for (const s of [-1, 1]) { // two channel beams inside the wheels
    const x = s * 0.27;
    box('frame', 0.022, 0.11, 2 * halfLen, x, 0.445, 0, 0.004); for (const y of [0.392, 0.498]) box('frame', 0.06, 0.014, 2 * halfLen, x - s * 0.02, y, 0, 0.003);
    for (let z = -halfLen + 0.1; z <= halfLen - 0.09; z += (2 * halfLen - 0.2) / 7) boltX(x + s * 0.014, 0.465, z, 0.022);
    for (const z of [-W.z, W.z]) { // axle boxes with cover and four screws
      box('dark', 0.085, 0.12, 0.15, x + s * 0.01, 0.335, z, 0.018); cyl('tread', 0.062, 0.016, x + s * 0.058, W.y, z, 12);
      for (const a of [-0.045, 0.045]) for (const b of [-0.05, 0.05]) boltX(x + s * 0.056, W.y + a, z + b, 0.018);
      box('frame', 0.06, 0.035, 0.24, x, 0.395, z, 0.006); for (const b of [-0.1, 0.1]) boltX(x + s * 0.033, 0.395, z + b, 0.022);
    }
  }
  for (const z of [-0.2, 0.2]) box('frame', 0.56, 0.05, 0.07, 0, 0.44, z, 0.006);
  for (const s of [-1, 1]) { // buffer beam, buffers, coupling (the two halves meet in the middle of the 1.85 m distance)
    const z = s * (halfLen + 0.035);
    box(paintBeam, 0.92, 0.13, 0.07, 0, 0.44, z, 0.012);
    for (const q of [-1, 1]) {
      haz([[q * 0.45, 0.385, z + s * 0.037], [q * 0.19, 0.385, z + s * 0.037], [q * 0.19, 0.495, z + s * 0.037], [q * 0.45, 0.495, z + s * 0.037]], [0, 0, s], 2.2);
      cyl('dark', 0.055, 0.06, q * 0.33, 0.44, z + s * 0.065, 10, ALONG); cyl('tread', 0.11, 0.022, q * 0.33, 0.44, z + s * 0.102, 14, ALONG);
      for (const y of [0.4, 0.48]) boltZ(q * 0.12, y, z + s * 0.04, 0.026);
    }
    const end = 0.925 - Math.abs(z) - 0.02; // drawbar with eye and pin
    box('dark', 0.06, 0.035, end, 0, 0.425, z + s * (end / 2 + 0.03), 0.008);
    for (const q of [-1, 1]) box('dark', 0.022, 0.03, 0.08, q * 0.035, 0.425, s * 0.895, 0.006); box('dark', 0.092, 0.03, 0.022, 0, 0.425, s * 0.925, 0.006);
    cyl('tread', 0.024, 0.11, 0, 0.45, s * 0.885, 8, UP); cyl('tread', 0.042, 0.014, 0, 0.508, s * 0.885, 8, UP);
  }
}

// ---------------------------------------------------------------- ore cart
// inner outline of the tub (half width at a height), used for the walls and for the load
// (its outline TUB: game/kippen.js) as wide and high as the old tub, so it fits everywhere as before
const TUB_Z = 0.64;
export const halfAt = (y) => { if (y <= TUB[0][1]) return 0.02; for (let i = 1; i < TUB.length; i++) if (y <= TUB[i][1]) { const a = TUB[i - 1], b = TUB[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return TUB[TUB.length - 1][0]; };
const outline = [...TUB.slice(1).reverse().map(([x, y]) => [-x, y]), ...TUB];
const normals2 = outline.map((p, i) => { const a = outline[Math.max(0, i - 1)], b = outline[Math.min(outline.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let nx = dy / l, ny = -dx / l; if (nx * p[0] + ny * (p[1] - 0.9) < 0) { nx = -nx; ny = -ny; } return [nx, ny]; });
function tub(K) {
  const { G, box, boltX, boltZ, cyl } = K, T = 0.022;
  const off = (i, d) => [outline[i][0] + normals2[i][0] * d, outline[i][1] + normals2[i][1] * d];
  const skin = (mat, d, z0, z1, flip) => { for (let i = 0; i < outline.length - 1; i++) { const a = off(i, d), b = off(i + 1, d), na = [normals2[i][0] * flip, normals2[i][1] * flip, 0], nb = [normals2[i + 1][0] * flip, normals2[i + 1][1] * flip, 0]; G.face(mat, [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [na, nb, nb, na], id); } };
  skin('paint', T, -TUB_Z, TUB_Z, 1); skin('bucket', 0, -TUB_Z, TUB_Z, -1);
  for (const s of [-1, 1]) { // end walls with a pressed border
    const zi = s * (TUB_Z - T), zo = s * TUB_Z, poly = outline.map(([x, y]) => [x, y]);
    const uv = poly.map(([x, y]) => [x, y]); G.face('paint', poly.map(([x, y]) => [x, y, zo]), [0, 0, s], id, uv); G.face('bucket', poly.map(([x, y]) => [x, y, zi]), [0, 0, -s], id, uv);
    for (let i = 0; i < outline.length - 1; i++) { const a = off(i, T + 0.006), b = off(i + 1, T + 0.006), l = Math.hypot(b[0] - a[0], b[1] - a[1]); box('paint', l + 0.012, 0.048, 0.03, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zo, 0.007, rotZ(Math.atan2(b[1] - a[1], b[0] - a[0]))); boltZ((a[0] + b[0]) / 2 * 0.985, (a[1] + b[1]) / 2 + 0.004, zo + s * 0.018, 0.02, 'paint'); }
    box('paint', 1.055, 0.055, 0.055, 0, 1.035, s * (TUB_Z - 0.008), 0.012);
    for (const x of [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4]) boltZ(x, 1.035, s * (TUB_Z + 0.023), 0.022);
    // rocker stand with pivot pin
    for (const q of [-1, 1]) box('frame', 0.05, 0.36, 0.025, q * 0.1, 0.62, s * (TUB_Z + 0.03), 0.006, rotZ(q * 0.42));
    box('frame', 0.36, 0.045, 0.05, 0, 0.485, s * (TUB_Z + 0.03), 0.008); cyl('dark', 0.11, 0.045, 0, 0.76, s * (TUB_Z + 0.04), 14, ALONG); cyl('tread', 0.055, 0.04, 0, 0.76, s * (TUB_Z + 0.07), 6, ALONG);
    // tipping latch
    box('dark', 0.035, 0.2, 0.02, 0.32, 0.84, s * (TUB_Z + 0.028), 0.005, rotZ(-0.35)); cyl('red', 0.05, 0.035, 0.355, 0.935, s * (TUB_Z + 0.04), 10, ALONG);
  }
  for (const s of [-1, 1]) { // rim angle along the long sides
    box('paint', 0.055, 0.055, 2 * TUB_Z + 0.05, s * 0.518, 1.035, 0, 0.012);
    for (let i = 0; i < 10; i++) boltX(s * 0.55, 1.035, -0.58 + i * 0.129, 0.022, 'paint');
  }
  for (const z of [-0.33, 0.33]) { // two reinforcing bands following the trough, riveted
    for (let i = 0; i < outline.length - 1; i++) { const a = off(i, T + 0.008), b = off(i + 1, T + 0.008), l = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]); box('paint', l + 0.014, 0.018, 0.07, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, 0.004, rotZ(an));
      if (!K.ghost) { const n = normals2[i], mx = (a[0] + b[0]) / 2 + n[0] * 0.012, my = (a[1] + b[1]) / 2 + n[1] * 0.012; for (const q of [-0.018, 0.018]) G.cyl('paint', 0.02, 0.012, mx, my, z + q, id, 6, rotZ(Math.atan2(n[1], n[0]))); } }
  }
  for (const z of [-0.45, 0.45]) box('frame', 0.62, 0.05, 0.09, 0, 0.505, z, 0.008); // saddles under the trough
}
// the big cart (0.5.208): the same tub, stretched on a longer wheelbase; the load is stretched with it.
// 0.5.242 (size ratio): big cart shorter and lower, locomotive bigger – both measured against the small cart and a 1.80 m figure
export const BIG_LORE = { sx: 1.1, sy: 1.23, sz: 1.52, wz: 1.52 };
export const BIG_LOK = { sx: 1.1, sy: 1.12, sz: 1.32, wz: 1.32 };
// everything built so far is the body: put it under a stretched node, the wheels stay on the rails
function stretchBody(scene, root, S) {
  const body = new BABYLON.TransformNode('fahrzeug_koerper', scene);
  for (const c of root.getChildren()) if (c !== body) c.parent = body;
  body.parent = root; body.scaling.set(S.sx, S.sy, S.sz); body.position.y = 0.5 * (1 - S.sy);
  return body;
}
export function buildLore(scene, ghost, big = false) {
  const K = kit(ghost);
  frame(K, 0.67, 'frame'); tub(K);
  const root = finishVehicle(scene, K, big ? 'lore_gross' : 'lore', ghost);
  const body = big ? stretchBody(scene, root, BIG_LORE) : root;
  const roll = addWheels(scene, root, ghost, big ? BIG_LORE.wz : 1);
  if (!ghost) {
    const name = big ? 'lore_gross_' : 'lore_', kipp = new Kippmulde(scene, root, body, (tubNode) => { // the two halves, built when it tips for the first time
      const part = (make, parent) => { const Q = kit(false); make(Q); const r = finishVehicle(scene, Q, big ? 'lore_gross' : 'lore', false), M = r.getChildren(); for (const c of M) c.parent = parent; r.dispose(); return M; };
      return { frame: part((Q) => frame(Q, 0.67, 'frame'), body), tub: part(tub, tubNode) };
    }, big ? BIG_LORE.sz : 1); kipp.name = name;
    const load = makeLoad(scene, body); root.metadata = { roll, kipp, load: (l, cap) => load(kipp.busy ? null : l, cap) };
  }
  return root;
}

// ---------------------------------------------------------------- clearing conveyor (0.5.210): plough at the back, cleated belt, chute at the front (+z), motor on the side
export function buildRaeumer(scene, ghost) {
  const K = kit(ghost), { box, cyl, boltY } = K;
  for (const s of [-1, 1]) box('frame', 0.12, 0.09, 2.15, s * 0.42, 0.13, 0.02, 0.01);                       // skids
  box('frame', 0.98, 0.1, 1.8, 0, 0.27, 0.1, 0.01);                                                           // chassis
  for (const s of [-1, 1]) { box('paint', 0.07, 0.42, 1.7, s * 0.5, 0.52, 0.12, 0.012); for (let i = 0; i < 6; i++) boltY(s * 0.5, 0.74, -0.65 + i * 0.28, 0.026); } // side walls
  box('dark', 0.86, 0.045, 1.7, 0, 0.36, 0.12, 0.006);                                                         // belt bed
  for (let i = 0; i < 9; i++) box('tread', 0.8, 0.06, 0.045, 0, 0.41, -0.66 + i * 0.2, 0.006);                 // cleats
  box('paint', 0.9, 0.05, 0.42, 0, 0.3, 1.18, 0.008); box('dark', 0.82, 0.03, 0.36, 0, 0.335, 1.17, 0.006);       // outlet lip
  box('paint', 2.02, 0.4, 0.1, 0, 0.36, -0.98, 0.012);                                                         // wide plough blade
  for (const s of [-1, 1]) { box('paint', 0.1, 0.34, 0.62, s * 0.95, 0.34, -0.7, 0.012); box('frame', 0.06, 0.06, 0.5, s * 0.78, 0.5, -0.78, 0.008); } // wings
  box('frame', 0.9, 0.08, 0.1, 0, 0.62, -0.92, 0.008);                                                         // stiffening bar
  box('paint', 0.34, 0.36, 0.5, 0.74, 0.44, 0.5, 0.012); cyl('dark', 0.16, 0.05, 0.74, 0.65, 0.5, 14); // motor with fan cap
  for (let i = 0; i < 4; i++) box('dark', 0.36, 0.014, 0.4, 0.74, 0.34 + i * 0.07, 0.5, 0.004);
  box('red', 0.1, 0.05, 0.1, -0.6, 0.78, -0.2, 0.01);                                                            // beacon
  return finishVehicle(scene, K, 'raeumer', ghost);
}

// ---------------------------------------------------------------- load: heap surface plus single lumps, its own look per material
const LOOK = { // lump size, number of lumps, surface roughness (m), second colour, share of the second colour
  erde: [0.04, 190, 0.028, '#4a3220', 0.4], lehm: [0.065, 90, 0.022, '#b87a4c', 0.35], sand: [0.016, 70, 0.006, '#d9c794', 0.5], kies: [0.042, 340, 0.012, '#c9c2b4', 0.45],
  feldstein: [0.11, 70, 0.02, '#a8a8a2', 0.4], sandstein: [0.1, 80, 0.02, '#d1a873', 0.4], schiefer: [0.11, 80, 0.015, '#6a707a', 0.35], kohle: [0.085, 140, 0.02, '#3a3c42', 0.3],
};
const ORE = [0.075, 130, 0.022, null, 0.3];
const T = (1 + Math.sqrt(5)) / 2;
const ICO = [[-1, T, 0], [1, T, 0], [-1, -T, 0], [1, -T, 0], [0, -1, T], [0, 1, T], [0, -1, -T], [0, 1, -T], [T, 0, -1], [T, 0, 1], [-T, 0, -1], [-T, 0, 1]].map((v) => v.map((w) => w / Math.hypot(1, T)));
const ICOF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const STONES = [1, 2, 3, 5, 8, 11].map((s) => cutStone(ICO.flat(), s));
// (the cart shows its load like barrows and buckets since 0.5.346, see ladung.js; this older one stays for its tests)  (0.5.294: colours and veins come from brocken.js, the vertex colour carries the shade and the number of the material)
export function loadGeometry(load, f) {
  const names = Object.keys(load).filter((m) => load[m] > 0).sort((a, b) => load[b] - load[a]), total = names.reduce((s, m) => s + load[m], 0) || 1;
  const look = (m) => LOOK[m] || [ORE[0], ORE[1], ORE[2], null, ORE[4]];
  const main = names[0] || 'erde', S = look(main);
  const pos = [], nor = [], col = [], ind = [];
  const tri = (a, b, c, na, nb, nc, k) => { const n = pos.length / 3; pos.push(...a, ...b, ...c); nor.push(...na, ...nb, ...nc); for (let i = 0; i < 3; i++) col.push(k[0], k[1], k[2], k[3]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], t = (u[1] * v[2] - u[2] * v[1]) * na[0] + (u[2] * v[0] - u[0] * v[2]) * na[1] + (u[0] * v[1] - u[1] * v[0]) * na[2];
    ind.push(n, ...(t > 0 ? [n + 2, n + 1] : [n + 1, n + 2])); };
  const pick = (r) => { let s = 0; for (const m of names) { s += load[m] / total; if (r <= s) return m; } return main; };
  const level = 0.57 + f * 0.4, crown = 0.03 + 0.17 * f * f, zmax = TUB_Z - 0.03;
  const height = (u, v) => { const e = (1 - u * u) * (1 - Math.pow(v, 4)), x = u * halfAt(level) * 7, z = v * zmax * 7; // edges stay on the level, so nothing pokes through the walls
    return level + e * (crown + S[2] * (Math.sin(x * 2.3 + z * 1.1) * 0.6 + Math.sin(z * 3.7 - x) * 0.5 + (rnd(Math.round(u * 9) + 20, Math.round(v * 12)) - 0.5))); };
  const nx = 16, nz = 24, P = [], grid = (i, j) => P[j * (nx + 1) + i];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1; P.push([u * (halfAt(level) - 0.006), height(u, v), v * zmax]); }
  const norm = (i, j) => { const a = grid(Math.max(0, i - 1), j), b = grid(Math.min(nx, i + 1), j), c = grid(i, Math.max(0, j - 1)), d = grid(i, Math.min(nz, j + 1)); const sx = (b[1] - a[1]) / (b[0] - a[0] || 1), sz = (d[1] - c[1]) / (d[2] - c[2] || 1), l = Math.hypot(sx, 1, sz); return [-sx / l, 1 / l, -sz / l]; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const m = pick(rnd(i * 3 + 1, j * 5 + 2)), q = 0.62 + rnd(i, j + 40) * 0.25, k = [q, q, q, markOf(under(m))];
    tri(grid(i, j), grid(i + 1, j), grid(i + 1, j + 1), norm(i, j), norm(i + 1, j), norm(i + 1, j + 1), k); tri(grid(i, j), grid(i + 1, j + 1), grid(i, j + 1), norm(i, j), norm(i + 1, j + 1), norm(i, j + 1), k); }
  // lumps: jittered octahedra, flat shaded
  const count = Math.round(S[1] * (0.55 + 0.45 * f));
  for (let n = 0; n < count; n++) {
    const u = rnd(n, 1) * 1.9 - 0.95, v = rnd(n, 2) * 1.9 - 0.95, m = pick(rnd(n, 3)), L = look(m), r = L[0] * (0.45 + rnd(n, 4) * 0.75);
    const cx = u * Math.max(0.02, halfAt(level) - r * 0.8), cz = v * (zmax - r * 0.6), cy = height(u, v) + r * 0.18;
    const q = 0.78 + rnd(n, 6) * 0.45, k = [q, q, q, markOf(m)];
    const yaw = rnd(n, 7) * TAU, tilt = rnd(n, 8) * 1.2 - 0.6, sh = isGem(m) ? [0.6, 0.6, 1.25] : [1, 0.62 + rnd(n, 9) * 0.3, 0.85];   // crystals are long
    const cut = isGem(m) ? null : STONES[n % STONES.length], NV = [];   // broken stones like in the heaps (0.5.331)
    const V = ICO.map((d0, i) => { const j = cut ? 1.08 : 0.78 + rnd(n * 13 + i, 10) * 0.44, d = cut ? cut.pos.slice(i * 3, i * 3 + 3) : d0; if (cut) { let [a, b, c] = cut.nor.slice(i * 3, i * 3 + 3); [b, c] = [b * Math.cos(tilt) - c * Math.sin(tilt), b * Math.sin(tilt) + c * Math.cos(tilt)]; [a, c] = [a * Math.cos(yaw) + c * Math.sin(yaw), -a * Math.sin(yaw) + c * Math.cos(yaw)]; NV.push([a, b, c]); }
      let [x, y, z] = [d[0] * r * sh[0] * j, d[1] * r * sh[1] * j, d[2] * r * sh[2] * j];
      [y, z] = [y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)]; [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
      const lim = Math.max(0.02, halfAt(cy + y) - 0.004); return [Math.max(-lim, Math.min(lim, cx + x)), cy + y, Math.max(-zmax - 0.02, Math.min(zmax + 0.02, cz + z))]; });
    for (const [a, b, c] of ICOF) {
      const A = V[a], B = V[b], C = V[c], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], g = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      let N = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; const l = Math.hypot(...N) || 1; N = N.map((w) => w / l);
      if (N[0] * ((A[0] + B[0] + C[0]) / 3 - cx) + N[1] * ((A[1] + B[1] + C[1]) / 3 - cy) + N[2] * ((A[2] + B[2] + C[2]) / 3 - cz) < 0) N = N.map((w) => -w);
      if (cut) tri(A, B, C, NV[a], NV[b], NV[c], k); else tri(A, B, C, N, N, N, k);
    }
  }
  return { positions: pos, normals: nor, colors: col, indices: ind, top: level + crown };
}
function makeLoad(scene, root) {
  let mesh = null, key = '';
  return (load, cap) => {
    let kg = 0; for (const m in load || {}) kg += load[m];
    const f = Math.min(1, kg / cap), step = Math.round(shownShare(f) * 20), mix = Object.keys(load || {}).filter((m) => load[m] > 0).map((m) => m + Math.round(load[m] / (kg || 1) * 10)).join();
    const next = kg > 0.5 ? step + ':' + mix : '';
    if (next === key) return; key = next;
    if (mesh) { mesh.dispose(); mesh = null; }
    if (!next) return; const top = Object.keys(load).sort((a, b) => load[b] - load[a])[0];
    if (isBar(top)) { mesh = meshOf(scene, 'lumpLoad', ingots(tubBars(step / 20, 0.42, (y) => halfAt(0.58 + y) - 0.03, () => TUB_Z - 0.04).map((v) => ({ ...v, y: v.y + 0.58 })))); mesh.material = barMat(top); mesh.parent = root; return; }
    const m = new BABYLON.Mesh('lumpLoad', scene); m.parent = root; m.receiveShadows = true; m.isPickable = false; showLoad(m, tubLoadShape(), load, shownShare(f)); mesh = m;
  };
}

// ---------------------------------------------------------------- locomotive: open battery loco in the yellow of the excavator
function lokA(K) {
  const { G, box, cyl, boltX, boltY, haz } = K;
  frame(K, 0.69, 'frame');
  box('frame', 0.98, 0.035, 1.42, 0, 0.525, 0, 0.008);
  for (const s of [-1, 1]) { box('paint', 0.025, 0.09, 1.38, s * 0.485, 0.525, 0, 0.006); for (let i = 0; i < 9; i++) boltX(s * 0.502, 0.525, -0.62 + i * 0.155, 0.024); }
  // battery box with chamfered lid, louvres, latches and lifting eyes
  const prof = [[-0.43, 0.54], [0.43, 0.54], [0.43, 0.9], [0.35, 0.98], [-0.35, 0.98], [-0.43, 0.9]];
  G.extrude('paint', prof, () => -0.14, () => 0.68, id);
  box('frame', 0.62, 0.018, 0.72, 0, 0.99, 0.27, 0.006); box('paint', 0.56, 0.02, 0.32, 0, 1.0, 0.07, 0.006); box('paint', 0.56, 0.02, 0.32, 0, 1.0, 0.45, 0.006);
  for (const x of [-0.24, 0.24]) for (const z of [-0.06, 0.2, 0.32, 0.58]) boltY(x, 1.013, z, 0.028);
  for (const z of [0.07, 0.45]) { box('dark', 0.16, 0.022, 0.02, 0, 1.032, z, 0.006); for (const x of [-0.07, 0.07]) box('dark', 0.02, 0.025, 0.02, x, 1.018, z, 0.005); }
  for (const s of [-1, 1]) { box('dark', 0.008, 0.24, 0.46, s * 0.433, 0.73, 0.29, 0.002); for (let i = 0; i < 6; i++) box('paint', 0.022, 0.018, 0.44, s * 0.442, 0.635 + i * 0.038, 0.29, 0.004, rotZ(s * 0.5));
    for (const z of [0.04, 0.54]) for (const y of [0.6, 0.86]) boltX(s * 0.438, y, z, 0.026); for (const z of [-0.06, 0.62]) { box('tread', 0.02, 0.09, 0.035, s * 0.44, 0.9, z, 0.006); boltX(s * 0.455, 0.93, z, 0.02); }
    haz([[s * 0.432, 0.555, -0.13], [s * 0.432, 0.555, 0.67], [s * 0.432, 0.6, 0.67], [s * 0.432, 0.6, -0.13]], [s, 0, 0], 6); }
  // front: two headlamps in housings, grille between, beacon
  for (const x of [-0.27, 0.27]) { cyl('dark', 0.17, 0.09, x, 0.8, 0.715, 18, ALONG); cyl('lamp', 0.12, 0.012, x, 0.8, 0.765, 18, ALONG); cyl('tread', 0.145, 0.015, x, 0.8, 0.752, 18, ALONG); cyl('lamp', 0.11, 0.012, x, 0.8, 0.763, 18, ALONG); box('dark', 0.2, 0.02, 0.07, x, 0.895, 0.72, 0.006); }
  for (let i = 0; i < 5; i++) box('dark', 0.24, 0.022, 0.016, 0, 0.66 + i * 0.045, 0.687, 0.004);
  cyl('dark', 0.11, 0.03, -0.3, 1.0, 0.6, 14, UP); cyl('amber', 0.085, 0.08, -0.3, 1.055, 0.6, 14, UP); cyl('dark', 0.095, 0.016, -0.3, 1.103, 0.6, 14, UP);
  // driver's stand: back wall, side panels, four posts and a protective roof
  box('paint', 0.92, 0.46, 0.035, 0, 0.77, -0.69, 0.012);
  for (const s of [-1, 1]) { G.extrude('paint', [[-0.7, 0.54], [-0.3, 0.54], [-0.3, 0.72], [-0.48, 0.92], [-0.7, 0.92]], () => s * 0.44 - 0.018, () => s * 0.44 + 0.018, SIDE);
    for (const z of [-0.66, -0.55, -0.44]) boltX(s * 0.462, 0.6, z, 0.026);
    box('frame', 0.045, 0.82, 0.045, s * 0.44, 0.94, -0.68, 0.01); box('frame', 0.045, 0.82, 0.045, s * 0.44, 0.94, -0.17, 0.01);
    box('frame', 0.04, 0.04, 0.55, s * 0.44, 1.325, -0.425, 0.008); cyl('rail', 0.028, 0.5, s * 0.44, 0.96, -0.42, 8, ALONG);
    cyl('lampRed', 0.07, 0.014, s * 0.34, 0.88, -0.713, 12, ALONG); cyl('dark', 0.095, 0.01, s * 0.34, 0.88, -0.709, 12, ALONG); }
  box('paint', 1.02, 0.035, 0.66, 0, 1.365, -0.43, 0.012); for (const x of [-0.3, -0.1, 0.1, 0.3]) box('paint', 0.05, 0.014, 0.6, x, 1.388, -0.43, 0.004); for (const x of [-0.46, 0.46]) for (const z of [-0.72, -0.14]) boltY(x, 1.388, z, 0.028);
  box('dark', 0.22, 0.05, 0.3, -0.18, 0.66, -0.47, 0.015); box('dark', 0.22, 0.05, 0.26, -0.18, 0.7, -0.47, 0.018); box('dark', 0.22, 0.24, 0.05, -0.18, 0.86, -0.63, 0.02); cyl('tread', 0.05, 0.12, -0.18, 0.59, -0.47, 10, UP);
  box('grey', 0.34, 0.26, 0.1, 0.2, 0.83, -0.2, 0.015); cyl('screen', 0.09, 0.012, 0.14, 0.87, -0.256, 14, ALONG); cyl('lampRed', 0.03, 0.02, 0.26, 0.9, -0.256, 8, ALONG); cyl('amber', 0.03, 0.02, 0.26, 0.84, -0.256, 8, ALONG);
  cyl('tread', 0.022, 0.26, 0.3, 0.75, -0.4, 8, rotZ(PI / 2)); cyl('red', 0.055, 0.05, 0.3, 0.9, -0.4, 10, UP);
}
export function buildLok(scene, ghost) {
  const K = kit(ghost); lokA(K);
  const root = finishVehicle(scene, K, 'lok', ghost);
  stretchBody(scene, root, BIG_LOK);
  const roll = addWheels(scene, root, ghost, BIG_LOK.wz);
  if (!ghost) root.metadata = { roll };
  return root;
}

// ---------------------------------------------------------------- track: ballast, wooden sleepers, base plates with screws, profiled rails, fishplates
let mats = null;
function trackMats(scene) {
  if (mats && mats.scene === scene) return mats;
  const stein = pbr('bahnBett', { color: '#ffffff', roughness: 0.96 }); // ballast and sleepers share it (colours in the mesh)
  wear(stein, 'wood');
  // rails: dull, worn steel. A thin bright strip that mirrors the sun flashes white with every step (0.5.341)
  const eisen = pbr('bahnEisen', { color: '#ffffff', metallic: 0.15, roughness: 0.8 }); eisen.specularIntensity = 0.3; eisen.environmentIntensity = 0.7; wear(eisen, { chip: 0, rust: 0.25, dirt: 0.6, dust: 0.7, dent: 0, scale: 0.9 });
  return (mats = { scene, eisen, stein });
}
const RAILPROF = [[-0.048, 0.104], [0.048, 0.104], [0.048, 0.114], [0.013, 0.122], [0.012, 0.166], [0.033, 0.173], [0.033, 0.196], [0.026, 0.2], [-0.026, 0.2], [-0.033, 0.196], [-0.033, 0.173], [-0.012, 0.166], [-0.013, 0.122], [-0.048, 0.114]];
const frameAt = (p, s, side = 0) => { const P = pointAt(p, s), c = Math.cos(P.yaw), sn = Math.sin(P.yaw), ox = P.x + side * c, oz = P.z - side * sn;
  return (q, k) => [k * ox + q[0] * c + q[2] * sn, k * P.y + q[1], k * oz - q[0] * sn + q[2] * c]; };
function trackStones(G, p, seed) {
  if (onGrate(p) || p.st) return;
  const L = pieceLen(p);
  for (let i = 0, N = Math.round(L * 60); i < N; i++) { const side = rnd(i, seed + 20) < 0.5 ? -1 : 1, r = 0.018 + rnd(i, seed + 21) * 0.03; // stones spilling over the edge
    const F = frameAt(p, rnd(i, seed + 22) * L, side * (0.68 + rnd(i, seed + 23) ** 2 * 0.17)), a = rnd(i, seed + 24) * TAU, V = [0, 1, 2, 3].map((k) => [Math.cos(a + k * PI / 2) * r, -0.004, Math.sin(a + k * PI / 2) * r * 0.8]), top = [0, r * 0.9, 0];
    for (let k = 0; k < 4; k++) { const A = V[k], B = V[(k + 1) % 4], m = [A[0] + B[0], r, A[2] + B[2]], l = Math.hypot(...m) || 1; G.face(rnd(i, seed + 25) < 0.5 ? 'schotter' : 'schotterDunkel', [A, B, top], m.map((w) => w / l), F); } }
  for (let i = 0, N = Math.round(L * 150); i < N; i++) { // loose stones
    const s = rnd(i, seed) * L, x = (rnd(i, seed + 1) * 2 - 1) * 0.73, r = 0.014 + rnd(i, seed + 2) * 0.026, y = (Math.abs(x) > 0.6 ? 0.042 - (Math.abs(x) - 0.6) * 0.38 : 0.042) + r * 0.25;
    const F = frameAt(p, s, x), tone = ['schotter', 'schotterHell', 'schotterDunkel'][Math.floor(rnd(i, seed + 3) * 3)], a = rnd(i, seed + 4) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const V = [[r, 0, 0], [0, 0, r * 0.8], [-r * 0.9, 0, 0], [0, 0, -r], [0, r * (0.5 + rnd(i, seed + 5) * 0.4), 0]].map((v) => [v[0] * ca + v[2] * sa, y + v[1], -v[0] * sa + v[2] * ca]);
    for (let k = 0; k < 4; k++) { const A = V[k], B = V[(k + 1) % 4], C = V[4], m = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3 - y + 0.012, (A[2] + B[2] + C[2]) / 3], l = Math.hypot(...m) || 1; G.face(tone, [A, B, C], [m[0] / l, m[1] / l, m[2] / l], F); }
  }
}
// raised track: two steel girders below the sleepers, planks to walk on, stands down to the ground
function trackDeck(G, p, L, n, stands) {
  for (const x of [-0.38, 0.38]) { G.sweep('frame', [[x - 0.06, -0.2], [x + 0.06, -0.2], [x + 0.06, -0.18], [x + 0.015, -0.18], [x + 0.015, 0.01], [x + 0.06, 0.01], [x + 0.06, 0.03], [x - 0.06, 0.03], [x - 0.06, 0.01], [x - 0.015, 0.01], [x - 0.015, -0.18], [x - 0.06, -0.18]], (t) => frameAt(p, L * t), n); }
  for (const x of [-0.17, 0, 0.17]) G.sweep(x ? 'holz' : 'holzAlt', [[x - 0.078, 0.106], [x + 0.078, 0.106], [x + 0.078, 0.13], [x - 0.078, 0.13]], (t) => frameAt(p, L * t), n);
  for (const q of stands) { const c = Math.cos(q.yaw), sn = Math.sin(q.yaw), F = (v, k) => [k * q.x + v[0] * c + v[2] * sn, k * q.top + v[1], k * q.z - v[0] * sn + v[2] * c], H = q.len, w = 0.42, foot = Math.min(0.5, H * 0.1), pair = H > 5 ? [-0.5, 0.5] : [0]; // (H = from the ground to the underside)
    for (const z of pair) { G.box('frame', 1.1, 0.12, 0.14, 0, -0.02, z, F, 0.01);
      for (const s of [-1, 1]) { const a = Math.atan2(foot, H), l = Math.hypot(foot, H) + 0.06; G.box('frame', 0.1, l, 0.1, s * (w + foot / 2), -H / 2, z, F, 0.012, (v) => [v[0] * Math.cos(a) - s * v[1] * Math.sin(a), s * v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]]); G.box('schotterHell', 0.34, 0.16, 0.34, s * (w + foot), -H + 0.02, z, F, 0.02); }
      if (H > 1) { const m = Math.max(1, Math.round((H - 0.4) / 1.5)), g = (H - 0.35) / m, half = (y) => w + foot * -y / H; for (let k = 0; k < m; k++) { const y0 = -0.12 - k * g, y1 = y0 - g, a0 = half(y0), a1 = half(y1), f = k % 2 ? 1 : -1, dx = a0 + a1, l = Math.hypot(dx, g), b = Math.atan2(g, dx) * f, C = Math.cos(b), S = Math.sin(b); G.box('frame', 2 * a1, 0.06, 0.06, 0, y1, z, F, 0.008); G.box('frame', l, 0.05, 0.035, 0, (y0 + y1) / 2, z, F, 0.006, (v) => [v[0] * C - v[1] * S, v[0] * S + v[1] * C, v[2]]); } } }
    if (pair.length > 1) { const m = Math.round(H / 2.4); for (let k = 0; k <= m; k++) for (const s of [-1, 1]) { const y = -0.25 - (H - 0.6) * k / m; G.box('frame', 0.05, 0.05, 1.0, s * (w + foot * -y / H), y, 0, F, 0.008); } } }
}
// skip = [a, b]: no sleepers on the first a and the last b metres (there lie those of the main track at a switch)
function trackPiece(G, p, seed, ghost, stands = null, skip = [0, 0]) {
  const L = pieceLen(p), curve = p.t !== 'gleis', n = curve ? Math.max(6, Math.ceil(L / 0.22)) : Math.max(1, Math.ceil(L / 1));
  const bare = onGrate(p); // on the grate of a drop pit: only the rails, no stones hang in the shaft (0.5.342)
  // ballast bed
  if (p.st && !ghost) trackDeck(G, p, L, n, stands || []); // on stands: steel instead of ballast (0.5.343)
  else if (!bare) G.sweep('stein', [[-0.73, -0.02], [-0.6, 0.042], [0.6, 0.042], [0.73, -0.02]], (t) => frameAt(p, L * t), n);
  // sleepers every 0.5 m with base plates and coach screws
  if (!bare) for (let s = 0.25, i = 0; s < L; s += 0.5, i++) {
    if (s < skip[0] || s > L - skip[1]) continue;
    const F = frameAt(p, s), wob = (rnd(i, seed + 7) - 0.5) * 0.035, len = 1.16 + (rnd(i, seed + 8) - 0.5) * 0.07;
    G.box(rnd(i, seed + 9) < 0.5 ? 'holz' : 'holzAlt', len, 0.074, 0.17, (rnd(i, seed + 10) - 0.5) * 0.02, 0.067, 0, F, 0.012, (q) => [q[0] * Math.cos(wob) + q[2] * Math.sin(wob), q[1], -q[0] * Math.sin(wob) + q[2] * Math.cos(wob)]);
    if (ghost) continue;
    for (const side of [-0.38, 0.38]) { G.box('rust', 0.17, 0.012, 0.135, side, 0.108, 0, F, 0.003);
      for (const x of [-0.062, 0.062]) for (const z of [-0.04, 0.04]) G.cyl('dark', 0.026, 0.026, side + x, 0.126, z, F, 6, UP);
      for (const x of [-0.047, 0.047]) G.box('dark', 0.022, 0.012, 0.1, side + x, 0.12, 0, F, 0.003); }
  }
  for (const side of [-0.38, 0.38]) {
    G.sweep('rust', RAILPROF, (t) => frameAt(p, L * t, side), n);
    G.sweep('lauf', [[-0.024, 0.199], [0.024, 0.199], [0.018, 0.2015], [-0.018, 0.2015]], (t) => frameAt(p, L * t, side), n);
    if (!ghost) for (const e of [1, -1]) { const F = frameAt(p, e > 0 ? 0.065 : L - 0.065, side); // fishplate half at each end
      for (const x of [-0.018, 0.018]) { G.box('dark', 0.012, 0.038, 0.13, x, 0.144, 0, F, 0.003); for (const z of [-0.035, 0.03]) G.cyl('dark', 0.022, 0.018, x * 1.6, 0.144, z, F, 6); /* (had no material of its own until 0.5.340: shiny white) */ } }
  }
}
const seedOf = (p) => Math.abs(Math.round(p.x * 7 + p.z * 13)) % 997;
export function buildTrackMeshes(scene, pieces, ghost, name = 'bahn', more = () => ({})) {
  const G = collector(!!ghost);
  pieces.forEach((p) => { const q = more(p); trackPiece(G, p, seedOf(p), !!ghost, q.stands, q.skip); });
  const solid = G.fam.stein ? G.fam.stein.i.length : 0; // loose stones come after everything else
  if (!ghost) pieces.forEach((p) => trackStones(G, p, seedOf(p)));
  const Mt = ghost ? null : trackMats(scene), out = [];
  for (const k in G.fam) {
    const g = G.fam[k], m = new BABYLON.Mesh(name + '_' + k, scene), v = new BABYLON.VertexData();
    v.positions = g.p; v.normals = g.n; v.uvs = g.u; v.indices = g.i; if (!ghost) v.colors = g.c; v.applyToMesh(m);
    m.material = ghost || Mt[k]; m.receiveShadows = !ghost; m.isPickable = false; if (!ghost && k === 'eisen') addCaster(m);
    if (!ghost && k === 'stein') m.metadata = { solid, all: g.i.length };
    out.push(m);
  }
  return out;
}
export const TRACK = { cell: 24, far: 110, stones: 30 }; // metres: beyond `far` hidden like other buildings, loose stones only within `stones`
// all laid track as two meshes per 24 m square (a few draw calls for the whole railway); only squares that changed are rebuilt
export function makeTrackLayer(scene, onChange = () => {}) {
  const cells = new Map(); // key -> { sig, meshes, x, y, z, r, near }
  let sig = '';
  return { cells, sync(placed, standsAt = () => null, net = null) {
    const list = placed.filter((p) => p.t === 'gleis' || p.t === 'gleis_kurve');
    const of = (p) => `${p.t},${p.x},${p.y},${p.z},${p.yaw},${p.h},${p.len},${p.a},${p.r},${p.st ? (standsAt(p) || []).map((q) => q.s.toFixed(1) + '/' + q.len).join('+') : ''};`;
    const next = list.map(of).join('');
    if (next === sig) return; sig = next;
    const skips = new Map(); for (const sw of (net && net.switches) || []) sw.alts.forEach((q, i) => { if (i === sw.main) return; const p = net.pcs[q.k].p, S = skips.get(p) || [0, 0]; S[q.e] = 1.5; skips.set(p, S); });
    const more = (p) => ({ stands: standsAt(p), skip: skips.get(p) }), ofS = (p) => of(p) + (skips.get(p) || '');
    const by = new Map();
    for (const p of list) { const k = Math.floor(p.x / TRACK.cell) + ':' + Math.floor(p.z / TRACK.cell) + ':' + Math.floor(p.y / 12); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    for (const [k, c] of cells) if (!by.has(k)) { for (const m of c.meshes) m.dispose(); cells.delete(k); }
    for (const [k, ps] of by) {
      const s = ps.map(ofS).join(''), old = cells.get(k);
      if (old && old.sig === s) continue;
      if (old) for (const m of old.meshes) m.dispose();
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const p of ps) for (const q of [pointAt(p, 0), pointAt(p, pieceLen(p) / 2), pointAt(p, pieceLen(p))]) [q.x, q.y, q.z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
      cells.set(k, { sig: s, meshes: buildTrackMeshes(scene, ps, null, 'bahn' + k, more), x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, r: Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 1, near: true });
    }
    onChange();
  }, show(on) { for (const c of cells.values()) for (const m of c.meshes) m.setEnabled(on); }, cull(px, py, pz) {
    for (const c of cells.values()) {
      const d = Math.hypot(c.x - px, c.y - py, c.z - pz) - c.r, vis = d < TRACK.far, near = d < TRACK.stones;
      for (const m of c.meshes) {
        if (m.isEnabled() !== vis) m.setEnabled(vis);
        const md = m.metadata; if (md && md.all && c.near !== near && m.subMeshes) m.subMeshes[0].indexCount = near ? md.all : md.solid;
      }
      c.near = near;
    }
  } };
}
