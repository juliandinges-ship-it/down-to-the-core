// Laufender Gurt (0.5.222): Querrippen wandern mit dem Material, auch durch Kurven
import { check, done } from './_helpers.mjs';
globalThis.BABYLON ||= { MaterialPluginBase: class {} };
const { beltPath, ribs, RIB } = await import('../../src/render/bandgurt.js');

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 10, 0, 20, 1], P = beltPath(4), buf = new Float32Array(64 * 16);
const zs = (phase) => { const n = ribs(P, phase, I, buf, 0); return Array.from({ length: n }, (_, k) => buf[k * 16 + 14]); };
const a = zs(0), b = zs(0.25);
check(a.length === Math.round(4 / RIB.spacing), `4 m Band: ${a.length} Rippen`);
check(a.every((z, k) => Math.abs(b[k] - z - 0.1) < 1e-4), 'alle wandern gleich weit nach vorn');
check(Math.abs(buf[12] - 10) < 1e-6, 'sie liegen am Ort des Bandstücks');
check(Math.abs(a[0] - 18) < 1e-4 && a.every((z) => z < 22), 'vom Anfang bis zum Ende, keine darüber hinaus');
check(ribs(P, 0, I, new Float32Array(3 * 16), 0) === 3, 'ein voller Puffer läuft nicht über');
done();
