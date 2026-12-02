// Babylon side of the terrain: voxel chunk meshes + far heightfield + triplanar splat material.
import { meshChunk } from './voxel.js';
import { REGION, weightsToColor } from './generator.js';
import * as T from '../render/textures.js';
import { canvasTexture } from '../render/materials.js';

// Triplanar 4-layer splat injected into Babylon's PBR shader (material plugin).
class TerrainPlugin extends BABYLON.MaterialPluginBase {
  constructor(material, tex) {
    super(material, 'DttcTerrain', 200, { DTTC_TERRAIN: false });
    this.tex = tex;
    this._enable(true);
  }
  prepareDefines(defines) { defines.DTTC_TERRAIN = true; }
  getClassName() { return 'DttcTerrainPlugin'; }
  getSamplers(samplers) { samplers.push('dttcGrass', 'dttcSoil', 'dttcRock', 'dttcClay'); }
  bindForSubMesh(ubo) {
    ubo.setTexture('dttcGrass', this.tex.grass); ubo.setTexture('dttcSoil', this.tex.soil);
    ubo.setTexture('dttcRock', this.tex.rock); ubo.setTexture('dttcClay', this.tex.clay);
  }
  getCustomCode(shaderType) {
    if (shaderType !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        uniform sampler2D dttcGrass; uniform sampler2D dttcSoil; uniform sampler2D dttcRock; uniform sampler2D dttcClay;
        vec3 dttcTri(sampler2D t, vec3 p, vec3 w) {
          return texture2D(t, p.zy).rgb * w.x + texture2D(t, p.xz).rgb * w.y + texture2D(t, p.xy).rgb * w.z;
        }`,
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #if defined(DTTC_TERRAIN) && defined(VERTEXCOLOR)
        {
          vec3 dN = abs(normalize(vNormalW));
          dN = pow(dN, vec3(4.0)); dN /= (dN.x + dN.y + dN.z);
          vec3 dP = vPositionW * 0.42;
          vec4 dW = max(vColor, vec4(0.0));
          float dS = dW.r + dW.g + dW.b + dW.a + 0.0001;
          vec3 dC = vec3(0.0);
          if (dW.r > 0.001) dC += dttcTri(dttcGrass, dP, dN) * dW.r;
          if (dW.g > 0.001) dC += dttcTri(dttcSoil, dP, dN) * dW.g;
          if (dW.b > 0.001) dC += dttcTri(dttcRock, dP * 0.6, dN) * dW.b;
          if (dW.a > 0.001) dC += dttcTri(dttcClay, dP * 0.8, dN) * dW.a;
          dC /= dS;
          float dMacro = dttcTri(dttcSoil, vPositionW * 0.021, dN).g;
          dC *= 0.78 + dMacro * 0.75;
          surfaceAlbedo = toLinearSpace(dC);
        }
        #endif`,
    };
  }
}

export class TerrainRenderer {
  constructor(scene, grid, gen, shadow) {
    this.scene = scene; this.grid = grid; this.gen = gen; this.shadow = shadow;
    this.meshes = new Map(); this.dirty = new Set();
    this.useTriplanar = !/[?&]notri/.test(location.search);
    this.tex = {
      grass: canvasTexture('tGrass', T.paintGrass()), soil: canvasTexture('tSoil', T.paintSoil()),
      rock: canvasTexture('tRock', T.paintRock()), clay: canvasTexture('tClay', T.paintClay()),
    };
    this.mat = this.makeMaterial(this.useTriplanar);
    this.weightFn = (x, y, z, nx, ny, nz, h0) => gen.vertexWeights(x, y, z, nx, ny, nz, h0);
  }

  makeMaterial(tri) {
    const m = new BABYLON.PBRMaterial('terrain' + (tri ? 'Tri' : 'Flat'), this.scene);
    m.metallic = 0; m.roughness = 0.93;
    m.albedoColor = new BABYLON.Color3(1, 1, 1);
    m.backFaceCulling = false;
    m.maxSimultaneousLights = 8;
    if (tri) m.dttc = new TerrainPlugin(m, this.tex);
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
    for (let c = 0; c < g.chunksZ; c++) for (let b = 0; b < g.chunksY; b++) for (let a = 0; a < g.chunksX; a++) this.buildChunk(a, b, c);
    this.buildFar();
  }

  buildChunk(a, b, c) {
    const key = a + '_' + b + '_' + c;
    const r = meshChunk(this.grid, a, b, c, this.weightFn);
    let mesh = this.meshes.get(key);
    if (!r) { if (mesh) { mesh.dispose(); this.meshes.delete(key); } return; }
    if (!mesh) {
      mesh = new BABYLON.Mesh('chunk_' + key, this.scene);
      mesh.material = this.mat; mesh.receiveShadows = true; mesh.isPickable = false;
      this.meshes.set(key, mesh);
      this.shadow && this.shadow.addShadowCaster(mesh);
    }
    mesh.material = this.mat;
    const vd = new BABYLON.VertexData();
    vd.positions = r.positions; vd.normals = r.normals; vd.indices = r.indices; vd.colors = this.colorsFor(r.weights);
    vd.applyToMesh(mesh, true);
    mesh.hasVertexAlpha = false;
    mesh.refreshBoundingInfo();
  }

  markDirty(keys) { for (const k of keys) this.dirty.add(k); }

  update(maxPerFrame = 6) {
    let n = 0;
    for (const k of this.dirty) {
      const [a, b, c] = k.split('_').map(Number);
      this.buildChunk(a, b, c);
      this.dirty.delete(k);
      if (++n >= maxPerFrame) break;
    }
  }

  // Large static heightfield around the diggable region (mountains, hills, lake shore).
  buildFar() {
    const size = 2400, sub = 480, gen = this.gen;
    const ground = BABYLON.MeshBuilder.CreateGround('farTerrain', { width: size, height: size, subdivisions: sub, updatable: true }, this.scene);
    const pos = ground.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    const x0 = REGION.x0, x1 = REGION.x0 + REGION.size, z0 = REGION.z0, z1 = REGION.z0 + REGION.size;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], z = pos[i + 2];
      const inside = x > x0 + 0.01 && x < x1 - 0.01 && z > z0 + 0.01 && z < z1 - 0.01;
      pos[i + 1] = inside ? -40 : gen.height(x, z);
    }
    const idx = ground.getIndices();
    const nor = new Float32Array(pos.length);
    BABYLON.VertexData.ComputeNormals(pos, idx, nor);
    const w = new Float32Array(pos.length / 3 * 4);
    for (let i = 0, v = 0; i < pos.length; i += 3, v += 4) {
      const ww = gen.vertexWeights(pos[i], pos[i + 1], pos[i + 2], nor[i], nor[i + 1], nor[i + 2], pos[i + 1]);
      w[v] = ww[0]; w[v + 1] = ww[1]; w[v + 2] = ww[2]; w[v + 3] = ww[3];
    }
    ground.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
    ground.setVerticesData(BABYLON.VertexBuffer.NormalKind, nor, true);
    ground.setVerticesData(BABYLON.VertexBuffer.ColorKind, this.colorsFor(w), true);
    ground.hasVertexAlpha = false;
    ground.refreshBoundingInfo();
    ground.material = this.mat; ground.receiveShadows = true; ground.isPickable = false;
    ground.freezeWorldMatrix();
    this.far = ground;
    this.farWeights = w;
  }

  // If the injected shader failed to compile, fall back to plain vertex colours.
  checkFallback() {
    if (!this.useTriplanar) return;
    const any = this.meshes.values().next().value;
    if (!any || any.isReady(true)) return;
    console.warn('Triplanar terrain shader not ready -> fallback to vertex colours');
    this.useTriplanar = false;
    this.mat = this.makeMaterial(false);
    for (const k of this.meshes.keys()) this.dirty.add(k);
    this.far.material = this.mat;
    this.far.setVerticesData(BABYLON.VertexBuffer.ColorKind, this.colorsFor(this.farWeights), true);
    this.fellBack = true;
  }
}
