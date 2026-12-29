// Movement of the tunnel excavator (0.5.298), pure numbers: how it creeps forward, how the boom sweeps the round face, tracks, chain.
// Machine frame: origin on the ground in the middle, +z = forwards, +y = up. The logic digs a round piece (`reach` ahead) every
// half metre, which leaves a tunnel of TB.face radius and a flatter end (TB.deep); here the machine glides in between, and the telescopic boom always reaches the face that is really there.
import { BAGGER } from '../game/logistics.js';
export const TB = { pivot: [0, 1.5, 0.38], head: 0.27, lref: 2.4, lift: 0.38, face: 1.25, deep: 0.74, trackX: 0.66, hl: 0.82, th: 0.5, shoes: 34 };
// metres it is shown behind the place the logic has already reached: 0.5 right after a step, 0 just before the next one
export const lagOf = (p) => ((p.u || 0) < BAGGER.step * 0.5 ? 0 : Math.max(0, BAGGER.step - Math.min(BAGGER.step, p.acc || 0)));
// the shown lag follows calmly (never jumps, also when a stop resets the logic's counter)
export function glide(have, want, moved, dt) {
  const at = have + moved;                                   // the logic went ahead by `moved`
  if (at > 1.2) return want;                                 // loaded, or set down anew
  const d = want - at, m = 0.35 * dt; return at + Math.max(-m, Math.min(m * 0.25, d));
}
// path of the cutter over the face: row by row from the bottom to the top and back, t in metres of way
const ROWS = 6, RAD = TB.face - TB.head * 0.75;
const PATH = (() => { const pts = []; for (let i = 0; i < ROWS; i++) { const y = -RAD * 0.94 + i / (ROWS - 1) * RAD * 1.88, w = Math.sqrt(Math.max(0, RAD * RAD - y * y)) * 0.97, s = i % 2 ? -1 : 1; pts.push([-w * s, y], [w * s, y]); }
  const all = pts.concat(pts.slice(1, -1).reverse()), len = [0]; for (let i = 0; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length]; len.push(len[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return { all, len, L: len[len.length - 1] }; })();
export const sweepLen = PATH.L;
export function sweep(t) {
  const q = ((t % PATH.L) + PATH.L) % PATH.L; let i = 0; while (PATH.len[i + 1] < q) i++;
  const a = PATH.all[i], b = PATH.all[(i + 1) % PATH.all.length], l = PATH.len[i + 1] - PATH.len[i], k = l > 1e-9 ? (q - PATH.len[i]) / l : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
// speed of the head (m/s): brisk along a row, slow where it turns and bites into the next one
export function paceAt(t) { const q = ((t % PATH.L) + PATH.L) % PATH.L; let i = 0; while (PATH.len[i + 1] < q) i++; const e = Math.min(1, Math.min(q - PATH.len[i], PATH.len[i + 1] - q) / 0.3); return 0.4 + 1.0 * e * e * (3 - 2 * e); }
// how far the tracks stand above the machine's own level: mean floor under them (floors: heights over that level, null = none there)
export function standOn(floors) { const l = floors.filter((v) => Number.isFinite(v) && v > -0.6 && v < 1); return l.length ? Math.max(0, Math.min(0.45, l.reduce((a, b) => a + b, 0) / l.length)) : 0; }
// middle of the cutter head in the machine frame. lag, lift: how far the shown machine is behind / raised
// slope: the machine lies along the tunnel, the logic measures upright: middle of the face in the tilted frame
export const faceAt = (slope = 0) => { const a = Math.atan(slope), c = Math.cos(a), s = Math.sin(a), y = BAGGER.R + slope * BAGGER.reach; return [y * c - BAGGER.reach * s, BAGGER.reach * c + y * s]; };
export function headAt(t, lag = 0, lift = 0, slope = 0) { const [x, y] = sweep(t), C = faceAt(slope); return [x, C[0] + y - lift, C[1] + lag * Math.hypot(1, slope) + TB.deep * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (RAD * RAD)))]; }
// angles and length of the boom that puts its head there
export function boomTo(h) { const d = h.map((v, i) => v - TB.pivot[i]), f = Math.hypot(d[0], d[2]); return { yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(d[1], f), len: Math.hypot(d[1], f) }; }
// lifting cylinders (in the frame of the turret, y/z from the pivot): foot A, eye B on the boom → angle and length
export const CYL = { a: [-0.34, 0.12], b: [-0.12, 0.98] };
export function cylAt(pitch) { const c = Math.cos(pitch), s = Math.sin(pitch), y = CYL.b[0] * c + CYL.b[1] * s - CYL.a[0], z = -CYL.b[0] * s + CYL.b[1] * c - CYL.a[1]; return { ang: Math.atan2(y, z), len: Math.hypot(y, z) }; }
// way of the rock: apron → chain conveyor through the machine → tail over the belt. s in metres → [y, z, slope angle, half width]
const WAY = [[0.1, 1.95], [0.3, 1.2], [0.72, 0.45], [1.12, -2.08]];
const WL = WAY.slice(1).map((b, i) => Math.hypot(b[0] - WAY[i][0], b[1] - WAY[i][1]));
export const wayLen = WL.reduce((a, b) => a + b, 0), apronLen = WL[0];
export function wayAt(s) { let i = 0, q = Math.max(0, Math.min(wayLen - 1e-6, s)); while (i < WL.length - 1 && q > WL[i]) q -= WL[i++]; const a = WAY[i], b = WAY[i + 1], k = q / WL[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], a[1] - b[1]), i ? 0.17 : 0.72 - 0.55 * k]; }
// ---- load, lights (0.5.299) ----
// one lump on its way: s metres from the front edge of the apron, u = -1 … 1 across. After the tail drum it falls onto the belt.
export const LOAD = { n: 170, v: 0.55, fall: 0.42, high: 0.5 };
export const loadLen = wayLen + LOAD.fall;
export function lumpAt(s, u) {
  const q = Math.min(s, wayLen), [y, z, , w] = wayAt(q), x = u * w, out = Math.max(0, s - wayLen);
  const wing = q < apronLen ? Math.max(0, Math.abs(x) - 0.42) / 0.56 * 0.2 : 0;               // wings of the apron rise outwards
  const pile = q < apronLen ? 0.05 : 0.09 * Math.sqrt(Math.max(0, 1 - u * u));                  // heaped up in the narrow trough
  return [x, y + wing + pile * ((s * 7.3 + u * 3.1) % 1 + 1) / 2 - 4.905 * (out / 0.9) ** 2, z - out];
}
// what the signal light and the lamps show: 'run' green · 'wait' amber, blinking (full, no power, no money, blocked) · 'off' (switched off, done)
export const signalOf = (p) => (!p.on ? 'off' : !p.state || p.state === 'run' ? 'run' : 'wait');
export const lampsOn = (p) => !!p.on && p.state !== 'noPower' && p.state !== 'lowPower';
// 0 … 1: how dark it is around the machine (depth of its place below the untouched ground)
export const darkAt = (depth, night = 0) => { const d = Math.max(0, Math.min(1, (depth - 1.2) / 2.5)); return Math.max(night, d * d * (3 - 2 * d)); };
// light on the rock: one point between head and machine, a weak one behind it. → world points for the terrain shader
export function lightsOf(p, lag = 0, dark = 1) {
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), sl = p.slope || 0, at = (f, h, r) => ({ x: p.x + s * (f - lag), y: p.y + sl * (f - lag) + h, z: p.z + c * (f - lag), r: r * Math.sqrt(dark) }); return [at(1.6, 1.75, 4.2), at(-2.4, 1.7, 2.9)];
}
