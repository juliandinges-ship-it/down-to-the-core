// Seeded value noise (2D/3D) + fBm. Pure JS, no dependencies.
export function makeNoise(seed) {
  seed = (seed >>> 0) || 1;
  function hash(x, y, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const fade = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  function n2(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const u = fade(x - xi), v = fade(z - zi);
    const a = hash(xi, 977, zi), b = hash(xi + 1, 977, zi);
    const c = hash(xi, 977, zi + 1), d = hash(xi + 1, 977, zi + 1);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function n3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
    const c000 = hash(xi, yi, zi), c100 = hash(xi + 1, yi, zi);
    const c010 = hash(xi, yi + 1, zi), c110 = hash(xi + 1, yi + 1, zi);
    const c001 = hash(xi, yi, zi + 1), c101 = hash(xi + 1, yi, zi + 1);
    const c011 = hash(xi, yi + 1, zi + 1), c111 = hash(xi + 1, yi + 1, zi + 1);
    return lerp(
      lerp(lerp(c000, c100, u), lerp(c010, c110, u), v),
      lerp(lerp(c001, c101, u), lerp(c011, c111, u), v), w);
  }
  function fbm2(x, z, oct = 4) {
    let a = 0.5, f = 1, s = 0, n = 0;
    for (let i = 0; i < oct; i++) { s += a * n2(x * f + i * 17.1, z * f - i * 9.7); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  function fbm3(x, y, z, oct = 3) {
    let a = 0.5, f = 1, s = 0, n = 0;
    for (let i = 0; i < oct; i++) { s += a * n3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  return { hash, n2, n3, fbm2, fbm3 };
}

// Tileable value noise for textures (period in lattice cells).
export function makeTileNoise(seed) {
  const base = makeNoise(seed);
  const fade = (t) => t * t * (3 - 2 * t);
  function n(x, y, p) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = fade(x - xi), v = fade(y - yi);
    const m = (a) => ((a % p) + p) % p;
    const a = base.hash(m(xi), m(yi), 3), b = base.hash(m(xi + 1), m(yi), 3);
    const c = base.hash(m(xi), m(yi + 1), 3), d = base.hash(m(xi + 1), m(yi + 1), 3);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function fbm(x, y, p, oct = 5) {
    let a = 0.5, f = 1, s = 0, t = 0;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, p * f); t += a; a *= 0.5; f *= 2; }
    return s / t;
  }
  return { n, fbm };
}
