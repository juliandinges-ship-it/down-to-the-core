// Less work for the graphics chip without changing the picture (0.5.143). Measured on Julian's laptop: 33 ms per frame on the GPU, 25 ms of it for the ground alone.
// 1. Lamps that are off still went through the full light formula for every pixel (six of them by day). They are skipped now.
// 2. The ground is drawn after everything that stands on it, so hidden ground is not shaded.
const OPEN = '#define CUSTOM_LIGHT{X}_COLOR', COND = '#if defined(PBR) && !defined(LIGHTMAP) && !defined(SHADOW{X}) && (defined(SPOTLIGHT{X}) || defined(POINTLIGHT{X}))';
export function skipDarkLights(store) {
  const inc = store && store.IncludesShadersStore, src = inc && inc.lightFragment; if (!src || src.includes('DTTC_LIT')) return false;
  const a = src.indexOf(OPEN), end = src.lastIndexOf('#endif'), eol = src.indexOf('\n', a);
  if (a < 0 || eol < 0 || src.indexOf(OPEN, a + 5) >= 0 || !src.slice(0, a).includes('vec4 diffuse{X}=')) { console.warn('light shader looks different, lamps are not skipped'); return false; }
  // (an unlit lamp still counts as "not in shadow", exactly as before)
  inc.lightFragment = `${src.slice(0, eol + 1)}${COND}\nif (dot(diffuse{X}.rgb,vec3(1.0))>0.0) { // DTTC_LIT\n#endif\n${src.slice(eol + 1, end)}${COND}\n} else {shadow=1.;aggShadow+=1.;numLights+=1.;}\n#endif\n${src.slice(end)}`;
  return true;
}
const rankOf = (m) => { if (m.drawRank === undefined) m.drawRank = /^skyBox|^skyDome/.test(m.name) ? 3 : m.name.startsWith('farTerrain') ? 2 : m.name.startsWith('tgroup_') ? 1 : 0; return m.drawRank; };
// 0.5.310: the ground itself from near to far: pits and tunnels behind the ground in front of you are then thrown away before they are shaded
// (F9 report of 28.12.: 32 ms graphics time for the ground alone in a mine with many pits; about a fifth less in the test world with a pit and tunnels)
const eye = { x: 0, y: 0, z: 0 };
export const drawFrom = (x, y, z) => { eye.x = x; eye.y = y; eye.z = z; };
const farOf = (m) => { const c = m.getBoundingInfo().boundingSphere.centerWorld; return (c.x - eye.x) ** 2 + (c.y - eye.y) ** 2 + (c.z - eye.z) ** 2; };
export const drawOrder = (a, b) => { const m = a.getMesh(), n = b.getMesh(), r = rankOf(m) - rankOf(n); return r || (rankOf(m) === 1 ? farOf(m) - farOf(n) : 0); };
// GLSL: triplanar lookups with explicit derivatives. Windows (Direct3D) can only skip a lookup inside an `if` when its derivatives are given;
// otherwise it reads all textures for every pixel, also those of ground that is not there. p = position · s (+ offset), directions below 1.5 % are left out
export const TRI_GLSL = (pre, gl2) => `
  vec3 ${pre}Gx; vec3 ${pre}Gy;
  vec3 ${pre}W(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); w = max(w / (w.x + w.y + w.z) - 0.015, 0.0); return w / (w.x + w.y + w.z); }
  ${gl2 ? `#define ${pre}Tx(t, uv, a, b) textureGrad(t, uv, a, b)` : `#define ${pre}Tx(t, uv, a, b) texture2D(t, uv)`}
  vec3 ${pre}Tri(sampler2D t, vec3 p, vec3 w, float s) {
    vec3 c = vec3(0.0), a = ${pre}Gx * s, b = ${pre}Gy * s;
    if (w.x > 0.0) c += ${pre}Tx(t, p.zy, a.zy, b.zy).rgb * w.x;
    if (w.y > 0.0) c += ${pre}Tx(t, p.xz, a.xz, b.xz).rgb * w.y;
    if (w.z > 0.0) c += ${pre}Tx(t, p.xy, a.xy, b.xy).rgb * w.z;
    return c;
  }
  // whiteout-blended triplanar normal mapping in world space
  vec3 ${pre}TriN(sampler2D t, vec3 p, vec3 w, vec3 n, float s) {
    vec3 c = vec3(0.0), a = ${pre}Gx * s, b = ${pre}Gy * s;
    if (w.x > 0.0) { vec3 q = ${pre}Tx(t, p.zy, a.zy, b.zy).xyz * 2.0 - 1.0; c += vec3(q.xy + n.zy, abs(q.z) * n.x).zyx * w.x; }
    if (w.y > 0.0) { vec3 q = ${pre}Tx(t, p.xz, a.xz, b.xz).xyz * 2.0 - 1.0; c += vec3(q.xy + n.xz, abs(q.z) * n.y).xzy * w.y; }
    if (w.z > 0.0) { vec3 q = ${pre}Tx(t, p.xy, a.xy, b.xy).xyz * 2.0 - 1.0; c += vec3(q.xy + n.xy, abs(q.z) * n.z).xyz * w.z; }
    return c;
  }
`;
export const isGL2 = () => { const e = BABYLON.Engine && BABYLON.Engine.LastCreatedEngine; return !e || e.webGLVersion !== 1; };
