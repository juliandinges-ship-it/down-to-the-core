// Sichtbarer Fluss auf dem Band (0.5.218): stoßweiser Nachschub wird ein ruhiger Strom, leer läuft es von hinten
import { check, done } from './_helpers.mjs';
import { newFlow, flowStep, covered, FLOW } from '../../src/render/bandfluss.js';

const dt = 0.05, L = 4, A = newFlow(), B = newFlow();
const run = (sec, fill) => { let t = 0; const gaps = { n: 0 }; while (t < sec) { const f = fill(t); flowStep(A, dt, L, f, f > 0, false, null); flowStep(B, dt, L, f, f > 0, false, A); t += dt; if (A.segs.length && !covered(A, 0.01)) gaps.n++; } return gaps.n; };
run(0.1, () => 0);
run(0.5, () => 1);
check(covered(A, 0.5) && !covered(A, 3.5), 'neues Material kommt von hinten');
check(!covered(B, 0.5), 'das nächste Stück wartet, bis die Front ankommt');
const gaps = run(6, (t) => (t % 1.5 < 0.25 ? 1 : 0)); // Schübe wie in Julians Video
check(gaps === 0 && covered(A, 3.9) && covered(B, 3.9), 'Schübe ergeben einen durchgehenden Strom');
run(1.85, () => 0); // der letzte Schub war 1,25 s vor dem Ende: Haltezeit läuft ab, dann 0,6 s Auslauf
check(!covered(A, 0.3) && covered(A, 3.9), 'Nachschub aus: läuft von hinten leer');
check(covered(B, 0.3), 'das nächste Stück läuft erst danach leer');
run(8, () => 0);
check(!A.segs.length && !B.segs.length, 'am Ende ist alles leer');
const J = newFlow(); for (let i = 0; i < 40; i++) flowStep(J, dt, L, 1, false, false, null);
check(covered(J, 0.1) && covered(J, 3.9), 'Stau: das ganze Stück bleibt belegt');
const N = newFlow(); for (let i = 0; i < 200; i++) flowStep(N, dt, L, i < 2 ? 1 : 0, false, true, null);
check(covered(N, 2), 'ohne Strom bleibt alles liegen');
// lange Strecke: das dritte Stück darf nicht vor dem zweiten anfangen
const line = [newFlow(), newFlow(), newFlow()], step = (f) => line.forEach((st, i) => flowStep(st, dt, L, f, f > 0, false, i ? line[i - 1] : null));
step(0); let early = 0;
for (let i = 0; i < 200; i++) { step(1); if (line[2].segs.length && line[1].segs.length === 0) early++; if (line[2].segs.length && !covered(line[1], 3.9)) early++; }
check(early === 0 && covered(line[2], 3.9), 'drei Stücke füllen sich nacheinander, ohne Lücke');
done();
