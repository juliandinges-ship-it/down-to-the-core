// Trichter, Sieb, Brecher im Bagger-Look (0.5.137): Geometrie ohne Fehler, Bänder passen an die Anschlüsse, bewegte Teile
import { check, done } from './_helpers.mjs';
import { buildTrichter, buildSieb, buildBrecher, buildKiespresse, makeMover, HOP } from '../../src/render/maschinen.js';
import { HOPPER_DOCK } from '../../src/game/logistics.js';
const real = BABYLON, got = []; let nodes = [];
class VD { applyToMesh(m) { got.push({ p: this.positions, n: this.normals, i: this.indices, c: this.colors }); } static ComputeNormals(p, i, n) { for (let k = 0; k < p.length; k++) n.push(k % 3 === 1 ? 1 : 0); } }
const vec = (v) => ({ x: v, y: v, z: v });
class Node { constructor(name) { this.name = name; this.position = vec(0); this.rotation = vec(0); this.scaling = vec(1); nodes.push(this); } }
globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'VertexData' ? VD : k === 'TransformNode' || k === 'Mesh' ? Node : real[k]) });
globalThis.document ||= { createElement: () => ({ getContext: () => real.any }) };
const take = (fn) => { got.length = 0; nodes = []; const r = fn(); let ok = got.length > 0, tri = 0; const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const g of got) { tri += g.i.length / 3; if (g.p.length !== g.n.length) ok = false; for (const i of g.i) if (!(i < g.p.length / 3)) ok = false; g.p.forEach((v, k) => { if (!Number.isFinite(v) || !Number.isFinite(g.n[k])) ok = false; lo[k % 3] = Math.min(lo[k % 3], v); hi[k % 3] = Math.max(hi[k % 3], v); }); }
  return { r, ok, tri, lo, hi, n: got.length }; };
for (const [n, f] of [['Trichter', (g) => buildTrichter({}, g, { lg: 0 })], ['Sieb', (g) => buildSieb({}, g)], ['Brecher', (g) => buildBrecher({}, g)], ['Kiespresse', (g) => buildKiespresse({}, g)]]) {
  const a = take(() => f(null)), v = take(() => f({})); check(a.ok && a.n <= 7 && a.tri < 9000, `${n}: ${a.n} Netze, ${Math.round(a.tri)} Dreiecke ohne Fehler`); check(a.lo[1] > -0.02 && a.hi[1] < 2.05, `${n}: steht auf dem Boden`);
  check(a.hi[2] < 1.1 && a.lo[2] > -1.1 && a.hi[0] < 1.1, `${n}: ragt nicht in die angeschlossenen Bänder`); check(v.ok && v.tri < 6000, `${n}: Vorschau ${Math.round(v.tri)} Dreiecke`);
}
const h = take(() => buildTrichter({}, null, { lg: 2.2 })); check(h.ok && Math.abs(h.lo[1] + 2.2) < 0.02, 'hochgestellter Trichter: Beine reichen bis zum Boden');
check(HOP.half <= HOPPER_DOCK + 0.001 && HOP.top < 1.0 - 0.02, 'Bänder enden über der Trichteröffnung (0,8 m vor der Mitte, Gurt auf 1,0 m)');
const T = take(() => makeMover({}, 'trichter')), heap = nodes.find((q) => q.name === 'mvHeap'), bar = nodes.find((q) => q.name === 'mvBar'), flow = nodes.find((q) => q.name === 'mvFlow');
T.r.step(0.1, false, null, 0); check(T.ok && !heap.isVisible && !flow.isVisible, 'leerer Trichter: kein Material zu sehen'); T.r.step(0.1, false, {}, 0.2); const y1 = heap.position.y, b1 = bar.scaling.y; T.r.step(0.1, true, {}, 0.9);
check(heap.isVisible && heap.position.y > y1 && bar.scaling.y > b1 * 3, 'Haufen und Füllstandsanzeige steigen mit dem Inhalt'); T.r.step(0.1, true, {}, 3); check(heap.position.y <= HOP.top && bar.scaling.y <= 0.461, 'überfüllt: bleibt in den Grenzen');
const B = take(() => makeMover({}, 'brecher')), w = nodes.find((q) => q.name === 'brWheel'); B.r.step(0.1, false, null, 0); check(w.rotation.x === 0, 'Brecher steht: Schwungrad steht'); for (let i = 0; i < 30; i++) B.r.step(0.05, true, {}, 0.5); check(w.rotation.x !== 0 && Number.isFinite(w.rotation.x), 'Brecher arbeitet: Schwungrad dreht');
for (let i = 0; i < 400; i++) B.r.step(0.05, false, null, 0); const s = w.rotation.x; B.r.step(0.05, false, null, 0); check(w.rotation.x === s, 'ohne Material läuft es aus und steht');
const Q = take(() => makeMover({}, 'kiespresse')), ram = nodes.find((q) => q.name === 'kpRam'), out = nodes.find((q) => q.name === 'mvGravel'), y0 = ram.position.y, kies = {}; for (let i = 0; i < 60; i++) Q.r.step(0.05, false, {}, 0.5, null, null, kies); check(Q.ok && ram.position.y === y0 && !out.isVisible, 'Kiespresse mit Material, aber ohne Strom: Stempel steht, kein Kies');
let down = 9, up = 0; for (let i = 0; i < 120; i++) { Q.r.step(0.033, true, {}, 0.5, null, null, kies); down = Math.min(down, ram.position.y); up = Math.max(up, ram.position.y); } check(up > 1.19 && down < 0.87 && down > 0.85 && out.isVisible && out.material === kies, `Kiespresse arbeitet: Stempel zwischen ${down.toFixed(2)} und ${up.toFixed(2)} m, vorn kommt Kies heraus`);
for (let i = 0; i < 60; i++) Q.r.step(0.033, false, null, 0, null, null, null); const yr = ram.position.y; for (let i = 0; i < 60; i++) Q.r.step(0.033, false, null, 0, null, null, null); check(ram.position.y === yr && !out.isVisible, 'kein Material mehr: der Stempel bleibt stehen');
const S = take(() => makeMover({}, 'sieb')), k = nodes.find((q) => q.name === 'siebBox'); let m = 0; for (let i = 0; i < 100; i++) { S.r.step(0.016, true, {}, 0.5); m = Math.max(m, Math.abs(k.position.y), Math.abs(k.position.z)); } check(m > 0.002 && m < 0.01, 'Siebkasten rüttelt nur wenige Millimeter'); done();
