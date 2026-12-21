// Sichtbarer Fluss auf dem Band (0.5.218): stoßweiser Nachschub wird ein ruhiger Strom, leer läuft es von hinten
import { check, done } from './_helpers.mjs';
import { newFlow, flowStep, colourOf, covered, coversEnd, weight, FLOW } from '../../src/render/bandfluss.js';

const dt = 0.05, L = 4, A = newFlow(), B = newFlow();
const run = (sec, fill) => { let t = 0; const gaps = { n: 0 }; while (t < sec) { const f = fill(t); flowStep(A, dt, L, f, f > 0, false); flowStep(B, dt, L, f, f > 0, false, [{ st: A, direct: true }]); t += dt; if (A.segs.length && !covered(A, 0.01)) gaps.n++; } return gaps.n; };
run(0.1, () => 0);
run(0.5, () => 1);
check(covered(A, 0.5) && !covered(A, 3.5), 'neues Material kommt von hinten');
check(!covered(B, 0.5), 'das nächste Stück wartet, bis die Front ankommt');
const gaps = run(6, (t) => (t % 1.5 < 0.25 ? 1 : 0)); // Schübe wie in Julians Video
check(gaps === 0 && covered(A, 3.9) && covered(B, 3.9), 'Schübe ergeben einen durchgehenden Strom');
run(2.3, () => 0); // der letzte Schub war 1,25 s vor dem Ende: Haltezeit läuft ab, dann gut 1 s Auslauf
check(!covered(A, 0.3) && covered(A, 3.9), 'Nachschub aus: läuft von hinten leer');
check(covered(B, 0.3), 'das nächste Stück läuft erst danach leer');
run(16, () => 0);
check(!A.segs.length && !B.segs.length, 'am Ende ist alles leer');
const J = newFlow(); for (let i = 0; i < 40; i++) flowStep(J, dt, L, 1, false, false);
check(covered(J, 0.1) && covered(J, 3.9), 'Stau: das ganze Stück bleibt belegt');
const N = newFlow(); for (let i = 0; i < 200; i++) flowStep(N, dt, L, i < 2 ? 1 : 0, false, true);
check(covered(N, 2), 'ohne Strom bleibt alles liegen');
// lange Strecke: das dritte Stück darf nicht vor dem zweiten anfangen
const line = [newFlow(), newFlow(), newFlow()], step = (f) => line.forEach((st, i) => flowStep(st, dt, L, f, f > 0, false, i ? [{ st: line[i - 1], direct: true }] : []));
step(0); let early = 0;
for (let i = 0; i < 300; i++) { step(1); if (line[2].segs.length && line[1].segs.length === 0) early++; if (line[2].segs.length && !covered(line[1], 3.9)) early++; }
check(early === 0 && covered(line[2], 3.9), 'drei Stücke füllen sich nacheinander, ohne Lücke');
// zwei Materialien abwechselnd in Schüben (Julians Video 2): die Farbe bleibt ruhig
const C = newFlow(); let changes = 0, last = null;
for (let i = 0; i < 1200; i++) { const t = i * dt, m = Math.floor(t / 0.75) % 2 ? 'eisen' : 'kalkstein'; const c = colourOf(C, t % 0.75 < 0.25 ? { [m]: 100 } : {}, dt); if (last && c !== last) changes++; last = c; }
check(changes === 0, `abwechselnde Schübe färben nicht um (${changes} Wechsel)`);
for (let i = 0; i < 400; i++) colourOf(C, { sand: 100 }, dt);
check(C.mat === 'sand', 'kommt dauerhaft etwas anderes, wechselt die Farbe');
// Höhe: das nächste Stück übernimmt die des vorigen, auch wenn dort gerade weniger liegt
const E = newFlow(), F = newFlow(); for (let i = 0; i < 200; i++) { flowStep(E, dt, L, 1, true, false); flowStep(F, dt, L, 0.2, true, false, [{ st: E, direct: true }]); }
check(Math.abs(E.lvl - F.lvl) < 1e-9, 'gleiche Schichthöhe an der Nahtstelle');
// hinter einem Zusammenführer: beim Leerlaufen keine Lücke, das Stück dahinter wartet auf das Ende davor
const U = newFlow(), D = newFlow(); let hole = 0;
for (let i = 0; i < 600; i++) { const f = i < 160 ? 1 : 0; flowStep(U, dt, L, f, f > 0, false); flowStep(D, dt, L, f, f > 0, false, [{ st: U, direct: false }]); if (U.segs.length && coversEnd(U) && D.segs.length && !covered(D, 0.05)) hole++; }
check(hole === 0 && !U.segs.length && !D.segs.length, `über den Zusammenführer ohne Lücke (${hole})`);
// weiche Kanten (0.5.221): voll belegt ist auch ganz am Ende voll, an der Front steigt die Schicht gleitend
const G = newFlow(); flowStep(G, dt, 3.35, 1, true, false);
check(weight(G, 0) === 1 && weight(G, 3.35) === 1 && weight(G, 3.3500000001) > 0.999, 'volles Stück: beide Enden ganz bedeckt, keine Kerbe an der Naht');
const H = newFlow(); flowStep(H, dt, L, 0, false, false); let prev = 0, jump = 0, back = 0;
for (let i = 0; i < 200; i++) { flowStep(H, dt, L, 1, true, false); const w = weight(H, 2); jump = Math.max(jump, w - prev); if (w < prev - 1e-9) back++; prev = w; }
check(prev === 1 && back === 0 && jump <= FLOW.speed * dt / FLOW.ramp + 1e-9, `die Kante gleitet vorwärts (größter Schritt ${jump.toFixed(2)})`);
// Naht: das Stück davor und das dahinter haben dort zur selben Zeit fast dieselbe Höhe
const I = newFlow(), K = newFlow(); let edge = 0;
flowStep(I, dt, L, 0, false, false); flowStep(K, dt, L, 0, false, false);
for (let i = 0; i < 400; i++) { const f = i < 200 ? 1 : 0; flowStep(I, dt, L, f, f > 0, false); flowStep(K, dt, L, f, f > 0, false, [{ st: I, direct: true }]); edge = Math.max(edge, Math.abs(weight(I, L) - weight(K, 0))); }
check(edge < 0.4, `keine Stufe an der Naht (größter Unterschied ${edge.toFixed(2)})`);
done();
