// Heavy-duty belts carry their own power cable: one connection to the grid supplies the joined line for 50 m in both directions.
export const BAND_REACH = 50;
const PASS = ['sieb', 'sortierer2', 'sortierer3', 'zusammen', 'teiler']; // the cable runs on through these units
export const carries = (p) => (p.t === 'band' && !!p.heavy) || PASS.includes(p.t);
// links: [[a, b], …] joined parts. near(p) = distance (m) to a junction or device that can feed p directly, or null.
// → Map part → the belt piece where its power comes in (one feed point per 50 m, the one closest to the grid first)
export function bandFeeds(parts, links, near) {
  const next = new Map(parts.map((p) => [p, []]));
  for (const [a, b] of links) if (next.has(a) && next.has(b)) { next.get(a).push(b); next.get(b).push(a); }
  const len = (p) => (p.t === 'band' ? p.len || 2 : 2);
  const direct = parts.filter((p) => p.t === 'band').map((p) => ({ p, d: near(p) })).filter((q) => q.d !== null).sort((a, b) => a.d - b.d);
  const feed = new Map(), at = new Map();
  for (const { p: src } of direct) {
    if (feed.has(src)) continue;
    const dist = new Map([[src, 0]]), open = [src];
    while (open.length) {
      const q = open.shift(), dq = dist.get(q);
      if (dq < (at.get(q) ?? 1e9)) { at.set(q, dq); feed.set(q, src); }
      for (const r of next.get(q)) { const d = dq + (len(q) + len(r)) / 2; if (d <= BAND_REACH + 1e-6 && d < (dist.get(r) ?? 1e9)) { dist.set(r, d); open.push(r); } }
    }
  }
  return feed;
}
