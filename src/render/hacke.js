// Pickaxe (0.5.323): own geometry, steel and ash as on the shovel. Grip at the origin, the shaft extends along -y, the head sits at y = -0.81:
// the point looks to -z (in front when it comes down), the broad cutting edge to +z. Two draw calls.
import { Geo, toolMats, ownMat } from './schaufel.js';

export const HEAD_Y = -0.81;
// in your hands: own materials (the ground cuts them off), less mirror, because you look at the shaded side of the head
export const handMat = (scene, m) => (scene['hand_' + m.name] ||= (() => { const q = ownMat(m); if (q.metallic > 0.3) { q.metallic *= 0.5; q.environmentIntensity = 1.5; } return q; })());
// head with point and edge: into S, the ground ends into E (the same collector for the plain pick)
export function drawHead(S, E = S) {
  const lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  // forged head: s = -1 point … 0 eye … +1 edge. Middle line, half width (x) and half height (y)
  const at = (s) => {
    const u = Math.abs(s), y = HEAD_Y + 0.004 + 0.092 * u * u, z = s * 0.318, eye = 1 - ss(0.07, 0.21, u);
    if (s <= 0) { const k = Math.max(0, (u - 0.13) / 0.87), p = Math.pow(1 - Math.min(1, k), 0.8); return [y, z, lerp(0.0025 + 0.0155 * p, 0.0365, eye), lerp(0.0025 + 0.0185 * p, 0.031, eye)]; }
    const k = Math.max(0, (u - 0.13) / 0.87); return [y, z, lerp(0.016 + 0.021 * Math.pow(k, 1.5), 0.0365, eye), lerp(0.019 * (1 - k) + 0.0016, 0.031, eye)];
  };
  const N = 48, R = 20, sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const part = (T, s0, s1, n) => T.grid(R, n, (a, b) => {
    const s = s0 + b * (s1 - s0), [y, z, w, h] = at(s), t = a * 2 * Math.PI, e = 0.42, d = 0.184 * s, c = Math.cos(Math.atan(d / 0.318)), q = Math.sin(Math.atan(d / 0.318)), hy = sg(Math.sin(t), e) * h, x = sg(Math.cos(t), e) * w;
    const hammered = 0.0006 * Math.sin(s * 61 + t * 3) * Math.sin(s * 37 - t * 2) * (1 - Math.abs(s)); // (forged, not cast)
    return [x + hammered * 2, y + hy * c + hammered, z - hy * q, 0.04 + 0.92 * a, 0.06 + 0.93 * Math.pow(Math.abs(s), 1.05)];
  }, (p) => [p[0], p[1] - at(p[2] / 0.318)[0], 0]);
  if (E === S) part(S, -1, 1, N); else { part(E, -1, -0.8, 8); part(S, -0.8, 0.8, 38); part(E, 0.8, 1, 8); }
  for (const s of [-1, 1]) { const [y, z, w, h] = at(s); E.grid(8, 1, (a, b) => { const t = a * 2 * Math.PI, e = 0.42; return [b * sg(Math.cos(t), e) * w, y + b * sg(Math.sin(t), e) * h, z, 0.5, 0.99]; }, () => [0, 0, s]); }
}
export function buildHacke(scene, name = 'tool') {
  const root = new BABYLON.TransformNode(name + '_spitzhacke', scene), S = new Geo(), W = new Geo(), M = toolMats(scene, 1, false), own = name === 'vmTool';
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  drawHead(S);
  // collar around the shaft under the head, wedge on top
  S.tube([[0, HEAD_Y + 0.062, 0, 0.0232, 0.0302], [0, HEAD_Y + 0.036, 0, 0.0262, 0.0335], [0, HEAD_Y + 0.02, 0, 0.0285, 0.036]], 20, (a, b) => [0.1 + a * 0.8, 0.1 + b * 0.15]);
  S.tube([[0, HEAD_Y - 0.0395, -0.017, 0.0028], [0, HEAD_Y - 0.0395, 0.017, 0.0028]], 8, () => [0.5, 0.9]);
  // shaft: oval, swells at the end so it cannot slip out of the hand, and towards the eye
  const P = []; for (let i = 0; i <= 22; i++) { const k = i / 22, y = 0.085 + k * (HEAD_Y - 0.038 - 0.085), knob = Math.exp(-(((y - 0.066) / 0.03) ** 2)), neck = ss(-0.5, -0.76, y); P.push([0, y, 0.004 * Math.sin(k * Math.PI * 1.1), 0.0148 + 0.0045 * knob + 0.0045 * neck + 0.0012 * Math.sin(k * 9), 0.0188 + 0.006 * knob + 0.0062 * neck]); }
  W.tube(P, 18, (a, b) => [a, b]);
  S.mesh('hackeStahl', scene, root, own ? handMat(scene, M.steel) : M.steel); W.mesh('hackeHolz', scene, root, own ? handMat(scene, M.wood) : M.wood);
  return root;
}
