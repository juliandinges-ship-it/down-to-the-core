// Worn-metal look for machines and steel parts (material plugin for Babylon's PBR shader).
// Works in world space (triplanar), so it needs no UVs and does not stretch on long parts (belts, rails, frames).
// Layers: grime/stains, paint chips with bare steel, rust spots, vertical dirt streaks, dust on upward faces, fine dents.
// The textures are painted procedurally at start-up (own work, no external files).
import { makeTileNoise } from '../core/noise.js';

let tex = null, enabled = true;
const TN = makeTileNoise(9137);

// presets: chip = paint chips (0 = none, for bare steel/rubber), rust, dirt (stains/streaks), dust (on top faces),
// dent = normal strength, scale = texture size in world space (1 / metres)
export const WEAR = {
  paint: { chip: 0.5, rust: 0.22, dirt: 0.85, dust: 0.7, dent: 0.35, scale: 0.85 },
  paintLight: { chip: 0.3, rust: 0.15, dirt: 0.45, dust: 0.45, dent: 0.25, scale: 0.85 },
  steel: { chip: 0, rust: 0.45, dirt: 0.7, dust: 0.6, dent: 0.4, scale: 0.9 },
  steelLight: { chip: 0, rust: 0.12, dirt: 0.35, dust: 0.3, dent: 0.25, scale: 1.1 },
  rubber: { chip: 0, rust: 0, dirt: 0.5, dust: 0.9, dent: 0.15, scale: 1.2 },
  wood: { chip: 0, rust: 0, dirt: 0.55, dust: 0.5, dent: 0.0, scale: 0.8 },
};

// quality 'niedrig' switches the effect off (one shader feature less per material)
export function setWearQuality(q) { enabled = q !== 'niedrig'; }
export const wearEnabled = () => enabled;

// pure helpers (also used by the tests): pack the four masks into RGB
export function wearTexel(u, v, scratch = 0) {
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const stain = TN.fbm(u * 4, v * 4, 4, 5);                                 // R: large grime patches
  const chips = clamp01(TN.fbm(u * 12 + 3, v * 12, 12, 4) * 1.15 - 0.05);   // G: chip / scratch mask
  const rust = clamp01((TN.fbm(u * 7 + 11, v * 7 + 5, 7, 5) - 0.35) * 1.6); // B: rust spots
  return [stain, clamp01(Math.max(chips, scratch)), rust];
}

function paintTextures() {
  const S = 512;
  // scratches: thin random strokes, drawn into their own canvas first (wrapped so the tile stays seamless)
  const sc = document.createElement('canvas'); sc.width = sc.height = S;
  const sx = sc.getContext('2d');
  sx.fillStyle = '#000'; sx.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * S, y = Math.random() * S, l = 4 + Math.random() * 28, a = Math.random() * Math.PI;
    sx.strokeStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.5})`; sx.lineWidth = 0.6 + Math.random() * 1.2;
    for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { sx.beginPath(); sx.moveTo(x + ox, y + oy); sx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); sx.stroke(); }
  }
  const scr = sx.getImageData(0, 0, S, S).data;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4;
    const [r, g, b] = wearTexel(x / S, y / S, scr[o] / 255 * 0.8);
    d[o] = r * 255; d[o + 1] = g * 255; d[o + 2] = b * 255; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // fine dents and hammer marks as a normal map
  const N = 256, h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = TN.fbm(x / N * 16, y / N * 16, 16, 3) + TN.fbm(x / N * 5 + 9, y / N * 5, 5, 2) * 0.6;
  const nc = document.createElement('canvas'); nc.width = nc.height = N;
  const nctx = nc.getContext('2d'), nimg = nctx.createImageData(N, N), nd = nimg.data;
  const H = (a, b) => h[((b + N) % N) * N + ((a + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 3, dy = (H(x, y + 1) - H(x, y - 1)) * 3, l = Math.hypot(dx, dy, 1), o = (y * N + x) * 4;
    nd[o] = (-dx / l * 0.5 + 0.5) * 255; nd[o + 1] = (-dy / l * 0.5 + 0.5) * 255; nd[o + 2] = (1 / l * 0.5 + 0.5) * 255; nd[o + 3] = 255;
  }
  nctx.putImageData(nimg, 0, 0);
  return { c, nc };
}

function textures(scene) {
  if (tex && tex.scene === scene && !tex.mask.isDisposed?.()) return tex;
  const { c, nc } = paintTextures();
  const mk = (name, cnv) => {
    const t = new BABYLON.DynamicTexture(name, cnv, scene, true);
    t.update(false); t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; t.gammaSpace = false;
    return t;
  };
  tex = { scene, mask: mk('wearMask', c), nrm: mk('wearNrm', nc) };
  return tex;
}

const f3 = (v) => Number(v).toFixed(3);
let pending = null;
export class WearPlugin extends BABYLON.MaterialPluginBase {
  constructor(material, o) {
    pending = o;
    super(material, 'DttcWear', 220, { DTTC_WEAR: false, DTTC_WEARID: 0 });
    this.o = o;
    this.tex = textures(material.getScene());
    this._enable(true);
  }
  // the parts are built from boxes/cylinders whose UVs run 0..1 across each face → the UV border marks the edges
  prepareDefinesBeforeAttributes(d, scene, mesh) {
    if (mesh && mesh.isVerticesDataPresent && mesh.isVerticesDataPresent(BABYLON.VertexBuffer.UVKind)) { d._needUVs = true; d.MAINUV1 = true; }
  }
  // compiled shaders are shared between materials with equal defines, whatever their preset says. A preset that must really
  // keep its own values (the belt rubber) gets an id of its own.
  prepareDefines(d) { d.DTTC_WEAR = true; d.DTTC_WEARID = (this.o && this.o.id) || 0; }
  getClassName() { return 'DttcWearPlugin'; }
  getSamplers(s) { s.push('dttcWearT', 'dttcWearN'); }
  bindForSubMesh(ubo) { ubo.setTexture('dttcWearT', this.tex.mask); ubo.setTexture('dttcWearN', this.tex.nrm); }
  getCustomCode(type) {
    if (type !== 'fragment') return null;
    const o = this.o || pending;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        uniform sampler2D dttcWearT; uniform sampler2D dttcWearN;
        float dwChip = 0.0; float dwRust = 0.0; float dwDust = 0.0; float dwStain = 0.0;
        vec3 dwTw(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z); }
        vec3 dwTri(vec3 p, vec3 w) { return texture2D(dttcWearT, p.zy).rgb * w.x + texture2D(dttcWearT, p.xz).rgb * w.y + texture2D(dttcWearT, p.xy).rgb * w.z; }`,
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef DTTC_WEAR
        {
          vec3 wn = normalize(vNormalW); vec3 ww = dwTw(wn);
          vec3 wp = vPositionW * ${f3(o.scale)};
          vec3 wa = dwTri(wp, ww), wb = dwTri(wp * 0.31 + vec3(0.37, 0.11, 0.73), ww);
          dwStain = wa.r * 0.55 + wb.r * 0.45;
          float dwEdge = 0.0;
          #ifdef MAINUV1
          {
            vec2 eu = fract(vMainUV1 + 1e-4); vec2 fw = max(fwidth(vMainUV1), vec2(1e-5));
            vec2 dpx = min(eu, 1.0 - eu) / fw;                       // distance to the face border in pixels
            float em = min(dpx.x, dpx.y) * length(fwidth(vPositionW)) * 0.7; // … in metres
            dwEdge = (1.0 - smoothstep(0.004, 0.024, em)) * (0.55 + 0.45 * smoothstep(0.25, 0.6, wa.g))
              * (1.0 - smoothstep(5.0, 14.0, length(vPositionW - vEyePosition.xyz))); // close up only (far away it would read as an outline)
          }
          #endif
          // vertical streaks on the side faces (dirt washed down by rain)
          float wst = texture2D(dttcWearT, vec2(wp.x * 2.3, wp.y * 0.18)).r * ww.z + texture2D(dttcWearT, vec2(wp.z * 2.3, wp.y * 0.18)).r * ww.x;
          float dirt = ${f3(o.dirt)};
          surfaceAlbedo *= mix(vec3(1.0), vec3(0.62, 0.58, 0.52), dirt * smoothstep(0.32, 0.78, dwStain));
          surfaceAlbedo *= 1.0 - dirt * 0.38 * smoothstep(0.45, 0.75, wst) * (1.0 - ww.y);
          ${o.chip > 0 ? `dwChip = max(smoothstep(${f3(1 - o.chip * 0.45)}, ${f3(1 - o.chip * 0.45 + 0.05)}, wa.g * 0.75 + wb.g * 0.25), dwEdge * ${f3(Math.min(1, o.chip * 1.6))});
          surfaceAlbedo = mix(surfaceAlbedo, vec3(0.42, 0.41, 0.40), dwChip);` : ''}
          ${o.rust > 0 ? `dwRust = smoothstep(${f3(1 - o.rust * 0.7)}, ${f3(1 - o.rust * 0.7 + 0.18)}, wb.b * 0.6 + wa.b * 0.4 + dwChip * 0.35);
          surfaceAlbedo = mix(surfaceAlbedo, mix(vec3(0.22, 0.075, 0.025), vec3(0.42, 0.17, 0.05), wa.r), dwRust);` : ''}
          ${o.rust > 0 ? `float dwHalo = smoothstep(${f3(1 - o.rust * 0.7 - 0.12)}, ${f3(1 - o.rust * 0.7 + 0.05)}, wb.b * 0.6 + wa.b * 0.4) * (1.0 - dwRust);
          surfaceAlbedo = mix(surfaceAlbedo, surfaceAlbedo * vec3(0.78, 0.6, 0.45), dwHalo * 0.6);` : ''}
          ${o.chip > 0 ? '' : `surfaceAlbedo = mix(surfaceAlbedo, surfaceAlbedo * 1.6 + vec3(0.03), dwEdge * ${f3(o.dent > 0 ? 0.55 : 0.3)});`}
          dwDust = smoothstep(0.55, 0.95, wn.y) * ${f3(o.dust)} * smoothstep(0.15, 0.7, dwStain + 0.25);
          surfaceAlbedo = mix(surfaceAlbedo, vec3(0.30, 0.24, 0.17), dwDust * 0.85);
        }
        #endif`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: `
        #ifdef DTTC_WEAR
        metallicRoughness.g = clamp(metallicRoughness.g + dwStain * 0.18 * ${f3(o.dirt)}, 0.0, 1.0);
        metallicRoughness = mix(metallicRoughness, vec2(0.9, 0.32), dwChip);
        metallicRoughness = mix(metallicRoughness, vec2(0.15, 0.95), dwRust);
        metallicRoughness = mix(metallicRoughness, vec2(0.0, 1.0), dwDust);
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: o.dent > 0 ? `
        #ifdef DTTC_WEAR
        {
          float wd = length(vPositionW - vEyePosition.xyz);
          if (wd < 40.0) {
            vec3 n0 = normalize(vNormalW); vec3 ww = dwTw(n0);
            vec3 wp = vPositionW * ${f3(o.scale * 2.2)};
            vec3 tx = texture2D(dttcWearN, wp.zy).xyz * 2.0 - 1.0, ty = texture2D(dttcWearN, wp.xz).xyz * 2.0 - 1.0, tz = texture2D(dttcWearN, wp.xy).xyz * 2.0 - 1.0;
            tx = vec3(tx.xy + n0.zy, abs(tx.z) * n0.x); ty = vec3(ty.xy + n0.xz, abs(ty.z) * n0.y); tz = vec3(tz.xy + n0.xy, abs(tz.z) * n0.z);
            vec3 nb = normalize(tx.zyx * ww.x + ty.xzy * ww.y + tz.xyz * ww.z);
            float k = ${f3(o.dent)} * (1.0 + dwRust * 1.5) * (1.0 - smoothstep(20.0, 40.0, wd));
            normalW = normalize(mix(normalW, nb, k));
          }
        }
        #endif` : '',
    };
  }
}

// Give a material the worn look. Safe to call twice; does nothing on 'niedrig' or for ghost/transparent materials.
export function wear(material, preset = 'paint') {
  if (!enabled || !material || material.dttcWear || material.alpha < 1) return material;
  const o = typeof preset === 'string' ? WEAR[preset] : preset;
  if (!o) return material;
  try { material.dttcWear = new WearPlugin(material, o); } catch (e) { console.warn('wear failed', e); }
  return material;
}
