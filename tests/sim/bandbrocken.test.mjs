// Brocken auf dem Band (0.5.217): viele Brocken auf einem flachen Wulst, weniger Brocken ohne Lücken
import { check, done } from './_helpers.mjs';
import { makeRocks, rockThin, ROCKS, beltSize } from '../../src/render/belt.js';
let buf = null;
const mesh = { thinInstanceSetBuffer: (k, b) => { if (k === 'matrix') buf = b; }, thinInstanceBufferUpdated() {}, thinInstanceRefreshBoundingInfo() {} };
class Mx { constructor() { this.t = [0, 0, 0]; } copyToArray(a, o) { a[o + 12] = this.t[0]; a[o + 13] = this.t[1]; a[o + 14] = this.t[2]; } static ComposeToRef(s, q, t, m) { m.t = [t.x, t.y, t.z]; } }
class V3 { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } }
globalThis.BABYLON = { MeshBuilder: { CreateIcoSphere: () => mesh }, Matrix: Mx, Quaternion: class { static RotationYawPitchRollToRef() {} }, Vector3: V3 };
const len = 4, R = makeRocks({}, false, len, 3), S = beltSize(false);
check(R.n === len * ROCKS.perMetre, `4 m Band: ${R.n} Brocken`);
// jeder Viertel-Abschnitt bekommt etwa gleich viele, auch wenn nur ein Teil gezeichnet wird und das Band läuft
const spread = (count) => { const q = [0, 0, 0, 0]; for (let i = 0; i < count; i++) q[Math.min(3, Math.floor((buf[i * 16 + 14] + len / 2) / len * 4))]++; return Math.min(...q) / (count / 4); };
for (let k = 0; k < 137; k++) R.step(0.027, 1);
check(spread(R.n) > 0.9, 'voll: gleichmäßig verteilt');
R.step(0.027, 0.2, 0.3);
check(mesh.thinInstanceCount < R.n * 0.2, `wenig Material und weit weg: nur ${mesh.thinInstanceCount} Brocken`);
check(spread(mesh.thinInstanceCount) > 0.8, 'weniger Brocken: keine Lücke im Band');
let low = 0; R.step(0, 0.3); for (let i = 0; i < mesh.thinInstanceCount; i++) { const x = Math.abs(buf[i * 16 + 12]), gurt = Math.max(0, (x - S.f / 2) / ((S.W - S.f) / 2)) * S.rise; if (buf[i * 16 + 13] < gurt - 1e-6) low++; }
check(low === 0, 'kein Brocken steckt unter dem Gurt');
check(rockThin(5) === 1 && rockThin(20) < 1 && rockThin(30) < rockThin(20), 'mit der Entfernung weniger Brocken');
done();
