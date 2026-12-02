// Procedural props: hand tools and buckets (placeholders until real models are imported).
import { box, cyl, sphere } from './geo.js';
import { M } from './materials.js';

// Tool node: grip at origin, tool extends along local -y.
export function buildTool(id, scene, name = 'tool') {
  const m = M();
  const root = new BABYLON.TransformNode(name + '_' + id, scene);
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
    default: break;
  }
  return root;
}

export function buildBucket(scene, large = false) {
  const m = M();
  const root = new BABYLON.TransformNode('bucket', scene);
  const s = large ? 1.3 : 1;
  const body = cyl('bucketBody', 0.28 * s, 0.22 * s, 0.28 * s, root, [0, -0.2 * s, 0], m.bucket, null, 20);
  const handle = BABYLON.MeshBuilder.CreateTorus('bucketHandle', { diameter: 0.3 * s, thickness: 0.012, tessellation: 24 }, scene);
  handle.parent = root; handle.rotation.z = Math.PI / 2; handle.position.y = -0.17 * s; handle.material = m.steel;
  const fill = cyl('bucketFill', 0.26 * s, 0.22 * s, 0.02, root, [0, -0.33 * s, 0], m.dirtHeap, null, 20, false);
  return { root, body, fill, s };
}

export function setBucketFill(b, f, colorMat) {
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

export function buildWheelbarrow(scene) {
  const m = M();
  const root = new BABYLON.TransformNode('barrow', scene);
  const green = m.plasticGreen;
  box('tray', 0.62, 0.26, 0.86, root, [0, 0.5, 0.05], green);
  box('trayLip', 0.68, 0.04, 0.92, root, [0, 0.64, 0.05], m.steelDark);
  const fill = box('barrowFill', 0.56, 0.02, 0.78, root, [0, 0.4, 0.05], m.dirtHeap, null, false);
  const wheel = new BABYLON.TransformNode('wheel', scene); wheel.parent = root; wheel.position.set(0, 0.19, 0.62);
  cyl('tyre', 0.38, 0.38, 0.09, wheel, [0, 0, 0], m.steelDark, [0, 0, Math.PI / 2], 18);
  cyl('hub', 0.12, 0.12, 0.11, wheel, [0, 0, 0], m.steel, [0, 0, Math.PI / 2], 10);
  for (const sx of [-1, 1]) {
    cyl('handle', 0.035, 0.035, 1.3, root, [sx * 0.27, 0.55, -0.1], m.steel, [Math.PI / 2 + 0.22, 0, 0], 8);
    box('grip', 0.05, 0.05, 0.16, root, [sx * 0.27, 0.69, -0.72], m.boots);
    box('legB', 0.04, 0.38, 0.04, root, [sx * 0.22, 0.2, -0.2], m.steel);
  }
  return { root, wheel, fill };
}
