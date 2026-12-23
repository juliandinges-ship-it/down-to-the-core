// 0.5.262: gleiche Maschinen werden gemeinsam gezeichnet
import { check, done } from './_helpers.mjs';
import { Bundles, bundled, shapeKey, wanted, write } from '../../src/render/buendel.js';
class Mesh { constructor(name) { this.name = name; this.isVisible = false; this.up = 0; } thinInstanceSetBuffer(k, b) { this.buf = b; } thinInstancePartialBufferUpdate() { this.up++; } thinInstanceBufferUpdated() { this.up++; } isReady() { return Mesh.ready; } dispose() { this.gone = true; } }
Mesh.ready = false; globalThis.BABYLON = { Mesh, VertexData: { ExtractFromMesh: () => ({ applyToMesh() {} }) } };
const mat = { uniqueId: 7 }, T = (x, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1];
const machine = (t, x, z, parts) => { const ms = parts.map(([name, pos, own]) => { const m = { name, material: mat, isVisible: true, w: T(x, z), getVerticesData: () => pos, getIndices: () => [0, 1, 2], computeWorldMatrix() { return { m: this.w }; }, getBoundingInfo() { return { boundingSphere: { centerWorld: { x: this.w[12], y: 0, z: this.w[14] }, radiusWorld: 1 } }; } }; if (own) { m.dttcCopies = own; m.hasThinInstances = true; } return m; }); const o = { p: { t }, ms, vis: true, node: { getChildMeshes: () => ms, isEnabled: () => o.vis } }; return o; };
const A = [0, 0, 0, 1, 0, 0, 0, 1, 0], B2 = [0, 0, 0, 1, 0, 0, 0, 2, 0];
let casters = 0; const B = new Bundles(null, { caster: () => true, addCaster: () => casters++, shadows: () => false }), G = () => [...B.groups.values()];
const a = machine('akku', 1, 0, [['akku_lack', A]]), b = machine('akku', 5, 0, [['akku_lack', A]]), c = machine('akku', 9, 0, [['akku_lack', B2]]);
B.add(a); B.update(null, null); check(a.ms[0].isVisible && !G()[0].mesh, 'eine einzelne Maschine bleibt wie sie ist');
B.add(b); B.add(c); check(B.groups.size === 2, 'andere Form = eigenes Bündel');
B.update(null, null); check(a.ms[0].isVisible && b.ms[0].isVisible && casters === 1, 'solange der Shader lädt, bleiben die Einzelteile sichtbar (kein Blinken)');
Mesh.ready = true; B.update(null, null); const g = G()[0]; check(!a.ms[0].isVisible && !b.ms[0].isVisible && c.ms[0].isVisible && g.mesh.isVisible && g.mesh.thinInstanceCount === 2 && g.buf[12] === 1 && g.buf[28] === 5, 'danach zeichnet das Bündel beide, jede an ihrem Platz');
const u = g.mesh.up; B.update(null, null); check(g.mesh.up === u, 'steht alles still, wird nichts neu übertragen'); b.ms[0].w = T(6, 0); B.update(null, null); check(g.mesh.up === u + 1 && g.buf[28] === 6, 'bewegt sich eine, geht es mit');
b.vis = false; B.update(null, null); check(g.mesh.thinInstanceCount === 1, 'ausgeblendete (weit weg, wird versetzt) fehlen im Bündel'); b.vis = true;
const d = machine('akku', 20, 0, [['akku_lack', A]]); B.add(d); check(!d.ms[0].isVisible, 'eine neue kommt direkt ins laufende Bündel'); B.update(null, null); check(g.mesh.thinInstanceCount === 3, 'und wird mitgezeichnet');
B.remove(d); B.remove(b); check(a.ms[0].isVisible && !g.mesh.isVisible, 'bleibt nur eine übrig, zeichnet sie sich wieder selbst'); B.remove(a); check(g.mesh.gone && B.groups.size === 1, 'letzte abgebaut: Bündel weg');
// Räder: zwei Kopien je Wagen
const own = new Float32Array([...T(0, -0.5), ...T(0, 0.5)]), l1 = machine('lore', 3, 1, [['radsatz_dark', A, own]]), l2 = machine('lore', 8, 1, [['radsatz_dark', A, own]]); B.add(l1); B.add(l2); B.update(null, null); const w = G().find((q) => q.items.length === 2);
check(w.mesh.thinInstanceCount === 4 && w.buf[14] === 0.5 && w.buf[30] === 1.5 && w.buf[12] === 3 && w.buf[44] === 8, 'Loren behalten beide Radsätze'); own[14] = -0.6; B.update(null, null); check(Math.abs(w.buf[14] - 0.4) < 1e-6, 'und die Räder drehen sich mit');
check(!bundled('lore', 'lumpLoad') && !bundled('trichter', 'mvB_glow') && !bundled('band', 'band_lack') && bundled('lok', 'lok_lack'), 'Ladung und Bänder bleiben draußen'); check(shapeKey('x', A, 3, 1) !== shapeKey('x', B2, 3, 1), 'Schlüssel unterscheidet Formen');
const P = [{ normal: { x: 0, y: 0, z: 1 }, d: 0 }], E = { x: 0, y: 0, z: 0 }; check(wanted(P, 0, 0, 5, 1, E, false) && !wanted(P, 0, 0, -5, 1, E, false) && wanted(P, 0, 0, -5, 1, E, true) && !wanted(P, 0, 0, -90, 1, E, true), 'hinter dir: ohne Schatten weg, mit Schatten nur die nahen');
const R = new Float32Array(16); write(R, 0, [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 2, 0, 0, 1], 0, [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1]); check(R[0] === -1 && R[14] === 2, 'Drehung am Wagen und des Wagens werden richtig verkettet');
done();
