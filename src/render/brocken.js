// What dug-up material looks like (0.5.294): ore = host rock with veins, gems = crystals, gold and platinum with metal in them, sand fine.
// ONE shader for everything loose: heaps, belts, barrows, buckets, carts, the sales hall. Each lump says which material it is:
//   whole mesh of one material → uniform dbId · mixed (belts, carts, hall) → alpha of its instance / vertex colour = 2 + number.
import { pbr, M } from './materials.js';
import { MATERIALS } from '../data/catalog.js';
import { isGL2 } from './spar.js';
export const ART = { plain: 0, vein: 1, crystal: 2, layer: 3, speckle: 4, crack: 5, grain: 6 };
// [kind, base colour, second colour, share of the second (0…1), how metallic it is, roughness of the second]
const V = (host, ore, share = 0.5, metal = 0.55, rough = 0.42) => [ART.vein, host, ore, share, metal, rough];
const K = (deep, light, rough = 0.16) => [ART.crystal, deep, light, 0.5, 0, rough];
export const LOOK = {
  erde: [ART.plain, '#5c4129', '#3f2b1a', 0.4, 0, 1], lehm: [ART.plain, '#9a5f38', '#7c4826', 0.4, 0, 1], sand: [ART.grain, '#b89f68', '#d8c591', 0.5, 0, 1], kies: [ART.speckle, '#8d8374', '#b9b0a0', 0.35, 0, 0.95], schotter: [ART.speckle, '#7d786f', '#a39d92', 0.35, 0, 1],
  feldstein: [ART.speckle, '#7f7f7b', '#a5a5a0', 0.35, 0, 0.95], sandstein: [ART.layer, '#a57c4c', '#c99f69', 0.5, 0, 1], schiefer: [ART.layer, '#3f444b', '#626973', 0.45, 0, 0.7], kalkstein: [ART.plain, '#c4beac', '#a59f8d', 0.4, 0, 0.95], erzgestein: [ART.speckle, '#5f5147', '#8a5a40', 0.4, 0.2, 0.8],
  quarzgestein: [ART.vein, '#96928b', '#e2e1dd', 0.55, 0, 0.35], granit: [ART.speckle, '#857b76', '#2f2c2b', 0.45, 0, 0.7], basalt: [ART.plain, '#333335', '#1f1f21', 0.4, 0, 0.8], mantelgestein: [ART.speckle, '#573b2d', '#8ea04c', 0.45, 0, 0.5], grundgestein: [ART.plain, '#3d3d3d', '#2a2a2a', 0.4, 0, 1],
  kohle: [ART.layer, '#161618', '#34353a', 0.35, 0, 0.3], obsidian: K('#0b0911', '#2c2440', 0.08), kernschlacke: [ART.crack, '#2a1712', '#ff5a18', 0.4, 0, 0.7], schwefel: K('#94842a', '#d6cb62', 0.5),
  raseneisen: V('#5f4632', '#8a4a26', 0.5, 0, 0.95), malachit: V('#83745a', '#2b7a5c', 0.4, 0, 0.55), kupfererz: V('#8f897b', '#a5623c', 0.36, 0.6, 0.5), eisenerz: V('#544740', '#7a3a28', 0.46, 0.25, 0.6), bleierz: V('#4f453d', '#7f8a9b', 0.38, 0.75, 0.42), zinnerz: V('#4b4038', '#b0aea8', 0.32, 0.5, 0.5), zinkerz: V('#544740', '#86a0ad', 0.36, 0.5, 0.5), nickelerz: V('#544840', '#a39e74', 0.36, 0.7, 0.48),
  silbererz: V('#6e6a65', '#d3d6da', 0.28, 0.85, 0.42), golderz: V('#7b746f', '#dda636', 0.25, 0.9, 0.4), platin: V('#48372e', '#d6dade', 0.3, 0.9, 0.4), kernmetall: [ART.plain, '#c49440', '#8a5f22', 0.4, 0.9, 0.46],
  quarz: K('#6f767e', '#c3c8cd', 0.26), amethyst: K('#38215c', '#9378b8', 0.26), topas: K('#7d5014', '#e2b765', 0.26), smaragd: K('#0d4529', '#4aa878', 0.26), saphir: K('#13265e', '#5b7dc4', 0.26), rubin: K('#560a1a', '#c0445c', 0.26), diamant: K('#6d929f', '#dcecf0', 0.16), magmakristall: [ART.crystal, '#7a2408', '#f08434', 0.5, 0, 0.3],
};
// bars among other lumps (belt with a mixed load, sales hall)
for (const m in MATERIALS) if (m.endsWith('barren')) LOOK[m] = [ART.plain, MATERIALS[m].color, '#77736c', 0.25, 0.9, 0.45];
export const LOADS = Object.keys(LOOK);
const NR = new Map(LOADS.map((m, i) => [m, i]));
export const loadNr = (m) => NR.get(m) ?? 0;
export const MARK = 2;                       // alpha of a lump that names its own material
export const markOf = (m) => MARK + loadNr(m);
export const isCrystal = (m) => !!LOOK[m] && LOOK[m][0] === ART.crystal && m !== 'obsidian';
// small pieces of sand and earth on a belt, bigger ones of rock
export const lumpScale = (m) => (m === 'sand' ? 0.5 : m === 'erde' || m === 'kies' ? 0.8 : 1);
const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2).toFixed(4));
const table = (name, row) => `const vec4 ${name}[${LOADS.length}] = vec4[${LOADS.length}](${LOADS.map((m) => `vec4(${row(LOOK[m], m).join(',')})`).join(',')});`;
const GLOW = { kernschlacke: 1, magmakristall: 0.35 };

export class LumpPlugin extends BABYLON.MaterialPluginBase {
  constructor(material, nr) { super(material, 'DttcLump', 215, { DTTC_LUMP: false }); this.nr = nr; this._enable(true); }
  prepareDefines(d) { d.DTTC_LUMP = true; }
  getClassName() { return 'DttcLumpPlugin'; }
  getUniforms() { return { ubo: [{ name: 'dbId', size: 1, type: 'float' }], vertex: 'uniform float dbId;' }; }
  bindForSubMesh(ubo) { ubo.updateFloat('dbId', this.nr); }
  getCustomCode(type) {
    if (type === 'vertex') return {
      CUSTOM_VERTEX_DEFINITIONS: `varying vec3 vBP; varying vec4 vBA; varying vec4 vBB; varying vec4 vBC;
        ${table('DB_A', (l) => [...lin(l[1]), l[0].toFixed(1)])}
        ${table('DB_B', (l) => [...lin(l[2]), l[3].toFixed(2)])}
        ${table('DB_C', (l, m) => [l[4].toFixed(2), l[5].toFixed(2), (GLOW[m] || 0).toFixed(2), (l[0] === ART.crystal || m === 'kernmetall' || m.endsWith('barren') ? 0 : 1).toFixed(1)])}`,
      CUSTOM_VERTEX_MAIN_END: `
        #ifdef DTTC_LUMP
        {
          float bn = dbId; float bs = 0.0;
          #if defined(INSTANCESCOLOR) && defined(INSTANCES)
          if (instanceColor.a > 1.5) bn = instanceColor.a - 2.0;
          vColor = vec4(instanceColor.rgb, 1.0); bs = fract(instanceColor.r * 37.0) * 40.0;
          #elif defined(VERTEXCOLOR)
          if (color.a > 1.5) bn = color.a - 2.0;
          vColor = vec4(color.rgb, 1.0); bs = fract(color.r * 37.0) * 40.0;
          #endif
          int bi = int(clamp(bn + 0.5, 0.0, ${(LOADS.length - 0.5).toFixed(1)}));
          vBA = DB_A[bi]; vBB = DB_B[bi]; vBC = DB_C[bi];
          vBP = position * vec3(length(finalWorld[0].xyz), length(finalWorld[1].xyz), length(finalWorld[2].xyz)) * 30.0 + vec3(bs, bs * 0.37, bs * 0.71);
        }
        #endif`,
    };
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: 'varying vec3 vBP; varying vec4 vBA; varying vec4 vBB; varying vec4 vBC; float dbM = 0.0; float dbF = 0.0;',
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef DTTC_LUMP
        {
          vec3 p = vBP, q = p + 0.75 * sin(p.yzx * 1.35 + vec3(0.0, 1.3, 2.1));
          float px = length(fwidth(p)), far = smoothstep(0.7, 2.6, px);                    // far away: only the mean colour
          float n = sin(q.x * 2.3 + q.z) * sin(q.y * 2.7 - q.x * 0.8) * sin(q.z * 2.1 + q.y * 0.6);   // blotches -1…1
          float k = vBA.w, s = vBB.w, m = 0.0, mean = s * 0.5;
          if (k < 0.5) m = smoothstep(0.0, 0.7, n) * s * 1.4;                                // soil, plain rock
          else if (k < 1.5) {                                                               // ore: veins and grains
            float v = abs(sin(q.x * 0.95 + q.y * 0.6) + sin(q.z * 1.05 - q.x * 0.45 + 1.0)), w = s * (0.55 + 1.1 * n);
            m = max(1.0 - smoothstep(w - 0.05 - px * 0.25, w + 0.09 + px * 0.25, v), smoothstep(0.62, 0.72, n)); mean = s * 0.62;
          }
          else if (k < 2.5) { vec3 bv = normalize(vEyePosition.xyz - vPositionW); float ndv = abs(dot(normalize(vNormalW), bv));   // crystal: dark inside, light at the edges, a cloud in it
            m = clamp(pow(1.0 - ndv, 1.6) * 0.9 + 0.28 + n * 0.17, 0.0, 1.0); mean = 0.45; }
          else if (k < 3.5) { float b = sin(q.y * 2.6 + sin(p.x * 0.7) * 0.8 + n * 0.6); m = smoothstep(0.2 - px, 0.6 + px, b);
            #ifdef DTTC_STONE
            m = smoothstep(-0.8, 1.6, b + n) * 0.55;   // soft bands on real stones
            #endif
          }   // layered rock
          else if (k < 4.5) { 
            #ifdef DTTC_STONE
            vec3 g = sin(p * 9.1 + 2.3 * sin(p.zxy * 5.3)); m = smoothstep(0.0, 1.3, 0.55 + 0.7 * g.x * g.y * g.z + 0.35 * n) * s; mean = s * 0.42;   // fine grain, no spots
            #else
            vec3 g = sin(p * 5.1 + 1.7 * sin(p.zxy * 3.3)); m = smoothstep(0.95 - s, 1.15 - s, g.x * g.y * g.z + 0.35); mean = s * 0.6; 
            #endif
          }   // speckled
          else if (k < 5.5) { float v = abs(sin(q.x * 1.1 + q.y * 0.8) + sin(q.z * 1.2 - q.x * 0.6)); m = 1.0 - smoothstep(0.05, 0.3 + px * 0.2, v); mean = 0.12; }   // glowing cracks
          else { vec3 g = sin(p * 9.0 + 2.1 * sin(p.yzx * 6.1)); m = 0.5 + 0.5 * g.x * g.y; }   // sand
          m = mix(m, mean, far); dbM = m; dbF = k > 1.5 && k < 2.5 ? 1.0 : m;
          float tone = dbF > 0.99 ? 1.0 : 1.0 + 0.16 * n * (1.0 - far);
          surfaceAlbedo = mix(vBA.rgb, vBB.rgb, m) * tone;
          #if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)
          surfaceAlbedo *= vColor.rgb;
          #endif
        }
        #endif`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: `
        #ifdef DTTC_LUMP
        metallicRoughness = vBC.w > 0.5 ? vec2(vBC.x * dbM, mix(0.95, vBC.y, dbF)) : vec2(vBC.x, vBC.y);
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
        #ifdef DTTC_LUMP
        finalEmissive += vBB.rgb * vBC.z * dbM;
        #endif`,
    };
  }
}
const mats = {}; let owner = null;
function make(name, m) {
  const x = pbr(name, { color: '#ffffff', roughness: 0.95 });
  try { if (!isGL2()) throw new Error('needs WebGL 2'); x.dttcLump = new LumpPlugin(x, loadNr(m)); } catch (e) { x.albedoColor = BABYLON.Color3.FromHexString((MATERIALS[m] || {}).color || '#8d8a84').toLinearSpace(); console.warn('lump look failed', e); }
  return x;
}
// the surface of material m (one per material, all share one shader)
export function lumpMat(m) {
  if (!LOOK[m]) m = 'erde';
  const sc = M().steel && M().steel.getScene ? M().steel.getScene() : null; if (owner !== sc) { owner = sc; for (const q in mats) delete mats[q]; }
  return mats[m] || (mats[m] = make('brocken_' + m, m));
}
// one crystal, long axis = y, about 1 in radius: six-sided with a point at both ends; diamond: an octahedron
export function crystal(m) {
  const eight = m === 'diamant', n = eight ? 4 : 6, pos = [], nor = [], ind = [];
  const ring = (r, y) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2, f = eight ? 1 : [1, 0.8, 1.1, 0.9, 1.05, 0.85][i]; return [Math.cos(a) * r * f, y, Math.sin(a) * r * f]; });
  const face = (...v) => { const [a, b, c] = v, u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]); let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...N) || 1, mid = [0, 1, 2].map((i) => v.reduce((t, q) => t + q[i], 0)), out = N[0] * mid[0] + N[1] * mid[1] + N[2] * mid[2] > 0; N = N.map((q) => q / l * (out ? 1 : -1));
    const o = pos.length / 3; for (const q of v) { pos.push(...q); nor.push(...N); } for (let i = 1; i < v.length - 1; i++) ind.push(o, ...(out ? [o + i + 1, o + i] : [o + i, o + i + 1])); };
  const A = eight ? ring(0.95, 0) : ring(0.5, -0.75), B = eight ? A : ring(0.55, 0.7), top = [0.08, eight ? 1 : 1.3, 0.05], low = [-0.05, eight ? -1 : -1.15, 0];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (!eight) face(A[i], A[j], B[j], B[i]); face(B[i], B[j], top); face(A[i], A[j], low); }
  return { positions: pos, normals: nor, indices: ind };
}
