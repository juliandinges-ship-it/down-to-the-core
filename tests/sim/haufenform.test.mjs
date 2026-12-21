// 0.5.214: Haufen aus einzelnen Brocken – Form (reine Zahlen, ohne Grafik)
import { check, done } from './_helpers.mjs';
import { heapChunks, chunkMatrix, heapProfile, HEAP_CHUNKS, coreHeight } from '../../src/render/haufenform.js';
import { heapSize } from '../../src/game/haufen.js';

const h = { id: 3, x: 5, y: 1, z: -2, load: { erde: 300, sand: 100 } };
const a = heapChunks(h), { r, h: hh } = heapSize(400);
check(a.length > 30 && a.length <= HEAP_CHUNKS.perHeap + 1, `ein 400-kg-Haufen besteht aus vielen Brocken (${a.length})`);
check(a.every((c) => Math.hypot(c.x - h.x, c.z - h.z) <= r * 1.3 && c.y >= h.y - hh * 0.2 && c.y <= h.y + hh * 1.25), 'alle Brocken liegen am Haufen');
const share = a.filter((c) => c.m === 'sand').length / a.length;
check(share > 0.12 && share < 0.4, `ein Viertel Sand ist als Sand-Brocken zu sehen (${Math.round(share * 100)} %)`);
check(JSON.stringify(heapChunks(h)) === JSON.stringify(a), 'derselbe Haufen sieht immer gleich aus');
check(heapChunks({ ...h, load: { erde: 8 } }).length < a.length, 'kleiner Haufen: weniger Brocken');
check(heapChunks(h, 0.45).length < a.length * 0.6, 'weit weg: weniger Brocken');
check(heapChunks({ ...h, load: {} }).length === 0, 'leerer Haufen: nichts');
check(heapProfile(0) === 1 && heapProfile(1) === 0, 'Form: Mitte hoch, Rand flach');
const buf = new Float32Array(16); chunkMatrix(a[1], buf, 0);
check(buf.every(Number.isFinite) && Math.abs(Math.hypot(buf[0], buf[1], buf[2]) - a[1].sx) < 1e-5 && buf[13] === Math.fround(a[1].y), 'Matrix: Größe und Lage stimmen');
// Erdanziehung (0.5.216): kein Brocken schwebt – seine Unterseite liegt nie über dem Kern bzw. dem Boden darunter
for (const [name, ground] of [['ebener Boden', () => 1], ['Grube am Rand', (x) => (x > h.x + 1 ? -0.5 : 1)]]) {
  const big = { ...h, load: { erde: 5000 } }, s = heapSize(5000);
  const hang = heapChunks(big, 1, ground).filter((c) => !c.core).filter((c) => {
    const rho = Math.hypot(c.x - big.x, c.z - big.z) / s.r;
    const under = Math.max(ground(c.x, c.z), rho < 0.9 ? big.y + s.h * coreHeight(rho) : ground(c.x, c.z) + s.h * coreHeight(rho));
    return c.y - c.sy > under + 1e-6;
  });
  check(hang.length === 0, `${name}: kein Brocken schwebt (${hang.length})`);
}
done();
