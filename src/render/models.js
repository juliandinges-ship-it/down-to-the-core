// Procedural props: hand tools and buckets (placeholders until real models are imported).
import { buildSrad, buildSradGhost } from './srad.js';
import { box, cyl, sphere, addCaster } from './geo.js';
import { M, pbr } from './materials.js';
import { wear } from './wear.js';
import { hasModel, place, localPoint } from './library.js';
import { pieceLen, pointAt } from '../game/rails.js';

// Tool node: grip at origin, tool extends along local -y.
export function buildTool(id, scene, name = 'tool') {
  const m = M();
  const root = new BABYLON.TransformNode(name + '_' + id, scene);
  const modelId = id === 'spitzhacke_plus' ? 'spitzhacke' : id;
  if (hasModel('werkzeug_' + modelId)) {
    // model: grip at origin, head along +Y, working side +Z → turn upside down (about Z) to match "extends along -y"
    const holder = new BABYLON.TransformNode('toolHolder', scene); holder.parent = root; holder.rotation.z = Math.PI;
    const c = place('werkzeug_' + modelId, scene, { parent: holder, cast: id !== 'loeffel' });
    if (id === 'spitzhacke_plus') holder.scaling.setAll(1.08); // a bit heavier
    return root;
  }
  const sc = (mesh, s) => { mesh.scaling.set(s[0], s[1], s[2]); return mesh; };
  switch (id) {
    case 'loeffel':
      cyl('h', 0.016, 0.012, 0.2, root, [0, -0.08, 0], m.toolMetal);
      sc(sphere('b', 0.055, root, [0, -0.2, 0.01], m.toolMetal, 12), [1, 1.4, 0.4]);
      break;
    case 'kinderschaufel':
      cyl('h', 0.032, 0.032, 0.32, root, [0, -0.12, 0], m.plasticRed);
      box('b', 0.15, 0.17, 0.02, root, [0, -0.35, 0.02], m.plasticBlue, [0.25, 0, 0]);
      break;
    case 'gartenschaufel':
      cyl('h', 0.038, 0.034, 0.13, root, [0, -0.03, 0], m.toolWood);
      cyl('s', 0.014, 0.014, 0.08, root, [0, -0.13, 0], m.toolMetal);
      sc(sphere('b', 0.12, root, [0, -0.25, 0.015], m.toolMetal, 12), [0.85, 1.5, 0.18]);
      break;
    case 'schaufel':
      cyl('h', 0.04, 0.04, 1.0, root, [0, -0.3, 0], m.toolWood);
      box('g', 0.14, 0.035, 0.035, root, [0, 0.2, 0], m.toolWood);
      box('b', 0.27, 0.32, 0.02, root, [0, -0.93, 0.04], m.toolMetal, [0.22, 0, 0]);
      break;
    case 'spaten':
      cyl('h', 0.04, 0.04, 0.95, root, [0, -0.28, 0], m.toolWood);
      box('g', 0.16, 0.04, 0.04, root, [0, 0.2, 0], m.toolWood);
      box('b', 0.2, 0.3, 0.018, root, [0, -0.9, 0], m.toolMetal);
      break;
    case 'spitzhacke':
      cyl('h', 0.042, 0.038, 0.85, root, [0, -0.3, 0], m.toolWood);
      // head lies in the swing plane (forward/back), points slightly curved towards the grip
      cyl('p1', 0.0, 0.07, 0.36, root, [0, -0.69, 0.18], m.toolMetal, [Math.PI / 2 - 0.25, 0, 0]);
      cyl('p2', 0.03, 0.07, 0.3, root, [0, -0.69, -0.15], m.toolMetal, [-Math.PI / 2 + 0.25, 0, 0]);
      box('eye', 0.075, 0.1, 0.08, root, [0, -0.72, 0], m.toolMetal);
      break;
    case 'presslufthammer': {
      // T-handle at the grip, body and chisel pointing down (-y)
      const y = pwrMat();
      box('th', 0.42, 0.045, 0.045, root, [0, 0.0, 0], m.steelDark);
      box('body', 0.13, 0.42, 0.13, root, [0, -0.25, 0], y);
      cyl('cyl', 0.1, 0.1, 0.22, root, [0, -0.55, 0], m.steelDark);
      cyl('bit', 0.03, 0.012, 0.32, root, [0, -0.82, 0], m.toolMetal);
      break;
    }
    case 'bohrmaschine': case 'bohrer_profi': case 'bohrer_industrie': case 'thermobohrer': {
      // motor housing at the grip, long drill bit pointing down (-y); bigger tiers are larger
      const k = id === 'bohrmaschine' ? 1 : id === 'bohrer_profi' ? 1.25 : id === 'bohrer_industrie' ? 1.55 : 1.7;
      const col = id === 'bohrer_industrie' ? m.steelDark : id === 'thermobohrer' ? thermMat() : pwrMat();
      box('grip2', 0.36 * k, 0.04, 0.04, root, [0, 0.02, 0], m.steelDark);
      box('motor', 0.16 * k, 0.3 * k, 0.16 * k, root, [0, -0.17 * k, 0], col);
      cyl('chuck', 0.08 * k, 0.06 * k, 0.1 * k, root, [0, -0.37 * k, 0], m.steelDark);
      const bit = cyl('bit', 0.045 * k, 0.02 * k, 0.6 * k, root, [0, -0.72 * k, 0], m.toolMetal, null, 8);
      bit.metadata = { spin: true };
      break;
    }
    default: break;
  }
  return root;
}
let pwrMatC = null, thermMatC = null;
const thermMat = () => thermMatC || (thermMatC = wear(pbr('thermoPaint', { color: '#8a2a1c', metallic: 0.35, roughness: 0.45 }), 'paintLight'));
// crusher paint (signal orange, like the concept art); the hopper gets its own material that is drawn on both sides
let crushPaintC = null, crushPaintInC = null;
const crushPaint = (inside) => inside
  ? (crushPaintInC || (crushPaintInC = (() => { const x = wear(pbr('crusherPaintIn', { color: '#d9581c', metallic: 0.25, roughness: 0.55 }), 'paint'); x.backFaceCulling = false; return x; })()))
  : (crushPaintC || (crushPaintC = wear(pbr('crusherPaint', { color: '#d9581c', metallic: 0.25, roughness: 0.55 }), 'paint')));
let glassMatC = null, sLampMatC = null;
let solarMatC = null;
const solarMat = () => solarMatC || (solarMatC = pbr('solarCells', { color: '#1b2a5c', metallic: 0.5, roughness: 0.2 }));
let furnMatC = null;
const furnMat = () => furnMatC || (furnMatC = wear(pbr('furnaceBrick', { color: '#6b3a2b', metallic: 0.05, roughness: 0.9 }), 'paint'));
const glassMat = () => glassMatC || (glassMatC = pbr('sorterGlass', { color: '#20313a', metallic: 0.1, roughness: 0.08 }));
const sortLampMat = () => sLampMatC || (sLampMatC = (() => { const x = pbr('sorterLamp', { color: '#bfe8ff', roughness: 0.5 }); x.emissiveColor = new BABYLON.Color3(0.55, 0.85, 1.0); return x; })());
const pwrMat = () => pwrMatC || (pwrMatC = wear(pbr('powerToolPaint', { color: '#e0a21a', metallic: 0.2, roughness: 0.5 }), 'paint'));

// Generator and power junction (procedural)
export function buildPowerPlaceable(scene, type, ghost) {
  const m = M(), cast = !ghost, g = (x) => ghost || x;
  const root = new BABYLON.TransformNode('pl_' + type, scene);
  if (type === 'generator') {
    box('genFrame', 1.2, 0.08, 0.7, root, [0, 0.04, 0], g(m.steelDark), null, cast);
    box('genTank', 1.1, 0.28, 0.6, root, [0, 0.72, 0], g(pwrMat()), null, cast);
    box('genEngine', 0.55, 0.45, 0.5, root, [-0.25, 0.32, 0], g(m.steelDark), null, cast);
    cyl('genAlt', 0.38, 0.38, 0.5, root, [0.3, 0.3, 0], g(pwrMat()), [0, 0, Math.PI / 2], 16, cast);
    cyl('genExhaust', 0.07, 0.07, 0.55, root, [-0.45, 1.05, -0.2], g(m.steelDark), null, 8, cast);
    box('genPanel', 0.3, 0.18, 0.04, root, [0.2, 0.55, 0.33], g(m.steelDark), null, cast);
    for (const [x, z] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) box('genFoot', 0.08, 0.06, 0.08, root, [x, 0.03, z], g(m.steelDark), null, cast);
  } else if (type === 'windrad') {
    // small wind turbine: lattice-free tube mast 9 m, nacelle, three blades (rotor spins with the wind)
    box('wBase', 1.2, 0.3, 1.2, root, [0, 0.15, 0], g(m.steelDark), null, cast);
    cyl('wMast', 0.22, 0.38, 9, root, [0, 4.8, 0], g(m.steel), null, 12, cast);
    box('wNacelle', 0.5, 0.5, 1.2, root, [0, 9.4, -0.1], g(m.steel), null, cast);
    const rotor = new BABYLON.TransformNode('wRotor', scene); rotor.parent = root; rotor.position.set(0, 9.4, 0.6);
    cyl('wHub', 0.32, 0.32, 0.3, rotor, [0, 0, 0], g(pwrMat()), [Math.PI / 2, 0, 0], 12, cast);
    for (let i = 0; i < 3; i++) { const arm = new BABYLON.TransformNode('wArm', scene); arm.parent = rotor; arm.rotation.z = i * Math.PI * 2 / 3; box('wBlade', 0.32, 3.2, 0.06, arm, [0, 1.75, 0.05], g(m.steel), [0, 0.25, 0], cast); }
    box('wBox', 0.4, 0.6, 0.25, root, [0.5, 0.75, 0], g(pwrMat()), null, cast);
    if (!ghost) root.metadata = { rotor, cableY: 0.8 };
    else root.metadata = { cableY: 0.8 };
    return root;
  } else if (type === 'solar') {
    // solar module (0.5.110): tilted dark-blue panel with a silver frame and grid lines on a steel post, junction box at the foot
    box('sPost', 0.12, 0.8, 0.12, root, [0, 0.4, 0], g(m.steelDark), null, cast);
    box('sFoot', 0.9, 0.06, 0.6, root, [0, 0.03, 0], g(m.steelDark), null, cast);
    const T = new BABYLON.TransformNode('sTilt', scene); T.parent = root; T.position.set(0, 1.0, 0); T.rotation.x = -0.6;
    box('sFrame', 1.9, 0.06, 1.2, T, [0, 0, 0], g(m.steel), null, cast);
    box('sCells', 1.8, 0.03, 1.1, T, [0, 0.03, 0], g(solarMat()), null, cast);
    for (const x of [-0.45, 0, 0.45]) box('sLine', 0.015, 0.035, 1.1, T, [x, 0.04, 0], g(m.steel), null, false);
    box('sLineH', 1.8, 0.035, 0.015, T, [0, 0.04, 0], g(m.steel), null, false);
    box('sBox', 0.3, 0.3, 0.2, root, [0.45, 0.2, 0.2], g(pwrMat()), null, cast);
    root.metadata = { cableY: 0.4 };
  } else if (type === 'akku') {
    // battery cabinet with status lights
    box('aCab', 1.0, 1.5, 0.6, root, [0, 0.75, 0], g(m.steelDark), null, cast);
    box('aDoor', 0.9, 1.3, 0.02, root, [0, 0.8, 0.31], g(pwrMat()), null, cast);
    for (let i = 0; i < 4; i++) box('aCell', 0.12, 0.06, 0.02, root, [-0.25 + i * 0.17, 1.3, 0.33], g(m.lampOn || m.steel), null, false);
    for (const x of [-0.35, 0.35]) box('aVent', 0.2, 0.3, 0.02, root, [x, 0.4, 0.33], g(m.steel), null, cast);
    root.metadata = { cableY: 1.4 };
    return root;
  } else if (type === 'geothermie') {
    // geothermal unit: turbine hall, heat exchanger tank, two well pipes into the rock
    box('gHall', 3.0, 2.2, 2.0, root, [0, 1.1, 0], g(pwrMat()), null, cast);
    box('gRoof', 3.2, 0.15, 2.2, root, [0, 2.28, 0], g(m.steelDark), null, cast);
    cyl('gTank', 1.2, 1.2, 2.6, root, [-2.1, 1.3, 0], g(m.steel), null, 18, cast);
    for (const z of [-0.5, 0.5]) { cyl('gWell', 0.28, 0.28, 2.4, root, [2.0, 1.2, z], g(m.steelDark), null, 10, cast); box('gPipe', 0.9, 0.22, 0.22, root, [1.55, 2.2, z], g(m.steelDark), null, cast); }
    cyl('gPipeTop', 0.25, 0.25, 1.3, root, [-1.2, 2.1, 0], g(m.steelDark), [0, 0, Math.PI / 2], 10, cast);
    root.metadata = { cableY: 1.6 };
    return root;
  } else {
    cyl('jPole', 0.06, 0.06, 1.1, root, [0, 0.55, 0], g(m.steelDark), null, 8, cast);
    box('jBox', 0.28, 0.32, 0.16, root, [0, 1.1, 0], g(pwrMat()), null, cast);
    box('jPlate', 0.4, 0.04, 0.4, root, [0, 0.02, 0], g(m.steelDark), null, cast);
  }
  root.metadata = { cableY: type === 'generator' ? 0.6 : 1.2 };
  return root;
}

// Bucket models: inner fill volume (bottom/rim height, inner radius at rim/bottom), relative to the model's floor.
const BUCKET = { eimer_klein: { bottom: 0.01, rim: 0.2, rTop: 0.104, rBot: 0.086 }, eimer_gross: { bottom: 0.02, rim: 0.252, rTop: 0.148, rBot: 0.12 } };
export function buildBucket(scene, large = false) {
  const m = M();
  const lib = large ? 'eimer_gross' : 'eimer_klein';
  if (hasModel(lib)) {
    // root = handle grip (the bucket hangs below the hand)
    const root = new BABYLON.TransformNode('bucket', scene);
    const holder = new BABYLON.TransformNode('bucketHolder', scene); holder.parent = root;
    const copy = place(lib, scene, { parent: holder });
    const g = localPoint(copy, 'Grip') || new BABYLON.Vector3(0, large ? 0.38 : 0.29, 0);
    holder.position.set(-g.x, -g.y, -g.z);
    const D = BUCKET[lib];
    const fill = BABYLON.MeshBuilder.CreateCylinder('bucketFill', { diameterTop: D.rTop * 2, diameterBottom: D.rBot * 2, height: D.rim - D.bottom, tessellation: 20 }, scene);
    fill.parent = holder; fill.material = m.dirtHeap; fill.isPickable = false; fill.isVisible = false;
    return { root, fill, s: 1, glb: true, dims: D, gripH: g.y };
  }
  const root = new BABYLON.TransformNode('bucket', scene);
  const s = large ? 1.3 : 1;
  const body = cyl('bucketBody', 0.28 * s, 0.22 * s, 0.28 * s, root, [0, -0.2 * s, 0], m.bucket, null, 20);
  const handle = BABYLON.MeshBuilder.CreateTorus('bucketHandle', { diameter: 0.3 * s, thickness: 0.012, tessellation: 24 }, scene);
  handle.parent = root; handle.rotation.z = Math.PI / 2; handle.position.y = -0.17 * s; handle.material = m.steel;
  const fill = cyl('bucketFill', 0.26 * s, 0.22 * s, 0.02, root, [0, -0.33 * s, 0], m.dirtHeap, null, 20, false);
  return { root, body, fill, s };
}

export function setBucketFill(b, f, colorMat) {
  if (b.glb) {
    const D = b.dims, k = Math.max(0, Math.min(1, f)), H = D.rim - D.bottom;
    b.fill.isVisible = k > 0.01;
    const sx = (D.rBot + (D.rTop - D.rBot) * k) / D.rTop;
    b.fill.scaling.set(sx, Math.max(0.02, k), sx);
    b.fill.position.y = D.bottom + H * Math.max(0.02, k) / 2;
    if (colorMat) b.fill.material = colorMat;
    return;
  }
  const s = b.s;
  const h = Math.max(0.001, f) * 0.25 * s;
  b.fill.isVisible = f > 0.01;
  b.fill.scaling.y = h / 0.02;
  b.fill.position.y = -0.34 * s + h / 2;
  if (colorMat) b.fill.material = colorMat;
}

// ---------- placeable objects ----------
export const LADDER = { height: 3.0, lean: 0.18 };

// type: 'leiter' | 'stuetze' | 'baustrahler'. ghostMat: optional material override (no shadows).
export function buildPlaceable(scene, type, opts = {}) {
  const m = M();
  const ghost = opts.ghostMat;
  const cast = !ghost;
  const mat = (x) => ghost || x;
  const root = new BABYLON.TransformNode('pl_' + type, scene);
  if (type === 'aufzug') { root.dispose(); return buildLift(scene, { ghostMat: ghost }); }
  if (type === 'eimerzug') { root.dispose(); return buildEimerzug(scene, { ghostMat: ghost }); }
  if (type === 'becherwerk') { root.dispose(); return buildBecherwerk(scene, { ghostMat: ghost, len: opts.len }); }
  if (['generator', 'verteiler', 'windrad', 'solar', 'akku', 'geothermie'].includes(type)) { root.dispose(); return buildPowerPlaceable(scene, type, ghost); }
  if (['trichter', 'band', 'sieb', 'pumpe', 'luefter', 'brecher', 'sortierer2', 'sortierer3', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3'].includes(type)) { root.dispose(); return buildLogistics(scene, type, ghost, opts); }
  if (type === 'gleis' || type === 'gleis_kurve' || type === 'lore' || type === 'lok') { root.dispose(); return buildRail(scene, type, ghost, opts.h || 0, opts); }
  if (type === 'srad_a' || type === 'srad_b') { root.dispose(); return ghost ? buildSradGhost(scene, type) : buildSrad(scene, opts.p); }
  if (type === 'bagger') {
    // tunnel excavator: crawler tracks, yellow body with cab, rotating cutter wheel at the front (+z), rear outlet chute (origin = ground, centre)
    const p = mat(pwrMat()), d = mat(m.steelDark), st = mat(m.steel);
    box('bgTrackL', 0.7, 0.7, 3.4, root, [-1.05, 0.35, 0], d, null, cast);
    box('bgTrackR', 0.7, 0.7, 3.4, root, [1.05, 0.35, 0], d, null, cast);
    box('bgBody', 2.3, 1.1, 3.0, root, [0, 1.05, -0.1], p, null, cast);
    box('bgCab', 1.3, 0.9, 1.2, root, [0, 1.95, -0.7], p, null, cast);
    box('bgWin', 1.0, 0.45, 0.02, root, [0, 2.0, -0.09], mat(m.window || m.steel), null, false);
    box('bgChute', 0.8, 0.3, 1.1, root, [0, 0.9, -1.9], d, [0.25, 0, 0], cast);
    box('bgArm', 0.5, 0.5, 1.2, root, [0, 1.45, 1.55], d, null, cast);
    const head = new BABYLON.TransformNode('bgHead', scene); head.parent = root; head.position.set(0, 1.45, 2.05);
    const wheel = cyl('bgWheel', 2.8, 2.8, 0.4, head, [0, 0, 0], d, [Math.PI / 2, 0, 0], 28, cast);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl('bgTooth', 0.0, 0.2, 0.32, head, [Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.3], st, [Math.PI / 2, 0, 0], 6, cast); }
    root.metadata = { head };
    return root;
  }
  if (type === 'tbm') {
    // vertical boring machine: drive unit on top, shield body, rotating cutter head below (origin = ground)
    const p = mat(pwrMat()), d = mat(m.steelDark), st = mat(m.steel);
    cyl('tbmShield', 2.5, 2.6, 2.2, root, [0, 1.1, 0], p, null, 24, cast);
    cyl('tbmRing', 2.7, 2.7, 0.18, root, [0, 2.15, 0], d, null, 24, cast);
    box('tbmDrive', 1.4, 0.9, 1.4, root, [0, 2.7, 0], d, null, cast);
    cyl('tbmMotor', 0.9, 0.9, 0.7, root, [0, 3.45, 0], p, null, 16, cast);
    box('tbmCab', 0.9, 0.8, 0.7, root, [1.05, 2.6, 0], p, null, cast);
    box('tbmWin', 0.7, 0.4, 0.02, root, [1.05, 2.7, 0.36], mat(m.window || m.steel), null, false);
    const head = cyl('tbmHead', 2.55, 2.4, 0.35, root, [0, -0.17, 0], d, null, 24, cast);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cyl('tbmTooth', 0.0, 0.18, 0.3, head, [Math.cos(a) * 0.95, -0.25, Math.sin(a) * 0.95], st, [Math.PI, 0, 0], 6, cast); }
    cyl('tbmPipe', 0.35, 0.35, 3.2, root, [-1.0, 2.2, 0.6], st, null, 10, cast);
    root.metadata = { head };
    return root;
  }
  if (type === 'grubenlampe') {
    // caged bulb on a small bracket; the root sits on the surface, the lamp points along the surface normal (set by the caller)
    if (!lampMat) lampMat = pbr('liftLampMat', { color: '#fff3d0', emissive: '#ffe2a0', roughness: 0.3 });
    box('glBase', 0.14, 0.03, 0.14, root, [0, 0.015, 0], mat(m.steelDark), null, false);
    cyl('glStem', 0.03, 0.03, 0.1, root, [0, 0.07, 0], mat(m.steelDark), null, 6, false);
    sphere('glBulb', 0.1, root, [0, 0.16, 0], ghost || lampMat, 10, false);
    for (const a of [0, Math.PI / 2]) box('glCage', 0.13, 0.13, 0.012, root, [0, 0.16, 0], mat(m.steelDark), [0, a, 0], false);
    return root;
  }
  const lib = { leiter: 'bauteil_leiter', stuetze: 'bauteil_stuetze', baustrahler: 'bauteil_baustrahler' }[type];
  if (lib && hasModel(lib)) {
    const o = { cast, material: ghost || undefined };
    if (type === 'leiter') {
      const lean = new BABYLON.TransformNode('lean', scene); lean.parent = root; lean.rotation.x = LADDER.lean;
      place(lib, scene, { ...o, parent: lean });
    } else if (type === 'stuetze') {
      const h = opts.h || 2.4;
      const c = place(lib, scene, { ...o, parent: root });
      // model is 2.40 m: stretch the post, move the head beam to the requested height
      if (c.nodes.Post) c.nodes.Post.scaling.y = Math.max(0.3, (h - 0.16) / 2.24);
      if (c.nodes.Cap) c.nodes.Cap.position.y += h - 2.4;
    } else {
      const c = place(lib, scene, { ...o, parent: root });
      const head = c.nodes.Head;
      if (head) { head.rotationQuaternion = null; head.rotation.x = 0.45; }
      if (!ghost) for (const mm of c.meshes) {
        // the lens itself is almost fully transparent: the LEDs behind it have to glow so the lamp looks switched on
        const n = mm.material && mm.material.name;
        if (n === 'Lens') mm.material.emissiveColor = new BABYLON.Color3(1, 0.95, 0.82);
        if (n === 'LED phosphor' || n === 'LED package') { mm.material.emissiveColor = new BABYLON.Color3(1, 0.9, 0.7); mm.material.emissiveIntensity = 2.5; }
        if (n === 'Reflector') mm.material.emissiveColor = new BABYLON.Color3(0.35, 0.32, 0.27);
      }
      root.metadata = { head: c.nodes.LightPoint || head || root };
    }
    return root;
  }
  if (type === 'leiter') {
    const lean = new BABYLON.TransformNode('lean', scene); lean.parent = root; lean.rotation.x = LADDER.lean;
    const H = LADDER.height;
    box('railL', 0.07, H + 0.1, 0.05, lean, [-0.23, H / 2, 0], mat(m.wood), null, cast);
    box('railR', 0.07, H + 0.1, 0.05, lean, [0.23, H / 2, 0], mat(m.wood), null, cast);
    for (let y = 0.25; y < H; y += 0.3) cyl('rung', 0.035, 0.035, 0.46, lean, [0, y, 0], mat(m.woodDark), [0, 0, Math.PI / 2], 8, cast);
  } else if (type === 'stuetze') {
    const h = opts.h || 2.4;
    box('foot', 0.32, 0.06, 0.32, root, [0, 0.03, 0], mat(m.woodDark), null, cast);
    cyl('post', 0.17, 0.19, h - 0.2, root, [0, (h - 0.2) / 2 + 0.05, 0], mat(m.wood), null, 10, cast);
    box('cap', 1.0, 0.16, 0.2, root, [0, h - 0.08, 0], mat(m.woodDark), null, cast);
    box('wedge', 0.22, 0.06, 0.22, root, [0, h - 0.19, 0], mat(m.wood), null, cast);
  } else if (type === 'baustrahler') {
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      cyl('leg', 0.025, 0.025, 1.0, root, [Math.sin(a) * 0.22, 0.45, Math.cos(a) * 0.22], mat(m.steelDark), [Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45], 6, cast);
    }
    cyl('pole', 0.035, 0.035, 1.3, root, [0, 1.0, 0], mat(m.steel), null, 8, cast);
    const head = new BABYLON.TransformNode('head', scene); head.parent = root; head.position.y = 1.62; head.rotation.x = 0.45;
    box('housing', 0.42, 0.32, 0.14, head, [0, 0, 0], mat(m.yellow), null, cast);
    const glass = box('glass', 0.36, 0.26, 0.02, head, [0, 0, 0.075], mat(m.lampOn), null, false);
    box('bracket', 0.5, 0.04, 0.04, head, [0, -0.2, 0], mat(m.steelDark), null, cast);
    root.metadata = { head, glass };
  }
  return root;
}

// ---- Wheelbarrows from glTF (made for the game, assets/models/schubkarre_*.glb) ----
// Per size: tub interior (for the load heap) and wheel radius; values from the model files.
export const BARROW = {
  klein: { gripX: 0.231, file: 'schubkarre_klein.glb', bottom: 0.42, rim: 0.646, w: 0.5, d: 0.78, cz: 0.085, wheelR: 0.16, wheelZ: 0.485, gripZ: -0.635, gripY: 0.553, col: 0.42 },
  mittel: { gripX: 0.265, file: 'schubkarre_mittel.glb', bottom: 0.41, rim: 0.69, w: 0.57, d: 0.88, cz: 0.076, wheelR: 0.184, wheelZ: 0.54, gripZ: -0.713, gripY: 0.599, col: 0.47 },
  gross: { gripX: 0.324, file: 'schubkarre_gross.glb', bottom: 0.445, rim: 0.755, w: 0.67, d: 0.98, cz: 0.069, wheelR: 0.2, wheelZ: 0.6, gripZ: -0.803, gripY: 0.663, col: 0.55 },
};
const barrowTpl = {};
export async function loadBarrowModels(scene) {
  await Promise.all(Object.entries(BARROW).map(async ([k, B]) => {
    try {
      const res = await BABYLON.SceneLoader.ImportMeshAsync('', 'assets/models/', B.file, scene);
      const root = res.meshes[0];
      for (const m of res.meshes) {
        m.isPickable = false; m.receiveShadows = true;
        if (m.material) { m.material.maxSimultaneousLights = 8; }
      }
      root.setEnabled(false);
      barrowTpl[k] = root;
    } catch (e) { console.warn('wheelbarrow model failed', k, e); }
  }));
}
// Load heap in the tub: squashed sphere, grows with the fill level.
export function setBarrowFill(model, k, mat) {
  const f = model.fill; if (!f) return;
  const B = model.dims;
  k = Math.max(0, Math.min(1, k));
  f.isVisible = k > 0.01;
  if (!f.isVisible) return;
  const h = 0.04 + k * (B.rim - B.bottom + 0.06);
  f.scaling.set(B.w * (0.55 + 0.45 * k), h * 1.6, B.d * (0.55 + 0.45 * k));
  f.position.set(0, B.bottom + h * 0.45, B.cz);
  if (mat) f.material = mat;
}
export function buildWheelbarrow(scene, size = 'klein') {
  const B = BARROW[size] || BARROW.klein, tpl = barrowTpl[size] || barrowTpl.klein;
  if (!tpl) return buildWheelbarrowProc(scene, B);
  // pivot at the wheel axle (so the barrow can be tilted up for pushing); model hangs below it
  const root = new BABYLON.TransformNode('barrow', scene);
  const pivot = new BABYLON.TransformNode('barrowPivot', scene); pivot.parent = root; pivot.position.set(0, B.wheelR, B.wheelZ);
  const holder = new BABYLON.TransformNode('barrowModel', scene); holder.parent = pivot; holder.position.set(0, -B.wheelR, -B.wheelZ);
  const wheels = [];
  tpl.setEnabled(true);
  const inst = tpl.instantiateHierarchy(holder, { doNotInstantiate: true }, (src, clone) => {
    clone.name = src.name;
    if (/^Wheel/.test(src.name)) { clone.rotationQuaternion = null; clone.rotation.set(0, 0, 0); wheels.push(clone); }
    if (clone.receiveShadows !== undefined) { clone.receiveShadows = true; clone.isPickable = false; }
  });
  tpl.setEnabled(false);
  if (inst) inst.setEnabled(true);
  for (const m of (inst ? inst.getChildMeshes(false) : [])) addCaster(m);
  const fill = BABYLON.MeshBuilder.CreateSphere('barrowFill', { diameter: 1, segments: 10 }, scene);
  fill.parent = holder; fill.material = M().dirtHeap; fill.isPickable = false; fill.receiveShadows = true; fill.isVisible = false;
  const wheel = { rotation: { get x() { return wheels[0] ? wheels[0].rotation.x : 0; }, set x(v) { for (const w of wheels) w.rotation.x = v; } } };
  return { root, pivot, wheel, wheels, fill, dims: B, glb: true };
}
// Barrow pushed by the player: grips ~0.26 m in front of the body at hand height (~0.69 m).
export function attachPlayerBarrow(scene, size, parent) {
  const b = buildWheelbarrow(scene, size); b.barrow = true;
  b.root.parent = parent; b.root.position.set(0, 0, 0.26 - b.dims.gripZ);
  tiltBarrow(b, 0.69 - b.dims.gripY);
  return b;
}
// Place a pushed barrow so its grips sit exactly in the hands: tilt about the axle until the grips
// reach hand height, then slide it so the grips are at the hands' forward position (player-local coords).
export function fitBarrowToHands(model, handY, handZ) {
  const B = model.dims;
  if (!model.pivot) { model.root.position.z = handZ - B.gripZ; return; }
  const A = B.gripY - B.wheelR, Bv = -(B.gripZ - B.wheelZ); // grip relative to axle: up A, back Bv
  const R = Math.hypot(A, Bv), phi = Math.atan2(Bv, A);
  const T = Math.max(-R * 0.98, Math.min(R * 0.98, handY - B.wheelR));
  const th = Math.max(0, Math.min(0.75, phi - Math.acos(T / R)));
  model.pivot.rotation.x = th;
  const c = Math.cos(th), s = Math.sin(th);
  const zRel = A * s + (B.gripZ - B.wheelZ) * c; // grip z relative to axle after tilting
  model.root.position.z = handZ - B.wheelZ - zRel;
}
// Tilt the barrow up around the wheel axle so the grips reach the hands (0 = parked on its legs).
export function tiltBarrow(model, lift) {
  if (!model.pivot) return;
  const B = model.dims;
  const dz = B.gripZ - B.wheelZ, dy = B.gripY - B.wheelR, L = Math.hypot(dz, dy);
  const target = Math.min(L * 0.95, B.gripY - B.wheelR + lift);
  model.pivot.rotation.x = Math.asin(target / L) - Math.asin(dy / L);
}

function buildWheelbarrowProc(scene) {
  const m = M();
  const root = new BABYLON.TransformNode('barrow', scene);
  const green = m.plasticGreen;
  box('tray', 0.62, 0.26, 0.86, root, [0, 0.5, 0.05], green);
  box('trayLip', 0.68, 0.04, 0.92, root, [0, 0.64, 0.05], m.steelDark);
  const fill = BABYLON.MeshBuilder.CreateSphere('barrowFill', { diameter: 1, segments: 10 }, scene); fill.parent = root; fill.material = m.dirtHeap; fill.isPickable = false; fill.isVisible = false;
  const wheel = new BABYLON.TransformNode('wheel', scene); wheel.parent = root; wheel.position.set(0, 0.19, 0.62);
  cyl('tyre', 0.38, 0.38, 0.09, wheel, [0, 0, 0], m.steelDark, [0, 0, Math.PI / 2], 18);
  cyl('hub', 0.12, 0.12, 0.11, wheel, [0, 0, 0], m.steel, [0, 0, Math.PI / 2], 10);
  for (const sx of [-1, 1]) {
    cyl('handle', 0.035, 0.035, 1.3, root, [sx * 0.27, 0.55, -0.1], m.steel, [Math.PI / 2 + 0.22, 0, 0], 8);
    box('grip', 0.05, 0.05, 0.16, root, [sx * 0.27, 0.69, -0.72], m.boots);
    box('legB', 0.04, 0.38, 0.04, root, [sx * 0.22, 0.2, -0.2], m.steel);
  }
  return { root, wheel, fill, dims: { bottom: 0.4, rim: 0.64, w: 0.5, d: 0.72, cz: 0.05, wheelR: 0.19, wheelZ: 0.62, gripZ: -0.72, gripY: 0.69, col: 0.42 } };
}

// ---- Lift (Seilwinden-Aufzug) ----
// Frame at the shaft top, guide rails down to the bottom, a platform that moves on them.
// root origin = shaft top centre (ground level). Platform floor 1.1 × 1.1 m, open towards -z (entrance).
export const LIFT = { half: 0.55, speed: 1.6, maxDepth: 120 };
let paintMat = null, lampMat = null;
export function buildLift(scene, opts = {}) {
  const m = M(), ghost = opts.ghostMat;
  if (!paintMat) paintMat = wear(pbr('liftPaint', { color: '#d9a31f', metallic: 0.3, roughness: 0.55 }), 'paint');
  if (!lampMat) lampMat = pbr('liftLampMat', { color: '#fff3d0', emissive: '#ffe2a0', roughness: 0.3 });
  const steel = ghost || m.steel, dark = ghost || m.steelDark, paint = ghost || paintMat, rope = ghost || m.rope;
  const cast = !ghost;
  const root = new BABYLON.TransformNode('lift', scene);
  // head frame: 4 posts, top beams, winch
  const H = 2.9, o = 0.78;
  for (const [x, z] of [[-o, -o], [o, -o], [-o, o], [o, o]]) box('liftPost', 0.1, H, 0.1, root, [x, H / 2, z], paint, null, cast);
  box('liftBeamX1', 1.66, 0.12, 0.12, root, [0, H, -o], paint, null, cast);
  box('liftBeamX2', 1.66, 0.12, 0.12, root, [0, H, o], paint, null, cast);
  box('liftBeamZ', 0.12, 0.12, 1.66, root, [0, H + 0.12, 0], paint, null, cast);
  cyl('liftDrum', 0.34, 0.34, 0.5, root, [0, H + 0.36, 0], dark, [0, 0, Math.PI / 2], 16, cast);
  box('liftMotor', 0.3, 0.26, 0.34, root, [0.42, H + 0.36, 0], dark, null, cast);
  // guide rails (unit height, hanging down from the top; scaled to shaft depth)
  const rails = [];
  for (const x of [-0.55, 0.55]) { rails.push(box('liftRail', 0.07, 1, 0.07, root, [x, 0, o - 0.06], steel, null, false)); }
  // platform
  const plat = new BABYLON.TransformNode('liftPlatform', scene); plat.parent = root;
  box('liftFloor', 1.1, 0.06, 1.1, plat, [0, -0.03, 0], dark, null, cast);
  for (const x of [-0.53, 0.53]) {
    box('liftRailSide', 0.04, 0.04, 1.06, plat, [x, 1.0, 0], paint, null, cast);
    box('liftRailSideLow', 0.04, 0.04, 1.06, plat, [x, 0.5, 0], paint, null, cast);
    for (const z of [-0.51, 0.51]) box('liftPostP', 0.05, 1.0, 0.05, plat, [x, 0.5, z], paint, null, cast);
  }
  box('liftRailBack', 1.06, 0.04, 0.04, plat, [0, 1.0, 0.53], paint, null, cast);
  box('liftRailBackLow', 1.06, 0.04, 0.04, plat, [0, 0.5, 0.53], paint, null, cast);
  box('liftHang', 0.06, 0.06, 1.1, plat, [0, 2.1, 0], dark, null, cast);
  for (const x of [-0.53, 0.53]) box('liftHangPost', 0.05, 1.1, 0.05, plat, [x, 1.55, 0], dark, null, cast);
  box('liftHangTop', 1.1, 0.06, 0.06, plat, [0, 2.1, 0], dark, null, cast);
  box('liftLamp', 0.18, 0.06, 0.1, plat, [0, 2.05, 0.08], ghost || lampMat, null, false); // glowing cage lamp
  // cable from drum to the platform's hanger (unit length, scaled)
  const cable = cyl('liftCable', 0.025, 0.025, 1, root, [0, 0, 0], rope, null, 6, false);
  // second cage (upgrade „Zweiter Förderkorb“): runs mirrored to the first one, hidden until bought
  const plat2 = plat.clone('liftPlatform2', root); plat2.setEnabled(false);
  const cable2 = cyl('liftCable2', 0.025, 0.025, 1, root, [0, 0, 0], rope, null, 6, false); cable2.setEnabled(false);
  root.metadata = { lift: true, plat, plat2, rails, cable, cable2, H };
  setLiftGeometry(root, 0, 2.5);
  return root;
}
// platY / bottomY relative to the root (negative = below the shaft top)
export function setLiftGeometry(root, platY, bottomY, plat2Y = null) {
  const md = root.metadata; if (!md || !md.lift) return;
  md.plat.position.y = platY;
  const len = Math.max(0.5, -bottomY + 0.3);
  for (const r of md.rails) { r.scaling.y = len; r.position.y = 0.3 - len / 2; }
  const top = md.H + 0.2, bot = platY + 2.1, cl = Math.max(0.05, top - bot);
  md.cable.scaling.y = cl; md.cable.position.y = bot + cl / 2;
  if (md.plat2) {
    const on = plat2Y !== null && plat2Y !== undefined;
    md.plat2.setEnabled(on); md.cable2.setEnabled(on);
    if (on) { md.plat2.position.y = plat2Y; const b2 = plat2Y + 2.1, c2 = Math.max(0.05, top - b2); md.cable2.scaling.y = c2; md.cable2.position.y = b2 + c2 / 2; md.cable2.position.x = 0.06; }
  }
}


// ---- Eimerzug (hand-cranked bucket hoist) ----
// A wooden A-frame with a pulley, a crank wheel on the side and a 200 kg bucket on a rope. root origin = shaft top centre.
export const EIMER = { maxDepth: 40, cap: 200, h: 0.5 };
export function buildEimerzug(scene, opts = {}) {
  const m = M(), ghost = opts.ghostMat, cast = !ghost;
  const wood = ghost || m.woodDark, steel = ghost || m.steel, dark = ghost || m.steelDark, rope = ghost || m.rope;
  const root = new BABYLON.TransformNode('eimerzug', scene);
  const H = 2.3, W = 1.15, B = -0.35; // legs stand W to each side of the shaft centre, their feet reach 0.35 m below ground level
  const Ll = Math.hypot(W, H - B), th = Math.atan2(W, H - B);
  // two A-frames (legs lean together at the top) joined by a cross beam
  for (const z of [-0.55, 0.55]) for (const sx of [-1, 1]) box('ezPost', 0.09, Ll + 0.1, 0.09, root, [sx * W / 2, (H + B) / 2, z], wood, [0, 0, sx * th], cast);
  box('ezBeam', 0.14, 0.14, 1.3, root, [0, H, 0], wood, null, cast);
  for (const z of [-0.55, 0.55]) box('ezBrace', W * 0.9, 0.06, 0.06, root, [0, 0.55, z], wood, null, cast);
  // pulley over the shaft
  cyl('ezPulley', 0.32, 0.32, 0.08, root, [0, H - 0.17, 0], dark, [Math.PI / 2, 0, 0], 16, cast);
  // crank: drum with handle on the side (z = +0.62)
  cyl('ezDrum', 0.3, 0.3, 0.36, root, [0.3, 1.3, 0], wood, [Math.PI / 2, 0, 0], 14, cast);
  const crank = new BABYLON.TransformNode('ezCrank', scene); crank.parent = root; crank.position.set(0.3, 1.3, 0.6);
  box('ezArm', 0.5, 0.05, 0.05, crank, [0.2, 0, 0], steel, null, cast);
  cyl('ezGrip', 0.05, 0.05, 0.18, crank, [0.45, 0, 0.07], wood, [Math.PI / 2, 0, 0], 8, cast);
  box('ezAxle', 0.05, 0.05, 0.3, root, [0.3, 1.3, 0.46], dark, null, cast);
  // rope (unit length, scaled) and bucket
  const cable = cyl('ezRope', 0.03, 0.03, 1, root, [0, 0, 0], rope, null, 6, false);
  const bucket = new BABYLON.TransformNode('ezBucket', scene); bucket.parent = root;
  cyl('ezBucketBody', 0.56, 0.42, EIMER.h, bucket, [0, EIMER.h / 2, 0], steel, null, 14, cast);
  cyl('ezBucketRim', 0.6, 0.6, 0.05, bucket, [0, EIMER.h, 0], dark, null, 14, cast);
  const fill = cyl('ezFill', 0.5, 0.5, 0.04, bucket, [0, EIMER.h - 0.05, 0], ghost || m.rope, null, 14, false); fill.isVisible = false;
  box('ezBail', 0.62, 0.03, 0.03, bucket, [0, EIMER.h + 0.28, 0], dark, null, false);
  for (const x of [-0.3, 0.3]) box('ezBailPost', 0.03, 0.3, 0.03, bucket, [x, EIMER.h + 0.14, 0], dark, null, false);
  root.metadata = { eimer: true, bucket, cable, crank, fill, H };
  setEimerGeometry(root, 0, 0);
  return root;
}
// by = bucket bottom height relative to the shaft top (≤ 0), fill 0..1, ang = crank angle
export function setEimerGeometry(root, by, fill, ang = 0) {
  const md = root.metadata; if (!md || !md.eimer) return;
  md.bucket.position.y = by;
  const top = md.H - 0.17, bot = by + EIMER.h + 0.58, cl = Math.max(0.05, top - bot);
  md.cable.scaling.y = cl; md.cable.position.y = bot + cl / 2;
  md.crank.rotation.z = ang;
  md.fill.isVisible = fill > 0.02; md.fill.position.y = EIMER.h - 0.1 + Math.min(1, fill) * 0.07;
}

// ---- Becherwerk (bucket elevator) ----
// Vertical duct of height len with a foot housing (feed chute behind, -z) and a head housing with motor (discharge chute in front, +z).
// root origin = floor of the shaft, centred; the unloading point is 1.15 m in front at the top (see ports() in logistics.js).
let bwPaint = null;
export function buildBecherwerk(scene, opts = {}) {
  const m = M(), ghost = opts.ghostMat, cast = !ghost, L = Math.max(3, opts.len || 3);
  if (!bwPaint) bwPaint = wear(pbr('bwPaint', { color: '#d9a31f', metallic: 0.3, roughness: 0.55 }), 'paint');
  const paint = ghost || bwPaint, dark = ghost || m.steelDark, steel = ghost || m.steel;
  const root = new BABYLON.TransformNode('becherwerk', scene);
  // duct
  box('bwDuct', 0.8, L, 0.8, root, [0, L / 2, 0], dark, null, cast);
  for (let y = 2; y < L - 1; y += 3) box('bwFlange', 0.96, 0.08, 0.96, root, [0, y, 0], steel, null, false);
  box('bwCover', 0.5, 0.9, 0.04, root, [0, Math.min(1.6, L / 2), 0.42], steel, null, false); // inspection hatch
  // foot housing + feed chute from behind
  box('bwFoot', 1.1, 0.95, 1.1, root, [0, 0.475, 0], paint, null, cast);
  box('bwFeed', 0.7, 0.12, 0.8, root, [0, 0.52, -0.85], steel, [0.35, 0, 0], cast);
  for (const x of [-0.37, 0.37]) box('bwFeedWall', 0.04, 0.3, 0.8, root, [x, 0.62, -0.85], steel, null, cast);
  // head housing, motor and discharge chute pointing forward (+z)
  box('bwHead', 1.1, 0.95, 1.1, root, [0, L - 0.475, 0], paint, null, cast);
  box('bwMotor', 0.5, 0.4, 0.5, root, [0.15, L + 0.2, 0], dark, null, cast);
  cyl('bwFan', 0.3, 0.3, 0.12, root, [0.15, L + 0.46, 0], steel, null, 12, false);
  box('bwChute', 0.7, 0.1, 0.95, root, [0, L - 0.55, 0.85], steel, [0.4, 0, 0], cast);
  for (const x of [-0.37, 0.37]) box('bwChuteWall', 0.04, 0.3, 0.95, root, [x, L - 0.4, 0.85], steel, [0.4, 0, 0], cast);
  root.metadata = { becher: true, len: L };
  return root;
}

// ---- automation: hopper, conveyor belt, sieve, machines (procedural; +z = flow direction) ----
let beltMat = null, galvMat = null;
export function buildLogistics(scene, type, ghost, opts = {}) {
  const m = M(), cast = !ghost, g = (x) => ghost || x;
  if (!beltMat) beltMat = wear(pbr('beltRubber', { color: '#3e4042', roughness: 0.88 }), 'rubber'); // mid-grey rubber (was almost black)
  // galvanised steel for belt frames, legs and trestles: light grey, matt sheen – the belt reads against its frame
  if (!galvMat) galvMat = wear(pbr('beltGalv', { color: '#9aa1a6', metallic: 0.7, roughness: 0.42 }), 'steelLight');
  const root = new BABYLON.TransformNode('pl_' + type, scene);
  if (type === 'trichter') {
    const hlg = Math.max(0, opts.lg || 0); // stand height: the hopper hangs at a raised belt, the legs reach down to the ground
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) box('hLeg', 0.08, 0.8 + hlg, 0.08, root, [x, 0.4 - hlg / 2, z], g(m.steelDark), null, cast);
    // from about 1 m stand height the legs get braces down to the ground: rings every ~1.2 m and a diagonal on every side
    if (hlg >= 1.0) {
      const nSeg = Math.max(1, Math.round(hlg / 1.2)), seg = hlg / nSeg, top = 0.0;
      for (let k = 0; k <= nSeg; k++) {
        const y = top - k * seg + (k === nSeg ? 0.12 : 0);
        box('hBrace', 1.0, 0.05, 0.05, root, [0, y, -0.5], g(m.steelDark), null, cast); box('hBrace', 1.0, 0.05, 0.05, root, [0, y, 0.5], g(m.steelDark), null, cast);
        box('hBrace', 0.05, 0.05, 1.0, root, [-0.5, y, 0], g(m.steelDark), null, cast); box('hBrace', 0.05, 0.05, 1.0, root, [0.5, y, 0], g(m.steelDark), null, cast);
      }
      const dl = Math.hypot(1.0, seg), da = Math.atan2(seg, 1.0);
      for (let k = 0; k < nSeg; k++) {
        const y = top - (k + 0.5) * seg, f = k % 2 ? 1 : -1;
        box('hDiag', dl, 0.04, 0.04, root, [0, y, -0.5], g(m.steelDark), [0, 0, f * da], cast); box('hDiag', dl, 0.04, 0.04, root, [0, y, 0.5], g(m.steelDark), [0, 0, -f * da], cast);
        box('hDiag', 0.04, 0.04, dl, root, [-0.5, y, 0], g(m.steelDark), [f * da, 0, 0], cast); box('hDiag', 0.04, 0.04, dl, root, [0.5, y, 0], g(m.steelDark), [-f * da, 0, 0], cast);
      }
      for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) box('hFoot', 0.2, 0.04, 0.2, root, [x, -hlg + 0.02, z], g(m.steelDark), null, cast);
    }
    const funnel = cyl('hFunnel', 1.4, 0.45, 0.6, root, [0, 1.1, 0], g(pwrMat()), null, 24, cast); funnel.material.backFaceCulling = false; // round mouth like the intake radius
    box('hChute', 0.35, 0.12, 0.7, root, [0, 0.72, 0.45], g(m.steelDark), [-0.25, 0, 0], cast);
  } else if (type === 'band') {
    // Belt rebuilt in 0.5.107: belt of any length L in a tilted child (rise h over L horizontal), pivot at belt height (y 0.5),
    // so the belt surface ends exactly at the ports. Width W (heavy-duty belt wider). Ends overlap a little (no seams),
    // joints get a flat round belt piece exactly as wide as the belt (covers the wedge at a bend, sticks out nowhere)
    // plus a cross drum for slope changes. Placed belts get legs wherever there is ground below (opts.legs, computed
    // by the builder from the real terrain); previews use a simple trestle.
    const heavy = !!opts.heavy, W = heavy ? 0.95 : 0.6, FW = W / 2 + 0.03;
    const steilReal = !!opts.steil && Math.abs(opts.h || 0) > 0.01; // placed steep belt: built in its real length, no stretching
    const L = steilReal ? Math.hypot(opts.len || 2, opts.h) : (opts.len || 2), T = new BABYLON.TransformNode('bTilt', scene); T.parent = root; T.position.y = 0.5;
    root.metadata = { ...(root.metadata || {}), tilt: T };
    if (steilReal) T.rotation.x = -Math.atan2(opts.h, opts.len || 2); else setBeltSlope(root, opts.h || 0, L, L);
    const frameM = heavy ? pwrMat() : galvMat, OV = 0.03; // ends overlap 3 cm into the next piece
    box('bFrameL', heavy ? 0.08 : 0.06, heavy ? 0.11 : 0.09, L + OV, T, [-FW, -0.135, 0], g(frameM), null, cast);
    box('bFrameR', heavy ? 0.08 : 0.06, heavy ? 0.11 : 0.09, L + OV, T, [FW, -0.135, 0], g(frameM), null, cast);
    box('bBelt', W, 0.04, L + OV, T, [0, 0, 0], g(beltMat), null, cast);
    if (heavy) for (const sx of [-1, 1]) box('bSkirt', 0.03, 0.12, L + OV, T, [sx * (W / 2 - 0.02), 0.07, 0], g(galvMat), null, cast); // skirt boards keep the heap on
    const drum = (z, y, parent) => cyl('bRoll', 0.13, 0.13, W + 0.06, parent, [0, y, z], g(m.steel), [0, 0, Math.PI / 2], 14, cast);
    if (!opts.hubIn) drum(-L / 2 + 0.05, -0.04, T);
    if (!opts.hubOut) drum(L / 2 - 0.05, -0.04, T);
    // carrying idlers about every metre and the return belt underneath
    if (!opts.steil) {
      const ni = Math.max(1, Math.round(L) - 1);
      for (let i = 1; i <= ni; i++) cyl('bIdler', 0.07, 0.07, W + 0.1, T, [0, -0.055, -L / 2 + L * i / (ni + 1)], g(m.steel), [0, 0, Math.PI / 2], 10, cast);
      box('bReturn', W - 0.04, 0.015, Math.max(0.1, L - 0.12), T, [0, -0.2, 0], g(beltMat), null, cast);
    }
    // joint: round belt piece (diameter = belt width) over the seam + a drum below it for changes of slope
    const joint = (z, y) => {
      cyl('bJoint', W, W, 0.04, root, [0, y, z], g(beltMat), null, 24, cast);
      cyl('bJointRing', W + 0.06, W + 0.06, 0.09, root, [0, y - 0.11, z], g(frameM), null, 24, cast);
      cyl('bJointDrum', 0.16, 0.16, W, root, [0, y - 0.07, z], g(m.steel), [0, 0, Math.PI / 2], 12, cast);
    };
    if (opts.steil) {
      // steep belt: raised side walls and cleats every ~0.45 m, hung on wall brackets (no trestle)
      box('bWallL', 0.04, 0.2, L, T, [-0.33, 0.08, 0], g(galvMat), null, cast);
      box('bWallR', 0.04, 0.2, L, T, [0.33, 0.08, 0], g(galvMat), null, cast);
      const nc = Math.max(2, Math.round(L / 0.45));
      for (let i = 0; i < nc; i++) box('bCleat', 0.58, 0.11, 0.04, T, [0, 0.07, -L / 2 + 0.2 + (L - 0.4) * i / (nc - 1)], g(m.steel), null, cast);
      const nb = Math.max(2, Math.round(L / 2.5) + 1);
      for (let i = 0; i < nb; i++) box('bBrk', 0.7, 0.05, 0.05, T, [0, -0.12, -L / 2 + 0.3 + (L - 0.6) * i / (nb - 1)], g(galvMat), null, cast);
    } else {
      if (opts.hubIn) joint(-L / 2, 0.5 - (opts.h || 0) / 2);
      if (opts.hubOut) joint(L / 2, 0.5 + (opts.h || 0) / 2);
    }
    const lg = Math.max(0, opts.lg || 0);
    if (opts.steil) {
      // nothing below: it hangs
    } else if (opts.legs) {
      // legs from the real ground: at every support point a pair of posts down to the ground, braced when they are long
      for (const Lg of opts.legs) {
        const top = 0.5 + (opts.h || 0) * Lg.s / (opts.len || 2) - 0.17, H = Lg.len;
        if (H < 0.02) continue;
        for (const x of [-FW + 0.02, FW - 0.02]) {
          box('bLeg', heavy ? 0.08 : 0.06, H, heavy ? 0.08 : 0.06, root, [x, top - H / 2, Lg.s], g(frameM), null, cast);
          box('bFoot', 0.16, 0.03, 0.16, root, [x, top - H + 0.015, Lg.s], g(galvMat), null, cast);
        }
        box('bCross', 2 * FW, 0.05, 0.05, root, [0, top - 0.04, Lg.s], g(frameM), null, cast);
        if (H > 1.2) {
          const n = Math.max(1, Math.round(H / 1.4)), seg = H / n, dl = Math.hypot(2 * FW - 0.04, seg), da = Math.atan2(seg, 2 * FW - 0.04);
          for (let k = 0; k < n; k++) {
            box('bCross', 2 * FW, 0.045, 0.045, root, [0, top - (k + 1) * seg + 0.1, Lg.s], g(frameM), null, cast);
            box('bDiag', dl, 0.04, 0.04, root, [0, top - (k + 0.5) * seg, Lg.s], g(frameM), [0, 0, (k % 2 ? 1 : -1) * da], cast);
          }
        }
      }
    } else if (Math.abs(opts.h || 0) < 0.05 && lg < 0.05) {
      // preview on the ground: a pair of short legs about every 2 m
      const nLeg = Math.max(2, Math.round(L / 2) + 1);
      for (let i = 0; i < nLeg; i++) { const z = -L / 2 + 0.2 + (L - 0.4) * i / (nLeg - 1); for (const x of [-FW + 0.03, FW - 0.03]) box('bLeg', 0.05, 0.42, 0.05, T, [x, -0.29, z], g(frameM), null, cast); }
    } else {
      // preview of an inclined / raised belt: a trestle in the middle, down to the ground
      const H = lg + 0.42;
      for (const x of [-FW + 0.03, FW - 0.03]) box('bPost', 0.07, H, 0.07, root, [x, 0.42 - H / 2, 0], g(frameM), null, cast);
      box('bCross', 2 * FW, 0.06, 0.06, root, [0, 0.3, 0], g(frameM), null, cast);
      if (H > 1.6) box('bCross', 2 * FW, 0.06, 0.06, root, [0, 0.42 - H * 0.6, 0], g(frameM), null, cast);
    }
  } else if (type === 'sieb') {
    // vibrating screen in the crusher's style (0.5.107): orange box on four springs and a steel stand, screen deck sloping
    // to the front (fines → output +z), feed box at the back (input −z), vibrator motor on the left, oversize chute right (+x).
    const O = crushPaint(false), D = m.steelDark, S = m.steel, PI = Math.PI;
    for (const sx of [-0.42, 0.42]) {
      for (const z of [0.55, -0.55]) box('vLeg', 0.1, 0.42, 0.12, root, [sx, 0.21, z], g(D), null, cast);
      box('vRail', 0.1, 0.06, 1.25, root, [sx, 0.42, 0], g(D), null, cast);
      box('vStr', 0.06, 0.06, 1.1, root, [sx, 0.13, 0], g(D), null, cast);
      for (const z of [0.5, -0.5]) cyl('vSpring', 0.11, 0.11, 0.14, root, [sx, 0.52, z], g(S), null, 8, cast);
    }
    for (const z of [0.55, -0.55]) box('vRailX', 0.84, 0.06, 0.1, root, [0, 0.42, z], g(D), null, cast);
    // the screen box: two side walls (open top), tilted 8° down to the front
    const T = new BABYLON.TransformNode('vTilt', scene); T.parent = root; T.position.y = 0.78; T.rotation.x = 0.14;
    for (const sx of [-0.45, 0.45]) box('vWall', 0.05, 0.42, 1.35, T, [sx, 0, 0], g(O), null, cast);
    box('vBack', 0.95, 0.42, 0.05, T, [0, 0, -0.66], g(O), null, cast);
    box('vDeck', 0.86, 0.03, 1.3, T, [0, -0.02, 0], g(S), null, cast);                // screen mesh
    for (let k = -2; k <= 2; k++) box('vBar', 0.86, 0.035, 0.03, T, [0, 0.0, k * 0.26], g(D), null, cast);
    box('vDeck2', 0.86, 0.03, 1.2, T, [0, -0.18, 0.04], g(D), null, cast);            // lower deck / pan
    for (const z of [-0.4, 0.1, 0.55]) box('vRib', 1.0, 0.07, 0.07, T, [0, 0.19, z], g(D), null, cast);
    // vibrator motor on the left wall
    cyl('vMotor', 0.26, 0.26, 0.36, root, [-0.62, 0.86, -0.05], g(S), [0, 0, PI / 2], 14, cast);
    cyl('vMEnd', 0.28, 0.28, 0.07, root, [-0.8, 0.86, -0.05], g(D), [0, 0, PI / 2], 14, cast);
    box('vMBase', 0.08, 0.3, 0.4, root, [-0.5, 0.86, -0.05], g(D), null, cast);
    // feed box at the back
    box('vFeed', 0.95, 0.22, 0.35, root, [0, 1.13, -0.55], g(O), [-0.35, 0, 0], cast);
    // fines lip at the front (output), oversize chute on the right side (+x, port R)
    box('vLip', 0.7, 0.03, 0.3, root, [0, 0.6, 0.78], g(D), [0.35, 0, 0], cast);
    box('vChute', 0.5, 0.04, 0.5, root, [0.72, 0.55, 0.05], g(D), [0, 0, -0.45], cast);
    for (const z of [-0.2, 0.3]) box('vChuteW', 0.5, 0.1, 0.03, root, [0.72, 0.6, z], g(D), [0, 0, -0.45], cast);
  } else if (type === 'brecher') {
    // jaw crusher after the concept art (Julian, 11.12.): orange housing on a steel stand, square hopper at the back (input),
    // motor on top, big spoked flywheel at the right side (+x), chute in front (output, +z). Footprint ~1.0 x 1.9 m, height ~2 m.
    const O = crushPaint(false), D = m.steelDark, S = m.steel, PI = Math.PI;
    // stand: four legs, top frame, lower stretchers
    for (const sx of [-0.44, 0.44]) {
      for (const z of [0.69, -0.75]) box('cLeg', 0.13, 0.5, 0.15, root, [sx, 0.25, z], g(D), null, cast);
      box('cRailT', 0.12, 0.06, 1.65, root, [sx, 0.48, -0.03], g(D), null, cast);
      box('cStrL', 0.07, 0.07, 1.36, root, [sx, 0.16, -0.03], g(D), null, cast);
    }
    for (const z of [0.69, -0.75]) box('cRailX', 0.9, 0.06, 0.12, root, [0, 0.48, z], g(D), null, cast);
    box('cStrX', 0.8, 0.07, 0.07, root, [0, 0.16, -0.03], g(D), null, cast);
    // housing: lower box, upper block, chamfered front (a square turned by 45 degrees gives the slope)
    box('cLow', 0.9, 0.59, 1.64, root, [0, 0.805, -0.02], g(O), null, cast);
    box('cUp', 0.9, 0.3, 1.34, root, [0, 1.25, -0.17], g(O), null, cast);
    box('cSlope', 0.9, 0.424, 0.424, root, [0, 1.1, 0.5], g(O), [PI / 4, 0, 0], cast);
    // hopper: square, widening upwards; dark inside
    const hop = cyl('cHopper', 1.506, 1.06, 0.57, root, [0, 1.685, -0.425], g(crushPaint(true)), null, 4, cast); hop.rotation.y = PI / 4;
    box('cHopIn', 0.98, 0.02, 0.98, root, [0, 1.955, -0.425], g(D), null, cast);
    // motor on a base plate
    box('cMBase', 0.64, 0.04, 0.38, root, [0.02, 1.42, 0.28], g(D), null, cast);
    cyl('cMotor', 0.32, 0.32, 0.5, root, [0.02, 1.6, 0.28], g(S), [0, 0, PI / 2], 16, cast);
    for (const dx of [-0.28, 0.28]) cyl('cMEnd', 0.34, 0.34, 0.1, root, [0.02 + dx, 1.6, 0.28], g(S), [0, 0, PI / 2], 16, cast);
    box('cMBox', 0.3, 0.09, 0.17, root, [0.02, 1.8, 0.28], g(S), null, cast);
    // flywheel: dark rim, orange disc behind three spokes, hub
    const wy = 1.15, wz = -0.29;
    cyl('cWheel', 1.0, 1.0, 0.12, root, [0.53, wy, wz], g(D), [0, 0, PI / 2], 28, cast);
    cyl('cWheelIn', 0.74, 0.74, 0.135, root, [0.53, wy, wz], g(O), [0, 0, PI / 2], 24, cast);
    for (const a of [PI / 2, PI * 7 / 6, PI * 11 / 6]) box('cSpoke', 0.15, 0.38, 0.1, root, [0.53, wy + 0.19 * Math.cos(a), wz + 0.19 * Math.sin(a)], g(D), [a, 0, 0], cast);
    cyl('cHub', 0.28, 0.28, 0.2, root, [0.58, wy, wz], g(D), [0, 0, PI / 2], 14, cast);
    // chute (output): floor with two side lips, sloping down to the belt
    box('cChute', 0.6, 0.03, 0.46, root, [0, 0.56, 0.93], g(D), [0.33, 0, 0], cast);
    for (const sx of [-0.3, 0.3]) box('cChuteW', 0.03, 0.09, 0.46, root, [sx, 0.6, 0.93], g(D), [0.33, 0, 0], cast);
  } else if (type === 'sortierer2' || type === 'sortierer3') {
    // sorter in the crusher's style (0.5.107): short belt on a steel stand, orange scanner hood with a window strip over it,
    // air-jet bar after the hood, control cabinet at the back, chutes to the side outputs (R = +x, L = −x).
    const O = crushPaint(false), D = m.steelDark, S = m.steel;
    for (const sx of [-0.42, 0.42]) {
      for (const z of [0.7, -0.7]) box('oLeg', 0.1, 0.42, 0.12, root, [sx, 0.21, z], g(D), null, cast);
      box('oRail', 0.08, 0.12, 1.6, root, [sx, 0.44, 0], g(galvMat), null, cast);
    }
    box('oStr', 0.78, 0.06, 0.06, root, [0, 0.15, 0], g(D), null, cast);
    box('oBelt', 0.66, 0.04, 1.58, root, [0, 0.49, 0], g(beltMat), null, cast);
    for (const z of [-0.79, 0.79]) cyl('oDrum', 0.14, 0.14, 0.7, root, [0, 0.44, z], g(S), [0, 0, Math.PI / 2], 12, cast);
    // scanner hood over the first half
    box('oHoodT', 0.92, 0.05, 0.62, root, [0, 1.0, -0.25], g(O), null, cast);
    for (const sx of [-0.45, 0.45]) box('oHoodS', 0.04, 0.5, 0.62, root, [sx, 0.76, -0.25], g(O), null, cast);
    box('oWin', 0.02, 0.14, 0.4, root, [0.47, 0.82, -0.25], g(glassMat()), null, cast);
    box('oLamp', 0.6, 0.04, 0.08, root, [0, 0.96, -0.25], g(sortLampMat()), null, false);
    // air-jet bar with nozzles
    box('oJet', 0.86, 0.08, 0.08, root, [0, 0.66, 0.25], g(S), null, cast);
    for (let k = -3; k <= 3; k++) cyl('oNoz', 0.03, 0.03, 0.08, root, [k * 0.1, 0.6, 0.25], g(D), null, 6, cast);
    // control cabinet at the back
    box('oCab', 0.5, 0.55, 0.22, root, [0, 0.98, -0.72], g(O), null, cast);
    box('oCabD', 0.4, 0.4, 0.02, root, [0, 0.98, -0.84], g(D), null, cast);
    // side chutes
    box('oChuteR', 0.45, 0.04, 0.42, root, [0.66, 0.38, 0.3], g(D), [0, 0, -0.45], cast);
    for (const z of [0.1, 0.5]) box('oChuteRW', 0.45, 0.08, 0.03, root, [0.66, 0.42, z], g(D), [0, 0, -0.45], cast);
    if (type === 'sortierer3') {
      box('oChuteL', 0.45, 0.04, 0.42, root, [-0.66, 0.38, 0.3], g(D), [0, 0, 0.45], cast);
      for (const z of [0.1, 0.5]) box('oChuteLW', 0.45, 0.08, 0.03, root, [-0.66, 0.42, z], g(D), [0, 0, 0.45], cast);
    }
  } else if (type === 'zusammen') {
    // merger (0.5.109): round collecting funnel on a short stand, outlet chute at the front (+z) – belts end over the mouth from any side
    const O = crushPaint(false), D = m.steelDark, S = m.steel;
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) box('zLeg', 0.07, 0.6, 0.07, root, [x, 0.3, z], g(D), null, cast);
    box('zRing', 0.9, 0.05, 0.05, root, [0, 0.35, -0.4], g(D), null, cast); box('zRing', 0.9, 0.05, 0.05, root, [0, 0.35, 0.4], g(D), null, cast);
    const fun = cyl('zFun', 1.9, 0.5, 0.5, root, [0, 0.85, 0], g(O), null, 24, cast); fun.material.backFaceCulling = false;
    cyl('zRim', 1.95, 1.95, 0.06, root, [0, 1.1, 0], g(S), null, 24, cast);
    box('zChute', 0.4, 0.08, 0.7, root, [0, 0.52, 0.6], g(D), [0.2, 0, 0], cast);
    for (const sx of [-0.2, 0.2]) box('zChuteW', 0.03, 0.1, 0.7, root, [sx, 0.58, 0.6], g(D), [0.2, 0, 0], cast);
  } else if (type === 'lager') {
    // storage silo (0.5.110): round steel tank on four legs, conical mouth on top, outlet chute at the front (+z)
    const O = crushPaint(false), D = m.steelDark, S = m.steel;
    for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) box('lLeg', 0.14, 1.0, 0.14, root, [x, 0.5, z], g(D), null, cast);
    for (const y of [0.35, 0.8]) for (const s2 of [-1, 1]) { box('lBr', 1.8, 0.07, 0.07, root, [0, y, s2 * 0.9], g(D), null, cast); box('lBr', 0.07, 0.07, 1.8, root, [s2 * 0.9, y, 0], g(D), null, cast); }
    cyl('lBody', 2.1, 2.1, 1.6, root, [0, 1.8, 0], g(O), null, 28, cast);
    for (const y of [1.3, 1.8, 2.3]) cyl('lBand', 2.16, 2.16, 0.07, root, [0, y, 0], g(S), null, 28, cast);
    const cone = cyl('lCone', 3.0, 2.1, 0.7, root, [0, 2.95, 0], g(O), null, 28, cast); cone.material.backFaceCulling = false;
    cyl('lRim', 3.05, 3.05, 0.06, root, [0, 3.3, 0], g(S), null, 28, cast);
    cyl('lFun', 1.0, 1.0, 0.5, root, [0, 0.82, 0], g(D), null, 12, cast);
    box('lChute', 0.5, 0.1, 0.9, root, [0, 0.55, 1.0], g(D), [0.25, 0, 0], cast);
    for (const sx of [-0.25, 0.25]) box('lChuteW', 0.04, 0.14, 0.9, root, [sx, 0.62, 1.0], g(D), [0.25, 0, 0], cast);
    box('lGauge', 0.12, 0.9, 0.05, root, [0, 1.8, 1.07], g(glassMat()), null, false);
  } else if (type === 'ofen1' || type === 'ofen2' || type === 'ofen3') {
    // smelting furnace (0.5.110), three sizes: dark brick body, glowing mouth at the front, chimney, feed chute at the back (−z)
    const k = type === 'ofen1' ? 1 : type === 'ofen2' ? 1.35 : 1.8, D = m.steelDark, S = m.steel;
    box('fBase', 1.5 * k, 0.2, 1.5 * k, root, [0, 0.1, 0], g(D), null, cast);
    box('fBody', 1.3 * k, 1.1 * k, 1.3 * k, root, [0, 0.2 + 0.55 * k, 0], g(furnMat()), null, cast);
    box('fTop', 1.4 * k, 0.1, 1.4 * k, root, [0, 0.25 + 1.1 * k, 0], g(S), null, cast);
    box('fMouth', 0.55 * k, 0.4 * k, 0.05, root, [0, 0.55 * k, 0.66 * k], g(sortLampMat()), null, false);
    box('fDoor', 0.7 * k, 0.55 * k, 0.04, root, [0, 0.55 * k, 0.69 * k], g(D), null, cast);
    cyl('fChim', 0.4 * k, 0.32 * k, 1.1 * k, root, [0.35 * k, 0.8 + 1.1 * k, -0.3 * k], g(S), null, 12, cast);
    cyl('fChimTop', 0.5 * k, 0.5 * k, 0.08, root, [0.35 * k, 1.38 + 1.1 * k, -0.3 * k], g(D), null, 12, cast);
    for (const x of [-0.5, 0.5]) cyl('fPipe', 0.06, 0.06, 1.0 * k, root, [x * k, 0.6 * k + 0.25, 0.7 * k], g(S), null, 8, cast);
    box('fIn', 0.55, 0.06, 0.7, root, [0, 0.55 * k, -0.95 * k], g(D), [-0.25, 0, 0], cast);
    for (const sx of [-0.27, 0.27]) box('fInW', 0.03, 0.12, 0.7, root, [sx, 0.6 * k, -0.95 * k], g(D), [-0.25, 0, 0], cast);
    box('fOut', 0.5, 0.06, 0.6, root, [0, 0.3, 0.95 * k], g(D), [0.25, 0, 0], cast);
    box('fCab', 0.35, 0.5, 0.2, root, [-0.55 * k, 0.5, 0.68 * k], g(crushPaint(false)), null, cast);
  } else if (type === 'teiler') {
    // splitter (0.5.109): orange box on four legs, input chute at the back (−z), outlets straight on (+z) and right (+x), sorting flap on top
    const O = crushPaint(false), D = m.steelDark, S = m.steel;
    for (const sx of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) box('tLeg', 0.08, 0.5, 0.08, root, [sx, 0.25, z], g(D), null, cast);
    box('tBody', 0.9, 0.5, 0.9, root, [0, 0.72, 0], g(O), null, cast);
    box('tTop', 0.96, 0.05, 0.96, root, [0, 1.0, 0], g(S), null, cast);
    box('tFlap', 0.06, 0.05, 0.6, root, [0.12, 1.06, 0], g(D), [0, 0.5, 0], cast);
    cyl('tKnob', 0.16, 0.16, 0.1, root, [-0.25, 1.08, 0.2], g(D), null, 10, cast);
    box('tIn', 0.4, 0.06, 0.55, root, [0, 0.72, -0.7], g(D), [-0.25, 0, 0], cast);
    for (const sx of [-0.2, 0.2]) box('tInW', 0.03, 0.12, 0.55, root, [sx, 0.76, -0.7], g(D), [-0.25, 0, 0], cast);
    box('tOut', 0.36, 0.05, 0.5, root, [0, 0.5, 0.68], g(D), [0.25, 0, 0], cast);
    box('tOutR', 0.5, 0.05, 0.36, root, [0.68, 0.5, 0], g(D), [0, 0, -0.25], cast);
    for (const sx of [-0.18, 0.18]) box('tOutW', 0.03, 0.1, 0.5, root, [sx, 0.54, 0.68], g(D), [0.25, 0, 0], cast);
    for (const z of [-0.18, 0.18]) box('tOutRW', 0.5, 0.1, 0.03, root, [0.68, 0.54, z], g(D), [0, 0, -0.25], cast);
  } else if (type === 'pumpe') {
    box('pBase', 0.8, 0.08, 0.5, root, [0, 0.04, 0], g(m.steelDark), null, cast);
    cyl('pMotor', 0.32, 0.32, 0.5, root, [-0.15, 0.3, 0], g(pwrMat()), [0, 0, Math.PI / 2], 14, cast);
    cyl('pHousing', 0.36, 0.36, 0.2, root, [0.25, 0.3, 0], g(m.steelDark), [0, 0, Math.PI / 2], 14, cast);
    cyl('pHose', 0.09, 0.09, 1.2, root, [0.35, 0.9, 0], g(m.steelDark), null, 8, cast);
  } else if (type === 'luefter') {
    for (const x of [-0.35, 0.35]) box('fLeg', 0.06, 0.6, 0.4, root, [x, 0.3, 0], g(m.steelDark), null, cast);
    cyl('fRing', 0.75, 0.75, 0.35, root, [0, 0.75, 0], g(pwrMat()), [Math.PI / 2, 0, 0], 18, cast);
    box('fBlade1', 0.6, 0.08, 0.02, root, [0, 0.75, 0.05], g(m.steelDark), null, cast);
    box('fBlade2', 0.08, 0.6, 0.02, root, [0, 0.75, 0.05], g(m.steelDark), null, cast);
  }
  return root;
}

// ---- mine railway (procedural) ----
let railMats = null;
function railMat() {
  if (!railMats) railMats = {
    sleeper: wear(pbr('railSleeper', { color: '#5a4632', roughness: 0.95 }), 'wood'),
    rail: wear(pbr('railSteel', { color: '#6d6a66', metallic: 0.85, roughness: 0.38 }), 'steel'),
    tub: wear(pbr('loreTub', { color: '#4f5a52', metallic: 0.55, roughness: 0.6 }), 'paint'),
    loco: wear(pbr('locoPaint', { color: '#c8551d', metallic: 0.3, roughness: 0.5 }), 'paint'),
    fill: pbr('loreFill', { color: '#6b5a48', roughness: 1 }),
  };
  return railMats;
}
// merge the parts of one object per material, keep the result under the root (one draw call per material)
// tilt of a belt piece: rise h (m) over its horizontal length len; built = length the model was built with
export function setBeltSlope(root, h, len = 2, built = len) {
  const T = root.metadata && root.metadata.tilt; if (!T) return;
  T.rotation.x = -Math.atan2(h, len); T.scaling.z = Math.hypot(len, h) / built;
}
export function mergeUnder(root, cast) {
  const groups = new Map();
  for (const m of root.getChildMeshes(false)) {
    if (m.metadata && m.metadata.keep) continue;
    m.computeWorldMatrix(true); if (m.getWorldMatrix().determinant() < 0) continue; // mirrored glTF parts would turn inside out
    const k = m.material ? m.material.uniqueId : 0; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    let merged = null;
    try { merged = BABYLON.Mesh.MergeMeshes(list, true, true); } catch (e) { merged = null; } // e.g. glTF parts with other vertex attributes
    if (!merged) continue;
    merged.parent = root; merged.receiveShadows = true; merged.isPickable = false;
    if (cast) addCaster(merged);
  }
}
export function buildRail(scene, type, ghost, h = 0, opts = {}) {
  const R = railMat(), m = M(), cast = !ghost, g = (x) => ghost || x;
  const root = new BABYLON.TransformNode('pl_' + type, scene);
  if (type === 'gleis' || type === 'gleis_kurve') {
    const p = { t: type, x: 0, y: 0, z: 0, yaw: 0, h, len: opts.len, r: opts.r, a: opts.a }, L = pieceLen(p);
    const at = (sv) => pointAt(p, sv);
    // sleepers every 0.5 m
    for (let sv = 0.25; sv < L; sv += 0.5) { const P = at(sv); box('slp', 1.15, 0.1, 0.2, root, [P.x, P.y + 0.05, P.z], g(R.sleeper), [0, P.yaw, 0], cast); }
    // two rails from short straight segments
    const n = type === 'gleis' ? 1 : Math.max(4, Math.ceil(L / 0.5));
    for (const side of [-0.38, 0.38]) for (let i = 0; i < n; i++) {
      const A = at(L * i / n), B = at(L * (i + 1) / n);
      const off = (P) => [P.x + side * Math.cos(P.yaw), P.y + 0.15, P.z - side * Math.sin(P.yaw)];
      const a = off(A), b = off(B), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
      box('rail', 0.07, 0.1, len + 0.02, root, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], g(R.rail), [-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0], cast);
    }
    if (!ghost) mergeUnder(root, cast);
    return root;
  }
  // wheels + chassis shared by cart and loco (origin = rail top centre, front = +z)
  for (const z of [-0.45, 0.45]) for (const x of [-0.38, 0.38]) cyl('wheel', 0.34, 0.34, 0.08, root, [x, 0.17 + 0.15, z], g(m.steelDark), [0, 0, Math.PI / 2], 12, cast);
  box('chassis', 0.85, 0.12, 1.4, root, [0, 0.42, 0], g(m.steelDark), null, cast);
  for (const z of [-0.78, 0.78]) box('coupler', 0.12, 0.08, 0.16, root, [0, 0.42, z], g(m.steel), null, cast);
  if (type === 'lore') {
    box('tubBottom', 0.9, 0.06, 1.3, root, [0, 0.52, 0], g(R.tub), null, cast);
    for (const x of [-0.47, 0.47]) box('tubSide', 0.05, 0.55, 1.3, root, [x, 0.78, 0], g(R.tub), [0, 0, x > 0 ? -0.18 : 0.18], cast);
    for (const z of [-0.66, 0.66]) box('tubEnd', 1.05, 0.55, 0.05, root, [0, 0.78, z], g(R.tub), null, cast);
    if (!ghost) {
      const fill = box('loreFill', 0.95, 0.4, 1.25, root, [0, 0.62, 0], R.fill, null, false);
      fill.metadata = { keep: true }; fill.isVisible = false;
      mergeUnder(root, cast);
      root.metadata = { fill };
    }
    return root;
  }
  // locomotive: low body, driver's cab at the back, headlight in front
  box('locoBody', 0.9, 0.55, 1.0, root, [0, 0.76, 0.2], g(R.loco), null, cast);
  box('locoCab', 0.9, 0.85, 0.5, root, [0, 0.9, -0.45], g(R.loco), null, cast);
  box('locoRoof', 1.0, 0.06, 0.65, root, [0, 1.36, -0.45], g(m.steelDark), null, cast);
  box('locoGrille', 0.6, 0.3, 0.02, root, [0, 0.8, 0.71], g(m.steelDark), null, cast);
  const lamp = cyl('locoLamp', 0.16, 0.16, 0.08, root, [0, 1.12, 0.71], g(m.lampOn || m.steel), [Math.PI / 2, 0, 0], 10, false);
  if (!ghost) { lamp.metadata = { keep: true }; mergeUnder(root, cast); root.metadata = { lamp }; }
  return root;
}
