// Used look for painted housings, bare metal and rubber: painted pictures (own work) and how they are laid on. Shared by the electric tools and the tunnel excavator.
import { canvasTexture } from './materials.js';
const TAU = Math.PI * 2;
// used look (0.5.326): one painted tile per material, laid on from the side the face looks to
const rnd = (seed) => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
function tile(kind) {
  const N = 512, c = document.createElement('canvas'), g = c.getContext('2d'), R = rnd({ lack: 71, metall: 137, gummi: 211, blech: 43 }[kind]); c.width = c.height = N; g.fillStyle = kind === 'gummi' ? '#a9a59f' : '#f1efec'; g.fillRect(0, 0, N, N);
  const wrap = (x, y, w, f) => { for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) if (x + ox > -w && x + ox < N + w && y + oy > -w && y + oy < N + w) f(x + ox, y + oy); };
  const blot = (n, col, a, r0, r1) => { for (let k = 0; k < n; k++) { const w = r0 + R() * (r1 - r0); wrap(R() * N, R() * N, w, (x, y) => { const G = g.createRadialGradient(x, y, 0, x, y, w); G.addColorStop(0, `rgba(${col},${a})`); G.addColorStop(1, `rgba(${col},0)`); g.fillStyle = G; g.fillRect(x - w, y - w, 2 * w, 2 * w); }); } };
  const line = (n, col, l0, l1, w0) => { for (let k = 0; k < n; k++) { const l = l0 + R() * (l1 - l0), a = R() * TAU, W = w0 * (0.5 + R()), al = 0.25 + R() * 0.5; wrap(R() * N, R() * N, l, (x, y) => { g.strokeStyle = `rgba(${col},${al})`; g.lineWidth = W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }); } };
  if (kind === 'gummi') { blot(40, '230,214,190', 0.35, 20, 80); blot(30, '60,56,52', 0.35, 20, 60); line(60, '240,230,214', 6, 40, 1.2); return c; }
  if (kind === 'blech') { // large painted sheets: washed-down dirt, dull patches, long scratches, few chips
    blot(16, '150,128,98', 0.3, 60, 170); blot(26, '96,74,52', 0.3, 14, 60); blot(10, '255,252,240', 0.35, 50, 130); for (let k = 0; k < 46; k++) { const l = 40 + R() * 190, W = 3 + R() * 12, a = 0.08 + R() * 0.19; wrap(R() * N, R() * N, l, (x, y) => { const G = g.createLinearGradient(0, y, 0, y + l); G.addColorStop(0, `rgba(84,62,42,${a})`); G.addColorStop(1, 'rgba(84,62,42,0)'); g.fillStyle = G; g.fillRect(x, y, W, l); }); }
    line(46, '70,62,54', 10, 90, 0.8); line(40, '255,253,244', 10, 80, 0.8);
    for (let k = 0; k < 17; k++) { const w = 1.5 + R() * R() * 7, n = 2 + Math.floor(R() * 4), X = R() * N, Y = R() * N; for (let i = 0; i < n; i++) { const r = w * (0.4 + R() * 0.8); wrap(X + (R() - 0.5) * w * 8, Y + (R() - 0.5) * w * 4, r * 3, (x, y) => { g.fillStyle = 'rgba(255,252,238,0.6)'; g.beginPath(); g.ellipse(x - 0.8, y - 0.8, r * 1.5, r, 0.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(92,78,66,0.85)'; g.beginPath(); g.ellipse(x, y, r * 1.4, r * 0.9, 0.4, 0, TAU); g.fill(); }); } }
    return c;
  }
  blot(26, '120,96,70', 0.34, 40, 120); blot(46, '88,66,46', 0.36, 10, 42); // dried soil and grease
  if (kind === 'metall') { blot(34, '150,84,44', 0.42, 6, 34); line(190, '70,72,76', 14, 90, 0.9); line(120, '255,255,255', 10, 70, 0.9); return c; }
  line(90, '60,56,52', 8, 60, 1.1); line(60, '255,255,250', 8, 50, 1);
  for (let k = 0; k < 42; k++) { const w = 2 + R() * R() * 13; wrap(R() * N, R() * N, w * 2, (x, y) => { const q = rnd(k * 97 + 5); const P = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, r = w * (0.5 + q() * 0.7); return [x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r]; }); // chips down to the primer
    for (const [o, col] of [[1.2, 'rgba(255,252,240,0.55)'], [0, 'rgba(74,70,66,0.92)']]) { g.fillStyle = col; g.beginPath(); P.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a - o, b - o)); g.closePath(); g.fill(); } }); }
  return c;
}
const cache = {};
export function usedTex(scene, kind) { const c = cache[kind]; if (c && c.scene === scene) return c.tex; return (cache[kind] = { scene, tex: canvasTexture('used_' + kind, tile(kind)) }).tex; }
// texture coordinates from the position, seen from the side a face looks to (per = tiles per metre)
export function lay(g, per = 4) { // one side for all corners of a face, otherwise the picture is twisted across it
  const last = g.p.length / 3, starts = [...new Set(g.i.filter((_, k) => k % 3 === 0))].sort((a, b) => a - b);
  starts.forEach((b, k) => { const e = starts[k + 1] ?? last, m = [0, 0, 0]; for (let i = b; i < e; i++) for (let j = 0; j < 3; j++) m[j] += g.n[i * 3 + j]; const [A, B, C] = m.map(Math.abs);
    for (let i = b; i < e; i++) { const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2], [u, v] = A >= B && A >= C ? [z + 0.03, y] : C >= B ? [x + 0.11, y + 0.07] : [x + 0.17, z + 0.05]; g.u[i * 2] = u * per; g.u[i * 2 + 1] = v * per; } });
}
