// Shovel and spade (0.5.322): own geometry with worn steel and ash wood. Grip at the origin (crossbar along x),
// the tool extends along -y, the working side of the blade looks to +z. Two draw calls each (steel, wood).
import { pbr, canvasTexture } from './materials.js';

const rnd = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// steel: v = 0 at the shoulder … 1 at the edge. wear 0 = new, 1 = used for years
function steelMaps(wear, seed) {
  const N = 512, [c, g] = canvas(N, N), [r, q] = canvas(N, N), R = rnd(seed);
  g.fillStyle = wear > 0.5 ? '#6d6f70' : '#8b9196'; g.fillRect(0, 0, N, N); q.fillStyle = 'rgb(0,120,205)'; q.fillRect(0, 0, N, N);
  const blot = (n, col, a, r0, r1, y0, y1, rough) => { for (let i = 0; i < n; i++) { const x = R() * N, y = (y0 + R() * (y1 - y0)) * N, w = r0 + R() * (r1 - r0), G = g.createRadialGradient(x, y, 0, x, y, w); G.addColorStop(0, `rgba(${col},${a})`); G.addColorStop(1, `rgba(${col},0)`); g.fillStyle = G; g.fillRect(x - w, y - w, 2 * w, 2 * w);
    if (rough) { const Q = q.createRadialGradient(x, y, 0, x, y, w); Q.addColorStop(0, `rgba(0,${rough[0]},${rough[1]},${a})`); Q.addColorStop(1, `rgba(0,${rough[0]},${rough[1]},0)`); q.fillStyle = Q; q.fillRect(x - w, y - w, 2 * w, 2 * w); } } };
  blot(60, '40,44,48', 0.22, 20, 70, 0, 1); blot(40, '190,196,200', 0.12, 20, 60, 0, 1);
  if (wear > 0) {
    // rust under the shoulder and in the hollow, dried soil on top of it
    blot(Math.round(90 * wear), '104,58,30', 0.5, 6, 42, -0.02, 0.36, [225, 40]); blot(Math.round(60 * wear), '146,84,40', 0.4, 3, 16, 0, 0.5, [230, 30]);
    blot(Math.round(46 * wear), '96,72,48', 0.55, 10, 46, 0.1, 0.72, [245, 0]);
    // the earth has polished the lower half
    const P = g.createLinearGradient(0, N * 0.45, 0, N); P.addColorStop(0, 'rgba(196,200,203,0)'); P.addColorStop(0.75, `rgba(160,165,169,${0.6 * wear})`); P.addColorStop(1, 'rgba(176,181,185,0.9)'); g.fillStyle = P; g.fillRect(0, 0, N, N);
    const S = q.createLinearGradient(0, N * 0.45, 0, N); S.addColorStop(0, 'rgba(0,80,225,0)'); S.addColorStop(1, 'rgba(0,112,225,0.9)'); q.fillStyle = S; q.fillRect(0, 0, N, N);
  }
  for (let i = 0; i < 130 + 260 * wear; i++) { const x = R() * N, y = N * (1 - R() * R() * 0.95), l = 14 + R() * 90, d = (R() - 0.5) * 16; g.strokeStyle = R() < 0.6 ? `rgba(232,235,237,${0.1 + R() * 0.28})` : `rgba(30,32,34,${0.1 + R() * 0.25})`; g.lineWidth = 0.6 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - l); g.stroke(); }
  return [c, r];
}
// ash: grain along v, dark where the hands hold it
function woodMap(wear, seed) {
  const W = 256, H = 1024, [c, g] = canvas(W, H), R = rnd(seed); g.fillStyle = wear > 0.5 ? '#8f6840' : '#bd9058'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) { const x = R() * W, a = 0.06 + R() * 0.2, w = 0.6 + R() * 2.6, k = 3 + R() * 7, f = 0.002 + R() * 0.004, p = R() * 6; g.strokeStyle = R() < 0.72 ? `rgba(92,56,26,${a})` : `rgba(236,204,152,${a})`; g.lineWidth = w; g.beginPath(); for (let y = 0; y <= H; y += 32) g[y ? 'lineTo' : 'moveTo'](x + Math.sin(y * f + p) * k, y); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(70,42,20,${0.1 + R() * 0.25})`; g.fillRect(R() * W, R() * H, 1, 4 + R() * 14); }
  if (wear > 0) {
    for (const [y, h] of [[0, 210], [400, 260]]) { const G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, y ? 'rgba(58,36,20,0)' : 'rgba(58,36,20,0.55)'); G.addColorStop(0.5, `rgba(58,36,20,${0.5 * wear})`); G.addColorStop(1, 'rgba(58,36,20,0)'); g.fillStyle = G; g.fillRect(0, y, W, h); }
    const G = g.createLinearGradient(0, H * 0.72, 0, H); G.addColorStop(0, 'rgba(84,62,42,0)'); G.addColorStop(1, `rgba(76,56,38,${0.75 * wear})`); g.fillStyle = G; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26 * wear; i++) { const x = R() * W, y = R() * H; g.strokeStyle = `rgba(48,28,14,${0.35 + R() * 0.3})`; g.lineWidth = 1 + R() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 22, y + (R() - 0.5) * 16); g.stroke(); }
  }
  return c;
}
// the tool in your hands needs materials of its own (same pictures): the ground cuts it off while it bites, see viewmodel.js
export const ownMat = (m) => { const q = pbr(m.name + 'Vm', m.albedoTexture ? { tex: m.albedoTexture } : {}); q.albedoColor = m.albedoColor.clone(); for (const k of ['metallicTexture', 'metallic', 'roughness', 'useRoughnessFromMetallicTextureAlpha', 'useRoughnessFromMetallicTextureGreen', 'useMetallnessFromMetallicTextureBlue']) q[k] = m[k]; return q; };
export function steelMat(scene, wear) {
  const key = 'dttcSteel' + wear; if (scene[key]) return scene[key];
  const [sc, sr] = steelMaps(wear, 77), steel = pbr('schaufelStahl', { tex: canvasTexture('schaufelStahlT', sc, { invertY: false }) });
  steel.metallicTexture = canvasTexture('schaufelStahlR', sr, { invertY: false, linear: true }); steel.metallic = 0.72; steel.roughness = 1; steel.useRoughnessFromMetallicTextureAlpha = false; steel.useRoughnessFromMetallicTextureGreen = true; steel.useMetallnessFromMetallicTextureBlue = true;
  return (scene[key] = steel);
}
export function toolMats(scene, wear, own) {
  const key = 'dttcSpade' + wear + (own ? 'Vm' : ''); if (scene[key]) return scene[key];
  if (own) { const A = toolMats(scene, wear); return (scene[key] = { steel: ownMat(A.steel), wood: ownMat(A.wood) }); }
  const steel = steelMat(scene, wear);
  const wood = pbr('schaufelHolz', { tex: canvasTexture('schaufelHolzT', woodMap(wear, 31), { invertY: false }), roughness: wear > 0.5 ? 0.62 : 0.5 });
  return (scene[key] = { steel, wood });
}

// collects smooth grids; every grid gets its own normals, so edges between them stay sharp
export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  // out(p): roughly which way is outside; the faces are turned that way
  grid(nu, nv, f, out) {
    const p = [], u = [], ix = [], b = this.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); u.push(q[3], q[4]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    const n = new Float32Array(p.length); BABYLON.VertexData.ComputeNormals(p, ix, n);
    let sum = 0; for (let k = 0; k < p.length; k += 3) { const o = out([p[k], p[k + 1], p[k + 2]]); sum += n[k] * o[0] + n[k + 1] * o[1] + n[k + 2] * o[2]; }
    if (sum < 0) { for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; for (let k = 0; k < n.length; k++) n[k] = -n[k]; }
    // closed around (first = last column): one normal
    const at = (k) => [p[3 * k], p[3 * k + 1], p[3 * k + 2]], same = (a, c) => Math.hypot(...at(a).map((v, k) => v - at(c)[k])) < 1e-6;
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), c = a + nu; if (same(a, c) && !same(a, a + 1)) { const s = [0, 1, 2].map((k) => n[3 * a + k] + n[3 * c + k]), l = Math.hypot(...s) || 1; for (const e of [a, c]) for (let k = 0; k < 3; k++) n[3 * e + k] = s[k] / l; } }
    this.p.push(...p); this.n.push(...n); this.u.push(...u); this.i.push(...ix.map((x) => x + b));
  }
  // tube along points [x, y, z, rx, rz?]: cross-section oval, frame from the direction
  tube(P, seg, uv, caps = true) {
    const N = P.length - 1, dir = P.map((_, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(N, i + 1)], d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); });
    const ring = (i, w, k = 1) => { const d = dir[i], ref = Math.abs(d[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], X = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]], l = Math.hypot(...X), x = X.map((v) => v / l), z = [x[1] * d[2] - x[2] * d[1], x[2] * d[0] - x[0] * d[2], x[0] * d[1] - x[1] * d[0]], q = P[i], a = w * 2 * Math.PI, rx = q[3] * k, rz = (q[4] ?? q[3]) * k; return [0, 1, 2].map((e) => q[e] + x[e] * Math.cos(a) * rx + z[e] * Math.sin(a) * rz); };
    this.grid(seg, N, (a, b) => { const i = Math.round(b * N); return [...ring(i, a), ...uv(a, i / N)]; }, (q) => { let b = 0, e = 1e9; P.forEach((c, i) => { const l = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]); if (l < e) { e = l; b = i; } }); return [q[0] - P[b][0], q[1] - P[b][1], q[2] - P[b][2]]; });
    if (caps) for (const i of [0, N]) this.grid(seg, 2, (a, b) => { const s = b * Math.PI / 2, d = dir[i], h = P[i][3] * 0.35 * Math.sin(s) * (i ? 1 : -1), q = ring(i, a, Math.cos(s)); return [q[0] + d[0] * h, q[1] + d[1] * h, q[2] + d[2] * h, ...uv(a, i / N)]; }, () => dir[i].map((v) => (i ? v : -v)));
  }
  rivet(x, y, z, side, r = 0.0052) { this.grid(10, 3, (a, b) => { const t = a * 2 * Math.PI, s = b * Math.PI / 2; return [x + Math.cos(t) * r * Math.cos(s), y + Math.sin(t) * r * Math.cos(s), z + side * r * 0.6 * Math.sin(s), 0.5 + 0.03 * Math.cos(t), 0.93 + 0.03 * b]; }, () => [0, 0, side]); }
  mesh(name, scene, root, mat) { const m = new BABYLON.Mesh(name, scene), v = new BABYLON.VertexData(); v.positions = this.p; v.normals = this.n; v.uvs = this.u; v.indices = this.i; v.applyToMesh(m); m.parent = root; m.material = mat; m.receiveShadows = true; m.isPickable = false; return m; }
}
const TOP = { schaufel: -0.93, spaten: -0.775 }, HIGH = { schaufel: 0.32, spaten: 0.285 };
export const LIFT = { schaufel: 0.36, spaten: 0.2 }; // the blade is bent forward against the shaft (rad), as on real ones: it lies flat on the ground and you see into it
const sheet = (id, u, v) => { const q = flatSheet(id, u, v), d = TOP[id] - q[1], k = LIFT[id] * Math.min(1, Math.max(0, v) * 6 + 0.35), c = Math.cos(k), s = Math.sin(k); return [q[0], TOP[id] - d * c + q[2] * s, q[2] * c + d * s]; };
// the sheet: u -1 … 1 across, v 0 … 1 down
function flatSheet(id, u, v) {
  if (id === 'schaufel') {
    const w = v < 0.3 ? 0.119 + 0.013 * Math.sin(v / 0.3 * Math.PI / 2) : 0.132 * Math.pow(Math.max(0, 1 - Math.pow((v - 0.3) / 0.7, 2.3)), 0.62), x = u * w, crown = 0.016 * u * u * (1 - v);
    return [x, TOP[id] - crown - v * (HIGH[id] - crown), 0.42 * w * u * u * (1 - 0.35 * v) * 0.62 - 0.012 + 0.05 * v * v - 0.017 * Math.exp(-((x / 0.021) ** 2)) * Math.max(0, 1 - v / 0.62)];
  }
  const w = 0.093 - 0.009 * v, x = u * w; return [x, TOP[id] - v * (HIGH[id] - 0.016 * u * u), 0.011 * u * u - 0.012 + 0.012 * v * v - 0.011 * Math.exp(-((x / 0.019) ** 2)) * Math.max(0, 1 - v / 0.55)];
}
export function buildShovel(id, scene, name = 'tool', wear = 1) {
  const root = new BABYLON.TransformNode(name + '_' + id, scene), S = new Geo(), W = new Geo(), M = toolMats(scene, wear, name === 'vmTool'), sp = id === 'spaten', T = 0.0013, top = TOP[id];
  const end = (b) => (sp ? b : 1 - Math.pow(1 - b, 1.9)); // (closer rows towards the tip, so it is round)
  const su = (u) => 0.5 + u * 0.48, sv = (v) => 0.02 + v * 0.96;
  for (const s of [1, -1]) S.grid(26, 26, (a, b) => { const u = a * 2 - 1, v = end(b), q = sheet(id, u, v); return [q[0], q[1], q[2] + s * T, su(u), sv(v)]; }, () => [0, 0, s]);
  // the edge all around has thickness
  const rim = []; for (let i = 0; i <= 20; i++) rim.push([-1, i / 20]); for (let i = 1; i <= 20; i++) rim.push([-1 + i / 10, 1]); for (let i = 1; i <= 20; i++) rim.push([1, 1 - i / 20]);
  S.grid(1, rim.length - 1, (a, b) => { const [u, v] = rim[Math.round(b * (rim.length - 1))], q = sheet(id, u, end(v)); return [q[0], q[1], q[2] + (a * 2 - 1) * T, 0.5, 0.99]; }, (q) => [q[0], q[1] - top + 0.12, 0]);
  // treads for the foot: the sheet is rolled over (shovel) or a flat step (spade)
  for (const s of [-1, 1]) {
    const L = []; for (let i = 0; i <= 8; i++) { const u = s * (sp ? 0.26 + 0.74 * i / 8 : 0.3 + 0.66 * i / 8), q = sheet(id, u, 0); L.push([q[0], q[1] + 0.001, q[2] - (sp ? 0.007 : 0.003), sp ? 0.0032 : 0.0052, sp ? 0.0105 : 0.0052]); }
    S.tube(L, 10, (a) => [0.2 + a * 0.6, 0.95]);
  }
  // socket: round at the shaft, runs out flat on the back of the sheet
  const so = []; for (let i = 0; i <= 12; i++) { const k = i / 12, y = top + 0.155 - k * (0.155 + HIGH[id] * 0.4), on = Math.max(0, (top - y) / (HIGH[id] * 0.4)); so.push([0, y, on > 0 ? sheet(id, 0, on * 0.4)[2] - 0.002 : -0.012, 0.0215 - 0.004 * on, on > 0 ? 0.019 * (1 - on) + 0.002 : 0.0215]); }
  for (const q of so) if (q[1] > top) q[2] = -0.02 * Math.max(0, 1 - (q[1] - top) / 0.1) - 0.004; S.tube(so, 18, (a, b) => [0.1 + a * 0.8, 0.04 + b * 0.3]);
  S.tube([[0, top + 0.158, -0.004, 0.0228], [0, top + 0.149, -0.004, 0.0228]], 18, (a) => [a, 0.9]);
  for (const y of sp ? [0.13] : [0.128, 0.085]) S.rivet(0, top + y, sp ? 0.0175 : 0.0172, 1);
  const y0 = sp ? -0.012 : -0.118, y1 = top + 0.14, mid = (y) => { const k = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))); return [-0.003 * k + 0.007 * Math.sin(k * Math.PI), Math.sin(k * Math.PI)]; }; // middle of the shaft and how much thicker it is there
  if (sp) for (const s of [1, -1]) { // long straps up the shaft
    S.grid(6, 10, (a, b) => { const t = (a - 0.5) * 1.5, y = top + 0.15 + b * 0.2, w = b > 0.9 ? 1 - (b - 0.9) * 6 : 1; const [zc, th] = mid(y); return [Math.sin(t * w) * (0.0182 + 0.0022 * th), y, zc + s * Math.cos(t * w) * (0.0188 + 0.002 * th), 0.2 + a * 0.6, 0.12 + b * 0.5]; }, () => [0, 0, s]);
    for (const y of [0.19, 0.255, 0.32]) { const [zc, th] = mid(top + y); S.rivet(0, top + y, zc + s * (0.0186 + 0.002 * th), s); }
  }
  // shaft: slightly oval, a little bent like real ash
  const sh = []; for (let i = 0; i <= 14; i++) { const k = i / 14, y = y0 + (y1 - y0) * k; sh.push([0, y, mid(y)[0], 0.0162 + 0.0022 * Math.sin(k * Math.PI) + (sp ? 0.001 : 0), 0.0176 + 0.002 * Math.sin(k * Math.PI)]); }
  W.tube(sh, 16, (a, b) => [a, 0.1 + b * 0.9]);
  if (sp) { // T-grip of wood with a steel collar
    const B = []; for (let i = 0; i <= 12; i++) { const k = i / 6 - 1; B.push([k * 0.064, 0.002 + 0.004 * k * k, 0, 0.0158 + 0.0026 * (1 - k * k) * (1 - k * k) - 0.0028 * k ** 6, 0.0158 - 0.0028 * k ** 6]); }
    W.tube(B, 14, (a, b) => [a, b * 0.16]); S.tube([[0, -0.02, 0, 0.0198, 0.0204], [0, -0.052, 0.001, 0.019, 0.0198]], 16, (a, b) => [a, 0.1 + b * 0.2]); S.rivet(0, -0.036, 0.0204, 1);
  } else { // D-grip: steel fork, wooden crossbar
    S.tube([[0, -0.168, 0.002, 0.0198, 0.0206], [0, -0.125, 0.001, 0.0196, 0.0204], [0, -0.108, 0, 0.015, 0.016]], 16, (a, b) => [a, 0.1 + b * 0.2]); S.rivet(0, -0.148, 0.0224, 1);
    for (const s of [-1, 1]) { const A = []; for (let i = 0; i <= 12; i++) { const k = i / 12, x = 0.004 + 0.058 * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2); A.push([s * x, -0.122 + 0.128 * Math.pow(k, 1.25), 0, 0.0072, 0.0098]); } S.tube(A, 10, (a, b) => [a, 0.15 + b * 0.5]); }
    const B = []; for (let i = 0; i <= 10; i++) { const k = i / 5 - 1; B.push([k * 0.0585, 0, 0, 0.0135 + 0.002 * (1 - k * k)]); } W.tube(B, 14, (a, b) => [a, b * 0.16]);
    for (const s of [-1, 1]) S.tube([[s * 0.0595, 0, 0, 0.0125], [s * 0.0675, 0, 0, 0.0105]], 14, () => [0.5, 0.9]);
  }
  S.mesh('schaufelStahl', scene, root, M.steel); W.mesh('schaufelHolz', scene, root, M.wood);
  return root;
}
