// 0.5.318 Jedes Förderband braucht Strom, sobald Material darauf liegt
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { Logistics, BAGGER } from '../../src/game/logistics.js';
import { BeltMotors, MOTOR_KW } from '../../src/game/bandmotor.js';
import { collectIssues } from '../../src/game/overview.js';
import { slowWay } from '../../src/game/hinweise.js';
import { PLACEABLES, GEAR } from '../../src/data/catalog.js';
BeltMotors.free = false;
const mk = (o = {}) => { const s = newState(1), g = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', depthAt: () => 0 }); s.minute = 600; g.pit = null; g.pits = null; s.gear.push(...['band2', 'band3', 'band4'].slice(0, o.lv || 0)); const L = new Logistics(g, () => []);
  for (let i = 0; i < (o.n || 10); i++) s.placed.push({ t: 'band', x: 0, y: 0, z: i * 2, yaw: 0, len: 2, h: 0, load: {} });
  for (let k = 0; k < (o.gen ?? 1); k++) s.placed.push({ t: 'generator', x: 3, y: 0, z: k * 2, yaw: 0, fuel: o.fuel ?? 50 }); if (o.box !== false) s.placed.push({ t: 'verteiler', x: 1.2, y: 0, z: 1, yaw: 0 });
  const B = s.placed.filter((p) => p.t === 'band'), out = { kg: 0, kw: 0, n: 0 };
  const run = (sec, feed = true) => { out.kg = out.kw = out.n = 0; for (let t = 0; t < sec; t += 0.05) { if (feed) B[0].load = { ...B[0].load, erde: 200 }; g.powerTick(0.05); L.tick(0.05); out.kw += g.power.grids.reduce((q, x) => q + x.used, 0); out.n++; for (const h of s.heaps.splice(0)) for (const m in h.load) out.kg += h.load[m]; } return { rate: out.kg / sec, kw: out.kw / out.n }; };
  return { s, g, L, B, run }; };
{ const T = mk(); T.run(30); const r = T.run(30); check(Math.abs(r.rate - 15) < 1.5 && Math.abs(r.kw - 2.5) < 0.2, `normales Band mit Strom: ${r.rate.toFixed(1)} kg/s, ${r.kw.toFixed(2)} kW für 20 m`); check(!collectIssues(T.g, T.L).some((q) => /belt/.test(q.kind)), 'keine Meldung'); }
for (const [lv, rate, kw, gen] of [[1, 30, 5, 1], [2, 60, 10, 1], [3, 115, 20, 2]]) { const T = mk({ lv, gen }); T.run(30); const r = T.run(30); check(Math.abs(r.rate - rate) < rate * 0.1 && Math.abs(r.kw - kw) < kw * 0.12, `Motorstufe ${lv}: ${r.rate.toFixed(0)} kg/s, ${r.kw.toFixed(1)} kW`); }
for (const [o, w] of [[{ box: false, gen: 0 }, 'ohne Netz'], [{ fuel: 0 }, 'Generator leer'], [{ box: false }, 'Generator ohne Bodenverteiler']]) { const T = mk(o), r = T.run(20); if (o.box === false && o.gen !== 0) { console.log('  (Generator 3 m neben dem Band:', r.rate, 'kg/s)'); continue; } check(r.rate === 0 && T.B.slice(1).every((b) => !Object.keys(b.load).length), w + ': das Band steht'); const iss = collectIssues(T.g, T.L); check(iss.filter((q) => q.kind === 'beltPower').length === 1, '  einmal gemeldet'); }
{ const T = mk(); const r = T.run(10, false); check(r.kw === 0 && T.L.motors.part(T.B[0]) === 1, 'leere Bänder verbrauchen nichts'); }
{ const T = mk({ n: 100 }); T.run(600); const r = T.run(100); check(r.rate > 6 && r.rate < 13 && r.kw < 15.01, `200 m an einem Generator: ${r.rate.toFixed(1)} kg/s, ${r.kw.toFixed(1)} kW, läuft langsamer statt gar nicht`); check(collectIssues(T.g, T.L).some((q) => q.kind === 'beltLow'), 'als „zu wenig Strom“ gemeldet'); }
{ const T = mk(), G = T.s.placed.find((p) => p.t === 'generator'); T.run(8, false); T.B[0].load = { erde: 30 }; T.run(1, false); G.fuel = 0; T.run(30, false); const sum = () => T.B.reduce((q, b) => q + (b.load.erde || 0), 0), a = sum(); check(Math.abs(a - 30) < 0.1, `Strom fällt aus: ${a.toFixed(1)} von 30 kg bleiben auf dem Band liegen`); G.fuel = 50; const r = T.run(40, false); check(Math.abs(r.rate * 40 - 30) < 0.2, 'Strom wieder da: alles kommt an'); }
{ const T = mk({ gen: 0, box: false }), h = { t: 'bagger', on: true, x: 0, y: 0, z: -1 - BAGGER.rear, yaw: Math.PI, load: {} }; T.s.placed.push(h); T.run(3, false); check(/kein(en)? Strom/.test(slowWay(T.L, h, true)), 'die Maschine davor sagt, warum nichts abfließt: ' + slowWay(T.L, h, true)); }
check(/Braucht Strom/.test(PLACEABLES.find((p) => p.id === 'band').desc.de) && /Braucht Strom/.test(PLACEABLES.find((p) => p.id === 'steilband').desc.de), 'der Katalog sagt es');
check(MOTOR_KW.map((k) => k * 20).join() === '2.5,5,10,20' && ['band2', 'band3', 'band4'].every((id, i) => GEAR.find((q) => q.id === id).desc.de.includes(`${MOTOR_KW[i + 1] * 20} kW je 20 m`)), 'Verbrauch wie in den Texten');
{ const o = newState(2); delete o.beltPw; o.placed.push({ t: 'band', x: 0, y: 0, z: 0, len: 2 }); normalizeState(o); const n = newState(3); normalizeState(n); check(o.beltNews === 1 && o.beltPw === 1 && !n.beltNews, 'alter Spielstand mit Band: einmaliger Hinweis'); delete o.beltNews; normalizeState(o); check(!o.beltNews, 'nur einmal'); }
// ---- Tastenhinweise: das angeschaute Teil bleibt zwischen zwei Suchläufen erhalten ----
{ const { Builder } = await import('../../src/game/building.js'), T = mk({ n: 1 }), B = Object.create(Builder.prototype), aim = { x: 0, y: 0, z: 0, dist: 2 }; Object.assign(B, { game: T.g, logi: T.L, scene: null, active: false, hoverIndex: -1, ring: { setEnabled() {} }, dockRing: { setEnabled() {} } });
  let miss = 0; for (let i = 0; i < 60; i++) { B.update(aim, 0, 0, 0, -2); B.hoverOnly(aim, 0, 0, -2, 1 / 45); if (i > 1 && B.hoverIndex !== 0) miss++; } check(!miss, `Band angeschaut: in ${miss} von 58 Bildern vergessen`); for (let i = 0; i < 40; i++) { B.update(null, 0, 0, 0, -2); B.hoverOnly({ x: 9, y: 0, z: 9 }, 9, 0, 7, 1 / 45); } check(B.hoverIndex === -1, 'weggeschaut: Hinweis verschwindet'); }
done();
