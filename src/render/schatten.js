// Which meshes are drawn into the shadow map (0.5.140). Babylon draws every caster into every cascade, wherever it stands. Here each cascade
// only gets what can touch its area – nothing visible changes – and small things further away are left out (their shadow would be a few pixels).
export const SMALL = { base: 14, per: 22 }; // a caster of radius r is kept up to base + per · r metres
// does a ball (x, y, z, r) touch the square area of a cascade? m = its world → clip matrix (row vectors), pad in metres
export function inCascade(m, x, y, z, r, pad = 3) {
  const sx = Math.hypot(m[0], m[4], m[8]), sy = Math.hypot(m[1], m[5], m[9]), R = r + pad;
  return Math.abs(x * m[0] + y * m[4] + z * m[8] + m[12]) <= 1 + R * sx && Math.abs(x * m[1] + y * m[5] + z * m[9] + m[13]) <= 1 + R * sy;
}
export const bigEnough = (d, r, was) => d - r < (SMALL.base + SMALL.per * r) * (was ? 1.12 : 1); // (a little slack so nothing flickers at the limit)

export function makeShadowFilter(scene, shadow) {
  const sm = shadow && shadow.getShadowMap && shadow.getShadowMap(); if (!sm) return { off() {}, stats: {} };
  let off = false; const none = [], lists = [], stats = { all: 0, drawn: [] };
  sm.getCustomRenderList = (layer, list, n) => {
    if (off) return none; // (an emptied caster list would recompile every shader)
    const T = shadow.getCascadeTransformMatrix && shadow.getCascadeTransformMatrix(layer), cam = scene.activeCamera; if (!T || !cam || !list) return null;
    const out = lists[layer] || (lists[layer] = []), m = T.m, c = cam.globalPosition; out.length = 0;
    for (let i = 0; i < n; i++) { const q = list[i]; if (!q || !q.isEnabled() || !q.isVisible) continue;
      if (q.skeleton || q.alwaysSelectAsActiveMesh) { out.push(q); continue; }
      const b = q.getBoundingInfo().boundingSphere, p = b.centerWorld, r = b.radiusWorld;
      if (layer === 0) q.shNear = bigEnough(Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z), r, q.shNear);
      if (q.shNear !== false && inCascade(m, p.x, p.y, p.z, r)) out.push(q); }
    stats.all = n; stats.drawn[layer] = out.length; return out;
  };
  return { off: (v) => { off = !!v; }, stats };
}
