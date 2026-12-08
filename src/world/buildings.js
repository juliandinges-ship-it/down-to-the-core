// House, "Minenbedarf" (shop) and "Rohstoffankauf" (raw material buyer) + property fence.
import { box, cyl, sphere, prism, plane, blob, mergeStatic } from '../render/geo.js';
import { M, pbr, canvasTexture } from '../render/materials.js';
import { paintSign } from '../render/textures.js';
import { buildTool } from '../render/models.js';
import { place, hasModel } from '../render/library.js';
import { LAYOUT } from './generator.js';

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
function signMat(name, text, sub, bg, fg) {
  const t = canvasTexture(name + 'Tex', paintSign(text, 1024, 256, bg, fg, sub));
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

  // ---------------- House ----------------
  {
    const L = LAYOUT.house, y = gen.height(L.x, L.z);
    const r = root(scene, 'house', L.x, y, L.z, L.rot);
    box('plinth', 7.3, 1.4, 6.3, r, [0, -0.55, 0], m.concrete);
    prism('houseBody', [[-3.5, 0.15], [3.5, 0.15], [3.5, 2.9], [0, 4.6], [-3.5, 2.9]], 6, r, [0, 0, 0], m.plaster);
    const a = Math.atan2(1.7, 3.5), len = Math.hypot(3.5, 1.7) + 0.6;
    for (const sgn of [1, -1]) {
      const cx = sgn * (1.75 + Math.cos(a) * 0.3) + sgn * Math.sin(a) * 0.07, cy = 3.75 - Math.sin(a) * 0.3 + Math.cos(a) * 0.07;
      box('roof', len, 0.14, 6.7, r, [cx, cy, 0], m.roofTiles, [0, 0, -sgn * a]);
    }
    box('ridge', 0.3, 0.16, 6.75, r, [0, 4.72, 0], m.roofTiles);
    box('chimney', 0.55, 1.6, 0.55, r, [1.5, 4.5, -1.2], m.red);
    box('chimneyCap', 0.7, 0.1, 0.7, r, [1.5, 5.32, -1.2], m.concrete);
    box('doorFrame', 1.2, 2.2, 0.12, r, [0, 1.25, 3.0], m.woodDark);
    box('door', 0.98, 2.04, 0.08, r, [0, 1.17, 3.05], m.wood);
    sphere('knob', 0.07, r, [0.36, 1.15, 3.12], m.steel, 8);
    box('step', 1.6, 0.16, 0.8, r, [0, 0.08, 3.45], m.concrete);
    box('canopy', 1.7, 0.08, 0.9, r, [0, 2.55, 3.4], m.woodDark, [-0.12, 0, 0]);
    const lamp = box('lamp', 0.14, 0.22, 0.12, r, [0.8, 2.2, 3.1], m.lampOn, null, false);
    windowUnit(r, -2.0, 1.75, 3.0, 0); windowUnit(r, 2.0, 1.75, 3.0, 0);
    windowUnit(r, 3.5, 1.75, 0, Math.PI / 2); windowUnit(r, -3.5, 1.75, 0, -Math.PI / 2);
    windowUnit(r, 1.5, 1.75, -3.0, Math.PI); windowUnit(r, 0, 3.4, 3.0, 0, 0.7, 0.7);
    // bench + mailbox
    box('benchSeat', 1.4, 0.06, 0.38, r, [-2.1, 0.48, 3.55], m.wood); box('benchL1', 0.06, 0.45, 0.34, r, [-2.7, 0.24, 3.55], m.woodDark); box('benchL2', 0.06, 0.45, 0.34, r, [-1.5, 0.24, 3.55], m.woodDark);
    cyl('mailPost', 0.06, 0.06, 1.1, r, [1.9, 0.55, 6.1], m.steelDark); box('mailbox', 0.32, 0.25, 0.42, r, [1.9, 1.2, 6.1], m.red);
    prop('deko_werkbank', r, 5.0, 0.6, -Math.PI / 2, 0.75, 0.33, 0.9);
    prop('deko_holzkiste', r, 5.0, -1.2, Math.PI / 2, 0.3, 0.2, 0.4);
    prop('deko_palette', r, -5.1, 1.0, Math.PI / 2, 0.6, 0.4, 0.15);
    prop('deko_sack', r, -5.0, 1.2, Math.PI / 2, 0, 0, 1, 0.144);
    const pl = new BABYLON.PointLight('houseLight', new BABYLON.Vector3(0, 0, 0), scene); pl.parent = r; pl.position.set(0.8, 2.1, 3.6); pl.range = 14; pl.diffuse = new BABYLON.Color3(1, 0.82, 0.6);
    lights.push({ light: pl, power: 9, mesh: lamp });
    colliders.push(aabb(r, -3.7, 3.7, -3.2, 3.2, 5));
    const d = toWorld(r, 0, 4.0);
    interact.push({ id: 'house', x: d[0], z: d[1], r: 1.8 });
  }

  // ---------------- Minenbedarf (modern specialist shop) ----------------
  {
    const L = LAYOUT.shop, y = gen.height(L.x, L.z);
    const r = root(scene, 'shop', L.x, y, L.z, L.rot);
    box('plinth', 12.6, 1.4, 9.6, r, [0, -0.55, 0], m.concrete);
    box('body', 12, 4.3, 8.0, r, [0, 2.3, -0.5], m.anthracite);
    box('pillarL', 0.6, 4.3, 0.6, r, [-5.7, 2.3, 3.7], m.anthracite); box('pillarR', 0.6, 4.3, 0.6, r, [5.7, 2.3, 3.7], m.anthracite);
    box('glass', 10.8, 3.5, 0.05, r, [0, 1.95, 3.6], m.glass, null, false);
    for (let i = -2; i <= 2; i++) box('mullion', 0.08, 3.6, 0.12, r, [i * 2.15, 1.95, 3.62], m.steelDark, null, false);
    box('transom', 10.8, 0.1, 0.12, r, [0, 2.85, 3.62], m.steelDark, null, false);
    box('doorFrame', 2.2, 2.6, 0.14, r, [0, 1.45, 3.66], m.steel, null, false);
    box('roofEdge', 12.4, 0.35, 8.6, r, [0, 4.55, -0.3], m.steelDark);
    box('fascia', 12.4, 1.0, 0.35, r, [0, 4.95, 4.1], m.anthracite);
    plane('sign', 8.4, 0.95, r, [0, 4.95, 4.29], signMat('shopSign', 'MINENBEDARF', '', '#1d2227', '#f2a541'), [0, Math.PI, 0]);
    box('canopy', 12.6, 0.22, 2.4, r, [0, 4.25, 4.7], m.steelDark);
    const strip = box('canopyLight', 10, 0.04, 0.2, r, [0, 4.13, 5.2], m.lampOn, null, false);
    box('hvac', 2.2, 1.0, 1.6, r, [3, 5.2, -2], m.steel);
    // interior (visible through glass)
    for (let i = -1; i <= 1; i++) {
      box('shelf', 0.6, 2.2, 5.5, r, [i * 3.4, 1.25, -1.2], m.steel, null, false);
      for (let j = 0; j < 4; j++) box('goods', 0.5, 0.35, 4.8, r, [i * 3.4, 0.5 + j * 0.55, -1.2], [m.orange, m.yellow, m.plasticBlue, m.red][(i + j + 4) % 4], null, false);
    }
    box('counter', 3, 1.05, 0.8, r, [3.6, 0.65, 2.3], m.wood, null, false);
    const ceil = box('ceilingLight', 9, 0.05, 0.4, r, [0, 4.0, 0.5], m.lampOn, null, false);
    // outside display
    if (!prop('deko_sackstapel', r, -4.2, 5.6, 0)) {
      box('pallet', 1.2, 0.15, 1.0, r, [-4.2, 0.2, 5.6], m.wood);
      for (let i = 0; i < 4; i++) { const s = BABYLON.MeshBuilder.CreateCapsule('sack', { height: 0.75, radius: 0.2 }, scene); s.parent = r; s.rotation.z = Math.PI / 2; s.position.set(-4.2, 0.45 + (i >> 1) * 0.36, 5.35 + (i & 1) * 0.5); s.material = m.rope; }
    }
    prop('deko_holzkiste', r, -5.6, 5.4, 0.0, 0.3, 0.2, 0.4);
    prop('deko_fass', r, -5.65, 6.2, 0, 0.3, 0.3, 0.9);
    box('rackBack', 1.8, 1.6, 0.06, r, [4.4, 0.95, 5.2], m.wood);
    for (const [i, id] of ['schaufel', 'spaten', 'spitzhacke'].entries()) {
      const t = buildTool(id, scene, 'rack'); t.parent = r; t.position.set(3.8 + i * 0.55, 1.75, 5.3); t.rotation.z = 0.05;
    }
    const pl = new BABYLON.PointLight('shopLight', BABYLON.Vector3.Zero(), scene); pl.parent = r; pl.position.set(0, 3.8, 5.6); pl.range = 18; pl.diffuse = new BABYLON.Color3(1, 0.95, 0.85);
    lights.push({ light: pl, power: 14, mesh: strip }, { light: null, mesh: ceil, always: true });
    colliders.push(aabb(r, -6.3, 6.3, -4.8, 3.9, 5.5));
    colliders.push(aabb(r, -4.85, -3.55, 5.05, 6.15, 1.2));
    interact.push({ id: 'shop', x: LAYOUT.shopDoor.x, z: LAYOUT.shopDoor.z, r: 2.2 });
  }

  // ---------------- Rohstoffankauf (industrial acceptance hall) ----------------
  let scaleScreen = null;
  {
    const L = LAYOUT.buyer, y = gen.height(L.x, L.z);
    const r = root(scene, 'buyer', L.x, y, L.z, L.rot);
    box('plinth', 12.6, 1.4, 14.6, r, [0, -0.55, 0], m.concrete);
    prism('hall', [[-6, 0.15], [6, 0.15], [6, 5.2], [0, 6.6], [-6, 5.2]], 14, r, [0, 0, 0], m.corrBlue);
    const a = Math.atan2(1.4, 6), len = Math.hypot(6, 1.4) + 0.5;
    for (const sgn of [1, -1]) box('roof', len, 0.12, 14.6, r, [sgn * (3 + Math.cos(a) * 0.25) + sgn * Math.sin(a) * 0.07, 5.9 - Math.sin(a) * 0.25 + 0.07, 0], m.corrugated, [0, 0, -sgn * a]);
    // roll-up door
    box('doorFrameL', 0.25, 4.6, 0.3, r, [-4.8, 2.45, 7.05], m.orange); box('doorFrameR', 0.25, 4.6, 0.3, r, [0.2, 2.45, 7.05], m.orange);
    box('doorFrameT', 5.25, 0.35, 0.3, r, [-2.3, 4.75, 7.05], m.orange);
    box('rollDoor', 4.75, 4.4, 0.08, r, [-2.3, 2.35, 7.02], m.corrugated);
    // personnel door + office window
    box('pDoor', 1.0, 2.1, 0.08, r, [2.2, 1.2, 7.05], m.steel); box('pDoorFrame', 1.15, 2.2, 0.05, r, [2.2, 1.25, 7.02], m.orange);
    box('offWin', 2.0, 1.1, 0.06, r, [4.4, 1.9, 7.04], m.window, null, false);
    plane('sign', 7.4, 1.3, r, [0, 5.45, 7.12], signMat('buyerSign', 'ROHSTOFFANKAUF', 'Erde · Gestein · Metalle', '#e8eaec', '#23303b'), [0, Math.PI, 0]);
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
    prop('deko_fass', r, 6.1, 6.3, 0, 0.3, 0.3, 0.9);
    prop('deko_fass', r, 6.75, 6.0, 0, 0.3, 0.3, 0.9);
    prop('deko_palette', r, 6.4, 8.6, 0, 0.6, 0.4, 0.15);
    prop('deko_holzkiste', r, 6.4, 8.6, 0, 0, 0, 1, 0.144);
    prop('deko_bauzaun', r, -8.6, 10.6, 0, 1.8, 0.3, 2);
    // office container
    box('office', 3.0, 2.6, 2.4, r, [8.0, 1.45, 4.5], m.corrugated);
    box('officeWin', 1.4, 0.8, 0.05, r, [8.0, 1.7, 5.72], m.window, null, false);
    const lamp = box('hallLamp', 0.6, 0.12, 0.3, r, [-2.3, 5.1, 7.3], m.lampOn, null, false);
    const pl = new BABYLON.PointLight('buyerLight', BABYLON.Vector3.Zero(), scene); pl.parent = r; pl.position.set(-2.3, 4.8, 9.5); pl.range = 20; pl.diffuse = new BABYLON.Color3(1, 0.9, 0.75);
    lights.push({ light: pl, power: 16, mesh: lamp });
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

  // ---------------- Property fence ----------------
  {
    const P = LAYOUT.property;
    const post = BABYLON.MeshBuilder.CreateCylinder('postSrc', { diameter: 0.12, height: 1.15, tessellation: 8 }, scene);
    post.material = m.woodDark; post.isVisible = false;
    const rope = BABYLON.MeshBuilder.CreateCylinder('ropeSrc', { diameter: 0.025, height: 1, tessellation: 6 }, scene);
    rope.material = m.rope; rope.isVisible = false;
    // openings: east side towards the shop/buyer path, south side towards the house
    const gaps = (x, z) => (x > P.x1 - 0.1 && z > -2.6 && z < 0.6) || (z < P.z0 + 0.1 && x > -4.4 && x < -1.6);
    const seg = (ax, az, bx, bz) => {
      if (gaps((ax + bx) / 2, (az + bz) / 2)) return;
      const ya = gen.height(ax, az) + 0.85, yb = gen.height(bx, bz) + 0.85;
      const len = Math.hypot(bx - ax, yb - ya, bz - az);
      colliders.push({ seg: [ax, az, bx, bz], r: 0.08, maxY: Math.min(ya, yb) - 0.85 + 0.62 });
      const rr = rope.createInstance('rope'); rr.position.set((ax + bx) / 2, (ya + yb) / 2 - 0.04, (az + bz) / 2);
      rr.scaling.y = len; rr.rotation.z = Math.PI / 2; rr.rotation.y = Math.atan2(-(bz - az), bx - ax);
    };
    const side = (ax, az, bx, bz) => {
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.5));
      for (let i = 0; i <= n; i++) {
        const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
        const p = post.createInstance('post'); p.position.set(x, gen.height(x, z) + 0.5, z);
        if (i < n) seg(x, z, ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n);
      }
    };
    side(P.x0, P.z0, P.x1, P.z0); side(P.x0, P.z1, P.x1, P.z1); side(P.x0, P.z0, P.x0, P.z1); side(P.x1, P.z0, P.x1, P.z1);
    // property sign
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
  return { colliders, interact, scaleScreen };
}
