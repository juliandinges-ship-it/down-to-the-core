// 0.5.233: Förderturm am Schaufelradbagger – Becher füllen sich unten, fahren hoch, kippen oben aus; Becherwerk zeigt, was durchläuft
import { check, done } from './_helpers.mjs';
const { BucketLoad, Trail, filledHeights, TURM } = await import('../../src/render/turmlast.js');
const { bucketRun, makeBuckets } = await import('../../src/render/becher.js');
const { buildSrad } = await import('../../src/render/srad.js');
const B = new BucketLoad(), n = 20, dt = 1 / 30; B.size(n);
const run = (sec, fed) => { for (let t = 0; t < sec; t += dt) B.step(dt * TURM.speed, fed); };
run(1, false); check(B.out === 0 && !B.full.some(Boolean), 'ohne Material bleiben alle Becher leer');
run(3, true); const h1 = Math.max(...filledHeights(B.full, 0)); check(!B.full[0] && B.full[n - 1] && B.out === 0, 'Material beginnt unten, oben kommt noch nichts');
run(2, true); const h2 = Math.max(...filledHeights(B.full, 0)); check(h2 > h1 && Math.abs((h2 - h1) / 2 - TURM.speed) < 0.3, `gefüllte Becher steigen (${((h2 - h1) / 2).toFixed(2)} m/s nach oben)`);
run(5, true); check(B.out === 1 && B.full.every(Boolean), 'nach dem ganzen Weg kippen sie oben aus');
run(4, false); check(B.out === 1 && B.full[0] && !B.full[n - 1], 'Nachschub aus: was in den Bechern ist, kommt noch an');
run(6, false); check(B.out === 0 && !B.full.some(Boolean), 'dann ist der Turm leer');
{ const ph = B.ph, t = B.turn; B.step(0, true); check(B.ph === ph && B.turn === t, 'Bagger steht: der Turm steht auch'); }
B.size(24); check(B.full.length === 24 && !B.full[23], 'Grube wird tiefer: neue leere Becher unten'); B.size(24, true);
check(filledHeights(Array(300).fill(true), 0, -10).length < 2 * TURM.near / TURM.pitch + 2, 'tiefe Grube: nur Becher in der Nähe werden gezeichnet');
check(typeof bucketRun === 'function' && typeof makeBuckets === 'function' && String(buildSrad).includes('bucketRun('), 'Bagger und Becherwerk benutzen dieselben Becher');
{ const T = new Trail(); for (let t = 0; t < 5; t += 0.05) T.push(0.05, 1); for (let t = 0; t < 2; t += 0.05) T.push(0.05, 0); check(T.at(1) === 0 && T.at(3) === 1 && T.at(8) === 0, 'Grabpause: was auf dem Grubenband liegt, fährt weiter bis zum Turm'); T.push(0, 1); check(T.at(3) === 1, '… und bleibt liegen, wenn der Bagger steht'); }
// Becherwerk: gibt es alles sofort weiter, ist trotzdem bekannt, was durchlief
{ const { Game, newState } = await import('../../src/game/game.js'), { Logistics } = await import('../../src/game/logistics.js'); const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }), L = new Logistics(g, () => []); g.pit = null; g.powerUse = () => ({}); g.power = {};
  const p = { t: 'becherwerk', x: 0, y: 0, z: 0, yaw: 0, len: 5, load: { kohle: 0.2 } }; s.placed.push(p, { t: 'trichter', x: 0, y: 5, z: 1.9, yaw: 0, load: {} }); L.tick(0.05); check(L.flow.get(p) > 0 && L.passed.get(p) === 'kohle', 'Becherwerk: die Becher zeigen, was sie tragen'); }
done();
