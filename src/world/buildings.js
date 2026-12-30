// "Minenbedarf" (shop), "Rohstoffankauf" (raw material buyer), save post and property boundary stones.
import { box, plane, mergeStatic, removeCaster } from '../render/geo.js';
import { M, pbr, canvasTexture, signLight } from '../render/materials.js';
import { paintSign } from '../render/textures.js';
import { buildTool, buildBucket, buildWheelbarrow } from '../render/models.js';
import { place, hasModel } from '../render/library.js';
import { LAYOUT } from './generator.js';
import { buildHall, HalleLive } from './halle.js';
import { doorSolid } from '../game/ladentuer.js';
import { buildShopDoors, buildShopFront, buildShopInside, PORCH_RAILS } from './laden.js';
import { PEG, PEG_Y, BUCKETS, BUCKET_Z, CAB, PODIUM, VACS, FURNITURE_SOLIDS, ISLE, ISLE_Z } from './ladenmoebel.js';
import { buildPit } from './annahme.js';
import { buildScale, SCALE_SOLIDS } from './waage.js';
import { TOOLS, CONTAINERS } from '../data/catalog.js';
import { wbox } from './hallteile.js';
import { buildBoard, BOARD_POS } from '../render/tafel.js';
import { buildTimes, TIMES_POS } from '../render/zeittafel.js';

const ROOTS = [];
function root(scene, name, x, y, z, rot) {
  const n = new BABYLON.TransformNode(name, scene); ROOTS.push(n);
  n.position.set(x, y, z); n.rotation.y = rot;
  return n;
}
// local (lx,lz) -> world (x,z) for a root node with rotation multiple of 90°
function toWorld(r, lx, lz) {
  const c = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y);
  return [r.position.x + lx * c + lz * s, r.position.z - lx * s + lz * c];
}
function aabb(r, x0, x1, z0, z1, top) {
  const a = toWorld(r, x0, z0), b = toWorld(r, x1, z1);
  return { minX: Math.min(a[0], b[0]), maxX: Math.max(a[0], b[0]), minZ: Math.min(a[1], b[1]), maxZ: Math.max(a[1], b[1]), maxY: r.position.y + top };
}
const HP = Math.PI / 2;
// Minenbedarf solids in local shop coordinates [x0, x1, z0, z1, top] (0.5.191: the shop can be walked into – open doorway 2.8 m wide, furniture is solid)
export const SHOP_DOOR_HALF = 1.4;
export const SHOP_SOLIDS = [
  [-6.3, 6.3, -4.8, -4.1, 5.5], ...FURNITURE_SOLIDS, // back wall; cabinet, barrows, platform, counter, bench, coal (ladenmoebel.js)
  [-6.3, -5.7, -4.8, 3.9, 5.5], [5.7, 6.3, -4.8, 3.9, 5.5],    // side walls
  [-6.3, -SHOP_DOOR_HALF, 3.1, 3.9, 5.5], [SHOP_DOOR_HALF, 6.3, 3.1, 3.9, 5.5],  // front wall left and right of the doorway
];
// Waren, die man im Laden anschauen und kaufen kann (Laden-Koordinaten x, y, z der Warenmitte; r = Zielradius)
// 0.5.290 (Julian: Vorschlag A): alle Werkzeuge hängen an der Wand oder liegen auf den Tischen, alle Behälter stehen im Laden; Fähigkeiten und Ausrüstung am Computer
export const PICK_UP = 0.82; // how far the grip of a pick is below its head
export const HANG = { back: ['spitzhacke_plus', 'spitzhacke', 'spaten', 'schaufel'], side: ['presslufthammer', 'bohrmaschine', 'bohrer_profi', 'bohrer_industrie', 'thermobohrer'], backX: (i) => -5.05 + i * 0.95, sideZ: (i) => -2.95 + i * 1.02, backY: 2.3, sideY: 2.55 };
// is this spot inside the shop? no grass grows through its floor (0.5.328; before, the tables in the middle kept it away)
export const inShop = (x, z, L = LAYOUT.shop) => { const c = Math.cos(L.rot), s = Math.sin(L.rot), dx = x - L.x, dz = z - L.z, a = dx * c - dz * s, b = dx * s + dz * c; return Math.abs(a) < 6.4 && b > -4.9 && b < 4.1; };
// [id, x, y, z, radius of the aim]: small tools on the board, buckets on the cabinet, vacuums on the platform (0.5.328)
export const SMALL_WARES = [...PEG.map(([id, x]) => [id, x, PEG_Y - 0.14, -4.1, 0.24]), ...BUCKETS.map(([id, x]) => [id, x, CAB.top + 0.17, BUCKET_Z, 0.27]), ...VACS.map(([id, z]) => [id, -5.2, PODIUM.top + 0.16, z, 0.5])];
export const BARROWS = [['schubkarre', 1.25], ['schubkarre_m', 0], ['schubkarre_g', -1.25]];
export const SHOP_WARES = [
  ...HANG.back.map((id, i) => ({ kind: 'tool', id, p: [HANG.backX(i), HANG.backY - 0.55, -4.1], r: 0.46 })), ...HANG.side.map((id, i) => ({ kind: 'tool', id, p: [-5.55, HANG.sideY - 0.7, HANG.sideZ(i)], r: 0.5 })),
  ...SMALL_WARES.map(([id, x, y, z, r]) => ({ kind: id.startsWith('eimer') ? 'container' : 'tool', id, p: [x, y, z], r })),
  ...BARROWS.map(([id, x]) => ({ kind: 'container', id, p: [x, 0.8, ISLE_Z + 0.1], r: 0.62 })),
  { kind: 'coal', id: 'kohlesack', p: [-2.55, 0.6, 2.5], r: 0.6 },
  { kind: 'toolup', id: 'bench', p: [-4.4, 1.25, 2.5], r: 0.55 },
];
export function shopWaresWorld(y0 = 0) {
  const L = LAYOUT.shop, c = Math.cos(L.rot), s = Math.sin(L.rot);
  return SHOP_WARES.map((w) => ({ kind: w.kind, id: w.id, r: w.r, x: L.x + w.p[0] * c + w.p[2] * s, y: y0 + w.p[1], z: L.z - w.p[0] * s + w.p[2] * c }));
}
export function shopSolidsWorld() {
  const L = LAYOUT.shop, r = { position: { x: L.x, y: 0, z: L.z }, rotation: { y: L.rot } };
  return SHOP_SOLIDS.map((q) => aabb(r, ...q));
}
function signMat(name, text, sub, bg, fg, subFg) {
  const t = canvasTexture(name + 'Tex', paintSign(text, 1024, 256, bg, fg, sub, subFg));
  const m = pbr(name, { tex: t, roughness: 0.4 });
  return signLight(m, t);
}

// boundary stones stand on the ground: all of them are one mesh, so the corners of a single stone are moved. ground(x, z) → height, near: only around these places
export function markStones(meshes, spots) {
  return (ground, near = null) => {
    const moved = []; spots.forEach((p, i) => { if (near && !near.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 0.5)) return; const g = ground(p.x, p.z), y = g < p.h - 0.05 ? g : p.h; if (Math.abs(y - p.y) > 0.01) { moved.push([i, y - p.y]); p.y = y; } });
    if (moved.length) for (const q of meshes) { const k = BABYLON.VertexBuffer.PositionKind, P = q.getVerticesData(k), n = P.length / spots.length; for (const [i, d] of moved) for (let j = i * n + 1; j < (i + 1) * n; j += 3) P[j] += d; q.setVerticesData(k, P, true); q.refreshBoundingInfo(); }
    return moved.length;
  };
}

export function buildWorldBuildings(scene, gen, lights) {
  let shopY = 0, wareMeshes = [], doors = null;
  const m = M();
  const colliders = [], interact = [];
  // Props (glTF models): placed on the terrain in a building's local frame; rot in multiples of 90°.
  // hw/hd = half width/depth of the footprint for a box collider (0 = no collider), top = collider height.
  const prop = (name, r, lx, lz, rot = 0, hw = 0, hd = 0, top = 1, dy = 0) => {
    if (!hasModel(name)) return null;
    const w = toWorld(r, lx, lz);
    const holder = new BABYLON.TransformNode('prop_' + name, scene); holder.parent = r;
    holder.position.set(lx, gen.height(w[0], w[1]) - r.position.y + dy, lz); holder.rotation.y = rot;
    const c = place(name, scene, { parent: holder });
    if (hw > 0) {
      const sw = Math.abs(Math.sin(rot)) > 0.5; const ax = sw ? hd : hw, az = sw ? hw : hd;
      colliders.push(aabb(r, lx - ax, lx + ax, lz - az, lz + az, top));
    }
    return c;
  };
  // backface culling off for materials used on prisms (safe for closed shapes)
  for (const k of ['plaster', 'corrBlue', 'corrugated', 'concrete']) m[k].backFaceCulling = false;

  // the save desk beside the entrance is gone (0.5.334); trees and rocks still keep clear of its place, so they stay where they were
  { const x = 28.6, z = 19.4; colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25, maxY: gen.height(x, z) + 1.4, gone: true }); }

  // ---------------- Minenbedarf (0.5.184: Werkstatt-Baumarkt, hell, Holz und Stahl, begehbar wirkender Innenraum hinter Glas) ----------------
  {
    const L = LAYOUT.shop, y = gen.height(L.x, L.z);
    const r = root(scene, 'shop', L.x, y, L.z, L.rot);
    // 0.5.241: gold-digger store (laden.js): front and inside; tables, counter and goods for sale follow below
    const strip = buildShopFront(scene, r, m), bulbs = buildShopInside(scene, r, m), { desk, tan } = bulbs.furniture; shopY = y;
    for (const [px, pz] of [[-6.0, 6.95], [6.0, 6.95], [-3.4, 6.95], [3.4, 6.95]]) colliders.push(aabb(r, px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 3));
    for (const q of PORCH_RAILS) { const c = aabb(r, ...q); c.added = true; colliders.push(c); } // (added: built later, trees do not know it)
    const goods = new BABYLON.TransformNode('shopGoods', scene); goods.parent = r;
    // goods: the real game models. lay: turned, then moved so that its middle is over (x, z) and its lowest point at y
    const calm = (obj) => { for (const q of obj.getChildMeshes(false)) removeCaster(q); /* inside the shop, behind glass: no shadow pass */ return obj; };
    const lay = (obj, x, y, z, rot = [0, 0, 0]) => { calm(obj); obj.parent = null; obj.position.set(0, 0, 0); obj.rotation.set(...rot); const bb = obj.getHierarchyBoundingVectors && obj.getHierarchyBoundingVectors(true), a = bb && bb.min, b = bb && bb.max; obj.parent = goods; if (a && b && isFinite(a.x) && isFinite(b.x)) obj.position.set(x - (a.x + b.x) / 2, y - a.y, z - (a.z + b.z) / 2); else obj.position.set(x, y, z); return obj; };
    const hang = (id, x, y, z, ry, up = false) => { const o = calm(buildTool(id, scene, 'disp')); o.parent = goods; o.position.set(x, y, z); o.rotation.set(up ? Math.PI : 0, ry, 0); };
    wbox('pegBoard', 3.75, 2.0, 0.06, r, [-3.85, 1.85, -4.22], tan, null, false); wbox('pegBoard', 0.06, 2.3, 5.4, r, [-5.715, 1.95, -0.92], tan, null, false);
    HANG.back.forEach((id, i) => { const x = HANG.backX(i), pick = id.startsWith('spitz'); hang(id, x, pick ? HANG.backY - PICK_UP : HANG.backY, -4.1, pick ? HP : 0, pick);
      for (const q of pick ? [-0.09, 0.09] : [0]) box('peg', pick ? 0.03 : 0.05, pick ? 0.03 : 0.05, 0.16, r, [x + q, HANG.backY + (pick ? -0.055 : 0.05), -4.13], m.steelDark, null, false); }); // (picks hang head up, the head rests on two pegs, 0.5.323)
    HANG.side.forEach((id, i) => { const z = HANG.sideZ(i); hang(id, -5.55, HANG.sideY, z, HP); box('peg', 0.2, 0.05, 0.05, r, [-5.62, HANG.sideY + 0.05, z], m.steelDark, null, false); });
    for (const [id, x] of PEG) { hang(id, x, PEG_Y, -4.13, 0); box('peg', 0.03, 0.03, 0.1, r, [x, PEG_Y + 0.075, -4.15], m.steelDark, null, false); }
    for (const [id, x] of BUCKETS) lay(buildBucket(scene, id === 'eimer_gross').root, x, CAB.top + 0.002, BUCKET_Z); for (const [id, z] of VACS) lay(buildTool(id, scene, 'disp'), -5.2, PODIUM.top + 0.002, z, [HP, HP - 0.12, 0]);
    BARROWS.forEach(([id, x], i) => { const b = buildWheelbarrow(scene, ['klein', 'mittel', 'gross'][i]); if (b.fill && b.fill.dispose) b.fill.dispose(); lay(b.root, x, ISLE.top, ISLE_Z + 0.04, [0, 0, 0]); }); // (without the hidden load: it hangs 45 cm lower and made the barrows float)
    // name and price of every good: one picture, one tag each
    { const T = [], tag = (id, pos, ry) => T.push([id, pos, ry]); const cols = 4, w = 340, hh = 112, all = [...TOOLS, ...CONTAINERS];
      HANG.back.forEach((id, i) => tag(id, [HANG.backX(i), HANG.backY + 0.3, -4.175], Math.PI)); HANG.side.forEach((id, i) => tag(id, [-5.672, HANG.sideY + 0.3, HANG.sideZ(i)], -HP));
      PEG.forEach(([id, x]) => tag(id, [x, PEG_Y + 0.24, -4.165], Math.PI)); BUCKETS.forEach(([id, x]) => tag(id, [x, 1.44, -4.165], Math.PI)); VACS.forEach(([id, z]) => tag(id, [-4.7, 0.36, z], -HP)); BARROWS.forEach(([id, x]) => tag(id, [x + 0.36, 0.66, ISLE.z1 - 0.02], Math.PI)); tag('kohlesack', [-2.55, 1.35, 3.02], 0);
      const rows = Math.ceil(T.length / cols), c = document.createElement('canvas'); c.width = cols * w; c.height = rows * hh; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
      T.forEach(([id], k) => { const it = all.find((q) => q.id === id), X = (k % cols) * w, Y = Math.floor(k / cols) * hh; g.fillStyle = '#efe6d2'; g.fillRect(X, Y, w, hh); g.strokeStyle = '#7a3a1c'; g.lineWidth = 6; g.strokeRect(X + 5, Y + 5, w - 10, hh - 10); g.fillStyle = '#3a2a1a'; g.font = '700 32px Inter, Arial, sans-serif'; g.fillText(it.name.de.replace('Elektrische ', '').replace('Verbesserte', 'Bessere').replace('Professioneller Bohrer', 'Profi-Bohrer').replace('Industrieller Bohrer', 'Industriebohrer').replace('Thermischer ', '').replace(' (2 Räder)', ''), X + w / 2, Y + 36, w - 30); g.fillStyle = '#9a3412'; g.font = '800 42px Inter, Arial, sans-serif'; g.fillText(it.price.toLocaleString('de-DE', { minimumFractionDigits: it.price % 1 ? 2 : 0 }) + ' €', X + w / 2, Y + 80, w - 30); });
      const tx = canvasTexture('shopTags', c), tm = pbr('shopTagsM', { tex: tx, roughness: 0.7 }); signLight(tm, tx);
      T.forEach(([id, pos, ry], k) => { const small = [...PEG, ...BUCKETS].some((q) => q[0] === id), q = plane('shopTag', small ? 0.42 : 0.7, small ? 0.138 : 0.23, goods, pos, tm, [0, ry, 0]), uv = q && q.getVerticesData && q.getVerticesData('uv'); if (!uv || !uv.length) return; const X = k % cols, Y = Math.floor(k / cols); for (let i = 0; i < uv.length; i += 2) { uv[i] = (X + uv[i]) / cols; uv[i + 1] = 1 - (Y + 1 - uv[i + 1]) / rows; } q.setVerticesData('uv', uv); }); }
    // every model brings its own copy of the materials: equal ones are shared and merged; the goods are only drawn near the shop (see wareMeshes)
    try { const seen = new Map(), before = new Set(scene.meshes);
      for (const q of goods.getChildMeshes(false)) { const k = q.material; if (!k || !k.albedoColor) continue; const x = k.albedoTexture, key = [k.name, k.albedoColor.toHexString && k.albedoColor.toHexString(), x && x.name, x && x.getSize && x.getSize().width, k.metallic, k.roughness].join('|'); if (seen.has(key)) q.material = seen.get(key); else seen.set(key, k); }
      mergeStatic([goods]); wareMeshes = [...scene.meshes.filter((q) => !before.has(q)), ...goods.getChildMeshes(false)]; if (goods.setParent) goods.setParent(null); } catch (e) { console.warn('goods not merged', e); }
    if (!prop('deko_sackstapel', r, -2.55, 2.5, 0.2, 0, 0, 1, 0.2)) box('coalSacks', 1.1, 0.5, 0.7, r, [-2.55, 0.46, 2.5], m.rope);
    plane('benchSign', 1.3, 0.32, r, [-4.4, 1.5, 2.88], signMat('benchSign', 'WERKBANK', 'Werkzeug verbessern', '#efe6d2', '#9a4b17', '#5a4a38'), [0, 0, 0]);
    // the counter with the computer stands in ladenmoebel.js; its screen
    plane('pcScreen', 0.72, 0.42, desk, [-0.2, 1.7, 0.051], signMat('pcScreen', 'COMPUTER', 'Fähigkeiten · Maschinen · Verkauf', '#123a2a', '#7dffb0', '#c8ffe0'), [0, 0, 0]);
    // outside display under the canopy
    if (!prop('deko_sackstapel', r, -4.2, 5.6, 0)) {
      box('pallet', 1.2, 0.15, 1.0, r, [-4.2, 0.2, 5.6], m.wood);
      for (let i = 0; i < 4; i++) { const s = BABYLON.MeshBuilder.CreateCapsule('sack', { height: 0.75, radius: 0.2 }, scene); s.parent = r; s.rotation.z = Math.PI / 2; s.position.set(-4.2, 0.45 + (i % 2) * 0.4, 5.6 + (i >> 1) * 0.0); s.material = m.rope; }
    }
    prop('deko_holzkiste', r, -5.6, 5.4, 0.0, 0.3, 0.2, 0.4);
    prop('deko_fass', r, -5.65, 6.2, 0, 0.3, 0.3, 0.9);
    prop('deko_werkbank', r, 2.6, 4.6, 0, 0.75, 0.33, 0.9);
    const pl = new BABYLON.PointLight('shopLight', BABYLON.Vector3.Zero(), scene); pl.parent = r; pl.position.set(0, 2.5, 6.4); pl.range = 18; pl.diffuse = new BABYLON.Color3(1, 0.93, 0.8);
    const pl2 = new BABYLON.PointLight('shopInLight', BABYLON.Vector3.Zero(), scene); pl2.parent = r; pl2.position.set(0, 3.6, 0.6); pl2.range = 12; pl2.diffuse = new BABYLON.Color3(1, 0.95, 0.85);
    lights.push({ light: pl, power: 12, mesh: strip }, { light: pl2, power: 9, day: 6, mesh: bulbs, always: true });
    for (const q of SHOP_SOLIDS) colliders.push(aabb(r, ...q));
    { doors = buildShopDoors(scene, { x: L.x, y, z: L.z, rot: L.rot }, m); const c = aabb(r, ...doorSolid); c.added = true; c.off = true; doors.solid = c; colliders.push(c); } // (0.5.342: shut from 24 to 6 o'clock)
    colliders.push(aabb(r, -4.85, -3.55, 5.05, 6.15, 1.2));
    { const b = toWorld(r, 2.6, 5.7); interact.push({ id: 'bank', x: b[0], z: b[1], r: 1.5 }); } // the bench on the veranda: rest until morning (0.5.286)
    const cw = toWorld(r, 3.9, 0.9); // at the computer on the counter (inside, on the customer side)
    interact.push({ id: 'shop', x: cw[0], z: cw[1], r: 1.7 });
  }

  // ---------------- Rohstoffankauf (0.5.184: Industriehalle, Stahlbau mit dunklen Paneelen, Oberlichtband, Sektionaltor, Silos) ----------------
  let scaleScreen = null, board = null, buyerY = 0, halle = null, blocks = (all) => all;
  {
    const L = LAYOUT.buyer, y = gen.height(L.x, L.z); buyerY = y;
    const r = root(scene, 'buyer', L.x, y, L.z, L.rot); const c0 = colliders.length;
    // 0.5.239: open hall (halle.js); the heaps in it grow with the sales
    const H = buildHall(scene, r, m, prop); buildPit(scene, r, m); // (hall, and the Annahme in front of it)
    for (const q of H.solids) colliders.push(aabb(r, ...q));
    const hr = { position: r.position.clone(), rotation: { y: L.rot } }; halle = new HalleLive(scene, y, (x0, x1, z0, z1, top) => aabb(hr, x0, x1, z0, z1, top)); colliders.push(...halle.cols);
    const scr = new BABYLON.DynamicTexture('scaleScreen', { width: 512, height: 256 }, scene, false);
    const scrMat = pbr('scaleScreenMat', { color: '#000000', roughness: 0.3 }); scrMat.emissiveTexture = scr; scrMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    buildScale(scene, r, m, scrMat); for (const q of SCALE_SOLIDS) colliders.push(aabb(r, ...q));
    scaleScreen = scr;
    // 0.5.236: prices and orders on a board next to the scale (the window at the counter is gone)
    board = buildBoard(scene, r, m.steelDark);
    for (const q of [-1, 1]) { const px = BOARD_POS.x + Math.cos(BOARD_POS.rot) * q * BOARD_POS.post, pz = BOARD_POS.z - Math.sin(BOARD_POS.rot) * q * BOARD_POS.post; colliders.push(aabb(r, px - 0.12, px + 0.12, pz - 0.12, pz + 0.12, 3.3)); }
    { const e = [-1, 1].map((q) => aabb(r, ...[0, 0].map(() => BOARD_POS.x + Math.cos(BOARD_POS.rot) * q * 1.85), ...[0, 0].map(() => BOARD_POS.z - Math.sin(BOARD_POS.rot) * q * 1.85), 3.3)); colliders.push({ seg: [e[0].minX, e[0].minZ, e[1].minX, e[1].minZ], r: 0.1, maxY: e[0].maxY }); } // the board itself (0.5.270)
    const pl = new BABYLON.PointLight('buyerLight', BABYLON.Vector3.Zero(), scene); pl.parent = r; pl.position.set(0, 4.1, 3.2); pl.range = 20; pl.diffuse = new BABYLON.Color3(1, 0.9, 0.75);
    lights.push({ light: pl, power: 24, day: 9, mesh: H.lamps, always: true });
    // trees, rocks and bushes were placed around the buildings as they stood before 0.5.236; they must not move when a building changes
    // (0.5.289: and not when the buildings move either: these are the places until 0.5.288)
    const was = (c, dz) => ({ ...c, minZ: c.minZ + dz, maxZ: c.maxZ + dz });
    blocks = (all) => [...all.slice(0, c0).filter((c) => !c.added).map((c) => was(c, -6)), ...[[7.0, 9.8, -3.0, -0.2], [7.0, 9.8, -6.6, -3.8], [-6.3, 6.3, -7.3, 7.3], [-10.6, -6.6, -6.4, 8.4], [6.5, 9.5, 3.3, 5.7], [0.45, 0.75, 10.25, 10.55], [5.8, 6.4, 6.0, 6.6], [6.45, 7.05, 5.7, 6.3], [5.8, 7.0, 8.2, 9.0], [-10.4, -6.8, 10.3, 10.9], [2.0, 5.2, 7.4, 10.6]].map((q) => was(aabb(r, ...q, 1), -14)), ...all.slice(c1).filter((c) => c.minX !== undefined).map((c) => was(c, -6))]; const c1 = colliders.length;
    interact.push({ id: 'buyer', x: LAYOUT.buyerScale.x, z: LAYOUT.buyerScale.z, r: 2.6 });
  }

  // ---------------- board with the best times beside the shop (0.5.283) ----------------
  let times = null;
  { const P = TIMES_POS, r = root(scene, 'zeittafel', P.x, gen.height(P.x, P.z), P.z, P.rot); times = buildTimes(scene, r, m.woodDark);
    const e = [-1, 1].map((q) => aabb(r, q * 1.85, q * 1.85, 0, 0, 3.3)); colliders.push({ seg: [e[0].minX, e[0].minZ, e[1].minX, e[1].minZ], r: 0.12, maxY: e[0].maxY, added: true });
    interact.push({ id: 'zeiten', x: P.x + Math.sin(P.rot) * 1.8, z: P.z + Math.cos(P.rot) * 1.8, r: 3 }); }

  // ---------------- Grenzsteine statt Zaun (0.5.183) ----------------
  let marks = () => {};
  {
    const P = LAYOUT.property;
    const stones = [], caps = [], spots = []; // 0.5.260: one mesh for all stones, one for all caps
    const put = (x, z) => { const h = gen.height(x, z); spots.push({ x, z, h, y: h }); const a = BABYLON.MeshBuilder.CreateBox('stone', { width: 0.26, height: 0.55, depth: 0.26 }, scene); a.position.set(x, h + 0.2, z); stones.push(a); const c = BABYLON.MeshBuilder.CreateBox('stoneCap', { width: 0.34, height: 0.08, depth: 0.34 }, scene); c.position.set(x, h + 0.51, z); caps.push(c); };
    const side = (ax, az, bx, bz) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 8)); for (let i = 0; i < n; i++) put(ax + (bx - ax) * i / n, az + (bz - az) * i / n); };
    side(P.x0, P.z0, P.x1, P.z0); side(P.x1, P.z0, P.x1, P.z1); side(P.x1, P.z1, P.x0, P.z1); side(P.x0, P.z1, P.x0, P.z0);
    { const a = BABYLON.Mesh.MergeMeshes(stones, true, true), c = BABYLON.Mesh.MergeMeshes(caps, true, true); a.name = 'stone'; a.material = m.concrete; c.name = 'stoneCap'; c.material = m.yellow;
      marks = markStones([a, c], spots); } // they sink when the ground below them is dug away (0.5.335)
  }

  // fewer draw calls: merge the many small static parts per material
  try {
    const keep = new Set(lights.map((l) => l.mesh).filter(Boolean));
    const st = mergeStatic(ROOTS, keep);
    console.info('buildings merged', st);
  } catch (e) { console.warn('merge failed', e); }
  const wares = shopWaresWorld(gen.height(LAYOUT.shop.x, LAYOUT.shop.z));
  return { colliders: colliders.filter((c) => !c.gone), natureBlocks: blocks(colliders), interact, marks, scaleScreen, board, times, buyerY, shopY, halle, wares, wareMeshes, doors };
}
