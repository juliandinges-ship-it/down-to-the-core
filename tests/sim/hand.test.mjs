// 0.5.264: Hände mit Fingern und Montagehandschuhen in der Ich-Ansicht
import { check, done } from './_helpers.mjs';
import { readFileSync, existsSync } from 'fs';
import { readHand, handShape, handAxes, turn, HAND, cuffShape, sleeveShape } from '../../src/render/hand.js';
import { HALF, toolOfs, secondGrip, toolKind, vmPose, HANDLE } from '../../src/player/viewmodel.js';
const root = new URL('../../assets/hands/', import.meta.url), b = readFileSync(new URL('hand.bin', root)), H = readHand(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
check(H.nv > 3000 && H.nv < 5000 && H.indices.length % 3 === 0 && H.indices.every((i) => i < H.nv), `Handmodell lesbar (${H.nv} Punkte, ${H.indices.length / 3} Dreiecke)`);
for (const f of ['handschuh', 'handschuh_n', 'aermel', 'aermel_n']) check(existsSync(new URL(f + '.jpg', root)), 'Textur ' + f);
const G = H.poses.griff.p, L = H.poses.locker.p, max = (p, k) => { let m = -9; for (let i = k; i < p.length; i += 3) m = Math.max(m, p[i]); return m; };
check(max(L, 2) > max(G, 2) + 0.03, 'locker: Finger nach vorn, im Griff eingerollt');
// Griff: Finger liegen rundum um den Stiel, in seiner Mitte ist Platz
const [, hy, hz] = HAND.hold; let nearest = 9; const seen = new Set(); for (let i = 0; i < G.length; i += 3) { if (Math.abs(G[i]) > 0.03) continue; const y = G[i + 1] - hy, z = G[i + 2] - hz, d = Math.hypot(y, z); nearest = Math.min(nearest, d); if (d < 0.04) seen.add(Math.floor((Math.atan2(y, z) + Math.PI) / (Math.PI / 4))); }
check(nearest > 0.011 && seen.size >= 7, `Faust umschließt den Stiel (${seen.size} von 8 Richtungen, Platz ${(nearest * 100).toFixed(1)} cm)`);
const R1 = handShape(H, 'griff', 1), L1 = handShape(H, 'griff', -1); check(R1.positions.every((v, i) => Math.abs(v - (i % 3 === 0 ? -1 : 1) * L1.positions[i]) < 1e-6) && L1.indices[1] === R1.indices[2], 'linke Hand ist das Spiegelbild, Flächen richtig herum');
const dot = (a, c) => a.reduce((s, v, i) => s + v * c[i], 0), ortho = (A) => [A.x, A.y, A.z].every((v) => Math.abs(Math.hypot(...v) - 1) < 1e-6) && Math.abs(dot(A.x, A.y)) < 1e-6 && Math.abs(dot(A.y, A.z)) < 1e-6;
let ok = true; for (const s of [1, -1]) for (const ax of [null, [0, -0.4, 0.9], [-1, 0, 0], [0.1, 0.1, 1], [-0.1 * s, 0.35, 0.93]]) for (const r of [0, 0.5, 1]) { const A = handAxes([-0.1 * s, 0.35, 0.93], s, ax, r); if (!ortho(A)) ok = false; if (ax) { const l = Math.hypot(...ax), idx = A.x.map((v) => -v * s); if (Math.abs(dot(idx, ax) / l - 1) > 1e-6) ok = false; } }
check(ok, 'Handachsen immer rechtwinklig, Stiel läuft durch die Faust, Zeigefinger zum Blatt');
check(handAxes([0, 0.3, 1], 1, null, 0).y[1] > 0.8 && handAxes([0, 0.3, 1], 1, null, 1).y[1] < -0.7, 'beim Graben mit bloßen Händen drehen sich die Handflächen nach oben');
check(Math.abs(turn(handAxes([0, 0, 1], 1, [-1, 0, 0]), [1, 0, 0])[0] - 1) < 1e-6, 'quer gehaltener Griff: Hand gerade');
// T-Griffe: beide Hände an verschiedenen Enden, neben dem Motor
const MOTOR = { presslufthammer: [0.065, 0.21], bohrmaschine: [0.08, 0.18], bohrer_profi: [0.1, 0.225], bohrer_industrie: [0.124, 0.279], thermobohrer: [0.136, 0.306], sauger: [0.1, 0.17], sauger_industrie: [0.135, 0.23] };
for (const id in MOTOR) { const r = -toolOfs(id)[0], l = secondGrip(id)[0], [m, end] = MOTOR[id]; check(r > m && r < end && l < -m && l > -end && Math.abs(r + l) < 1e-9 && HANDLE[toolKind(id)] && HALF[id] === r, id + ': je eine Hand an jedem Ende'); }
check(vmPose({ kind: 'drill', half: 0.23, dig: -1, phase: 0, walk: 0, time: 0 }).R.x > vmPose({ kind: 'drill', half: 0.14, dig: -1, phase: 0, walk: 0, time: 0 }).R.x, 'breiter Griff: Hände weiter auseinander');
const fin = (o) => [...o.positions, ...o.normals].every(Number.isFinite) && o.indices.every((i) => i < o.positions.length / 3); check(fin(cuffShape()) && fin(sleeveShape(0.09)), 'Bund und Ärmel sind gültig');
done();
