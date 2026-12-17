// Meldung, warum eine eingeschaltete Abbaumaschine steht
import { check, done } from './_helpers.mjs';
import { makeStopWatch, STOP } from '../../src/game/meldung.js';
const run = (w, list, s) => { const out = []; for (let i = 0; i < s * 10; i++) out.push(...w(list, 0.1)); return out; };
let w = makeStopWatch(); const p = { t: 'srad_a', on: true, state: 'blocked' };
check(run(w, [p], 2).length === 0, 'kurzes Stocken meldet nichts');
const a = run(w, [p], 5); check(a.length === 1 && a[0].reason === 'blocked' && a[0].p === p, 'nach 3 s eine Meldung mit Grund');
check(run(w, [p], 600).length === 0, 'steht er weiter, wird nicht wiederholt');
p.state = 'run'; run(w, [p], 1); p.state = 'full'; check(run(w, [p], 5).length === 1, 'neuer Grund: neue Meldung');
let n = 0; for (let i = 0; i < 6; i++) { p.state = 'run'; n += run(w, [p], 2).length; p.state = 'full'; n += run(w, [p], 5).length; }
check(n === 0, 'Puffer voll im Wechsel mit Graben nervt nicht');
p.state = 'run'; run(w, [p], STOP.quiet); p.state = 'full'; check(run(w, [p], 5).length === 1, 'nach der Ruhezeit wieder');
p.on = false; run(w, [p], 1); p.on = true; check(run(w, [p], 5).length === 1, 'aus- und eingeschaltet: meldet wieder');
check(run(makeStopWatch(), [{ t: 'bagger', on: false, state: 'blocked' }, { t: 'band', on: true, state: 'full' }], 10).length === 0, 'ausgeschaltet oder keine Abbaumaschine: nichts');
w = makeStopWatch(); const b = { t: 'bagger', on: true, state: 'run' }; run(w, [b], 1); b.on = false; b.state = 'outside'; check(run(w, [b], 5).length === 1, 'Tunnelbagger an der Grundstücksgrenze');
w = makeStopWatch(); const q = { t: 'srad_a', on: true, state: 'blocked' }; run(w, [q], 2); check(w.active([q]).length === 0, 'feste Zeile erst nach der Wartezeit');
run(w, [q], 600); check(w.active([q]).length === 1, 'die Zeile bleibt, solange er steht'); q.state = 'run'; run(w, [q], 1); check(w.active([q]).length === 0, 'läuft er wieder, verschwindet sie');
done();
