// Vegetation, rocks, water and clouds.
import { blob, cyl, addCaster } from '../render/geo.js';
import { M, pbr, canvasTexture } from '../render/materials.js';
import * as T from '../render/textures.js';
import { LAYOUT } from './generator.js';
import { makeNoise } from '../core/noise.js';
import { grade } from '../render/grade.js';
import { LampLightPlugin } from './terrain.js';
import { LAND, PLANTS } from './landschaft.js';
import { RINGS, STEP, fades, makeRing, putPatch } from './wiese.js';
import { loadTreeMaterials, buildPhotoTree, buildPhotoBush } from './trees.js';

const lin = (hex) => BABYLON.Color3.FromHexString(hex).toLinearSpace();

// Wind for grass/flower thin instances: bends the upper part of each blade (vertex shader plugin).
class WindPlugin extends BABYLON.MaterialPluginBase {
  constructor(material) { super(material, 'DttcWind', 220, { DTTC_WIND: false }); this.time = 0; this.eye = [0, 0]; this.ring = [-2, -1, 1e5, 1e6]; this._enable(true); }
  prepareDefines(d) { d.DTTC_WIND = true; }
  getClassName() { return 'DttcWindPlugin'; }
  getUniforms() { return { ubo: [{ name: 'dttcTime', size: 1, type: 'float' }, { name: 'dttcEye2', size: 2, type: 'vec2' }, { name: 'dttcRing', size: 4, type: 'vec4' }], vertex: 'uniform float dttcTime; uniform vec2 dttcEye2; uniform vec4 dttcRing;' }; }
  bindForSubMesh(ubo) { const r = this.ring; ubo.updateFloat('dttcTime', this.time); ubo.updateFloat2('dttcEye2', this.eye[0], this.eye[1]); ubo.updateFloat4('dttcRing', r[0], r[1], r[2], r[3]); }
  getCustomCode(type) {
    if (type !== 'vertex') return null;
    return {
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
        #ifdef DTTC_WIND
        {
          // every plant grows and shrinks steadily with the distance to you: nothing pops up (0.5.341)
          vec3 root = finalWorld[3].xyz; float away = distance(root.xz, dttcEye2);
          worldPos.xyz = mix(root, worldPos.xyz, smoothstep(dttcRing.x, dttcRing.y, away) * (1.0 - smoothstep(dttcRing.z, dttcRing.w, away)));
          float h = clamp(position.y / 0.34, 0.0, 1.0); h *= h;
          vec2 wp = worldPos.xz;
          // small, local motion: neighbouring clumps move out of step so the meadow never "heaves" as a whole
          float ph = dot(floor(wp * 2.3), vec2(1.7, 2.9));
          float gust = 0.5 + 0.5 * sin(dttcTime * 0.6 + wp.x * 0.11 + wp.y * 0.07);
          float sway = sin(dttcTime * 2.1 + ph) * 0.022 + sin(dttcTime * 3.4 + ph * 1.9) * 0.01;
          worldPos.x += (sway + 0.012 * gust) * h;
          worldPos.z += sway * 0.7 * h;
        }
        #endif`,
    };
  }
}

// The fern of the Quaternius Stylized Nature MegaKit (CC0), merged into one multi-material mesh. (Trees, bushes and rocks have photo textures of their own.)
export async function loadFern(scene) {
  const res = await BABYLON.SceneLoader.ImportMeshAsync('', 'assets/nature/', 'Fern_1.gltf', scene);
  const parts = res.meshes.filter((x) => x.getTotalVertices && x.getTotalVertices() > 0);
  for (const x of parts) x.computeWorldMatrix(true);
  const fern = BABYLON.Mesh.MergeMeshes(parts, true, true, undefined, false, true);
  res.meshes[0].dispose();
  fern.name = 'nat_Fern_1'; fern.isVisible = false; fern.isPickable = false; fern.receiveShadows = true;
  for (const mm of fern.material && fern.material.subMaterials ? fern.material.subMaterials : [fern.material]) if (mm) {
    mm.maxSimultaneousLights = 8; mm.backFaceCulling = false; mm.metallic = 0; mm.roughness = 0.92;
    grade(mm, 0.55, [0.78, 0.86, 0.66]); // muted green (the kit is very saturated / comic-like)
  }
  return fern;
}

// weathered boulder: layers, cracks and fine bumps instead of a few flat faces (0.5.268)
function roughen(r, N, i) {
  const p = r.getVerticesData('position'), o = i * 17 + 3, n = [];
  for (let k = 0; k < p.length; k += 3) {
    const l = Math.hypot(p[k], p[k + 1], p[k + 2]) || 1, x = p[k] / l, y = p[k + 1] / l, z = p[k + 2] / l;
    const lay = Math.abs((p[k + 1] * 3.2 + N.n3(x * 2 + o, y * 2, z * 2) * 1.4) % 1 - 0.5), cr = 1 - Math.abs(2 * N.n3(x * 2.3 + o, y * 2.3 + 9, z * 2.3) - 1);
    const f = 1 - 0.13 * Math.pow(cr, 5) + (N.n3(x * 5 + o, y * 5, z * 5) - 0.5) * 0.14 + (N.n3(x * 11, y * 11 + o, z * 11) - 0.5) * 0.05 + (lay - 0.25) * 0.09;
    p[k] *= f; p[k + 1] *= f; p[k + 2] *= f;
  }
  BABYLON.VertexData.ComputeNormals(p, r.getIndices(), n); r.setVerticesData('position', p); r.setVerticesData('normal', n);
}
// buildingColliders: where the buildings stood until 0.5.288 (decides where plants grow, so that they stay in place); now = the buildings as they stand today (0.5.289)
export function buildNature(scene, gen, allColliders, buildingColliders, quality, fernSrc, terrainMat = null, grid = null, now = buildingColliders) {
  now = now.filter((c) => c.minX !== undefined);
  const onSite = (x, z, pad = 2.5) => gen.pathDist(x, z) < 1.4 || now.some((c) => x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad);
  const colliders = { push: (c) => { if (!onSite(c.x, c.z)) allColliders.push(c); } };
  const N = makeNoise(777);
  const m = M();
  const rnd = mulberry(99);
  const blocked = (x, z, pad = 0) => {
    if (gen.insideProperty(x, z, -1.5 - pad)) return true;
    if (gen.pathDist(x, z, true) < 2.2 + pad) return true;
    for (const c of buildingColliders) if (x > c.minX - 3 - pad && x < c.maxX + 3 + pad && z > c.minZ - 3 - pad && z < c.maxZ + 3 + pad) return true;
    const L = LAYOUT.lake; if (Math.hypot(x - L.x, z - L.z) < L.r + 2) return true;
    if (gen.streamInfo(x, z).dx < 3.5) return true;
    return false;
  };
  const slope = (x, z) => { const e = 1; return Math.hypot(gen.height(x + e, z) - gen.height(x - e, z), gen.height(x, z + e) - gen.height(x, z - e)) / (2 * e); };

  // Thin instances: one draw call per source mesh instead of hundreds of instance objects (CPU-friendly).
  const low = quality === 'niedrig', Q = PLANTS[quality] || PLANTS.mittel;
  const thin = new Map();
  const mtx = new BABYLON.Matrix(), tq = new BABYLON.Quaternion(), tsc = new BABYLON.Vector3(), tps = new BABYLON.Vector3();
  const putThin = (src, x, y, z, sx, sy, sz, ry) => {
    if (onSite(x, z)) return;
    let a = thin.get(src); if (!a) thin.set(src, a = []);
    tsc.set(sx, sy, sz); BABYLON.Quaternion.RotationYawPitchRollToRef(ry, 0, 0, tq); tps.set(x, y, z);
    BABYLON.Matrix.ComposeToRef(tsc, tq, tps, mtx); const o = a.length; a.length += 16; mtx.copyToArray(a, o);
  };
  const flushThin = () => {
    for (const [src, a] of thin) {
      if (src.getLODLevels) for (const l of src.getLODLevels().slice()) src.removeLODLevel(l.mesh);
      src.thinInstanceSetBuffer('matrix', new Float32Array(a), 16, true);
      src.thinInstanceRefreshBoundingInfo(false);
      src.isVisible = true; src.isPickable = false;
      // they stand all around the valley, so some are always in view. On some starts the size of the far crowns was wrong and they were left out: bare trunks (until 0.5.267)
      src.alwaysSelectAsActiveMesh = true;
    }
  };

  // ---------- tree templates ----------
  const leafCol = (base) => (x, y, z) => { const n = N.fbm3(x * 1.3, y * 1.3, z * 1.3, 2); const c = lin(base); const k = 0.7 + n * 0.6 + y * 0.05; return [c.r * k, c.g * k, c.b * k]; };
  const templates = [];
  const mkDeciduous = (i, base) => {
    const trunk = cyl('trunkSrc' + i, 0.22, 0.42, 4.2, null, [0, 2.1, 0], m.bark, null, 10, false);
    const br = cyl('branch', 0.08, 0.16, 1.6, null, [0.45, 3.4, 0], m.bark, [0, 0, -0.7], 6, false);
    const parts = [];
    const nBlobs = 6;
    for (let b = 0; b < nBlobs; b++) {
      const a = b / nBlobs * Math.PI * 2 + i, rr = b === 0 ? 0 : 1.1;
      const f = blob('leaf', 1.25 + rnd() * 0.5, N, i * 10 + b, 0.55, { sub: 2, colorFn: leafCol(base) });
      f.position.set(Math.cos(a) * rr, 4.6 + (b === 0 ? 0.9 : rnd() * 0.8), Math.sin(a) * rr);
      parts.push(f);
    }
    const crown = BABYLON.Mesh.MergeMeshes(parts, true, true);
    crown.material = m.leaves; crown.name = 'crownSrc' + i;
    const trunkM = BABYLON.Mesh.MergeMeshes([trunk, br], true, true); trunkM.material = m.bark; trunkM.name = 'trunkSrc' + i;
    const lod = blob('crownLod', 2.4, N, i, 0.35, { sub: 1, colorFn: leafCol(base) }); lod.position.y = 5; lod.bakeCurrentTransformIntoVertices(); lod.material = m.leaves;
    crown.addLODLevel(140, lod); crown.addLODLevel(650, null);
    trunkM.addLODLevel(650, null);
    return { trunk: trunkM, crown, r: 0.35 };
  };
  const mkConifer = (i) => {
    const trunk = cyl('ctrunk', 0.15, 0.36, 5, null, [0, 2.5, 0], m.bark, null, 8, false);
    const parts = [];
    for (let k = 0; k < 5; k++) {
      const c = BABYLON.MeshBuilder.CreateCylinder('cone', { diameterTop: 0, diameterBottom: 3.4 - k * 0.55, height: 2.4, tessellation: 9, updatable: true }, scene);
      c.position.y = 2.2 + k * 1.25;
      const pos = c.getVerticesData(BABYLON.VertexBuffer.PositionKind);
      const col = new Float32Array(pos.length / 3 * 4); const base = lin('#2f5a33');
      for (let p = 0, v = 0; p < pos.length; p += 3, v += 4) {
        const j = 1 + (N.n3(pos[p] * 3 + k, pos[p + 1] * 3, pos[p + 2] * 3 + i) - 0.5) * 0.35;
        if (pos[p + 1] < 0) { pos[p] *= j; pos[p + 2] *= j; pos[p + 1] -= 0.2 * j; }
        const sh = 0.65 + N.n3(pos[p] * 2, pos[p + 1] * 2 + k, pos[p + 2] * 2) * 0.6;
        col[v] = base.r * sh; col[v + 1] = base.g * sh; col[v + 2] = base.b * sh; col[v + 3] = 1;
      }
      c.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
      c.setVerticesData(BABYLON.VertexBuffer.ColorKind, col);
      parts.push(c);
    }
    const crown = BABYLON.Mesh.MergeMeshes(parts, true, true); crown.material = m.leaves; crown.name = 'cconeSrc' + i;
    const n = new Float32Array(crown.getTotalVertices() * 3);
    BABYLON.VertexData.ComputeNormals(crown.getVerticesData('position'), crown.getIndices(), n); crown.setVerticesData('normal', n);
    trunk.bakeCurrentTransformIntoVertices(); trunk.name = 'ctrunkSrc' + i;
    crown.addLODLevel(650, null); trunk.addLODLevel(650, null);
    return { trunk, crown, r: 0.3 };
  };
  let photo = null;
  // Deciduous trees: own geometry with photo leaves/bark (assets/trees). Falls back to the kit/procedural trees on error.
  try {
    const tm = loadTreeMaterials(scene);
    grade(tm.leaves, LAND.leafSat, LAND.leafTint); grade(tm.bark, 0.7, [0.95, 0.93, 0.9]);
    const detail = quality === 'ultra' ? 1.3 : quality === 'hoch' ? 1 : 0.7;
    const list = [1, 2, 3, 4].map((i) => buildPhotoTree(scene, tm, i, detail, Q.leaf, LAND.crown));
    for (const t of list) { addCaster(t.trunk); addCaster(t.crown); }
    const bushes = [1, 2, 3].map((i) => { const b = buildPhotoBush(scene, tm, i, low ? 0.45 : detail, Q.bush); if (quality === 'ultra') addCaster(b); return b; });
    photo = { list, bushes, mats: tm };
  } catch (e) { console.warn('photo trees failed, using fallback', e); photo = null; }
  if (!photo) {   // without the photo trees: the painted ones
    templates.push(mkDeciduous(0, '#4d7a2c'), mkDeciduous(1, '#5f8a35'), mkDeciduous(2, '#3f6b2a'), mkConifer(0), mkConifer(1));
    for (const t of templates) { t.trunk.isVisible = false; t.crown.isVisible = false; t.trunk.receiveShadows = t.crown.receiveShadows = true; addCaster(t.trunk); addCaster(t.crown); }
  }
  const decid = photo ? photo.list : templates.slice(0, 3), conif = templates.slice(3);

  // stones and trunks far outside the shadow range are drawn from a copy that is not put into the shadow map (0.5.255)
  const quiet = new Map();
  const noShadow = (src) => { let c = quiet.get(src); if (!c) { c = src.clone(src.name + 'Q'); if (!c) return src; if (c.makeGeometryUnique) c.makeGeometryUnique(); /* (the places of the copies are stored with the geometry) */ if (src.getLODLevels) for (const l of (c.getLODLevels ? c.getLODLevels() : []).slice()) c.removeLODLevel(l.mesh); c.receiveShadows = src.receiveShadows; c.hasVertexAlpha = src.hasVertexAlpha; c.isPickable = false; quiet.set(src, c); } return c; };

  const sway = [];
  let count = 0;
  for (let i = 0; i < 40000 && count < Q.trees; i++) {
    const rg = i % 3 ? 420 : 1000, x = (rnd() - 0.5) * rg, z = (rnd() - 0.5) * rg; // (most of them where you see them well, the rest far out)
    const dv = Math.hypot(x - 12, (z + 2) * 0.85);
    if (dv < 34 || (Math.abs(x) < 24 + LAND.clear && Math.abs(z) < 24 + LAND.clear)) continue; // (24 = the largest property)
    const forest = N.fbm2(x * 0.012 + 3, z * 0.012 - 9, 3);
    const p = forest > LAND.wood ? 0.9 : dv < 60 ? 0.08 : LAND.lone;
    if (rnd() > p || blocked(x, z, 1)) continue;
    const y = gen.height(x, z);
    if (y > 160 || slope(x, z) > 0.75) continue;
    const conifer = photo ? false : (y > 25 || forest > 0.62 ? rnd() < 0.75 : rnd() < 0.2);
    const t = conifer ? conif[Math.floor(rnd() * conif.length)] : decid[Math.floor(rnd() * decid.length)];
    const s = (photo && !conifer ? (0.95 + rnd() * 0.55) * LAND.treeK : 0.75 + rnd() * 0.6), ry = rnd() * 6.28;
    if (t.far) {
      // photo trees: full crown within ~150 m of the valley, light crown version further out
      putThin(dv < 150 ? t.trunk : noShadow(t.trunk), x, y - 0.1, z, s, s, s, ry);
      putThin(dv < 150 ? t.crown : t.far, x, y - 0.1, z, s, s, s, ry);
      colliders.push({ x, z, r: t.r * s, minY: y - 0.5, maxY: y + 8 }); count++;
      continue;
    }
    const tr = t.trunk.createInstance('trunk'); tr.position.set(x, y - 0.1, z); tr.scaling.setAll(s); tr.rotation.y = ry;
    let cr = tr;
    if (t.crown) { cr = t.crown.createInstance('crown'); cr.position.set(x, y - 0.1, z); cr.scaling.setAll(s); cr.rotation.y = ry; tr.freezeWorldMatrix(); }
    sway.push({ m: cr, ph: rnd() * 10, a: conifer ? 0.008 : 0.014 });
    colliders.push({ x, z, r: t.r * s, minY: y - 0.5, maxY: y + 8 });
    count++;
  }

  // ---------- rocks & bushes ----------
  let rockSrc, bushSrc;
  if (photo) bushSrc = [...photo.bushes, photo.bushes[0]];
  if (terrainMat) {
    // rocks with the same photo rock texture as the ground (triplanar terrain material, rock layer only)
    // three shapes, each in three levels of detail: around the valley, on the hills, far out
    rockSrc = Array.from({ length: 9 }, (_, j) => {
      const i = j % 3, lv = Math.floor(j / 3), r = blob('rockSrcT' + j, 1, N, 50 + i * 7, 0.9, { sub: Q.stone[lv], squashY: 0.62, flatBottom: -0.2, freq: 1.3 }); roughen(r, N, i);
      r.setVerticesData(BABYLON.VertexBuffer.ColorKind, new Float32Array(r.getTotalVertices() * 4).map((_, k) => (k % 4 === 2 ? 1 : 0)));
      r.material = terrainMat; r.isVisible = false; r.isPickable = false; r.receiveShadows = true; r.hasVertexAlpha = false;
      if (lv < 2) addCaster(r); r.addLODLevel(400, null); return r;
    });
  } else rockSrc = [0, 1, 2].map((i) => { const r = blob('rockSrc' + i, 1, N, 50 + i * 7, 0.9, { sub: 3, squashY: 0.65, flatBottom: -0.2, freq: 1.3 }); r.material = m.rock; r.isVisible = false; addCaster(r); return r; });
  if (!photo) bushSrc = [0, 1].map((i) => { const b = blob('bushSrc' + i, 0.8, N, 90 + i * 5, 0.7, { sub: 2, squashY: 0.75, colorFn: leafCol(i ? '#4a7530' : '#567f2e') }); b.material = m.leaves; b.isVisible = false; addCaster(b); return b; });
  for (let i = 0; i < Q.tries; i++) {
    const x = (rnd() - 0.5) * 420, z = (rnd() - 0.5) * 420;
    if (i % 3 && N.fbm2(x * 0.035 + 31, z * 0.035, 3) < 0.5) continue; // (in groups, not evenly spread)
    if (blocked(x, z, 0.5)) continue;
    const dv = Math.hypot(x - 12, (z + 2) * 0.85);
    const y = gen.height(x, z);
    if (rnd() < 0.45) {
      if (dv < 30 && rnd() < 0.7) continue;
      const s = (dv > 60 ? 0.6 + rnd() * 2.2 + (rnd() < LAND.crag ? 2 + rnd() * 4 : 0) : 0.25 + rnd() * 0.7);
      if (terrainMat) putThin(dv < (low ? 45 : 130) ? rockSrc[i % 3 + (dv < 75 ? 0 : 3)] : rockSrc[i % 3 + (s > 3 && dv < 190 ? 3 : 6)], x, y - s * 0.15, z, s, s * (0.7 + rnd() * 0.5), s * (0.8 + rnd() * 0.4), rnd() * 6.28);
      else { const r = rockSrc[i % 3].createInstance('rock'); r.position.set(x, y - s * 0.15, z); r.scaling.set(s, s * (0.7 + rnd() * 0.5), s * (0.8 + rnd() * 0.4)); r.rotation.y = rnd() * 6.28; r.freezeWorldMatrix(); }
      if (s > 0.5) colliders.push({ x, z, r: s * 0.8, minY: y - 0.5, maxY: y + Math.max(1.7, s * 1.2) });
    } else {
      if (dv < 26) continue;
      const s = 0.6 + rnd() * 0.9;
      if (photo) putThin(bushSrc[i % bushSrc.length], x, y, z, s, s * (0.8 + rnd() * 0.4), s, rnd() * 6.28);
      else { const b = bushSrc[i % bushSrc.length].createInstance('bush'); b.position.set(x, y + 0.15 * s, z); b.scaling.setAll(s); b.rotation.y = rnd() * 6.28; b.freezeWorldMatrix(); }
    }
  }

  // ---------- ferns (no shadows, close range) ----------
  if (fernSrc && photo) {
    let placed = 0;
    for (let i = 0; i < 4000 && placed < 380; i++) {
      const x = 6 + (rnd() - 0.5) * 220, z = -2 + (rnd() - 0.5) * 220;
      if (blocked(x, z, -0.5) || gen.insideProperty(x, z, -1)) continue;
      if (N.fbm2(x * 0.06 + 7, z * 0.06, 2) < 0.48) continue;
      const y = gen.height(x, z); if (slope(x, z) > 0.6) continue;
      rnd(); // (once chose between several plants; kept, so that every fern stays where it was)
      const sc = 0.11 * (0.75 + rnd() * 0.6);
      putThin(fernSrc, x, y - 0.02, z, sc, sc, sc, rnd() * 6.28);
      placed++;
    }
  }

  // ferns are hand-sized: only those around you are drawn (0.5.255; they shrink away at the edge like the grass does)
  const FR = quality === 'ultra' ? 120 : quality === 'hoch' ? 75 : low ? 34 : 60, fern = fernSrc && thin.get(fernSrc) ? { mesh: fernSrc, all: new Float32Array(thin.get(fernSrc)) } : null;
  flushThin();
  const rebuildFerns = (px, pz) => {
    if (!fern) return; const A = fern.all, out = fern.buf || (fern.buf = new Float32Array(A.length)); let n = 0;
    for (let i = 0; i < A.length; i += 16) { const d = Math.hypot(A[i + 12] - px, A[i + 14] - pz); if (d > FR) continue; const k = Math.min(1, 0.25 + (FR - d) / 10); for (let j = 0; j < 16; j++) out[n + j] = j < 12 ? A[i + j] * k : A[i + j]; n += 16; }
    fern.mesh.isVisible = n > 0; if (n) { fern.mesh.thinInstanceSetBuffer('matrix', out.subarray(0, n), 16, false); fern.mesh.thinInstanceRefreshBoundingInfo(false); }
  };

  // ---------- grass & flowers (thin instances) ----------
  // Grass: photo-scanned blades (Poly Haven "Grass Bermuda 01", CC0) cut from an atlas; painted blades as fallback.
  const grassTex = new BABYLON.Texture('assets/grass/grass_card.png', scene, false, true, BABYLON.Texture.TRILINEAR_SAMPLINGMODE, null,
    () => { console.warn('grass texture failed, painted fallback'); grassMat.albedoTexture = canvasTexture('blades', T.paintBlades(512, false), { hasAlpha: true }); });
  grassTex.hasAlpha = true; grassTex.wrapU = grassTex.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
  const grassMat = pbr('grassMat', { tex: grassTex, roughness: 0.85 });
  const flowerMat = pbr('flowerMat', { tex: canvasTexture('flowers', T.paintBlades(512, true), { hasAlpha: true }), roughness: 0.9 });
  const winds = [];
  if (photo) for (const w of photo.mats.winds) winds.push(w);
  // cheap shading for the many small cards: sun + sky + head lamp only (building lights are excluded in main.js)
  // sun, sky, head lamp + the two work lights (Baustrahler). Building lights are excluded from grass (see main.js),
  // so they take no slot. Mine lamps come in through LampLightPlugin (same lamp list as the terrain).
  for (const gm of [grassMat, flowerMat]) {
    gm.maxSimultaneousLights = 5;
    if (terrainMat && terrainMat.dttc) { try { gm.dttcLamp = new LampLightPlugin(gm, terrainMat.dttc); } catch (e) { console.warn('grass lamp light failed', e); } }
  }
  // the wider rings: the same grass, each with its own distances
  const RG = RINGS[quality] || RINGS.mittel, FD = fades(RG), ringMats = {}, eyes = [];
  for (const k of ['mid', 'far', 'tall']) { const q = ringMats[k] = pbr('grass_' + k, { tex: grassTex, roughness: 0.85 }); q.maxSimultaneousLights = 5; if (terrainMat && terrainMat.dttc) { try { q.dttcLamp = new LampLightPlugin(q, terrainMat.dttc); } catch (e) { /* without lamp light */ } } }
  const allGrass = [[grassMat, FD.near], [flowerMat, FD.near], [ringMats.mid, FD.mid], [ringMats.far, FD.far], [ringMats.tall, [-2, -1, 45, 85]]];
  for (const [gm] of allGrass) if (gm !== flowerMat) grade(gm, LAND.bladeSat, LAND.bladeTint); grade(flowerMat, 0.75, [0.9, 0.92, 0.85]);
  for (const [gm, ring] of allGrass) {
    try { const w = new WindPlugin(gm); w.ring = ring; winds.push(w); eyes.push(w); } catch (e) { console.warn('wind plugin failed', e); }
    gm.transparencyMode = BABYLON.Material.MATERIAL_ALPHATEST; gm.alphaCutOff = gm === ringMats.far ? 0.17 : gm === ringMats.mid ? 0.27 : 0.4; /* (thin blades fade in the small versions of the picture) */ gm.useAlphaFromAlbedoTexture = true; gm.backFaceCulling = false;
  }
  const clump = (name, w, h, mat) => {
    const pos = [], nor = [], uv = [], idx = [];
    for (let q = 0; q < 3; q++) {
      const a = q / 3 * Math.PI, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, b = pos.length / 3;
      pos.push(-c, 0, -s, c, 0, s, c, h, s, -c, h, -s);
      for (let k = 0; k < 4; k++) nor.push(0, 1, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const mesh = new BABYLON.Mesh(name, scene);
    const vd = new BABYLON.VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = idx; vd.applyToMesh(mesh);
    mesh.material = mat; mesh.receiveShadows = quality === 'ultra'; mesh.isPickable = false;
    return mesh;
  };
  // atlas sprites [x0,y0,x1,y1] in px (1024²); base of the plant = bottom edge. 1024 px ≈ 0.9 m.
  const TUFTS = [[47, 424, 196, 560], [281, 409, 476, 557], [546, 364, 739, 565], [791, 324, 964, 567], [693, 107, 976, 249], [543, 27, 685, 242]];
  const STEMS = [[359, 25, 487, 325], [43, 692, 180, 1016], [230, 640, 400, 1015], [428, 696, 635, 1020], [709, 676, 891, 1020]];
  const DRY = [[40, 158, 322, 301]];
  const grassClump = (name, seed, o = {}) => { // o: { n, r, k, mat } number of cards, radius, size, material
    const R = mulberry(seed * 31 + 5);
    const pos = [], nor = [], uv = [], idx = [];
    const card = (S0, ox, oz, yaw, k) => {
      const S = [S0[0] + 5, S0[1] + 5, S0[2] - 5, S0[3] - 5]; // trim the padding → less empty, transparent area to shade
      const w = (S[2] - S[0]) / 1024 * 0.9 * k, h = (S[3] - S[1]) / 1024 * 0.9 * k;
      const c = Math.cos(yaw) * w / 2, s = Math.sin(yaw) * w / 2, b = pos.length / 3;
      const tilt = 0.08 * h; // lean the top slightly away from the clump centre
      const tx = ox * (o.r ? 0.1 : 0.6) + Math.sin(yaw + 1.57) * tilt, tz = oz * (o.r ? 0.1 : 0.6) + Math.cos(yaw + 1.57) * tilt;
      pos.push(ox - c, -0.01, oz - s, ox + c, -0.01, oz + s, ox + c + tx, h, oz + s + tz, ox - c + tx, h, oz - s + tz);
      for (let q = 0; q < 4; q++) nor.push(0, 1, 0);
      const u0 = S[0] / 1024, u1 = S[2] / 1024, v0 = 1 - S[3] / 1024, v1 = 1 - S[1] / 1024;
      if (R() < 0.5) uv.push(u0, v0, u1, v0, u1, v1, u0, v1); else uv.push(u1, v0, u0, v0, u0, v1, u1, v1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    const n = o.n || 4 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(R()) * (o.r || 0.18), a = R() * 6.28;
      const pick = R();
      const S = pick < 0.55 ? TUFTS[Math.floor(R() * TUFTS.length)] : pick < 0.92 ? STEMS[Math.floor(R() * STEMS.length)] : DRY[0];
      card(S, Math.cos(a) * r, Math.sin(a) * r, R() * Math.PI, (0.85 + R() * 0.4) * (o.k || 1));
    }
    const mesh = new BABYLON.Mesh(name, scene);
    const vd = new BABYLON.VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = idx; vd.applyToMesh(mesh);
    mesh.material = o.mat || grassMat; mesh.receiveShadows = quality === 'ultra'; mesh.isPickable = false;
    return mesh;
  };
  const grassVariants = [0, 1, 2].map((i) => grassClump('grass' + i, i));
  const flowers = clump('flowers', 0.5, 0.36, flowerMat);
  const fill = (mesh, count, radius, minDv, scaleMin, scaleMax) => {
    const buf = new Float32Array(count * 16);
    const mtx = new BABYLON.Matrix(), q = new BABYLON.Quaternion(), sc = new BABYLON.Vector3(), p = new BABYLON.Vector3();
    let n = 0;
    for (let i = 0; i < count * 4 && n < count; i++) {
      const ang = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * radius;
      const x = 6 + Math.cos(ang) * rr, z = -2 + Math.sin(ang) * rr;
      if (blocked(x, z, -1.2) || gen.insideProperty(x, z, -0.8) || onSite(x, z, 1.8)) continue;
      const dense = N.fbm2(x * 0.08, z * 0.08, 2);
      if (rnd() > dense * 1.6) continue;
      const y = gen.height(x, z);
      if (slope(x, z) > 0.6 || y > 60) continue;
      const s = scaleMin + rnd() * (scaleMax - scaleMin);
      sc.set(s, s * (0.8 + rnd() * 0.5), s);
      BABYLON.Quaternion.RotationYawPitchRollToRef(rnd() * 6.28, 0, 0, q);
      p.set(x, y - 0.03, z);
      BABYLON.Matrix.ComposeToRef(sc, q, p, mtx);
      mtx.copyToArray(buf, n * 16); n++;
    }
    mesh.thinInstanceSetBuffer('matrix', buf.subarray(0, n * 16), 16, true);
    return n;
  };
  // the meadow beyond the ring that follows the player (0.5.268)
  const tallSets = [];
  if (Q.meadow) for (let i = 0; i < 3; i++) { const g = grassClump('meadow' + i, i + 7, { mat: ringMats.tall }), n = fill(g, Q.meadow, 105, 0, LAND.tall[0], LAND.tall[1]); g.isVisible = n > 0; g.thinInstanceRefreshBoundingInfo(false); tallSets.push(g); }
  // Grass follows the player: dense ring of clumps around them (cached per 0.5 m cell, deterministic),
  // rebuilt when they move a few metres or dig. Far meadows are carried by the terrain's grass texture.
  // denser and wider on the higher settings (made for stronger PCs; 'mittel'/'niedrig' stay light)
  const GR = RG.near;
  const CELL = Q.cell, GDENS = CELL < 0.4 ? 1 : 0.9 * (CELL / 0.5) ** 2; // share of the cells that carry a clump
  // grass grows on the property too (that is where you stand most of the time) – just not where it was dug away
  let noGrass = null; // e.g. the ballast of the railway
  const grassBlocked = (x, z) => {
    if (noGrass && noGrass(x, z)) return true;
    if (gen.pathDist(x, z) < 1.0) return true;
    for (const c of now) if (x > c.minX - 1.8 && x < c.maxX + 1.8 && z > c.minZ - 1.8 && z < c.maxZ + 1.8) return true;
    const L = LAYOUT.lake; if (Math.hypot(x - L.x, z - L.z) < L.r + 0.8) return true;
    if (gen.streamInfo(x, z).dx < 2.4 || gen.height(x, z) < L.level + 0.35) return true; // (bare, wet bank)
    return false;
  };
  const grassSets = [...grassVariants, flowers];
  const bufs = grassSets.map(() => new Float32Array(Math.ceil(Math.PI * GR * GR / (CELL * CELL)) * 16));
  const cells = new Map();
  const hash = (ix, iz, k) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(k, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const cellInfo = (ix, iz) => {
    const key = ix * 131072 + iz;
    let c = cells.get(key);
    if (c !== undefined) return c;
    c = null;
    const x = (ix + hash(ix, iz, 1)) * CELL, z = (iz + hash(ix, iz, 2)) * CELL;
    if (!grassBlocked(x, z)) {
      const dense = N.fbm2(x * 0.08, z * 0.08, 2);
      if (hash(ix, iz, 3) < (0.25 + dense * 0.95) * GDENS) {
        const y = gen.height(x, z);
        if (slope(x, z) < 0.6 && y < 60) {
          const f = hash(ix, iz, 4);
          c = { x, y, z, v: f < 0.07 ? 3 : Math.floor(hash(ix, iz, 5) * 3), s: (0.8 + hash(ix, iz, 6) * 0.55) * LAND.bladeH * (f < 0.07 ? 0.62 : 1), ry: hash(ix, iz, 7) * 6.283 };
        }
      }
    }
    cells.set(key, c);
    return c;
  };
  const gq2 = new BABYLON.Quaternion(), gsc = new BABYLON.Vector3(), gps = new BABYLON.Vector3(), gm = new BABYLON.Matrix();
  let gcx = 1e9, gcz = 1e9, grassDirty = true, grassWait = 0;
  let coverAt = null; // machines, tracks, pallets (0.5.293)
  const rebuildGrass = (px, pz) => {
    const covered = coverAt && coverAt(px, pz);
    if (Math.abs(px - gcx) > 1 || Math.abs(pz - gcz) > 1) rebuildFerns(px, pz);
    const moved = px !== gcx || pz !== gcz; gcx = px; gcz = pz; grassDirty = false; grassWait = 0;
    const counts = grassSets.map(() => 0);
    const i0 = Math.floor((px - GR) / CELL), i1 = Math.ceil((px + GR) / CELL), k0 = Math.floor((pz - GR) / CELL), k1 = Math.ceil((pz + GR) / CELL);
    for (let iz = k0; iz <= k1; iz++) for (let ix = i0; ix <= i1; ix++) {
      const c = cellInfo(ix, iz); if (!c) continue;
      const d = Math.hypot(c.x - px, c.z - pz); if (d > GR) continue;
      if (grid && grid.inRegion && grid.inRegion(c.x, c.z) && grid.sample(c.x, c.y - 0.06, c.z) <= 0) continue; // dug away
      if (covered && covered(c.x, c.z, c.y)) continue;
      const sc = c.s; gsc.set(sc, sc * 1.15, sc); /* the shader shrinks them towards the edge */ BABYLON.Quaternion.RotationYawPitchRollToRef(c.ry, 0, 0, gq2); gps.set(c.x, c.y - 0.03, c.z);
      BABYLON.Matrix.ComposeToRef(gsc, gq2, gps, gm);
      gm.copyToArray(bufs[c.v], counts[c.v] * 16); counts[c.v]++;
    }
    grassSets.forEach((m, i) => {
      m.isVisible = counts[i] > 0; // a mesh with 0 thin instances would render itself at the origin
      if (!counts[i]) return;
      m.doNotSyncBoundingInfo = true; m.thinInstanceSetBuffer('matrix', bufs[i].subarray(0, counts[i] * 16), 16, false);
      if (moved || !m.dttcBox) { m.thinInstanceRefreshBoundingInfo(false); m.dttcBox = true; } // (blades only go while you stand: the old box still holds)
    });
  };
  // ---- the two wider rings of patches (0.5.341)
  const env = { height: (x, z) => gen.height(x, z), free: (x, z) => !grassBlocked(x, z) && gen.pathDist(x, z) > 1.5, dense: (x, z) => N.fbm2(x * 0.08, z * 0.08, 2) };
  const wide = [['mid', RG.midCell, 0, 11, { n: 13, r: 0.68, k: 1.5 }], ['far', RG.farCell, Math.max(0, FD.far[0] - STEP.far), 31, { n: 14, r: 1.15, k: 2.3 }]].map(([k, cell, r0, seed, o]) => ({
    k, r0, r1: RG[k], step: STEP[k], ring: makeRing(cell, env, seed), x: 1e9, z: 1e9, dirty: 0, meshes: [0, 1].map((i) => grassClump('wiese_' + k + i, seed + i, { ...o, mat: ringMats[k] })),
    bufs: [0, 1].map(() => new Float32Array(Math.ceil(Math.PI * (RG[k] + cell) ** 2 / (cell * cell)) * 16)),
  }));
  let wideOn = true;
  // slow: only begins; the rest follows in the next pictures (goOn), so that nothing stutters while you walk
  const layWide = (w, px, pz, slow = false) => {
    w.x = px; w.z = pz; w.dirty = 0; w.job = null;
    if (!wideOn) { for (const m of w.meshes) m.isVisible = false; return; }
    const covered = coverAt && coverAt(px, pz);
    const gone = (x, z, y) => (grid && grid.inRegion && grid.inRegion(x, z) && grid.sample(x, y - 0.12, z) <= 0) || (covered && covered(x, z, y));
    if (slow) w.job = w.ring.slowly(px, pz, w.r0, w.r1, gone, 700); else fillWide(w, w.ring.around(px, pz, w.r0, w.r1, gone));
  };
  const goOn = (w) => { const r = w.job.next(); if (r.done) { w.job = null; fillWide(w, r.value); } };
  const fillWide = (w, list) => {
    const n = [0, 0];
    for (const c of list) { const o = n[c.v] * 16; if (o >= w.bufs[c.v].length) continue; putPatch(w.bufs[c.v], o, c); n[c.v]++; }
    w.meshes.forEach((m, i) => { m.isVisible = n[i] > 0; if (!n[i]) return; m.thinInstanceSetBuffer('matrix', w.bufs[i].subarray(0, n[i] * 16), 16, false); m.thinInstanceRefreshBoundingInfo(false); });
  };
  // pre-warm the cell cache for the valley so walking around later only costs a quick lookup
  for (let iz = Math.floor(-60 / CELL); iz <= 60 / CELL; iz++) for (let ix = Math.floor(-50 / CELL); ix <= 70 / CELL; ix++) cellInfo(ix, iz);
  { const S = LAYOUT.spawn || { x: 0, z: 0 }; rebuildGrass(S.x, S.z); for (const w of wide) layWide(w, S.x, S.z); }

  // ---------- water ----------
  const water = pbr('water', { color: '#2a4f5c', roughness: 0.04, alpha: 0.82 });
  const rippleN = canvasTexture('ripples', T.paintNormal(256, (u, v) => (Math.sin(u * Math.PI * 2 * 6 + Math.sin(v * Math.PI * 2 * 3) * 2) + Math.sin(v * Math.PI * 2 * 5 + Math.sin(u * Math.PI * 2 * 4) * 1.5)) * 0.25, 2.2), { linear: true });
  rippleN.uScale = rippleN.vScale = 9; water.bumpTexture = rippleN; water.bumpTexture.level = 0.35;
  water.metallic = 0.1; water.backFaceCulling = false;
  const L = LAYOUT.lake;
  const lake = BABYLON.MeshBuilder.CreateDisc('lake', { radius: L.r + 1, tessellation: 64 }, scene);
  lake.rotation.x = Math.PI / 2; lake.position.set(L.x, L.level, L.z); lake.material = water; lake.isPickable = false;
  const left = [], right = [];
  for (let z = L.z + 8; z < 420; z += 2.5) {
    const sx = gen.streamX(z);
    const bank = gen.rawHeight(sx, z);
    const y = Math.max(L.level, bank - 0.85);
    const dz = 2.5, dx = gen.streamX(z + dz) - sx, l = Math.hypot(dx, dz);
    const nx = dz / l, nz = -dx / l, w = 1.6;
    left.push(new BABYLON.Vector3(sx - nx * w, y, z - nz * w)); right.push(new BABYLON.Vector3(sx + nx * w, y, z + nz * w));
  }
  const stream = BABYLON.MeshBuilder.CreateRibbon('stream', { pathArray: [left, right], sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  stream.material = water; stream.isPickable = false;

  // ---------- clouds ----------
  const cloudTex = canvasTexture('clouds', T.paintClouds(1024), { hasAlpha: true });
  const cloudMat = new BABYLON.StandardMaterial('cloudMat', scene);
  cloudMat.diffuseTexture = cloudTex; cloudMat.diffuseTexture.hasAlpha = true; cloudMat.useAlphaFromDiffuseTexture = true;
  cloudMat.emissiveColor = new BABYLON.Color3(1, 1, 1); cloudMat.disableLighting = true; cloudMat.backFaceCulling = false; cloudMat.fogEnabled = false;
  cloudTex.uScale = cloudTex.vScale = 3;
  const clouds = BABYLON.MeshBuilder.CreateGround('clouds', { width: 6000, height: 6000 }, scene);
  clouds.position.y = 420; clouds.material = cloudMat; clouds.isPickable = false; clouds.applyFog = false;

  const lightLimited = [...grassSets, ...tallSets, ...wide.flatMap((w) => w.meshes)];
  if (photo) { photo.mats.leaves.maxSimultaneousLights = 3; photo.mats.bark.maxSimultaneousLights = 3; for (const t of photo.list) lightLimited.push(t.trunk, t.crown, t.far); lightLimited.push(...photo.bushes); for (const t of photo.list) if (quiet.get(t.trunk)) lightLimited.push(quiet.get(t.trunk)); }
  return {
    lightLimited,
    grassDirty() { grassDirty = true; for (const w of wide) if (!w.dirty) w.dirty = 1; },
    setWide(on) { if (on === wideOn) return; wideOn = on; for (const w of wide) layWide(w, w.x, w.z); }, // (setting „Dichte Wiese“)
    setCover(fn) { coverAt = fn; this.grassDirty(); },
    setNoGrass(fn) { noGrass = fn; cells.clear(); for (const w of wide) w.ring.clear(); this.grassDirty(); },
    // busy: the ground is just being rebuilt – the grass follows a picture later, so that both do not fall into the same one (0.5.307)
    update(t, camPos, player, busy = false) {
      const gp = player || camPos; if (grassDirty && busy && ++grassWait < 6) { /* next time */ } else
      if (grassDirty || Math.abs(gp.x - gcx) > 4 || Math.abs(gp.z - gcz) > 4) rebuildGrass(gp.x, gp.z);
      else for (const w of wide) { // one ring per picture; after digging the patches follow a moment later
        if (w.job) { goOn(w); break; }
        const d = Math.hypot(gp.x - w.x, gp.z - w.z); if (w.dirty) w.dirty++;
        if (d > w.step + 2) { layWide(w, gp.x, gp.z); break; } // (jumped somewhere else: at once)
        if (d > w.step - 1.2 || w.dirty > (w.k === 'mid' ? 8 : 90)) { layWide(w, gp.x, gp.z, true); break; }
        if (wideOn) w.ring.prepare(gp.x, gp.z, w.r1 + w.step + 3);
      }
      for (const w of eyes) { w.eye[0] = gp.x; w.eye[1] = gp.z; }
      for (const s of sway) {
        if (Math.abs(s.m.position.x - camPos.x) > 90 || Math.abs(s.m.position.z - camPos.z) > 90) continue;
        s.m.rotation.z = Math.sin(t * 1.3 + s.ph) * s.a; s.m.rotation.x = Math.cos(t * 1.1 + s.ph * 1.7) * s.a * 0.7;
      }
      cloudTex.uOffset = t * 0.0008; cloudTex.vOffset = t * 0.0003;
      for (const w of winds) w.time = t;
      rippleN.uOffset = t * 0.018; rippleN.vOffset = t * 0.011;
    },
    cloudMat, water,
  };
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
