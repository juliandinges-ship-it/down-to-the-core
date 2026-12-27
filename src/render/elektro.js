// Power tools in the hand (0.5.295): real machines instead of boxes. Tool space: right hand at the origin, the tool runs along -y,
// +z = its top, +x = its right side. The right hand holds the D-handle at the back (along z), the left one a side handle (along x).
// Moving parts hang in nodes of their own; root.metadata.power.step(dt, run) moves them (run = 0 … 1, how much the tool is working).
import { collector as base } from './belt.js';
import { FAM } from './srad.js';
import { id, SIDE } from './becher.js';
import { pbr, M } from './materials.js';
import { addCaster } from './geo.js';

const TAU = Math.PI * 2;
// own colours: painted, bare metal, rubber (vertex colours, three materials for all tools)
const COL = { tGelb: ['tLack', '#d99a18'], tBlau: ['tLack', '#2f6590'], tRot: ['tLack', '#9c2c1c'], tDunkel: ['tLack', '#33383e'], tOrange: ['tLack', '#d8661e'], tSchild: ['tLack', '#c9ccc8'],
  tStahl: ['tMetall', '#a2a8ae'], tHell: ['tMetall', '#d5dade'], tBlank: ['tMetall', '#737a82'], tBlauStahl: ['tMetall', '#56616f'], tGummi: ['tGummi', '#1d1f22'], tSchlitz: ['tGummi', '#0c0d0e'], tGrau: ['tGummi', '#3b3f44'], tGlut: ['tGlut', '#6b5048'] };
for (const k in COL) FAM[k] = COL[k];
let mats = null, owner = null;
function toolMats() {
  const sc = M().steel && M().steel.getScene ? M().steel.getScene() : null; if (mats && owner === sc) return mats; owner = sc;
  mats = { tLack: pbr('tLack', { color: '#ffffff', metallic: 0.1, roughness: 0.42 }), tMetall: pbr('tMetall', { color: '#ffffff', metallic: 0.62, roughness: 0.46 }), tGummi: pbr('tGummi', { color: '#ffffff', roughness: 0.86 }) };
  return mats;
}
function kit() {
  const G = collector(), K = { G };
  K.box = (mat, w, h, d, x, y, z, c = 0.006, r = null) => G.box(mat, w, h, d, x, y, z, id, c, r);
  K.rod = (mat, d, a, b, seg = 12) => { // round bar from a to b
    const v = b.map((q, i) => q - a[i]), l = Math.hypot(...v), n = v.map((q) => q / l), h = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let u = [h[1] * n[2] - h[2] * n[1], h[2] * n[0] - h[0] * n[2], h[0] * n[1] - h[1] * n[0]]; const m = Math.hypot(...u); u = u.map((q) => q / m); const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const at = (i) => { const A = i / seg * TAU, c = Math.cos(A), s = Math.sin(A); return u.map((q, j) => q * c + w[j] * s); };
    for (let i = 0; i < seg; i++) { const p = at(i), q = at(i + 1), P = (o, r) => o.map((e, j) => e + r[j] * d / 2); G.face(mat, [P(a, p), P(b, p), P(b, q), P(a, q)], [p, p, q, q], id); }
    for (const [o, s] of [[a, -1], [b, 1]]) G.face(mat, Array.from({ length: seg }, (_, i) => o.map((e, j) => e + at(i)[j] * d / 2)), n.map((q) => q * s), id);
  };
  // bent bar through several points
  K.pipe = (mat, d, pts, seg = 10) => { for (let i = 0; i < pts.length - 1; i++) K.rod(mat, d, pts[i], pts[i + 1], seg); };
  // body of revolution about the tool axis (or an axis beside it): prof = [[y, r], …]
  K.lathe = (mat, prof, seg = 24, cx = 0, cz = 0, sq = 1) => {
    for (let k = 0; k < prof.length - 1; k++) { const [y0, r0] = prof[k], [y1, r1] = prof[k + 1], l = Math.hypot(y1 - y0, r1 - r0) || 1, ny = (r0 - r1) / l * Math.sign(y1 - y0 || 1), nr = Math.abs(y1 - y0) / l, up = y1 === y0 ? (r1 > r0 ? 1 : -1) : 0;
      for (let i = 0; i < seg; i++) { const A = i / seg * TAU, B = (i + 1) / seg * TAU, P = (r, y, a) => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r * sq], N = (a) => (up ? [0, up * (prof[k].flip || 1), 0] : [Math.sin(a) * nr, ny, Math.cos(a) * nr]);
        G.face(mat, r0 < 1e-5 ? [P(r1, y1, A), P(r1, y1, B), P(0, y0, A)] : r1 < 1e-5 ? [P(r0, y0, A), P(r0, y0, B), P(0, y1, A)] : [P(r0, y0, A), P(r1, y1, A), P(r1, y1, B), P(r0, y0, B)], r0 < 1e-5 || r1 < 1e-5 ? [N(A), N(B), N((A + B) / 2)] : [N(A), N(A), N(B), N(B)], id); } }
  };
  // flat ring or disc facing along y (s = +1 / -1)
  K.disc = (mat, y, r0, r1, s, seg = 24, cx = 0, cz = 0) => { for (let i = 0; i < seg; i++) { const A = i / seg * TAU, B = (i + 1) / seg * TAU, P = (r, a) => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]; G.face(mat, r0 > 1e-5 ? [P(r0, A), P(r1, A), P(r1, B), P(r0, B)] : [P(0, A), P(r1, A), P(r1, B)], [0, s, 0], id); } };
  // screw thread of a drill: from y0 down to y1, starts = number of flutes
  K.helix = (mat, y0, y1, ri, ro, turns, thick, starts = 2, edge = mat) => {
    const n = Math.ceil(turns * 16);
    for (let s = 0; s < starts; s++) for (let i = 0; i < n; i++) {
      const F = (k) => { const t = k / n, a = -t * turns * TAU + s / starts * TAU, y = y0 + (y1 - y0) * t, e = Math.min(1, (1 - t) * 5); return { a, y, o: ri + (ro - ri) * Math.min(1, e) }; }, p = F(i), q = F(i + 1), P = (f, r, d) => [Math.sin(f.a) * r, f.y + d, Math.cos(f.a) * r], h = thick / 2, R = (f) => [Math.sin(f.a), 0, Math.cos(f.a)];
      G.face(edge, [P(p, p.o, h), P(p, p.o, -h), P(q, q.o, -h), P(q, q.o, h)], [R(p), R(p), R(q), R(q)], id);
      G.face(mat, [P(p, ri, h * 1.6), P(p, p.o, h), P(q, q.o, h), P(q, ri, h * 1.6)], [0, 1, 0], id); G.face(mat, [P(p, ri, -h * 1.6), P(p, p.o, -h), P(q, q.o, -h), P(q, ri, -h * 1.6)], [0, -1, 0], id);
    }
  };
  // D-handle: rubber grip along z at the origin, two sprung arms to the body that begins at y = at
  K.handle = (at, w = 0.082, col = 'tDunkel') => {
    const s = w + 0.012; K.rod('tGummi', 0.036, [0, 0, -w + 0.012], [0, 0, w - 0.012], 16); for (let i = -4; i <= 4; i++) K.rod('tSchlitz', 0.0385, [0, 0, i * 0.013 - 0.002], [0, 0, i * 0.013 + 0.002], 16);
    for (const q of [-1, 1]) { K.box(col, 0.038, 0.05, 0.026, 0, -0.008, q * s, 0.01); K.rod(col, 0.03, [0, -0.02, q * s], [0, at + 0.03, q * s * 0.86], 12); // spring sleeve with coils
      for (let i = 0; i < 4; i++) { const y = -0.036 + (at + 0.075) * i / 4, z = q * s * (1 - 0.14 * (y + 0.02) / (at + 0.05)); K.rod('tStahl', 0.04, [0, y, z], [0, y - 0.006, z], 12); } }
    K.box('tOrange', 0.014, 0.024, 0.045, 0, -0.022, 0.012, 0.005); // switch under the forefinger
  };
  // side handle for the left hand: from the collar of the body to the left, rubber grip in the middle of the hand
  K.side = (x, y, z, r) => { K.rod('tStahl', 0.02, [-r * 0.8, y, z], [x - 0.07, y, z], 10); K.rod('tGummi', 0.036, [x + 0.062, y, z], [x - 0.062, y, z], 16); K.rod('tGummi', 0.052, [x + 0.07, y, z], [x + 0.058, y, z], 16); K.rod('tGummi', 0.046, [x - 0.06, y, z], [x - 0.072, y, z], 16); for (let i = -3; i <= 3; i++) K.rod('tSchlitz', 0.0385, [x + i * 0.015 - 0.002, y, z], [x + i * 0.015 + 0.002, y, z], 16); };
  // ring of yellow and black fields
  K.stripes = (y0, y1, r, n = 16) => { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const w = TAU / n / 3, A = i / n * TAU + j * w, B = A + w, lean = 0.55 * TAU / n, P = (y, a, o) => [Math.sin(a + o) * r, y, Math.cos(a + o) * r], N = (a) => [Math.sin(a), 0, Math.cos(a)]; K.G.face(i & 1 ? 'tSchlitz' : 'tGelb', [P(y0, A, 0), P(y0, B, 0), P(y1, B, lean), P(y1, A, lean)], [N(A), N(B), N(B), N(A)], id); } };
  K.cable = (y, z) => K.pipe('tGummi', 0.019, [[0, y, z], [0, y + 0.03, z - 0.035], [0.005, y + 0.09, z - 0.065], [0.02, y + 0.19, z - 0.08], [0.05, y + 0.29, z - 0.12]], 8);
  // cooling slots on both sides of the body
  K.slots = (x, y, z, n, dy, h, d) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) K.box('tSchlitz', 0.004, h, d, s * x, y - i * dy, z, 0.001); };
  K.bolt = (x, y, z, axis = 'x', s = 0.014) => { const e = axis === 'x' ? [Math.sign(x) * 0.006, 0, 0] : [0, 0, Math.sign(z) * 0.006]; K.rod('tHell', s, [x - e[0], y - e[1], z - e[2]], [x + e[0], y + e[1], z + e[2]], 6); };
  return K;
}
const collector = () => base(false);
// the hot parts have a material of their own per use (held, on the wall …), so only the one that works glows
const glow = {};
function glowMat(use) { toolMats(); if (!glow[use] || glow[use].sc !== owner) glow[use] = { sc: owner, m: pbr('tGlut_' + use, { color: '#ffffff', metallic: 0.3, roughness: 0.6 }) }; return glow[use].m; }
export function meshes(scene, G, parent, name, cast = true, use = '') {
  const T = toolMats(), out = [];
  for (const k in G.fam) { const g = G.fam[k], m = new BABYLON.Mesh(name + k, scene), v = new BABYLON.VertexData(); v.positions = g.p; v.normals = g.n; v.uvs = g.u; v.indices = g.i; v.colors = g.c; v.applyToMesh(m); m.parent = parent; m.material = k === 'tGlut' ? glowMat(use) : T[k]; m.receiveShadows = true; m.isPickable = false; if (cast) addCaster(m); out.push(m); }
  return out;
}

// left hand on each tool (tool space)
export const LEFT = { presslufthammer: [-0.17, -0.3, 0.03], bohrmaschine: [-0.155, -0.33, 0.01], bohrer_profi: [-0.185, -0.42, 0.01], bohrer_industrie: [-0.2, -0.45, 0.01], thermobohrer: [-0.2, -0.47, 0.01], sauger: [-0.16, -0.5, 0], sauger_industrie: [-0.18, -0.52, 0] };
// tools with a wide head are aimed a little lower, so the crown does not cover the spot
export const AIM = { bohrer_profi: 0.03, bohrer_industrie: 0.13, thermobohrer: 0.13, sauger: 0.12, sauger_industrie: 0.15 };
export const MOUTH = { sauger: -1.06, sauger_industrie: -1.1 };   // where the loose rock goes in
const DRAW = {
  // breaker hammer: ribbed cylinder in a yellow housing, flat chisel
  presslufthammer(K, B) {
    K.handle(-0.1);
    K.G.extrude('tGelb', [[-0.082, -0.085], [0.074, -0.085], [0.09, -0.12], [0.09, -0.27], [0.062, -0.33], [-0.066, -0.33], [-0.092, -0.28], [-0.092, -0.12]], () => -0.052, () => 0.052, SIDE);
    K.G.extrude('tDunkel', [[-0.06, -0.11], [0.058, -0.11], [0.066, -0.13], [0.066, -0.25], [0.044, -0.29], [-0.048, -0.29], [-0.07, -0.26], [-0.07, -0.13]], () => -0.06, () => 0.06, SIDE);
    K.slots(0.0615, -0.14, 0.0, 6, 0.017, 0.007, 0.1); K.box('tSchild', 0.003, 0.03, 0.075, -0.062, -0.262, 0.0, 0.001); K.box('tSchild', 0.003, 0.03, 0.075, 0.062, -0.262, 0.0, 0.001);
    K.box('tDunkel', 0.05, 0.16, 0.022, 0, -0.195, 0.095, 0.008); K.box('tOrange', 0.022, 0.05, 0.01, 0, -0.16, 0.109, 0.004);
    for (const s of [-1, 1]) for (const [y, z] of [[-0.1, 0.066], [-0.1, -0.072], [-0.3, 0.05], [-0.3, -0.055]]) K.bolt(s * 0.053, y, z);
    // percussion cylinder with ribs, collar, tool holder
    const rib = [[-0.32, 0.05]]; for (let i = 0; i < 7; i++) { const y = -0.345 - i * 0.021; rib.push([y, 0.05], [y - 0.002, 0.062], [y - 0.009, 0.062], [y - 0.011, 0.05]); } rib.push([-0.505, 0.05]); K.lathe('tStahl', rib, 26);
    K.lathe('tBlank', [[-0.5, 0.05], [-0.505, 0.06], [-0.535, 0.06], [-0.56, 0.046], [-0.61, 0.04], [-0.615, 0.034], [-0.64, 0.034]], 26); K.disc('tBlank', -0.64, 0, 0.034, -1); K.rod('tOrange', 0.016, [-0.05, -0.585, 0], [0.05, -0.585, 0], 10);
    K.side(-0.17, -0.3, 0.03, 0.06);
    K.pipe('tGummi', 0.018, [[0, -0.09, -0.085], [0, -0.06, -0.115], [0.005, -0.0, -0.14], [0.02, 0.09, -0.15], [0.05, 0.2, -0.19]], 8);
    // chisel: hexagon shank, flat blade
    B.lathe('tStahl', [[-0.6, 0.019], [-0.83, 0.019]], 6); const y0 = -0.83, y1 = -0.97, a = [0.016, 0.016], b = [0.036, 0.0025], q = (y, [w, t], sx, sz) => [sx * w, y, sz * t];
    for (const s of [-1, 1]) { B.G.face('tStahl', [q(y0, a, -1, s), q(y0, a, 1, s), q(-0.93, [0.034, 0.008], 1, s), q(-0.93, [0.034, 0.008], -1, s)], [0, -0.08, s], id); B.G.face('tHell', [q(-0.93, [0.034, 0.008], -1, s), q(-0.93, [0.034, 0.008], 1, s), q(y1, b, 1, s), q(y1, b, -1, s)], [0, -0.14, s], id);
      B.G.face('tStahl', [q(y0, a, s, -1), q(y0, a, s, 1), q(-0.93, [0.034, 0.008], s, 1), q(-0.93, [0.034, 0.008], s, -1)], [s, 0.18, 0], id); B.G.face('tHell', [q(-0.93, [0.034, 0.008], s, -1), q(-0.93, [0.034, 0.008], s, 1), q(y1, b, s, 1), q(y1, b, s, -1)], [s, 0.05, 0], id); }
    B.G.face('tHell', [q(y1, b, -1, -1), q(y1, b, 1, -1), q(y1, b, 1, 1), q(y1, b, -1, 1)], [0, -1, 0], id);
    return { hit: 0.022 };
  },
  // electric drill: round motor, gearbox, chuck, twist drill
  bohrmaschine(K, B) {
    K.handle(-0.085, 0.074);
    K.lathe('tDunkel', [[-0.075, 0.0], [-0.075, 0.056], [-0.082, 0.066], [-0.125, 0.07]], 28); K.lathe('tGelb', [[-0.125, 0.07], [-0.128, 0.077], [-0.255, 0.077], [-0.275, 0.066], [-0.3, 0.056]], 28); K.lathe('tDunkel', [[-0.19, 0.0785], [-0.205, 0.0785]], 28);
    K.box('tGelb', 0.062, 0.15, 0.04, 0, -0.18, 0.072, 0.012); K.box('tDunkel', 0.036, 0.1, 0.012, 0, -0.18, 0.093, 0.004); K.box('tSchild', 0.004, 0.028, 0.05, -0.0765, -0.235, 0.0, 0.001);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = Math.sin(a), c = Math.cos(a); if (c > 0.75) continue; K.rod('tSchlitz', 0.009, [s * 0.0685, -0.09, c * 0.0685], [s * 0.0705, -0.118, c * 0.0705], 6); }
    K.lathe('tStahl', [[-0.3, 0.056], [-0.303, 0.05], [-0.355, 0.05], [-0.365, 0.038], [-0.38, 0.034]], 28); for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; K.rod('tHell', 0.012, [Math.sin(a) * 0.043, -0.353, Math.cos(a) * 0.043], [Math.sin(a) * 0.043, -0.362, Math.cos(a) * 0.043], 6); }
    K.lathe('tBlank', [[-0.315, 0.052], [-0.316, 0.057], [-0.345, 0.057], [-0.346, 0.052]], 28); K.side(-0.155, -0.33, 0.01, 0.055);
    K.pipe('tGummi', 0.016, [[0, -0.085, -0.055], [0, -0.05, -0.09], [0.005, 0.01, -0.12], [0.02, 0.1, -0.135], [0.05, 0.2, -0.18]], 8);
    B.lathe('tBlank', [[-0.375, 0.026], [-0.378, 0.036], [-0.425, 0.036], [-0.455, 0.024], [-0.456, 0.012]], 20); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.rod('tStahl', 0.007, [Math.sin(a) * 0.035, -0.383, Math.cos(a) * 0.035], [Math.sin(a) * 0.035, -0.42, Math.cos(a) * 0.035], 6); }
    B.lathe('tStahl', [[-0.45, 0.012], [-0.9, 0.012], [-0.955, 0.0]], 12); B.helix('tStahl', -0.485, -0.935, 0.011, 0.026, 5, 0.012, 2, 'tHell');
    return { spin: 34 };
  },
  // professional drill: bigger motor inside a tube frame, thick auger
  bohrer_profi(K, B) {
    K.handle(-0.1, 0.086);
    K.lathe('tDunkel', [[-0.085, 0.0], [-0.085, 0.066], [-0.095, 0.078], [-0.15, 0.082]], 30); K.lathe('tGelb', [[-0.15, 0.082], [-0.153, 0.09], [-0.315, 0.09], [-0.34, 0.076], [-0.36, 0.07]], 30); for (const y of [-0.2, -0.27]) K.lathe('tDunkel', [[y, 0.0915], [y - 0.014, 0.0915]], 30);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, s = Math.sin(a), c = Math.cos(a); K.rod('tSchlitz', 0.01, [s * 0.0815, -0.105, c * 0.0815], [s * 0.083, -0.14, c * 0.083], 6); }
    // tube frame: two hoops, four bars
    const R = 0.118, hoop = (y) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU; K.rod('tDunkel', 0.017, [Math.sin(a) * R, y, Math.cos(a) * R], [Math.sin(b) * R, y, Math.cos(b) * R], 8); } }; hoop(-0.13); hoop(-0.37);
    for (const a of [0.78, 2.36, 3.93, 5.5]) { const s = Math.sin(a), c = Math.cos(a); K.rod('tDunkel', 0.017, [s * R, -0.13, c * R], [s * R, -0.37, c * R], 8); for (const y of [-0.13, -0.37]) K.rod('tDunkel', 0.013, [s * R, y, c * R], [s * 0.07, y, c * 0.07], 6); }
    K.box('tDunkel', 0.05, 0.1, 0.02, 0, -0.24, 0.093, 0.006); K.box('tOrange', 0.02, 0.03, 0.012, 0, -0.215, 0.103, 0.003); K.box('tSchild', 0.004, 0.034, 0.06, -0.0905, -0.18, 0.01, 0.001);
    K.lathe('tStahl', [[-0.36, 0.07], [-0.365, 0.062], [-0.44, 0.062], [-0.455, 0.048], [-0.475, 0.044]], 30); K.lathe('tBlank', [[-0.4, 0.064], [-0.402, 0.069], [-0.436, 0.069], [-0.438, 0.064]], 30); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; K.rod('tHell', 0.013, [Math.sin(a) * 0.055, -0.435, Math.cos(a) * 0.055], [Math.sin(a) * 0.055, -0.452, Math.cos(a) * 0.055], 6); }
    K.side(-0.185, -0.42, 0.01, 0.066); K.cable(-0.09, -0.07);
    B.lathe('tBlank', [[-0.47, 0.034], [-0.473, 0.046], [-0.53, 0.046], [-0.56, 0.032], [-0.561, 0.018]], 24); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; B.box('tStahl', 0.018, 0.03, 0.018, Math.sin(a) * 0.045, -0.5, Math.cos(a) * 0.045, 0.004); }
    B.lathe('tStahl', [[-0.555, 0.018], [-0.99, 0.018], [-1.05, 0.0]], 14); B.helix('tStahl', -0.585, -1.02, 0.017, 0.044, 4, 0.014, 2, 'tHell');
    return { spin: 26 };
  },
  // industrial drill: dark steel block with warning ring, wide crown with teeth that turns slowly and heavily
  bohrer_industrie(K, B) {
    K.handle(-0.105, 0.092);
    K.G.extrude('tDunkel', [[-0.1, -0.09], [0.095, -0.09], [0.12, -0.13], [0.12, -0.31], [0.09, -0.36], [-0.09, -0.36], [-0.115, -0.32], [-0.115, -0.13]], () => -0.078, () => 0.078, SIDE);
    K.G.extrude('tGrau', [[-0.075, -0.12], [0.075, -0.12], [0.088, -0.14], [0.088, -0.29], [0.066, -0.33], [-0.068, -0.33], [-0.085, -0.3], [-0.085, -0.14]], () => -0.086, () => 0.086, SIDE);
    K.slots(0.0875, -0.15, 0.0, 7, 0.02, 0.009, 0.13); for (const s of [-1, 1]) { K.box('tGelb', 0.012, 0.17, 0.014, s * 0.072, -0.225, 0.121, 0.004); for (const [y, z] of [[-0.105, 0.082], [-0.105, -0.09], [-0.345, 0.075], [-0.345, -0.078]]) K.bolt(s * 0.079, y, z, 'x', 0.018); }
    K.box('tBlank', 0.07, 0.17, 0.02, 0, -0.22, 0.125, 0.006); K.box('tOrange', 0.024, 0.036, 0.012, 0, -0.175, 0.138, 0.003); K.rod('tHell', 0.02, [0, -0.24, 0.132], [0, -0.24, 0.142], 14);
    K.lathe('tStahl', [[-0.36, 0.0], [-0.36, 0.088], [-0.375, 0.094]], 32); K.stripes(-0.375, -0.415, 0.094); K.lathe('tStahl', [[-0.415, 0.094], [-0.43, 0.08], [-0.49, 0.078], [-0.52, 0.056], [-0.55, 0.052]], 32); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; K.rod('tHell', 0.015, [Math.sin(a) * 0.079, -0.445, Math.cos(a) * 0.079], [Math.sin(a) * 0.085, -0.445, Math.cos(a) * 0.085], 6); }
    K.side(-0.2, -0.45, 0.01, 0.08); K.cable(-0.095, -0.09);
    B.lathe('tBlank', [[-0.54, 0.03], [-0.545, 0.04], [-0.76, 0.04]], 20); B.lathe('tDunkel', [[-0.745, 0.04], [-0.75, 0.085], [-0.775, 0.1]], 28); B.disc('tDunkel', -0.745, 0.03, 0.085, 1, 28);
    crown(B, -0.775, -0.96, 0.1, 10, 'tStahl', 'tHell');
    return { spin: 9 };
  },
  // thermal core drill: red, heat shield, ring crown that glows while it works
  thermobohrer(K, B) {
    K.handle(-0.105, 0.092);
    K.G.extrude('tRot', [[-0.1, -0.09], [0.09, -0.09], [0.125, -0.15], [0.125, -0.3], [0.085, -0.38], [-0.085, -0.38], [-0.118, -0.32], [-0.118, -0.13]], () => -0.08, () => 0.08, SIDE);
    K.G.extrude('tDunkel', [[-0.07, -0.13], [0.07, -0.13], [0.092, -0.17], [0.092, -0.29], [0.062, -0.34], [-0.062, -0.34], [-0.085, -0.3], [-0.085, -0.15]], () => -0.087, () => 0.087, SIDE);
    K.slots(0.0885, -0.165, 0.0, 6, 0.021, 0.01, 0.12); for (const s of [-1, 1]) for (const [y, z] of [[-0.105, 0.078], [-0.105, -0.088], [-0.365, 0.07], [-0.365, -0.072]]) K.bolt(s * 0.081, y, z, 'x', 0.018);
    // two coolant lines along the top, gauge
    for (const s of [-1, 1]) K.pipe('tHell', 0.017, [[s * 0.035, -0.13, 0.115], [s * 0.035, -0.17, 0.142], [s * 0.035, -0.36, 0.142], [s * 0.045, -0.45, 0.09]], 10); K.box('tDunkel', 0.045, 0.06, 0.03, 0, -0.21, 0.132, 0.006); K.rod('tSchild', 0.034, [0, -0.21, 0.145], [0, -0.21, 0.151], 16); K.box('tOrange', 0.004, 0.014, 0.004, 0.004, -0.213, 0.153, 0.001);
    K.lathe('tStahl', [[-0.38, 0.0], [-0.38, 0.082], [-0.4, 0.086], [-0.5, 0.084], [-0.53, 0.06], [-0.56, 0.055]], 32); for (const y of [-0.415, -0.44]) K.lathe('tBlank', [[y, 0.088], [y - 0.012, 0.088]], 32);
    // heat shield: dished sheet with slots
    K.lathe('tSchild', [[-0.555, 0.05], [-0.56, 0.09], [-0.585, 0.135], [-0.6, 0.14]], 36); K.lathe('tSchild', [[-0.6, 0.14], [-0.59, 0.133], [-0.566, 0.088]], 36); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, p = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; K.rod('tSchlitz', 0.012, p(0.1, -0.5625), p(0.124, -0.576), 6); }
    K.side(-0.2, -0.47, 0.01, 0.08); K.cable(-0.095, -0.09);
    B.lathe('tBlank', [[-0.55, 0.03], [-0.555, 0.038], [-0.74, 0.038]], 20); B.lathe('tDunkel', [[-0.72, 0.038], [-0.725, 0.078], [-0.75, 0.09]], 28); B.disc('tDunkel', -0.72, 0.03, 0.078, 1, 28);
    crown(B, -0.75, -0.95, 0.09, 12, 'tBlank', 'tGlut'); B.helix('tGlut', -0.765, -0.905, 0.088, 0.099, 3.5, 0.012, 1);
    return { spin: 14, hot: true };
  },
  // vacuum: blue boiler with a lid, ribbed hose, steel pipe and a wide nozzle
  sauger(K, B) {
    K.handle(-0.1, 0.084); boiler(K, 'tBlau', 0, 0, 0.098, -0.09, -0.4);
    K.box('tDunkel', 0.05, 0.12, 0.02, 0, -0.23, 0.102, 0.006); K.box('tOrange', 0.02, 0.03, 0.012, 0, -0.2, 0.113, 0.003); K.box('tSchild', 0.004, 0.04, 0.06, -0.0985, -0.25, 0.02, 0.001);
    hose(K, 0.052, [[0, -0.39, 0.03], [0, -0.44, 0.075], [0, -0.5, 0.085], [0, -0.55, 0.05], [0, -0.6, 0]]);
    K.lathe('tStahl', [[-0.44, 0.0], [-0.44, 0.03], [-0.9, 0.03]], 22); K.lathe('tDunkel', [[-0.47, 0.031], [-0.473, 0.04], [-0.53, 0.04], [-0.533, 0.031]], 22); K.rod('tStahl', 0.03, [0, -0.38, -0.03], [0, -0.46, -0.004], 12); K.side(-0.16, -0.5, 0, 0.04); K.cable(-0.09, -0.08);
    nozzle(B, 0.03, 0.082, -0.88, -1.06); return { hit: 0.004 };
  },
  // industrial vacuum: two dark boilers side by side, thick pipe, bigger nozzle
  sauger_industrie(K, B) {
    K.handle(-0.105, 0.088); for (const s of [-1, 1]) boiler(K, 'tDunkel', s * 0.082, 0, 0.084, -0.1, -0.42, true);
    K.box('tBlank', 0.1, 0.05, 0.13, 0, -0.1, 0, 0.012); K.box('tBlank', 0.07, 0.2, 0.03, 0, -0.25, 0.075, 0.008); K.box('tGelb', 0.055, 0.05, 0.012, 0, -0.29, 0.093, 0.004); K.box('tOrange', 0.022, 0.034, 0.012, 0, -0.2, 0.094, 0.003);
    for (const s of [-1, 1]) hose(K, 0.05, [[s * 0.082, -0.41, 0.03], [s * 0.085, -0.46, 0.075], [s * 0.065, -0.53, 0.095], [s * 0.035, -0.6, 0.07], [s * 0.012, -0.655, 0.02]]);
    K.lathe('tStahl', [[-0.46, 0.0], [-0.46, 0.046], [-0.92, 0.046]], 26); K.lathe('tDunkel', [[-0.49, 0.047], [-0.493, 0.057], [-0.55, 0.057], [-0.553, 0.047]], 26); K.stripes(-0.7, -0.74, 0.0475, 12); K.box('tBlank', 0.13, 0.03, 0.06, 0, -0.435, -0.01, 0.01); K.side(-0.18, -0.52, 0, 0.055); K.cable(-0.095, -0.085);
    nozzle(B, 0.046, 0.11, -0.9, -1.1); return { hit: 0.006 };
  },
};
// boiler with domed ends, bands and latches
function boiler(K, col, x, z, r, y0, y1, band) {
  const L = (m, p) => K.lathe(m, p, 28, x, z); L(col, [[y0 + 0.012, 0.0], [y0 + 0.008, r * 0.55], [y0 - 0.012, r * 0.88], [y0 - 0.04, r], [y1 + 0.045, r], [y1 + 0.014, r * 0.86], [y1, r * 0.5], [y1 - 0.003, 0.0]]);
  for (const y of [y0 - 0.062, y1 + 0.07]) L(band ? 'tGelb' : 'tHell', [[y, r + 0.0005], [y - 0.001, r + 0.004], [y - 0.015, r + 0.004], [y - 0.016, r + 0.0005]]);
  for (let i = 0; i < 3; i++) { const a = (i / 3 + 0.12) * TAU; K.box('tStahl', 0.02, 0.05, 0.02, x + Math.sin(a) * (r + 0.004), y0 - 0.07, z + Math.cos(a) * (r + 0.004), 0.005); }
}
// ribbed hose through points (smooth curve)
function hose(K, d, P) {
  const at = (t) => { const n = P.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), u = f - i, g = (k) => P[Math.max(0, Math.min(n, k))], a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u * u * u)); };
  for (let i = 0; i < 26; i++) { const a = at(i / 26), b = at((i + 1.15) / 26); K.rod(i & 1 ? 'tGrau' : 'tGummi', i & 1 ? d : d * 0.88, a, b, 14); }
}
// flared nozzle, open at the front
function nozzle(B, r0, r1, y0, y1) {
  B.lathe('tDunkel', [[y0 + 0.03, r0 + 0.001], [y0 + 0.028, r0 + 0.009], [y0 - 0.02, r0 + 0.009]], 28); B.lathe('tStahl', [[y0 - 0.02, r0 + 0.007], [y0 - 0.06, r0 + 0.012], [y1 + 0.04, r1 * 0.94], [y1 + 0.02, r1]], 30); B.lathe('tGummi', [[y1 + 0.024, r1 + 0.001], [y1 + 0.022, r1 + 0.007], [y1, r1 + 0.007]], 30);
  B.disc('tGummi', y1, r1 - 0.006, r1 + 0.007, -1, 30); B.disc('tSchlitz', y1 + 0.025, 0, r1 - 0.004, -1, 30);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU, s = Math.sin(a), c = Math.cos(a); B.rod('tHell', 0.012, [s * (r0 + 0.012), y0 - 0.03, c * (r0 + 0.012)], [s * r1, y1 + 0.03, c * r1], 6); }
}
// hollow core crown with teeth, open at the front
function crown(B, y0, y1, r, n, mat, tooth) {
  B.lathe(mat, [[y0, r], [y1 + 0.03, r]], 32); B.lathe(tooth, [[y1 + 0.03, r + 0.002], [y1, r + 0.002]], 32); B.disc(tooth, y1, r - 0.016, r + 0.002, -1, 32); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, b = (i + 1) / 32 * TAU, q = r - 0.016, P = (A, y) => [Math.sin(A) * q, y, Math.cos(A) * q]; B.G.face('tSchlitz', [P(a, y1), P(b, y1), P(b, y0), P(a, y0)], [-Math.sin((a + b) / 2), 0, -Math.cos((a + b) / 2)], id); }
  B.disc('tSchlitz', y0 - 0.02, 0, r - 0.016, -1, 24);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); B.box(tooth, 0.03, 0.04, 0.026, s * (r - 0.004), y1 - 0.006, c * (r - 0.004), 0.007, (q) => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]);
    if (i % 2 === 0) B.box('tSchlitz', 0.012, (y0 - y1) * 0.45, 0.003, s * (r + 0.0005), (y0 + y1) / 2 + 0.01, c * (r + 0.0005), 0.001, (q) => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]); }
}
export const isPower = (t) => !!DRAW[t];
// geometry only (for the tests): { body, bit, o }
export function drawPower(t) { const K = kit(), B = kit(), o = DRAW[t](K, B); return { body: K.G.fam, bit: B.G.fam, o }; }
export function buildPower(t, scene, name = 'tool') {
  const root = new BABYLON.TransformNode(name + '_' + t, scene), bit = new BABYLON.TransformNode('bit', scene); bit.parent = root;
  const K = kit(), B = kit(), o = DRAW[t](K, B); meshes(scene, K.G, root, 'e_', true, name); meshes(scene, B.G, bit, 'bit_', true, name);
  let a = 0, ph = 0, heat = 0, was = -1; const hot = o.hot ? glowMat(name) : null;
  root.metadata = { power: { bit, spin: !!o.spin, step(dt, run) {
    if (o.spin) { a = (a + dt * o.spin * run) % TAU; bit.rotation.y = -a; }
    if (hot) { heat += ((run > 0.05 ? 1 : 0) - heat) * Math.min(1, dt / (run > 0.05 ? 0.7 : 1.8)); if (Math.abs(heat - was) > 0.004) { was = heat; hot.emissiveColor.set(0.95 * heat, 0.13 * heat * heat, 0.012 * heat * heat * heat); } } // heats up quickly, cools down slowly
    if (o.hit) { ph += dt * run; bit.position.y = run > 0.02 ? -o.hit * run * Math.max(0, Math.sin(ph * 95)) : 0; }
  } } };
  return root;
}

// improved pickaxe: forged head of blued steel with ground points, black fibreglass handle with rubber grip. Same frame as the other tools (grip at 0, head at y = -0.8)
export function buildPick(scene, name = 'tool') {
  const root = new BABYLON.TransformNode(name + '_spitzhacke_plus', scene), K = kit(), G = K.G, HY = -0.81;
  K.lathe('tGummi', [[0.075, 0.0], [0.075, 0.02], [0.066, 0.026], [0.05, 0.0225], [-0.18, 0.02], [-0.3, 0.0185]], 18, 0, 0, 1.25); for (let i = 0; i < 9; i++) K.lathe('tSchlitz', [[0.03 - i * 0.034, 0.0235 - i * 0.0004], [0.023 - i * 0.034, 0.0235 - i * 0.0004]], 18, 0, 0, 1.25);
  K.lathe('tOrange', [[-0.3, 0.02], [-0.33, 0.0198]], 18, 0, 0, 1.25); K.lathe('tDunkel', [[-0.33, 0.0185], [-0.72, 0.0195], [-0.8, 0.021], [-0.862, 0.0225]], 18, 0, 0, 1.25); K.lathe('tOrange', [[-0.68, 0.0212], [-0.7, 0.0214]], 18, 0, 0, 1.25); K.disc('tHell', -0.863, 0, 0.0225, -1, 18);
  // head: from the point (t = +1, in front when it comes down) over the eye to the chisel (t = -1)
  const N = 22, at = (i) => { const t = 1 - 2 * i / N, u = Math.abs(t), z = -t * 0.315, y = HY + 0.085 * u * u, pt = t > 0; // half width x, half height
    const w = u < 0.16 ? 0.034 : pt ? 0.021 * (1 - ((u - 0.16) / 0.84) ** 1.6 * 0.9) + 0.0005 : 0.021 + 0.013 * ((u - 0.16) / 0.84) ** 2, h = u < 0.16 ? 0.036 : pt ? 0.025 * (1 - ((u - 0.16) / 0.84) ** 1.6 * 0.9) + 0.0005 : 0.025 * (1 - ((u - 0.16) / 0.84) ** 1.3 * 0.9); return { t, z, y, w, h, s: -0.17 * t / 0.315 }; };
  for (let i = 0; i < N; i++) { const p = at(i), q = at(i + 1), mat = Math.min(Math.abs(p.t), Math.abs(q.t)) > 0.78 ? 'tHell' : 'tBlauStahl', P = (a, sx, sy) => [sx * a.w, a.y + sy * a.h, a.z], e = 0.55;
    // eight sides: flat faces with broken edges
    const R = (a) => [[1, e], [1, -e], [e, -1], [-e, -1], [-1, -e], [-1, e], [-e, 1], [e, 1]].map(([x, y]) => P(a, x, y)), A = R(p), B2 = R(q); for (let k = 0; k < 8; k++) { const l = (k + 1) % 8, f = [[1, 0], [0.7, -0.7], [0, -1], [-0.7, -0.7], [-1, 0], [-0.7, 0.7], [0, 1], [0.7, 0.7]][k]; G.face(mat, [A[k], A[l], B2[l], B2[k]], [f[0], f[1], -f[1] * (p.s + q.s) / 2], id); } }
  { const c = at(N), R = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => [x * c.w * 0.9, c.y + y * c.h, c.z]); G.face('tHell', R, [0, 0, 1], id); }
  K.box('tBlauStahl', 0.074, 0.088, 0.085, 0, HY + 0.004, 0, 0.012); for (const s of [-1, 1]) K.bolt(s * 0.037, HY, 0, 'x', 0.02);
  meshes(scene, G, root, 'hacke_'); return root;
}
