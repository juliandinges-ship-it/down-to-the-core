// Runde Kurven im Förderband (0.5.142): beide Bänder enden vor dem Knick, der Bogen schließt ohne Lücke an, Material und Steine laufen mit
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Builder, beltColliders } from '../../src/game/building.js';
import { arcOf, beltSize, buildBelt, makeBed, makeRocks } from '../../src/render/belt.js';
import { ports } from '../../src/game/logistics.js';
globalThis.document ||= { createElement: () => ({ getContext: () => BABYLON.any }) };
const PI = Math.PI, real = BABYLON, got = [];
class V2 { applyToMesh(m) { got.push({ m, p: this.positions, n: this.normals, i: this.indices }); } static ComputeNormals(p, i, n) { for (let k = 0; k < p.length; k++) n.push(k % 3 === 1 ? 1 : 0); } }
globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'VertexData' ? V2 : real[k]) });
const s = newState(1), game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }), B = new Builder(null, null, game, []);
const lay = (pts, o = {}) => { s.placed.length = 0; for (let i = 0; i < pts.length - 1; i++) { const [a, b, c] = pts[i], [d, e, f] = pts[i + 1]; s.placed.push({ t: 'band', x: (a + d) / 2, y: (b + e) / 2, z: (c + f) / 2, yaw: Math.atan2(d - a, f - c), len: Math.hypot(d - a, f - c), h: e - b, load: {}, ...o }); } return s.placed.map((p) => B.beltJoints(p)); };
const world = (p, q) => { const c = Math.cos(p.yaw), n = Math.sin(p.yaw); return [p.x + q[0] * c + q[2] * n, p.y + q[1], p.z - q[0] * n + q[2] * c]; };
// Anschluss: Anfang und Ende des Bogens liegen auf beiden Bändern, Richtung stimmt
const fit = (name, pts, o) => { const J = lay(pts, o), [a, b] = s.placed, [Ja, Jb] = J, A = arcOf(Jb, 0, b.len, b.h); check(Ja.cOut > 0 && Ja.cOut === Jb.cIn && A, `${name}: beide Bänder enden gleich weit vor dem Knick (${Ja.cOut} m, Radius ${A && A.R.toFixed(2)} m)`); if (!A) return;
  const end = (p, u) => [p.x + Math.sin(p.yaw) * u, p.y + 0.5 + p.h * u / p.len, p.z + Math.cos(p.yaw) * u], d = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), p0 = world(b, A.at(0)([0, 0, 0])), p1 = world(b, A.at(1)([0, 0, 0]));
  check(d(p0, end(a, a.len / 2 - Ja.cOut)) < 1e-3 && d(p1, end(b, -b.len / 2 + Jb.cIn)) < 1e-3, `${name}: Bogen schließt an beiden Enden ohne Lücke an`);
  let turn = 0, last = null; for (let i = 0; i <= 40; i++) { const f = A.at(i / 40)([0, 0, 1], 0), h = Math.atan2(f[0], f[2]); if (last !== null) turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(h - last), Math.cos(h - last)))); last = h; } check(turn < 0.07, `${name}: gleichmäßig gebogen, kein Knick`);
  check(A.R > beltSize().out + 0.05, `${name}: auch der innere Träger hat noch einen Bogen`); };
fit('90° rechts', [[0, 0, 0], [0, 0, 6], [6, 0, 6]]); fit('90° links', [[0, 0, 0], [0, 0, 6], [-6, 0, 6]]); fit('120° scharf', [[0, 0, 0], [0, 0, 8], [5, 0, 8 - 5 * Math.tan(PI / 6)]]); fit('flache Kurve', [[0, 0, 0], [0, 0, 6], [1, 0, 12]]); fit('mit Steigung', [[0, 0, 0], [0, 0, 6], [6, 2, 6]]);
let J = lay([[0, 0, 0], [0, 0, 6], [2, 0, 6], [2, 0, 12]]); check(J[1].cIn + J[1].cOut < 2 && J[0].cOut === J[1].cIn && J[1].cOut === J[2].cIn, 'zwei Kurven kurz hintereinander überlappen nicht');
J = lay([[0, 0, 0], [0, 0, 6], [6, 0, 6]], { steil: 1 }); check(!J[0].cOut, 'Steilband: bisherige Ecke'); J = lay([[0, 0, 0], [0, 0, 0.5], [0.5, 0, 0.5]]); check(!J[0].cOut && !J[1].cIn, 'zu kurz für einen Bogen: bisherige Ecke');
J = lay([[0, 0, 0], [0, 0, 6], [6, 0, 6]]); s.placed.push({ t: 'band', x: -3, y: 0, z: 6, yaw: PI / 2, len: 6, h: 0, load: {} }); check(!B.beltJoints(s.placed[0]).cOut && !B.beltJoints(s.placed[1]).cIn, 'drittes Band an derselben Stelle: Ecke bleibt, damit es weiter passt');
// Geometrie, Haufen und Steine
for (const [name, o, h] of [['normal', {}, 0], ['mit Steigung', {}, 2]]) { const JJ = lay([[0, 0, 0], [0, 0, 6], [6, h, 6]], o)[1], p = s.placed[1], len = p.len, Jl = { ...JJ, len, h }, A = arcOf(JJ, 0, len, h); got.length = 0; buildBelt({}, null, { len, h, legs: [], ...JJ }); let ok = got.length > 0 && got.length <= 6; for (const g of got) { for (const v of [...g.p, ...g.n]) if (!Number.isFinite(v)) ok = false; if (g.p.length !== g.n.length || Math.max(...g.i) >= g.p.length / 3) ok = false; } check(ok, `${name}: Geometrie ohne Fehler, weiter nur ${got.length} Netze`);
  got.length = 0; const bed = makeBed({}, Math.hypot(len, h), 3, Jl); check(bed && got.length === (h ? 2 : 1) && got.every((g) => g.p.every(Number.isFinite)), `${name}: Haufen läuft durch den Bogen`);
  let buf = null; const mesh = { thinInstanceSetBuffer: (k, b) => { buf = b; }, thinInstanceBufferUpdated() {}, thinInstanceRefreshBoundingInfo() {} }; const keep = globalThis.BABYLON; class Mx { copyToArray() {} static ComposeToRef() {} } class Qt { static RotationYawPitchRollToRef() {} }
  globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'MeshBuilder' ? { CreateIcoSphere: () => mesh } : k === 'Matrix' ? Mx : k === 'Quaternion' ? Qt : keep[k]) }); const R = makeRocks({}, Math.hypot(len, h), 3, Jl); let far = 0, bow = 0, hop = 0; const old = new Float32Array(buf.length); for (let k = 0; k < 400; k++) { old.set(buf); R.step(0.02, 1); for (let i = 0; i < R.n; i++) { const x = buf[i * 16 + 12], y = buf[i * 16 + 13], z = buf[i * 16 + 14], d = Math.hypot(x - old[i * 16 + 12], y - old[i * 16 + 13], z - old[i * 16 + 14]); if (d < 3) hop = Math.max(hop, d); if (Math.abs(x) > 0.5) bow++; if (Math.abs(z) > len / 2 + 2 || !Number.isFinite(x + y + z)) far++; } } globalThis.BABYLON = keep; check(!far && bow > 0 && hop < 0.2, `${name}: Steine fahren um die Kurve, ohne zu springen`);
  const cols = beltColliders(p, JJ), m = world(p, A.at(0.5)([0, 0, 0])); check(cols.some((c) => Math.hypot((c.seg[0] + c.seg[2]) / 2 - m[0], (c.seg[1] + c.seg[3]) / 2 - m[2]) < 0.4) && !cols.some((c) => Math.hypot(c.seg[0] - ports(p).in.x, c.seg[1] - ports(p).in.z) < 0.15), `${name}: Hindernis folgt dem Bogen, die alte Ecke ist frei`); }
done();
