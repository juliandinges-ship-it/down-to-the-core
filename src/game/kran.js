// Bucket hoist as a crane: the object's origin is where the bucket hangs; the foot stands R to the side (local -x).
// 'a' hand-cranked slewing post, 'b' (p.el) electric derrick. Shared by placing, support, controls, power and models.
export const KRAN = {
  a: { R: 1.7, legs: [[-1.4, -0.45], [-1.4, 0.45], [-2.2, -0.45], [-2.2, 0.45]], solid: [[[-1.7, 0], [-1.7, 0], 0.16], [[-2.2, -0.32], [-2.2, 0.32], 0.2]] },
  b: { R: 2.5, legs: [[-2.25, -0.6], [-2.25, 0.6], [-3.5, -0.6], [-3.5, 0.6]], solid: [[[-2.5, 0], [-2.5, 0], 0.2], [[-3.5, -0.4], [-3.5, 0.4], 0.28], [[-3.05, 0.35], [-3.05, 0.5], 0.22]] },
};
export const kranCap = (p) => (p.el ? 400 : 200); // kg per trip
export const kranOf = (p) => (p.el ? KRAN.b : KRAN.a);
export function kranAt(x, z, yaw, lx, lz) { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + lx * c + lz * s, z - lx * s + lz * c]; }
export const kranFoot = (p) => kranAt(p.x, p.z, p.yaw, -kranOf(p).R, 0);
// placing: you aim at the foot, the arm reaches away from you
export function kranFromFoot(x, z, yaw, el) { const R = (el ? KRAN.b : KRAN.a).R; return [x + R * Math.cos(yaw), z - R * Math.sin(yaw)]; }
