// "Minenbedarf" (shop), "Rohstoffankauf" (raw material buyer), save post and property boundary stones.
import { box, cyl, sphere, prism, plane, blob, mergeStatic, removeCaster } from '../render/geo.js';
import { M, pbr, canvasTexture } from '../render/materials.js';
import { paintSign } from '../render/textures.js';
import { buildTool, buildPlaceable, buildWheelbarrow } from '../render/models.js';
import { place, hasModel } from '../render/library.js';
import { LAYOUT } from './generator.js';
import { SKILLS } from '../data/catalog.js';
import { buildBoard, BOARD_POS } from '../render/tafel.js';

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
// Minenbedarf solids in local shop coordinates [x0, x1, z0, z1, top] (0.5.191: the shop can be walked into – open doorway 2.8 m wide, furniture is solid)
export const SHOP_DOOR_HALF = 1.4;
export const SHOP_SOLIDS = [
  [-6.3, 6.3, -4.8, -3.65, 5.5],            // back wall with the shelf wall in front of it
  [-6.3, -5.7, -4.8, 3.9, 5.5], [5.7, 6.3, -4.8, 3.9, 5.5],    // side walls
  [-6.3, -SHOP_DOOR_HALF, 3.1, 3.9, 5.5], [SHOP_DOOR_HALF, 6.3, 3.1, 3.9, 5.5],  // front wall left and right of the doorway
  [-4.3, -2.1, -1.1, -0.1, 1.3], [-1.3, 0.9, -1.1, -0.1, 1.3],  // display tables
  [2.25, 4.95, -2.6, -0.6, 2.2],            // podium
  [2.15, 5.45, 1.15, 2.05, 1.5],            // counter
  [-5.35, -4.45, -3.5, -2.0, 1.0],          // wheelbarrow
  [-5.2, -3.6, 2.1, 2.9, 1.2],              // Werkbank (Werkzeug-Upgrades)
];
const SKILL_ROWS = [2.45, 2.12, 1.79, 1.46, 1.13];
// Waren, die man im Laden anschauen und kaufen kann (Laden-Koordinaten x, y, z der Warenmitte; r = Zielradius)
export const SHOP_WARES = [
  { kind: 'tool', id: 'spaten', p: [-2.3, 1.12, -0.6], r: 0.5 }, { kind: 'tool', id: 'schaufel', p: [-2.3, 1.12, -0.9], r: 0.5 }, { kind: 'tool', id: 'spitzhacke', p: [-2.3, 1.12, -0.3], r: 0.5 },
  { kind: 'tool', id: 'presslufthammer', p: [-3.2, 1.12, -0.45], r: 0.45 }, { kind: 'tool', id: 'bohrmaschine', p: [-3.2, 1.12, -0.15], r: 0.45 },
  { kind: 'item', id: 'generator', p: [-0.8, 1.3, -0.6], r: 0.6 }, { kind: 'item', id: 'akku', p: [0.35, 1.3, -0.6], r: 0.5 },
  { kind: 'item', id: 'sortierer2', p: [3.6, 1.0, -1.6], r: 0.9 },
  { kind: 'container', id: 'schubkarre', p: [-4.9, 0.8, -2.7], r: 0.8 },
  // 0.5.192: Fähigkeiten-Tafel an der linken Wand (2 Spalten × 5 Zeilen), Ausrüstungs-Tafel an der rechten Wand, Werkbank vorn links
  ...SKILLS.map((sk, i) => ({ kind: 'skill', id: sk.id, p: [-5.6, SKILL_ROWS[i % 5], i < 5 ? 0.8 : -0.8], r: 0.15 })),
  { kind: 'gear', id: 'lamp', p: [5.6, 1.9, 0.3], r: 0.16 }, { kind: 'gear', id: 'property', p: [5.6, 1.55, 0.3], r: 0.16 }, { kind: 'gear', id: 'cooling', p: [5.6, 1.2, 0.3], r: 0.16 },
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
  m.emissiveTexture = t; m.emissiveColor = new BABYLON.Color3(0.35, 0.35, 0.35);
  return m;
}
function windowUnit(p, x, y, z, ry, w = 1.1, h = 1.2) {
  const m = M();
  const n = new BABYLON.TransformNode('win', p.getScene()); n.parent = p; n.position.set(x, y, z); n.rotation.y = ry;
  box('wf', w, h, 0.1, n, [0, 0, 0], m.wood);
  box('wg', w - 0.16, h - 0.16, 0.04, n, [0, 0, 0.04], m.window, null, false);
  box('wm1', 0.05, h - 0.12, 0.06, n, [0, 0, 0.06], m.wood, null, false);
  box('wm2', w - 0.12, 0.05, 0.06, n, [0, 0.05, 0.06], m.wood, null, false);
  box('ws', w + 0.2, 0.06, 0.22, n, [0, -h / 2 - 0.03, 0.08], m.concrete, null, false);
  return n;
}

export function buildWorldBuildings(scene, gen, lights) {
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

  // ---------------- Speicherpult am Eingang des Minenbedarfs (ersetzt das Wohnhaus, 0.5.183) ----------------
  {
    const S = LAYOUT.savePost, y = gen.height(S.x, S.z);
    const r = root(scene, 'savePost', S.x, y, S.z, 0);
    cyl('savePole', 0.07, 0.07, 1.1, r, [0, 0.55, 0], m.steelDark);
    box('saveBox', 0.5, 0.42, 0.3, r, [0, 1.25, 0], m.steelDark, [0.25, 0, 0]);
    plane('saveSign', 0.46, 0.22, r, [-0.16, 1.27, 0], signMat('saveSignMat', 'SPEICHERN', 'E', '#e8c35a', '#23303b'), [0.25, Math.PI / 2, 0]);
    box('saveBase', 0.5, 0.1, 0.5, r, [0, 0.03, 0], m.concrete);
    colliders.push(aabb(r, -0.25, 0.25, -0.25, 0.25, 1.4));
    interact.push({ id: 'save', x: S.x - 0.9, z: S.z, r: 1.9 });
  }

  // ---------------- Minenbedarf (0.5.184: Werkstatt-Baumarkt, hell, Holz und Stahl, begehbar wirkender Innenraum hinter Glas) ----------------
  {
    const L = LAYOUT.shop, y = gen.height(L.x, L.z);
    const r = root(scene, 'shop', L.x, y, L.z, L.rot);
    const mk = (x, z) => ({ x, z });
    box('plinth', 12.8, 1.4, 11.9, r, [0, -0.55, 1.15], m.concrete);
    box('floor', 11.5, 0.06, 7.7, r, [0, 0.18, -0.55], m.concrete);
    // shell: back and side walls, roof, ceiling
    box('wallBack', 12, 4.2, 0.25, r, [0, 2.25, -4.375], m.wallLight);
    for (const sx of [-1, 1]) box('wallSide', 0.25, 4.2, 8.0, r, [sx * 5.875, 2.25, -0.5], m.wallLight);
    box('ceiling', 11.6, 0.06, 7.7, r, [0, 4.3, -0.55], m.wallLight);
    box('roof', 12.8, 0.3, 9.4, r, [0, 4.5, -0.4], m.steelDark);
    box('roofEdge', 12.8, 0.4, 0.12, r, [0, 4.4, 4.36], m.woodWarm);
    // front: top band, piers, sill walls, glass, mullions, entrance
    box('frontBand', 12, 1.5, 0.25, r, [0, 3.6, 3.5], m.wallLight);
    for (const sx of [-1, 1]) {
      box('pier', 0.5, 2.7, 0.25, r, [sx * 5.75, 1.5, 3.5], m.wallLight);
      box('pierWood', 0.46, 2.7, 0.06, r, [sx * 5.75, 1.5, 3.66], m.woodWarm);
      box('sill', 3.8, 0.5, 0.25, r, [sx * 3.6, 0.4, 3.5], m.wallLight);
      box('glass', 3.8, 2.2, 0.04, r, [sx * 3.6, 1.75, 3.5], m.glass, null, false);
      for (let k = 0; k <= 4; k++) box('mullion', 0.06, 2.2, 0.08, r, [sx * 3.6 - 1.9 + k * 0.95, 1.75, 3.52], m.anthracite, null, false);
      box('transom', 3.8, 0.05, 0.08, r, [sx * 3.6, 2.2, 3.52], m.anthracite, null, false);
      box('railTop', 3.8, 0.08, 0.1, r, [sx * 3.6, 2.81, 3.52], m.anthracite, null, false);
      box('portalPost', 0.35, 2.7, 0.3, r, [sx * 1.6, 1.5, 3.56], m.woodWarm);
    }
    // open doorway (0.5.191): floor threshold and a doormat instead of the glass door
    box('threshold', 2.9, 0.07, 0.6, r, [0, 0.17, 3.5], m.concrete, null, false);
    box('doormat', 1.8, 0.02, 0.9, r, [0, 0.23, 2.7], m.anthracite, null, false);
    box('doorTop', 3.0, 0.1, 0.1, r, [0, 2.72, 3.53], m.anthracite, null, false);
    box('lintel', 3.6, 0.16, 0.3, r, [0, 2.78, 3.56], m.woodWarm);
    // sign: wooden board with the name
    box('signBoard', 9.0, 1.15, 0.1, r, [0, 3.62, 3.68], m.woodWarm);
    plane('sign', 8.4, 0.95, r, [0, 3.62, 3.74], signMat('shopSign', 'MINENBEDARF', 'Werkzeug · Technik · Ausrüstung', '#efe6d2', '#9a4b17', '#5a4a38'), [0, Math.PI, 0]);
    // canopy over the entrance: timber beams on posts, steel roof
    box('canopy', 12.8, 0.16, 3.4, r, [0, 3.0, 5.45], m.steelDark);
    box('canopyEdge', 12.8, 0.3, 0.1, r, [0, 3.0, 7.17], m.anthracite);
    for (const bx of [-5.4, -1.8, 1.8, 5.4]) box('beam', 0.18, 0.28, 3.4, r, [bx, 2.84, 5.45], m.woodWarm);
    const posts = [[-6.0, 6.95], [6.0, 6.95], [-3.4, 6.95], [3.4, 6.95]];
    for (const [px, pz] of posts) { box('post', 0.22, 2.85, 0.22, r, [px, 1.55, pz], m.woodWarm); colliders.push(aabb(r, px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 3)); }
    const strip = box('canopyLight', 10, 0.04, 0.2, r, [0, 2.74, 6.6], m.lampOn, null, false);
    // roof equipment: air handler and three solar panels
    box('hvac', 2.2, 0.9, 1.6, r, [3.6, 5.1, -2.6], m.steel);
    for (let i = 0; i < 3; i++) box('solar', 1.7, 0.05, 1.1, r, [-4.2 + i * 1.9, 4.85, -2.0], m.anthracite, [0.3, 0, 0]);
    // interior (visible through the glass): shelf wall with goods, display tables, counter, ceiling lights
    const goodsMats = [m.orange, m.yellow, m.plasticBlue, m.red, m.plasticGreen];
    for (let i = -1; i <= 1; i++) {
      const sx = i * 3.8;
      box('shelfFrameL', 0.06, 2.5, 0.5, r, [sx - 1.7, 1.45, -3.95], m.steel, null, false); box('shelfFrameR', 0.06, 2.5, 0.5, r, [sx + 1.7, 1.45, -3.95], m.steel, null, false);
      for (let j = 0; j < 4; j++) {
        box('shelfBoard', 3.4, 0.05, 0.5, r, [sx, 0.6 + j * 0.62, -3.95], m.woodWarm, null, false);
        for (let k = 0; k < 3; k++) {
          const gx = sx - 1.0 + k * 1.0, gb = 0.625 + j * 0.62, kind = (i * 2 + j + k * 3 + 9) % 5;
          if (kind === 1) { cyl('bucket', 0.36, 0.3, 0.4, r, [gx, gb + 0.2, -3.95], goodsMats[(i + j + k) % 5], null, 14, false); cyl('bucketRim', 0.38, 0.38, 0.03, r, [gx, gb + 0.4, -3.95], m.steel, null, 14, false); }
          else if (kind === 2) { cyl('cableRoll', 0.5, 0.5, 0.26, r, [gx, gb + 0.25, -3.95], m.orange, [Math.PI / 2, 0, 0], 16, false); cyl('cableHub', 0.2, 0.2, 0.3, r, [gx, gb + 0.25, -3.95], m.steelDark, [Math.PI / 2, 0, 0], 10, false); }
          else if (kind === 3) { for (let h = 0; h < 3; h++) sphere('helmet', 0.27, r, [gx - 0.3 + h * 0.3, gb + 0.12, -3.95], m.yellow, 10, false); }
          else if (kind === 4) { for (const [px, py] of [[-0.12, 0.06], [0.12, 0.06], [0, 0.23]]) cyl('pipe', 0.11, 0.11, 0.8, r, [gx + px, gb + py, -3.95], m.steel, [0, 0, Math.PI / 2], 10, false); }
          else box('goods', 0.7, 0.4, 0.4, r, [gx, gb + 0.2, -3.95], goodsMats[(i + j + k + 6) % 5], null, false);
        }
      }
    }
    for (const tx of [-3.2, -0.2]) { box('table', 2.2, 0.08, 1.0, r, [tx, 0.95, -0.6], m.woodWarm, null, false); box('tableLeg', 2.0, 0.76, 0.8, r, [tx, 0.55, -0.6], m.steelDark, null, false); }
    // display pieces: the real game models (0.5.189)
    const show = (obj, x, y, z, ry = 0, sc = 1, rx = 0) => { for (const q of obj.getChildMeshes(false)) removeCaster(q); /* inside the shop, behind glass: no shadow pass */ obj.parent = r; obj.position.set(x, y, z); obj.rotation.set(rx, ry, 0); obj.scaling.setAll(sc); return obj; };
    ['spaten', 'schaufel', 'spitzhacke'].forEach((id, k) => show(buildTool(id, scene, 'disp'), -2.3, 1.05, -0.9 + k * 0.3, Math.PI / 2, 1, Math.PI / 2));
    ['presslufthammer', 'bohrmaschine'].forEach((id, k) => show(buildTool(id, scene, 'disp'), -3.2, 1.05, -0.45 + k * 0.3, 0, 1, 0).rotation.set(Math.PI / 2, -Math.PI / 2, 0));
    show(buildPlaceable(scene, 'generator'), -0.8, 0.99, -0.6, 0.3, 0.8);
    show(buildPlaceable(scene, 'akku'), 0.35, 0.99, -0.6, -0.2, 0.5);
    box('podium', 2.6, 0.2, 1.9, r, [3.6, 0.31, -1.6], m.anthracite, null, false); box('podiumTop', 2.7, 0.04, 2.0, r, [3.6, 0.43, -1.6], m.woodWarm, null, false);
    show(buildPlaceable(scene, 'sortierer2'), 3.6, 0.45, -1.6, Math.PI / 2, 0.8);
    show(buildWheelbarrow(scene, 'klein').root, -4.9, 0.55, -2.7, 0.5, 1);
    // 0.5.192: Tafeln für Fähigkeiten (links) und Ausrüstung (rechts), Werkbank für Werkzeug-Upgrades
    const board = (name, w, h, pos, rotY, cnv) => {
      box(name + 'Frame', 0.05, h + 0.1, w + 0.1, r, [pos[0], pos[1], pos[2]], m.woodWarm, null, false);
      const tx = canvasTexture(name + 'Tex', cnv), bm = pbr(name, { tex: tx, roughness: 0.6 }); bm.emissiveTexture = tx; bm.emissiveColor = new BABYLON.Color3(0.25, 0.25, 0.25);
      plane(name, w, h, r, [pos[0] + (rotY < 0 ? 0.03 : -0.03), pos[1], pos[2]], bm, [0, rotY, 0]);
    };
    const paintBoard = (title, cells, w, h, ppm, cols, rowsY, y0) => {
      const c = document.createElement('canvas'); c.width = Math.round(w * ppm); c.height = Math.round(h * ppm); const g = c.getContext('2d');
      g.fillStyle = '#2a2f36'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#f2a541'; g.lineWidth = 8; g.strokeRect(10, 10, c.width - 20, c.height - 20);
      g.fillStyle = '#f2a541'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(ppm * 0.17)}px Inter, Arial, sans-serif`; g.fillText(title, c.width / 2, ppm * 0.2);
      cells.forEach(([txt, ci, ri]) => {
        const cx = c.width * cols[ci], cy = (y0 - rowsY[ri]) * ppm; g.fillStyle = '#3b424b'; g.fillRect(cx - ppm * 0.7, cy - ppm * 0.14, ppm * 1.4, ppm * 0.28);
        g.fillStyle = '#f4efe4'; g.font = `700 ${Math.round(ppm * 0.115)}px Inter, Arial, sans-serif`; g.fillText(txt, cx, cy);
      });
      return c;
    };
    // Fähigkeiten: Tafel 3.4 × 2.0 m, Mitte y 1.95 (0.95–2.95); Spalte 0 links (z = +0.8), Spalte 1 rechts (z = -0.8) vom Betrachter aus
    board('skillBoard', 3.4, 2.0, [-5.72, 1.95, 0], -Math.PI / 2, paintBoard('FÄHIGKEITEN', SKILLS.map((sk, i) => [({ kraft: 'Kraft', ausdauer: 'Ausdauer', tragkraft: 'Tragfähigkeit', laufen: 'Laufen', handel: 'Handel', grabtempo: 'Grabtempo', zaehigkeit: 'Zähigkeit', erzgespuer: 'Erzgespür', technik: 'Technik', geologe: 'Geologe' })[sk.id] || sk.id, i < 5 ? 0 : 1, i % 5]), 3.4, 2.0, 300, [0.25, 0.75], SKILL_ROWS, 2.95));
    board('gearBoard', 1.4, 1.5, [5.72, 1.7, 0.3], Math.PI / 2, paintBoard('AUSRÜSTUNG', [['Stirnlampe', 0, 0], ['Grundstück', 0, 1], ['Hitzeschutz', 0, 2]], 1.4, 1.5, 300, [0.5], [1.9, 1.55, 1.2], 2.45));
    box('bench', 1.6, 0.08, 0.8, r, [-4.4, 1.0, 2.5], m.woodWarm, null, false); box('benchLegs', 1.5, 0.78, 0.7, r, [-4.4, 0.6, 2.5], m.steelDark, null, false);
    box('vise', 0.3, 0.16, 0.2, r, [-3.95, 1.12, 2.5], m.steel, null, false); box('anvilBlock', 0.35, 0.14, 0.2, r, [-4.5, 1.11, 2.5], m.anthracite, null, false);
    plane('benchSign', 1.3, 0.32, r, [-4.4, 1.5, 2.88], signMat('benchSign', 'WERKBANK', 'Werkzeug verbessern', '#efe6d2', '#9a4b17', '#5a4a38'), [0, 0, 0]);
    box('counter', 3.2, 1.05, 0.8, r, [3.8, 0.72, 1.6], m.woodWarm, null, false); box('counterTop', 3.3, 0.06, 0.9, r, [3.8, 1.27, 1.6], m.steel, null, false); box('register', 0.5, 0.35, 0.4, r, [4.6, 1.47, 1.6], m.anthracite, null, false);
    const ceils = [];
    for (const cx of [-3.6, 0, 3.6]) ceils.push(box('ceilingLight', 2.6, 0.05, 0.3, r, [cx, 4.22, 0.4], m.lampOn, null, false));
    // outside display under the canopy
    if (!prop('deko_sackstapel', r, -4.2, 5.6, 0)) {
      box('pallet', 1.2, 0.15, 1.0, r, [-4.2, 0.2, 5.6], m.wood);
      for (let i = 0; i < 4; i++) { const s = BABYLON.MeshBuilder.CreateCapsule('sack', { height: 0.75, radius: 0.2 }, scene); s.parent = r; s.rotation.z = Math.PI / 2; s.position.set(-4.2, 0.45 + (i % 2) * 0.4, 5.6 + (i >> 1) * 0.0); s.material = m.rope; }
    }
    prop('deko_holzkiste', r, -5.6, 5.4, 0.0, 0.3, 0.2, 0.4);
    prop('deko_fass', r, -5.65, 6.2, 0, 0.3, 0.3, 0.9);
    prop('deko_werkbank', r, 2.6, 4.6, 0, 0.75, 0.33, 0.9);
    box('rackBack', 1.8, 1.6, 0.06, r, [4.4, 0.95, 5.2], m.woodWarm);
    box('rackBar', 1.8, 0.05, 0.1, r, [4.4, 1.7, 5.22], m.steel);
    for (const [i, id] of ['schaufel', 'spaten', 'spitzhacke'].entries()) {
      const t = buildTool(id, scene, 'rack'); t.parent = r; t.position.set(3.8 + i * 0.55, 1.75, 5.3); t.rotation.z = 0.05;
    }
    const pl = new BABYLON.PointLight('shopLight', BABYLON.Vector3.Zero(), scene); pl.parent = r; pl.position.set(0, 2.5, 6.4); pl.range = 18; pl.diffuse = new BABYLON.Color3(1, 0.93, 0.8);
    const pl2 = new BABYLON.PointLight('shopInLight', BABYLON.Vector3.Zero(), scene); pl2.parent = r; pl2.position.set(0, 3.6, 0.6); pl2.range = 12; pl2.diffuse = new BABYLON.Color3(1, 0.95, 0.85);
    lights.push({ light: pl, power: 12, mesh: strip }, { light: pl2, power: 7, mesh: ceils[1] }, { light: null, mesh: ceils[0], always: true }, { light: null, mesh: ceils[2], always: true });
    for (const q of SHOP_SOLIDS) colliders.push(aabb(r, ...q));
    colliders.push(aabb(r, -4.85, -3.55, 5.05, 6.15, 1.2));
    interact.push({ id: 'shop', x: LAYOUT.shopDoor.x, z: LAYOUT.shopDoor.z, r: 2.2 });
    const cw = toWorld(r, 3.8, 0.8); // at the counter (inside, on the customer side)
    interact.push({ id: 'shop', x: cw[0], z: cw[1], r: 2.4 });
  }

  // ---------------- Rohstoffankauf (0.5.184: Industriehalle, Stahlbau mit dunklen Paneelen, Oberlichtband, Sektionaltor, Silos) ----------------
  let scaleScreen = null, board = null;
  {
    const L = LAYOUT.buyer, y = gen.height(L.x, L.z);
    const r = root(scene, 'buyer', L.x, y, L.z, L.rot);
    box('plinth', 12.6, 1.4, 14.6, r, [0, -0.55, 0], m.concrete);
    box('base', 12.1, 1.0, 14.1, r, [0, 0.65, 0], m.concrete);
    prism('hall', [[-6, 0.15], [6, 0.15], [6, 5.0], [0, 6.2], [-6, 5.0]], 14, r, [0, 0, 0], m.corrDark);
    const a = Math.atan2(1.2, 6), len = Math.hypot(6, 1.2) + 0.5;
    for (const sgn of [1, -1]) box('roof', len, 0.14, 14.8, r, [sgn * (3 + Math.cos(a) * 0.25) + sgn * Math.sin(a) * 0.07, 5.6 - Math.sin(a) * 0.25 + 0.07, 0], m.corrugated, [0, 0, -sgn * a]);
    // skylight band along the ridge
    box('monitorGlass', 2.6, 0.9, 12.4, r, [0, 6.6, 0], m.glass, null, false);
    box('monitorCap', 3.0, 0.12, 13.0, r, [0, 7.1, 0], m.steelDark);
    for (let i = 0; i <= 6; i++) box('monitorBar', 2.64, 0.94, 0.08, r, [0, 6.6, -6 + i * 2], m.steelDark, null, false);
    // steel frame pillars on the front and the sides
    for (let i = 0; i <= 3; i++) for (const sx of [-1, 1]) box('pillar', 0.25, 4.9, 0.25, r, [sx * 6.05, 2.65, -6.6 + i * 4.4], m.steelDark);
    for (let i = 0; i <= 2; i++) box('beamLong', 0.3, 0.3, 14.1, r, [(i - 1) * 6.05, 5.0, 0], m.steelDark, null, false);
    // sectional door with grooves and window strip, orange frame
    box('doorFrameL', 0.25, 4.6, 0.3, r, [-4.8, 2.45, 7.05], m.orange); box('doorFrameR', 0.25, 4.6, 0.3, r, [0.2, 2.45, 7.05], m.orange);
    box('doorFrameT', 5.25, 0.35, 0.3, r, [-2.3, 4.75, 7.05], m.orange);
    box('rollDoor', 4.75, 4.4, 0.08, r, [-2.3, 2.35, 7.02], m.steel);
    for (let k = 1; k <= 5; k++) box('doorGroove', 4.75, 0.04, 0.1, r, [-2.3, 0.15 + k * 0.73, 7.03], m.steelDark, null, false);
    box('doorWindow', 4.3, 0.4, 0.1, r, [-2.3, 3.95, 7.04], m.window, null, false);
    for (const bx of [-4.2, -0.4]) box('bumper', 0.45, 0.5, 0.3, r, [bx, 0.5, 7.2], m.anthracite, null, false);
    // personnel door with awning, office window
    box('pDoor', 1.0, 2.1, 0.08, r, [2.2, 1.2, 7.05], m.steel); box('pDoorFrame', 1.15, 2.2, 0.05, r, [2.2, 1.25, 7.02], m.orange);
    box('awning', 1.8, 0.08, 1.0, r, [2.2, 2.65, 7.5], m.steelDark);
    for (const sx of [-0.8, 0.8]) box('awningBrace', 0.05, 0.05, 1.1, r, [2.2 + sx, 2.4, 7.45], m.steel, [0.6, 0, 0]);
    box('offWinFrame', 2.5, 1.3, 0.05, r, [4.6, 1.9, 7.03], m.anthracite, null, false);
    box('offWin', 2.3, 1.1, 0.06, r, [4.6, 1.9, 7.05], m.window, null, false);
    // sign on a steel frame, fits the gable
    box('signFrame', 6.6, 1.25, 0.1, r, [0, 5.05, 7.06], m.steelDark);
    plane('sign', 6.3, 1.0, r, [0, 5.05, 7.14], signMat('buyerSign', 'ROHSTOFFANKAUF', 'Erde · Gestein · Metalle', '#e8eaec', '#23303b', '#4a5560'), [0, Math.PI, 0]);
    // platform scale (model) – our own readable display sits on its column
    const scr = new BABYLON.DynamicTexture('scaleScreen', { width: 256, height: 128 }, scene, false);
    const scrMat = pbr('scaleScreenMat', { color: '#000000', roughness: 0.3 }); scrMat.emissiveTexture = scr; scrMat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    const pw = prop('deko_plattformwaage', r, -2.3, 10.4, 0);
    if (pw) {
      if (pw.nodes.Display) pw.nodes.Display.setEnabled(false);
      // model display at glTF (0.582, 1.21, -0.442) → Babylon x mirrored
      const hy = pw.root.parent.position.y;
      plane('scaleDisp', 0.34, 0.15, r, [-2.3 - 0.582, hy + 1.21, 10.4 - 0.442 + 0.02], scrMat, [0, Math.PI, 0]);
    } else {
      box('scaleFrame', 4.2, 0.3, 5.4, r, [-2.3, 0.0, 10.4], m.concrete);
      box('scalePlate', 3.8, 0.06, 5.0, r, [-2.3, 0.17, 10.4], m.steel, null, false);
      cyl('scalePole', 0.1, 0.1, 1.6, r, [0.6, 0.8, 10.4], m.steelDark);
      box('scaleBox', 0.9, 0.55, 0.18, r, [0.6, 1.75, 10.4], m.steelDark);
      plane('scaleDisp', 0.78, 0.4, r, [0.6, 1.75, 10.5], scrMat, [0, Math.PI, 0]);
    }
    scaleScreen = scr;
    // 0.5.236: prices and orders on a board next to the scale (the window at the counter is gone)
    board = buildBoard(scene, r, m.steelDark);
    for (const q of [-1, 1]) { const px = BOARD_POS.x + Math.cos(BOARD_POS.rot) * q * BOARD_POS.post, pz = BOARD_POS.z - Math.sin(BOARD_POS.rot) * q * BOARD_POS.post; colliders.push(aabb(r, px - 0.12, px + 0.12, pz - 0.12, pz + 0.12, 3.3)); }
    // material bays with heaps
    const heaps = [m.dirtHeap, m.clayHeap, m.gravelHeap];
    for (let b = 0; b < 3; b++) {
      const bz = -4 + b * 4;
      box('bayBack', 0.8, 1.6, 3.6, r, [-10.2, 0.8, bz], m.concrete);
      box('bayWall', 3.2, 1.6, 0.8, r, [-8.2, 0.8, bz - 2.0], m.concrete);
      const heap = BABYLON.MeshBuilder.CreateSphere('heap', { diameter: 3.0, segments: 14 }, scene);
      heap.parent = r; heap.position.set(-8.5, -0.25, bz + 0.1); heap.scaling.set(0.95, 0.55, 1); heap.material = heaps[b]; heap.receiveShadows = true;
    }
    box('bayWallEnd', 3.2, 1.6, 0.8, r, [-8.2, 0.8, 8.0], m.concrete);
    // two storage silos behind the office container
    for (const sz of [-1.6, -5.2]) {
      cyl('silo', 2.6, 2.6, 5.6, r, [8.4, 4.0, sz], m.corrugated, null, 20);
      cyl('siloCone', 2.6, 0.5, 1.4, r, [8.4, 0.5, sz], m.corrugated, null, 20);
      cyl('siloRoof', 0.3, 2.7, 0.7, r, [8.4, 7.15, sz], m.steelDark, null, 20);
      for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) box('siloLeg', 0.16, 1.7, 0.16, r, [8.4 + lx * 0.7, 0.9, sz + lz * 0.7], m.steelDark);
      box('siloLadder', 0.4, 6.0, 0.05, r, [7.1, 3.9, sz], m.yellow, null, false);
      colliders.push(aabb(r, 7.0, 9.8, sz - 1.4, sz + 1.4, 7));
    }
    prop('deko_fass', r, 6.1, 6.3, 0, 0.3, 0.3, 0.9);
    prop('deko_fass', r, 6.75, 6.0, 0, 0.3, 0.3, 0.9);
    prop('deko_palette', r, 6.4, 8.6, 0, 0.6, 0.4, 0.15);
    prop('deko_holzkiste', r, 6.4, 8.6, 0, 0, 0, 1, 0.144);
    prop('deko_bauzaun', r, -9.3, 10.6, 0, 1.8, 0.3, 2);
    // office container
    box('office', 3.0, 2.6, 2.4, r, [8.0, 1.45, 4.5], m.corrDark);
    box('officeWin', 1.4, 0.8, 0.05, r, [8.0, 1.7, 5.72], m.window, null, false);
    box('officeStep', 1.2, 0.2, 0.6, r, [8.0, 0.25, 5.95], m.steel);
    const lamp = box('hallLamp', 0.6, 0.12, 0.3, r, [-2.3, 5.25, 7.3], m.lampOn, null, false);
    const lamp2 = box('hallLamp2', 0.4, 0.1, 0.25, r, [2.2, 2.9, 7.3], m.lampOn, null, false);
    const pl = new BABYLON.PointLight('buyerLight', BABYLON.Vector3.Zero(), scene); pl.parent = r; pl.position.set(-2.3, 4.8, 9.5); pl.range = 20; pl.diffuse = new BABYLON.Color3(1, 0.9, 0.75);
    lights.push({ light: pl, power: 16, mesh: lamp }, { light: null, mesh: lamp2, always: true });
    colliders.push(aabb(r, -6.3, 6.3, -7.3, 7.3, 7));
    colliders.push(aabb(r, -10.6, -6.6, -6.4, 8.4, 1.6));
    colliders.push(aabb(r, 6.5, 9.5, 3.3, 5.7, 2.8));
    colliders.push(aabb(r, 0.45, 0.75, 10.25, 10.55, 2));
    interact.push({ id: 'buyer', x: LAYOUT.buyerScale.x, z: LAYOUT.buyerScale.z, r: 2.6 });
  }

  // ---------------- Annahme (drop pit) next to the scale: belts, carts and containers unload here ----------------
  {
    const P = LAYOUT.sellPit, h = P.half, y = gen.height(P.x, P.z);
    const r = root(scene, 'sellPit', P.x, y, P.z, 0);
    const H = 0.38, T = 0.28; // rim height (below the belt surface at 0.5 m) and wall thickness
    // concrete rim, reaching a little into the ground
    for (const [x, z, w, d] of [[0, h - T / 2, 2 * h, T], [0, -h + T / 2, 2 * h, T], [h - T / 2, 0, T, 2 * h - 2 * T], [-h + T / 2, 0, T, 2 * h - 2 * T]]) {
      box('pitWall', w, H + 0.3, d, r, [x, (H - 0.3) / 2, z], m.concrete);
      box('pitEdge', w, 0.03, d, r, [x, H + 0.015, z], m.yellow, null, false); // painted safety edge
    }
    // dark shaft below the grate with some material lying in it
    const inner = 2 * h - 2 * T;
    box('pitVoid', inner, 0.02, inner, r, [0, 0.02, 0], m.steelDark, null, false);
    const heap = BABYLON.MeshBuilder.CreateSphere('pitHeap', { diameter: inner * 0.8, segments: 10 }, scene);
    heap.parent = r; heap.position.set(0, -0.12, 0.1); heap.scaling.set(1, 0.28, 0.9); heap.material = m.dirtHeap; heap.receiveShadows = true;
    // steel grate: bearing bars every 0.2 m on two cross beams
    const nb = Math.floor(inner / 0.2);
    for (let i = 0; i <= nb; i++) box('pitBar', 0.03, 0.06, inner, r, [-inner / 2 + i * inner / nb, H - 0.04, 0], m.steelDark, null, false);
    for (const z of [-inner / 4, inner / 4]) box('pitBeam', inner, 0.08, 0.06, r, [0, H - 0.1, z], m.steelDark, null, false);
    // sign on a post at the corner facing the path
    // sign on a post at the corner towards the path and the scale (faces -x, where the path comes from)
    cyl('pitPost', 0.07, 0.07, 1.9, r, [-h - 0.3, 0.95, -h - 0.2], m.steelDark);
    plane('pitSign', 1.6, 0.4, r, [-h - 0.36, 1.75, -h - 0.2], signMat('pitSignMat', 'ANNAHME', 'Band · Lore · Schubkarre', '#e8c35a', '#23303b'), [0, Math.PI / 2, 0]);
    colliders.push(aabb(r, -h, h, -h, h, H));
  }

  // ---------------- Grenzsteine statt Zaun (0.5.183) ----------------
  {
    const P = LAYOUT.property;
    const stone = BABYLON.MeshBuilder.CreateBox('stoneSrc', { width: 0.26, height: 0.55, depth: 0.26 }, scene);
    stone.material = m.concrete; stone.isVisible = false;
    const cap = BABYLON.MeshBuilder.CreateBox('capSrc', { width: 0.34, height: 0.08, depth: 0.34 }, scene);
    cap.material = m.yellow; cap.isVisible = false;
    const put = (x, z) => { const h = gen.height(x, z); const a = stone.createInstance('stone'); a.position.set(x, h + 0.2, z); const c = cap.createInstance('stoneCap'); c.position.set(x, h + 0.51, z); };
    const side = (ax, az, bx, bz) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 8)); for (let i = 0; i < n; i++) put(ax + (bx - ax) * i / n, az + (bz - az) * i / n); };
    side(P.x0, P.z0, P.x1, P.z0); side(P.x1, P.z0, P.x1, P.z1); side(P.x1, P.z1, P.x0, P.z1); side(P.x0, P.z1, P.x0, P.z0);
    // property sign at the east edge, next to the path
    const sp = root(scene, 'propSign', P.x1 + 0.6, gen.height(P.x1 + 0.6, 1.4), 1.4, -Math.PI / 2);
    cyl('sp1', 0.08, 0.08, 1.7, sp, [-0.55, 0.85, 0], m.woodDark); cyl('sp2', 0.08, 0.08, 1.7, sp, [0.55, 0.85, 0], m.woodDark);
    plane('spBoard', 1.4, 0.55, sp, [0, 1.45, 0.05], signMat('propSignMat', 'GRUNDSTÜCK', `${Math.round(P.x1 - P.x0)} × ${Math.round(P.z1 - P.z0)} m`, '#5b4430', '#f3e6c8'), [0, Math.PI, 0]);
  }

  // fewer draw calls: merge the many small static parts per material
  try {
    const keep = new Set(lights.map((l) => l.mesh).filter(Boolean));
    const st = mergeStatic(ROOTS, keep);
    console.info('buildings merged', st);
  } catch (e) { console.warn('merge failed', e); }
  const wares = shopWaresWorld(gen.height(LAYOUT.shop.x, LAYOUT.shop.z));
  return { colliders, interact, scaleScreen, board, wares };
}
