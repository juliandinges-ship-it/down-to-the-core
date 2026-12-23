// Babylon side of the terrain: voxel chunk meshes + far heightfield + triplanar splat material.
import { meshChunk } from './voxel.js';
import { REGION, weightsToColor } from './generator.js';
import * as T from '../render/textures.js';
import { canvasTexture } from '../render/materials.js';
import { cutHoles, pitHoles } from './loch.js';
import { seamStrip } from './naht.js';
import { farMesh } from './ferne.js';
import { TRI_GLSL, isGL2 } from '../render/spar.js';

// Triplanar 4-layer splat (albedo + normal maps) injected into Babylon's PBR shader (material plugin).
// Layers: R = grass, G = soil (Erde), B = rock (Fels/Feldstein), A = clay (Lehm). Weights come from vertex colours.
const TRI_COMMON = `
  uniform sampler2D dttcGrass; uniform sampler2D dttcSoil; uniform sampler2D dttcRock; uniform sampler2D dttcClay;
  uniform sampler2D dttcGrassN; uniform sampler2D dttcSoilN; uniform sampler2D dttcRockN; uniform sampler2D dttcClayN;
`;
export const LAYER_SCALE = { grass: 0.36, soil: 0.45, rock: 0.32, clay: 0.42 };
class TerrainPlugin extends BABYLON.MaterialPluginBase {
  constructor(material, tex, low) {
    super(material, 'DttcTerrain', 200, { DTTC_TERRAIN: false }); this.low = !!low;
    this.tex = tex;
    this._enable(true);
  }
  prepareDefines(defines) { defines.DTTC_TERRAIN = true; }
  getClassName() { return 'DttcTerrainPlugin'; }
  // up to 8 mine lamps (xyz + range) light the rock directly in the shader – no real lights needed
  getUniforms() {
    const ubo = [], decl = [];
    for (let i = 0; i < 8; i++) { ubo.push({ name: 'dttcL' + i, size: 4, type: 'vec4' }); decl.push('uniform vec4 dttcL' + i + ';'); }
    return { ubo, fragment: decl.join('\n') };
  }
  getSamplers(samplers) { samplers.push('dttcGrass', 'dttcSoil', 'dttcRock', 'dttcClay', 'dttcGrassN', 'dttcSoilN', 'dttcRockN', 'dttcClayN'); }
  bindForSubMesh(ubo) {
    const t = this.tex;
    ubo.setTexture('dttcGrass', t.grass); ubo.setTexture('dttcSoil', t.soil); ubo.setTexture('dttcRock', t.rock); ubo.setTexture('dttcClay', t.clay);
    ubo.setTexture('dttcGrassN', t.grassN); ubo.setTexture('dttcSoilN', t.soilN); ubo.setTexture('dttcRockN', t.rockN); ubo.setTexture('dttcClayN', t.clayN);
    const L = this.lamps || [];
    for (let i = 0; i < 8; i++) { const l = L[i]; if (l) ubo.updateFloat4('dttcL' + i, l.x, l.y, l.z, l.r); else ubo.updateFloat4('dttcL' + i, 0, -9999, 0, 0.0001); }
  }
  getCustomCode(shaderType) {
    if (shaderType !== 'fragment') return null;
    const S = LAYER_SCALE, low = this.low, nA = low ? 18 : 35, nB = low ? 32 : 60; // (how far the fine relief of the ground is worked out)
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: TRI_COMMON + TRI_GLSL('dttc', isGL2()),
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #if defined(DTTC_TERRAIN) && defined(VERTEXCOLOR)
        {
          dttcGx = dFdx(vPositionW); dttcGy = dFdy(vPositionW);
          vec3 dN = normalize(vNormalW); vec3 dTw = dttcW(dN);
          vec4 dW = max(vColor, vec4(0.0));
          float dS = dW.r + dW.g + dW.b + dW.a + 0.0001;
          vec3 dC = vec3(0.0);
          float dDist0 = length(vPositionW - vEyePosition.xyz);
          float dNear = 1.0 - smoothstep(5.0, 24.0, dDist0);
          if (dW.r > 0.001) {
            // (only grass needs the patches: worked out here, bare rock and soil save the two lookups – 0.5.255)
            float dPatch = dttcTri(dttcRock, vPositionW * 0.011 + vec3(0.3, 0.0, 0.7), dTw, 0.011).r * ${low ? '1.0' : '0.6 + dttcTri(dttcClay, vPositionW * 0.037, dTw, 0.037).g * 0.4'};
            // grass: two scales blended to hide tiling, slightly greener
            vec3 g1 = dttcTri(dttcGrass, vPositionW * ${S.grass.toFixed(3)}, dTw, ${S.grass.toFixed(3)});
            vec3 g2 = dttcTri(dttcGrass, vPositionW * ${(S.grass * 0.23).toFixed(3)}, dTw, ${(S.grass * 0.23).toFixed(3)});
            vec3 gc = mix(g1, g2, 0.35);
            // close up: a finer copy of the photo adds blade-sized detail (the base scale alone looks smooth at your feet)
            if (dNear > 0.001) {
              vec3 g0 = dttcTri(dttcGrass, vPositionW * ${(S.grass * 3.1).toFixed(3)}, dTw, ${(S.grass * 3.1).toFixed(3)});
              float dl = dot(g0, vec3(0.333)) / (dot(gc, vec3(0.333)) + 0.002);
              gc *= mix(1.0, clamp(dl * 0.7 + 0.3, 0.55, 1.6), dNear * 0.75);
            }
            // meadows read greener with distance (the photo's dry patches average out to beige in the mips)
            float dGF = smoothstep(18.0, 110.0, dDist0);
            // large patches: lush darker green and dry yellowish areas, so the meadow is not one flat colour
            float dDry = smoothstep(0.38, 0.68, dPatch);
            vec3 dVar = mix(vec3(0.82, 0.96, 0.78), vec3(1.16, 1.06, 0.80), dDry);
            dC += gc * mix(vec3(0.76, 1.02, 0.56), vec3(0.68, 1.0, 0.48), dGF) * dVar * dW.r;
          }
          if (dW.g > 0.001) {
            vec3 sc = dttcTri(dttcSoil, vPositionW * ${S.soil.toFixed(3)}, dTw, ${S.soil.toFixed(3)});
            if (dNear > 0.001) {
              vec3 s0 = dttcTri(dttcSoil, vPositionW * ${(S.soil * 2.7).toFixed(3)}, dTw, ${(S.soil * 2.7).toFixed(3)});
              float dl = dot(s0, vec3(0.333)) / (dot(sc, vec3(0.333)) + 0.002);
              sc *= mix(1.0, clamp(dl * 0.7 + 0.3, 0.55, 1.6), dNear * 0.6);
            }
            dC += sc * dW.g;
          }
          if (dW.b > 0.001) dC += dttcTri(dttcRock, vPositionW * ${S.rock.toFixed(3)}, dTw, ${S.rock.toFixed(3)}) * dW.b;
          if (dW.a > 0.001) dC += dttcTri(dttcClay, vPositionW * ${S.clay.toFixed(3)}, dTw, ${S.clay.toFixed(3)}) * vec3(1.0, 0.86, 0.74) * dW.a;
          dC /= dS;
          float dMacro = dttcTri(dttcSoil, vPositionW * 0.017, dTw, 0.017).g;
          dC *= 0.82 + dMacro * 0.5;
          surfaceAlbedo = toLinearSpace(dC);
        }
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
        #if defined(DTTC_TERRAIN) && defined(VERTEXCOLOR)
        {
          float dDist = length(vPositionW - vEyePosition.xyz);
          if (dDist < ${nB.toFixed(1)}) {
            vec3 dN = normalize(vNormalW); vec3 dTw = dttcW(dN);
            vec4 dW = max(vColor, vec4(0.0));
            float dS = dW.r + dW.g + dW.b + dW.a + 0.0001;
            vec3 dB = vec3(0.0);
            if (dW.r > 0.001) dB += dttcTriN(dttcGrassN, vPositionW * ${S.grass.toFixed(3)}, dTw, dN, ${S.grass.toFixed(3)}) * dW.r;
            if (dW.g > 0.001) dB += dttcTriN(dttcSoilN, vPositionW * ${S.soil.toFixed(3)}, dTw, dN, ${S.soil.toFixed(3)}) * dW.g;
            if (dW.b > 0.001) dB += dttcTriN(dttcRockN, vPositionW * ${S.rock.toFixed(3)}, dTw, dN, ${S.rock.toFixed(3)}) * dW.b;
            if (dW.a > 0.001) dB += dttcTriN(dttcClayN, vPositionW * ${S.clay.toFixed(3)}, dTw, dN, ${S.clay.toFixed(3)}) * dW.a;
            vec3 dNb = normalize(dB / dS);
            float dFade = 1.0 - smoothstep(${nA.toFixed(1)}, ${nB.toFixed(1)}, dDist);
            normalW = normalize(mix(normalW, dNb, 0.85 * dFade));
          }
        }
        #endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
        #ifdef DTTC_TERRAIN
        if (dttcL0.y > -9000.0) {
          vec3 dLamp = vec3(0.0);
          vec4 dLs[8]; dLs[0] = dttcL0; dLs[1] = dttcL1; dLs[2] = dttcL2; dLs[3] = dttcL3; dLs[4] = dttcL4; dLs[5] = dttcL5; dLs[6] = dttcL6; dLs[7] = dttcL7;
          for (int i = 0; i < 8; i++) {
            vec3 dl = dLs[i].xyz - vPositionW; float dd = length(dl);
            float att = max(0.0, 1.0 - dd / dLs[i].w); att *= att;
            dLamp += att * (0.25 + 0.75 * max(dot(normalW, dl / max(dd, 0.001)), 0.0));
          }
          finalColor.rgb += surfaceAlbedo.rgb * dLamp * vec3(2.4, 1.85, 1.25);
        }
        #endif`,
    };
  }
}

// Mine lamps (Grubenlampen) light the terrain directly in its shader. Grass standing on that ground needs the same
// light, otherwise the lit spot is hidden under a dark grass carpet. This small plugin shares the lamp list of the terrain.
const LAMP_GLSL = `
          vec3 dLamp = vec3(0.0);
          vec4 dLs[8]; dLs[0] = dttcL0; dLs[1] = dttcL1; dLs[2] = dttcL2; dLs[3] = dttcL3; dLs[4] = dttcL4; dLs[5] = dttcL5; dLs[6] = dttcL6; dLs[7] = dttcL7;
          for (int i = 0; i < 8; i++) {
            vec3 dl = dLs[i].xyz - vPositionW; float dd = length(dl);
            float att = max(0.0, 1.0 - dd / dLs[i].w); att *= att;
            dLamp += att * (0.25 + 0.75 * max(dot(normalW, dl / max(dd, 0.001)), 0.0));
          }
          finalColor.rgb += surfaceAlbedo.rgb * dLamp * vec3(2.4, 1.85, 1.25);`;
export class LampLightPlugin extends BABYLON.MaterialPluginBase {
  constructor(material, source) {
    super(material, 'DttcLampLight', 210, { DTTC_LAMPLIGHT: false });
    this.source = source; // object with .lamps (the terrain plugin)
    this._enable(true);
  }
  prepareDefines(d) { d.DTTC_LAMPLIGHT = true; }
  getClassName() { return 'DttcLampLightPlugin'; }
  getUniforms() {
    const ubo = [], decl = [];
    for (let i = 0; i < 8; i++) { ubo.push({ name: 'dttcL' + i, size: 4, type: 'vec4' }); decl.push('uniform vec4 dttcL' + i + ';'); }
    return { ubo, fragment: decl.join('\n') };
  }
  bindForSubMesh(ubo) {
    const L = (this.source && this.source.lamps) || [];
    for (let i = 0; i < 8; i++) { const l = L[i]; if (l) ubo.updateFloat4('dttcL' + i, l.x, l.y, l.z, l.r); else ubo.updateFloat4('dttcL' + i, 0, -9999, 0, 0.0001); }
  }
  getCustomCode(type) {
    if (type !== 'fragment') return null;
    return { CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
        #ifdef DTTC_LAMPLIGHT
        if (dttcL0.y > -9000.0) {${LAMP_GLSL}
        }
        #endif` };
  }
}

export class TerrainRenderer {
  constructor(scene, grid, gen, shadow, low = false) {
    this.low = low; // „Niedrig“: cheaper ground shader (0.5.255)
    this.scene = scene; this.grid = grid; this.gen = gen; this.shadow = shadow;
    this.meshes = new Map(); this.dirty = new Set();
    this.useTriplanar = !/[?&]notri/.test(location.search);
    // Real Poly Haven textures (CC0); procedural canvas textures act as fallback if a file fails to load.
    const load = (name, fallback, linear) => {
      const tx = new BABYLON.Texture('assets/terrain/' + name + '.jpg', scene, false, true, BABYLON.Texture.TRILINEAR_SAMPLINGMODE, null,
        () => { console.warn('texture failed', name); this.tex[name.replace('_diff', '').replace('_nor', 'N')] = fallback(); });
      tx.wrapU = tx.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE; tx.anisotropicFilteringLevel = low ? 3 : 8;
      if (linear) tx.gammaSpace = false;
      return tx;
    };
    const flatN = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, 4, 4); return canvasTexture('flatN', c, { linear: true }); };
    this.tex = {};
    Object.assign(this.tex, {
      grass: load('grass_diff', () => canvasTexture('tGrass', T.paintGrass())), soil: load('soil_diff', () => canvasTexture('tSoil', T.paintSoil())),
      rock: load('rock_diff', () => canvasTexture('tRock', T.paintRock())), clay: load('clay_diff', () => canvasTexture('tClay', T.paintClay())),
      grassN: load('grass_nor', flatN, true), soilN: load('soil_nor', flatN, true), rockN: load('rock_nor', flatN, true), clayN: load('clay_nor', flatN, true),
    });
    this.mat = this.makeMaterial(this.useTriplanar);
    this.weightFn = (x, y, z, nx, ny, nz, h0) => gen.vertexWeights(x, y, z, nx, ny, nz, h0);
  }

  makeMaterial(tri) {
    const m = new BABYLON.PBRMaterial('terrain' + (tri ? 'Tri' : 'Flat'), this.scene);
    m.metallic = 0; m.roughness = 0.93;
    m.albedoColor = new BABYLON.Color3(1, 1, 1);
    m.backFaceCulling = false;
    m.maxSimultaneousLights = 8;
    if (tri) { m.dttc = new TerrainPlugin(m, this.tex, this.low); this.plugin = m.dttc; }
    return m;
  }

  colorsFor(weights) {
    if (this.useTriplanar) return weights;
    const out = new Float32Array(weights.length);
    for (let i = 0; i < weights.length; i += 4) {
      const c = weightsToColor([weights[i], weights[i + 1], weights[i + 2], weights[i + 3]]);
      out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = 1;
    }
    return out;
  }

  buildAll() {
    const g = this.grid;
    for (let c = 0; c < g.chunksZ; c++) for (let a = 0; a < g.chunksX; a++) { const [b0, b1] = g.surfaceRows(a, c); for (let b = b0; b <= b1; b++) this.buildChunk(a, b, c, true); }
    // dug-out parts of a loaded save lie below the original surface rows: mesh them too (otherwise the
    // pit stays an empty grey hole until a strike rebuilds the chunks around it)
    for (const [a, b, c] of g.dugChunks()) if (!this.chunkData || !this.chunkData.has(a + '_' + b + '_' + c)) this.buildChunk(a, b, c, true);
    this.flushGroups();
    this.buildFar();
  }

  // Chunk geometry is kept per chunk, but rendered in groups of 2×2 chunk columns (all heights):
  // ~25 meshes instead of ~100 → far fewer draw calls (each mesh is drawn again for every shadow cascade).
  // render groups: 2×2 chunk columns × 4 chunk rows (~10 m × 21 m × 10 m)
  groupKey(a, b, c) { return (a >> 1) + '_' + (b >> 2) + '_' + (c >> 1); }

  buildChunk(a, b, c, deferGroup = false) {
    const key = a + '_' + b + '_' + c;
    const r = meshChunk(this.grid, a, b, c, this.weightFn);
    if (!this.chunkData) this.chunkData = new Map();
    if (r) this.chunkData.set(key, r); else this.chunkData.delete(key);
    const gk = this.groupKey(a, b, c);
    if (!this.dirtyGroups) this.dirtyGroups = new Set();
    this.dirtyGroups.add(gk);
    if (!deferGroup) this.flushGroups();
  }

  buildGroup(gk) {
    const [ga, gb, gc] = gk.split('_').map(Number);
    const parts = [];
    for (let c = gc * 2; c < gc * 2 + 2; c++) for (let b = gb * 4; b < gb * 4 + 4; b++) for (let a = ga * 2; a < ga * 2 + 2; a++) {
      const r = this.chunkData && this.chunkData.get(a + '_' + b + '_' + c); if (r) parts.push(r);
    }
    let mesh = this.meshes.get(gk);
    if (!parts.length) { if (mesh) { mesh.dispose(); this.meshes.delete(gk); } return; }
    let nv = 0, ni = 0; for (const r of parts) { nv += r.positions.length; ni += r.indices.length; }
    const pos = new Float32Array(nv), nor = new Float32Array(nv), w = new Float32Array(nv / 3 * 4), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    for (const r of parts) {
      pos.set(r.positions, ov); nor.set(r.normals, ov); w.set(r.weights, ov / 3 * 4);
      const base = ov / 3; for (let i = 0; i < r.indices.length; i++) idx[oi + i] = r.indices[i] + base;
      ov += r.positions.length; oi += r.indices.length;
    }
    if (!mesh) {
      mesh = new BABYLON.Mesh('tgroup_' + gk, this.scene);
      mesh.receiveShadows = true; mesh.isPickable = false;
      this.meshes.set(gk, mesh);
      this.shadow && this.shadow.addShadowCaster(mesh);
    }
    mesh.material = this.mat;
    const vd = new BABYLON.VertexData();
    vd.positions = pos; vd.normals = nor; vd.indices = idx; vd.colors = this.colorsFor(w);
    vd.applyToMesh(mesh, true);
    mesh.hasVertexAlpha = false;
    mesh.refreshBoundingInfo();
  }

  flushGroups() {
    if (!this.dirtyGroups) return;
    for (const gk of this.dirtyGroups) this.buildGroup(gk);
    this.dirtyGroups.clear();
  }

  markDirty(keys) { for (const k of keys) this.dirty.add(k); }

  update(maxPerFrame = 6) {
    if (!this.dirty.size) return;
    let n = 0; const build = (k) => { const [a, b, c] = k.split('_').map(Number); this.buildChunk(a, b, c, true); this.dirty.delete(k); };
    // pieces that had no surface so far come first: otherwise the old floor would vanish before the new one below it exists (a hole for a moment)
    if (this.chunkData && maxPerFrame < 6) { let q = 0; for (const k of this.dirty) if (!this.chunkData.has(k)) { build(k); if (++q >= 6) break; } if (q >= 6) { this.flushGroups(); return; } }
    for (const k of this.dirty) { build(k); if (++n >= maxPerFrame) break; }
    this.flushGroups();
  }

  // positions of the mine lamps that light the rock (nearest 8 to the player)
  setLamps(list, px, py, pz) {
    const near = list.slice().sort((a, b) => Math.hypot(a.x - px, a.y - py, a.z - pz) - Math.hypot(b.x - px, b.y - py, b.z - pz)).slice(0, 8);
    if (this.plugin) this.plugin.lamps = near.map((l) => ({ x: l.x, y: l.y, z: l.z, r: l.r || 7 }));
  }

  // Large static heightfield around the diggable region (mountains, hills, lake shore).
  buildFar() {
    const gen = this.gen, F = farMesh((x, z) => gen.height(x, z), REGION);
    // which way round the landscape's own triangles are wound (the seam strip uses the same)
    const P0 = F.parts[0], [p, q, r] = P0.idx, X = (i) => P0.pos[i * 3], Z = (i) => P0.pos[i * 3 + 2], up = Math.sign((Z(q) - Z(p)) * (X(r) - X(p)) - (X(q) - X(p)) * (Z(r) - Z(p)));
    // close the gap between this landscape and the diggable block
    const seam = seamStrip(REGION, (x, z) => gen.height(x, z), up);
    this.fars = F.parts.map((part, k) => {
      const cut = cutHoles(part.pos, part.idx, pitHoles()), pos = Array.from(cut.pos), idx = Array.from(cut.idx), map = new Map(); // (shaft of the Annahme)
      for (let t = 0; t < seam.ind.length; t += 3) {
        const v = [seam.ind[t], seam.ind[t + 1], seam.ind[t + 2]], cx = v.reduce((n, i) => n + seam.pos[i * 3], 0), cz = v.reduce((n, i) => n + seam.pos[i * 3 + 2], 0);
        if ((cz >= 0 ? 2 : 0) + (cx >= 0 ? 1 : 0) !== k) continue;
        for (const i of v) { let j = map.get(i); if (j === undefined) { j = pos.length / 3; map.set(i, j); pos.push(seam.pos[i * 3], seam.pos[i * 3 + 1], seam.pos[i * 3 + 2]); } idx.push(j); }
      }
      const n = pos.length / 3, nor = new Float32Array(n * 3), w = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], m = F.normal(x, z), ww = gen.vertexWeights(x, y, z, m[0], m[1], m[2], y);
        nor.set(m, i * 3); w[i * 4] = ww[0]; w[i * 4 + 1] = ww[1]; w[i * 4 + 2] = ww[2]; w[i * 4 + 3] = ww[3];
      }
      const mesh = new BABYLON.Mesh('farTerrain' + k, this.scene), vd = new BABYLON.VertexData();
      vd.positions = new Float32Array(pos); vd.normals = nor; vd.indices = idx; vd.colors = this.colorsFor(w); vd.applyToMesh(mesh, true);
      mesh.hasVertexAlpha = false; mesh.refreshBoundingInfo(); mesh.material = this.mat; mesh.receiveShadows = true; mesh.isPickable = false; mesh.freezeWorldMatrix(); mesh.farWeights = w;
      return mesh;
    });
  }

  // If the injected shader failed to compile, fall back to plain vertex colours.
  // 0.5.120: a slow shader compile (weak GPU, many lights/cascades) or a light-count change is not a failure:
  // look again several times before giving up (Julian's report showed a premature fallback to vertex colours).
  checkFallback(retries = 3, delayMs = 15000) {
    if (!this.useTriplanar) return;
    const any = this.meshes.values().next().value;
    if (!any || any.isReady(true)) return;
    if (retries > 0) { setTimeout(() => this.checkFallback(retries - 1, delayMs), delayMs); return; }
    console.warn('Triplanar terrain shader not ready -> fallback to vertex colours');
    this.useTriplanar = false;
    this.mat = this.makeMaterial(false);
    if (this.chunkData) for (const k of this.chunkData.keys()) this.dirty.add(k);
    for (const f of this.fars) { f.material = this.mat; f.setVerticesData(BABYLON.VertexBuffer.ColorKind, this.colorsFor(f.farWeights), true); }
    this.fellBack = true;
  }
}
