// Tipping out (0.5.346, Julian: wheelbarrow to the front, mine cart to the side with the load running out). Pure numbers, checked by tests/sim/paket346.test.mjs;
// the pictures are made in render/mulde.js (cart), render/schuettung.js (what falls) and player/karre.js (barrow and hands).
export const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const seg = (t, a, b) => ease((t - a) / (b - a));

// ---- wheelbarrow. t = 0 … 1 over POUR.dur seconds: how far it is tipped up and which share of what leaves is already out
export const POUR = { dur: 1.55, tilt: 0.92, back: 0.42, lift: 0.6 };
export const pourAt = (t) => ({ up: seg(t, 0, 0.34) * (1 - seg(t, 0.7, 1)), out: seg(t, 0.2, 0.6), shake: Math.sin(Math.max(0, t - 0.38) * 66) * 0.035 * seg(t, 0.36, 0.42) * (1 - seg(t, 0.6, 0.68)) });
// angle of the barrow about its axle, so that the grips are at handY while the wheel stands on ground g. B: sizes of the model (render/models.js)
export function gripTilt(B, handY, g = 0, max = 0.75) {
  const A = B.gripY - B.wheelR, b = B.wheelZ - B.gripZ, R = Math.hypot(A, b), T = Math.max(-R * 0.98, Math.min(R * 0.98, handY - g - B.wheelR));
  return Math.max(g > 0.02 ? -0.9 : 0, Math.min(max, Math.atan2(b, A) - Math.acos(T / R)));
}
// a point of the barrow (y, z in its own sizes) after tilting by th about the axle: [height above the wheel's ground, forward from the axle]
export function tilted(B, y, z, th) { const a = y - B.wheelR, d = z - B.wheelZ; return [B.wheelR + a * Math.cos(th) - d * Math.sin(th), a * Math.sin(th) + d * Math.cos(th)]; }

// ---- mine cart: cross-section of the tub [half width, height], the pin it tips about, how far it rolls over on its rocker
export const TUB = [[0.0, 0.515], [0.15, 0.53], [0.273, 0.575], [0.378, 0.665], [0.449, 0.79], [0.488, 0.91], [0.502, 1.03]];
export const TIP = { pin: 0.76, angle: 1.4, out: 0.4, rise: 0.08, up: 1.15, down: 1.0, fast: 0.95, repose: 0.42 };
const RIM = 1.0, PROFILE = [...TUB.slice(1, -1).reverse().map(([x, y]) => [-x, y]), ...TUB.slice(0, -1)]; { const x = 0.498; PROFILE.unshift([-x, RIM]); PROFILE.push([x, RIM]); }
// slope of the surface seen from the tub: the load turns with it until it is steeper than it can lie, then it slides
export const slopeAt = (angle) => Math.max(0, angle - TIP.repose);
// area below the line p·n = c and the two points where it meets the walls
export function cut(slope, c) {
  const n = [-Math.sin(slope), Math.cos(slope)], N = PROFILE.length, P = [], X = [], d = PROFILE.map((p) => p[0] * n[0] + p[1] * n[1] - c);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = PROFILE[i], b = PROFILE[j]; if (d[i] <= 0) P.push(a); if ((d[i] <= 0) !== (d[j] <= 0)) { const k = d[i] / (d[i] - d[j]), q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; P.push(q); X.push(q); } }
  let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const u = [Math.cos(slope), Math.sin(slope)]; X.sort((a, b) => a[0] * u[0] + a[1] * u[1] - b[0] * u[0] - b[1] * u[1]); return { area: Math.abs(A) / 2, a: X[0], b: X[X.length - 1] };
}
export const FULL = cut(0, 5).area;
// where the surface lies for a share of the full tub (tipping towards +x: b is the side of the lip)
export function level(slope, share) {
  let lo = 0, hi = 1.2; lo = -0.6; for (let i = 0; i < 26; i++) { const c = (lo + hi) / 2; if (cut(slope, c).area < share * FULL) lo = c; else hi = c; }
  const r = cut(slope, hi); return r.a ? r : { area: 0, a: [0, 0.515], b: [0, 0.515] };
}
// the most the tub can hold at this angle before it runs over the lip
export function holds(angle) { const s = slopeAt(angle), n = [-Math.sin(s), Math.cos(s)]; return Math.min(1, cut(s, 0.498 * n[0] + RIM * n[1]).area / FULL); }
// one step of a tipping cart. K: { k 0…1 (tilt), v shown share, real share, hold seconds } → rate = share that ran out in this step
export function tipStep(K, dt) {
  const open = K.v > K.real + 0.004 || K.hold > 0; K.hold = open && K.v > K.real + 0.004 ? Math.max(0.2, K.hold - dt) : Math.max(0, K.hold - dt);
  K.q = Math.min(1, Math.max(0, (K.q || 0) + (open ? dt / TIP.up : -dt / TIP.down))); K.k = ease(K.q); const was = K.v;
  // it runs over the lip the faster the more of it stands above; the last bit trickles out once the tub lies on its stop
  if (K.v > K.real) { const over = K.v - holds(K.k * TIP.angle), r = Math.min(TIP.fast, Math.max(0, over) * 5) + 0.22 * seg(K.k, 0.8, 1); K.v = Math.max(K.real, K.v - r * dt); } else K.v = K.real;
  K.rate = was > K.v ? was - K.v : 0; return K;
}
// which side a cart tips to (+1 = its own right): towards the target if that lies beside the track; else to the side you stand on, so you look into the tub –
// unless you stand right beside the cart, where the load would come down on your feet
export function tipSide(v, T, px, pz) {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw), side = (x, z) => (x - v.x) * c - (z - v.z) * s, t = side(T.x, T.z), p = side(px, pz), along = Math.abs((px - v.x) * s + (pz - v.z) * c);
  if (Math.abs(t) > 0.5) return t > 0 ? 1 : -1; const own = p < 0 ? -1 : 1; return along < (v.big ? 1.3 : 1) && Math.abs(p) < 1.7 ? -own : own;
}
