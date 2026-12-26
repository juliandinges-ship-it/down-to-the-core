// 0.5.240: Annahme mit echtem Schacht: Loch im Gelände, begehbarer Rost, Band läuft unter dem Schacht los
import { check, done } from './_helpers.mjs';
import { SHAFTS } from '../../src/world/schachtmass.js';
import { cutHoles, pitHoles } from '../../src/world/loch.js';
import { SHAFT, BELT, beltY } from '../../src/world/annahme.js';
import { scaleFloors, onScale } from '../../src/world/waage.js';
import { LAYOUT } from '../../src/world/generator.js';
// schiefe Ebene aus 5-m-Dreiecken
const pos = [], idx = [], n = 6, hgt = (x, z) => 0.1 * x - 0.05 * z; for (let k = 0; k <= n; k++) for (let i = 0; i <= n; i++) pos.push(20 + i * 5, hgt(20 + i * 5, -25 + k * 5), -25 + k * 5); for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
const H = pitHoles(), R = cutHoles(pos, idx, H), area = (P, I) => { let s = 0; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((q) => I[t + q] * 3); s += ((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[c] - P[a]) * (P[b + 2] - P[a + 2])) / 2; } return s; };
const u = (r) => (r.x1 - r.x0) * (r.z1 - r.z0), sum = H.reduce((a, r) => a + u(r), 0);
check(Math.abs(Math.abs(area(pos, idx)) - Math.abs(area(R.pos, R.idx)) - sum) < 1e-3, 'aus dem Gelände fehlt genau die Fläche von zwei Schächten und Rinne');
let inside = 0, off = 0, flip = 0; const s0 = Math.sign(area(pos, idx)); for (let t = 0; t < R.idx.length; t += 3) { const p = [0, 1, 2].map((q) => R.idx[t + q] * 3), cx = p.reduce((a, i) => a + R.pos[i], 0) / 3, cz = p.reduce((a, i) => a + R.pos[i + 2], 0) / 3; if (H.some((r) => cx > r.x0 + 1e-4 && cx < r.x1 - 1e-4 && cz > r.z0 + 1e-4 && cz < r.z1 - 1e-4)) inside++; for (const i of p) off = Math.max(off, Math.abs(R.pos[i + 1] - hgt(R.pos[i], R.pos[i + 2]))); if (Math.sign(area(R.pos, R.idx.slice(t, t + 3))) === -s0) flip++; }
check(!inside && off < 1e-4 && !flip, 'kein Dreieck liegt im Loch, der Rand bleibt auf Geländehöhe, nichts ist umgedreht');
[LAYOUT.sellPit, LAYOUT.cartPit].forEach((Q, i) => check(Math.abs((H[i].x0 + H[i].x1) / 2 - Q.x) < 0.05 && Math.abs((H[i].z0 + H[i].z1) / 2 - Q.z) < 0.05 && SHAFTS.length === 2, 'Schacht ' + (i + 1) + ' liegt genau unter seiner Annahme'));
const P = LAYOUT.sellPit; check(P.x > H[0].x0 && P.x < H[0].x1 && P.z > H[0].z0 && P.z < H[0].z1 && Math.abs((H[0].x0 + H[0].x1) / 2 - P.x) < 0.05, 'das Loch liegt unter der Annahme');
const F = scaleFloors(0), on = (x, z) => F.some((f) => { const dx = x - f.x, dz = z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw); return Math.abs(dx * c - dz * s) <= f.half && Math.abs(dx * s + dz * c) <= (f.halfZ || f.half); });
let ok = true; for (const r of H) for (let x = r.x0; x <= r.x1; x += 0.1) for (let z = r.z0; z <= r.z1; z += 0.1) if (!on(x, z)) ok = false; check(ok, 'über dem Loch gibt es überall einen Boden, man fällt nicht hinein'); check(onScale(P.x, P.z), 'auf dem Rost wächst kein Gras');
check(SHAFT.belt < SHAFT.top - 0.6 && SHAFT.belt > SHAFT.floor && beltY(SHAFT.end) < -0.5 && BELT.z0 > SHAFT.end, 'das Band im Schacht liegt unten, das Hallenband kommt aus dem Boden'); check(beltY(7.15) + 0.2 < SHAFT.top - 0.4 + 0.1 && beltY(SHAFT.trench) - 0.2 > 0.15, 'es passt unter dem Rahmen durch und ist am Ende der Rinne über dem Hallenboden');
done();
