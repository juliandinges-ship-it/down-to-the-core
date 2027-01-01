// 0.5.357: Abschaufeln ruckelte, je mehr Haufen herumlagen: in jedem Bild wurde die Oberfläche ALLER Haufen neu berechnet. Jetzt nur noch die des Haufens, der sich ändert.
import { check, done } from './_helpers.mjs';
import { moundPart, moundParts } from '../../src/render/schutt.js';
const heap = (i, over = {}) => ({ h: { id: i, x: i * 3, y: 0, z: 2 }, r: 1, hh: 0.5, tint: 0.9, dents: [], holes: null, ...over });
const L = Array.from({ length: 60 }, (_, i) => heap(i + 1)), a = moundParts(L);
check(a.made === 60 && a.list.length === 60, 'beim ersten Mal wird jeder Haufen berechnet');
check(moundParts(L.map((q) => ({ ...q, h: { ...q.h } })), a.parts).made === 0, 'ohne Änderung wird nichts neu berechnet');
const M = L.map((q, i) => (i === 7 ? { ...q, dents: [{ x: 24, z: 2, r: 0.3, d: 0.1 }] } : q)), b = moundParts(M, a.parts);
check(b.made === 1 && b.list[7] !== a.list[7] && b.list[6] === a.list[6], 'eine Mulde in einem Haufen: nur dieser eine');
check(moundParts(L.map((q, i) => (i === 3 ? { ...q, h: { ...q.h, y: -0.5 } } : q)), a.parts).made === 1 && moundParts(L.map((q, i) => (i === 3 ? { ...q, hh: 0.4 } : q)), a.parts).made === 1 && moundParts(L.map((q, i) => (i === 3 ? { ...q, holes: [{ x: 12, z: 2, cos: 1, sin: 0, w: 1, l: 1, top: 2 }] } : q)), a.parts).made === 1, 'abgesunken, kleiner geworden oder Maschine darin: wird bemerkt');
check(moundParts(L.slice(0, 10), a.parts).parts.size === 10, 'verschwundene Haufen bleiben nicht im Speicher');
const cut = moundPart(heap(1, { dents: [{ x: 4, z: 2, R: 0.5 }] })), plain = moundPart(heap(1));
check(cut.n > plain.n && plain.pos.length === plain.n * 3 && plain.col.length === plain.n * 4 && Math.max(...plain.ind) < plain.n, 'feines Netz nur beim angegrabenen Haufen, Netz vollständig');
const t = performance.now(); let P = a.parts; for (let i = 0; i < 100; i++) P = moundParts(L.map((q, k) => (k === 0 ? { ...q, hh: 0.5 - i * 0.001 } : q)), P).parts; const ms = (performance.now() - t) / 100;
check(ms < 8, `60 Haufen, einer rutscht: ${ms.toFixed(2)} ms je Bild`);
done();
