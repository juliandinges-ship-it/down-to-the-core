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
