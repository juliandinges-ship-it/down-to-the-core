// Shared PBR materials. All created once; meshes reference them (keeps draw state small).
import * as T from './textures.js';
import { wear } from './wear.js';

let scene;
const cache = {};
export function canvasTexture(name, cnv, opts = {}) {
  const t = new BABYLON.DynamicTexture(name, cnv, scene, true);
  t.update(opts.invertY !== false);
  t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 8;
  if (opts.linear) t.gammaSpace = false;
  if (opts.hasAlpha) t.hasAlpha = true;
  return t;
}

export function pbr(name, o = {}) {
  const m = new BABYLON.PBRMaterial(name, scene);
  m.albedoColor = o.color ? BABYLON.Color3.FromHexString(o.color).toLinearSpace() : new BABYLON.Color3(1, 1, 1);
  m.metallic = o.metallic ?? 0;
  m.roughness = o.roughness ?? 0.85;
  if (o.tex) m.albedoTexture = o.tex;
  if (o.bump) { m.bumpTexture = o.bump; m.bumpTexture.level = o.bumpLevel ?? 1; }
  if (o.alpha !== undefined) { m.alpha = o.alpha; m.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND; }
  if (o.emissive) m.emissiveColor = BABYLON.Color3.FromHexString(o.emissive);
  m.maxSimultaneousLights = 8;
  return m;
}

// signs: readable at night, but no lamps by day (0.5.321). The day calls setSigns; the list belongs to the scene, so a new game starts with an empty one
export function signLight(m, tex) { m.emissiveTexture = tex; m.emissiveColor = new BABYLON.Color3(0, 0, 0); (scene.dttcSigns ||= []).push(m); return m; }
export function setSigns(sc, v) { for (const m of sc.dttcSigns || []) m.emissiveColor.set(v, v, v); }

let texId = 0;
function scaled(cnv, u, v, opts) { const t = canvasTexture('tx' + (texId++), cnv, opts); t.uScale = u; t.vScale = v ?? u; return t; }

export function initMaterials(sc) {
  scene = sc;
  const wood = T.paintWood(), plaster = T.paintPlaster(), corr = T.paintCorrugated(), corrBlue = T.paintCorrugated(256, [92, 116, 138]), corrDark = T.paintCorrugated(256, [88, 97, 106]);
  const corrN = T.paintNormal(256, T.heights.corrugated, 3), tiles = T.paintTiles(), tilesN = T.paintNormal(256, T.heights.tiles, 4);
  const concrete = T.paintConcrete(), rockN = T.paintNormal(256, T.heights.rock, 2.5), barkN = T.paintNormal(256, T.heights.bark, 3);
  const L = { linear: true };

  Object.assign(cache, {
    plaster: pbr('plaster', { tex: scaled(plaster, 2), roughness: 0.92 }),
    wood: pbr('wood', { tex: scaled(wood, 1, 1), roughness: 0.8 }),
    woodDark: pbr('woodDark', { tex: scaled(wood, 1), color: '#7a5a40', roughness: 0.8 }),
    roofTiles: pbr('roofTiles', { tex: scaled(tiles, 3), bump: scaled(tilesN, 3, 3, L), roughness: 0.75 }),
    corrugated: pbr('corrugated', { tex: scaled(corr, 2, 1), bump: scaled(corrN, 2, 1, L), metallic: 0.6, roughness: 0.45 }),
    corrBlue: pbr('corrBlue', { tex: scaled(corrBlue, 2, 1), bump: scaled(corrN, 2, 1, L), metallic: 0.45, roughness: 0.5 }),
    corrDark: pbr('corrDark', { tex: scaled(corrDark, 2, 1), bump: scaled(corrN, 2, 1, L), metallic: 0.5, roughness: 0.5 }),
    wallLight: pbr('wallLight', { tex: scaled(plaster, 2), color: '#ffffff', roughness: 0.9 }),
    woodWarm: pbr('woodWarm', { tex: scaled(wood, 1, 1), color: '#ffffff', roughness: 0.7 }),
    concrete: pbr('concrete', { tex: scaled(concrete, 2), roughness: 0.95 }),
    steel: pbr('steel', { color: '#5b6066', metallic: 0.9, roughness: 0.38 }),
    steelDark: pbr('steelDark', { color: '#3a3f44', metallic: 0.8, roughness: 0.5 }),
    anthracite: pbr('anthracite', { color: '#33373b', metallic: 0.3, roughness: 0.6 }),
    orange: pbr('orange', { color: '#e3802a', metallic: 0.1, roughness: 0.55 }),
    yellow: pbr('yellow', { color: '#e8b82a', metallic: 0.1, roughness: 0.5 }),
    red: pbr('red', { color: '#b8352d', roughness: 0.6 }),
    glass: pbr('glass', { color: '#9fc6d8', metallic: 0, roughness: 0.04, alpha: 0.32 }),
    window: pbr('window', { color: '#33424d', metallic: 0.2, roughness: 0.08 }),
    rope: pbr('rope', { color: '#b8a37a', roughness: 0.95 }),
    rock: pbr('rock', { color: '#9a978f', bump: scaled(rockN, 2, 2, L), roughness: 0.9 }),
    bark: pbr('bark', { color: '#6a5442', bump: scaled(barkN, 1, 2, L), roughness: 0.95 }),
    leaves: pbr('leaves', { color: '#ffffff', roughness: 0.8 }),
    dirtHeap: pbr('dirtHeap', { color: '#5c4129', roughness: 1 }),
    clayHeap: pbr('clayHeap', { color: '#9a5f38', roughness: 1 }),
    gravelHeap: pbr('gravelHeap', { color: '#8d8a84', bump: scaled(rockN, 6, 6, L), roughness: 1 }),
    lampOn: pbr('lampOn', { color: '#fff3d0', emissive: '#000000', roughness: 0.3 }),
    skin: pbr('skin', { color: '#d9a07e', roughness: 0.65 }),
    shirt: pbr('shirt', { color: '#7b2f2a', roughness: 0.9 }),
    vest: pbr('vest', { color: '#f08a24', roughness: 0.7 }),
    trousers: pbr('trousers', { color: '#2f4a6b', roughness: 0.92 }),
    boots: pbr('boots', { color: '#4a3424', roughness: 0.7 }),
    hair: pbr('hair', { color: '#3b2a1e', roughness: 0.85 }),
    eye: pbr('eye', { color: '#1a1a1a', roughness: 0.3 }),
    toolWood: pbr('toolWood', { tex: scaled(wood, 1), color: '#c79a6a', roughness: 0.7 }),
    toolMetal: pbr('toolMetal', { color: '#a8adb2', metallic: 0.95, roughness: 0.3 }),
    plasticRed: pbr('plasticRed', { color: '#d23a33', roughness: 0.4 }),
    plasticBlue: pbr('plasticBlue', { color: '#2a6fd6', roughness: 0.4 }),
    plasticGreen: pbr('plasticGreen', { color: '#3fa34a', roughness: 0.45 }),
    bucket: pbr('bucket', { color: '#8d969c', metallic: 0.85, roughness: 0.35 }),
  });
  cache.wallLight.emissiveColor = new BABYLON.Color3(0.16, 0.15, 0.13); cache.woodWarm.emissiveColor = new BABYLON.Color3(0.2, 0.13, 0.07);
  cache.window.emissiveColor = new BABYLON.Color3(0, 0, 0);
  // worn look for everything made of steel or painted metal (machines, frames, tools)
  for (const k of ['steel', 'steelDark', 'anthracite']) wear(cache[k], 'steel');
  for (const k of ['orange', 'yellow', 'red']) wear(cache[k], 'paint');
  for (const k of ['corrugated', 'corrBlue', 'corrDark']) wear(cache[k], 'paintLight');
  for (const k of ['bucket', 'toolMetal']) wear(cache[k], 'steelLight');
  return cache;
}

export function M() { return cache; }
