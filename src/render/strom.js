// Draft: power parts (wind turbine, battery cabinet, junction, generator) in the look of the excavator, belts and railway.
// Footprints, heights and cable points stay as before.
import { UP, rotZ } from './belt.js';
import { emit, id, ALONG, rotX } from './becher.js';
import { kit } from './maschinen.js';
import { FAM } from './srad.js';
import { addCaster } from './geo.js';

const PI = Math.PI, TAU = PI * 2;
const COL = { white: ['lack', '#d9dbd5'], whiteDark: ['lack', '#c3c6c0'], red: ['lack', '#a8321f'], copper: ['blank', '#c07a45'], led: ['glow', '#58e07a'], ledPaint: ['lack', '#58e07a'], wood: ['lack', '#7a5a38'], woodDark: ['lack', '#5c4229'], cableOff: ['lack', '#6e2a22'], zelle: ['lack', '#7d8693'], zelleDark: ['lack', '#5c6470'] };
for (const k in COL) if (!FAM[k]) FAM[k] = COL[k];
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return (q) => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; };

// draw calls: metal and bare steel go into the paint mesh (colours are per vertex), so only paint, lamps and stripes remain
export function fold(G) {
  for (const k of ['eisen', 'blank', 'stein']) { const a = G.fam[k]; if (!a) continue; const b = G.fam.lack || (G.fam.lack = { p: [], n: [], u: [], i: [], c: [] }), off = b.p.length / 3;
    for (const key of ['p', 'n', 'u', 'c']) for (const v of a[key]) b[key].push(v); for (const v of a.i) b.i.push(v + off); delete G.fam[k]; }
  return G;
}
// round tapered tube standing upright (smooth normals)
function taper(G, mat, r0, r1, y0, y1, x = 0, z = 0, seg = 20, yb = 0) {
  const s = (r0 - r1) / (y1 - y0), l = Math.hypot(1, s);
  for (let i = 0; i < seg; i++) { const P = [i, i + 1].map((k) => [Math.sin(k / seg * TAU), Math.cos(k / seg * TAU)]), n = P.map(([a, b]) => [a / l, s / l, b / l]);
    G.face(mat, [[x + P[0][0] * r0, yb + y0, z + P[0][1] * r0], [x + P[1][0] * r0, yb + y0, z + P[1][1] * r0], [x + P[1][0] * r1, yb + y1, z + P[1][1] * r1], [x + P[0][0] * r1, yb + y1, z + P[0][1] * r1]], [n[0], n[1], n[1], n[0]], id); }
}
// straight bar from a to b (square section)
export function bar(G, mat, a, b, t) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map((v) => v / L), ref = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], norm = (v) => v.map((w) => w / Math.hypot(...v)), s = norm(cr(u, ref)), v = norm(cr(s, u));
  const at = (p, i) => { const [k, m] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return [0, 1, 2].map((j) => p[j] + (s[j] * k + v[j] * m) * t / 2); };
  for (let i = 0; i < 4; i++) { const n = [[0, 1], [-1, 0], [0, -1], [1, 0]][i]; G.face(mat, [at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)], [0, 1, 2].map((j) => s[j] * n[0] + v[j] * n[1]), id); }
}
const boltRing = (G, K, r, y, n, s = 0.045, mat = 'steel') => { if (K.G && !K.ghost) for (let i = 0; i < n; i++) { const a = i / n * TAU; G.cyl(mat, s, 0.03, Math.sin(a) * r, y, Math.cos(a) * r, id, 6, UP); } };

// ---------------------------------------------------------------- wind turbine
// one blade pointing up: rounded root, broad shoulder, thin twisted tip (lofted sections), red tip bands
function blade(G, turn) {
  const S = [[0.16, 0.11, 0.09, 0], [0.5, 0.14, 0.08, 0.35], [0.85, 0.42, 0.075, 0.4], [1.6, 0.34, 0.05, 0.24], [2.4, 0.24, 0.035, 0.14], [2.85, 0.18, 0.025, 0.09], [3.1, 0.14, 0.02, 0.07], [3.32, 0.07, 0.01, 0.06]]; // r, chord, thickness, twist
  const ring = ([r, c, t, a]) => [[-0.3 * c, 0], [-0.2 * c, t * 0.5], [0.05 * c, t * 0.55], [0.7 * c, 0.004], [0.05 * c, -t * 0.45], [-0.2 * c, -t * 0.4]].map(([x, z]) => turn([x * Math.cos(a) - z * Math.sin(a), r, x * Math.sin(a) + z * Math.cos(a)]));
  for (let i = 0; i + 1 < S.length; i++) { const A = ring(S[i]), B = ring(S[i + 1]), mat = S[i][0] >= 2.85 ? (S[i][0] >= 3.1 ? 'red' : 'white') : S[i][0] >= 2.4 ? 'red' : 'white';
    for (let k = 0; k < A.length; k++) { const q = [A[k], A[(k + 1) % A.length], B[(k + 1) % B.length], B[k]], e = q[1].map((v, j) => v - q[0][j]), f = q[3].map((v, j) => v - q[0][j]);
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1, mid = turn([0, S[i][0], 0]), out = q[0].map((v, j) => (v + q[1][j]) / 2 - mid[j]);
      n = n.map((v) => v / l); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map((v) => -v); G.face(mat, q, n, id); } }
  const tip = ring(S[S.length - 1]); G.face('red', tip, turn([0, 1, 0]), id);
}
function rotorParts(K) {
  const { G, ghost } = K;
  G.cyl('white', 0.4, 0.16, 0, 0, 0, id, 20, ALONG);
  taperZ(G, 'white', 0.2, 0.15, 0.08, 0.24); taperZ(G, 'white', 0.15, 0.07, 0.24, 0.36); taperZ(G, 'red', 0.07, 0.005, 0.36, 0.43);
  for (let i = 0; i < 3; i++) { const R = rotZ(i * TAU / 3); blade(G, R);
    G.cyl('frame', 0.15, 0.06, ...R([0, 0.2, 0]), id, 14, (q) => R(UP(q)));
    if (!ghost) for (let b = 0; b < 8; b++) { const a = b / 8 * TAU; G.cyl('steel', 0.018, 0.015, ...R([Math.sin(a) * 0.064, 0.232, Math.cos(a) * 0.064]), id, 6, (q) => R(UP(q))); } }
}
function taperZ(G, mat, r0, r1, z0, z1, seg = 18) {
  for (let i = 0; i < seg; i++) { const P = [i, i + 1].map((k) => [Math.cos(k / seg * TAU), Math.sin(k / seg * TAU)]), s = (r0 - r1) / (z1 - z0), l = Math.hypot(1, s), n = P.map(([a, b]) => [a / l, b / l, s / l]);
    G.face(mat, [[P[0][0] * r0, P[0][1] * r0, z0], [P[1][0] * r0, P[1][1] * r0, z0], [P[1][0] * r1, P[1][1] * r1, z1], [P[0][0] * r1, P[0][1] * r1, z1]], [n[0], n[1], n[1], n[0]], id); }
}
function nacelle(K) {
  const { G, box, boltY, ghost } = K;
  // rounded housing: cross-section drawn along z, narrower at the back
  const prof = [[-0.19, 9.15], [0.19, 9.15], [0.28, 9.27], [0.28, 9.53], [0.19, 9.66], [-0.19, 9.66], [-0.28, 9.53], [-0.28, 9.27]];
  G.extrude('white', prof, () => -0.68, () => 0.47, id);
  G.extrude('whiteDark', prof.map(([x, y]) => [x * 0.72, 9.4 + (y - 9.4) * 0.72]), () => -0.82, () => -0.68, id);
  G.cyl('frame', 0.3, 0.06, 0, 9.4, 0.49, id, 18, ALONG);
  if (!ghost) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box('dark', 0.006, 0.02, 0.3, s * 0.283, 9.3 + i * 0.048, -0.38, 0.001);
    for (const s of [-1, 1]) for (const z of [-0.6, -0.15, 0.3]) boltY(s * 0.15, 9.665, z, 0.028); }
  G.cyl('frame', 0.02, 0.36, 0.1, 9.84, -0.55, id, 8, UP); box('dark', 0.16, 0.02, 0.02, 0.1, 10.0, -0.55, 0.003); G.cyl('dark', 0.05, 0.04, 0.02, 10.0, -0.55, id, 10, UP); // wind vane
  G.cyl('lampRed', 0.09, 0.08, -0.08, 9.71, -0.3, id, 12, UP); G.cyl('dark', 0.11, 0.025, -0.08, 9.667, -0.3, id, 12, UP);
}
// switch box at the foot: door with hinges, handle, meter window, lamps and warning stripes
function footBox(K, x, y0, z) {
  const { G, box, bolt, boltZ, haz, ghost } = K, y = y0 + 0.36;
  box('frame', 0.07, 0.42, 0.07, x, y0 - 0.02, z, 0.006);
  box('paint', 0.4, 0.56, 0.24, x, y + 0.06, z, 0.018); box('frame', 0.46, 0.035, 0.3, x, y + 0.36, z, 0.008);
  box('dark', 0.33, 0.47, 0.012, x, y + 0.05, z + 0.122, 0.003); box('paint', 0.31, 0.45, 0.014, x, y + 0.05, z + 0.128, 0.004);
  G.cyl('screen', 0.09, 0.012, x - 0.06, y + 0.18, z + 0.14, id, 16, ALONG); G.cyl('led', 0.028, 0.014, x + 0.06, y + 0.21, z + 0.14, id, 10, ALONG); G.cyl('lampRed', 0.028, 0.014, x + 0.06, y + 0.155, z + 0.14, id, 10, ALONG);
  box('dark', 0.02, 0.1, 0.022, x + 0.11, y + 0.02, z + 0.145, 0.004);
  if (ghost) return;
  haz([[x - 0.14, y - 0.155, z + 0.137], [x + 0.14, y - 0.155, z + 0.137], [x + 0.14, y - 0.09, z + 0.137], [x - 0.14, y - 0.09, z + 0.137]], [0, 0, 1], 1.6);
  for (const a of [-0.13, 0.22]) box('dark', 0.015, 0.06, 0.02, x - 0.162, y + a, z + 0.13, 0.003);
}
function windrad(scene, K, ghost) {
  const { G, box, boltY } = K;
  box('concrete', 1.2, 0.2, 1.2, 0, 0.1, 0, 0.03);
  box('frame', 0.86, 0.05, 0.86, 0, 0.225, 0, 0.008);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { boltY(x * 0.36, 0.265, z * 0.36, 0.07); boltY(x * 0.5, 0.215, z * 0.5, 0.055); }
  { // tubular tower: three flanged sections, door and ladder
    const R = (y) => 0.23 - (y - 0.25) / 8.9 * 0.11;
    taper(G, 'white', R(0.25), R(9.12), 0.25, 9.12);
    for (const y of [0.29, 3.2, 6.2, 9.1]) { G.cyl(y < 1 ? 'frame' : 'whiteDark', R(y) * 2 + 0.09, 0.07, 0, y, 0, id, 22, UP); boltRing(G, K, R(y) + 0.028, y + 0.048, 12, 0.032); }
    if (!ghost) { for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + PI / 4; bar(G, 'frame', [Math.sin(t) * 0.36, 0.26, Math.cos(t) * 0.36], [Math.sin(t) * 0.22, 0.62, Math.cos(t) * 0.22], 0.045); }
      for (const x of [-0.11, 0.11]) bar(G, 'frame', [x, 0.5, -R(0.5) - 0.07], [x, 8.9, -R(8.9) - 0.07], 0.028);
      for (let y = 0.65; y < 8.9; y += 0.3) bar(G, 'frame', [-0.11, y, -R(y) - 0.07], [0.11, y, -R(y) - 0.07], 0.022);
      for (const y of [1.2, 3.6, 6.0, 8.4]) for (const x of [-0.11, 0.11]) bar(G, 'frame', [x, y, -R(y) - 0.07], [x * 0.6, y, -R(y) + 0.02], 0.025); }
  }
  nacelle(K); footBox(K, 0.48, 0.42, 0.12);
  const root = new BABYLON.TransformNode('pl_windrad', scene), rotor = new BABYLON.TransformNode('wRotor', scene);
  for (const m of emit(scene, fold(K.G), root, ghost, 'windrad_')) if (!ghost && m.name.endsWith('lack')) addCaster(m);
  const Rk = kit(ghost); rotorParts(Rk); rotor.parent = root; rotor.position.set(0, 9.4, 0.6);
  for (const m of emit(scene, fold(Rk.G), rotor, ghost, 'rotor_')) if (!ghost) { m.metadata = { keep: true }; addCaster(m); }
  root.metadata = { rotor, cableY: 0.8 };
  return root;
}
// ---------------------------------------------------------------- battery cabinet
function akku(K) {
  const { G, box, boltZ, boltY, bolt, haz, ghost } = K;
  for (const x of [-0.4, 0.4]) box('frame', 0.12, 0.09, 0.66, x, 0.045, 0, 0.012); // skids
  box('frame', 0.98, 0.04, 0.6, 0, 0.11, 0, 0.008);
  box('grey', 0.94, 1.3, 0.54, 0, 0.78, -0.01, 0.025);
  box('frame', 1.04, 0.06, 0.66, 0, 1.47, 0, 0.015);
  for (const x of [-0.48, 0.48]) for (const z of [-0.29, 0.27]) box('paint', 0.06, 1.3, 0.06, x, 0.78, z, 0.012); // corner posts
  for (const s of [-1, 1]) { const x = s * 0.232; // two doors with gap, hinges, handle
    box('dark', 0.45, 1.2, 0.012, x, 0.78, 0.262, 0.003); box('paint', 0.43, 1.18, 0.02, x, 0.78, 0.272, 0.006);
    box('dark', 0.022, 0.17, 0.028, s * 0.05, 0.76, 0.298, 0.006);
    if (!ghost) { for (const y of [0.32, 0.78, 1.24]) G.cyl('dark', 0.028, 0.09, s * 0.437, y, 0.285, id, 8, UP);
      for (let i = 0; i < 6; i++) { box('dark', 0.26, 0.018, 0.006, x, 0.29 + i * 0.045, 0.283, 0.001); box('paint', 0.26, 0.008, 0.02, x, 0.305 + i * 0.045, 0.288, 0.002, rotX(0.5)); } } }
  box('dark', 0.34, 0.15, 0.012, -0.23, 1.2, 0.284, 0.004); // charge display
  for (let i = 0; i < 5; i++) box(i < 4 ? 'led' : 'screen', 0.042, 0.09, 0.006, -0.35 + i * 0.06, 1.2, 0.292, 0.001);
  G.cyl('led', 0.04, 0.016, 0.16, 1.22, 0.29, id, 12, ALONG); G.cyl('amber', 0.04, 0.016, 0.24, 1.22, 0.29, id, 12, ALONG);
  if (!ghost) haz([[0.1, 0.98, 0.284], [0.36, 0.98, 0.284], [0.36, 1.06, 0.284], [0.1, 1.06, 0.284]], [0, 0, 1], 1.6);
  for (const s of [-1, 1]) { G.cyl('red', 0.09, 0.07, s * 0.22, 1.535, -0.12, id, 12, UP); G.cyl('copper', 0.045, 0.1, s * 0.22, 1.58, -0.12, id, 10, UP); // terminals
    if (!ghost) for (const y of [0.4, 0.8, 1.2]) for (let i = 0; i < 3; i++) box('dark', 0.006, 0.02, 0.3, s * 0.473, y + i * 0.05, -0.01, 0.001); }
  bar(G, 'black', [-0.22, 1.62, -0.12], [-0.1, 1.68, -0.12], 0.04); bar(G, 'black', [-0.1, 1.68, -0.12], [0.1, 1.68, -0.12], 0.04); bar(G, 'black', [0.1, 1.68, -0.12], [0.22, 1.62, -0.12], 0.04);
  for (const x of [-0.45, 0.45]) for (const z of [-0.26, 0.26]) boltY(x, 1.505, z, 0.035);
}
// ---------------------------------------------------------------- big lead battery (0.5.300): open rack with two tiers of lead cells, copper bars, cabinet with a charge column
const LEAD = { n: 7, dx: 0.232, x0: -0.955, tiers: [0.16, 1.03], col: [0.9, 0.42, 1.12] }; // col: x, foot and height of the charge column
function bleispeicher(K) {
  const { G, box, boltZ, boltY, haz, ghost } = K;
  for (const x of [-0.9, 0, 0.9]) box('frame', 0.14, 0.09, 1.0, x, 0.045, 0, 0.012);
  for (const x of [-1.1, 0.6, 1.1]) for (const z of [-0.45, 0.45]) box('paint', 0.07, 1.86, 0.07, x, 1.0, z, 0.012);
  for (const y of LEAD.tiers) { box('frame', 1.7, 0.05, 0.94, -0.25, y - 0.035, 0, 0.006); for (const z of [-0.45, 0.45]) box('paint', 1.64, 0.07, 0.035, -0.25, y + 0.02, z * 1.02, 0.006); }
  box('frame', 2.34, 0.05, 1.06, 0, 1.955, 0, 0.012); box('paint', 2.2, 0.03, 0.92, 0, 1.99, 0, 0.01);
  for (const s of [-1, 1]) bar(G, 'frame', [-1.08, s < 0 ? 0.2 : 1.85, -0.47], [0.58, s < 0 ? 1.85 : 0.2, -0.47], 0.035); // cross bracing at the back
  bar(G, 'frame', [-1.12, 0.2, -0.42], [-1.12, 1.85, 0.42], 0.035); bar(G, 'frame', [-1.12, 1.85, -0.42], [-1.12, 0.2, 0.42], 0.035);
  LEAD.tiers.forEach((y, k) => { for (let i = 0; i < LEAD.n; i++) for (const z of [0.21, -0.21]) { const x = LEAD.x0 + i * LEAD.dx;
      box('zelle', 0.208, 0.5, 0.38, x, y + 0.255, z, 0.016); box('dark', 0.214, 0.045, 0.386, x, y + 0.52, z, 0.01);
      if (!ghost && z > 0) { for (let q = 0; q < 3; q++) box('zelleDark', 0.02, 0.36, 0.008, x - 0.06 + q * 0.06, y + 0.25, z + 0.192, 0.002); box('white', 0.09, 0.05, 0.004, x, y + 0.44, z + 0.192, 0.001); }
      for (const [dz, c] of [[0.1, i % 2 ? 'red' : 'black'], [-0.1, i % 2 ? 'black' : 'red']]) { G.cyl(c, 0.05, 0.035, x, y + 0.555, z + dz, id, 10, UP); if (!ghost) G.cyl('copper', 0.024, 0.05, x, y + 0.585, z + dz, id, 8, UP); }
      if (i < LEAD.n - 1) box('copper', LEAD.dx + 0.03, 0.014, 0.034, x + LEAD.dx / 2, y + 0.59, z + (i % 2 ? 0.1 : -0.1), 0.003); // from cell to cell, plus to minus
    }
    bar(G, 'black', [0.44, y + 0.59, 0.21], [0.64, y + 0.66, 0.1], 0.045); bar(G, 'black', [0.44, y + 0.59, -0.21], [0.64, y + 0.66, -0.1], 0.045); void k; });
  // cabinet: converter, charge column, meters
  box('paint', 0.45, 1.72, 0.84, 0.86, 1.03, -0.01, 0.025); box('dark', 0.4, 1.62, 0.012, 0.86, 1.03, 0.412, 0.004); box('grey', 0.38, 1.6, 0.02, 0.86, 1.03, 0.42, 0.006);
  const [cx, cy, ch] = LEAD.col, f = 0.433; box('black', 0.15, ch + 0.05, 0.012, cx, cy + ch / 2, f, 0.004);
  if (!ghost) { for (let i = 0; i <= 10; i++) box('white', i % 5 ? 0.02 : 0.035, 0.007, 0.004, cx - 0.098, cy + ch * i / 10, f, 0.001);
    for (const y of [1.62, 1.72]) box('dark', 0.3, 0.05, 0.01, 0.86, y + 0.03, f, 0.002);
    G.cyl('chrome', 0.1, 0.014, 0.735, 1.42, f, id, 16, ALONG); box('red', 0.006, 0.04, 0.004, 0.735, 1.43, f + 0.01, 0.001, rotZ(-0.6)); G.cyl('chrome', 0.1, 0.014, 0.735, 1.28, f, id, 16, ALONG); box('red', 0.006, 0.04, 0.004, 0.735, 1.29, f + 0.01, 0.001, rotZ(0.5));
    box('dark', 0.022, 0.17, 0.028, 0.705, 0.95, f + 0.012, 0.006); haz([[0.69, 0.3, f], [1.03, 0.3, f], [1.03, 0.37, f], [0.69, 0.37, f]], [0, 0, 1], 2);
    for (let i = 0; i < 7; i++) box('dark', 0.006, 0.02, 0.5, 1.088, 0.45 + i * 0.055, 0, 0.001); for (const x of [0.69, 1.03]) for (const y of [0.26, 1.8]) boltZ(x, y, f, 0.025); for (const x of [-1.08, 1.08]) for (const z of [-0.44, 0.44]) boltY(x, 2.0, z, 0.04); }
  G.cyl('red', 0.12, 0.06, 0.78, 2.03, -0.15, id, 14, UP); G.cyl('black', 0.12, 0.06, 0.98, 2.03, -0.15, id, 14, UP);
}
// the lit part of the charge column: a mesh of its own that grows with the charge
function chargeColumn(scene, root) {
  const [cx, cy, ch] = LEAD.col, K = kit(false); K.G.box('led', 0.1, 1, 0.01, 0, 0.5, 0, id, 0);
  const n = new BABYLON.TransformNode('blCharge', scene), list = emit(scene, K.G, n, null, 'blCharge_'); n.parent = root; n.position.set(cx, cy, 0.443); for (const m of list) { m.metadata = { keep: true }; m.receiveShadows = false; }
  let last = -1; return (f) => { if (Math.abs(f - last) < 0.004 && (f > 0.004) === (last > 0.004)) return; last = f; n.setEnabled(f > 0.004); n.scaling.y = Math.max(0.01, ch * f); };
}
// ---------------------------------------------------------------- junction box on a post
// wooden pole; `at` moves it into place. The crossarms are separate (they turn with the lines, see render/kabel.js).
export function pole(G, at, H = 4.25) {
  taper(G, 'wood', 0.12, 0.085, 0, H + 0.12, at([0, 0, 0])[0], at([0, 0, 0])[2], 10, at([0, 0, 0])[1]);
  G.box('frame', 0.27, 0.06, 0.27, ...at([0, 0.45, 0]), id, 0.008);
}
// crossarm with two insulators; p = {x, y (wire height), z, ux, uz (direction of the arm)}
export function arm(G, p) {
  const at = (u, y) => [p.x + p.ux * u, p.y + y, p.z + p.uz * u];
  bar(G, 'woodDark', at(-0.43, -0.09), at(0.43, -0.09), 0.09);
  for (const u of [-0.34, 0.34]) { bar(G, 'dark', at(u, -0.06), at(u, -0.01), 0.03); bar(G, 'whiteDark', at(u, -0.025), at(u, 0.025), 0.065); }
  for (const u of [-0.3, 0.3]) bar(G, 'woodDark', at(u, -0.11), at(u * 0.25, -0.36), 0.035);
}
function verteiler(K, mounted) {
  const { G, box, ghost } = K, low = !mounted, d = mounted ? 0 : -0.6; // on the ground the box sits 60 cm lower (0.5.229), on a pole in front of it
  if (low) { box('concrete', 0.4, 0.07, 0.4, 0, 0.035, 0, 0.015); G.cyl('frame', 0.09, 0.4, 0, 0.25, 0, id, 12, UP); }
  box('paint', 0.34, 0.42, 0.16, 0, 1.1 + d, (mounted ? 0.19 : 0), 0.018);
  const f = mounted ? 0.19 + 0.085 : 0.085;
  box('frame', 0.4, 0.03, 0.22, 0, 1.325 + d, (mounted ? 0.19 : 0), 0.008);
  box('dark', 0.28, 0.36, 0.01, 0, 1.095 + d, f, 0.003); box('paint', 0.265, 0.345, 0.012, 0, 1.095 + d, f + 0.006, 0.004);
  box('dark', 0.015, 0.06, 0.02, 0.085, 1.09 + d, f + 0.02, 0.003);
  G.cyl('ledPaint', 0.035, 0.012, -0.075, 1.21 + d, f + 0.016, id, 10, ALONG);
  if (!ghost) { K.haz([[-0.11, 0.945 + d, f + 0.014], [0.11, 0.945 + d, f + 0.014], [0.11, 1.0 + d, f + 0.014], [-0.11, 1.0 + d, f + 0.014]], [0, 0, 1], 1.2);
    for (const x of [-0.09, 0, 0.09]) G.cyl('dark', 0.045, 0.08, x, 0.85 + d, f - 0.08, id, 10, UP); }
}
// ---------------------------------------------------------------- coal generator
// 0.5.302: the coal bunker stands at belt height and has a mouth on each of its four sides, because a belt with coal may come from anywhere;
// engine, alternator, exhaust and panel sit on top of it.
function generator(K) {
  const { G, box, bolt, boltY, boltZ, haz, motor, ghost } = K;
  for (const z of [-0.3, 0.3]) box('frame', 1.2, 0.09, 0.09, 0, 0.045, z, 0.012); for (const x of [-0.56, 0, 0.56]) box('frame', 0.08, 0.06, 0.66, x, 0.075, 0, 0.008); // skid
  // bunker: sloping bottom, corner posts, sill and lintel round four mouths with rubber flaps (0.42 … 0.72 m, a belt lies at 0.5 m)
  K.funnel('paint', [0.57, 0.38, 0.4], [0.3, 0.2, 0.13], 0, 'dark');
  for (const x of [-0.55, 0.55]) for (const z of [-0.36, 0.36]) box('frame', 0.07, 0.72, 0.07, x, 0.45, z, 0.01);
  box('paint', 1.18, 0.12, 0.8, 0, 0.8, 0, 0.02); box('frame', 1.2, 0.03, 0.82, 0, 0.87, 0, 0.008);
  for (const s of [-1, 1]) { box('paint', 1.16, 0.05, 0.04, 0, 0.415, s * 0.385, 0.008); box('paint', 0.04, 0.05, 0.78, s * 0.575, 0.415, 0, 0.008);
    for (const q of [-1, 1]) box('paint', 0.2, 0.31, 0.03, q * 0.45, 0.585, s * 0.38, 0.006);
    box('black', 0.7, 0.3, 0.01, 0, 0.585, s * 0.355, 0.002); box('black', 0.01, 0.3, 0.66, s * 0.545, 0.585, 0, 0.002);
    if (!ghost) { for (let i = 0; i < 7; i++) box('dark', 0.088, 0.2, 0.008, -0.3 + i * 0.1, 0.63, s * 0.366, 0.002); for (let i = 0; i < 6; i++) box('dark', 0.008, 0.2, 0.09, s * 0.556, 0.63, -0.25 + i * 0.1, 0.002);
      for (const x of [-0.5, -0.4, 0.4, 0.5]) for (const y of [0.47, 0.7]) boltZ(x, y, s * 0.398, 0.025); for (const z of [-0.3, 0, 0.3]) bolt(s * 0.592, 0.8, z, 0.025); } }
  if (!ghost) for (const s of [-1, 1]) haz(s > 0 ? [[-0.56, 0.765, 0.4015], [0.56, 0.765, 0.4015], [0.56, 0.82, 0.4015], [-0.56, 0.82, 0.4015]] : [[0.56, 0.765, -0.4015], [-0.56, 0.765, -0.4015], [-0.56, 0.82, -0.4015], [0.56, 0.82, -0.4015]], [0, 0, s], 6);
  // engine block with cylinder head, ribs; alternator; lid for filling by hand
  box('motor', 0.42, 0.26, 0.34, -0.3, 1.01, -0.02, 0.03); box('dark', 0.36, 0.04, 0.26, -0.3, 1.155, -0.02, 0.012); box('motor', 0.3, 0.06, 0.2, -0.3, 1.2, -0.02, 0.022);
  if (!ghost) { for (let i = 0; i < 6; i++) box('motor', 0.014, 0.18, 0.37, -0.45 + i * 0.06, 1.01, -0.02, 0.003); for (let i = 0; i < 4; i++) boltY(-0.41 + i * 0.075, 1.235, 0.04, 0.026); }
  motor(0.16, 1.03, -0.02, 0.28, 0.34, 1); box('frame', 0.28, 0.05, 0.24, 0.16, 0.9, -0.02, 0.008); G.cyl('dark', 0.05, 0.12, -0.05, 1.0, -0.02, id, 10);
  box('dark', 0.22, 0.03, 0.34, 0.45, 0.9, -0.14, 0.008); box('grey', 0.19, 0.02, 0.31, 0.45, 0.925, -0.14, 0.006); G.cyl('steel', 0.02, 0.1, 0.45, 0.95, -0.04, id, 8);
  // exhaust with muffler and rain flap
  G.cyl('dark', 0.06, 0.2, -0.47, 1.2, -0.26, id, 10, UP); G.cyl('rust', 0.12, 0.2, -0.47, 1.22, -0.27, id, 14, UP); G.cyl('dark', 0.055, 0.1, -0.47, 1.34, -0.27, id, 10, UP); G.cyl('frame', 0.08, 0.018, -0.47, 1.39, -0.27, id, 10, UP); bar(G, 'dark', [-0.4, 1.12, -0.14], [-0.47, 1.12, -0.26], 0.05);
  // control panel on the front right
  box('frame', 0.05, 0.14, 0.04, 0.42, 0.94, 0.27, 0.006); box('grey', 0.3, 0.24, 0.07, 0.4, 1.09, 0.29, 0.012); box('dark', 0.27, 0.21, 0.008, 0.4, 1.09, 0.328, 0.002);
  for (const x of [0.33, 0.43]) { G.cyl('chrome', 0.07, 0.012, x, 1.12, 0.336, id, 14, ALONG); if (!ghost) box('red', 0.005, 0.028, 0.004, x, 1.13, 0.345, 0.001, rotZ(x > 0.4 ? -0.6 : 0.7)); }
  G.cyl('led', 0.028, 0.012, 0.32, 1.03, 0.336, id, 10, ALONG); G.cyl('lampRed', 0.036, 0.03, 0.48, 1.04, 0.342, id, 10, ALONG);
  if (!ghost) bar(G, 'black', [0.36, 0.97, 0.27], [0.24, 0.95, 0.1], 0.026);
}
export function buildStrom(scene, type, ghost, mounted = false) {
  const K = kit(ghost); K.ghost = !!ghost;
  if (type === 'windrad') return windrad(scene, K, ghost);
  ({ akku, bleispeicher, verteiler, generator, strommast: (k) => { pole(k.G, id); if (ghost) arm(k.G, { x: 0, y: 4.25, z: 0, ux: 1, uz: 0 }); } })[type](K, mounted);
  const root = new BABYLON.TransformNode('pl_' + type, scene);
  for (const m of emit(scene, fold(K.G), root, ghost, type + '_')) if (!ghost && m.name.endsWith('lack') && type !== 'verteiler') addCaster(m);
  root.metadata = { cableY: type === 'generator' ? 0.6 : type === 'akku' ? 1.4 : type === 'bleispeicher' ? 1.7 : type === 'strommast' ? 4.25 : 1.2 };
  if (type === 'bleispeicher' && !ghost) { root.metadata.charge = chargeColumn(scene, root); root.metadata.charge(0); }
  return root;
}
