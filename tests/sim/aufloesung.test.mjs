// 0.5.258: Auflösungsautomatik und laufende Messung für den F9-Bericht
import { check, done } from './_helpers.mjs';
import { Resolution, Meter, RES, median, reportLines } from '../../src/render/aufloesung.js';
// Modellrechner: Grafikzeit = fest + Anteil je Bildpunkt; Prozessor fest; 60-Hz-Bildschirm
const pc = (o) => (s) => { const gpu = o.fix + o.px / (s * s), cpu = o.cpu; return { fps: Math.min(60, 1000 / Math.max(gpu, cpu)), cpu, gpu: o.blind ? 0 : gpu }; };
const run = (R, model, secs, base = 1.25, t0 = 0) => { const h = []; for (let t = 0; t < secs; t += 0.5) { R.step(model(R.scale), base, (t0 + t) * 1000); h.push(R.scale); } return h; };
const fast = pc({ fix: 6, px: 13, cpu: 13 }), slowG = pc({ fix: 6, px: 38, cpu: 13 }), slowC = pc({ fix: 4, px: 9, cpu: 28 });

let R = new Resolution(1.25); let h = run(R, fast, 60); check(h.every((s) => s === 1.25), 'schneller Rechner: Bild bleibt scharf');
R = new Resolution(1.25); h = run(R, slowG, 60); check(slowG(1.25).fps < 42 && R.scale > 1.35 && slowG(R.scale).fps >= 42, 'Grafikchip bremst: weniger Bildpunkte, danach über 42 FPS (' + R.scale.toFixed(2) + ')');
h = run(R, slowG, 300); const flips = h.filter((s, i) => i && s !== h[i - 1]).length; check(flips <= 12, 'kein ständiges Hin und Her (' + flips + ' Wechsel in 5 min)');
R = new Resolution(1.25); h = run(R, slowC, 60); check(h.every((s) => s === 1.25), 'Prozessor bremst: Bild wird nicht unnötig unscharf');
// der Fall aus Julians Berichten: unscharf bei 1,73, danach ist wieder Luft
R = new Resolution(1.25); R.scale = 1.73; h = run(R, fast, 30); let i = h.findIndex((s) => s === 1.25); check(i >= 0 && i * 0.5 <= 20, 'wieder Luft: in höchstens 20 s zurück auf scharf (' + i * 0.5 + ' s)');
// mittlere Bildrate 45, Grafikchip hat Luft: früher blieb es lange unscharf
R = new Resolution(1.25); R.scale = 1.73; h = run(R, () => ({ fps: 45, cpu: 21, gpu: 11 }), 30); check(R.scale === 1.25, '45 FPS durch den Prozessor: trotzdem zurück auf scharf');
R = new Resolution(1.25); R.scale = 1.73; const blind = pc({ fix: 6, px: 13, cpu: 13, blind: true }); run(R, blind, 40); check(R.scale === 1.25, 'ohne Grafikzeit vom Browser geht es über die Bildrate');
R = new Resolution(1.25); run(R, pc({ fix: 25, px: 1, cpu: 10 }), 12); check(R.scale === 1.25 && R.log.some((l) => l.why === 'bringt nichts'), 'bringt weniger Auflösung nichts, wird sie zurückgenommen');
R = new Resolution(1.25); run(R, pc({ fix: 6, px: 200, cpu: 10 }), 200); check(R.scale <= 1.25 * RES.over + 1e-9 && R.log.length <= 12, 'Grenze der Unschärfe und Länge des Verlaufs');

// 0.5.259: echte Werte aus dem F9-Bericht 0.5.258 (Prozessor braucht länger als Grafik): nie unschärfer, und zurück auf scharf
for (const [fps, cpu, gpu] of [[38, 24.6, 22.1], [31, 29.6, 25.8], [36, 25.9, 22.8]]) { R = new Resolution(1.25); run(R, () => ({ fps, cpu, gpu }), 30); check(R.scale === 1.25 && !R.log.length, `Prozessor ${cpu} / Grafik ${gpu} ms: bleibt scharf`); }
R = new Resolution(1.25); R.scale = 1.55; run(R, () => ({ fps: 38, cpu: 21.9, gpu: 14 }), 20); check(R.scale === 1.25, 'Prozessor bremst unter 42 FPS: trotzdem zurück auf scharf');
R = new Resolution(1.25); run(R, pc({ fix: 6, px: 45, cpu: 20 }), 30); check(R.scale > 1.25, 'Grafik klar langsamer als Prozessor: weiterhin weniger Bildpunkte');

// 0.5.310: Julians Bericht vom 28.12. – weniger Bildpunkte brachten nichts, und trotzdem wurde alle 30 s neu probiert (jedes Mal 3 s unscharf)
R = new Resolution(1.25); h = run(R, () => ({ fps: 30, cpu: 21, gpu: 29 }), 600); { const blur = h.filter((s) => s > 1.25).length * 0.5, tries = h.filter((s, i) => i && s > h[i - 1]).length; check(tries >= 3 && tries <= 6 && blur <= 20 && R.scale === 1.25, `bringt nichts: in 10 min nur ${tries} Versuche, zusammen ${blur} s unscharf`); }
run(R, fast, 30); run(R, pc({ fix: 6, px: 45, cpu: 13 }), 260); check(R.scale > 1.25 && R.vain === 0, 'hilft es später doch, wird es genutzt');

// Messung
let M = new Meter(), got = []; const feed = (ms, n, c = 10, g = 12) => { for (let k = 0; k < n; k++) { const m = M.frame(ms, c, g, 1.25, 0); if (m) got.push(m); } };
feed(20, 50); check(got.length === 0, 'die erste Sekunde zählt nicht'); feed(20, 26); check(got.length === 1 && Math.abs(got[0].fps - 50) < 0.1 && got[0].cpu === 10 && got[0].gpu === 12, 'Halbsekundenwert stimmt');
got = []; feed(20, 12); feed(400, 1); check(got.length === 1 && Math.abs(got[0].fps - 50) < 0.1, 'ein einzelner Hänger verfälscht den Wert nicht');
const n = M.ms.length; M.pause(); feed(100, 9); check(M.ms.length === n, 'nach einem Menü wird erst wieder eine Sekunde gewartet');
M = new Meter(); feed(20, 50); for (let k = 0; k < 300; k++) { feed(16, 1); feed(24, 1); } const S = M.sum(); check(Math.abs(S.fps - 50) < 0.1 && Math.abs(S.worst - 1000 / 24) < 0.1, 'Durchschnitt ist Bilder je Zeit (' + S.fps.toFixed(1) + ')');
check(M.rows.length === 1 && median([3, 1, 2]) === 2 && median([]) === 0, 'alle 10 s eine Zeile');
const L = reportLines(M, R, 0, (x) => 'T' + x).join('\n'); check(/50 FPS · Prozessor 10\.0 ms · Grafik 12\.0 ms · Skalierung 1\.25/.test(L) && /zu wenig FPS|Grafik bremst/.test(L), 'Bericht zeigt Zeiten und Wechsel');
M = new Meter(); for (let k = 0; k < 600; k++) M.frame(20, 20, 12, 1.25, 0, { belt: 3, draw: 12 }); check(/Prozessor 20\.0 ms \(Zeichnen 12\.0, Bänder 3\.0, Rest 5\.0\)/.test(reportLines(M, R, 0, String).join('')), 'Bericht teilt die Prozessorzeit auf');
done();
