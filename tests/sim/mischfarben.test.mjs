// Mischfarben auf dem Band und Pfeile am Teiler (0.5.224)
import { check, done } from './_helpers.mjs';
globalThis.BABYLON ||= { MaterialPluginBase: class {} };
const { mixShares, lumpMaterial } = await import('../../src/render/bandfluss.js');
const { splitterLights } = await import('../../src/render/maschinen2.js');

const S = mixShares({ sand: 30, erde: 70, lehm: 1 }), N = 1000, count = {};
for (let i = 0; i < N; i++) { const m = lumpMaterial(S, (i * 0.7548776662) % 1); count[m] = (count[m] || 0) + 1; }
check(Math.abs(count.erde - 700) < 15 && Math.abs(count.sand - 300) < 15, `Brocken wie die Mischung: ${count.erde} Erde, ${count.sand} Sand`);
check(!count.lehm, 'ein Krümel unter 4 % färbt nichts');
check(lumpMaterial(mixShares({ kies: 5 }), 0.99) === 'kies' && lumpMaterial(mixShares({}), 0.5) === null, 'ein Material / leer');
check(splitterLights(1, true, 0)[1] === 0 && splitterLights(2, true, 0)[0] === 0, 'gesperrter Ausgang ist dunkel');
const a = splitterLights(0, true, 0), b = splitterLights(0, true, 0.35);
check(a[0] !== a[1] && a[0] === b[1] && a[1] === b[0], '50/50 blinkt abwechselnd');
check(splitterLights(0, false, 0.35).join() === '1,1', 'ohne Fluss ruhig an');
done();
