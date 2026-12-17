// The kibble of the boring machine (display only): fill at the bottom, wind up, tip into the chute, lower again.
export const KUEBEL = { top: 3.0, low: 0.95, fill: 1.5, tip: 1.6 };
const speed = (dist) => Math.max(1.5, dist / 12); // never more than ~12 s per way, however deep the shaft is
export const cycleTime = (dist) => KUEBEL.fill + KUEBEL.tip + 2 * dist / speed(dist);
// t = running time (s), dist = way between bottom and top (m) → k (0 bottom … 1 top), tilt (0 … 1)
export function kibbleAt(t, dist) {
  const way = dist / speed(dist), u = ((t % cycleTime(dist)) + cycleTime(dist)) % cycleTime(dist);
  if (u < KUEBEL.fill) return { k: 0, tilt: 0 };
  if (u < KUEBEL.fill + way) return { k: (u - KUEBEL.fill) / way, tilt: 0 };
  if (u < KUEBEL.fill + way + KUEBEL.tip) return { k: 1, tilt: Math.sin((u - KUEBEL.fill - way) / KUEBEL.tip * Math.PI) };
  return { k: 1 - (u - KUEBEL.fill - way - KUEBEL.tip) / way, tilt: 0 };
}
