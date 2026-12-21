// Fallende Ladung (0.5.223): beim Abbauen fallen die Brocken vom Teil auf den Haufen
import { check, done } from './_helpers.mjs';
const { heapChunks, fallChunks, fallSource } = await import('../../src/render/haufenform.js');

const h = { id: 1, x: 0, y: 0, z: 0, load: { feldstein: 300 } }, C = heapChunks(h), p = { t: 'band', x: 0, y: 0, z: 0, len: 4, yaw: 0 };
const parts = [{ p, share: 1 }], at = (t) => fallChunks(C, parts, t, 300);
const start = at(0), mid = at(0.25), end = at(3);
check(start.chunks.slice(1).every((c) => c.y >= 0.7), 'am Anfang liegt alles oben auf Bandhöhe');
check(start.chunks[0].sx === 0 && !start.done, 'der Hügel ist noch nicht da');
check(mid.chunks.slice(1).every((c, i) => c.y <= start.chunks[i + 1].y + 1e-9 && c.y >= C[i + 1].y - 1e-9), 'nur abwärts, nie unter das Ziel');
check(end.done && end.chunks.every((c, i) => Math.abs(c.y - C[i].y) < 1e-9 && Math.abs(c.x - C[i].x) < 1e-9 && c.sx === C[i].sx), 'am Ende liegt genau der normale Haufen');
const half = fallChunks(C, [{ p, share: 0.5 }], 0, 300).chunks, stay = half.slice(1).filter((c, i) => c === C[i + 1]).length / (C.length - 1);
check(stay > 0.4 && stay < 0.6, `auf einen vorhandenen Haufen fällt nur der neue Teil (${Math.round(stay * 100)} % bleiben liegen)`);
check(half[0].sx > 0, 'der alte Hügel bleibt stehen');
const a = fallSource(p, 0, 0.5), b = fallSource(p, 1, 0.5);
check(Math.abs(b[2] - a[2] - 4) < 1e-9, 'ein Band verliert seine Ladung auf ganzer Länge');
const tip = [3, 1.4, 0], e0 = fallChunks(C, [{ p, share: 0.1, at: tip }], 0, 300).chunks, falling = e0.slice(1).filter((c, i) => c !== C[i + 1]);
check(falling.length > 5 && falling.every((c) => Math.abs(c.x - 3) < 0.26 && Math.abs(c.y - 1.4) < 1e-9), 'Bandende: wenige Brocken fallen von der Endkante');
check(Math.abs(e0[0].sx - C[0].sx) < C[0].sx * 0.1, 'der Haufen schrumpft dabei nicht sichtbar');
done();
