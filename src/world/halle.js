// 0.5.239: the raw material buyer's open hall (design 2): steel frames, boxes with heaps that grow with your sales, travelling crane, belt from the
// Annahme, small office. Coordinates of the buyer's root (front looks to +z). Everything static is merged by buildings.js; what changes lives in HalleLive.
import { box, cyl, plane, prism } from '../render/geo.js';
import { pbr, canvasTexture } from '../render/materials.js';
import { MATERIALS } from '../data/catalog.js';
import { tn } from '../ui/i18n.js';
import { loadMat } from '../game/containers.js';
import { bayView } from '../game/boxen.js';
import { LAYOUT } from './generator.js';
const HP = Math.PI / 2, ROOF = Math.atan2(1.2, 6), RL = Math.hypot(6, 1.2) + 0.55;
export const HALL = { hx: 6.1, hz: 7.1, floor: 0.15 }, BAY_X = [-3.87, 0, 3.87], BAY = { w: 3.5, back: -6.6, front: -1.9, wall: 2.0 };
const BELT = { x: 3.7, y0: 0.35, z0: 7.0, y1: 3.45, z1: -2.3 };
// box with texture coordinates in metres (large walls would otherwise stretch one picture over their whole length)
export function wbox(n, w, h, d, r, p, mat, rot = null, cast = true, tile = 1.2) {
  const q = box(n, w, h, d, r, p, mat, rot, cast), uv = q.getVerticesData && q.getVerticesData('uv'); if (!uv || !uv.length) return q;
  const nor = q.getVerticesData('normal'), pos = q.getVerticesData('position');
  for (let i = 0; i < pos.length / 3; i++) { const nx = Math.abs(nor[i * 3]), ny = Math.abs(nor[i * 3 + 1]); uv[i * 2] = (nx > 0.5 ? pos[i * 3 + 2] : pos[i * 3]) / tile; uv[i * 2 + 1] = (ny > 0.5 ? pos[i * 3 + 2] : pos[i * 3 + 1]) / tile; }
  q.setVerticesData('uv', uv); return q;
}
function signTex(name, text, sub, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#1c262d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${h * 0.46}px Inter, Arial, sans-serif`; g.fillText(text, w / 2, h * 0.4, w * 0.92); g.font = `600 ${h * 0.17}px Inter, Arial, sans-serif`; g.fillText(sub, w / 2, h * 0.78, w * 0.9);
  const t = canvasTexture(name, c), m = pbr(name + 'M', { tex: t, roughness: 0.5 }); m.emissiveTexture = t; m.emissiveColor = new BABYLON.Color3(0.45, 0.45, 0.45); return m;
}
// returns { lamps: mesh, solids: [[x0, x1, z0, z1, top]…] }
export function buildHall(scene, r, m, prop) {
  const light = pbr('hallLight', { color: '#d9dcd8', metallic: 0.1, roughness: 0.6 }), F = HALL.floor;
  wbox('plinth', 12.6, 1.4, 14.6, r, [0, -0.62, 0], m.concrete); wbox('hallFloor', 12.2, 0.3, 14.2, r, [0, 0, 0], m.concrete, null, true, 2.4);
  wbox('hallBack', 12.0, 5.0, 0.15, r, [0, 2.6, -7.0], m.corrDark);
  for (const s of [-1, 1]) { wbox('hallSide', 0.15, 3.4, 14, r, [s * 6.0, 3.3, 0], m.corrDark); wbox('hallBase', 0.3, 1.6, 14, r, [s * 6.0, 0.85, 0], m.concrete); box('hallCap', 0.36, 0.05, 14.04, r, [s * 6.0, 1.67, 0], m.steelDark, null, false); }
  prism('hallGableB', [[-6, 5.05], [6, 5.05], [0, 6.3]], 0.12, r, [0, 0, -7.0], m.corrDark);
  for (let i = 0; i < 4; i++) { const z = -6.9 + i * 4.62; for (const s of [-1, 1]) { box('hallPost', 0.3, 5.1, 0.3, r, [s * 6.0, 2.6, z], m.orange); box('hallFoot', 0.5, 0.06, 0.5, r, [s * 5.95, F + 0.03, z], m.steelDark, null, false); box('hallRafter', RL, 0.34, 0.22, r, [s * 3.1, 5.45, z], m.orange, [0, 0, -s * ROOF]); box('hallKnee', 1.3, 0.16, 0.16, r, [s * 5.45, 4.75, z], m.orange, [0, 0, s * -0.8]); } }
  for (const s of [-1, 1]) { wbox('hallRoof', RL, 0.12, 15.0, r, [s * 3.25, 5.76, 0], m.corrugated, [0, 0, -s * ROOF]); for (const x of [1.4, 3.1, 4.8]) box('hallPurlin', 0.1, 0.16, 14.4, r, [s * x, 6.12 - x * 0.2 - 0.46 + 0.02, 0], m.steelDark, null, false); box('hallGutter', 0.18, 0.14, 15.0, r, [s * 6.42, 5.02, 0], m.steelDark); cyl('hallPipe', 0.11, 0.11, 4.9, r, [s * 6.3, 2.5, 6.6], m.steel, null, 10); }
  box('hallRidge', 0.6, 0.08, 15.05, r, [0, 6.42, 0], m.steelDark);
  // fascia with the name
  box('hallFascia', 12.4, 1.1, 0.16, r, [0, 4.75, 7.12], m.steelDark); box('hallTrim', 12.5, 0.1, 0.24, r, [0, 4.18, 7.12], m.orange); prism('hallGable', [[-6, 5.28], [6, 5.28], [0, 6.4]], 0.12, r, [0, 0, 7.1], m.corrDark);
  plane('sign', 7.4, 1.0, r, [0, 4.75, 7.22], signTex('buyerSign', 'ROHSTOFFANKAUF', 'Erde · Gestein · Metalle', 2048, 277), [0, Math.PI, 0]);
  // boxes: L-shaped precast walls with a yellow edge
  for (let i = 0; i < 4; i++) { const x = -5.8 + i * 3.867; wbox('bayWall', 0.3, BAY.wall, 4.9, r, [x, F + BAY.wall / 2, -4.35], m.concrete); box('bayEdge', 0.32, 0.05, 4.92, r, [x, F + BAY.wall + 0.02, -4.35], m.yellow, null, false); box('bayNose', 0.34, BAY.wall, 0.06, r, [x, F + BAY.wall / 2, BAY.front + 0.02], m.yellow, null, false); }
  wbox('bayBack', 11.8, BAY.wall, 0.3, r, [0, F + BAY.wall / 2, -6.78], m.concrete);
  for (const x of BAY_X) { box('bayPlate', 1.62, 0.54, 0.05, r, [x, 2.68, -6.86], m.steelDark, null, false); }
  // markings on the floor
  for (const x of [-5.6, 2.2]) box('hallLine', 0.1, 0.012, 8.4, r, [x, F + 0.006, 2.7], m.yellow, null, false); box('hallLine', 7.9, 0.012, 0.1, r, [-1.7, F + 0.006, -1.5], m.yellow, null, false);
  // travelling crane with a grab
  for (const s of [-1, 1]) { box('craneRail', 0.2, 0.3, 13.6, r, [s * 5.6, 4.3, 0], m.steelDark); }
  box('craneBridge', 11.1, 0.36, 0.5, r, [0, 4.62, -1.4], m.yellow); for (const s of [-1, 1]) box('craneEnd', 0.3, 0.3, 1.5, r, [s * 5.6, 4.58, -1.4], m.yellow); box('craneTrolley', 0.8, 0.4, 0.8, r, [-1.7, 4.3, -1.4], m.steelDark);
  for (const o of [-0.15, 0.15]) cyl('craneRope', 0.03, 0.03, 0.75, r, [-1.7 + o, 3.75, -1.4], m.steelDark, null, 6); box('grabHead', 0.5, 0.18, 0.4, r, [-1.7, 3.38, -1.4], m.yellow); for (const s of [-1, 1]) prism('grab', [[0, 0], [0.62, 0.1], [0.5, 0.62], [0, 0.72]], 0.8, r, [-1.7, 2.6, -1.4], m.steel, s > 0 ? null : [0, Math.PI, 0]);
  // belt from the Annahme up to the right-hand box
  { const L = Math.hypot(BELT.y1 - BELT.y0, BELT.z0 - BELT.z1), a = Math.atan2(BELT.y1 - BELT.y0, BELT.z0 - BELT.z1), y = (BELT.y0 + BELT.y1) / 2, z = (BELT.z0 + BELT.z1) / 2;
    for (const s of [-1, 1]) box('liftSide', 0.07, 0.3, L, r, [BELT.x + s * 0.4, y, z], m.yellow, [a, 0, 0]); box('liftBelt', 0.72, 0.04, L, r, [BELT.x, y + 0.04, z], m.anthracite, [a, 0, 0], false); box('liftBack', 0.66, 0.04, L - 0.4, r, [BELT.x, y - 0.12, z], m.anthracite, [a, 0, 0], false);
    for (const [zz, yy] of [[BELT.z0, BELT.y0], [BELT.z1, BELT.y1]]) cyl('liftDrum', 0.22, 0.22, 0.74, r, [BELT.x, yy - 0.03, zz], m.steel, [0, 0, HP], 14); box('liftMotor', 0.3, 0.3, 0.44, r, [BELT.x + 0.6, BELT.y1 - 0.05, BELT.z1 + 0.1], m.orange);
    for (const zz of [3.4, 0.6, -1.7]) { const yy = BELT.y0 + (BELT.z0 - zz) / (BELT.z0 - BELT.z1) * (BELT.y1 - BELT.y0) - 0.15; for (const s of [-1, 1]) box('liftLeg', 0.09, yy - F, 0.09, r, [BELT.x + s * 0.4, F + (yy - F) / 2, zz], m.steelDark); if (yy > 1.2) box('liftBar', 0.8, 0.07, 0.07, r, [BELT.x, F + (yy - F) * 0.5, zz], m.steelDark, null, false); } }
  // office
  wbox('office', 2.3, 2.5, 2.4, r, [-4.7, F + 1.25, 4.7], light); box('officeRoof', 2.5, 0.1, 2.6, r, [-4.7, F + 2.55, 4.7], m.orange); box('officeWinF', 0.08, 1.06, 1.36, r, [-3.53, 1.85, 5.0], m.anthracite, null, false); box('officeWin', 0.12, 0.92, 1.22, r, [-3.53, 1.85, 5.0], m.window, null, false); box('officeDoor', 0.9, 2.05, 0.08, r, [-4.9, F + 1.03, 3.48], m.orange);
  // things standing around
  prop('deko_palette', r, -4.8, 0.4, F, 0.6, 0.4, 0.15); prop('deko_holzkiste', r, -4.8, 0.4, F + 0.14, 0, 0, 1); prop('deko_fass', r, -5.35, 2.0, F, 0.3, 0.3, 0.9); prop('deko_fass', r, -5.3, 2.75, F, 0.3, 0.3, 0.9); prop('deko_sackstapel', r, 5.1, 1.0, F, 0.4, 0.6, 0.8);
  // two silos beside the hall
  for (const z of [-1.6, -5.2]) { cyl('silo', 2.6, 2.6, 5.6, r, [8.4, 4.4, z], m.corrugated, null, 28); cyl('siloCone', 2.6, 0.5, 1.4, r, [8.4, 0.9, z], m.corrugated, null, 28); cyl('siloRoof', 0.4, 2.7, 0.7, r, [8.4, 7.55, z], m.steelDark, null, 28); for (const y of [2.0, 6.8]) cyl('siloBand', 2.66, 2.66, 0.12, r, [8.4, y, z], m.steelDark, null, 28);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box('siloLeg', 0.16, 1.9, 0.16, r, [8.4 + a * 0.85, 0.9, z + b * 0.85], m.steelDark); for (const o of [-0.2, 0.2]) box('siloRail', 0.05, 6.0, 0.05, r, [8.4 + o, 4.4, z + 1.42], m.yellow, null, false); for (let i = 0; i < 17; i++) box('siloRung', 0.4, 0.04, 0.04, r, [8.4, 1.6 + i * 0.35, z + 1.42], m.yellow, null, false); }
  const L = []; for (const s of [-1, 1]) for (const z of [-4.2, 0.4, 5]) L.push(box('hallLampS', 0.24, 0.06, 1.5, r, [s * 2.9, 5.22, z], m.lampOn, null, false)); const lamps = BABYLON.Mesh.MergeMeshes(L, true, true) || L[0]; lamps.name = 'hallLamps';
  const solids = [[-6.2, 6.2, -7.15, -6.6, 5.2], [-6.2, -5.8, -7.1, 7.1, 5.2], [5.8, 6.2, -7.1, 7.1, 5.2], [-5.9, -3.5, 3.45, 5.95, 2.8], [-5.5, -4.1, -0.1, 0.9, 1], [-5.7, -5.0, 1.65, 3.05, 1.1], [4.65, 5.6, 0.4, 1.6, 0.9], [7.0, 9.8, -3.0, -0.2, 7.5], [7.0, 9.8, -6.6, -3.8, 7.5], [3.2, 4.2, 1.1, 7.1, 2.4], [3.25, 3.35, -1.8, 0.7, 2.4], [4.05, 4.15, -1.8, 0.7, 2.4]];
  for (let i = 0; i < 4; i++) { const x = -5.8 + i * 3.867; solids.push([x - 0.15, x + 0.15, -6.8, BAY.front, F + BAY.wall]); }
  return { lamps, solids };
}
// height of a heap at (x from the middle of the box, z) for a filling f (0 … 1); 0 = floor
export function heapH(x, z, f) {
  if (f <= 0) return 0; const H = 0.12 + 2.2 * f, d = Math.hypot(x * 0.72, Math.max(0, z - (BAY.back + 0.5)));
  const n = 0.05 * Math.sin(x * 5.1 + z * 2.3) + 0.04 * Math.sin(x * 2.2 - z * 6.7 + 1.3) + 0.03 * Math.sin(x * 11 + z * 9);
  return Math.max(0, H - 0.6 * d + n * Math.min(1, H));
}
export const heapFront = (f) => { let z = BAY.back + 0.4; if (f <= 0) return z; while (z < BAY.front + 0.6 && heapH(0, z, f) > 0.3) z += 0.1; return z; };
export class HalleLive {
  constructor(scene, y0, aabb) {
    const B = BABYLON, L = LAYOUT.buyer, n = this.root = new B.TransformNode('halleLive', scene); n.position.set(L.x, y0, L.z); n.rotation.y = L.rot; this.scene = scene; this.t = 0; this.f = [-1, -1, -1]; this.mats = []; this.aabb = aabb; this.y0 = y0;
    this.cols = BAY_X.map(() => ({ minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: -99, off: true }));
    const nx = 18, nz = 28; this.nx = nx; this.nz = nz; this.heaps = BAY_X.map((x0, k) => { const q = new B.Mesh('hallHeap' + k, scene); q.parent = n; q.position.x = x0; q.isPickable = false; q.receiveShadows = true; q.setEnabled(false); return q; });
    this.rock = B.MeshBuilder.CreateIcoSphere('hallRocks', { radius: 1, subdivisions: 1, flat: true }, scene); this.rock.parent = n; this.rock.isPickable = false; this.rock.alwaysSelectAsActiveMesh = false; this.rock.material = pbr('hallRockM', { roughness: 0.95 }); this.rock.receiveShadows = true;
    this.nB = 22; this.nH = 34; const N = this.nH * 3 + this.nB; this.mtx = new Float32Array(N * 16); this.col = new Float32Array(N * 4).fill(1); this.rock.thinInstanceSetBuffer('matrix', this.mtx, 16, false); this.rock.thinInstanceSetBuffer('color', this.col, 4, false);
    this.tex = new B.DynamicTexture('hallBayTex', { width: 512, height: 512 }, scene, true); const m = new B.StandardMaterial('hallBayM', scene); m.emissiveTexture = this.tex; m.disableLighting = true; m.emissiveColor = new B.Color3(0, 0, 0); m.specularColor = new B.Color3(0, 0, 0);
    this.signs = BAY_X.map((x, k) => { const q = B.MeshBuilder.CreatePlane('hallBaySign' + k, { width: 1.5, height: 0.44 }, scene), u = q.getVerticesData && q.getVerticesData('uv'); if (u && u.length) { for (let i = 1; i < u.length; i += 2) u[i] = 1 - (k + 1 - u[i]) / 3; q.setVerticesData('uv', u); } q.parent = n; q.position.set(x, 2.68, -6.82); q.rotation.y = Math.PI; q.material = m; q.isPickable = false; return q; });
    this.flow = 0; this.ph = 0; this.key = '';
  }
  put(i, x, y, z, s, r) { const B = BABYLON; if (!this._q) { this._q = new B.Quaternion(); this._s = new B.Vector3(); this._p = new B.Vector3(); this._m = new B.Matrix(); } B.Quaternion.RotationYawPitchRollToRef(r, r * 2.3, r * 1.7, this._q); this._s.set(s, s * 0.8, s * 0.95); this._p.set(x, y, z); B.Matrix.ComposeToRef(this._s, this._q, this._p, this._m); this._m.copyToArray(this.mtx, i * 16); }
  shape(k, f) { // surface of heap k
    const { nx, nz } = this, F = HALL.floor, W = BAY.w, z0 = BAY.back, z1 = BAY.front + 0.7, pos = [], uv = [], ind = [], nor = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -W / 2 + i / nx * W, z = z0 + j / nz * (z1 - z0), h = heapH(x, z, f); pos.push(x, h > 0 ? F + h : F - 0.03, z); uv.push(x / 1.6, z / 1.6); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ind.push(a, b, c, b, d, c); }
    BABYLON.VertexData.ComputeNormals(pos, ind, nor); if (nor[1 + 3 * ((nx + 1) * 2 + 9)] < 0) { for (let i = 0; i < ind.length; i += 3) { const t = ind[i]; ind[i] = ind[i + 1]; ind[i + 1] = t; } BABYLON.VertexData.ComputeNormals(pos, ind, nor); }
    const v = new BABYLON.VertexData(); v.positions = pos; v.uvs = uv; v.indices = ind; v.normals = nor; v.applyToMesh(this.heaps[k], true);
  }
  update(dt, game, x, z, lang) {
    const L = LAYOUT.buyer, d = Math.hypot(x - L.x, z - L.z); if (d > 110) return; this.t -= dt; const on = d < 45 && game.pitT !== undefined && (game.clock || 0) - game.pitT < 3.5;
    if (this.t <= 0) { this.t = 1; const V = bayView(game.s); let dirty = false;
      V.forEach((b, k) => { const mc = this.mats[k] !== b.mat; if (!mc && Math.abs(b.f - this.f[k]) < 0.004 && (b.f > 0) === (this.f[k] > 0)) return; this.f[k] = b.f; this.mats[k] = b.mat; dirty = true; const q = this.heaps[k]; q.setEnabled(b.f > 0); if (b.f > 0) { this.shape(k, b.f); q.material = loadMat({ [b.mat]: 1 }); }
        const c = this.cols[k], fz = heapFront(b.f); c.off = b.f < 0.05; if (c.off) c.maxY = -99; else Object.assign(c, this.aabb(BAY_X[k] - BAY.w / 2, BAY_X[k] + BAY.w / 2, BAY.back, fz, HALL.floor + 2)); 
        const C = BABYLON.Color3.FromHexString(MATERIALS[b.mat].color || '#888888').toLinearSpace(), R = (i, s) => { const v = Math.sin((i + k * 97) * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
        for (let i = 0; i < this.nH; i++) { const X = (R(i, 1) - 0.5) * (BAY.w - 0.2), Z = BAY.back + 0.2 + R(i, 2) ** 0.7 * (BAY.front + 0.8 - BAY.back), h = heapH(X, Z, b.f), sh = 0.75 + R(i, 5) * 0.5, j = k * this.nH + i; this.put(j, BAY_X[k] + X, HALL.floor + h + 0.02, Z, h > 0.03 ? 0.05 + R(i, 3) * 0.1 : 0, R(i, 4) * 6); this.col.set([C.r * sh, C.g * sh, C.b * sh, 1], j * 4); } });
      if (dirty) { this.rock.thinInstanceBufferUpdated('matrix'); this.rock.thinInstanceBufferUpdated('color'); if (this.rock.thinInstanceRefreshBoundingInfo) this.rock.thinInstanceRefreshBoundingInfo(false); }
      const de = lang !== 'en', key = lang + V.map((b) => b.mat + (b.kg < 1000 ? Math.round(b.kg / 10) : 'x' + Math.round(b.kg / 100))).join(); if (key !== this.key) { this.key = key; const c = this.tex.getContext(), nf = (v, k) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: k }); c.textAlign = 'center'; c.textBaseline = 'middle'; V.forEach((b, k) => { const y = k * 512 / 3, h = 512 / 3; c.fillStyle = '#e8c35a'; c.fillRect(0, y, 512, h + 1); c.fillStyle = '#23303b'; c.font = `800 ${h * 0.42}px Inter, Arial, sans-serif`; c.fillText(tn(MATERIALS[b.mat].name).toUpperCase(), 256, y + h * 0.37, 480); c.font = `600 ${h * 0.24}px Inter, Arial, sans-serif`; c.fillText(b.kg < 1000 ? `${nf(Math.round(b.kg / 10) * 10, 0)} kg` : `${nf(b.kg / 1000, 1)} t`, 256, y + h * 0.78, 480); }); this.tex.update(); } }
    // lumps on the belt from the Annahme while it is selling
    if (on || this.flow > 0) { this.flow = Math.max(0, Math.min(1, this.flow + (on ? dt * 2 : -dt * 0.6))); this.ph = (this.ph + dt * 0.13) % 1; const o = this.nH * 3, pm = game.pitMat && MATERIALS[game.pitMat] ? game.pitMat : 'erde';
      if (this.pm !== pm) { this.pm = pm; const C = BABYLON.Color3.FromHexString(MATERIALS[pm].color || '#888888').toLinearSpace(); for (let i = 0; i < this.nB; i++) { const sh = 0.75 + (i * 0.37 % 1) * 0.5; this.col.set([C.r * sh, C.g * sh, C.b * sh, 1], (o + i) * 4); } this.rock.thinInstanceBufferUpdated('color'); }
      for (let i = 0; i < this.nB; i++) { const f = (i / this.nB + this.ph) % 1, u = Math.min(1, f / 0.93), g = Math.max(0, f - 0.93) / 0.07; this.put(o + i, BELT.x + Math.sin(i * 7.3) * 0.22, BELT.y0 + 0.13 + (BELT.y1 - BELT.y0) * u - g * g * 1.6, BELT.z0 + (BELT.z1 - BELT.z0) * u - g * 0.35, this.flow * (0.07 + (i * 0.61 % 1) * 0.06), i * 1.9); } this.rock.thinInstanceBufferUpdated('matrix'); }
  }
}
