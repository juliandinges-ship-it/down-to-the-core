// Procedurally painted, tileable textures (placeholders until Poly Haven / ambientCG files are added).
import { makeTileNoise } from '../core/noise.js';

const TN = makeTileNoise(4242);

function canvas(size) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }

function paint(size, fn) {
  const c = canvas(size), ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b, a] = fn(x / size, y / size);
    const o = (y * size + x) * 4;
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a === undefined ? 255 : a;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const clamp = (v) => Math.max(0, Math.min(255, v));
const mix = (a, b, t) => a + (b - a) * t;

export function paintGrass(size = 512) {
  const c = paint(size, (u, v) => {
    const n = TN.fbm(u * 8, v * 8, 8, 5), m = TN.fbm(u * 3 + 5, v * 3, 3, 3), f = TN.n(u * 64, v * 64, 64);
    const t = n * 0.7 + f * 0.3;
    const dry = Math.max(0, m - 0.55) * 2;
    return [clamp(mix(48, 96, t) + dry * 40), clamp(mix(78, 128, t) + dry * 15), clamp(mix(24, 44, t)), 255];
  });
  const ctx = c.getContext('2d');
  // blades (wrapped)
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * size, y = Math.random() * size, l = 4 + Math.random() * 9, a = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
    const g = 70 + Math.random() * 90;
    ctx.strokeStyle = `rgba(${g * 0.55 | 0},${g | 0},${g * 0.28 | 0},0.55)`;
    ctx.lineWidth = 1;
    for (const ox of [0, -size, size]) for (const oy of [0, -size, size]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); ctx.stroke();
    }
  }
  return c;
}

export function paintSoil(size = 512) {
  const c = paint(size, (u, v) => {
    const n = TN.fbm(u * 10, v * 10, 10, 5), f = TN.n(u * 96, v * 96, 96), m = TN.fbm(u * 4, v * 4 + 3, 4, 3);
    const t = n * 0.65 + f * 0.35;
    return [clamp(mix(58, 112, t) + m * 10), clamp(mix(40, 80, t)), clamp(mix(26, 52, t)), 255];
  });
  const ctx = c.getContext('2d');
  for (let i = 0; i < 700; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 0.8 + Math.random() * 2.6, g = 90 + Math.random() * 90;
    for (const ox of [0, -size, size]) for (const oy of [0, -size, size]) {
      ctx.fillStyle = `rgba(${g | 0},${g * 0.9 | 0},${g * 0.8 | 0},0.85)`;
      ctx.beginPath(); ctx.ellipse(x + ox, y + oy, r, r * 0.75, Math.random() * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(20,12,6,0.35)';
      ctx.beginPath(); ctx.ellipse(x + ox + 0.6, y + oy + 0.8, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  return c;
}

export function paintRock(size = 512) {
  return paint(size, (u, v) => {
    const n = TN.fbm(u * 6, v * 6, 6, 6), f = TN.n(u * 128, v * 128, 128);
    const crack = Math.abs(TN.fbm(u * 5 + 7, v * 5, 5, 4) - 0.5) < 0.012 ? -45 : 0;
    const t = n * 0.75 + f * 0.25;
    const base = mix(78, 150, t) + crack;
    return [clamp(base), clamp(base * 0.98), clamp(base * 0.94), 255];
  });
}

export function paintClay(size = 512) {
  return paint(size, (u, v) => {
    const n = TN.fbm(u * 6, v * 6, 6, 5), s = TN.fbm(u * 2, v * 16, 2, 3), f = TN.n(u * 80, v * 80, 80);
    const t = n * 0.6 + s * 0.25 + f * 0.15;
    return [clamp(mix(110, 175, t)), clamp(mix(62, 104, t)), clamp(mix(36, 62, t)), 255];
  });
}

// Grass clump alpha texture (blades), optional flowers.
export function paintBlades(size = 256, flowers = false) {
  const c = canvas(size), ctx = c.getContext('2d');
  const S = size / 256;
  // many thin, tapered blades: dark/olive at the root, varied greens, some dry straw blades, light midrib
  const n = flowers ? 90 : 170;
  for (let i = 0; i < n; i++) {
    const x = size * (0.04 + Math.random() * 0.92), h = size * (0.3 + Math.pow(Math.random(), 0.7) * 0.66);
    const lean = (Math.random() - 0.5) * size * 0.35;
    const w = (0.7 + Math.random() * 1.3) * S;
    const dry = Math.random() < 0.12;
    const k = 0.7 + Math.random() * 0.45, hue = Math.random();
    const top = dry ? [168 * k, 152 * k, 96 * k] : [(78 + hue * 40) * k, (118 + hue * 30) * k, (44 + (1 - hue) * 22) * k];
    const g = ctx.createLinearGradient(0, size, 0, size - h);
    g.addColorStop(0, `rgb(${46 * k | 0},${52 * k | 0},${26 * k | 0})`);
    g.addColorStop(0.35, `rgb(${(top[0] * 0.75) | 0},${(top[1] * 0.78) | 0},${(top[2] * 0.7) | 0})`);
    g.addColorStop(1, `rgb(${top[0] | 0},${top[1] | 0},${top[2] | 0})`);
    ctx.fillStyle = g;
    const tx = x + lean, ty = size - h;
    ctx.beginPath(); ctx.moveTo(x - w, size);
    ctx.quadraticCurveTo(x + lean * 0.25 - w * 0.5, size - h * 0.55, tx, ty);
    ctx.quadraticCurveTo(x + lean * 0.25 + w * 0.5, size - h * 0.55, x + w, size); ctx.closePath(); ctx.fill();
    if (w > 1.2 * S) { // midrib highlight
      ctx.strokeStyle = `rgba(220,235,170,${dry ? 0.1 : 0.16})`; ctx.lineWidth = 0.6 * S;
      ctx.beginPath(); ctx.moveTo(x, size); ctx.quadraticCurveTo(x + lean * 0.25, size - h * 0.55, tx, ty + 2 * S); ctx.stroke();
    }
  }
  if (flowers) {
    const cols = ['#f4f1e6', '#f2d23c', '#b48be0', '#e86a6a', '#f2f2ff'];
    for (let i = 0; i < 9; i++) {
      const x = size * (0.12 + Math.random() * 0.76), y = size * (0.3 + Math.random() * 0.35); const fs = size / 256;
      ctx.strokeStyle = '#3d6b25'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, size); ctx.lineTo(x + (Math.random() - 0.5) * 10, y); ctx.stroke();
      ctx.fillStyle = cols[i % cols.length];
      for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3.2 * fs, y + Math.sin(a) * 3.2 * fs, 2.6 * fs, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#e8b520'; ctx.beginPath(); ctx.arc(x, y, 1.8 * fs, 0, Math.PI * 2); ctx.fill();
    }
  }
  return c;
}

export function paintClouds(size = 1024) {
  return paint(size, (u, v) => {
    const n = TN.fbm(u * 6, v * 6, 6, 6);
    const a = Math.max(0, Math.min(1, (n - 0.5) * 3.2));
    return [255, 255, 255, a * 235];
  });
}

export function paintDot(size = 64, soft = true) {
  const c = canvas(size), ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(soft ? 0.35 : 0.7, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return c;
}

// Wood / plaster / corrugated / tiles / concrete
export function paintWood(size = 256) {
  return paint(size, (u, v) => {
    const g = TN.fbm(u * 2, v * 24, 2, 4), f = TN.n(u * 64, v * 64, 64);
    const t = g * 0.8 + f * 0.2;
    return [clamp(mix(92, 150, t)), clamp(mix(60, 98, t)), clamp(mix(34, 58, t)), 255];
  });
}
export function paintPlaster(size = 256) {
  return paint(size, (u, v) => {
    const n = TN.fbm(u * 16, v * 16, 16, 4), m = TN.fbm(u * 3, v * 3, 3, 3);
    const b = mix(200, 236, n) - m * 14;
    return [clamp(b), clamp(b * 0.97), clamp(b * 0.9), 255];
  });
}
export function paintCorrugated(size = 256, tint = [168, 176, 182]) {
  return paint(size, (u, v) => {
    const s = 0.82 + 0.18 * Math.sin(u * Math.PI * 2 * 16);
    const n = TN.fbm(u * 8, v * 8, 8, 4), streak = TN.fbm(u * 30, v * 2, 30, 3);
    const k = s * (0.86 + n * 0.2) - Math.max(0, streak - 0.6) * 0.35;
    return [clamp(tint[0] * k), clamp(tint[1] * k), clamp(tint[2] * k), 255];
  });
}
export function paintTiles(size = 256) {
  return paint(size, (u, v) => {
    const row = Math.floor(v * 8), off = (row % 2) * 0.5;
    const cu = ((u * 6 + off) % 1), cv = (v * 8) % 1;
    const edge = cu < 0.05 || cv > 0.9 ? 0.55 : 1;
    const shade = 0.75 + 0.25 * (1 - cv);
    const n = TN.fbm(u * 12, v * 12, 12, 3);
    const k = edge * shade * (0.85 + n * 0.3);
    return [clamp(150 * k), clamp(62 * k), clamp(44 * k), 255];
  });
}
export function paintConcrete(size = 256) {
  return paint(size, (u, v) => {
    const n = TN.fbm(u * 10, v * 10, 10, 5), f = TN.n(u * 128, v * 128, 128);
    const b = mix(140, 178, n * 0.7 + f * 0.3);
    return [clamp(b), clamp(b), clamp(b * 0.97), 255];
  });
}

// Normal map from a height function painted into canvas (tileable).
export function paintNormal(size, heightFn, strength = 2) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = heightFn(x / size, y / size);
  return paint(size, (u, v) => {
    const x = Math.round(u * size), y = Math.round(v * size);
    const H = (a, b) => h[((b + size) % size) * size + ((a + size) % size)];
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    return [clamp((-dx / l * 0.5 + 0.5) * 255), clamp((-dy / l * 0.5 + 0.5) * 255), clamp((1 / l * 0.5 + 0.5) * 255), 255];
  });
}
export const heights = {
  corrugated: (u) => Math.sin(u * Math.PI * 2 * 16) * 0.5,
  tiles: (u, v) => { const cv = (v * 8) % 1; return (1 - cv) * 0.6 + ((((u * 6 + (Math.floor(v * 8) % 2) * 0.5) % 1) < 0.05) ? -0.3 : 0); },
  rock: (u, v) => TN.fbm(u * 6, v * 6, 6, 6) * 3,
  bark: (u, v) => TN.fbm(u * 3, v * 20, 3, 4) * 3,
};

// Text sign
export function paintSign(text, w = 1024, h = 256, bg = '#1f2328', fg = '#f2a541', sub = '', subFg = '#d9dde2') {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = h * 0.42; ctx.font = `800 ${fs}px Inter, "Segoe UI", Arial, sans-serif`;
  while (ctx.measureText(text).width > w - 110 && fs > 24) { fs -= 4; ctx.font = `800 ${fs}px Inter, "Segoe UI", Arial, sans-serif`; }   // 0.5.184: long names no longer run over the edge
  ctx.fillText(text, w / 2, sub ? h * 0.42 : h / 2);
  if (sub) { ctx.font = `600 ${h * 0.19}px Inter, Arial, sans-serif`; ctx.fillStyle = subFg; ctx.fillText(sub, w / 2, h * 0.76, w - 60); }
  return c;
}
