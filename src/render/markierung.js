// Mark of the object you aim at (0.5.144): eight small corner brackets around it instead of an outline round every single part.
// One mesh, one draw call. Carts, loco and bucket-wheel excavators get none: you stand in front of them, the hint at the bottom says enough.
export const corners = (lo, hi, gap = 0.04) => { // → list of bars [x0, y0, z0, x1, y1, z1]
  const a = lo.map((v) => v - gap), b = hi.map((v) => v + gap), L = [0, 1, 2].map((k) => Math.max(0.06, Math.min(0.4, (b[k] - a[k]) * 0.22))), out = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) { const p = [x ? b[0] : a[0], y ? b[1] : a[1], z ? b[2] : a[2]], s = [x ? -1 : 1, y ? -1 : 1, z ? -1 : 1]; for (let k = 0; k < 3; k++) { const q = p.slice(); q[k] += s[k] * L[k]; out.push([...p, ...q]); } }
  return out;
};
export function boundsOf(node) { // size of the object in its own (turned) frame
  const c = Math.cos(node.rotation.y), s = Math.sin(node.rotation.y), o = node.getAbsolutePosition(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const m of node.getChildMeshes(false)) { if (!m.isEnabled() || !m.isVisible || m.hasThinInstances || /lump|beltBed|beltRock|mvHeap|mvStream|mvFlow/.test(m.name) || !m.getTotalVertices()) continue; m.computeWorldMatrix(true);
    for (const v of m.getBoundingInfo().boundingBox.vectorsWorld) { const x = v.x - o.x, z = v.z - o.z, p = [x * c - z * s, v.y - o.y, x * s + z * c]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } } }
  return lo[0] > hi[0] ? (node.metadata && node.metadata.bounds ? node.metadata.bounds.map((v) => v.slice()) : null) : [lo, hi];
}
export function makeHoverFrame(scene) {
  if (!scene) return { show() {} };
  let mesh = null; const B = BABYLON, mat = new B.StandardMaterial('hoverFrame', scene); mat.disableLighting = true; mat.emissiveColor = new B.Color3(1, 0.8, 0.3); mat.alpha = 0.85; mat.fogEnabled = false;
  return { show(o) {
    if (mesh) { mesh.dispose(); mesh = null; } if (!o || !o.node || (o.p && /^(srad.*|lore|lok)$/.test(o.p.t))) return; // carts and loco: no mark (Julian, 0.5.147)
    const b = boundsOf(o.node); if (!b) return; if (b[1][1] > 0.3 && b[0][1] < 0.1 && b[0][1] > -0.3) b[0][1] = 0.1; /* (above the grass) */ const t = 0.022, parts = corners(...b).map((q) => { const d = [0, 1, 2].map((k) => Math.abs(q[k + 3] - q[k]) + t), m = B.MeshBuilder.CreateBox('hf', { width: d[0], height: d[1], depth: d[2] }, scene); m.position.set((q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2); return m; });
    mesh = B.Mesh.MergeMeshes(parts, true); mesh.name = 'hoverFrame'; mesh.material = mat; mesh.isPickable = false; const p = o.node.getAbsolutePosition(); mesh.position.set(p.x, p.y, p.z); mesh.rotation.y = o.node.rotation.y;
  } };
}

// 0.5.273: size of the ring at the aimed spot: D = distance to your eyes, f = how squarely you look at the ground (1 = straight, 0 = along it)
export const ringScale = (D, f) => Math.max(0.2, Math.min(1, (D - 0.2) / 1.8)) * Math.max(0.35, Math.min(1, f * 1.8));
