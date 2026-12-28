// 0.5.232: Material ist auf dem Band so lange unterwegs, wie man es sieht; die Menge pro Sekunde bleibt gleich
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, LOGI, capOf } = await import('../../src/game/logistics.js');
const { heapKg } = await import('../../src/game/haufen.js');
const { FLOW, newFlow, flowStep, weight } = await import('../../src/render/bandfluss.js');
const sum = (l) => Object.values(l || {}).reduce((a, b) => a + b, 0), dt = 1 / 30;
check(LOGI.beltSpeed === FLOW.speed, 'Spiellogik und Anzeige laufen gleich schnell');
const LV = [[], ['band2'], ['band2', 'band3'], ['band2', 'band3', 'band4']];
const mk = (n, len = 2, lv = 0, o = {}) => { const s = newState(1); s.minute = 600; s.gear.push(...LV[lv]);
  const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }); game.pit = null; const L = new Logistics(game, () => []); L.motors.on = () => true; /* (Bandmotoren haben hier Strom, siehe paket313) */ const B = [];
  for (let i = 0; i < n; i++) { const p = { t: 'band', x: 0, y: 0, z: len * (i + 0.5), yaw: 0, h: 0, len, load: {}, ...o }; B.push(p); s.placed.push(p); } L.tick(dt); return { s, game, L, B }; };
const sink = (w, z) => { const p = { t: 'trichter', shut: 1, x: 0, y: 0, z, yaw: 0, load: {} }; w.s.placed.push(p); return p; };
// --- Laufzeit
for (const [n, len] of [[5, 2], [25, 2], [1, 50]]) { const w = mk(n, len), T = sink(w, n * len + 0.8); w.B[0].load.erde = 5; let t = 0; while (t < 120 && sum(T.load) <= 0) { w.L.tick(dt); t += dt; } const soll = n * len / 1.2;
  check(t > soll - 0.1 && t < soll * 1.03 + 0.4, `${n * len} m (${n} Stück): erste Ladung nach ${t.toFixed(1)} s (sichtbar ${soll.toFixed(1)} s)`); }
{ const w = mk(1, 3, 0, { h: 8, steil: 1 }), T = { t: 'trichter', shut: 1, x: 0, y: 4, z: 3.8, yaw: 0, load: {} }; w.s.placed.push(T); w.B[0].load.erde = 5; let t = 0; while (t < 60 && sum(T.load) <= 0) { w.L.tick(dt); t += dt; } check(t < 60 ? Math.abs(t - Math.hypot(3, 8) / 1.2) < 0.5 : false, `Steilband: gemessen am schrägen Weg (${t.toFixed(1)} s)`); }
// --- Menge pro Sekunde auf jeder Upgrade-Stufe
for (let lv = 0; lv < 4; lv++) { const w = mk(5, 2, lv), T = sink(w, 10.8), rate = 15 * [1, 2, 4, 8][lv]; let got = 0, full = 0; for (let t = 0; t < 70; t += dt) { if (sum(w.B[0].load) < capOf(w.B[0]) - rate * dt) w.B[0].load.erde = (w.B[0].load.erde || 0) + rate * dt; w.L.tick(dt); if (t > 20) got += sum(T.load); T.load = {}; full = Math.max(full, sum(w.B[2].load) / capOf(w.B[2])); }
  check(Math.abs(got / 50 - rate) < rate * 0.03 && full <= 1, `Stufe ${lv}: ${(got / 50).toFixed(1)} von ${rate} kg/s, Band dabei höchstens ${Math.round(full * 100)} % voll`); }
// --- Haufen am offenen Ende beginnt mit der sichtbaren Ladung und hört mit ihr auf
{ const w = mk(6, 2), st = w.B.map(() => newFlow()); let first = 0, seen = 0, lastKg = 0, lastHeap = 0, lastSeen = 0; w.s.heaps = [];
  for (let t = dt; t < 60; t += dt) { if (t < 15) w.B[0].load.erde = (w.B[0].load.erde || 0) + 10 * dt; w.L.tick(dt);
    w.B.forEach((p, i) => flowStep(st[i], dt, 2, sum(p.load) / capOf(p), (w.L.flow.get(p) || 0) > 0 || w.L.rolling.has(p), false, i ? [{ st: st[i - 1], direct: true }] : [], w.L.fed.has(p)));
    const kg = w.s.heaps.reduce((a, h) => a + heapKg(h), 0); if (kg > 0 && !first) first = t; if (weight(st[5], 1.9) > 0) { if (!seen) seen = t; lastSeen = t; } if (kg > lastKg + 1e-6) { lastKg = kg; lastHeap = t; } }
  check(first && Math.abs(first - seen) < 0.6, `Haufen beginnt nach ${first.toFixed(1)} s, die Ladung ist nach ${seen.toFixed(1)} s zu sehen`);
  check(Math.abs(lastHeap - lastSeen) < 2, `Ende: Haufen ${lastHeap.toFixed(1)} s, sichtbar ${lastSeen.toFixed(1)} s`); check(Math.abs(lastKg - 150) < 0.5, `nichts geht verloren (${lastKg.toFixed(1)} von 150 kg)`); }
// --- Stau, Material mittendrin wegnehmen, zwei Materialien
{ const w = mk(3, 2), T = sink(w, 6.8); T.load = { erde: 400 }; let inn = 0; for (let t = 0; t < 40; t += dt) { const b = w.B[0]; if (sum(b.load) < capOf(b) - 1) { b.load.erde = (b.load.erde || 0) + 0.5; inn += 0.5; } w.L.tick(dt); }
  const tot = w.B.reduce((a, p) => a + sum(p.load), 0); check(w.B.every((p) => sum(p.load) > 27 && sum(p.load) <= 30.5) && Math.abs(tot - inn) < 0.3 && !w.L.rolling.has(w.B[2]), 'Stau: alle Stücke voll, nichts verloren'); T.load = {}; for (let t = 0; t < 20; t += dt) w.L.tick(dt); check(Math.abs(sum(T.load) - inn) < 0.3, 'wieder frei: alles kommt an'); }
{ const w = mk(1, 12), T = sink(w, 12.8), b = w.B[0]; b.load = { erde: 10, kohle: 4 }; for (let t = 0; t < 3; t += dt) w.L.tick(dt); b.load.erde = 6; delete b.load.kohle; for (let t = 0; t < 12; t += dt) w.L.tick(dt); check(Math.abs(sum(T.load) - 6) < 0.01 && !T.load.kohle, 'unterwegs heruntergenommen: der Rest kommt an'); }
{ const w = mk(2, 2), T = sink(w, 4.8); w.B[0].load = { erde: 8 }; w.L.tick(dt); const s2 = JSON.parse(JSON.stringify(w.s)); check(!('way' in s2.placed[0]) && Object.keys(s2.placed[0]).length === Object.keys(w.B[0]).length, 'der Spielstand bleibt wie er war'); }
// --- Rechenzeit
{ const w = mk(400, 2, 2); for (const b of w.B) b.load.erde = 20; for (let i = 0; i < 60; i++) w.L.tick(dt); const t0 = performance.now(); for (let i = 0; i < 300; i++) { w.B[0].load.erde = (w.B[0].load.erde || 0) + 1; w.L.tick(dt); } const ms = (performance.now() - t0) / 300; check(ms < 3, `400 Bandstücke: ${ms.toFixed(2)} ms je Schritt`); }
done();
