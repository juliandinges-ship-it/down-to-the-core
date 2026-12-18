// Förderbänder im Bagger-Look (0.5.134): Maße, Anschlüsse an Knicken, Neuaufbau der Nachbarn, Geometrie ohne Fehler
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Builder } from '../../src/game/building.js';
import { beltSize, buildBelt } from '../../src/render/belt.js';
const N = beltSize(false), H = beltSize(true);
check(N.W === 0.6 && H.W === 0.95 && H.out > N.out, 'Gurtbreite unverändert (0,6 / 0,95 m)');
check(N.bot < 0 && N.top > 0 && N.top < N.rise + 0.05, 'Träger reicht über und unter den Gurt, verdeckt aber die Mulde nicht');
const s = newState(1), game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }), B = new Builder(null, null, game, []);
const b = (x, z, yaw, len = 2, o = {}) => ({ t: 'band', x, y: 0, z, yaw, len, h: 0, load: {}, ...o });
const a = b(0, 0, 0), r = b(1, 1, Math.PI / 2), g = b(3, 1, Math.PI / 2), up = b(5, 1, Math.PI / 2, 2, { h: 1, y: 0.5 }); s.placed.push(a, r, g, up);
let J = B.beltJoints(a); check(J.nOut && !J.nIn && Math.abs(J.bendOut - Math.PI / 2) < 1e-6 && !J.hubOut, 'das frühere Band kennt den Knick nach rechts (Gehrung), trägt aber kein Eckstück');
J = B.beltJoints(r); check(J.hubIn && Math.abs(J.bendIn - Math.PI / 2) < 1e-6 && J.nOut && J.bendOut === 0 && !J.hubOut, 'das spätere trägt das Eckstück; geradeaus kein Gelenk');
J = B.beltJoints(up); check(J.hubIn && J.bendIn === 0 && !J.nOut, 'reine Steigung: Gelenk ohne Kurve; freies Ende bekommt den Motor');
s.placed.splice(1, 1); J = B.beltJoints(a); check(!J.nOut && J.bendOut === 0, 'Nachbar entfernt: wieder ein freies Ende');
// Geometrie: alle Netze eines Stücks mitschneiden und prüfen
const real = BABYLON, got = [];
class V2 { applyToMesh(m) { got.push({ m, p: this.positions, n: this.normals, i: this.indices, c: this.colors, u: this.uvs }); } }
globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'VertexData' ? V2 : real[k]) });
globalThis.document ||= { createElement: () => ({ getContext: () => real.any }) };
const build = (o) => { got.length = 0; buildBelt({}, null, o); return got.slice(); };
const cases = [['gerade', { len: 6, legs: [{ s: -2, len: 0.33 }, { s: 2, len: 3 }] }], ['Kurve', { len: 3, hubIn: true, nIn: true, bendIn: 1.57, nOut: true, bendOut: -0.8 }], ['Kehre, ganz kurz', { len: 0.4, hubIn: true, nIn: true, bendIn: 3, hubOut: true, nOut: true, bendOut: -3 }], ['schwer', { len: 10, heavy: 1, h: 2, legs: [] }], ['steil', { len: 4, steil: 1, h: 3 }]];
for (const [name, o] of cases) { const q = build(o); let ok = true, tri = 0, lo = 9, hi = -9;
  for (const x of q) { tri += x.i.length / 3; for (const v of [...x.p, ...x.n, ...x.u]) if (!Number.isFinite(v)) ok = false; if (x.p.length !== x.n.length || x.c.length / 4 !== x.p.length / 3 || Math.max(...x.i) >= x.p.length / 3) ok = false; for (let i = 2; i < x.p.length; i += 3) { lo = Math.min(lo, x.p[i]); hi = Math.max(hi, x.p[i]); } }
  const l = o.len / 2 + 0.65; check(ok && q.length > 0 && q.length <= 6 && tri < 900 * (o.len + 3) && lo > -l && hi < l, `${name}: ${q.length} Netze, ${tri} Dreiecke, alles innerhalb des Stücks`); }
// Höhenversatz an der Naht (0.5.182): beide Bänder rücken mit dem Ende je zur Hälfte zusammen, Stufe verschwindet
{ const s2 = newState(1), g2 = new Game(s2, { insideProperty: () => true, materialAt: () => 'erde' }), B2 = new Builder(null, null, g2, []);
  const l = b(0, 0, 0, 4), n = b(0, 4, 0, 4, { y: -0.04 }); s2.placed.push(l, n);
  const jl = B2.beltJoints(l), jn = B2.beltJoints(n);
  check(Math.abs(jl.eOut + 0.02) < 1e-6 && Math.abs(jn.eIn - 0.02) < 1e-6, 'Versatz 4 cm: jedes Band bewegt sein Ende um 2 cm zum Nachbarn');
  const endL = l.y + (l.h + jl.eOut - jl.eIn) / 2 + (jl.eIn + jl.eOut) / 2, startN = n.y - (n.h + jn.eOut - jn.eIn) / 2 + (jn.eIn + jn.eOut) / 2;
  check(Math.abs(endL - startN) < 1e-6, 'nach der Korrektur liegen die Oberflächen an der Naht auf gleicher Höhe');
  const m = b(0, 8, 0, 4, { y: 0 }), k = b(0, 12, 0, 4, { y: 0.0 }); s2.placed.push(m, k);
  check(B2.beltJoints(m).eOut === 0 && B2.beltJoints(k).eIn === 0, 'exakt passende Bänder bleiben unverändert'); }
done();
