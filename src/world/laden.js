// 0.5.241: the mining supply shop as a gold-digger store (design 4): plank walls, false front with the sign above the porch roof, veranda.
// Front and inside are two separate parts, so the furnishing can change without touching the building. Coordinates of the shop's root (front
// looks to +z). Tables, counter, boards and goods for sale stay in buildings.js at their old places.
import { box, cyl, plane, addCaster } from '../render/geo.js';
import { DOOR } from '../game/ladentuer.js';
import { pbr, canvasTexture, signLight } from '../render/materials.js';
import { wbox } from './hallteile.js';
import { LAYOUT } from './generator.js';
import { buildFurniture, BARROW_TOPS } from './ladenmoebel.js';
const HP = Math.PI / 2, T = 1.6; // T: metres per picture of the planks
export { DOOR } from '../game/ladentuer.js';
export const PORCH = { x: 6.4, z0: -4.8, z1: 7.1, top: 0.15, inside: 0.21, rail: 6.95, gate: 3.4 };
// solid railings left and right of the steps [x0, x1, z0, z1, top]
export const PORCH_RAILS = [-1, 1].map((s) => [Math.min(s * 3.4, s * 6.0), Math.max(s * 3.4, s * 6.0), PORCH.rail - 0.05, PORCH.rail + 0.05, 1.15]);

let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
// weathered planks side by side (own drawing, no picture file)
export const planks = (base, vary, n) => canvas(512, 512, (g) => { for (let i = 0; i < n; i++) { const k = (rnd() - 0.5) * vary, w = 512 / n, x = i * w; g.fillStyle = `rgb(${base.map((v) => Math.max(0, Math.min(255, v + k)) | 0).join()})`; g.fillRect(x, 0, w + 1, 512);
  for (let q = 0; q < 26; q++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,230,190' : '30,15,5'},${0.03 + rnd() * 0.05})`; g.fillRect(x + rnd() * w, 0, 1 + rnd() * 3, 512); }
  for (let q = 0; q < 2; q++) if (rnd() > 0.5) { g.fillStyle = 'rgba(40,20,8,0.35)'; g.beginPath(); g.ellipse(x + 20 + rnd() * (w - 40), rnd() * 512, 4, 9, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(15,8,3,0.75)'; g.fillRect(x, 0, 3, 512); } });
const signMat = (name, c) => { const t = canvasTexture(name, c); return signLight(pbr(name + 'M', { tex: t, roughness: 0.8 }), t); };
// once per scene: the world behind the main menu has its own; its materials are gone after „New game“ and nothing would be drawn with them (0.5.311)
let mats = null, owner = null;
const P = (scene) => { if (mats && owner === scene) return mats; owner = scene; return (mats = { wall: pbr('shopPlank', { tex: canvasTexture('shopPlankT', planks([146, 116, 86], 40, 5)), roughness: 0.9 }), pale: pbr('shopPale', { tex: canvasTexture('shopPaleT', planks([206, 184, 152], 26, 5)), roughness: 0.9 }), floor: pbr('shopFloor', { tex: canvasTexture('shopFloorT', planks([142, 102, 68], 26, 5)), roughness: 0.65 }), red: pbr('shopRed', { color: '#7e2d22', roughness: 0.8 }), ceil: pbr('shopCeil', { color: '#e9e6de', roughness: 0.9 }) }); };

// returns the lamps (one mesh) of the veranda
export function buildShopFront(scene, r, m) {
  const p = P(scene), W = (w, h, d, pos) => wbox('shopWall', w, h, d, r, pos, p.wall, null, true, T);
  wbox('shopBase', 12.8, 1.4, 11.9, r, [0, -0.55, 1.15], p.wall, null, true, T);
  W(12, 4.2, 0.16, [0, 2.25, -4.42]); for (const s of [-1, 1]) W(0.16, 4.2, 7.95, [s * 5.91, 2.25, -0.48]);
  box('shopRoof', 12.4, 0.2, 7.9, r, [0, 4.5, -0.65], m.steelDark); cyl('shopPipe', 0.2, 0.2, 1.7, r, [4.3, 5.3, -2.8], m.steelDark, null, 12); cyl('shopPipeHat', 0.06, 0.42, 0.18, r, [4.3, 6.2, -2.8], m.steelDark, null, 12);
  // front with door opening and two windows; everything above 3.7 m belongs to the false front
  W(12, 0.78, 0.2, [0, 3.31, 3.5]); for (const s of [-1, 1]) { W(0.5, 2.77, 0.2, [s * 5.75, 1.535, 3.5]); W(3.8, 0.57, 0.2, [s * 3.6, 0.435, 3.5]); box('shopGlass', 3.8, 2.2, 0.04, r, [s * 3.6, 1.8, 3.5], m.glass, null, false);
    for (let k = 0; k <= 4; k++) box('shopMullion', 0.08, 2.24, 0.14, r, [s * 3.6 - 1.9 + k * 0.95, 1.8, 3.53], p.red, null, false); for (const y of [0.74, 1.8, 2.88]) box('shopTransom', 3.88, 0.08, 0.15, r, [s * 3.6, y, 3.53], p.red, null, false); box('shopSill', 4.0, 0.06, 0.26, r, [s * 3.6, 0.7, 3.62], p.red); box('shopJamb', 0.32, 2.75, 0.3, r, [s * 1.6, 1.52, 3.54], p.red); }
  box('shopLintel', 3.6, 0.2, 0.32, r, [0, 2.96, 3.55], p.red); box('shopThreshold', 2.9, 0.06, 0.5, r, [0, 0.17, 3.5], m.steelDark, null, false);
  W(12.4, 2.6, 0.2, [0, 5.0, 3.5]); W(6.6, 0.88, 0.2, [0, 6.74, 3.5]); box('shopCornice', 12.8, 0.22, 0.5, r, [0, 6.32, 3.52], p.red); box('shopCornice', 7.0, 0.22, 0.5, r, [0, 7.2, 3.52], p.red);
  for (const x of [-6.0, -3.2, 3.2, 6.0]) box('shopBracket', 0.16, 0.4, 0.34, r, [x, 6.03, 3.72], p.red); for (const x of [-4.5, 4.5]) box('shopStrut', 0.12, 0.12, 2.6, r, [x, 5.35, 2.45], p.wall, [0.75, 0, 0]);
  box('shopSignBox', 9.0, 1.5, 0.1, r, [0, 5.0, 3.66], p.red); plane('sign', 8.8, 1.36, r, [0, 5.0, 3.72], signMat('shopSign', canvas(2048, 316, (g, w, h) => { g.fillStyle = '#6e2419'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0b860'; g.lineWidth = h * 0.035; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Rockwell", "Courier New", Georgia, serif'; g.fillStyle = '#f3d58a'; g.font = `800 ${h * 0.46}px ${F}`; g.fillText('MINENBEDARF', w / 2, h * 0.41, w * 0.9); g.fillStyle = '#f0e2c0'; g.font = `700 ${h * 0.23}px ${F}`; g.fillText('Werkzeug · Technik · Ausrüstung', w / 2, h * 0.79, w * 0.88); })), [0, Math.PI, 0]);
  // veranda
  wbox('shopCanopy', 12.8, 0.1, 3.7, r, [0, 3.2, 5.4], m.corrugated, [0.09, 0, 0], true, T); wbox('shopCeiling', 12.7, 0.04, 3.6, r, [0, 3.13, 5.4], p.wall, [0.09, 0, 0], false, T); /* boards under the metal roof: its ribs flickered right above the start (0.5.273) */ box('shopBeam', 12.6, 0.2, 0.16, r, [0, 2.9, PORCH.rail], p.red);
  for (const x of [-6.0, -3.4, 3.4, 6.0]) { box('shopPost', 0.2, 2.75, 0.2, r, [x, 1.5, PORCH.rail], p.wall); box('shopFoot', 0.34, 0.12, 0.34, r, [x, 0.21, PORCH.rail], p.red, null, false); box('shopRafter', 0.12, 0.16, 3.5, r, [x, 3.06, 5.3], p.wall, [0.09, 0, 0], false); for (const s of [-1, 1]) if (Math.abs(x + s * 0.4) < 6.2) box('shopKnee', 0.7, 0.1, 0.1, r, [x + s * 0.28, 2.6, PORCH.rail], p.red, [0, 0, s * 0.8]); }
  for (const s of [-1, 1]) { for (const y of [0.4, 1.07]) box('shopRail', 2.5, 0.08, 0.08, r, [s * 4.7, y, PORCH.rail], p.red); for (let i = 0; i < 9; i++) box('shopBar', 0.05, 0.68, 0.05, r, [s * 4.7 - 1.12 + i * 0.28, 0.73, PORCH.rail], p.red, null, false); }
  // wagon wheel leaning at the wall
  { const n = new BABYLON.TransformNode('shopWheel', scene); n.parent = r; n.position.set(-4.6, 0.66, 3.86); /* (0.5.342: beside the open door, before: behind it) */ n.rotation.set(-0.2, 0, 0); const K = (q) => { q.parent = n; q.material = p.wall; q.receiveShadows = true; q.isPickable = false; }; K(BABYLON.MeshBuilder.CreateTorus('shopTyre', { diameter: 0.94, thickness: 0.09, tessellation: 28 }, scene)); n.getChildMeshes().forEach((q) => { q.rotation.x = HP; }); cyl('shopHub', 0.2, 0.2, 0.18, n, [0, 0, 0], p.wall, [HP, 0, 0], 12); for (let i = 0; i < 5; i++) box('shopSpoke', 0.88, 0.05, 0.05, n, [0, 0, 0], p.wall, [0, 0, i * Math.PI / 5], false); }
  // lanterns
  const L = []; for (const x of [-4.7, -1.9, 1.9, 4.7]) { L.push(cyl('shopLantern', 0.2, 0.26, 0.32, r, [x, 2.42, 6.4], m.lampOn, null, 8, false)); cyl('shopLanternTop', 0.03, 0.36, 0.14, r, [x, 2.65, 6.4], m.steelDark, null, 8, false); cyl('shopLanternFoot', 0.3, 0.3, 0.04, r, [x, 2.25, 6.4], m.steelDark, null, 8, false); cyl('shopHook', 0.02, 0.02, 0.4, r, [x, 2.86, 6.4], m.steelDark, null, 6, false); }
  return BABYLON.Mesh.MergeMeshes(L, true, true) || L[0];
}

// two sliding doors on a rail in front of the wall (0.5.342): planks below, glass above, a sign that only shows while they are shut. Not merged with the
// building: root of their own at the place of the shop. set(side, x) moves a leaf, note(on) shows the sign
export function buildShopDoors(scene, at, m) {
  const p = P(scene), r = new BABYLON.TransformNode('shopDoors', scene); r.position.set(at.x, at.y, at.z); r.rotation.y = at.rot;
  const z = 3.81, y0 = 0.23, H = 2.68, w = DOOR.leaf, leaves = [];
  for (const s of [-1, 1]) {
    const n = new BABYLON.TransformNode('shopDoor', scene); n.parent = r; n.position.set(s * DOOR.open, 0, z);
    const B = (W, h, x, y, d = 0.07, mt = p.red, dz = 0, rot = null) => box('shopDoorPart', W, h, d, n, [x, y, dz], mt, rot);
    wbox('shopDoorPlank', w - 0.1, 1.0, 0.04, n, [0, y0 + 0.6, 0], p.wall, null, true, T);
    for (const x of [-1, 1]) B(0.13, H, x * (w / 2 - 0.065), y0 + H / 2); for (const y of [0.07, 1.14, H - 0.07]) B(w - 0.26, 0.14, 0, y0 + y);
    B(1.36, 0.09, 0, y0 + 0.605, 0.03, p.red, 0.03, [0, 0, s * 0.62]); B(0.05, 1.33, 0, y0 + 1.875, 0.05); B(w - 0.26, 0.05, 0, y0 + 1.875, 0.05);
    box('shopDoorGlass', w - 0.26, 1.33, 0.015, n, [0, y0 + 1.875, 0], m.glass, null, false);
    for (const x of [-0.5, 0.5]) { box('shopDoorHang', 0.07, 0.3, 0.02, n, [x, y0 + H - 0.02, 0.045], m.steelDark, null, false); cyl('shopDoorRoll', 0.13, 0.13, 0.03, n, [x, 3.02, 0.03], m.steelDark, [HP, 0, 0], 14, false); }
    cyl('shopDoorGrip', 0.03, 0.03, 0.36, n, [-s * (w / 2 - 0.065), y0 + 1.05, 0.075], m.steelDark, null, 8, false);
    leaves.push(n);
  }
  box('shopDoorRail', 6.1, 0.06, 0.03, r, [0, 2.955, z + 0.03], m.steelDark, null, false); box('shopDoorSlot', 6.1, 0.03, 0.09, r, [0, 0.185, z], m.steelDark, null, false);
  const c = canvas(640, 280, (g, W, h) => { g.fillStyle = '#efe2c4'; g.fillRect(0, 0, W, h); g.strokeStyle = '#6e2419'; g.lineWidth = 12; g.strokeRect(12, 12, W - 24, h - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Rockwell", Georgia, serif'; g.fillStyle = '#6e2419'; g.font = `800 82px ${F}`; g.fillText('GESCHLOSSEN', W / 2, 108, W * 0.88); g.fillStyle = '#4a3326'; g.font = `700 50px ${F}`; g.fillText('Wir öffnen um 6 Uhr', W / 2, 200, W * 0.86); });
  const note = plane('shopDoorNote', 0.8, 0.35, leaves[0], [0, y0 + 1.86, 0.045], signMat('shopDoorNote', c), [0, Math.PI, 0]); note.isVisible = false;
  // few draw calls: the parts of a leaf that share a material become one
  for (const n of leaves) { const G = new Map(); for (const q of n.getChildMeshes(false)) if (q !== note) { const L = G.get(q.material); if (L) L.push(q); else G.set(q.material, [q]); }
    for (const L of G.values()) if (L.length > 1) { for (const q of L) { q.parent = null; q.computeWorldMatrix(true); } const u = BABYLON.Mesh.MergeMeshes(L, true, true); if (u) { u.parent = n; u.receiveShadows = true; u.isPickable = false; if (L[0].material !== m.steelDark) addCaster(u); } } }
  return { root: r, set(side, x) { leaves[side < 0 ? 0 : 1].position.x = x; }, note(on) { note.isVisible = on; } };
}

// walls, floor, shelves and lamps inside; returns the lamps (one mesh)
export function buildShopInside(scene, r, m) {
  const p = P(scene), I = (w, h, d, pos) => wbox('shopIn', w, h, d, r, pos, p.pale, null, false, T);
  wbox('shopFloor', 11.6, 0.06, 7.8, r, [0, 0.18, -0.5], p.floor, null, true, T); I(11.6, 4.1, 0.08, [0, 2.25, -4.3]); for (const s of [-1, 1]) I(0.08, 4.1, 7.8, [s * 5.8, 2.25, -0.45]); I(11.6, 1.3, 0.06, [0, 3.6, 3.37]);
  box('shopCeiling', 11.6, 0.06, 7.8, r, [0, 4.3, -0.5], p.ceil); for (let i = 0; i < 5; i++) box('shopJoist', 11.6, 0.2, 0.16, r, [0, 4.18, -3.7 + i * 1.6], m.woodWarm, null, false);
  box('shopMat', 1.8, 0.02, 0.9, r, [0, 0.222, 2.7], m.anthracite, null, false); box('shopRug', 2.3, 0.012, 1.5, r, [0, 0.217, 1.35], p.red, null, false); for (const s of [-1, 1]) { box('shopRug', 0.05, 0.014, 1.34, r, [s * 1.04, 0.218, 1.35], m.yellow, null, false); box('shopRug', 2.13, 0.014, 0.05, r, [0, 0.218, 1.35 + s * 0.65], m.yellow, null, false); }
  const sm = m.steelDark, furniture = buildFurniture(scene, r, m, p, planks);
  // names above the shelves (one picture, one row each)
  const N = ['WERKZEUG', 'EIMER UND KLEINES', 'SCHUBKARREN', 'ELEKTROWERKZEUG', 'COMPUTER UND KASSE'], sg = signMat('shopRows', canvas(640, 450, (g, w) => { g.fillStyle = '#6e2419'; g.fillRect(0, 0, w, 450); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4e9d2'; g.font = '800 48px "Rockwell", Georgia, serif'; N.forEach((t, i) => g.fillText(t, w / 2, i * 90 + 47, w * 0.9)); }));
  [[-3.8, 3.4, -4.22, 0], [0, 3.4, -4.22, 0], [0, 3.3, -0.55, 0], [-5.72, 3.55, -0.9, 1], [5.72, 3.55, 1.1, -1]].forEach(([x, y, z, side], i) => { box('shelfSignBox', side ? 0.05 : 2.7, 0.46, side ? 2.7 : 0.05, r, [x, y, z], sm, null, false); if (i === 2) for (const k of [-1.1, 1.1]) cyl('shopCord', 0.02, 0.02, 0.8, r, [k, y + 0.6, z], sm, null, 6, false); for (const back of i === 2 ? [0, 1] : [0]) { const q = plane('shelfSign', 2.6, 0.366, r, [x + side * 0.04, y, z + (side ? 0 : back ? -0.04 : 0.04)], sg, [0, side ? -side * HP : back ? 0 : Math.PI, 0]), uv = q && q.getVerticesData && q.getVerticesData('uv'); if (uv && uv.length) { for (let k = 1; k < uv.length; k += 2) uv[k] = 1 - (i + 1 - uv[k]) / N.length; q.setVerticesData('uv', uv); } } });
  const L = []; for (const [x, z] of [[-3.2, -0.6], [0, 1.0], [3.7, -1.6], [3.7, 0.9], [-3.6, 1.9]]) { cyl('shopCord', 0.015, 0.015, 1.0, r, [x, 3.7, z], sm, null, 6, false); cyl('shopShade', 0.1, 0.56, 0.24, r, [x, 3.1, z], p.red, null, 24, false); L.push(cyl('shopBulb', 0.42, 0.42, 0.03, r, [x, 2.99, z], m.lampOn, null, 20, false)); }
  const bulbs = BABYLON.Mesh.MergeMeshes(L, true, true) || L[0]; bulbs.furniture = furniture; return bulbs;
}

// walkable slabs: veranda and shop floor (they stand 15 and 21 cm above the ground; before, one sank into them)
let floors = null;
export function shopFloors(y0) {
  if (floors && floors.y0 === y0) return floors; const L = LAYOUT.shop, c = Math.cos(L.rot), s = Math.sin(L.rot), F = (z0, z1, hx, y) => { const z = (z0 + z1) / 2; return { x: L.x + z * s, y: y0 + y, z: L.z + z * c, yaw: L.rot, half: hx, halfZ: (z1 - z0) / 2 }; };
  floors = [F(PORCH.z0, PORCH.z1, PORCH.x, PORCH.top), F(-4.4, 3.4, 5.8, PORCH.inside), ...BARROW_TOPS.map(([x0, x1, z0, z1, y]) => { const f = F(z0, z1, (x1 - x0) / 2, y), x = (x0 + x1) / 2; f.x += x * c; f.z -= x * s; return f; })]; floors.y0 = y0; return floors;
}
export const nearShopFloor = (x, z) => Math.hypot(x - LAYOUT.shop.x, z - LAYOUT.shop.z) < 12;
