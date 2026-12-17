// Draft: lift, bucket hoist, solar module and geothermal plant in the look of the excavator, belts and power parts.
// Footprints, heights, cable points and moving parts (platform, bucket, rope, crank) stay as before.
import { UP, rotZ } from './belt.js';
import { emit, id, ALONG, rotX } from './becher.js';
import { kit } from './maschinen.js';
import { FAM } from './srad.js';
import { fold, bar } from './strom.js';
import { addCaster } from './geo.js';
import { M, pbr } from './materials.js';

const PI = Math.PI, TAU = PI * 2;
for (const [k, v] of Object.entries({ cell: ['lack', '#050c2c'], alu: ['blank', '#c5cacd'], pipe: ['blank', '#b4b9bc'], pipeHot: ['lack', '#a8321f'], wheel: ['lack', '#b3261b'] })) if (!FAM[k]) FAM[k] = v;

function part(scene, name, parent, ghost, fill, cast = true) {
  const K = kit(ghost); K.ghost = !!ghost; fill(K);
  const node = new BABYLON.TransformNode(name, scene); node.parent = parent;
  for (const m of emit(scene, fold(K.G), node, ghost, name + '_')) if (!ghost && cast && m.name.endsWith('lack')) addCaster(m);
  return node;
}
// wheel with spokes, turning about z
function sheave(G, r, mat = 'dark', hub = 'wheel') {
  const n = 18;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; for (const z of [-0.035, 0.035]) bar(G, mat, [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(b) * r, Math.sin(b) * r, z], 0.035); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bar(G, hub, [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.035); }
  G.cyl(hub, 0.14, 0.11, 0, 0, 0, id, 12, ALONG); G.cyl('steel', 0.06, 0.15, 0, 0, 0, id, 8, ALONG);
}

// ---------------------------------------------------------------- lift
const H = 2.9, O = 0.78;
function cage(K) {
  const { G, box, boltY, haz, ghost } = K;
  box('frame', 1.1, 0.05, 1.1, 0, -0.035, 0, 0.008);
  if (!ghost) for (let i = 0; i < 9; i++) box('steel', 1.02, 0.008, 0.035, 0, -0.004, -0.44 + i * 0.11, 0.002); // chequer strips
  for (const x of [-0.53, 0.53]) for (const z of [-0.51, 0.51]) box('paint', 0.06, 2.1, 0.06, x, 1.05, z, 0.01);
  for (const x of [-0.53, 0.53]) { box('paint', 0.04, 0.05, 1.04, x, 1.05, 0, 0.008); box('paint', 0.03, 0.16, 1.02, x, 0.09, 0, 0.004); }
  box('paint', 1.04, 0.05, 0.04, 0, 1.05, 0.52, 0.008); box('paint', 1.02, 0.16, 0.03, 0, 0.09, 0.52, 0.004);
  if (!ghost) { // wire mesh on the three closed sides
    for (const x of [-0.53, 0.53]) for (let i = 1; i < 8; i++) box('dark', 0.008, 0.86, 0.008, x, 0.6, -0.51 + i * 0.1275, 0.001);
    for (let i = 1; i < 8; i++) box('dark', 0.008, 0.86, 0.008, -0.53 + i * 0.1325, 0.6, 0.52, 0.001);
    haz([[-0.5, -0.06, -0.556], [0.5, -0.06, -0.556], [0.5, -0.012, -0.556], [-0.5, -0.012, -0.556]], [0, 0, -1], 6);
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) boltY(x, 0.0, z, 0.03); }
  box('dark', 1.14, 0.05, 1.14, 0, 2.11, 0, 0.012); box('paint', 1.0, 0.03, 1.0, 0, 2.15, 0, 0.008); // roof
  box('frame', 0.16, 0.1, 0.16, 0, 2.2, 0, 0.01); G.cyl('steel', 0.09, 0.05, 0, 2.27, 0, id, 10, ALONG); // rope eye
  box('dark', 0.22, 0.04, 0.12, 0, 2.065, 0.08, 0.006); box('lamp', 0.18, 0.025, 0.09, 0, 2.035, 0.08, 0.004);
  for (const x of [-0.56, 0.56]) for (const y of [0.15, 1.9]) G.cyl('black', 0.09, 0.05, x, y, 0.49, id, 10, ALONG); // guide rollers
}
// variant a: headframe tower with two rope wheels; variant b: low portal with a hoist trolley
function headframe(K, v, sheaves) {
  const { G, box, boltY, haz, motor, ghost } = K;
  for (const x of [-O, O]) for (const z of [-O, O]) { box('concrete', 0.26, 0.1, 0.26, x, 0.05, z, 0.015); box('frame', 0.18, 0.02, 0.18, x, 0.11, z, 0.003); if (!ghost) for (const a of [-0.06, 0.06]) for (const b of [-0.06, 0.06]) boltY(x + a, 0.13, z + b, 0.028); }
  if (v === 'a') {
    const top = H + 0.55;
    for (const x of [-O, O]) for (const z of [-O, O]) bar(G, 'paint', [x, 0.1, z], [x * 0.72, top, z * 0.72], 0.085);
    const at = (s, y) => s * O * (1 - 0.28 * (y - 0.1) / (top - 0.1));
    for (const y of [1.35, 2.5, top]) { for (const s of [-1, 1]) bar(G, 'paint', [at(s, y), y, at(-1, y)], [at(s, y), y, at(1, y)], 0.05); bar(G, 'paint', [at(-1, y), y, at(1, y)], [at(1, y), y, at(1, y)], 0.05); if (y > 2) bar(G, 'paint', [at(-1, y), y, at(-1, y)], [at(1, y), y, at(-1, y)], 0.05); }
    for (const [y0, y1] of [[0.15, 1.35], [1.35, 2.5], [2.5, top]]) { for (const s of [-1, 1]) { bar(G, 'paint', [at(s, y0), y0, at(-1, y0)], [at(s, y1), y1, at(1, y1)], 0.03); bar(G, 'paint', [at(s, y0), y0, at(1, y0)], [at(s, y1), y1, at(-1, y1)], 0.03); }
      bar(G, 'paint', [at(-1, y0), y0, at(1, y0)], [at(1, y1), y1, at(1, y1)], 0.03); bar(G, 'paint', [at(1, y0), y0, at(1, y0)], [at(-1, y1), y1, at(1, y1)], 0.03); }
    // wheel deck with rail, bearings, red warning lamp
    for (const z of [-0.14, 0.14]) box('frame', 1.3, 0.09, 0.07, 0, top + 0.07, z, 0.01);
    for (const x of [-0.3, 0.3]) for (const z of [-0.11, 0.11]) { bar(G, 'frame', [x - 0.14, top + 0.11, z], [x, top + 0.42, z], 0.04); bar(G, 'frame', [x + 0.14, top + 0.11, z], [x, top + 0.42, z], 0.04); }
    for (const x of [-O * 0.72, O * 0.72]) for (const z of [-O * 0.72, O * 0.72]) bar(G, 'rail', [x, top, z], [x, top + 0.45, z], 0.03);
    for (const s of [-1, 1]) bar(G, 'rail', [s * O * 0.72, top + 0.45, -O * 0.72], [s * O * 0.72, top + 0.45, O * 0.72], 0.03);
    bar(G, 'rail', [-O * 0.72, top + 0.45, O * 0.72], [O * 0.72, top + 0.45, O * 0.72], 0.03);
    G.cyl('lampRed', 0.09, 0.08, O * 0.72, top + 0.52, -O * 0.72, id, 10, UP);
    for (const x of [-0.3, 0.3]) sheaves.push([x, top + 0.42, 0, 0.285]);
    // winch on a bed behind the tower, ropes up to the wheels
    box('concrete', 1.3, 0.12, 0.7, 0, 0.06, 1.35, 0.02); box('frame', 1.15, 0.08, 0.55, 0, 0.16, 1.35, 0.01);
    G.cyl('rope', 0.34, 0.5, -0.12, 0.45, 1.35, id, 20); for (const x of [-0.39, 0.15]) G.cyl('dark', 0.46, 0.05, x, 0.45, 1.35, id, 20);
    for (const x of [-0.46, 0.22]) box('frame', 0.07, 0.3, 0.2, x, 0.33, 1.35, 0.01);
    motor(0.43, 0.38, 1.35, 0.26, 0.26, 1);
    if (!ghost) haz([[-0.57, 0.12, 1.636], [0.57, 0.12, 1.636], [0.57, 0.2, 1.636], [-0.57, 0.2, 1.636]], [0, 0, 1], 7);
    for (const x of [-0.2, -0.04]) bar(G, 'rope', [x, 0.6, 1.3], [x < -0.1 ? -0.3 : 0.3, top + 0.72, 0.02], 0.018);
    bar(G, 'black', [0.6, 0.38, 1.35], [O, 0.3, O], 0.03);
  } else {
    for (const x of [-O, O]) for (const z of [-O, O]) box('paint', 0.11, H, 0.11, x, H / 2 + 0.1, z, 0.015);
    for (const z of [-O, O]) { box('paint', 1.7, 0.14, 0.1, 0, H + 0.1, z, 0.015); for (const s of [-1, 1]) bar(G, 'paint', [s * O, H - 0.45, z], [s * (O - 0.45), H + 0.05, z], 0.05); }
    for (const x of [-O, O]) { box('paint', 0.1, 0.14, 1.7, x, H + 0.1, 0, 0.015); box('paint', 0.05, 0.05, 1.5, x, 1.1, 0, 0.008); bar(G, 'frame', [x, 0.2, -O], [x, 1.1, O], 0.03); bar(G, 'frame', [x, 0.2, O], [x, 1.1, -O], 0.03); }
    for (const z of [-0.13, 0.13]) box('frame', 1.7, 0.16, 0.06, 0, H + 0.27, z, 0.008); // girder with hoist unit
    box('paint', 0.62, 0.3, 0.44, 0, H + 0.52, 0, 0.04); G.cyl('rope', 0.2, 0.3, 0, H + 0.52, 0.24, id, 16, ALONG);
    motor(0.48, H + 0.52, 0, 0.26, 0.24, 1);
    G.cyl('amber', 0.1, 0.09, -0.2, H + 0.72, 0, id, 10, UP);
    if (!ghost) haz([[-0.3, H + 0.4, -0.226], [0.3, H + 0.4, -0.226], [0.3, H + 0.5, -0.226], [-0.3, H + 0.5, -0.226]], [0, 0, -1], 4);
  }
  // control box at the entrance, gate posts
  box('grey', 0.2, 0.3, 0.1, O, 1.15, -O - 0.09, 0.015); G.cyl('led', 0.035, 0.012, O - 0.04, 1.23, -O - 0.145, id, 10, ALONG); G.cyl('lampRed', 0.035, 0.012, O + 0.04, 1.23, -O - 0.145, id, 10, ALONG);
  if (!ghost) for (const s of [-1, 1]) haz([[s * O - 0.06, 0.25, -O - 0.058], [s * O + 0.06, 0.25, -O - 0.058], [s * O + 0.06, 0.75, -O - 0.058], [s * O - 0.06, 0.75, -O - 0.058]], [0, 0, -1], 1);
}
export function buildLiftNeu(scene, opts = {}, v = 'a') {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('lift', scene), wheels = [];
  part(scene, 'liftFrame', root, ghost, (K) => headframe(K, v, wheels));
  const sheaves = wheels.map(([x, y, z, r]) => { const n = part(scene, 'liftWheel', root, ghost, (K) => sheave(K.G, r)); n.position.set(x, y, z); return n; });
  const rails = [-0.55, 0.55].map((x) => { const n = part(scene, 'liftRail', root, ghost, (K) => { K.box('steel', 0.03, 1, 0.09, 0, 0, 0, 0.004); K.box('frame', 0.07, 1, 0.025, 0, 0, 0.055, 0.003); }, false); n.position.set(x, 0, O - 0.06); return n; });
  const plat = part(scene, 'liftPlatform', root, ghost, cage);
  const rope = () => part(scene, 'liftCable', root, ghost, (K) => K.G.cyl('rope', 0.03, 1, 0, 0, 0, id, 6, UP), false);
  const cable = rope(), plat2 = plat.clone('liftPlatform2', root), cable2 = rope(); plat2.setEnabled(false); cable2.setEnabled(false);
  root.metadata = { lift: true, plat, plat2, rails, cable, cable2, sheaves, H: v === 'a' ? H + 0.77 : H + 0.3 }; // H: where the cage rope ends (+0.2)
  return root;
}

// ---------------------------------------------------------------- hand-cranked bucket hoist
// variant a: timber with iron fittings; variant b: yellow steel
export function buildEimerNeu(scene, opts = {}, v = 'a') {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('eimerzug', scene), h = 2.3, W = 1.15, B = -0.35, EH = 0.5;
  const beam = v === 'a' ? 'wood' : 'paint', beam2 = v === 'a' ? 'woodDark' : 'paint', t = v === 'a' ? 0.11 : 0.075;
  part(scene, 'ezFrame', root, ghost, (K) => {
    const { G, box, boltZ, ghost: g } = K;
    for (const z of [-0.55, 0.55]) {
      for (const s of [-1, 1]) { bar(G, beam, [s * W, B, z], [0, h + 0.04, z], t); box('frame', 0.24, 0.05, 0.2, s * (W - 0.14), 0.03, z, 0.008); if (!g) for (const a of [-0.07, 0.07]) G.cyl('steel', 0.035, 0.03, s * (W - 0.14) + a, 0.065, z, id, 6, UP); }
      bar(G, beam2, [-W * 0.71, 0.62, z], [W * 0.71, 0.62, z], 0.07);
      box('frame', 0.3, 0.26, 0.025, 0, h - 0.03, z + Math.sign(z) * (t / 2 + 0.012), 0.008);
      if (!g) for (const [x, y] of [[-0.09, h - 0.11], [0.09, h - 0.11], [0, h + 0.05], [-W * 0.64, 0.62], [W * 0.64, 0.62]]) boltZ(x, y, z + Math.sign(z) * (t / 2 + 0.03), 0.045);
    }
    bar(G, beam, [0, h, -0.68], [0, h, 0.68], 0.13); for (const z of [-0.66, 0.66]) box('frame', 0.16, 0.16, 0.03, 0, h, z, 0.008);
    for (const z of [-0.075, 0.075]) box('frame', 0.09, 0.24, 0.02, 0, h - 0.13, z, 0.006); // pulley fork
    G.cyl('steel', 0.04, 0.19, 0, h - 0.19, 0, id, 8, ALONG);
    // winch: two bearer beams, drum with rope turns, ratchet wheel and pawl
    for (const z of [-0.55, 0.55]) { bar(G, beam2, [-0.43, 1.3, z], [0.43, 1.3, z], 0.085); box('frame', 0.17, 0.17, 0.025, 0.3, 1.3, z + Math.sign(z) * 0.055, 0.008); }
    G.cyl('steel', 0.055, 1.2, 0.3, 1.3, 0.02, id, 8, ALONG);
    G.cyl(v === 'a' ? 'wood' : 'dark', 0.24, 0.48, 0.3, 1.3, 0, id, 18, ALONG);
    G.cyl('rope', 0.28, 0.26, 0.3, 1.3, 0, id, 18, ALONG);
    for (const z of [-0.22, 0.22]) G.cyl('frame', 0.34, 0.03, 0.3, 1.3, z, id, 18, ALONG);
    G.cyl('dark', 0.26, 0.025, 0.3, 1.3, 0.31, id, 14, ALONG); if (!g) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bar(G, 'dark', [0.3 + Math.cos(a) * 0.13, 1.3 + Math.sin(a) * 0.13, 0.31], [0.3 + Math.cos(a + 0.3) * 0.17, 1.3 + Math.sin(a + 0.3) * 0.17, 0.31], 0.025); }
    bar(G, 'wheel', [0.52, 1.52, 0.31], [0.38, 1.45, 0.31], 0.035);
    bar(G, 'rope', [0.19, 1.37, 0], [0.11, h - 0.2, 0], 0.025);
  });
  const pulley = part(scene, 'ezPulley', root, ghost, (K) => sheave(K.G, 0.17, 'dark', 'steel')); pulley.position.set(0, h - 0.19, 0);
  const crank = part(scene, 'ezCrank', root, ghost, (K) => { const G = K.G; bar(G, 'steel', [0, 0, 0], [0.42, 0, 0], 0.045); G.cyl('dark', 0.11, 0.07, 0, 0, 0, id, 10, ALONG); G.cyl('steel', 0.03, 0.18, 0.42, 0, 0.09, id, 8, ALONG); G.cyl(v === 'a' ? 'woodDark' : 'black', 0.065, 0.14, 0.42, 0, 0.1, id, 10, ALONG); });
  crank.position.set(0.3, 1.3, 0.6);
  const cable = part(scene, 'ezRope', root, ghost, (K) => K.G.cyl('rope', 0.03, 1, 0, 0, 0, id, 6, UP), false);
  const bucket = part(scene, 'ezBucket', root, ghost, (K) => {
    const G = K.G, n = 18, r = (y) => 0.21 + 0.07 * y / EH, P = (i, y, k = 0) => [Math.sin(i / n * TAU) * (r(y) + k), y, Math.cos(i / n * TAU) * (r(y) + k)];
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, N = [Math.sin(a), -0.14, Math.cos(a)];
      G.face('bucket', [P(i, 0.02), P(i + 1, 0.02), P(i + 1, EH), P(i, EH)], N, id);
      G.face('rust', [P(i, 0.04, -0.015), P(i + 1, 0.04, -0.015), P(i + 1, EH, -0.015), P(i, EH, -0.015)], N.map((q) => -q), id);
      G.face('rust', [[0, 0.04, 0], P(i, 0.04, -0.015), P(i + 1, 0.04, -0.015), [0, 0.04, 0]], [0, 1, 0], id);
      for (const [y, th] of [[0.06, 0.035], [0.25, 0.025], [EH, 0.04]]) bar(G, 'frame', P(i, y, 0.006), P(i + 1, y, 0.006), th); }
    for (const s of [-1, 1]) { G.cyl('frame', 0.09, 0.04, s * 0.29, EH - 0.05, 0, id, 10); bar(G, 'dark', [s * 0.3, EH - 0.05, 0], [s * 0.2, EH + 0.28, 0], 0.03); }
    bar(G, 'dark', [-0.2, EH + 0.28, 0], [0.2, EH + 0.28, 0], 0.03); G.cyl('dark', 0.09, 0.03, 0, EH + 0.32, 0, id, 10, ALONG);
  });
  const fill = BABYLON.MeshBuilder.CreateCylinder('ezFill', { diameter: 0.5, height: 0.04, tessellation: 16 }, scene); fill.material = ghost || M().dirtHeap; fill.parent = bucket; fill.position.y = EH - 0.05; fill.isPickable = false; fill.isVisible = false;
  root.metadata = { eimer: true, bucket, cable, crank, fill, pulley, H: h };
  return root;
}

// ---------------------------------------------------------------- solar module
function panel(G, R, ghost, w, h, x0 = 0, cells = G) { // framed panel with single cells, centred, tilted by R
  const bx = (mat, sx, sy, sz, x, y, z, c = 0.004) => (mat === 'cell' ? cells : G).box(mat, sx, sy, sz, ...R([x + x0, y, z]), id, c, R);
  bx('dark', w, 0.035, h, 0, 0, 0);
  for (const s of [-1, 1]) { bx('alu', w + 0.05, 0.065, 0.045, 0, 0.006, s * (h / 2 + 0.005), 0.008); bx('alu', 0.045, 0.065, h + 0.05, s * (w / 2 + 0.005), 0.006, 0, 0.008); }
  const nx = Math.round(w / 0.3), nz = Math.round(h / 0.27), cw = (w - 0.05) / nx, ch = (h - 0.05) / nz;
  if (ghost) return bx('cell', w - 0.05, 0.012, h - 0.05, 0, 0.024, 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) bx('cell', cw - 0.012, 0.01, ch - 0.012, -(w - 0.05) / 2 + (i + 0.5) * cw, 0.023, -(h - 0.05) / 2 + (j + 0.5) * ch, 0.002);
}
function solar(K, v, cells) {
  const { G, box, boltY, haz, ghost } = K, a = -0.6, c = Math.cos(a), s = Math.sin(a);
  const R = (q) => [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c], T = (q) => { const r = R(q); return [r[0], r[1] + 1.0, r[2]]; };
  const tilted = (q) => R(q); // rotation only
  const at = (base) => ({ box: (mat, w, h, d, x, y, z, tf, cc, Rb) => base.box(mat, w, h, d, x, y + 1.0, z, tf, cc, Rb) }), C = at(cells);
  if (v === 'a') { // fixed rack: two rows of posts on concrete blocks, rails under two modules
    for (const x of [-0.7, 0.7]) for (const [z, lz] of [[-0.42, -0.45], [0.42, 0.45]]) { const top = T([x, -0.07, lz]); box('concrete', 0.26, 0.11, 0.26, x, 0.055, top[2], 0.02); box('frame', 0.12, 0.02, 0.12, x, 0.12, top[2], 0.003); bar(G, 'steel', [x, 0.12, top[2]], top, 0.05); }
    for (const x of [-0.7, 0.7]) { bar(G, 'steel', T([x, -0.07, -0.58]), T([x, -0.07, 0.58]), 0.05); bar(G, 'frame', [x, 0.2, T([x, 0, -0.45])[2]], T([x, -0.07, 0.3]), 0.025); }
    for (const lz of [-0.34, 0.34]) bar(G, 'steel', T([-0.95, -0.05, lz]), T([0.95, -0.05, lz]), 0.04);
    for (const x of [-0.49, 0.49]) panel(at(G), tilted, ghost, 0.89, 1.18, x, C);
  } else { // one large module on a mast with a tracking head
    box('concrete', 0.56, 0.12, 0.56, 0, 0.06, 0, 0.025); box('frame', 0.3, 0.03, 0.3, 0, 0.135, 0, 0.005);
    if (!ghost) for (const x of [-0.11, 0.11]) for (const z of [-0.11, 0.11]) boltY(x, 0.16, z, 0.035);
    G.cyl('steel', 0.13, 0.66, 0, 0.47, 0, id, 14, UP); box('grey', 0.24, 0.14, 0.24, 0, 0.83, 0, 0.03); G.cyl('motor', 0.11, 0.2, 0.2, 0.83, 0, id, 12);
    for (const x of [-0.4, 0.4]) bar(G, 'frame', T([x, -0.07, -0.5]), T([x, -0.07, 0.5]), 0.06);
    bar(G, 'frame', T([-0.5, -0.08, 0]), T([0.5, -0.08, 0]), 0.08);
    panel(at(G), tilted, ghost, 1.85, 1.18, 0, C);
  }
  // inverter box with display and cable
  box('paint', 0.3, 0.32, 0.18, 0.45, 0.28, 0.2, 0.02); box('frame', 0.05, 0.14, 0.05, 0.45, 0.07, 0.2, 0.006); box('screen', 0.14, 0.08, 0.008, 0.45, 0.33, 0.294, 0.002);
  G.cyl('led', 0.028, 0.012, 0.4, 0.23, 0.295, id, 10, ALONG); if (!ghost) { haz([[0.33, 0.135, 0.292], [0.57, 0.135, 0.292], [0.57, 0.18, 0.292], [0.33, 0.18, 0.292]], [0, 0, 1], 1.5); bar(G, 'black', [0.45, 0.44, 0.2], T([0.45, -0.06, 0.15]), 0.025); }
}

// ---------------------------------------------------------------- geothermal plant
function flange(G, x, y, z, d, R) { G.cyl('frame', d, 0.05, x, y, z, id, 16, R); }
function handwheel(G, x, y, z, r) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = (i + 1) / 10 * TAU; bar(G, 'wheel', [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r], 0.028); } for (const a of [0, PI / 2]) bar(G, 'wheel', [x - Math.cos(a) * r, y, z - Math.sin(a) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], 0.02); }
function geo(K) {
  const { G, box, boltY, boltZ, haz, motor, ghost } = K;
  box('concrete', 5.1, 0.12, 2.3, -0.25, 0.06, 0, 0.03);
  // turbine hall: corrugated walls, gable roof, door, windows, two roof fans
  box('grey', 2.7, 1.9, 1.8, -0.1, 1.07, 0, 0.02);
  for (const s of [-1, 1]) { for (const x of [-1.45, 1.25]) box('frame', 0.09, 1.9, 0.09, x, 1.07, s * 0.9, 0.012);
    if (!ghost) for (let i = 1; i < 18; i++) box('whiteDark', 0.045, 1.8, 0.02, -1.45 + i * 0.15, 1.07, s * 0.905, 0.004); }
  for (const s of [-1, 1]) { G.box('paint', 2.9, 0.06, 1.06, -0.1, 2.17, s * 0.49, id, 0.012, rotX(s * 0.28)); box('paint', 2.74, 0.14, 0.04, -0.1, 1.98, s * 0.91, 0.008); }
  box('frame', 2.92, 0.07, 0.12, -0.1, 2.32, 0, 0.012);
  if (!ghost) for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) G.box('paint', 0.04, 0.035, 1.06, -1.5 + i * 0.35, 2.205, s * 0.49, id, 0.004, rotX(s * 0.28));
  box('dark', 0.62, 1.35, 0.03, -0.85, 0.8, 0.92, 0.006); box('paint', 0.56, 1.29, 0.03, -0.85, 0.8, 0.935, 0.006); box('dark', 0.03, 0.14, 0.03, -0.66, 0.8, 0.96, 0.005);
  for (const x of [0.05, 0.65]) { box('frame', 0.46, 0.4, 0.03, x, 1.35, 0.92, 0.006); box('lamp', 0.4, 0.34, 0.012, x, 1.35, 0.94, 0.003); box('frame', 0.025, 0.34, 0.012, x, 1.35, 0.95, 0.002); }
  if (!ghost) haz([[-1.12, 1.55, 0.94], [-0.58, 1.55, 0.94], [-0.58, 1.66, 0.94], [-1.12, 1.66, 0.94]], [0, 0, 1], 3);
  for (const x of [-0.6, 0.45]) { G.cyl('frame', 0.56, 0.16, x, 2.42, 0, id, 20, UP); G.cyl('black', 0.48, 0.02, x, 2.505, 0, id, 20, UP); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bar(G, 'steel', [x, 2.52, 0], [x + Math.cos(a) * 0.23, 2.52, Math.sin(a) * 0.23], 0.04); } G.cyl('dark', 0.11, 0.05, x, 2.53, 0, id, 10, UP); }
  // heat exchanger lying on two saddles
  for (const z of [-0.5, 0.5]) box('frame', 0.7, 0.5, 0.16, -2.15, 0.37, z, 0.02);
  G.cyl('white', 0.8, 1.7, -2.15, 0.96, 0, id, 24, ALONG);
  for (const z of [-0.88, 0.88]) { G.cyl('whiteDark', 0.68, 0.1, -2.15, 0.96, z, id, 24, ALONG); }
  for (const z of [-0.8, 0, 0.8]) flange(G, -2.15, 0.96, z, 0.86, ALONG);
  if (!ghost) haz([[-2.56, 0.9, -0.3], [-2.56, 0.9, 0.3], [-2.56, 1.02, 0.3], [-2.56, 1.02, -0.3]], [-1, 0, 0], 3);
  // two wellheads with valves and hand wheels, pipes over to the hall
  for (const z of [-0.55, 0.55]) {
    const m = z > 0 ? 'pipeHot' : 'pipe';
    G.cyl('frame', 0.46, 0.1, 2.0, 0.17, z, id, 20, UP); if (!ghost) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; boltY(2.0 + Math.cos(a) * 0.18, 0.235, z + Math.sin(a) * 0.18, 0.045); }
    G.cyl(m, 0.24, 1.6, 2.0, 0.95, z, id, 16, UP); for (const y of [0.4, 0.75, 1.25]) flange(G, 2.0, y, z, 0.36, UP);
    box(m, 0.3, 0.26, 0.3, 2.0, 1.0, z, 0.06); G.cyl('steel', 0.04, 0.22, 2.2, 1.0, z, id, 8); handwheel(G, 2.3, 1.0, z, 0.12);
    G.cyl('steel', 0.04, 0.2, 2.0, 1.85, z, id, 8, UP); handwheel(G, 2.0, 1.97, z, 0.15);
    bar(G, m, [1.95, 1.62, z], [1.23, 1.62, z], 0.17); flange(G, 1.32, 1.62, z, 0.3);
    G.cyl('chrome', 0.13, 0.04, 1.65, 1.82, z + 0.02, id, 14, ALONG); bar(G, 'steel', [1.65, 1.7, z], [1.65, 1.8, z], 0.025);
  }
  // pipe from the hall over to the heat exchanger, pump
  bar(G, 'pipe', [-1.42, 1.65, -0.4], [-2.15, 1.65, -0.4], 0.17); bar(G, 'pipe', [-2.15, 1.65, -0.4], [-2.15, 1.34, -0.4], 0.17); flange(G, -1.55, 1.65, -0.4, 0.3);
  motor(1.6, 0.33, 0, 0.3, 0.34, 1); box('frame', 0.55, 0.08, 0.38, 1.62, 0.16, 0, 0.012);
  bar(G, 'black', [1.45, 0.33, 0], [1.26, 0.6, 0], 0.07);
}

export function buildSolarNeu(scene, ghost, v = 'a') {
  const C = kit(ghost), root = part(scene, 'pl_solar', null, ghost, (K) => solar(K, v, C.G));
  const glass = pbr('solarCells', { color: '#1b2a5c', metallic: 0.5, roughness: 0.2 }); // the deep blue of the old module
  for (const m of emit(scene, C.G, root, ghost, 'solar_cells_')) if (!ghost) { m.material = glass; m.useVertexColors = false; }
  root.metadata = { cableY: 0.4 }; return root;
}
export function buildGeoNeu(scene, ghost) { const root = part(scene, 'pl_geothermie', null, ghost, geo); root.metadata = { cableY: 1.6 }; return root; }
