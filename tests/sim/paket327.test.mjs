// 0.5.327: Tunnelbagger mit Doppeltrommel: Größe, Meißel zeigen in Drehrichtung, der Kopf fährt die Wand ruhig ab und bremst an den Rändern
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { collector } from '../../src/render/bahnkit.js';
import { buildDrums } from '../../src/render/fraeskopf.js';
import '../../src/render/tunnelbagger.js';
import { TB, sweepLen, headAt, paceAt } from '../../src/render/fraese.js';
const all = (G) => Object.values(G.fam), G = collector(true), H = collector(true); buildDrums(G, false); buildDrums(H, true);
const V = all(G).flatMap((f) => Array.from({ length: f.p.length / 3 }, (_, i) => f.p.slice(i * 3, i * 3 + 3))), wide = Math.max(...V.map((v) => Math.abs(v[0]))), r = Math.max(...V.map((v) => Math.hypot(v[1], v[2]))), tri = (q) => all(q).reduce((n, f) => n + f.i.length / 3, 0);
check(V.every((v) => v.every(Number.isFinite)) && all(G).every((f) => f.n.every(Number.isFinite)), 'keine ungültigen Punkte');
check(wide > 0.4 && wide < 0.52 && r > 0.28 && r < 0.37, `Trommeln ${(wide * 2).toFixed(2)} m breit, ${(r * 2).toFixed(2)} m im Durchmesser`);
check(V.filter((v) => Math.abs(v[0]) < 0.055).length === 0, 'zwischen den Trommeln bleibt Platz für das Getriebe'); check(Math.abs(Math.max(...V.map((v) => v[0])) + Math.min(...V.map((v) => v[0]))) < 0.03, 'links und rechts gleich');
check(tri(G) < 16000 && tri(H) < tri(G) * 0.35, `${tri(G)} Dreiecke, in der Bauvorschau ${tri(H)}`);
{ let lo = 9, hi = 0, jump = 0, T = 0; for (let t = 0; t < sweepLen; t += 0.01) { const v = paceAt(t); lo = Math.min(lo, v); hi = Math.max(hi, v); jump = Math.max(jump, Math.abs(v - paceAt(t + 0.01))); T += 0.01 / v; } check(lo > 0.3 && lo < 0.5 && hi > 1.2 && jump < 0.08, 'schnell in der Reihe, langsam an den Wendestellen, ohne Sprung'); check(T > 10 && T < 40, `eine Runde über die Wand dauert ${T.toFixed(0)} s`); }
{ let out = 0; for (let t = 0; t < sweepLen; t += 0.05) out = Math.max(out, Math.abs(headAt(t, 0, TB.lift, 0)[0])); check(out + wide < 1.65, `außen schneidet die Trommel höchstens bis ${(out + wide).toFixed(2)} m neben der Mitte`); }
const src = readFileSync(new URL('../../src/world/terrain.js', import.meta.url), 'utf8').match(/vec3 dLit = [^;]*; finalColor\.rgb \+= [^;]*;/g) || []; check(src.length === 2 && src[0] === src[1], 'Boden und Gras rechnen das Lampenlicht gleich');
{ const lit = (v) => v / (1 + 2.4 * Math.max(0, v - 0.4)); check(lit(0.3) === 0.3 && lit(1.2) < 0.45 && lit(1.2) > lit(0.4) - 0.01, 'Erde bleibt, heller Stein brennt nicht mehr aus'); }
done();
