// Leather work glove (first-person hands): a loose fist built from simple parts.
// gloveParts() is pure data (testable without a renderer), buildGlove() turns it into meshes.
// Glove space: +z = from the wrist to the knuckles (along the forearm), +y = back of the hand, x = right.
// side: 1 = right hand, -1 = left hand (mirrored; the thumb is always on the inner side).

// lengths of the finger segments (index, middle, ring, little) – the middle finger is the longest
const FINGER = [[0.044, 0.04], [0.048, 0.044], [0.045, 0.04], [0.037, 0.032]];

export function gloveParts(side = 1) {
  const P = [];
  const box = (name, mat, size, pos) => P.push({ kind: 'box', name, mat, size, pos });
  const cap = (name, mat, r, a, b) => P.push({ kind: 'cap', name, mat, r, a, b });
  const cyl = (name, mat, d, len, z) => P.push({ kind: 'cyl', name, mat, d, len, pos: [0, 0, z] });
  // cuff: knitted, grey with an orange ring
  cyl('gCuff', 'cuff', 0.074, 0.075, -0.07);
  cyl('gStripe', 'stripe', 0.077, 0.012, -0.045);
  // back of the hand: a flat slab, rounded at the wrist and along the knuckles
  box('gBack', 'leather', [0.08, 0.032, 0.074], [0, 0, 0.013]);
  // the sides of the hand are rounded too (no hard box edges)
  for (const sx of [-1, 1]) cap('gSide', 'leather', 0.016, [sx * 0.025, -0.001, -0.024], [sx * 0.026, 0.0, 0.05]);
  cap('gHeel', 'leather', 0.017, [-0.023, -0.001, -0.024], [0.023, -0.001, -0.024]);
  cap('gKnuckles', 'leather', 0.018, [-0.024, 0.0, 0.05], [0.024, 0.0, 0.05]);
  // seam over the back of the hand (darker strip, like real gloves)
  box('gSeam', 'palm', [0.004, 0.0015, 0.055], [side * 0.012, 0.0165, 0.012]);
  // four curled fingers: first segment forward and down, second curls back under the hand
  FINGER.forEach(([l1, l2], i) => {
    const x = side * (-0.03 + i * 0.02);
    const r = i === 3 ? 0.0085 : 0.0095;
    const k = [0, 0.004, 0.055], m = [x, k[1] - l1 * 0.55, k[2] + l1 * 0.83], t = [x, m[1] - l2 * 0.9, m[2] - l2 * 0.42];
    cap('gFinger' + i + 'a', 'leather', r, [x, k[1], k[2]], m);
    cap('gFinger' + i + 'b', 'palm', r * 0.97, m, t);
  });
  // thumb on the inner side, lying across the curled fingers
  const tx = -side;
  cap('gThumbA', 'leather', 0.011, [tx * 0.036, -0.01, -0.004], [tx * 0.042, -0.02, 0.036]);
  cap('gThumbB', 'palm', 0.0105, [tx * 0.042, -0.02, 0.036], [tx * 0.02, -0.031, 0.066]);
  return P;
}

// bounding box of the parts (for the tests)
export function gloveBounds(parts) {
  const B = { min: [9, 9, 9], max: [-9, -9, -9] };
  const add = (p, r = 0) => { for (let i = 0; i < 3; i++) { B.min[i] = Math.min(B.min[i], p[i] - r); B.max[i] = Math.max(B.max[i], p[i] + r); } };
  for (const q of parts) {
    if (q.kind === 'cap') { add(q.a, q.r); add(q.b, q.r); }
    else if (q.kind === 'box') { add(q.pos.map((v, i) => v - q.size[i] / 2)); add(q.pos.map((v, i) => v + q.size[i] / 2)); }
    else { add([q.pos[0] - q.d / 2, q.pos[1] - q.d / 2, q.pos[2] - q.len / 2]); add([q.pos[0] + q.d / 2, q.pos[1] + q.d / 2, q.pos[2] + q.len / 2]); }
  }
  return B;
}

let mats = null, owner = null; // (once per scene, 0.5.311)
export function gloveMaterials(pbr, scene) {
  if (owner !== scene) { mats = null; owner = scene; }
  if (!mats) mats = {
    leather: pbr('gloveLeather', { color: '#b08650', roughness: 0.82 }),
    palm: pbr('glovePalm', { color: '#7a5a36', roughness: 0.9 }),
    cuff: pbr('gloveCuff', { color: '#55595d', roughness: 0.95 }),
    stripe: pbr('gloveStripe', { color: '#e07a22', roughness: 0.8 }),
  };
  return mats;
}

export function buildGlove(scene, parent, side, materials, onMesh) {
  const root = new BABYLON.TransformNode('glove' + (side > 0 ? 'R' : 'L'), scene); root.parent = parent;
  const by = {}; // 0.5.260: nothing in the glove moves on its own, so all parts of one colour become one mesh (4 instead of 18 per hand)
  for (const q of gloveParts(side)) {
    let m;
    if (q.kind === 'box') {
      m = BABYLON.MeshBuilder.CreateBox(q.name, { width: q.size[0], height: q.size[1], depth: q.size[2] }, scene);
      m.position.set(q.pos[0], q.pos[1], q.pos[2]);
    } else if (q.kind === 'cyl') {
      m = BABYLON.MeshBuilder.CreateCylinder(q.name, { diameter: q.d, height: q.len, tessellation: 14 }, scene);
      m.position.set(q.pos[0], q.pos[1], q.pos[2]); m.rotation.x = Math.PI / 2;
    } else {
      const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1], dz = q.b[2] - q.a[2], len = Math.hypot(dx, dy, dz);
      m = BABYLON.MeshBuilder.CreateCapsule(q.name, { height: len + 2 * q.r, radius: q.r, tessellation: 10, subdivisions: 1, capSubdivisions: 4 }, scene);
      m.position.set((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2);
      const nx = dx / len, ny = dy / len, nz = dz / len, s = Math.hypot(nz, nx);
      m.rotationQuaternion = s < 1e-5 ? BABYLON.Quaternion.Identity() : BABYLON.Quaternion.RotationAxis(new BABYLON.Vector3(nz / s, 0, -nx / s), Math.atan2(s, ny));
    }
    (by[q.mat] || (by[q.mat] = [])).push(m);
  }
  for (const k in by) { const m = by[k].length > 1 ? BABYLON.Mesh.MergeMeshes(by[k], true, true) : by[k][0]; m.name = 'glove_' + k; m.material = materials[k]; m.parent = root; if (onMesh) onMesh(m); }
  return root;
}
