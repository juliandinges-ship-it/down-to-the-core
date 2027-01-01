// 0.5.316: small stones in the soil (Julian): digging leaves them lying, each with its own weight. Picked up by hand into bucket or
// barrow they are plain fieldstone, sold by the kilo – how many pieces it were does not matter. Pure logic.
export const STONES = { mat: 'feldstein', sizes: [[0.1, 0.24], [0.25, 0.34], [0.5, 0.22], [0.8, 0.14], [1.2, 0.06]], base: 0.05, share: 0.1, most: 0.6, deep: 0.5, more: 1.6, max: 250, reach: 1.1 };
const r3 = (v) => Math.round(v * 1000) / 1000;
const MEAN = STONES.sizes.reduce((q, [kg, w]) => q + kg * w, 0);
// what one strike in soil sets free: about a tenth of the weight dug, never a whole hail of stones
export function stonesOf(kg, depth, rnd = Math.random) {
  const want = Math.min(STONES.most, STONES.base + STONES.share * kg) * (depth > STONES.deep ? STONES.more : 1) / MEAN, n = Math.floor(want) + (rnd() < want % 1 ? 1 : 0), out = [];
  for (let i = 0; i < n; i++) { let x = rnd(), k = 0; while (k < STONES.sizes.length - 1 && (x -= STONES.sizes[k][1]) > 0) k++; out.push(STONES.sizes[k][0]); }
  return out;
}
// a place to come to rest in the fresh hole, on the side facing you
export function restSpot(at, floorY, rnd = Math.random) {
  const dx = at.px - at.x, dz = at.pz - at.z, d = Math.hypot(dx, dz) || 1, a = rnd() * Math.PI * 2, r = at.R * 0.55 * Math.sqrt(rnd()), k = Math.min(0.35, d * 0.3);
  let x = at.x + dx / d * k + Math.cos(a) * r, z = at.z + dz / d * k + Math.sin(a) * r, y = floorY(x, at.y, z); if (y === null || y === undefined) { x = at.x; z = at.z; y = floorY(x, at.y, z); }
  return y === null || y === undefined || Math.abs(y - at.y) > 3 ? null : { x: r3(x), y: r3(y), z: r3(z) };
}
export function dropStones(s, list, at, floorY, rnd = Math.random) {
  const L = s.stones || (s.stones = []), out = [];
  for (const kg of list) {
    const p = restSpot(at, floorY, rnd); if (!p) continue;
    s.nextStone = (s.nextStone || 0) + 1; const q = { id: s.nextStone, ...p, kg };
    if (L.length >= STONES.max) { let k = 0, far = -1; L.forEach((o, i) => { const d = out.includes(o) ? -1 : Math.hypot(o.x - at.x, o.z - at.z); if (d > far) { far = d; k = i; } }); L.splice(k, 1); }   // the farthest one makes room, or there would never be a new one
    L.push(q); out.push(q);
  }
  return out;
}
// the ground under them was dug away: they drop
export function settleStones(list, floorY, x, y, z, R) {
  let n = 0;
  for (const q of list || []) { if (Math.hypot(q.x - x, q.z - z) > R + 0.6 || Math.abs(q.y - y) > R + 2.5) continue; const f = floorY(q.x, q.y + 0.15, q.z); if (f !== null && f !== undefined && Math.abs(f - q.y) > 0.02) { q.y = r3(f); n++; } }
  return n;
}
// those around a point, nearest first
export const stonesAt = (s, x, y, z) => near(s.stones, x, y, z, STONES.reach);
export const near = (list, x, y, z, r) => (list || []).map((q) => [Math.hypot(q.x - x, q.y - y, q.z - z), q]).filter((e) => e[0] <= r).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
// spread over several stores (the buckets you carry, 0.5.333): what does not fit into the first goes into the next → [{ store, got }]
export function spread(list, stores) {
  const out = []; let rest = list;
  for (const T of stores) {
    if (!rest.length) break;
    const have = Object.values(T.load).reduce((a, b) => a + b, 0), got = fitting(rest, T.cap - have, have < 0.001 && T.cap >= 1);
    if (got.length) { out.push({ store: T, got }); rest = rest.filter((q) => !got.includes(q)); }
  }
  return out;
}
// which of them fit: whole stones only; into something empty the first one always goes
export function fitting(list, free, empty) {
  const out = []; let left = free;
  for (const q of list) if (q.kg <= left + 1e-6 || (empty && !out.length)) { out.push(q); left -= q.kg; }
  return out;
}
