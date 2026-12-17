// Lift, solar module and geothermal plant (and a draft of the bucket hoist as a crane, not used by the game yet) in the look of the excavator, belts and power parts.
// Footprints, heights, cable points and moving parts (platform, bucket, rope, crank) stay as before.
import { UP, rotZ } from './belt.js';
import { emit, id, ALONG, rotX } from './becher.js';
import { kit } from './maschinen.js';
import { FAM } from './srad.js';
import { fold, bar } from './strom.js';
import { addCaster } from './geo.js';
import { M, pbr } from './materials.js';

const PI = Math.PI, TAU = PI * 2;
for (const [k, v] of Object.entries({ bucketDuct: ['lack', '#d9731a'], cell: ['lack', '#050c2c'], alu: ['blank', '#c5cacd'], pipe: ['blank', '#b4b9bc'], pipeHot: ['lack', '#a8321f'], wheel: ['lack', '#b3261b'] })) if (!FAM[k]) FAM[k] = v;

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
// headframe tower with two rope wheels, winch behind it (local +z)
function headframe(K, sheaves) {
  const { G, box, boltY, haz, motor, ghost } = K;
  for (const x of [-O, O]) for (const z of [-O, O]) { box('concrete', 0.26, 0.1, 0.26, x, 0.05, z, 0.015); box('frame', 0.18, 0.02, 0.18, x, 0.11, z, 0.003); if (!ghost) for (const a of [-0.06, 0.06]) for (const b of [-0.06, 0.06]) boltY(x + a, 0.13, z + b, 0.028); }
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
  // control box at the entrance, gate posts
  box('grey', 0.2, 0.3, 0.1, O, 1.15, -O - 0.09, 0.015); G.cyl('led', 0.035, 0.012, O - 0.04, 1.23, -O - 0.145, id, 10, ALONG); G.cyl('lampRed', 0.035, 0.012, O + 0.04, 1.23, -O - 0.145, id, 10, ALONG);
  if (!ghost) for (const s of [-1, 1]) haz([[s * O - 0.06, 0.25, -O - 0.058], [s * O + 0.06, 0.25, -O - 0.058], [s * O + 0.06, 0.75, -O - 0.058], [s * O - 0.06, 0.75, -O - 0.058]], [0, 0, -1], 1);
}
export function buildLift(scene, opts = {}) {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('lift', scene), wheels = [];
  part(scene, 'liftFrame', root, ghost, (K) => headframe(K, wheels));
  const sheaves = wheels.map(([x, y, z, r]) => { const n = part(scene, 'liftWheel', root, ghost, (K) => sheave(K.G, r)); n.position.set(x, y, z); return n; });
  const rails = [-0.55, 0.55].map((x) => { const n = part(scene, 'liftRail', root, ghost, (K) => { K.box('steel', 0.03, 1, 0.09, 0, 0, 0, 0.004); K.box('frame', 0.07, 1, 0.025, 0, 0, 0.055, 0.003); }, false); n.position.set(x, 0, O - 0.06); return n; });
  const plat = part(scene, 'liftPlatform', root, ghost, cage);
  const rope = () => part(scene, 'liftCable', root, ghost, (K) => K.G.cyl('rope', 0.03, 1, 0, 0, 0, id, 6, UP), false);
  const cable = rope(), plat2 = plat.clone('liftPlatform2', root), cable2 = rope(); plat2.setEnabled(false); cable2.setEnabled(false);
  root.metadata = { lift: true, plat, plat2, rails, cable, cable2, sheaves, H: H + 0.77 }; // H: where the cage rope ends (+0.2)
  return root;
}

// ---------------------------------------------------------------- hand-cranked bucket hoist
// variant a: timber with iron fittings; variant b: yellow steel
// Bucket hoist as a crane, footed on one side only. Root origin = centre of the pit (the bucket hangs there),
// the foot stands R to the side (local -x). v 'a': hand-cranked slewing post (R 1.7), v 'b': electric derrick with counterweight (R 2.5).
export function buildKran(scene, opts = {}, v = 'a') {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('eimerzug', scene), EH = 0.5;
  const A = v === 'a', R = A ? 1.7 : 2.5, h = A ? 2.35 : 2.8, wy = A ? 1.15 : 0.82, wx = A ? -R + 0.02 : -R - 0.55, wz = A ? 0.3 : 0.5;
  part(scene, 'ezFrame', root, ghost, (K) => {
    const { G, box, boltY, boltZ, haz, ghost: g } = K;
    const pad = (x, z, s = 0.3) => { box('concrete', s, 0.1, s, x, 0.05, z, 0.015); box('frame', s * 0.7, 0.02, s * 0.7, x, 0.11, z, 0.003); if (!g) for (const a of [-1, 1]) for (const c of [-1, 1]) boltY(x + a * s * 0.25, 0.125, z + c * s * 0.25, 0.035); };
    const drum = (x, y) => { G.cyl('steel', 0.05, 0.56, x, y, wz - 0.22, id, 8, ALONG); G.cyl('dark', 0.2, 0.26, x, y, wz - 0.22, id, 16, ALONG); G.cyl('rope', 0.23, 0.18, x, y, wz - 0.22, id, 16, ALONG); for (const z of [-0.14, 0.14]) G.cyl('frame', 0.28, 0.025, x, y, wz - 0.22 + z, id, 18, ALONG); G.cyl('dark', 0.2, 0.02, x, y, wz - 0.05, id, 12, ALONG); };
    if (A) {
      // base plate with two legs towards the pit and a counterweight behind
      box('frame', 0.7, 0.04, 0.7, -R, 0.12, 0, 0.008); for (const z of [-0.45, 0.45]) { bar(G, 'paint', [-R - 0.55, 0.13, z], [-R + 0.3, 0.13, z], 0.1); pad(-R + 0.3, z, 0.24); }
      bar(G, 'paint', [-R - 0.5, 0.13, -0.45], [-R - 0.5, 0.13, 0.45], 0.1); box('concrete', 0.34, 0.3, 0.8, -R - 0.5, 0.33, 0, 0.02); haz([[-R - 0.33, 0.2, 0.4], [-R - 0.33, 0.2, -0.4], [-R - 0.33, 0.3, -0.4], [-R - 0.33, 0.3, 0.4]], [1, 0, 0], 5);
      // mast, jib and brace
      G.cyl('paint', 0.15, h - 0.1, -R, (h + 0.1) / 2, 0, id, 16, UP); for (const y of [0.3, 1.5, h - 0.05]) G.cyl('frame', 0.2, 0.07, -R, y, 0, id, 16, UP);
      for (const s of [-1, 1]) bar(G, 'paint', [-R, 0.85, s * 0.04], [-R - 0.45, 0.16, s * 0.4], 0.05);
      box('paint', R + 0.2, 0.13, 0.09, -R / 2 + 0.1, h + 0.02, 0, 0.012); box('frame', 0.05, 0.17, 0.13, 0.22, h + 0.02, 0, 0.008);
      bar(G, 'paint', [-R, 1.55, 0], [-R * 0.38, h - 0.03, 0], 0.08);
      for (const z of [-0.06, 0.06]) { box('frame', 0.09, 0.2, 0.02, 0, h - 0.11, z, 0.006); box('frame', 0.09, 0.16, 0.02, -R + 0.12, h - 0.09, z, 0.006); }
      G.cyl('steel', 0.04, 0.17, 0, h - 0.19, 0, id, 8, ALONG); G.cyl('steel', 0.13, 0.05, -R + 0.12, h - 0.11, 0, id, 14, ALONG);
      // winch on the mast
      box('frame', 0.22, 0.36, 0.05, -R + 0.02, wy, 0.09, 0.008); drum(wx, wy);
      bar(G, 'rope', [wx + 0.11, wy, 0], [-R + 0.17, h - 0.1, 0], 0.022); bar(G, 'rope', [-R + 0.12, h - 0.045, 0], [0, h - 0.04, 0], 0.022);
      for (const y of [1.55, 0.9]) if (!g) boltZ(-R, y, 0.09, 0.05);
    } else {
      // electric drive: gearbox and finned motor beside the drum, control box with lamp on the mast
      box('frame', 0.2, 0.2, 0.22, wx - 0.24, wy, wz - 0.22, 0.02); K.motor(wx - 0.5, wy, wz - 0.22, 0.2, 0.28, -1); box('frame', 0.5, 0.05, 0.3, wx - 0.4, wy - 0.15, wz - 0.22, 0.008);
      K.cabinet(-R + 0.14, 1.25, 0, 1);
      const bx = -R - 1.0, top = 3.35;
      // ground frame with stone counterweights at the back
      for (const z of [-0.6, 0.6]) { bar(G, 'paint', [bx - 0.15, 0.17, z], [-R + 0.35, 0.17, z], 0.13); pad(-R + 0.25, z); pad(bx, z); }
      for (const x of [bx, -R - 0.45, -R]) bar(G, 'paint', [x, 0.17, -0.6], [x, 0.17, 0.6], 0.11);
      for (const [x, y, z, w] of [[bx + 0.02, 0.38, -0.3, 0.55], [bx + 0.02, 0.38, 0.3, 0.55], [bx + 0.02, 0.68, 0, 0.62]]) { box('concrete', 0.42, 0.29, w, x, y, z, 0.03); box('frame', 0.03, 0.04, 0.18, x, y + 0.16, z, 0.006); }
      haz([[-R + 0.43, 0.11, 0.6], [-R + 0.43, 0.11, -0.6], [-R + 0.43, 0.23, -0.6], [-R + 0.43, 0.23, 0.6]], [1, 0, 0], 8);
      // mast with back stays and side braces
      box('paint', 0.16, top - 0.2, 0.16, -R, (top + 0.2) / 2, 0, 0.015); box('frame', 0.24, 0.1, 0.24, -R, top + 0.03, 0, 0.012);
      for (const z of [-0.6, 0.6]) { bar(G, 'paint', [-R, 1.7, z * 0.12], [-R, 0.22, z * 0.9], 0.055); bar(G, 'dark', [-R, top, z * 0.1], [bx + 0.05, 0.25, z * 0.85], 0.035); }
      // lattice jib from the mast foot to above the pit, held by a tie rod
      const J0 = [-R + 0.08, 0.6], J1 = [-0.02, h + 0.06], N = 9, dx = J1[0] - J0[0], dy = J1[1] - J0[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      const P = (t, s, z) => { const w = 0.13 * Math.min(1, 0.25 + Math.min(t, 1 - t) * 3.2); return [J0[0] + dx * t + nx * s * w, J0[1] + dy * t + ny * s * w, z * (1 - 0.55 * t)]; };
      for (const z of [-0.2, 0.2]) for (const s of [-1, 1]) for (let i = 0; i < N; i++) bar(G, 'paint', P(i / N, s, z), P((i + 1) / N, s, z), 0.045);
      for (const z of [-0.2, 0.2]) for (let i = 0; i < N; i++) { bar(G, 'paint', P(i / N, i % 2 ? 1 : -1, z), P((i + 1) / N, i % 2 ? -1 : 1, z), 0.022); }
      for (let i = 1; i < N; i += 2) for (const s of [-1, 1]) bar(G, 'paint', P(i / N, s, -0.2), P(i / N, s, 0.2), 0.022);
      G.cyl('frame', 0.09, 0.5, J0[0], J0[1], 0, id, 10, ALONG);
      for (const z of [-0.075, 0.075]) box('frame', 0.12, 0.28, 0.02, 0, h - 0.1, z, 0.006); G.cyl('steel', 0.04, 0.19, 0, h - 0.19, 0, id, 8, ALONG);
      bar(G, 'dark', [-R, top, 0], [-0.03, h + 0.04, 0], 0.035);
      // winch on the ground frame, rope over the mast head to the jib tip
      for (const z of [wz - 0.4, wz - 0.04]) for (const s of [-1, 1]) bar(G, 'frame', [wx + s * 0.2, 0.22, z], [wx, wy, z], 0.05);
      drum(wx, wy);
      G.cyl('steel', 0.14, 0.05, -R, top + 0.14, 0, id, 14, ALONG);
      bar(G, 'rope', [wx, wy + 0.11, 0], [-R - 0.04, top + 0.19, 0], 0.022); bar(G, 'rope', [-R, top + 0.21, 0], [0, h - 0.03, 0], 0.022);
    }
  });
  const pulley = part(scene, 'ezPulley', root, ghost, (K) => sheave(K.G, A ? 0.15 : 0.18, 'dark', 'steel')); pulley.position.set(0, h - 0.19, 0);
  const crank = part(scene, 'ezCrank', root, ghost, (K) => { const G = K.G; if (A) { bar(G, 'steel', [0, 0, 0], [0.34, 0, 0], 0.045); G.cyl('dark', 0.11, 0.07, 0, 0, 0, id, 10, ALONG); G.cyl('steel', 0.03, 0.18, 0.34, 0, 0.09, id, 8, ALONG); G.cyl('black', 0.065, 0.12, 0.34, 0, 0.12, id, 10, ALONG); }
    else { G.cyl('dark', 0.17, 0.04, 0, 0, 0, id, 14, ALONG); for (let i = 0; i < 3; i++) bar(G, 'wheel', [0, 0, 0.025], [Math.cos(i * TAU / 3) * 0.08, Math.sin(i * TAU / 3) * 0.08, 0.025], 0.025); } }); // turning drum end
  crank.position.set(wx, wy, wz);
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
  if (!A) bucket.scaling.setAll(1.25); // the 400 kg bucket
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
function solar(K, cells) {
  const { G, box, boltY, haz, ghost } = K, a = -0.6, c = Math.cos(a), s = Math.sin(a);
  const R = (q) => [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c], T = (q) => { const r = R(q); return [r[0], r[1] + 1.0, r[2]]; };
  const tilted = (q) => R(q); // rotation only
  const at = (base) => ({ box: (mat, w, h, d, x, y, z, tf, cc, Rb) => base.box(mat, w, h, d, x, y + 1.0, z, tf, cc, Rb) }), C = at(cells);
  { // fixed rack: two rows of posts on concrete blocks, rails under two modules
    for (const x of [-0.7, 0.7]) for (const [z, lz] of [[-0.42, -0.45], [0.42, 0.45]]) { const top = T([x, -0.07, lz]); box('concrete', 0.26, 0.11, 0.26, x, 0.055, top[2], 0.02); box('frame', 0.12, 0.02, 0.12, x, 0.12, top[2], 0.003); bar(G, 'steel', [x, 0.12, top[2]], top, 0.05); }
    for (const x of [-0.7, 0.7]) { bar(G, 'steel', T([x, -0.07, -0.58]), T([x, -0.07, 0.58]), 0.05); bar(G, 'frame', [x, 0.2, T([x, 0, -0.45])[2]], T([x, -0.07, 0.3]), 0.025); }
    for (const lz of [-0.34, 0.34]) bar(G, 'steel', T([-0.95, -0.05, lz]), T([0.95, -0.05, lz]), 0.04);
    for (const x of [-0.49, 0.49]) panel(at(G), tilted, ghost, 0.89, 1.18, x, C);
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

let glassMat = null;
export function buildSolar(scene, ghost) {
  const C = kit(ghost), root = part(scene, 'pl_solar', null, ghost, (K) => solar(K, C.G));
  const glass = glassMat || (glassMat = pbr('solarCells', { color: '#1b2a5c', metallic: 0.5, roughness: 0.2 })); // deep blue glass
  for (const m of emit(scene, C.G, root, ghost, 'solar_cells_')) if (!ghost) { m.material = glass; m.useVertexColors = false; }
  root.metadata = { cableY: 0.4 }; return root;
}
export function buildGeo(scene, ghost) { const root = part(scene, 'pl_geothermie', null, ghost, geo); root.metadata = { cableY: 1.6 }; return root; }

// ---------------------------------------------------------------- drafts: water pump and mine fan (not used by the game yet)
function hose(G, mat, pts, d) { // round tube along a smooth curve through the points
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], path = [];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    path.push(p1.map((v, j) => 0.5 * (2 * v + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * v + 4 * p2[j] - p3[j]) * t * t + (3 * v - p0[j] - 3 * p2[j] + p3[j]) * t * t * t))); }
  path.push(pts[pts.length - 1]);
  const m = 10, frame = (k) => { const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
    const ref = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], u = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]], ul = Math.hypot(...u), U = u.map((q) => q / ul), W = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]];
    return (i) => { const an = i / m * TAU; return U.map((q, j) => q * Math.cos(an) + W[j] * Math.sin(an)); }; };
  for (let k = 0; k + 1 < path.length; k++) { const A = frame(k), B = frame(k + 1), P = (F, c, i) => c.map((v, j) => v + F(i)[j] * d / 2);
    for (let i = 0; i < m; i++) G.face(mat, [P(A, path[k], i), P(A, path[k], i + 1), P(B, path[k + 1], i + 1), P(B, path[k + 1], i)], A(i + 0.5), id); }
}
function ring(G, mat, r, th, at, plane = 'xy', n = 24) {
  const P = (i) => { const a = i / n * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r; return plane === 'xy' ? [at[0] + c, at[1] + s, at[2]] : plane === 'zy' ? [at[0], at[1] + s, at[2] + c] : [at[0] + c, at[1], at[2] + s]; };
  for (let i = 0; i < n; i++) bar(G, mat, P(i), P(i + 1), th);
}
export function buildPumpNeu(scene, opts = {}, v = 'a') {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('pumpe', scene);
  part(scene, 'puBody', root, ghost, (K) => {
    const { G, box, boltY, haz, motor, cabinet, ghost: g } = K;
    if (v === 'a') { // horizontal centrifugal pump on a skid
      for (const z of [-0.24, 0.24]) box('frame', 1.15, 0.07, 0.07, 0, 0.035, z, 0.01);
      for (const x of [-0.5, 0, 0.5]) box('frame', 0.07, 0.05, 0.55, x, 0.075, 0, 0.008);
      box('dark', 1.0, 0.025, 0.44, 0, 0.11, 0, 0.004); haz([[-0.57, 0.01, -0.277], [0.57, 0.01, -0.277], [0.57, 0.06, -0.277], [-0.57, 0.06, -0.277]], [0, 0, -1], 7);
      for (const x of [-0.42, -0.14]) box('frame', 0.07, 0.09, 0.3, x, 0.16, 0, 0.008);
      motor(-0.28, 0.36, 0, 0.32, 0.38, -1);
      box('paint', 0.17, 0.17, 0.2, 0.03, 0.34, 0, 0.03); // coupling guard
      G.cyl('wheel', 0.46, 0.16, 0.22, 0.36, 0, id, 24); G.cyl('frame', 0.5, 0.035, 0.22, 0.36, 0, id, 24); G.cyl('steel', 0.16, 0.08, 0.34, 0.36, 0, id, 14); // volute
      box('frame', 0.16, 0.2, 0.26, 0.22, 0.16, 0, 0.012);
      // suction side: flange, black hose down to the strainer basket
      G.cyl('steel', 0.19, 0.035, 0.39, 0.36, 0, id, 14); hose(G, 'black', [[0.38, 0.36, 0], [0.55, 0.36, 0], [0.7, 0.26, 0.06], [0.76, 0.1, 0.16], [0.72, 0.07, 0.34]], 0.11);
      G.cyl('rust', 0.2, 0.2, 0.7, 0.07, 0.42, id, 14, ALONG); for (let i = 0; i < 3; i++) ring(G, 'dark', 0.105, 0.015, [0.7, 0.07, 0.36 + i * 0.06], 'xy', 14);
      // pressure side: pipe up with flanges, hand wheel and gauge
      G.cyl('pipe', 0.11, 0.62, 0.22, 0.86, 0, id, 14, UP); for (const y of [0.6, 0.98, 1.16]) G.cyl('steel', 0.18, 0.035, 0.22, y, 0, id, 14, UP);
      hose(G, 'black', [[0.22, 1.16, 0], [0.22, 1.34, 0], [0.12, 1.45, 0.02], [-0.02, 1.5, 0.02]], 0.1);
      G.cyl('steel', 0.035, 0.14, 0.22, 0.8, -0.1, id, 8, ALONG); ring(G, 'wheel', 0.085, 0.018, [0.22, 0.8, -0.17], 'xy', 16); bar(G, 'wheel', [0.135, 0.8, -0.17], [0.305, 0.8, -0.17], 0.015); bar(G, 'wheel', [0.22, 0.715, -0.17], [0.22, 0.885, -0.17], 0.015);
      G.cyl('steel', 0.11, 0.035, 0.22, 1.05, -0.1, id, 16, ALONG); if (!g) G.cyl('alu', 0.085, 0.008, 0.22, 1.05, -0.12, id, 16, ALONG);
      // switch post
      box('frame', 0.05, 0.62, 0.05, -0.52, 0.42, 0.2, 0.006); cabinet(-0.52, 0.82, 0.2, -1);
    } else { // portable engine-style pump in a yellow tube frame
      const T = 0.045, W = 0.42, D = 0.3, H = 0.82;
      for (const z of [-D, D]) { hose(G, 'paint', [[-W, 0.06, z], [-W, H - 0.1, z], [-W + 0.1, H, z], [W - 0.1, H, z], [W, H - 0.1, z], [W, 0.06, z]], T); bar(G, 'paint', [-W, 0.09, z], [W, 0.09, z], T); }
      for (const x of [-W, W]) bar(G, 'paint', [x, 0.09, -D], [x, 0.09, D], T); for (const x of [-W + 0.1, W - 0.1]) bar(G, 'paint', [x, H, -D], [x, H, D], T);
      for (const x of [-W, W]) for (const z of [-D, D]) box('black', 0.09, 0.05, 0.09, x, 0.025, z, 0.008);
      box('frame', 2 * W, 0.04, 2 * D - 0.08, 0, 0.12, 0, 0.006);
      motor(-0.14, 0.33, 0, 0.3, 0.32, -1);
      box('dark', 0.3, 0.12, 0.3, -0.14, 0.58, 0, 0.03); G.cyl('black', 0.07, 0.05, -0.2, 0.66, 0.06, id, 10, UP); // tank / terminal box
      G.cyl('wheel', 0.4, 0.17, 0.2, 0.34, 0, id, 24); G.cyl('frame', 0.44, 0.03, 0.2, 0.34, 0, id, 24); G.cyl('steel', 0.14, 0.09, 0.33, 0.34, 0, id, 12);
      hose(G, 'black', [[0.34, 0.34, 0], [0.52, 0.32, 0], [0.66, 0.2, -0.08], [0.72, 0.07, -0.24], [0.66, 0.07, -0.44]], 0.11); G.cyl('rust', 0.19, 0.18, 0.62, 0.08, -0.5, id, 14, ALONG);
      G.cyl('pipe', 0.1, 0.2, 0.2, 0.62, 0, id, 12, UP); G.cyl('steel', 0.17, 0.035, 0.2, 0.7, 0, id, 14, UP);
      hose(G, 'black', [[0.2, 0.72, 0], [0.2, 0.93, 0], [0.34, 1.02, 0], [0.52, 1.0, 0], [0.6, 0.9, 0.02]], 0.095);
      for (let k = 0; k < 3; k++) ring(G, 'black', 0.24 - k * 0.012, 0.07, [-0.62, 0.05 + k * 0.065, 0.1], 'xz', 20); // spare hose coil
    }
  });
  return root;
}
export function buildFanNeu(scene, opts = {}, v = 'a') {
  const ghost = opts.ghostMat, root = new BABYLON.TransformNode('luefter', scene), y = 0.72, R = 0.42;
  const zc = v === 'a' ? 0 : -0.05;
  part(scene, 'faBody', root, ghost, (K) => {
    const { G, box, boltY, haz, cabinet, ghost: g } = K;
    // skid and saddles
    for (const x of [-0.34, 0.34]) { box('frame', 0.08, 0.07, 0.8, x, 0.035, zc, 0.01); for (const z of [-0.18, 0.18]) bar(G, 'frame', [x, 0.07, zc + z], [x * 0.75, y - R * 0.72, zc + z], 0.055); }
    for (const z of [-0.3, 0.3]) box('frame', 0.76, 0.05, 0.07, 0, 0.075, zc + z, 0.008);
    haz([[-0.38, 0.005, zc - 0.405], [0.38, 0.005, zc - 0.405], [0.38, 0.07, zc - 0.405], [-0.38, 0.07, zc - 0.405]], [0, 0, -1], 6);
    // casing: ring of sheets, open front and back
    const n = 24, P = (i, z, r) => [Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r, zc + z];
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, N = [Math.cos(a), Math.sin(a), 0];
      G.face('paint', [P(i, -0.24, R), P(i + 1, -0.24, R), P(i + 1, 0.24, R), P(i, 0.24, R)], N, id);
      G.face('dark', [P(i, -0.24, R - 0.015), P(i + 1, -0.24, R - 0.015), P(i + 1, 0.24, R - 0.015), P(i, 0.24, R - 0.015)], N.map((q) => -q), id);
      G.face('paint', [P(i, 0.24, R), P(i + 1, 0.24, R), P(i + 1, 0.33, R + 0.07), P(i, 0.33, R + 0.07)], N, id); // intake bell
      G.face('dark', [P(i, 0.24, R - 0.015), P(i + 1, 0.24, R - 0.015), P(i + 1, 0.33, R + 0.055), P(i, 0.33, R + 0.055)], N.map((q) => -q), id); }
    for (const [z, r] of [[-0.24, R], [-0.08, R], [0.24, R], [0.33, R + 0.063]]) ring(G, 'frame', r + 0.005, 0.03, [0, y, zc + z]);
    // guard grille in front
    for (const r of [0.13, 0.25, 0.37]) ring(G, 'steel', r, 0.012, [0, y, zc + 0.3]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; bar(G, 'steel', [0, y, zc + 0.3], [Math.cos(a) * (R + 0.02), y + Math.sin(a) * (R + 0.02), zc + 0.3], 0.012); }
    G.cyl('motor', 0.22, 0.22, 0, y, zc - 0.11, id, 18, ALONG); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; bar(G, 'dark', [0, y, zc - 0.18], [Math.cos(a) * R, y + Math.sin(a) * R, zc - 0.18], 0.035); }
    // lifting eye, switch box
    ring(G, 'steel', 0.05, 0.018, [0, y + R + 0.05, zc], 'xy', 12);
    cabinet(R + 0.02, y - 0.05, zc - 0.06, 1);
    if (v === 'b') { // flexible ventilation duct off the back, bending down to the ground
      const path = [[0, y, -0.29], [0, y, -0.5], [0, y - 0.05, -0.72], [0.02, y - 0.18, -0.9], [0.06, y - 0.34, -1.02], [0.14, y - 0.45, -1.14], [0.28, y - 0.47, -1.26], [0.46, y - 0.47, -1.32]];
      const m = 18, rd = 0.27;
      const frame = (k) => { const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t), d = t.map((q) => q / l);
        const u = [-d[2], 0, d[0]], ul = Math.hypot(...u) || 1, U = u.map((q) => q / ul), W = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]];
        return (i, r) => { const an = i / m * TAU, c = Math.cos(an), s = Math.sin(an); return path[k].map((q, j) => q + (U[j] * c + W[j] * s) * r); }; };
      for (let k = 0; k + 1 < path.length; k++) { const A = frame(k), B = frame(k + 1);
        for (let i = 0; i < m; i++) { const q = [A(i, rd), A(i + 1, rd), B(i + 1, rd), B(i, rd)], an = (i + 0.5) / m * TAU, N = A(i, 1).map((v2, j) => v2 - path[k][j]);
          G.face('bucketDuct', q, N, id); G.face('black', q, N.map((v2) => -v2), id); bar(G, 'black', A(i, rd + 0.008), A(i + 1, rd + 0.008), 0.022); } }
      const E = frame(path.length - 1); for (let i = 0; i < m; i++) bar(G, 'steel', E(i, rd + 0.012), E(i + 1, rd + 0.012), 0.03);
    }
  });
  const rotor = part(scene, 'faRotor', root, ghost, (K) => { const G = K.G;
    G.cyl('dark', 0.15, 0.1, 0, 0, 0, id, 14, ALONG); G.cyl('steel', 0.06, 0.05, 0, 0, 0.07, id, 10, ALONG);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, P = (r, da, z) => [Math.cos(a + da) * r, Math.sin(a + da) * r, z];
      const q = [P(0.07, -0.1, -0.03), P(0.37, -0.14, -0.04), P(0.37, 0.2, 0.05), P(0.07, 0.3, 0.04)];
      G.face('alu', q, [0, 0, 1], id); G.face('alu', q, [0, 0, -1], id); }
  });
  rotor.position.set(0, y, zc + 0.08); root.metadata = { rotor };
  return root;
}
