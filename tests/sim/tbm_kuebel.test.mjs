import { check, done } from './_helpers.mjs';
import { kibbleAt, cycleTime, KUEBEL } from '../../src/game/kuebel.js';
const d = 10;
check(kibbleAt(0, d).k === 0 && kibbleAt(KUEBEL.fill, d).k === 0, 'Kübel wird unten gefüllt');
const up = KUEBEL.fill + d / 1.5;
check(Math.abs(kibbleAt(up, d).k - 1) < 1e-6 && kibbleAt(up + KUEBEL.tip / 2, d).tilt > 0.99, 'fährt hoch und kippt oben');
check(Math.abs(kibbleAt(cycleTime(d), d).k) < 1e-6, 'und wieder runter');
check(cycleTime(700) < 30, 'auch tief unten unter 30 s je Fahrt hin und zurück');
let ok = true; for (let t = 0; t < 40; t += 0.1) { const q = kibbleAt(t, 3); ok = ok && q.k >= 0 && q.k <= 1 && q.tilt >= 0 && q.tilt <= 1; }
check(ok, 'Werte bleiben im Bereich');
done();
