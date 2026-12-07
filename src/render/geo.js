// Small geometry helpers on top of Babylon MeshBuilder.
let scene, shadow;
export function initGeo(sc, sh) { scene = sc; shadow = sh; }

function place(m, parent, p, r, mat, cast = true) {
  if (parent) m.parent = parent;
  if (p) m.position.set(p[0], p[1], p[2]);
  if (r) m.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0);
  if (mat) m.material = mat;
  m.receiveShadows = true;
  m.isPickable = false;
  if (cast && shadow) shadow.addShadowCaster(m);
  return m;
}

export function box(name, w, h, d, parent, p, mat, r, cast) {
  return place(BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene), parent, p, r, mat, cast);
}
export function cyl(name, dTop, dBottom, h, parent, p, mat, r, tess = 16, cast) {
  return place(BABYLON.MeshBuilder.CreateCylinder(name, { diameterTop: dTop, diameterBottom: dBottom, height: h, tessellation: tess }, scene), parent, p, r, mat, cast);
}
export function sphere(name, d, parent, p, mat, seg = 16, cast) {
  return place(BABYLON.MeshBuilder.CreateSphere(name, { diameter: d, segments: seg }, scene), parent, p, null, mat, cast);
}
export function capsule(name, h, rad, parent, p, mat, r, cast) {
  return place(BABYLON.MeshBuilder.CreateCapsule(name, { height: h, radius: rad, tessellation: 14, subdivisions: 2, capSubdivisions: 6 }, scene), parent, p, r, mat, cast);
}
export function plane(name, w, h, parent, p, mat, r) {
  return place(BABYLON.MeshBuilder.CreatePlane(name, { width: w, height: h }, scene), parent, p, r, mat, false);
}

// Convex 2D profile (x,y) extruded along local z (depth centred). Flat-shaded with outward normals.
export function prism(name, profile, depth, parent, p, mat, r, cast) {
  const pos = [], nor = [], uv = [], idx = [];
  const z0 = -depth / 2, z1 = depth / 2;
  let cx = 0, cy = 0; for (const q of profile) { cx += q[0]; cy += q[1]; } cx /= profile.length; cy /= profile.length;
  const tri = (a, b, c, n) => {
    // Babylon (left-handed, like CreatePlane): front face when cross(b-a, c-a) points away from n.
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cxp = uy * vz - uz * vy, cyp = uz * vx - ux * vz, czp = ux * vy - uy * vx;
    if (cxp * n[0] + cyp * n[1] + czp * n[2] > 0) { const t = b; b = c; c = t; }
    const base = pos.length / 3;
    for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); uv.push(v[3], v[4]); }
    idx.push(base, base + 1, base + 2);
  };
  // caps
  for (const [z, nz] of [[z1, 1], [z0, -1]]) {
    for (let i = 1; i < profile.length - 1; i++) {
      const A = [profile[0][0], profile[0][1], z, profile[0][0] / 2, profile[0][1] / 2];
      const B = [profile[i][0], profile[i][1], z, profile[i][0] / 2, profile[i][1] / 2];
      const C = [profile[i + 1][0], profile[i + 1][1], z, profile[i + 1][0] / 2, profile[i + 1][1] / 2];
      tri(A, B, C, [0, 0, nz]);
    }
  }
  // sides
  let acc = 0;
  for (let i = 0; i < profile.length; i++) {
    const a = profile[i], b = profile[(i + 1) % profile.length];
    const ex = b[0] - a[0], ey = b[1] - a[1], len = Math.hypot(ex, ey);
    let nx = ey / len, ny = -ex / len;
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    const A = [a[0], a[1], z0, z0 / 2, acc / 2], B = [b[0], b[1], z0, z0 / 2, (acc + len) / 2];
    const C = [b[0], b[1], z1, z1 / 2, (acc + len) / 2], D = [a[0], a[1], z1, z1 / 2, acc / 2];
    tri(A, B, C, [nx, ny, 0]); tri(A, C, D, [nx, ny, 0]);
    acc += len;
  }
  // Verify winding against Babylon's own convention (ComputeNormals faces the front side).
  const test = new Float32Array(pos.length);
  BABYLON.VertexData.ComputeNormals(pos, idx, test);
  if (test[0] * nor[0] + test[1] * nor[1] + test[2] * nor[2] < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  const m = new BABYLON.Mesh(name, scene);
  const vd = new BABYLON.VertexData();
  vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = idx;
  vd.applyToMesh(m);
  return place(m, parent, p, r, mat, cast);
}

// Organic blob: icosphere displaced with value noise (rocks, bushes, foliage).
export function blob(name, radius, noise, seed, amount, opts = {}) {
  const m = BABYLON.MeshBuilder.CreateIcoSphere(name, { radius, subdivisions: opts.sub ?? 3, flat: false, updatable: true }, scene);
  const pos = m.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const sy = opts.squashY ?? 1;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const l = Math.hypot(x, y, z) || 1;
    const f = opts.freq ?? 1.6;
    const n = noise.fbm3(x * f + seed, y * f - seed * 0.7, z * f + seed * 1.3, 3) - 0.5;
    const k = 1 + n * amount;
    pos[i] = x * k; pos[i + 1] = y * k * sy; pos[i + 2] = z * k;
    if (opts.flatBottom !== undefined && pos[i + 1] < opts.flatBottom) pos[i + 1] = opts.flatBottom + (pos[i + 1] - opts.flatBottom) * 0.15;
  }
  const idx = m.getIndices();
  const nor = new Float32Array(pos.length);
  BABYLON.VertexData.ComputeNormals(pos, idx, nor);
  m.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
  m.updateVerticesData(BABYLON.VertexBuffer.NormalKind, nor);
  if (opts.colorFn) {
    const col = new Float32Array(pos.length / 3 * 4);
    for (let i = 0, v = 0; i < pos.length; i += 3, v += 4) {
      const c = opts.colorFn(pos[i], pos[i + 1], pos[i + 2]);
      col[v] = c[0]; col[v + 1] = c[1]; col[v + 2] = c[2]; col[v + 3] = 1;
    }
    m.setVerticesData(BABYLON.VertexBuffer.ColorKind, col);
  }
  m.refreshBoundingInfo();
  m.isPickable = false; m.receiveShadows = true;
  return m;
}

export function addCaster(m) { if (shadow) shadow.addShadowCaster(m); }
export function removeCaster(m) { if (shadow) shadow.removeShadowCaster(m); }
export function shadowGen() { return shadow; }

// Merge all static child meshes of the given nodes by material (one draw call per material instead of one per part).
// Meshes in `keep` stay separate (their material is changed at runtime via the mesh reference).
export function mergeStatic(nodes, keep = new Set()) {
  const groups = new Map();
  const casters = shadow ? new Set(shadow.getShadowMap().renderList) : new Set();
  for (const n of nodes) for (const m of n.getChildMeshes(false)) {
    if (keep.has(m) || m.getClassName() !== 'Mesh' || !m.isVisible || !m.material || !m.getTotalVertices() || m.skeleton || m.hasThinInstances || m.instances.length) continue;
    m.computeWorldMatrix(true);
    if (m.getWorldMatrix().determinant() < 0) continue;
    const kinds = m.getVerticesDataKinds().slice().sort().join(',');
    const key = m.material.uniqueId + '|' + kinds + '|' + casters.has(m) + '|' + m.material.backFaceCulling;
    let g = groups.get(key); if (!g) groups.set(key, g = { list: [], cast: casters.has(m) }); g.list.push(m);
  }
  let before = 0, after = 0;
  for (const g of groups.values()) {
    before += g.list.length;
    if (g.list.length < 2) { after++; continue; }
    const merged = BABYLON.Mesh.MergeMeshes(g.list, true, true);
    if (!merged) { after += g.list.length; continue; }
    merged.receiveShadows = true; merged.isPickable = false; merged.freezeWorldMatrix();
    if (g.cast && shadow) shadow.addShadowCaster(merged);
    after++;
  }
  return { before, after };
}
