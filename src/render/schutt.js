// Heaps of broken rock (0.5.329), the graphics: photo texture of the rock face on every stone, dark undersides, pebbles on the mound between them.
import { pbr } from './materials.js';
import { LumpPlugin, loadNr, LOOK } from './brocken.js';
import { isGL2 } from './spar.js';
import { MATERIALS } from '../data/catalog.js';
import { cutStone, moundAt, wob } from './schuttform.js';
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
let low = false; export const setStoneQuality = (q) => { low = q === 'niedrig'; };   // 'niedrig': no relief, no pebbles between the stones

// photo texture of the rock, dark undersides, pebbles on the mound
class StonePlugin extends BABYLON.MaterialPluginBase {
  constructor(mat, tex, core) { super(mat, 'DttcStone', 230, { DTTC_STONE: false, DTTC_MOUND: false, DTTC_MIX: false, DTTC_STONELOW: false }); this.tex = tex; this.core = core; this._enable(true); }
  prepareDefines(d) { d.DTTC_STONE = true; d.DTTC_MOUND = this.core === true; d.DTTC_MIX = this.core === 'mix'; d.DTTC_STONELOW = low; }
  getClassName() { return 'DttcStonePlugin'; }
  getSamplers(s) { s.push('dttcStoneT'); }
  bindForSubMesh(ubo) { ubo.setTexture('dttcStoneT', this.tex); }
  getCustomCode(type) {
    if (type === 'vertex') return {
      CUSTOM_VERTEX_DEFINITIONS: 'varying vec4 vSP; varying vec3 vSN; varying float vSM;',
      CUSTOM_VERTEX_MAIN_END: `
        #ifdef DTTC_STONE
        vSM = 0.0;
        #ifdef DTTC_MOUND
        vSP = vec4(position, 1.0); vSN = normal; vSM = 1.0;
        #elif defined(DTTC_MIX)
        vSP = vec4(position, 1.0); vSN = normal; vSM = step(100.0, color.a);
        #else
        vSP = vec4(position * length(finalWorld[0].xyz) + fract(finalWorld[3].xyz * 3.7) * 2.0, (vPositionW.y - finalWorld[3].y) / length(finalWorld[1].xyz)); vSN = normal;
        #endif
        #endif`,
    };
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `uniform sampler2D dttcStoneT; varying vec4 vSP; varying vec3 vSN; varying float vSM; float dsH = 0.0; float dsFar = 0.0;
        float dsTex(vec3 p, vec3 w, float s) { return dot(texture2D(dttcStoneT, p.zy * s).rgb * w.x + texture2D(dttcStoneT, p.xz * s).rgb * w.y + texture2D(dttcStoneT, p.xy * s).rgb * w.z, vec3(0.3, 0.59, 0.11)); }
        vec2 dsHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.xx + p.yx) * p.xy * vec2(1.7, 2.3)); }
        // rubble: nearest pebble (distance, its shade)
        vec3 dsPeb(vec2 p) { vec2 c = floor(p), f = fract(p), bq = vec2(0.0), bh = vec2(0.0); float d1 = 9.0, d2 = 9.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(i), float(j)), h = dsHash(c + o + 50.0), q = o + 0.1 + 0.8 * h - f; float d = length(q) * (0.8 + 0.45 * h.y); if (d < d1) { d2 = d1; d1 = d; bq = q; bh = h; } else if (d < d2) d2 = d; }
          float e = d2 - d1; return vec3(min(e * 2.2, 0.55) + dot(bq, bh * 1.8 - 0.9) * 0.55, bh.x, smoothstep(0.0, 0.3, e)); }   // height (a tilted break face), shade, gap`,
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef DTTC_STONE
        {
          vec3 w = pow(abs(normalize(vSN)), vec3(5.0)); w /= w.x + w.y + w.z;
          float away = length(vPositionW - vEyePosition.xyz); dsFar = smoothstep(9.0, 24.0, away);
          float t = pow(max(dsTex(vSP.xyz, w, 1.9), 0.0), 1.0) / 0.167;
          dsH = t * 0.0022;
          #ifdef DTTC_MIX
          if (vBC.w > 0.5)          // crystals stay clear
          #endif
          surfaceAlbedo *= mix(1.0, clamp(t, 0.35, 1.9), 0.85);
          #if defined(DTTC_MOUND) || defined(DTTC_MIX)
          if (vSM > 0.5) { vec3 own = surfaceAlbedo;
          #ifdef DTTC_STONELOW
          surfaceAlbedo = mix(surfaceAlbedo, vec3(0.13, 0.095, 0.062) * (0.5 + 0.5 * t), 0.45) * 0.6;
          #else
          #ifdef DTTC_MIX
          vec2 mp = vSP.xz;   // (it moves with the tub)
          #else
          vec3 mw = abs(normalize(vNormalW)); vec2 mp = mw.y > 0.62 ? vPositionW.xz : mw.x > mw.z ? vPositionW.zy : vPositionW.xy;
          #endif      // (steep sides: seen from the side, or it looks stretched)
          vec3 a = dsPeb(mp * 30.0), b = dsPeb(mp * 70.0 + 7.0); float k = step(0.5, a.y);                      // bigger pieces with fine ones in between
          dsH = mix(k > 0.5 ? a.x * 0.02 : b.x * 0.008, 0.0, dsFar); float gap = mix(k > 0.5 ? a.z : b.z * 0.85, 0.7, dsFar);
          surfaceAlbedo = mix(surfaceAlbedo, vec3(0.13, 0.095, 0.062) * (0.5 + 0.5 * t), 0.45) * (0.45 + 0.42 * gap) * (0.6 + 0.8 * mix(k > 0.5 ? a.y * 2.0 - 1.0 : b.y, 0.5, dsFar));
          #endif
          #ifdef DTTC_MIX
          if (vBA.w > 5.5) { surfaceAlbedo = own * 0.5; dsH = t * 0.0012; }   // sand is smooth
          #endif
          }
          #else
          surfaceAlbedo *= 0.42 + 0.62 * smoothstep(-0.55, 0.55, vSP.w);     // less light reaches the lower half between its neighbours
          #endif
        }
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
        #if defined(DTTC_STONE) && !defined(DTTC_STONELOW)
        if (dsFar < 0.99) {                                                     // the texture as relief (no second texture needed)
          vec3 px = dFdx(vPositionW), py = dFdy(vPositionW), r1 = cross(py, normalW), r2 = cross(normalW, px); float det = dot(px, r1);
          vec3 g = sign(det) * (dFdx(dsH) * r1 + dFdy(dsH) * r2); normalW = normalize(mix(normalize(abs(det) * normalW - g), normalW, dsFar));
        }
        #endif`,
    };
  }
}
// a broken stone as a mesh of its own (20 triangles, normals from its break faces): lumps on belts, in buckets, barrows … (0.5.331)
export function cutMesh(scene, name, radius = 1, seed = 5) {
  const q = BABYLON.MeshBuilder.CreateIcoSphere(name, { radius: 1, subdivisions: 1, flat: false, updatable: true }, scene), d = q.getVerticesData && q.getVerticesData('position'); if (!d || typeof d[0] !== 'number') return q;
  const { pos, nor } = cutStone(d, seed); q.setVerticesData('position', pos.map((v) => v * radius)); q.setVerticesData('normal', nor); return q;
}
const cache = new WeakMap();
function build(scene, C, k, m, core) {
  const x = pbr('schutt_' + k, { color: '#ffffff', roughness: 0.95 }); if (core === true) x.backFaceCulling = false;
  try { if (!isGL2()) throw new Error('needs WebGL 2'); C.tex = C.tex || new BABYLON.Texture('assets/terrain/rock_diff.jpg', scene, false, true, BABYLON.Texture.TRILINEAR_SAMPLINGMODE); C.tex.anisotropicFilteringLevel = 4; x.dttcLump = new LumpPlugin(x, loadNr(m)); x.dttcStone = new StonePlugin(x, C.tex, core); }
  catch (e) { x.albedoColor = BABYLON.Color3.FromHexString((MATERIALS[m] || {}).color || '#8d8a84').toLinearSpace(); console.warn('stone look failed', e); }
  return x;
}
export function stoneMat(scene, m, core = false) {
  if (!LOOK[m]) m = 'erde'; let C = cache.get(scene); if (!C) cache.set(scene, (C = { mats: {} })); const k = (core ? 'c_' : '') + m; if (C.mats[k]) return C.mats[k];
  return (C.mats[k] = build(scene, C, k, m, core));
}
// stones and fine fill in one mesh, the vertex colour says what is what (ladung.js)
export function stoneMix(scene) { let C = cache.get(scene); if (!C) cache.set(scene, (C = { mats: {} })); return C.mats['*'] || (C.mats['*'] = build(scene, C, 'mix', 'erde', 'mix')); }
export function stoneMesh(scene, m, grit) {
  const q = BABYLON.MeshBuilder.CreateIcoSphere('heapLump_' + (grit ? 'grit_' : '') + m, { radius: 1, subdivisions: grit ? 1 : 2, flat: false, updatable: true }, scene), d = q.getVerticesData && q.getVerticesData('position');
  if (d && d.length) { const { pos, nor } = cutStone(d, grit ? 5 : 11); q.setVerticesData('position', pos); q.setVerticesData('normal', nor); }
  q.material = stoneMat(scene, m); q.isPickable = false; q.receiveShadows = true; q.alwaysSelectAsActiveMesh = true; return q;
}
// the mounds of all heaps of one material as one mesh. L: [{ h, r, hh, s (scale while it falls), dents }]
// 0.5.357: every mound is worked out on its own and kept. While one heap slides (every frame for about half a second after a shovel) the others are only copied;
// before, all of them were calculated again in every frame, which took 130 ms with 90 heaps lying about.
export function moundPart({ h, r, hh, dents, tint, holes }) {
  const fine = (dents || []).some((d) => d.R !== undefined), seg = fine ? 64 : 40, rings = fine ? Array.from({ length: 24 }, (_, i) => i / 23) : [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.74, 0.85, 0.94, 1.0], pos = [], ind = [], nor = [], col = [];
  // no gravel inside a machine that stands in the heap (0.5.331)
  const up = (x, z) => { const y = moundAt(h, r, hh, x, z, dents); if (holes) for (const c of holes) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx * c.cos - dz * c.sin) < c.w && Math.abs(dx * c.sin + dz * c.cos) < c.l && h.y + y < c.top) return 0; } return y; };
  for (const q of [...rings, 1.03]) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, R = q * r * wob(h.id, a) * 0.995, x = h.x + Math.cos(a) * R, z = h.z + Math.sin(a) * R, y = q > 1 ? 0 : up(x, z); pos.push(x, q > 1 || (fine && y < 0.004) ? h.y - 0.6 : h.y + y - (q === 1 ? 0.02 : 0), z); col.push(tint, tint, tint, 1); }
  for (let i = 0; i < rings.length; i++) for (let j = 0; j < seg; j++) { const p = i * (seg + 1) + j, q = p + seg + 1; ind.push(p, q, p + 1, p + 1, q, q + 1); }
  BABYLON.VertexData.ComputeNormals(pos, ind, nor); return { pos, nor, col, ind, n: pos.length / 3 };
}
const moundKey = ({ h, r, hh, dents, tint, holes }) => [h.id, h.x, h.y, h.z, r, hh, tint, dents && dents.length ? JSON.stringify(dents) : '', holes && holes.length ? JSON.stringify(holes) : ''].join('|');
// the parts for L: kept ones where nothing has changed, new ones for the rest → { parts: Map(key → part), list, made }
export function moundParts(L, kept) {
  const parts = new Map(), list = []; let made = 0;
  for (const q of L) { const k = moundKey(q); let P = parts.get(k) || (kept && kept.get(k)); if (!P) { P = moundPart(q); made++; } parts.set(k, P); list.push(P); }
  return { parts, list, made };
}
export function moundMesh(scene, m, L, old) {
  const { parts, list } = moundParts(L, old && old.dttcParts), N = list.reduce((a, P) => a + P.n, 0), I = list.reduce((a, P) => a + P.ind.length, 0), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 4), shape = list.map((P) => P.n).join();
  let o = 0; for (const P of list) { pos.set(P.pos, o * 3); if (P.nor.length === P.n * 3) nor.set(P.nor, o * 3); col.set(P.col, o * 4); o += P.n; }
  const q = old || new BABYLON.Mesh('heapLumpCore_' + m, scene), K = BABYLON.VertexBuffer;
  if (old && old.dttcShape === shape && q.updateVerticesData) { q.updateVerticesData(K.PositionKind, pos, true); q.updateVerticesData(K.NormalKind, nor); q.updateVerticesData(K.ColorKind, col); }   // same number of points: only the numbers change
  else { const ind = new Uint32Array(I); let i = 0, at = 0; for (const P of list) { for (let k = 0; k < P.ind.length; k++) ind[i++] = P.ind[k] + at; at += P.n; } const vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.normals = nor; vd.colors = col; vd.applyToMesh(q, true); }
  q.dttcParts = parts; q.dttcShape = shape; if (!old) { q.material = stoneMat(scene, m, true); q.isPickable = false; q.receiveShadows = true; q.alwaysSelectAsActiveMesh = true; } return q;
}

// a handful of stones on the blade of a shovel, size 1 like the lump of earth it replaces
export function stoneLoad(scene, m) {
  const q = BABYLON.MeshBuilder.CreateIcoSphere('vmStones', { radius: 1, subdivisions: 2, flat: false }, scene), dirs = [...(q.getVerticesData('position') || [])], idx = q.getIndices() || []; q.dispose(); const pos = [], nor = [], ind = [], col = [];
  for (let i = 0; i < 20; i++) { const { pos: P, nor: N } = cutStone(dirs, 20 + i), a = i * 2.39996, R = Math.sqrt((i + 0.5) / 20) * 0.42, up = i % 3 === 0 ? 0.3 : 0.05, s = i % 5 === 0 ? 0.22 + rnd(i, 3) * 0.08 : 0.1 + rnd(i, 3) * 0.1   /* (0.5.345: some big ones among them) */, sc = [s, s * 0.8, s * 1.5], o = pos.length / 3, c = 0.7 + rnd(i, 4) * 0.45, ry = rnd(i, 5) * 6.28, C = Math.cos(ry), S = Math.sin(ry);
    for (let j = 0; j < P.length; j += 3) { const x = P[j] * C - P[j + 1] * S, y = P[j] * S + P[j + 1] * C, nx = N[j] * C - N[j + 1] * S, ny = N[j] * S + N[j + 1] * C; pos.push(Math.cos(a) * R * (1 - up * 0.7) + x * sc[0], Math.sin(a) * R * (1 - up * 0.7) + y * sc[1], up - 0.05 + P[j + 2] * sc[2]); const l = Math.hypot(nx, ny, N[j + 2]); nor.push(nx / l, ny / l, N[j + 2] / l); col.push(c * 1.05, c, c * 0.95, 1); }
    for (const v of idx) ind.push(o + v); }
  const M = new BABYLON.Mesh('vmStones', scene), vd = new BABYLON.VertexData(); vd.positions = pos; vd.normals = nor; vd.indices = ind; vd.colors = col; vd.applyToMesh(M); M.material = stoneMat(scene, m); return M;
}
