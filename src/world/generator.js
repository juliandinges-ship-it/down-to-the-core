// Procedural world description: surface height, paths, water, underground materials.
// Pure JS (no Babylon) so it can run on a server / in tests (multiplayer-ready).
import { makeNoise } from '../core/noise.js';

// Diggable voxel region (metres). Everything outside is a static heightfield.
export const REGION = { x0: -25, z0: -25, size: 50, y0: -27, y1: 5, vs: 1 / 3 };
export const BEDROCK_Y = -26;

export const LAYOUT = {
  property: { x: 0, z: 0, half: 12.5 },
  house: { x: -3, z: -19.5, rot: 0 },            // front faces +z (towards property)
  shop: { x: 37, z: 11, rot: -Math.PI / 2 },     // front faces -x
  buyer: { x: 40, z: -15, rot: -Math.PI / 2 },
  lake: { x: -58, z: 34, r: 15, level: -0.7 },
  spawn: { x: -3, z: -14.6 },
  shopDoor: { x: 31.2, z: 11 },
  buyerScale: { x: 29.7, z: -17.3 },
  houseDoor: { x: -3, z: -15.6 },
};

const PATHS = [
  [[-3, -16.3], [-3, -12.5]],
  [[12.8, -1], [20, -1.5], [27, 6], [31.5, 11]],
  [[20, -1.5], [26, -11], [29.5, -17.3]],
];

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function makeGenerator(seed) {
  const N = makeNoise(seed);
  const L = LAYOUT.lake;
  const streamX = (z) => L.x + 3 + Math.sin(z * 0.021 + 1) * 9 + Math.sin(z * 0.006) * 16;

  function pathDist(x, z) {
    let d = 1e9;
    for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]));
    return d;
  }
  function pathWeight(x, z) { return 1 - sm(0.8, 1.7, pathDist(x, z)); }

  function streamInfo(x, z) {
    if (z < L.z - 2) return { w: 0, dx: 1e9 };
    const dx = Math.abs(x - streamX(z));
    return { w: (1 - sm(1.0, 3.2, dx)) * sm(L.z, L.z + 14, z), dx };
  }

  function rawHeight(x, z) {
    const dv = Math.hypot(x - 12, (z + 2) * 0.85);
    let h = (N.fbm2(x * 0.012 + 50, z * 0.012 + 50, 4) - 0.5) * 5 + (N.fbm2(x * 0.05, z * 0.05, 3) - 0.5) * 1.2;
    h += sm(50, 170, dv) * (12 + N.fbm2(x * 0.008, z * 0.008, 4) * 30);
    h += sm(230, 650, dv) * (50 + N.fbm2(x * 0.003 + 9, z * 0.003 + 3, 5) * 190);
    const fl = 1 - sm(32, 58, dv);
    h = h * (1 - fl) + (N.fbm2(x * 0.03, z * 0.03, 2) - 0.5) * 0.35 * fl;
    return h;
  }

  function height(x, z) {
    let h = rawHeight(x, z);
    const dl = Math.hypot(x - L.x, z - L.z);
    if (dl < 45) h = Math.min(h, -2.6 + Math.pow(dl / L.r, 2) * 2.8);
    const s = streamInfo(x, z);
    if (s.w > 0) h -= s.w * 1.15;
    const pw = pathWeight(x, z);
    if (pw > 0) h -= pw * 0.05;
    return h;
  }

  // Underground material at a world point. h0 = original surface height.
  function materialAt(x, y, z, h0) {
    if (y < BEDROCK_Y) return 'grundgestein';
    const d = h0 - y;
    if (d > 0.9 && N.n3(x * 0.42 + 11, y * 0.42, z * 0.42 - 5) > 0.83) return 'feldstein';
    const clay = 6.5 + N.fbm2(x * 0.04 + 3, z * 0.04 - 7, 3) * 4 + (N.n3(x * 0.2, y * 0.2, z * 0.2) - 0.5) * 1.6;
    return d > clay ? 'lehm' : 'erde';
  }

  // Terrain splat weights [grass, soil, rock, clay] for a surface vertex.
  function vertexWeights(x, y, z, nx, ny, nz, h0) {
    const d = h0 - y;
    const m = materialAt(x, y - 0.15, z, h0);
    let w0 = 0, w1 = 1, w2 = 0, w3 = 0;
    if (m === 'feldstein' || m === 'grundgestein') { w1 = 0.1; w2 = 1; }
    else if (m === 'lehm') { w1 = 0.2; w3 = 1; }
    const wet = y < L.level + 0.35 || streamInfo(x, z).dx < 2.4;
    if (d < 0.07 && ny > 0.5 && !wet) {
      // only undisturbed surface keeps grass – every dug spot turns to bare soil right away
      const g = Math.min(1, (ny - 0.5) / 0.3) * (1 - pathWeight(x, z)) * (1 - sm(0.025, 0.07, d));
      w0 += g * 2.5;
    }
    if (d < 0.2) { const pw = pathWeight(x, z); if (pw > 0) { w3 += pw * 1.3; w1 += pw * 0.3; } } // sandy field paths
    if (d < 0.3 && ny < 0.75 && y > 2) w2 += (0.75 - ny) * 3.2;
    if (y > 120 && ny > 0.6) w2 += 0.6;
    return [w0, w1, w2, w3];
  }

  function insideProperty(x, z, margin = 0) {
    const P = LAYOUT.property;
    return Math.abs(x - P.x) <= P.half - margin && Math.abs(z - P.z) <= P.half - margin;
  }

  return { noise: N, height, rawHeight, pathDist, pathWeight, streamX, streamInfo, materialAt, vertexWeights, insideProperty, PATHS };
}

// Splat weights -> visible colour (fallback when the triplanar shader is unavailable).
export function weightsToColor(w) {
  const C = [[0.20, 0.33, 0.09], [0.30, 0.20, 0.12], [0.42, 0.41, 0.39], [0.50, 0.30, 0.17]];
  const s = w[0] + w[1] + w[2] + w[3] + 1e-5;
  const r = [0, 0, 0];
  for (let i = 0; i < 4; i++) for (let c = 0; c < 3; c++) r[c] += C[i][c] * w[i] / s;
  return r;
}
