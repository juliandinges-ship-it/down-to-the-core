// 0.5.323: Spitzhacken: Schlag über die Schulter, Spitze trifft das Ziel, kurzes Ausholen vor dem ersten Schlag, im Laden Kopf nach oben
import { check, done } from './_helpers.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { STROKE, BITE, CARRY, strokePose, raisePose, tipOf, toolAxes } from '../../src/player/viewmodel.js';
import { SHAKE } from '../../src/player/ruck.js';
import { ICONS } from '../../src/ui/icons.js';
import { HANG, PICK_UP } from '../../src/world/buildings.js';
const id = 'spitzhacke', S = (t) => strokePose(id, t), dir = (p) => { const l = Math.hypot(...p.D); return p.D.map((v) => v / l); };
check(STROKE.spitzhacke_plus === STROKE.spitzhacke && Math.abs(S(0).D[1] - S(1).D[1]) < 1e-9, 'beide schlagen gleich, der Schlag endet oben, bereit für den nächsten');
check(dir(S(0))[1] > 0.95, 'oben steht der Stiel senkrecht'); { const h = tipOf(id, S(BITE[id][0])); check(Math.hypot(h[0] / h[2], h[1] / h[2]) < 0.05, `die Spitze trifft das Fadenkreuz (${(h[0] / h[2]).toFixed(3)}, ${(h[1] / h[2]).toFixed(3)})`); }
check(tipOf(id, S(0.15))[1] < tipOf(id, S(0.1))[1] - 0.05, 'und dringt ein'); check(Math.hypot(...S(0.27).D.map((v, i) => v - S(0.16).D[i])) < 0.02, 'dann steckt sie kurz fest');
{ let free = true; for (let t = 0; t <= 1; t += 0.01) { const p = S(t), d = dir(p), L = [p.R.x + d[0] * p.g, p.R.y + d[1] * p.g, p.R.z + d[2] * p.g]; if (t < 0.05 || t > 0.8) for (const h of [[p.R.x, p.R.y, p.R.z], L]) if (Math.hypot(h[0] / h[2], h[1] / h[2]) < 0.3) free = false; } check(free, 'beim Ausholen bleiben beide Hände weg von der Bildmitte'); }
{ let jump = 0; for (let i = 1; i <= 200; i++) { const a = dir(S((i - 1) / 200)), b = dir(S(i / 200)); jump = Math.max(jump, Math.hypot(...a.map((v, j) => v - b[j]))); } check(jump < 0.13, 'kein Sprung im Schwung (' + jump.toFixed(3) + ')'); }
{ const a = raisePose(id, 0), b = raisePose(id, 1); check(a.D[1] === CARRY.D[1] && Math.abs(b.D[1] - S(0).D[1]) < 1e-9, 'Ausholen führt von der Tragehaltung genau in den Schlag'); }
for (const D of [[0, 1, 0.001], [0, 1, -0.2], [-0.4, 0.9, 1]]) { const A = toolAxes(D, 0, true), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; check(Math.abs(dot(A.y, A.z)) < 1e-9 && Math.abs(Math.hypot(...A.z) - 1) < 1e-9 && A.x[0] > 0.9, 'Achsen stimmen auch bei senkrechtem Stiel (' + D + ')'); }
check(Math.abs(SHAKE.hitAt - 0.1) < 0.03, 'der Ruck kommt mit dem Aufprall');
const main = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'), W = +/WIND = ([\d.]+)/.exec(main)[1]; check(W >= 0.1 && W <= 0.25, 'Ausholen vor dem ersten Schlag: ' + W + ' s');
for (const k of ['spitzhacke', 'spitzhacke_plus']) check(ICONS[k].includes(`assets/icons/${k}.webp`) && existsSync(new URL(`../../assets/icons/${k}.webp`, import.meta.url)) && HANG.back.includes(k), k + ': Symbol liegt bei, hängt im Laden');
check(HANG.backY - PICK_UP > 1.2, 'mit dem Kopf nach oben bleibt der Griff über der Wandleiste');
done();
