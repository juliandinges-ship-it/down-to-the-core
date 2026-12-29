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

// 0.5.307: the cascades take turns. While you stand, walk or work, each picture draws only one of them (near ones more often) and the others keep what they
// drew a picture ago – map AND matrix, so a shadow never sits in the wrong place. Turning quickly, a jump of the view or of the sun: all of them at once, as before.
export const TURN = { deg: 3, move: 0.6, age: 6 };
export const order = (n) => { const out = []; for (let i = 1; i < n; i++) out.push(0, i); return out.length ? out : [0]; }; // 2: 0 1 · 3: 0 1 0 2 · 4: 0 1 0 2 0 3
// c = { v: view, l: light it was drawn with, t: when }; now = { v, l, t }; d·d' = cosine
export function stale(c, now) {
  if (!c) return true; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cos = Math.cos(TURN.deg * Math.PI / 180);
  return now.t - c.t >= TURN.age || dot(c.v, now.v) < cos || dot(c.l, now.l) < 0.99999 || Math.hypot(c.p[0] - now.p[0], c.p[1] - now.p[1], c.p[2] - now.p[2]) > TURN.move;
}
export function takeTurns(scene, shadow) {
  const sm = shadow && shadow.getShadowMap && shadow.getShadowMap(), calc = shadow && shadow._computeMatrices, draw = sm && sm._renderToTarget;
  const lists = shadow && [shadow._viewMatrices, shadow._projectionMatrices, shadow._transformMatrices], ctl = { all: 0, due: [], on: false, again(n = 2) { this.all = Math.max(this.all, n); } };
  if (!calc || !draw || !shadow._transformMatricesAsArray || lists.some((L) => !L || !L.length || !L[0].copyFrom)) return ctl; // (another engine version: everything stays as it was)
  const last = [], keep = lists.map((L) => L.map((m) => m.clone())); let k = 0, t = 0; ctl.on = true;
  shadow._computeMatrices = function () {
    const n = shadow.numCascades, O = order(n), cam = scene.activeCamera; t++;
    const L = [shadow._viewMatrices, shadow._projectionMatrices, shadow._transformMatrices];
    for (let c = 0; c < n; c++) for (let j = 0; j < 3; j++) keep[j][c].copyFrom(L[j][c]);
    calc.call(shadow);
    const m = cam && cam.getViewMatrix ? cam.getViewMatrix().m : null, l = shadow._lightDirection, p = cam && cam.globalPosition;
    const now = m && l && p ? { v: [m[2], m[6], m[10]], l: [l.x, l.y, l.z], p: [p.x, p.y, p.z], t } : null, turn = O[k++ % O.length], all = ctl.all > 0 || !now; if (ctl.all) ctl.all--;
    for (let c = 0; c < n; c++) {
      const due = ctl.due[c] = all || c === turn || stale(last[c], now);
      if (due) { last[c] = now; continue; }
      for (let j = 0; j < 3; j++) L[j][c].copyFrom(keep[j][c]);
      L[2][c].copyToArray(shadow._transformMatricesAsArray, 16 * c);
    }
  };
  sm._renderToTarget = function (face, pp, dump, layer = 0, ...r) { if (ctl.due[layer] === false) return undefined; return draw.call(sm, face, pp, dump, layer, ...r); };
  return ctl;
}
