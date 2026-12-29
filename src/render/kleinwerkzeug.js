// Spoon, toy shovel and garden trowel (0.5.324): own geometry with worn surfaces. The fist closes around the origin, the tool extends
// along -y, the hollow side looks to +z. One draw call for the spoon and the toy shovel, two for the trowel.
import { Geo, toolMats, steelMat } from './schaufel.js';
import { handMat } from './hacke.js';
import { pbr, canvasTexture } from './materials.js';

const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// sun-bleached plastic: v < 0.7 red (blade), above yellow (handle)
function plasticMat(scene) {
  if (scene.dttcToy) return scene.dttcToy;
  const N = 512, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N; let s = 91; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, E = N * 0.7;
  g.fillStyle = '#b8291f'; g.fillRect(0, 0, N, E); g.fillStyle = '#d99a1c'; g.fillRect(0, E, N, N - E);
  const blot = (n, col, a, r0, r1, y0, y1) => { for (let i = 0; i < n; i++) { const x = R() * N, y = y0 + R() * (y1 - y0), w = r0 + R() * (r1 - r0), G = g.createRadialGradient(x, y, 0, x, y, w); G.addColorStop(0, `rgba(${col},${a})`); G.addColorStop(1, `rgba(${col},0)`); g.save(); g.beginPath(); g.rect(0, y0, N, y1 - y0); g.clip(); g.fillStyle = G; g.fillRect(x - w, y - w, 2 * w, 2 * w); g.restore(); } };
  blot(34, '226,120,100', 0.2, 30, 90, 0, E); blot(16, '244,214,140', 0.25, 20, 60, E, N);
  blot(60, '92,64,40', 0.42, 8, 40, 0, E); blot(26, '96,68,42', 0.4, 6, 26, E, N); // dried soil
  const G = g.createLinearGradient(0, E * 0.72, 0, E); G.addColorStop(0, 'rgba(236,190,176,0)'); G.addColorStop(1, 'rgba(236,190,176,0.55)'); g.fillStyle = G; g.fillRect(0, E * 0.72, N, E * 0.28); // rubbed pale at the edge
  for (let i = 0; i < 300; i++) { const x = R() * N, y = E * (1 - R() * R() * 0.95), l = 10 + R() * 60; g.strokeStyle = R() < 0.7 ? `rgba(246,206,196,${0.12 + R() * 0.3})` : `rgba(70,16,12,${0.1 + R() * 0.25})`; g.lineWidth = 0.6 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 18, Math.max(0, y - l)); g.stroke(); }
  return (scene.dttcToy = pbr('spielzeug', { tex: canvasTexture('spielzeugT', c, { invertY: false }), roughness: 0.55 }));
}
// a sheet with thickness: f(u -1 … 1 across, v 0 … 1 down) → [x, y, z], uv(u, v)
function plate(G, f, uv, T, nu = 22, nv = 24) {
  const row = (b) => 1 - Math.pow(1 - b, 1.8); // (closer rows towards the tip, so it is round)
  for (const s of [1, -1]) G.grid(nu, nv, (a, b) => { const u = a * 2 - 1, v = row(b), q = f(u, v); return [q[0], q[1], q[2] + s * T, ...uv(u, v)]; }, () => [0, 0, s]);
  const rim = []; for (let i = 0; i <= nv; i++) rim.push([-1, row(i / nv)]); for (let i = 1; i <= 14; i++) rim.push([-1 + i / 7, 1]); for (let i = 1; i <= nv; i++) rim.push([1, row(1 - i / nv)]); for (let i = 1; i <= 14; i++) rim.push([1 - i / 7, 0]);
  const m = f(0, 0.45); G.grid(1, rim.length - 1, (a, b) => { const [u, v] = rim[Math.round(b * (rim.length - 1))], q = f(u, v); return [q[0], q[1], q[2] + (a * 2 - 1) * T, ...uv(u * 0.98, v)]; }, (q) => [q[0], q[1] - m[1], 0]);
}
export const SMALL = ['loeffel', 'kinderschaufel', 'gartenschaufel'];
// surfaces of the three blades
const bowl = (a, r) => { const y = Math.cos(a) * r, w = 0.0275 * (1 + 0.13 * y); return [Math.sin(a) * r * w, -0.166 + y * 0.041, 0.004 - 0.0135 * (1 - r * r) - 0.05 * (y * 0.041)]; };
const toy = (u, v) => { const w = v < 0.12 ? 0.052 + 0.021 * Math.sin(v / 0.12 * Math.PI / 2) : (0.073 - 0.004 * v) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.62) / 0.38), 2.6)), 0.5), x = u * w, rib = [-0.5, 0, 0.5].reduce((q, c) => q + Math.exp(-(((u - c) / 0.07) ** 2)), 0);
  return [x, -0.205 - 0.172 * v, -0.016 + 0.026 * Math.pow(Math.abs(u), 5) * (1 - 0.75 * v) + 0.026 * Math.pow(1 - v, 9) + 0.034 * v * v - 0.0035 * rib * ss(0.06, 0.2, v) * (1 - ss(0.6, 0.78, v))]; };
const trowel = (u, v) => { const w = v < 0.2 ? 0.017 + 0.0255 * Math.pow(Math.sin(v / 0.2 * Math.PI / 2), 0.8) : 0.0425 * Math.pow(Math.max(0, 1 - Math.pow((v - 0.2) / 0.8, 2)), 0.72), x = u * w;
  return [x, -0.122 - 0.166 * v, -0.026 + 0.36 * w * u * u * (1 - 0.3 * v) + 0.03 * v * v - 0.006 * Math.exp(-((x / 0.009) ** 2)) * (1 - ss(0, 0.55, v))]; };

export function buildSmall(id, scene, name = 'tool') {
  const root = new BABYLON.TransformNode(name + '_' + id, scene), own = name === 'vmTool', mine = (m) => (own ? handMat(scene, m) : m), S = new Geo();
  if (id === 'loeffel') { // an old soup spoon
    const uv = (a, r) => [0.5 + 0.46 * Math.sin(a) * r, 0.62 - 0.34 * Math.cos(a) * r];
    for (const s of [1, -1]) S.grid(36, 12, (a, b) => { const q = bowl(a * 2 * Math.PI, b); return [q[0], q[1], q[2] + s * 0.0008, ...uv(a * 2 * Math.PI, b)]; }, () => [0, 0, s]);
    S.grid(36, 2, (a, b) => { const q = bowl(a * 2 * Math.PI, 1), t = (b - 0.5) * Math.PI; return [q[0] * (1 + 0.03 * Math.cos(t)), -0.166 + (q[1] + 0.166) * (1 + 0.03 * Math.cos(t)), q[2] + Math.sin(t) * 0.0011, 0.5, 0.97]; }, (q) => [q[0], q[1] + 0.166, 0]);
    // flat handle: broad at the end, thin and strong at the neck, bent a little by the digging
    const P = []; for (let i = 0; i <= 26; i++) { const k = i / 26, y = 0.072 - k * 0.206, end = ss(0.3, 0, k), round = Math.sqrt(Math.min(1, k / 0.05 + 0.12)); P.push([0.0025 * Math.sin(k * Math.PI), y, 0.001 + 0.0085 * Math.sin(k * Math.PI) - 0.008 * ss(0.86, 1, k) + 0.004 * end, (0.0046 + 0.0058 * end + 0.0014 * ss(0.85, 1, k)) * round, 0.0018 + 0.0014 * ss(0.35, 0.8, k)]); }
    S.tube(P, 14, (a, b) => [0.1 + a * 0.8, 0.1 + b * 0.5]);
    S.mesh('loeffelStahl', scene, root, mine(steelMat(scene, 0.3))); return root;
  }
  if (id === 'kinderschaufel') { // a beach shovel, bleached by the sun
    plate(S, toy, (u, v) => [0.5 + u * 0.46, 0.02 + v * 0.66], 0.0014, 40, 26);
    const yel = (a, b) => [a, 0.73 + b * 0.25], P = []; for (let i = 0; i <= 20; i++) { const k = i / 20, y = 0.03 - k * 0.252; P.push([0, y, -0.002 - 0.02 * ss(0.6, 1, k), 0.0118 + 0.0022 * ss(0.62, 0.9, k) + 0.0011 * Math.max(0, Math.sin(k * 60)) * ss(0.55, 0.4, k), 0.0112 - 0.003 * ss(0.85, 1, k)]); }
    S.tube(P, 14, yel);
    // ring at the end to hang it up
    const Q = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * 2 * Math.PI; Q.push([Math.cos(a) * 0.024, 0.056 + Math.sin(a) * 0.022, -0.002, 0.0068, 0.0074]); } S.tube(Q, 10, yel, false);
    // the shaft runs out as a rib on the back of the blade
    const B = []; for (let i = 0; i <= 8; i++) { const v = i / 8 * 0.42; B.push([0, -0.209 - 0.172 * v, Math.min(-0.013, toy(0, v)[2]) - 0.008 * (1 - i / 8) - 0.001, 0.0105 * (1 - 0.6 * i / 8), 0.0072 * (1 - i / 8) + 0.0012]); } S.tube(B, 12, (a, b) => [a, 0.05 + b * 0.3]);
    S.mesh('spielzeug', scene, root, mine(plasticMat(scene))); return root;
  }
  const W = new Geo(), M = toolMats(scene, 1); // garden trowel: steel blade on a bent neck, turned ash handle
  plate(S, trowel, (u, v) => [0.5 + u * 0.47, 0.02 + v * 0.96], 0.0011);
  const N = []; for (let i = 0; i <= 18; i++) { const k = i / 18, y = -0.052 - k * 0.112, v = Math.max(0, (-0.122 - y) / 0.166); N.push([0, y, v > 0 ? trowel(0, v)[2] - 0.001 : -0.027 * ss(-0.068, -0.12, y), 0.0062 + 0.0035 * ss(0.55, 0.8, k) * (1 - ss(0.8, 1, k)) , 0.0062 * (1 - 0.78 * ss(0.6, 1, k))]); }
  S.tube(N, 14, (a, b) => [0.1 + a * 0.8, 0.05 + b * 0.35]);
  S.tube([[0, -0.066, 0, 0.0105], [0, -0.064, 0, 0.0132], [0, -0.046, 0, 0.0142], [0, -0.038, 0, 0.0146], [0, -0.037, 0, 0.0135]], 18, (a, b) => [a, 0.75 + b * 0.2]);
  const H = [[0.074, 0.0085], [0.0725, 0.0125], [0.066, 0.0152], [0.054, 0.0158], [0.036, 0.0148], [0.016, 0.0152], [-0.004, 0.0162], [-0.022, 0.0155], [-0.033, 0.0138], [-0.042, 0.0134]].map(([y, r]) => [0, y, 0, r, r * 0.97]);
  W.tube(H, 20, (a, b) => [a, 0.02 + b * 0.5]);
  for (const y of [0.058, 0.052]) W.tube([[0, y + 0.0012, 0, 0.0153], [0, y, 0, 0.0163], [0, y - 0.0012, 0, 0.0153]], 18, () => [0.5, 0.05], false); // turned rings
  S.mesh('kelleStahl', scene, root, mine(M.steel)); W.mesh('kelleHolz', scene, root, mine(M.wood)); return root;
}
