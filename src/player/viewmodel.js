// First-person view: arms, hands and the held tool / bucket in front of the camera.
// Drawn in rendering group 1 with its own depth buffer, so it never sinks into walls.
// Pure pose maths (vmPose) is separate from the meshes so it can be tested without a renderer.
import { lumpMat } from '../render/brocken.js';
import { stoneLoad } from '../render/schutt.js';
import { MATERIALS } from '../data/catalog.js';
import { buildTool, buildCarry, setBucketFill } from '../render/models.js';
import { LEFT, AIM, MOUTH, TIP } from '../render/elektro.js';
import { LIFT } from '../render/schaufel.js';
import { SMALL as SMALLS } from '../render/kleinwerkzeug.js';
import { machineMove, MACHINE } from './maschine.js';
import { M, pbr } from '../render/materials.js';
import { buildGlove, gloveMaterials } from '../render/glove.js';
import { removeCaster } from '../render/geo.js';
import { hasHands, buildHand, buildSleeve, placeHand, placeCuff } from '../render/hand.js';

export const VM_GROUP = 1;
const LONG = ['schaufel', 'spaten'];
const PICK = ['spitzhacke', 'spitzhacke_plus'];
const POWER = ['presslufthammer', 'bohrmaschine', 'bohrer_profi', 'bohrer_industrie', 'thermobohrer', 'sauger', 'sauger_industrie'];
export function toolKind(id) {
  if (!id || id === 'haende') return 'hands';
  if (LONG.includes(id)) return 'shovel';
  if (PICK.includes(id)) return 'pick';
  if (POWER.includes(id)) return id === 'presslufthammer' ? 'hammer' : 'drill';
  return 'small';
}
// load on the blade during a shovel stroke: 0 = empty … 1 = full heap (fills at the end of the thrust, is tipped out at the end of the lift)
export function shovelLoad(t, kind = 'shovel') {
  if (t < 0) return 0;
  if (kind === 'small' || kind === 'hands') return seg(t, 0.3, 0.42) * (1 - seg(t, 0.62, 0.78)); // scooped, carried up, tipped out
  return seg(t, 0.3, 0.46) * (1 - seg(t, 0.66, 0.8));
}
// blade centre and size (x, y, z, width, height) in tool space for the tools that carry a visible load
const BLADE = { loeffel: [0, -0.166, -0.006, 0.05, 0.072], kinderschaufel: [0, -0.29, -0.012, 0.13, 0.15], schaufel: [0, -1.07, 0.05, 0.24, 0.27], spaten: [0, -0.905, 0.024, 0.175, 0.25], gartenschaufel: [0, -0.2, -0.022, 0.075, 0.13] }; // (0.5.264: measured on the models, the load used to float above the blade)
export const GLOVE_SCALE = 1.25; // glove size in first person (the sleeve is 9 cm thick)
export const HAND_FWD = 0.24; // extra forward distance of both hands (m)
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (k) => k * k * (3 - 2 * k);
const seg = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

// Strokes of shovel and spade (0.5.322) as key poses in camera space. t: time in the stroke, R: right hand on the grip, D: where the
// tool points (x, y per 1 m forward), r: roll of the blade (rad, + = to the left), g: how far the left hand has slid down the shaft (m).
// The earth gives way at the start of a stroke, so it opens with the thrust. The end is the pose you rest and walk in.
export const STROKE = {
  schaufel: [
    { t: 0, R: [0.27, -0.27, 0.52], D: [-0.25, 0.10], r: 0, g: 0.4 },
    { t: 0.13, R: [0.25, -0.24, 0.76], D: [-0.215, 0.165], r: 0, g: 0.4 },     // driven in
    { t: 0.2, R: [0.25, -0.25, 0.82], D: [-0.215, 0.17], r: 0, g: 0.42 },    // the weight goes behind it
    { t: 0.36, R: [0.26, -0.34, 0.70], D: [-0.225, 0.31], r: 0.03, g: 0.46 }, // grip pushed down: the earth breaks loose
    { t: 0.53, R: [0.26, -0.27, 0.58], D: [-0.28, 0.23], r: 0.06, g: 0.52 },  // lifted, held level
    { t: 0.68, R: [0.19, -0.20, 0.64], D: [-0.62, 0.24], r: 0.95, g: 0.48 },  // thrown to the left into the container
    { t: 0.78, R: [0.20, -0.22, 0.60], D: [-0.56, 0.18], r: 0.8, g: 0.45 },
    { t: 1, R: [0.27, -0.27, 0.52], D: [-0.25, 0.10], r: 0, g: 0.4 },
  ],
  spaten: [
    { t: 0, R: [0.25, -0.20, 0.58], D: [-0.27, 0.03], r: 0, g: 0.3 },
    { t: 0.1, R: [0.21, -0.17, 0.72], D: [-0.21, 0.09], r: 0, g: 0.26 },      // set down
    { t: 0.24, R: [0.20, -0.20, 0.86], D: [-0.20, 0.10], r: 0, g: 0.24 },     // foot on the step, pressed in
    { t: 0.3, R: [0.20, -0.20, 0.87], D: [-0.20, 0.10], r: 0, g: 0.24 },
    { t: 0.46, R: [0.24, -0.34, 0.72], D: [-0.22, 0.27], r: 0, g: 0.34 },     // levered back until the block breaks off
    { t: 0.6, R: [0.25, -0.26, 0.62], D: [-0.27, 0.20], r: 0.04, g: 0.42 },   // lifted
    { t: 0.73, R: [0.21, -0.22, 0.64], D: [-0.45, 0.22], r: 1.75, g: 0.4 },   // turned over
    { t: 0.81, R: [0.21, -0.21, 0.62], D: [-0.44, 0.17], r: 1.65, g: 0.38 },
    { t: 1, R: [0.25, -0.20, 0.58], D: [-0.27, 0.03], r: 0, g: 0.3 },
  ],
  spitzhacke: [
    // swung over the right shoulder, so the view stays free. t = 0 is the top of the swing: the game breaks the ground when the stroke starts
    { t: 0, R: [0.35, -0.17, 0.52], D: [0.12, 1.0, -0.1], r: 0, g: 0.13 },
    { t: 0.1, R: [0.22, -0.27, 0.64], D: [-0.44, 0.94, 1], r: 0, g: 0.24 },    // hits
    { t: 0.15, R: [0.21, -0.36, 0.66], D: [-0.43, 0.94, 1], r: 0, g: 0.25 },   // driven in
    { t: 0.27, R: [0.21, -0.365, 0.66], D: [-0.43, 0.94, 1], r: 0, g: 0.27 },  // stuck: the blow is over
    { t: 0.42, R: [0.24, -0.27, 0.68], D: [-0.42, 0.62, 1], r: 0, g: 0.34 },   // grip lifted, the point breaks a piece loose
    { t: 0.6, R: [0.31, -0.28, 0.56], D: [-0.2, 0.75, 0.8], r: 0, g: 0.36 },  // drawn back
    { t: 0.8, R: [0.35, -0.21, 0.50], D: [0.04, 1.0, 0.22], r: 0, g: 0.22 },
    { t: 0.93, R: [0.35, -0.17, 0.52], D: [0.12, 1.0, -0.1], r: 0, g: 0.13 },
    { t: 1, R: [0.35, -0.17, 0.52], D: [0.12, 1.0, -0.1], r: 0, g: 0.13 },
  ],
};
// one-handed tools (0.5.324): stabbed in flat, scooped by the wrist, lifted and tipped out to the left, over the bucket
// They come in from the right, across the forearm, so the wrist stays almost straight.
// r < 0: the hollow side is turned towards you – looking down at the ground the blade then lies level and carries the earth
STROKE.gartenschaufel = [
  { t: 0, R: [0.27, -0.2, 0.62], D: [-1.25, 0.42], r: -0.8, g: 0 },
  { t: 0.14, R: [0.27, -0.13, 0.75], D: [-1.4, 0.3], r: -0.8, g: 0 },     // set
  { t: 0.3, R: [0.2, -0.145, 0.79], D: [-1.4, 0.2], r: -0.8, g: 0 },      // pushed in
  { t: 0.46, R: [0.22, -0.2, 0.73], D: [-1.15, 0.6], r: -0.8, g: 0 },     // wrist back: the earth breaks loose
  { t: 0.6, R: [0.18, -0.15, 0.64], D: [-1.5, 0.4], r: -0.8, g: 0 },    // lifted, held level
  { t: 0.74, R: [0.09, -0.12, 0.57], D: [-2.2, -0.1], r: -2.35, g: 0 }, // tipped out
  { t: 0.83, R: [0.1, -0.13, 0.57], D: [-2.1, -0.05], r: -2.2, g: 0 },
  { t: 1, R: [0.27, -0.2, 0.62], D: [-1.25, 0.42], r: -0.8, g: 0 },
];
STROKE.kinderschaufel = [
  { t: 0, R: [0.3, -0.21, 0.6], D: [-1.2, 0.36], r: -0.8, g: 0 },
  { t: 0.14, R: [0.33, -0.15, 0.73], D: [-1.35, 0.3], r: -0.8, g: 0 },
  { t: 0.3, R: [0.26, -0.165, 0.76], D: [-1.35, 0.2], r: -0.8, g: 0 },
  { t: 0.46, R: [0.27, -0.21, 0.7], D: [-1.15, 0.5], r: -0.8, g: 0 },
  { t: 0.6, R: [0.23, -0.16, 0.6], D: [-1.4, 0.34], r: -0.8, g: 0 },
  { t: 0.74, R: [0.14, -0.12, 0.54], D: [-2.1, -0.1], r: -2.35, g: 0 },
  { t: 0.83, R: [0.15, -0.13, 0.54], D: [-2, -0.05], r: -2.2, g: 0 },
  { t: 1, R: [0.3, -0.21, 0.6], D: [-1.2, 0.36], r: -0.8, g: 0 },
];
STROKE.loeffel = [ // scraped rather than stabbed
  { t: 0, R: [0.23, -0.19, 0.62], D: [-1.25, 0.42], r: -0.8, g: 0 },
  { t: 0.14, R: [0.19, -0.11, 0.76], D: [-1.4, 0.3], r: -0.8, g: 0 },
  { t: 0.27, R: [0.15, -0.12, 0.78], D: [-1.4, 0.2], r: -0.8, g: 0 },
  { t: 0.42, R: [0.16, -0.17, 0.72], D: [-1.15, 0.65], r: -0.8, g: 0 },
  { t: 0.56, R: [0.13, -0.12, 0.64], D: [-1.5, 0.4], r: -0.8, g: 0 },
  { t: 0.72, R: [0.03, -0.1, 0.57], D: [-2.2, -0.1], r: -2.4, g: 0 },
  { t: 0.82, R: [0.04, -0.11, 0.57], D: [-2.1, -0.05], r: -2.25, g: 0 },
  { t: 1, R: [0.23, -0.19, 0.62], D: [-1.25, 0.42], r: -0.8, g: 0 },
];
STROKE.spitzhacke_plus = STROKE.spitzhacke;
// how a pick is carried while you do not strike
export const CARRY = { R: [0.29, -0.29, 0.53], D: [-0.25, 0.07, 1], r: 0, g: 0.36 };
const flat = (q) => [...q.R, q.D[0], q.D[1], q.D[2] ?? 1, q.r, q.g], pose = (v) => ({ R: { x: v[0], y: v[1], z: v[2] }, D: [v[3], v[4], v[5]], roll: v[6], g: v[7] });
export const raisePose = (id, k) => { const a = flat(CARRY), b = flat(STROKE[id][0]), e = ease(Math.min(1, Math.max(0, k))); return pose(a.map((v, i) => lerp(v, b[i], e))); };
export function strokePose(id, t) {
  const K = STROKE[id], x = Math.min(1, Math.max(0, t)); let i = 0; while (i < K.length - 2 && x > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], p = K[Math.max(0, i - 1)], n = K[Math.min(K.length - 1, i + 2)], h = b.t - a.t, k = (x - a.t) / h;
  const A = flat(a), B = flat(b), P0 = flat(p), N = flat(n);
  const v = A.map((q, j) => { // smooth through every key pose, resting at both ends, never past a turning point
    const s0 = i ? (q - P0[j]) / (a.t - p.t) : 0, s1 = (B[j] - q) / h, s2 = b === n ? 0 : (N[j] - B[j]) / (n.t - b.t), mix = (u, w) => (u * w <= 0 ? 0 : 2 * u * w / (u + w)), m0 = mix(s0, s1) * h, m1 = mix(s1, s2) * h, k2 = k * k, k3 = k2 * k;
    return q * (2 * k3 - 3 * k2 + 1) + m0 * (k3 - 2 * k2 + k) + B[j] * (3 * k2 - 2 * k3) + m1 * (k3 - k2);
  });
  return pose(v);
}
// axes of the tool in camera space: y along the shaft (away from the head), z the working side. A pick turns in the plane of its swing (also straight up), a blade lies level
export function toolAxes(D, roll = 0, swing = false) {
  const n = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], y = n([-D[0], -D[1], -(D[2] ?? 1)]);
  let z; if (swing) z = X(n([1 - y[0] * y[0], -y[1] * y[0], -y[2] * y[0]]), y); else z = n([-y[0] * y[1], 1 - y[1] * y[1], -y[2] * y[1]]);
  if (roll) { const x = X(y, z), c = Math.cos(roll), s = Math.sin(roll); z = z.map((v, i) => v * c + x[i] * s); }
  return { x: X(y, z), y, z };
}
// where the edge or the point of a tool is, in camera space
export function tipOf(id, p) { const A = toolAxes(p.D, 0, PICK.includes(id)), [L, F] = REACH[id]; return [p.R.x, p.R.y, p.R.z].map((v, i) => v - A.y[i] * L + A.z[i] * F); }
// when the blade is in the ground (its tip hides there) and when the earth leaves it
export const BITE = { schaufel: [0.05, 0.42, 0.24], spaten: [0.07, 0.52, 0.34], spitzhacke: [0.085, 0.44, 0.2], spitzhacke_plus: [0.085, 0.44, 0.2], loeffel: [0.12, 0.4, 0.36], kinderschaufel: [0.12, 0.48, 0.39], gartenschaufel: [0.12, 0.43, 0.43] }, TOSS = { loeffel: [0.62, 0.76], kinderschaufel: [0.64, 0.78], gartenschaufel: [0.64, 0.78], schaufel: [0.6, 0.74], spaten: [0.66, 0.79] }, REACH = { schaufel: [1.225, 0.148], spaten: [1.05, 0.057], spitzhacke: [0.715, -0.318], spitzhacke_plus: [0.725, -0.315], loeffel: [0.207, 0.006], kinderschaufel: [0.377, 0.018], gartenschaufel: [0.288, 0.004] }; // (how far the edge is from the grip: along the shaft, and forward because the blade is bent)

// Pose of both hands and the tool in camera space (x right, y up, z forward), radians for the tool tilt.
// st: { kind, dig (0..1 or -1), phase, walk (0..1), sprint, time, climbing, crouch, bucket, landing }
export function vmPose(st) {
  const k = st.kind;
  // rest pose per kind
  const P = {
    R: { x: 0.25, y: -0.25, z: 0.46 }, L: { x: -0.25, y: -0.27, z: 0.46 },
    rx: -1.2, rz: -0.25, ry: 0, twoHand: false, showTool: k !== 'hands', bucket: !!st.bucket,
  };
  const pk = k === 'pick', sm = k === 'small', own = k === 'shovel' || sm ? strokePose(st.id || (sm ? 'loeffel' : 'schaufel'), st.dig >= 0 ? st.dig : 0) : pk ? (st.dig >= 0 ? strokePose('spitzhacke', st.dig) : raisePose('spitzhacke', st.raise || 0)) : null;
  if (own) { P.twoHand = !sm; P.small = sm; P.R = own.R; P.R.z -= HAND_FWD; P.D = own.D; P.roll = own.roll; P.slide = own.g; P.swing = pk; }
  // machines with a D-handle and a side handle (0.5.295): held at the lower right, the tip points at what you aim at
  const arm = k === 'hammer' || k === 'drill';
  if (arm) { P.twoHand = true; P.R = { x: 0.27, y: -0.29, z: 0.28 }; P.rx = -1.84 + (st.aim || 0); P.ry = -0.27; P.rz = 0; }
  if (k === 'hands') { P.R = { x: 0.21, y: -0.21, z: 0.46 }; P.L = { x: -0.21, y: -0.22, z: 0.46 }; }
  // walking bob (figure-eight), a bit stronger when sprinting; tiny breathing when standing
  const w = Math.min(1, st.walk || 0) * (st.sprint ? 1.4 : 1);
  const bx = Math.sin(st.phase) * 0.014 * w, by = -Math.abs(Math.cos(st.phase)) * 0.02 * w + Math.sin(st.time * 1.6) * 0.004;
  for (const h of [P.R, P.L]) { h.x += bx; h.y += by; }
  if (st.landing) { P.R.y -= st.landing * 0.06; P.L.y -= st.landing * 0.06; }
  P.R.z += HAND_FWD; P.L.z += HAND_FWD; // hands further out in front of the camera (0.5.93)
  // digging
  const t = st.dig;
  if (t >= 0) {
    if (k === 'hands') {
      // reach forward-down, scoop, bring it up
      const down = seg(t, 0, 0.4) * (1 - seg(t, 0.55, 1)), up = seg(t, 0.4, 0.7) * (1 - seg(t, 0.7, 1));
      const tipS = seg(t, 0.62, 0.76) * (1 - seg(t, 0.8, 1)); // tip it out over the container
      const carry = seg(t, 0.42, 0.6) * (1 - seg(t, 0.8, 0.95)); // the full hand/spoon is lifted into view
      P.R.y += -0.16 * down + 0.06 * up + 0.14 * carry; P.R.z += 0.2 * down + 0.08 * tipS; P.rx += 0.5 * down - 0.4 * up + 0.55 * tipS;
      P.L.y += -0.16 * down + 0.06 * up + 0.14 * carry; P.L.z += 0.2 * down + 0.08 * tipS;
    }
  }
  // the new machines keep running from stroke to stroke: leaned in, shaking, and they settle when you let go
  const run = !arm ? 0 : st.run ?? (t >= 0 ? Math.min(1, t * 6) * Math.min(1, (1 - t) * 6) : 0);
  if (arm) {
    // at rest the machine hangs a little lower and to the side, so you see more; it comes up when it starts
    const low = 1 - run, v = MACHINE[st.id] ? machineMove(st.id, st.work || 0, run) : null;
    P.R.x += 0.03 * low; P.R.y -= 0.035 * low; P.rx += 0.16 * low; P.ry -= 0.05 * low;
    P.R.z += 0.07 * run; P.R.y -= 0.015 * run; P.rx += 0.03 * run;
    if (v) {
      P.rx -= 0.1 * v.lift; P.R.y -= 0.045 * v.lift; P.R.z -= 0.02 * v.lift; P.ry += v.swing + 0.045 * v.side; P.R.x += 0.022 * v.side; P.turn = v.turn;
      const z = -Math.sin(P.rx), d = [z * Math.sin(P.ry), -Math.cos(P.rx), z * Math.cos(P.ry)]; P.axis = d; P.base = { ...P.R };
      P.R.x += d[0] * v.push + v.shake[0]; P.R.y += d[1] * v.push + v.shake[1]; P.R.z += d[2] * v.push;
    }
  }
  // climbing a ladder: tool away, hands reach for the rungs alternately
  if (st.climbing) {
    const c = Math.sin(st.phase * 1.2);
    P.showTool = false; P.twoHand = false; P.bucket = false;
    P.R = { x: 0.22, y: -0.05 + c * 0.12, z: 0.42 + HAND_FWD }; P.L = { x: -0.22, y: -0.05 - c * 0.12, z: 0.42 + HAND_FWD };
  }
  // a bucket hangs in the left hand (unless that hand is on the tool)
  if (P.bucket && P.twoHand) P.bucket = false;
  if (P.bucket) { P.L = { x: -0.3 + bx, y: -0.14 + by, z: 0.52 + HAND_FWD }; if (sm && t >= 0) { const a = seg(t, 0.45, 0.68) * (1 - seg(t, 0.8, 1)); P.L.x += 0.08 * a; P.L.y += 0.03 * a; P.L.z -= 0.07 * a; P.R.x -= 0.055 * a; P.R.y -= 0.01 * a; P.R.z += 0.13 * a; } } // (meets the blade when it is tipped out) raised a little so the bucket shows at the bottom left
  return P;
}

// where the second hand grips a two-handed tool (in tool space: grip at 0, tool extends along -y)
const SECOND = { shovel: [0, -0.42, 0], pick: [0, -0.32, 0] };
export const secondGrip = (id) => LEFT[id] || SECOND[toolKind(id)];
// direction of the handle in tool space, towards the forefinger: along the shaft, or across for the T-handles (right hand, left hand)
export const SHAFT = [[0, -1, 0], [0, -1, 0]], ARM = [[0, 0, 1], [1, 0, 0]], BAR = [[-1, 0, 0], [0, -1, 0]];   // ARM: D-handle upright, side handle across

// v turned about the unit axis a by w (a small handle takes the hand along when it is tipped out)
export function turnAbout(v, a, w) { const c = Math.cos(w), s = Math.sin(w), d = (v[0] * a[0] + v[1] * a[1] + v[2] * a[2]) * (1 - c); return [v[0] * c + (a[1] * v[2] - a[2] * v[1]) * s + a[0] * d, v[1] * c + (a[2] * v[0] - a[0] * v[2]) * s + a[1] * d, v[2] * c + (a[0] * v[1] - a[1] * v[0]) * s + a[2] * d]; }
// one-handed tools: the shoulder point sits low behind the hand, the handle lies obliquely in the palm (up to 22°), what is left bends the wrist
export const smallElbow = (h) => [h.x * 0.6 + 0.2, -0.72, h.z - 0.42];
export function smallGrip(axis, f) {
  const c = axis[0] * f[0] + axis[1] * f[1] + axis[2] * f[2], need = Math.PI / 2 - Math.acos(Math.max(-1, Math.min(1, c))), w = Math.sign(need) * Math.min(0.38, Math.abs(need)); if (Math.abs(need) < 1e-4) return axis;
  const n = [f[1] * axis[2] - f[2] * axis[1], f[2] * axis[0] - f[0] * axis[2], f[0] * axis[1] - f[1] * axis[0]], l = Math.hypot(...n) || 1; return turnAbout(axis, n.map((v) => v / l), w);
}
// how far the wrist is bent sideways (degrees) in a pose of these tools
export function smallWrist(p) { const E = smallElbow(p.R), f = gloveDir({ x: E[0], y: E[1], z: E[2] }, p.R), l = Math.hypot(...p.D), a = smallGrip(p.D.map((v) => v / l), f); return Math.abs(90 - Math.acos(a[0] * f[0] + a[1] * f[1] + a[2] * f[2]) * 180 / Math.PI); }
// direction of the forearm (elbow → hand), normalised – the glove looks along it (testable without a renderer)
export function gloveDir(E, H) {
  const d = [H.x - E.x, H.y - E.y, H.z - E.z], l = Math.hypot(d[0], d[1], d[2]) || 1;
  return d.map((v) => v / l);
}

// what lies on the blade (size 1): loose earth in lumps, or the block the spade has cut out
function heapMesh(scene, block) {
  const m = BABYLON.MeshBuilder.CreateIcoSphere('vmLoad', { radius: 0.5, subdivisions: 6, flat: true, updatable: true }, scene), p = m.getVerticesData(BABYLON.VertexBuffer.PositionKind), h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < p.length; i += 3) {
    let [x, y, z] = [p[i] * 2, p[i + 1] * 2, p[i + 2] * 2]; const q = (v) => Math.round(v * 1000) / 1000, n = h(q(x), q(y), q(z)) - 0.5, big = Math.sin(x * 5.1 + 1) * Math.sin(y * 4.3 + 2) * Math.sin(z * 4.7 + 0.5);
    if (block) { const e = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), k = 0.62 / e + 0.3; x *= k; y *= k; z *= k; }
    const k = 0.5 * (1 + n * (block ? 0.12 : 0.2) + big * (block ? 0.1 : 0.34)); p[i] = x * k; p[i + 1] = y * k; p[i + 2] = z * k;
  }
  m.updateVerticesData(BABYLON.VertexBuffer.PositionKind, p); const nn = new Float32Array(p.length); BABYLON.VertexData.ComputeNormals(p, m.getIndices(), nn); m.updateVerticesData(BABYLON.VertexBuffer.NormalKind, nn); return m;
}

export class ViewModel {
  constructor(scene, cam) {
    this.scene = scene; this.cam = cam;
    scene.setRenderingAutoClearDepthStencil(VM_GROUP, true, true, false);
    const m = M();
    this.root = new BABYLON.TransformNode('vm', scene); this.root.parent = cam;
    const node = (n, p) => { const x = new BABYLON.TransformNode(n, scene); x.parent = p; return x; };
    this.hR = node('vmHandR', this.root); this.hL = node('vmHandL', this.root);
    this.grip = node('vmGrip', this.hR); // tool holder (tilted)
    // leather work gloves (0.5.105, replace the bare sphere hands); they turn with the forearm every frame
    const gm = gloveMaterials(pbr, scene), real = hasHands(); // (the simple gloves are only the fallback when assets/hands could not be loaded)
    this.gloveR = buildGlove(scene, this.hR, 1, gm, (ms) => this.flag(ms));
    this.gloveL = buildGlove(scene, this.hL, -1, gm, (ms) => this.flag(ms));
    if (real) { this.gloveR.setEnabled(false); this.gloveL.setEnabled(false); this.handR = buildHand(scene, 1, this.hR, this.root, (ms) => this.flag(ms)); this.handL = buildHand(scene, -1, this.hL, this.root, (ms) => this.flag(ms)); }
    // heap of dirt cupped in the bare hands (only shown while digging with them)
    this.handLoad = BABYLON.MeshBuilder.CreateSphere('vmHandLoad', { diameter: 1, segments: 8 }, scene);
    this.handLoad.material = lumpMat('erde'); this.handLoad.parent = this.hR; this.handLoad.isVisible = false; this.flag(this.handLoad);
    this.gloveR.scaling.setAll(GLOVE_SCALE); this.gloveL.scaling.setAll(GLOVE_SCALE);
    // arms: long work-shirt sleeves from the shoulder to the wrist (the glove cuff covers the end) – stretched every frame
    const limb = (n, d, mat) => this.prep(BABYLON.MeshBuilder.CreateCylinder(n, { height: 1, diameterTop: d * 0.85, diameterBottom: d, tessellation: 12 }, scene), mat, this.root);
    const arm = (s, seed) => (real ? [['vmSleeve', 0.12], ['vmFore', 0.092]].map(([n, d], i) => { const x = buildSleeve(scene, n + s, d, seed + i); x.parent = this.root; this.flag(x); return x; }) : [limb('vmSleeve' + s, 0.12, m.shirt), limb('vmFore' + s, 0.092, m.shirt)]);
    this.armR = arm('R', 1); this.armL = arm('L', 4);
    this.toolId = null; this.tool = null; this.bucketId = null; this.bucket = null;
    this.enabled = true;
  }
  prep(mesh, mat, parent) {
    mesh.material = mat; mesh.parent = parent; this.flag(mesh); return mesh;
  }
  flag(mesh) {
    mesh.renderingGroupId = VM_GROUP; mesh.isPickable = false; mesh.receiveShadows = false; mesh.alwaysSelectAsActiveMesh = true;
    removeCaster(mesh);
  }
  setTool(id) {
    if (this.toolId === id) return;
    if (this.tool) this.tool.dispose();
    this.tool = null; this.toolId = id; this.load = null;
    if (!id || id === 'haende') return;
    this.tool = buildTool(id, this.scene, 'vmTool');
    this.tool.parent = this.grip; this.cut = null;
    if (STROKE[id] || TIP[id]) { this.sunk = null; this.cut = this.tool.getChildMeshes(false).map((ms) => ms.material); } // (their own materials: the ground cuts off what sticks in it, see update)
    for (const ms of this.tool.getChildMeshes(false)) this.flag(ms);
    // heap of dirt on the blade (flattened sphere, tinted by what was dug)
    this.load = null;
    const B = BLADE[id];
    if (B) {
      const m = STROKE[id] ? heapMesh(this.scene, id === 'spaten') : BABYLON.MeshBuilder.CreateSphere('vmLoad', { diameter: 1, segments: 8 }, this.scene);
      m.material = lumpMat('erde');
      m.parent = this.tool; m.isVisible = false; this.flag(m); this.load = { mesh: m, blade: B };
    }
  }
  // material and size (0..1) of what the next stroke carries
  // broken rock lies on the blade (or in the hand) as single stones, not as a lump (0.5.329). m: the lump they take the place of
  asStones(L, m) {
    if (!this.loadOf || !((MATERIALS[this.loadOf] || {}).hardness >= 3) || this.loadOf.endsWith('barren')) { if (L.st) L.st.isVisible = false; return; }
    if (L.of !== this.loadOf) { if (L.st) L.st.dispose(); L.st = stoneLoad(this.scene, this.loadOf); L.st.parent = m.parent; if (L.turn) L.st.rotation.x = -Math.PI / 2; this.flag(L.st); L.of = this.loadOf; }
    if (L.turn) L.st.scaling.set(m.scaling.x, m.scaling.z, m.scaling.y); else L.st.scaling.copyFrom(m.scaling); L.st.position.copyFrom(m.position); L.st.isVisible = true; m.isVisible = false;
  }
  setLoad(mat, frac) { this.loadOf = mat; this.loadFrac = Math.max(0.2, Math.min(1, frac)); }
  // tip of the held machine in the world (the nozzle of the vacuums)
  tip() { const y = MOUTH[this.toolId]; if (!this.enabled || !this.tool || !y) return null; const w = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0, y, 0), this.tool.getWorldMatrix()); return [w.x, w.y, w.z]; }
  setBucket(id, isBarrow) {
    const want = id && id !== 'haende' && !isBarrow ? id : null;
    if (this.bucketId === want) return;
    if (this.bucket) this.bucket.root.dispose();
    this.bucket = null; this.bucketId = want;
    if (!want) return;
    this.bucket = buildCarry(this.scene, want, true);
    this.bucket.root.parent = this.hL; this.bucket.root.position.set(0, -0.02, 0); this.bucket.root.scaling.setAll(0.85);
    for (const ms of this.bucket.root.getChildMeshes(false)) this.flag(ms);
  }
  updateBucket(fill, mat, load) { if (this.bucket) setBucketFill(this.bucket, fill, mat, load); for (const ms of this.bucket ? this.bucket.root.getChildMeshes(false) : []) if (ms.renderingGroupId !== VM_GROUP) this.flag(ms); }
  setEnabled(on) { if (this.enabled === on) return; this.enabled = on; this.root.setEnabled(on); }
  // stretch a cylinder (height 1 along y) between a and b
  stretch(mesh, a, b) {
    const d = b.subtract(a), len = Math.hypot(d.x, d.y, d.z);
    mesh.position.copyFrom(a.add(b).scale(0.5));
    mesh.scaling.y = Math.max(0.01, len);
    // rotate +y onto the direction: axis = y × n = (n.z, 0, -n.x), angle from n.y
    const nx = d.x / (len || 1), ny = d.y / (len || 1), nz = d.z / (len || 1), s = Math.hypot(nz, nx);
    mesh.rotationQuaternion = s < 1e-5 ? BABYLON.Quaternion.Identity() : BABYLON.Quaternion.RotationAxis(new BABYLON.Vector3(nz / s, 0, -nx / s), Math.atan2(s, ny));
  }
  // the ground swallows the blade while it bites: everything below the surface is cut off (the surface runs through the point where the edge touches)
  sink(st) {
    const b = BITE[this.toolId]; if (!b || !this.cut) return;
    const on = st.dig >= 0 && st.dig < b[1] && !!st.ground;
    if (on && !this.sunk) { this.sunk = { at: tipOf(this.toolId, strokePose(this.toolId, b[0])), n: st.ground }; }
    if (!on) this.sunk = null;
    let plane = null; if (on) { this.root.computeWorldMatrix(true); const w = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(...this.sunk.at), this.root.getWorldMatrix()), n = this.sunk.n; plane = new BABYLON.Plane(-n[0], -n[1], -n[2], n[0] * w.x + n[1] * w.y + n[2] * w.z); }
    for (const m of this.cut) m.clipPlane = plane;
  }
  // the same for chisel and drills: the surface runs through the point where the tip touches when the machine starts
  drill(st, P) {
    const L = TIP[this.toolId]; if (!L || !this.cut) return;
    if (this.run < 0.35 || !st.ground || !P.base) this.sunk = null;
    else if (!this.sunk) { const Q = vmPose({ phase: 0, walk: 0, time: 0, dig: 0, id: this.toolId, kind: toolKind(this.toolId), aim: AIM[this.toolId], run: 1, work: 0 }); this.sunk = { at: [Q.base.x, Q.base.y, Q.base.z].map((v, i) => v + Q.axis[i] * (L + 0.008)) }; }
    let plane = null; if (this.sunk) { this.root.computeWorldMatrix(true); const w = BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(...this.sunk.at), this.root.getWorldMatrix()), n = st.ground; plane = new BABYLON.Plane(-n[0], -n[1], -n[2], n[0] * w.x + n[1] * w.y + n[2] * w.z); }
    for (const m of this.cut) m.clipPlane = plane;
  }
  // nothing else in the hands for now
  empty() {
    this.held = true; if (this.tool) this.tool.setEnabled(false); if (this.bucket) this.bucket.root.setEnabled(false); for (const L of [this.load, this.handStones]) if (L && L.st) L.st.isVisible = false; if (this.load) this.load.mesh.isVisible = false; this.handLoad.isVisible = false;
  }
  // both hands on the edges of the tablet (0.5.371). q: player/anrufhand.js, in front of the camera
  holdTablet(q) {
    if (!this.enabled) return; this.empty(); if (!this.handR) return; this.group(VM_GROUP); const V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]), c = Math.cos(q.roll), s = Math.sin(q.roll);
    for (const [arm, node, h, sx] of [[this.armR, this.hR, this.handR, 1], [this.armL, this.hL, this.handL, -1]]) {
      const ex = sx * (q.w / 2 + 0.03), ey = -q.h * 0.16, at = [q.x + c * ex - s * ey, q.y + s * ex + c * ey * Math.cos(q.tilt), q.z + 0.004 + ey * Math.sin(q.tilt)], S = [0.3 * sx, -0.5, -0.05], E = [S[0] + (at[0] - S[0]) * 0.5 + 0.1 * sx, S[1] + (at[1] - S[1]) * 0.5 - 0.05, S[2] + (at[2] - S[2]) * 0.5];
      node.position.set(at[0], at[1], at[2]); const o3 = (a) => ({ x: a[0], y: a[1], z: a[2] }), w = placeHand(h, at, gloveDir(o3(E), o3(at)), [-s, c * Math.cos(q.tilt), Math.sin(q.tilt)], 0), d = gloveDir(o3(E), o3(w));
      this.stretch(arm[0], V(S), V(E)); this.stretch(arm[1], V(E), V(w.map((v, j) => v - d[j] * 0.03))); placeCuff(h, w, d);
    }
  }
  // both hands on something in the world: grips of the wheelbarrow, rim of the mine cart (0.5.346). H = { sh: shoulders, hands: [{ p, axis }], side: unit to the right }, right hand first
  holdAt(H) {
    if (!this.enabled || !this.handR) return; this.empty();
    this.group(0); const c = this.cam, V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]), M = BABYLON.Matrix.RotationYawPitchRoll(c.rotation.y, c.rotation.x, c.rotation.z); M.invert();
    const P = (p) => { const v = BABYLON.Vector3.TransformCoordinates(V(p).subtract(c.position), M); return [v.x, v.y, v.z]; }, D = (p) => { const v = BABYLON.Vector3.TransformNormal(V(p), M); return [v.x, v.y, v.z]; }, o3 = (a) => ({ x: a[0], y: a[1], z: a[2] });
    for (const [arm, node, h, sx, i] of [[this.armR, this.hR, this.handR, 1, 0], [this.armL, this.hL, this.handL, -1, 1]]) {
      const S = P(H.sh[i]), at = P(H.hands[i].p), out = D([H.side[0] * sx * 0.05, -0.07, H.side[2] * sx * 0.05]), E = S.map((v, j) => v + (at[j] - v) * 0.5 + out[j]); node.position.set(at[0], at[1], at[2]);
      const w = placeHand(h, at, gloveDir(o3(E), o3(at)), D(H.hands[i].axis), 0), d = gloveDir(o3(E), o3(w)); this.stretch(arm[0], V(S), V(E)); this.stretch(arm[1], V(E), V(w.map((v, j) => v - d[j] * 0.03))); placeCuff(h, w, d);
    }
  }
  // these hands stand among the things of the world (group 0), the ones with a tool are drawn over everything
  group(g) { if (this.grp === g) return; this.grp = g; for (const m of [...this.armR, ...this.armL, ...this.hR.getChildMeshes(false), ...this.hL.getChildMeshes(false), this.handR.cuff, this.handL.cuff]) m.renderingGroupId = g; }
  update(st) {
    if (!this.enabled) return;
    if (this.held) { this.held = false; this.group(VM_GROUP); }
    // how much the machine runs (0 … 1): stays on between two strokes, runs down after the last one
    this.runT = st.dig >= 0 ? 0.14 : (this.runT || 0) - st.dt; this.run = lerp(this.run || 0, this.runT > 0 ? 1 : 0, Math.min(1, st.dt / (this.runT > 0 ? 0.07 : 0.16))); if (this.run < 0.004) this.run = 0; this.work = this.run > 0 ? (this.work || 0) + st.dt : 0;
    const P = vmPose({ ...st, id: this.toolId, kind: toolKind(this.toolId), bucket: !!this.bucket, aim: AIM[this.toolId], run: this.run, work: this.work });
    const k = Math.min(1, st.dt * (P.D && st.dig >= 0 ? (P.swing ? 70 : 40) : P.swing && st.raise > 0 ? 40 : P.axis && this.run > 0.3 ? 75 : 20));
    const H = (n, p) => { n.position.x = lerp(n.position.x, p.x, k); n.position.y = lerp(n.position.y, p.y, k); n.position.z = lerp(n.position.z, p.z, k); };
    H(this.hR, P.R);
    this.grip.rotation.x = lerp(this.grip.rotation.x, P.rx, k); this.grip.rotation.z = lerp(this.grip.rotation.z, P.rz, k); this.grip.rotation.y = lerp(this.grip.rotation.y, P.ry, k);
    if (P.D) { // shovel, spade and pick: along a direction instead of angles
      const A = toolAxes(P.D, P.roll, P.swing), V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]), q = BABYLON.Quaternion.RotationQuaternionFromAxis(V(A.x), V(A.y), V(A.z));
      this.grip.rotationQuaternion = this.grip.rotationQuaternion ? BABYLON.Quaternion.Slerp(this.grip.rotationQuaternion, q, k) : q;
      if (this.tool) this.sink(st);
    } else if (this.grip.rotationQuaternion) this.grip.rotationQuaternion = null;
    if (this.tool && MACHINE[this.toolId]) { this.tool.rotation.y = lerp(this.tool.rotation.y, P.turn || 0, k); this.drill(st, P); }
    const kd = toolKind(this.toolId), hl = this.handLoad;
    if (hl) {
      const a = (!this.toolId || this.toolId === 'haende') ? shovelLoad(st.dig, 'hands') : 0;
      hl.isVisible = a > 0.02;
      if (hl.isVisible) {
        const f = (this.loadFrac || 0.6) * a;
        hl.scaling.set(0.11, 0.025 + 0.045 * f, 0.11); hl.position.set(0, 0.035, 0.06);
        if (this.loadOf) hl.material = lumpMat(this.loadOf); this.asStones(this.handStones = this.handStones || { turn: true }, hl);
      } else if (this.handStones && this.handStones.st) this.handStones.st.isVisible = false;
    }
    if (this.load) {
      const S = TOSS[this.toolId], bite = BITE[this.toolId], m = this.load.mesh, B = this.load.blade, a = S ? (st.dig < 0 ? 0 : seg(st.dig, bite[2], bite[2] + 0.06) * (1 - seg(st.dig, S[1] - 0.02, S[1] + 0.05))) : shovelLoad(st.dig, kd);
      m.isVisible = a > 0.02;
      if (m.isVisible) {
        const f = (this.loadFrac || 0.6) * a, h = 0.03 + 0.09 * f;
        m.scaling.set(B[3] * 0.8, B[4] * 0.75, h); // z is the heap height (on the +z face of the blade)
        m.position.set(B[0], B[1] + 0.01, B[2] + 0.012 + h * 0.3);
        if (S) { const fly = Math.max(0, Math.min(1, (st.dig - S[0]) / (S[1] + 0.05 - S[0]))), cl = this.toolId === 'spaten'; m.scaling.set(B[3] * (cl ? 0.92 : 0.9), B[4] * 0.86, cl ? 0.07 + 0.05 * f : 0.06 + 0.1 * f); if (SMALLS.includes(this.toolId)) m.scaling.z = B[3] * (0.35 + 0.5 * f); m.position.set(0, B[1] - 0.42 * fly * fly, B[2] + (cl ? 0.03 : 0.022) + 0.3 * fly * fly); if (SMALLS.includes(this.toolId)) m.position.set(0, B[1] - 0.04 * fly, B[2] + 0.012 + (this.bucket ? 0.17 : 0.34) * fly * fly); m.rotation.x = -(LIFT[this.toolId] || 0.06); } // (slides off and flies on)
        if (this.loadOf) m.material = lumpMat(this.loadOf); this.asStones(this.load, m);
      } else if (this.load.st) this.load.st.isVisible = false;
    }
    if (this.tool) {
      this.tool.setEnabled(P.showTool);
      const pw = this.tool.metadata && this.tool.metadata.power; if (pw) pw.step(st.dt, this.run);
    }
    // second hand: on the tool, else its own pose
    const sec = secondGrip(this.toolId);
    if (P.twoHand && sec && this.tool) {
      this.root.computeWorldMatrix(true); this.hR.computeWorldMatrix(true); this.grip.computeWorldMatrix(true); this.tool.computeWorldMatrix(true);
      const w = BABYLON.Vector3.TransformCoordinates(P.slide ? new BABYLON.Vector3(0, -P.slide, 0) : new BABYLON.Vector3(sec[0], sec[1], sec[2]), this.tool.getWorldMatrix());
      const inv = this.root.getWorldMatrix().clone().invert();
      this.hL.position.copyFrom(BABYLON.Vector3.TransformCoordinates(w, inv));
    } else H(this.hL, P.L);
    if (this.bucket) { this.bucket.root.setEnabled(P.bucket); this.bucket.root.rotation.x = Math.sin(st.phase) * 0.08 * Math.min(1, st.walk || 0); }
    if (this.handR) { // gloved hands (render/hand.js): closed around handle, bucket or rung, else relaxed; digging without a tool the palms turn up
      const T = LEFT[this.toolId] ? ARM : P.D && !P.swing && !P.small ? BAR : SHAFT, hold = this.tool && P.showTool, scoop = (!this.toolId || this.toolId === 'haende') && !P.bucket ? shovelLoad(st.dig, 'hands') : 0;
      const G = this.grip.rotationQuaternion ? new BABYLON.Matrix() : BABYLON.Matrix.RotationYawPitchRoll(this.grip.rotation.y, this.grip.rotation.x, this.grip.rotation.z); if (this.grip.rotationQuaternion) this.grip.rotationQuaternion.toRotationMatrix(G); const dirOf = (a) => { const v = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(a[0], a[1], a[2]), G); return [v.x, v.y, v.z]; };
      for (const [arm, node, h, sx, i] of [[this.armR, this.hR, this.handR, 1, 0], [this.armL, this.hL, this.handL, -1, 1]]) {
        const at0 = node.position, sm = P.small && i === 0 && !st.climbing, S = sm ? smallElbow(at0) : [0.3 * sx, -0.5, -0.05], at = [node.position.x, node.position.y, node.position.z], f = gloveDir({ x: S[0], y: S[1], z: S[2] }, node.position);
        const axis = st.climbing || (i === 1 && P.bucket) ? [-sx, 0, 0] : hold && (i === 0 || P.twoHand) ? sm ? smallGrip(dirOf(T[i]), f) : dirOf(T[i]) : null;
        const w = placeHand(h, at, sm && axis ? turnAbout(f, axis, ((P.roll ?? -0.8) + 0.8) * 0.3) : f, axis, axis ? 0 : scoop), E = S.map((v, j) => v + (w[j] - v) * 0.5), d = gloveDir({ x: E[0], y: E[1], z: E[2] }, { x: w[0], y: w[1], z: w[2] });
        const V = (a) => new BABYLON.Vector3(a[0], a[1], a[2]); this.stretch(arm[0], V(S), V(E)); this.stretch(arm[1], V(E), V(w.map((v, j) => v - d[j] * 0.03))); placeCuff(h, w, d);
      }
      return;
    }
    // arms from just below/beside the camera to the hands
    for (const [arm, hand, sx, glove] of [[this.armR, this.hR, 1, this.gloveR], [this.armL, this.hL, -1, this.gloveL]]) {
      const S = new BABYLON.Vector3(0.3 * sx, -0.5, -0.05), Hh = hand.position.clone();
      Hh.z -= 0.03;
      const E = S.add(Hh.subtract(S).scale(0.5));
      // the glove points along the forearm, back of the hand up and turned a little inwards;
      // the sleeve ends inside the glove cuff
      const dir = gloveDir(E, Hh), D = new BABYLON.Vector3(dir[0], dir[1], dir[2]);
      this.stretch(arm[0], S, E); this.stretch(arm[1], E, Hh.subtract(D.scale(GLOVE_SCALE * 0.06)));
      glove.rotationQuaternion = BABYLON.Quaternion.FromLookDirectionLH(D.negate(), new BABYLON.Vector3(-0.25 * sx, 1, 0)) // (Babylon's look rotation maps +z to the opposite side here);
    }
  }
}
