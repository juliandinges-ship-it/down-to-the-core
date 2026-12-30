import { rockOf } from './gestein.js';
import { LAND, rockSteps } from './landschaft.js';
// Procedural world description: surface height, paths, water, underground materials.
// Pure JS (no Babylon) so it can run on a server / in tests (multiplayer-ready).
import { makeNoise } from '../core/noise.js';

// Diggable voxel region (metres). Everything outside is a static heightfield.
// diggable block: 50 × 50 m, from +5 m down to the Earth's core (3,000 m)
export const REGION = { x0: -25, z0: -25, size: 50, y0: -3005, y1: 5, vs: 1 / 3 };
export const BEDROCK_Y = -3000;

export const LAYOUT = {
  property: { x: 0, z: 0, half: 16, x0: -16, x1: 16, z0: -16, z1: 16 },
  shop: { x: 37, z: 17, rot: -Math.PI / 2 },     // front faces -x
  buyer: { x: 40, z: -1, rot: -Math.PI / 2 },     // 0.5.289: in the middle, opposite the property (before: z -15; the shop stood at z 11)
  lake: { x: -58, z: 34, r: 15, level: -0.7 },
  spawn: { x: 27.2, z: 17 },                     // in front of the Minenbedarf (restart point), looking at the shop
  spawnYaw: Math.PI / 2,
  shopDoor: { x: 31.2, z: 17 },
  buyerScale: { x: 29.7, z: -3.3 },
  sellPit: { x: 27.0, z: 2.6, half: 1.6 },       // Annahme (drop pit) in front of the hall: belts, carts and containers unload here and it sells at once
  cartPit: { x: 31.0, z: -11.4, half: 1.6 },     // second one, meant for mine carts; stands where the only one was until 0.5.288, so old belts still end there
};

const PATHS = [
  [[16.2, -1], [20, -1.5], [23, 6], [26.5, 13.5], [31.5, 17]],
  [[20, -1.5], [23.5, -3.3], [29.5, -3.3]],
  [[23.5, -3.3], [26, -8.5], [29, -11.4]],
];
// the paths until 0.5.288: trees, rocks and bushes were placed around them and stay where they are
const PATHS_OLD = [[[16.2, -1], [20, -1.5], [27, 6], [31.5, 11]], [[20, -1.5], [26, -11], [29.5, -17.3]]];

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

// Property size by expansion level (0.5.183: starts at 32 × 32 m, no house in the south any more; the diggable block ends at ±25 m)
export const PROPERTY_LEVELS = [
  { x0: -16, x1: 16, z0: -16, z1: 16 },
  { x0: -20, x1: 20, z0: -20, z1: 20 },
  { x0: -22, x1: 22, z0: -22, z1: 22 },
  { x0: -24, x1: 24, z0: -24, z1: 24 },
];
export function setPropertyLevel(lv) {
  const P = LAYOUT.property, L = PROPERTY_LEVELS[Math.max(0, Math.min(PROPERTY_LEVELS.length - 1, lv | 0))];
  Object.assign(P, L); P.x = (L.x0 + L.x1) / 2; P.z = (L.z0 + L.z1) / 2; P.half = Math.min(L.x1 - L.x0, L.z1 - L.z0) / 2;
}

export function makeGenerator(seed) {
  const N = makeNoise(seed);
  const L = LAYOUT.lake;
  const streamX = (z) => L.x + 3 + Math.sin(z * 0.021 + 1) * 9 + Math.sin(z * 0.006) * 16;

  function pathDist(x, z, old = false) {
    let d = 1e9;
    for (const p of old ? PATHS_OLD : PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]));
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
    if (dv > LAND.from) h = rockSteps(h, N.fbm2(x * 0.02 + 5, z * 0.02 + 8, 3) - 0.5, dv, Math.min(Math.hypot(x - L.x, z - L.z) - L.r, z < L.z - 30 ? 1e9 : Math.abs(x - streamX(z)))); // (0.5.268)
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
  // Geology down to the core: a host rock per region plus veins/pockets of valuable material.
  // Region borders wobble by a few metres so they are not perfectly flat.
  const vein = (x, y, z, f, o, thr) => N.n3(x * f + o, y * f - o * 0.7, z * f + o * 1.3) > thr;
  const thin = (dd) => Math.max(0, 10 - dd) * 0.011;   // fewer and smaller nests above 10 m
  // boulders in soil, sand and gravel: 0 outside … 0.5 = edge … 1 well inside (smooth, so that the ground can show round outlines, 0.5.335)
  function boulderAt(x, y, z, h0) {
    const d = h0 - y; if (d < 0.7) return 0; const dd = d + (N.n3(x * 0.05 + 40, y * 0.02, z * 0.05 - 40) - 0.5) * 6; if (dd >= 80) return 0;
    const v = 0.5 + (N.n3(x * 0.42 + 11, y * 0.42, z * 0.42 - 5) - (dd < 35 ? 0.83 : 0.86)) * 5; return Math.max(0, Math.min(1, v, 0.5 + (d - 0.9) * 2.5));
  }
  function materialAt(x, y, z, h0, bare = false) { // bare: what lies around the boulders
    if (y < BEDROCK_Y) return 'grundgestein';
    const d = h0 - y;
    const wob = (N.n3(x * 0.05 + 40, y * 0.02, z * 0.05 - 40) - 0.5) * 6;
    const dd = d + wob;
    if (dd < 35) {
      if (!bare && d > 0.9 && N.n3(x * 0.42 + 11, y * 0.42, z * 0.42 - 5) > 0.83) return 'feldstein';
      if (dd > 5.5 && vein(x, y, z, 0.2, 201, 0.79 + thin(dd))) return 'raseneisen';   // (0.5.278) nests of poor ore near the surface; few and small ones from about 5 m (0.5.279)
      const clay = 6.5 + N.fbm2(x * 0.04 + 3, z * 0.04 - 7, 3) * 4 + (N.n3(x * 0.2, y * 0.2, z * 0.2) - 0.5) * 1.6;
      return d > clay ? 'lehm' : 'erde';
    }
    if (dd < 80) {
      if (!bare && N.n3(x * 0.42 + 11, y * 0.42, z * 0.42 - 5) > 0.86) return 'feldstein';
      if (vein(x, y, z, 0.2, 207, 0.795)) return 'malachit';
      return N.n3(x * 0.09 + 7, y * 0.12, z * 0.09) > 0.5 ? 'kies' : 'sand';
    }
    if (dd < 150) {
      if (vein(x, y, z, 0.16, 21, 0.74)) return 'kohle';
      return N.n3(x * 0.03, y * 0.25 + 3, z * 0.03) > 0.55 ? 'schiefer' : 'sandstein'; // layered
    }
    if (dd < 250) {
      if (vein(x, y, z, 0.2, 33, 0.86)) return 'kupfererz';
      if (vein(x, y, z, 0.16, 21, 0.84)) return 'kohle';
      return 'kalkstein';
    }
    if (dd < 450) {
      if (vein(x, y, z, 0.22, 51, 0.89)) return 'nickelerz';
      if (vein(x, y, z, 0.2, 57, 0.87)) return 'zinkerz';
      if (vein(x, y, z, 0.2, 63, 0.86)) return 'zinnerz';
      if (vein(x, y, z, 0.18, 69, 0.85)) return 'bleierz';
      if (vein(x, y, z, 0.15, 75, 0.78)) return 'eisenerz';
      return 'erzgestein';
    }
    if (dd < 700) {
      if (vein(x, y, z, 0.26, 81, 0.9)) return 'topas';
      if (vein(x, y, z, 0.24, 87, 0.88)) return 'amethyst';
      if (vein(x, y, z, 0.2, 93, 0.86)) return 'silbererz';
      if (vein(x, y, z, 0.18, 99, 0.8)) return 'quarz';
      return 'quarzgestein';
    }
    if (dd < 1000) {
      if (vein(x, y, z, 0.26, 105, 0.88)) return 'smaragd';
      if (vein(x, y, z, 0.22, 111, 0.87)) return 'golderz';
      return 'granit';
    }
    if (dd < 1400) {
      if (vein(x, y, z, 0.28, 117, 0.91)) return 'rubin';
      if (vein(x, y, z, 0.28, 123, 0.9)) return 'saphir';
      if (vein(x, y, z, 0.2, 129, 0.86)) return 'obsidian';
      if (vein(x, y, z, 0.18, 135, 0.84)) return 'schwefel';
      return 'basalt';
    }
    if (dd < 2000) {
      if (vein(x, y, z, 0.3, 141, 0.91)) return 'diamant';
      if (vein(x, y, z, 0.24, 147, 0.88)) return 'platin';
      return 'mantelgestein';
    }
    if (dd < 2600) return vein(x, y, z, 0.26, 153, 0.86) ? 'magmakristall' : 'kernschlacke';
    return 'kernmetall';
  }

  // the vein closest to this point and how far inside it is (0.5 = edge): smooth, so the walls can show round edges
  const VEINS = [[5.5, 35, ['raseneisen', 0.2, 201, 0.79]], [35, 80, ['malachit', 0.2, 207, 0.795]], [80, 150, ['kohle', 0.16, 21, 0.74]], [150, 250, ['kupfererz', 0.2, 33, 0.86], ['kohle', 0.16, 21, 0.84]], [250, 450, ['nickelerz', 0.22, 51, 0.89], ['zinkerz', 0.2, 57, 0.87], ['zinnerz', 0.2, 63, 0.86], ['bleierz', 0.18, 69, 0.85], ['eisenerz', 0.15, 75, 0.78]], [450, 700, ['topas', 0.26, 81, 0.9], ['amethyst', 0.24, 87, 0.88], ['silbererz', 0.2, 93, 0.86], ['quarz', 0.18, 99, 0.8]], [700, 1000, ['smaragd', 0.26, 105, 0.88], ['golderz', 0.22, 111, 0.87]], [1000, 1400, ['rubin', 0.28, 117, 0.91], ['saphir', 0.28, 123, 0.9], ['obsidian', 0.2, 129, 0.86], ['schwefel', 0.18, 135, 0.84]], [1400, 2000, ['diamant', 0.3, 141, 0.91], ['platin', 0.24, 147, 0.88]], [2000, 2600, ['magmakristall', 0.26, 153, 0.86]]];
  function oreNear(x, y, z, h0) {
    const dd = h0 - y + (N.n3(x * 0.05 + 40, y * 0.02, z * 0.05 - 40) - 0.5) * 6; let best = null;
    for (const [a, b, ...L] of VEINS) { if (dd < a || dd >= b) continue; for (const [m, f, o, thr0] of L) { const thr = m === 'raseneisen' ? thr0 + thin(dd) : thr0, v = N.n3(x * f + o, y * f - o * 0.7, z * f + o * 1.3) - thr; if (v > 0) return [m, Math.min(1, 0.5 + v * 0.55 / f * 1.6)]; if (!best || v > best[1]) best = [m, v, f]; } }
    if (!best) return null; const w = 0.5 + best[1] * 0.55 / best[2] * 1.6; return w > 0 ? [best[0], w] : null;
  }

  // Terrain splat weights [grass, soil, rock, clay] for a surface vertex.
  function vertexWeights(x, y, z, nx, ny, nz, h0) {
    const d = h0 - y;
    const m = materialAt(x, y - 0.15, z, h0, true), stone = boulderAt(x, y - 0.15, z, h0);
    let w0 = 0, w1 = 1, w2 = 0, w3 = 0;
    if (m === 'lehm') { w1 = 0.2; w3 = 1; }
    else if (m === 'sand' || m === 'kies') { w1 = 0.35; w3 = 0.9; }
    else if (m !== 'erde') { w1 = 0.1; w2 = 1; }
    const wet = y < L.level + 0.35 || streamInfo(x, z).dx < 2.4;
    if (d < 0.07 && ny > 0.5 && !wet) {
      // only undisturbed surface keeps grass – every dug spot turns to bare soil right away
      const g = Math.min(1, (ny - 0.5) / 0.3) * (1 - pathWeight(x, z)) * (1 - sm(0.025, 0.07, d));
      w0 += g * 2.5;
    }
    if (d < 0.2) { const pw = pathWeight(x, z); if (pw > 0) { w3 += pw * 1.3; w1 += pw * 0.3; } } // sandy field paths
    if (d < 0.3 && ny < 0.75 && y > 2) w2 += (0.75 - ny) * 3.2;
    if (y > 120 && ny > 0.6) w2 += 0.6;
    const rock = rockOf(m, d, d > 3.5 && stone < 0.5 ? oreNear(x, y - 0.15, z, h0) : null); if (stone > 0 && !rock[7]) rock[7] = -stone; // (the 8th number below 0: a boulder, drawn in terrain.js)
    return [w0, w1, w2, w3, ...rock];
  }

  function insideProperty(x, z, margin = 0) {
    const P = LAYOUT.property;
    return x >= P.x0 + margin && x <= P.x1 - margin && z >= P.z0 + margin && z <= P.z1 - margin;
  }

  return { oreNear, boulderAt, noise: N, height, rawHeight, pathDist, pathWeight, streamX, streamInfo, materialAt, vertexWeights, insideProperty };
}

// Splat weights -> visible colour (fallback when the triplanar shader is unavailable).
export function weightsToColor(w) {
  const C = [[0.20, 0.33, 0.09], [0.30, 0.20, 0.12], [0.42, 0.41, 0.39], [0.50, 0.30, 0.17]];
  const s = w[0] + w[1] + w[2] + w[3] + 1e-5;
  const r = [0, 0, 0];
  for (let i = 0; i < 4; i++) for (let c = 0; c < 3; c++) r[c] += C[i][c] * w[i] / s;
  return r;
}
