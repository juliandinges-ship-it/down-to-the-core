// Which parts can be joined by a cable, and what can feed a machine. Used by the power grid and by the cable drawing.
export const NETZ = { cable: 5, line: 30, under: 1.5 };
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const isUnder = (world, p) => (world && world.depthAt ? world.depthAt(p.x, p.y, p.z) : -p.y) > NETZ.under;
// surface: ground cables reach 5 m, only pole to pole spans 30 m. Underground (no room for poles): 30 m.
export function linkOk(a, b, under) {
  const d = d3(a, b);
  if (a.shaft && a.shaft === b.shaft) return true; // the cable down the boring machine's shaft
  if ((a.shaft || b.shaft) && d <= 10) return true; // (the junction at the shaft head reaches a little further)
  if (under(a) || under(b) || (a.t === 'strommast' && b.t === 'strommast')) return d <= NETZ.line;
  return d <= NETZ.cable;
}
// machines hang on a ground junction or device within 5 m (a bare pole does not feed them)
export function feeds(n, m, under) {
  if (under(n) || under(m)) return d3(n, m) <= NETZ.line;
  return n.t !== 'strommast' && d3(n, m) <= NETZ.cable;
}
// a bucket elevator takes its power where it comes out of the ground: at its head in a shaft, at its foot when it stands in the open (0.5.270)
export const bechPowerY = (p, surface) => { const top = p.y + (p.len || 0); return top > surface + 1 ? Math.max(p.y, Math.min(top, surface)) : top; };
// the bucket-wheel excavator gets its cable through the air from a pole
export const rimFeeds = (n, m, under) => (n.t === 'strommast' || under(n)) && d3(n, m) <= NETZ.line;
