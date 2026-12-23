// Deciduous trees built in code: bent bark trunk + branches (Poly Haven bark photo) and
// leaf cards cut from a photo-scanned twig atlas (Poly Haven "tree_small_02", CC0).
// Each variant = static trunk mesh + swaying crown mesh (branches + leaves, multi-material).

const V3 = (x, y, z) => new BABYLON.Vector3(x, y, z);

// Leaf flutter: small per-card jitter in the vertex shader, stronger in the outer/upper crown.
class LeafWind extends BABYLON.MaterialPluginBase {
  constructor(material, flutter) { super(material, 'DttcLeafWind', 221, { DTTC_LEAFWIND: false, DTTC_FLUTTER: false }); this.time = 0; this.flutter = flutter; this._enable(true); }
  prepareDefines(d) { d.DTTC_LEAFWIND = true; d.DTTC_FLUTTER = !!this.flutter; }
  getClassName() { return 'DttcLeafWindPlugin'; }
  getUniforms() { return { ubo: [{ name: 'dttcLeafTime', size: 1, type: 'float' }], vertex: 'uniform float dttcLeafTime;' }; }
  bindForSubMesh(ubo) { ubo.updateFloat('dttcLeafTime', this.time); }
  getCustomCode(type) {
    if (type !== 'vertex') return null;
    return {
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
        #ifdef DTTC_LEAFWIND
        {
          float h = clamp((position.y - 2.0) / 5.0, 0.0, 1.0);
          vec3 wp = worldPos.xyz;
          // whole tree sways slowly (same for trunk top, branches and leaves: phase from the tree's base position)
          vec2 tb = vec2(finalWorld[3][0], finalWorld[3][2]);
          float sw = sin(dttcLeafTime * 1.1 + tb.x * 0.21 + tb.y * 0.13) * 0.09 + sin(dttcLeafTime * 0.6 + tb.y * 0.17) * 0.06;
          worldPos.x += sw * h * h; worldPos.z += sw * 0.6 * h * h;
          #ifdef DTTC_FLUTTER
          float ph = dot(floor(wp * 1.7), vec3(1.31, 0.73, 2.17));
          float f = sin(dttcLeafTime * 4.1 + ph) * 0.035 + sin(dttcLeafTime * 6.3 + ph * 1.7) * 0.018;
          worldPos.x += f * h; worldPos.y += f * 0.6 * h; worldPos.z += f * 0.8 * h;
          #endif
        }
        #endif`,
    };
  }
}

// Twig sprites in the leaf atlas (pixels, 1024²). Base of the twig is at the bottom of each sprite.
const SPRITES = [
  { x0: 432, x1: 560, y0: 195, y1: 745 },
  { x0: 556, x1: 884, y0: 32, y1: 690 },
];

function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Tube along a polyline with per-point radius; bark UVs scale with length so the photo never stretches.
function tube(out, pts, radii, sides, uRep, vLen) {
  const base = out.pos.length / 3;
  let acc = 0;
  let prevN = null;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const t = (i < pts.length - 1 ? pts[i + 1].subtract(p) : p.subtract(pts[i - 1])).normalize();
    if (i > 0) acc += BABYLON.Vector3.Distance(pts[i], pts[i - 1]);
    // parallel-transport frame (no twisting)
    let n = prevN ? prevN.subtract(t.scale(BABYLON.Vector3.Dot(prevN, t))) : BABYLON.Vector3.Cross(t, Math.abs(t.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0));
    n.normalize(); prevN = n;
    const b = BABYLON.Vector3.Cross(t, n).normalize();
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const nx = n.x * c + b.x * s, ny = n.y * c + b.y * s, nz = n.z * c + b.z * s;
      const r = radii[i];
      out.pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      out.nor.push(nx, ny, nz);
      out.uv.push(j / sides * uRep, acc / vLen);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = base + i * row + j, b = a + row;
    out.idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
}

// leaf card emitter (shared by trees and bushes)
function addCard(g, R, at, outDir, size, sp, crownC, crownR) {
  const S = SPRITES[sp];
  const aspect = (S.x1 - S.x0) / (S.y1 - S.y0);
  const h = size, w = size * aspect * (0.95 + R() * 0.2);
  // card up-axis: outward + upward, then random roll around it
  const upA = outDir.add(V3((R() - 0.5) * 0.9, 0.35 + R() * 0.4, (R() - 0.5) * 0.9)).normalize();
  let side = BABYLON.Vector3.Cross(upA, V3(R() - 0.5, R() - 0.5, R() - 0.5)).normalize();
  if (!isFinite(side.x) || side.lengthSquared() < 0.01) side = V3(1, 0, 0);
  const base = g.pos.length / 3;
  const corners = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];
  const u0 = S.x0 / 1024, u1 = S.x1 / 1024, v0 = 1 - S.y1 / 1024, v1 = 1 - S.y0 / 1024;
  const flip = R() < 0.5;
  for (const [cx, cy] of corners) {
    const P = at.add(side.scale(cx * w)).add(upA.scale(cy * h - 0.08));
    g.pos.push(P.x, P.y, P.z);
    // "crown normals": point away from crown centre → soft, volumetric shading instead of flat cards
    const n = P.subtract(crownC); n.x /= crownR.x; n.y /= crownR.y; n.z /= crownR.z; n.normalize();
    g.nor.push(n.x, n.y, n.z);
    const uu = (flip ? 0.5 - cx : cx + 0.5);
    g.uv.push(u0 + (u1 - u0) * uu, v0 + (v1 - v0) * cy);
    // fake ambient occlusion: darker inside / underneath the crown, slight colour variation per card
    const d = P.subtract(crownC); const e = Math.sqrt((d.x / crownR.x) ** 2 + (d.y / crownR.y) ** 2 + (d.z / crownR.z) ** 2);
    const ao = Math.min(1, 0.5 + e * 0.45 + Math.max(0, d.y / crownR.y) * 0.18);
    g.col.push(ao, ao, ao, 1);
  }
  const tint = 0.9 + R() * 0.2, warm = R() * 0.08;
  for (let k = 0; k < 4; k++) { const c = g.col.length - 16 + k * 4; g.col[c] *= tint + warm; g.col[c + 1] *= tint; g.col[c + 2] *= tint - warm; }
  g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function toMesh(name, scene, g, withColor) {
  const m = new BABYLON.Mesh(name, scene);
  const vd = new BABYLON.VertexData();
  vd.positions = g.pos; vd.normals = g.nor; vd.uvs = g.uv; vd.indices = g.idx;
  if (withColor) vd.colors = g.col;
  vd.applyToMesh(m);
  return m;
}

export function loadTreeMaterials(scene) {
  const leafTex = new BABYLON.Texture('assets/trees/leaves_diff.png', scene);
  leafTex.hasAlpha = true; leafTex.wrapU = leafTex.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
  const leafNor = new BABYLON.Texture('assets/trees/leaves_nor.jpg', scene);
  leafNor.wrapU = leafNor.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;
  const leaves = new BABYLON.PBRMaterial('photoLeaves', scene);
  leaves.albedoTexture = leafTex; leaves.useAlphaFromAlbedoTexture = true;
  leaves.transparencyMode = BABYLON.PBRMaterial.PBRMATERIAL_ALPHATEST; leaves.alphaCutOff = 0.42;
  leaves.bumpTexture = leafNor; leaves.bumpTexture.level = 0.45;
  leaves.metallic = 0; leaves.roughness = 0.72; leaves.backFaceCulling = false; leaves.twoSidedLighting = false;
  leaves.maxSimultaneousLights = 8;
  leaves.albedoColor = new BABYLON.Color3(0.92, 0.95, 0.86);
  const winds = [];
  try { winds.push(new LeafWind(leaves, true)); } catch (e) { console.warn('leaf wind failed', e); }

  const barkTex = new BABYLON.Texture('assets/trees/bark_diff.jpg', scene);
  const barkNor = new BABYLON.Texture('assets/trees/bark_nor.jpg', scene);
  const bark = new BABYLON.PBRMaterial('photoBark', scene);
  bark.albedoTexture = barkTex; bark.bumpTexture = barkNor; bark.bumpTexture.level = 1.1;
  bark.metallic = 0; bark.roughness = 0.95; bark.maxSimultaneousLights = 8;
  bark.albedoColor = new BABYLON.Color3(0.85, 0.82, 0.78);
  try { winds.push(new LeafWind(bark, false)); } catch (e) { console.warn('bark wind failed', e); }
  return { leaves, bark, winds, textures: [leafTex, barkTex] };
}

// Builds one tree variant. Returns { trunk, crown, r } template meshes (hidden; used via instances).
export function buildPhotoTree(scene, mats, seed, detail = 1, leaf = 1, kC = 1) { // leaf = fuller crown, kC = wider crown
  const R = rng(seed * 7919 + 13);
  const H = 4.6 + R() * 2.2;                 // trunk height
  const r0 = 0.2 + R() * 0.08;               // base radius
  const lean = V3((R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5);

  // ---- trunk (static) ----
  const tg = { pos: [], nor: [], uv: [], idx: [] };
  const tp = [], tr = [];
  const TS = 9;
  for (let i = 0; i <= TS; i++) {
    const k = i / TS;
    const wob = V3(Math.sin(k * 5 + seed) * 0.12, 0, Math.cos(k * 4.2 + seed * 2) * 0.12).scale(k);
    tp.push(V3(0, -0.35 + k * (H + 0.35), 0).add(lean.scale(k * k)).add(wob));
    tr.push(r0 * (1 - k * 0.72) * (i === 0 ? 1.35 : i === 1 ? 1.1 : 1));
  }
  tube(tg, tp, tr, 10, 2, 1.4);
  // root flare: four short buttresses
  for (let q = 0; q < 4; q++) {
    const a = q / 4 * Math.PI * 2 + R();
    const d = V3(Math.cos(a), 0, Math.sin(a));
    tube(tg, [V3(0, 0.5, 0), d.scale(r0 * 1.1).add(V3(0, 0.12, 0)), d.scale(r0 * 1.8).add(V3(0, -0.15, 0))], [r0 * 0.5, r0 * 0.4, r0 * 0.12], 5, 1, 1.4);
  }
  const trunk = toMesh('ptTrunk' + seed, scene, tg, false);
  trunk.material = mats.bark;

  // ---- branches + leaf cards (crown, sways) ----
  const bg = { pos: [], nor: [], uv: [], idx: [] };
  const lg = { pos: [], nor: [], uv: [], idx: [], col: [] };
  const lgFar = { pos: [], nor: [], uv: [], idx: [], col: [] };
  const top = tp[TS];
  const crownC = V3(top.x, H * 0.86, top.z);
  const crownR = V3((2.1 + R() * 0.5) * kC, (1.8 + R() * 0.4) * kC, (2.1 + R() * 0.5) * kC);
  const tips = [];
  const nB = 6 + Math.floor(R() * 3);
  const trunkAt = (k) => { const f = k * TS, i = Math.min(TS - 1, Math.floor(f)), t = f - i; return BABYLON.Vector3.Lerp(tp[i], tp[i + 1], t); };
  for (let b = 0; b < nB; b++) {
    const k = 0.42 + (b / nB) * 0.5 + R() * 0.05;
    const start = trunkAt(k);
    const az = b * 2.39996 + R() * 0.6;
    const up = 0.3 + R() * 0.4 + k * 0.4;     // steeper higher up
    const dir = V3(Math.cos(az), up, Math.sin(az)).normalize();
    const len = (3.6 - k * 1.6) * (0.85 + R() * 0.35);
    const pts = [start], rad = [r0 * (1 - k * 0.72) * 0.6];
    let p = start.clone(), d = dir.clone();
    for (let s = 1; s <= 4; s++) {
      d = d.add(V3((R() - 0.5) * 0.35, 0.12, (R() - 0.5) * 0.35)).normalize();
      p = p.add(d.scale(len / 4));
      pts.push(p.clone()); rad.push(rad[0] * (1 - s / 4 * 0.8));
    }
    tube(bg, pts, rad, 6, 1, 1.2);
    tips.push({ pts, d });
    // two side twigs
    for (let tw = 0; tw < 2; tw++) {
      const at = pts[2 + tw];
      const td = d.add(V3((R() - 0.5) * 1.4, 0.4, (R() - 0.5) * 1.4)).normalize();
      const end = at.add(td.scale(len * 0.35));
      tube(bg, [at, end], [rad[2 + tw] * 0.6, 0.012], 4, 1, 1.2);
      tips.push({ pts: [at, end], d: td });
    }
  }
  // leader shoot on top
  tube(bg, [tp[TS - 1], top, top.add(V3(0, 0.8, 0))], [tr[TS - 1], tr[TS], 0.015], 6, 1, 1.2);
  tips.push({ pts: [top, top.add(V3(0, 0.8, 0))], d: V3(0, 1, 0) });

  const card = (g, at, outDir, size, sp) => addCard(g, R, at, outDir, size, sp, crownC, crownR);
  const perTip = Math.round(8 * detail * leaf);
  for (const t of tips) {
    const a = t.pts[Math.max(0, t.pts.length - 3)], b = t.pts[t.pts.length - 1];
    for (let c = 0; c < perTip; c++) {
      const f = 0.35 + R() * 0.75;
      const at = BABYLON.Vector3.Lerp(a, b, Math.min(1, f));
      const out = at.subtract(crownC).normalize().add(t.d).normalize();
      card(lg, at, out, 1.0 + R() * 0.6, R() < 0.55 ? 1 : 0);
      if (c % 3 === 0) card(lgFar, at, out, 2.1 + R() * 0.5, 1);
    }
  }
  // fill the crown volume so it never looks hollow
  const fill = Math.round(60 * detail * leaf * (leaf > 1 ? 1.5 : 1));
  for (let c = 0; c < fill; c++) {
    const th = R() * Math.PI * 2, ph = Math.acos(R() * 1.5 - 0.6), rr = 0.4 + R() * 0.45;
    const dir = V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    const at = crownC.add(V3(dir.x * crownR.x * rr, dir.y * crownR.y * rr, dir.z * crownR.z * rr));
    card(lg, at, dir, 1.1 + R() * 0.5, R() < 0.6 ? 1 : 0);
    if (c % 2 === 0) card(lgFar, at, dir, 2.3 + R() * 0.5, 1);
  }

  bg.col = new Array(bg.pos.length / 3 * 4).fill(1);
  const branches = toMesh('ptBr' + seed, scene, bg, true); branches.material = mats.bark;
  const leaves = toMesh('ptLv' + seed, scene, lg, true); leaves.material = mats.leaves;
  const crown = BABYLON.Mesh.MergeMeshes([branches, leaves], true, true, undefined, false, true);
  crown.name = 'ptCrown' + seed;
  const far = toMesh('ptFar' + seed, scene, lgFar, true); far.material = mats.leaves;
  crown.addLODLevel(90, far); crown.addLODLevel(380, null);
  trunk.addLODLevel(380, null);
  far.isPickable = false; far.receiveShadows = true;
  for (const m of [trunk, crown]) { m.isVisible = false; m.isPickable = false; m.receiveShadows = true; }
  far.isVisible = false;
  return { trunk, crown, far, r: r0 * 1.4, cards: lg.idx.length / 6 };
}

// Low shrub: a few woody stems from the ground with a dense leaf-card dome.
export function buildPhotoBush(scene, mats, seed, detail = 1, leaf = 1) {
  const R = rng(seed * 104729 + 7);
  const crownC = V3(0, 0.55 + R() * 0.2, 0);
  const crownR = V3(0.95 + R() * 0.35, 0.6 + R() * 0.2, 0.95 + R() * 0.35);
  const bg = { pos: [], nor: [], uv: [], idx: [] };
  const lg = { pos: [], nor: [], uv: [], idx: [], col: [] };
  const nS = 4 + Math.floor(R() * 3);
  for (let i = 0; i < nS; i++) {
    const a = R() * Math.PI * 2, d = V3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6).normalize();
    const len = 0.45 + R() * 0.3;
    tube(bg, [V3(0, -0.05, 0), d.scale(len * 0.5), d.scale(len).add(V3(0, 0.1, 0))], [0.03, 0.02, 0.006], 4, 1, 0.8);
  }
  const n = Math.round(72 * detail * leaf);
  for (let c = 0; c < n; c++) {
    const th = R() * Math.PI * 2, ph = Math.acos(R() * 1.6 - 0.6), rr = 0.35 + R() * 0.6;
    const dir = V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    const at = crownC.add(V3(dir.x * crownR.x * rr, Math.max(-0.45, dir.y * crownR.y * rr), dir.z * crownR.z * rr));
    addCard(lg, R, at, dir, 0.5 + R() * 0.3, R() < 0.6 ? 1 : 0, crownC, crownR);
  }
  bg.col = new Array(bg.pos.length / 3 * 4).fill(1);
  const st = toMesh('pbSt' + seed, scene, bg, true); st.material = mats.bark;
  const lv = toMesh('pbLv' + seed, scene, lg, true); lv.material = mats.leaves;
  const bush = BABYLON.Mesh.MergeMeshes([st, lv], true, true, undefined, false, true);
  bush.name = 'photoBush' + seed; bush.isVisible = false; bush.isPickable = false; bush.receiveShadows = true;
  bush.addLODLevel(160, null);
  return bush;
}
