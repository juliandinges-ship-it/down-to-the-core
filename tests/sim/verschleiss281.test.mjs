// 0.5.281: Bohrkopf nutzt sich ab – eine Reparatur je Schicht, mit kleinem Risiko eine zweite; tiefer mehrere Metalle
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game, normalizeState } from '../../src/game/game.js';
import { STAGES, FIX, WEAR, RISK, headLeft, fixBars, fixLeft, fixRisk, canFix } from '../../src/game/ausbau.js';
import { BARS } from '../../src/game/logistics.js';
import { makeStopWatch } from '../../src/game/meldung.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'granit', dig: () => true, depthAt: () => 10, undermines: () => null, floorY: () => 0 };
const rnd = Math.random; let seq = null; Math.random = () => (seq === null ? rnd() : seq);
const mk = (from = 0) => { const s = newState(1), g = new Game(s, world), ev = []; g.on((e) => ev.push(e)); g.powerUse = () => ({}); s.gear.push('tbm2', 'tbm3', 'tbm4'); s.bore.stage = 8;
  for (let i = 0; i < 2; i++) s.placed.push({ t: 'pumpe', x: 30, y: 0, z: 30, pw: true }, { t: 'luefter', x: 30, y: 0, z: 30, pw: true });
  s.items.tbm = 1; g.dispatch({ type: 'place', item: 'tbm', x: 0, y: 0, z: 0, yaw: 0 }); const p = s.placed.find((q) => q.t === 'tbm'); p.y = -from; g.shaftOf(p).soles.push(200, 350, 550, 850, 1200, 1700, 2300); p.on = true;
  const d = () => p.oy - p.y, I = () => s.placed.indexOf(p), run = (until, max = 20000) => { let n = 0; while (n < max && p.on && !until()) { p.load = {}; g.tbmTick(1); n++; } return n; };
  return { s, g, p, d, I, run, ev, gift: () => g.dispatch({ type: 'boreFix', index: I(), gift: true }) }; };
// ---- Tabelle
check(FIX.length === STAGES.length && FIX.every((f) => Object.keys(f).every((m) => BARS.has(m))), 'für jede Schicht eine Reparatur');
const kinds = FIX.map((f) => Object.keys(f).length), up = STAGES.map((q) => Object.keys(q.bars).length); check(kinds[0] === 1 && kinds[1] === 2 && kinds.at(-1) === 4 && kinds.every((n, i) => !i || n >= kinds[i - 1]) && up[0] === 1 && up.at(-1) === 4 && up.every((n, i) => !i || n >= up[i - 1]), 'tiefer braucht es immer mehr Metalle (' + kinds.join() + ' / ' + up.join() + ')');
// ---- eine Schicht im Einzelnen
{ seq = 0.5; const T = mk(120), { s, g, p, d, I, run, ev } = T; run(() => d() > 150.5); check(p.srv && p.srv.k === 0 && p.srv.at > 190 && p.srv.at < 230, 'ab 150 m: verschlissen bei ' + p.srv.at + ' m');
  check(g.dispatch({ type: 'boreFix', index: I(), gift: true }).reason === 'noFix', 'fast neu: noch keine Reparatur');
  run(() => headLeft(p, d()) < 0.65); s.carry = { erde: 1 }; check(canFix(p, d()) && g.dispatch({ type: 'boreFix', index: I() }).reason === 'noBars', 'ohne Barren abgelehnt'); check(fixRisk(p, d()) === RISK.early, 'früh: kleines Risiko');
  run(() => headLeft(p, d()) < WEAR.slow - 0.02); check(ev.filter((e) => e.worn).length === 1 && fixRisk(p, d()) === RISK.slow, 'unter 30 %: eine Warnung, Risiko steigt'); const a = d(), n = run(() => d() - a > 6); check(n > 30 && n < 40, 'halbes Tempo (' + n + ' s für 6 m)');
  run(() => p.state === 'worn'); const w = makeStopWatch(); let m = []; for (let i = 0; i < 5; i++) m = m.concat(w([p], 1)); check(Math.abs(d() - p.srv.at) < 0.4 && m.length === 1 && m[0].reason === 'worn' && fixRisk(p, d()) === RISK.dead, 'bei 0 % steht sie und meldet sich');
  s.carry = { eisenbarren: 10 }; g.dispatch({ type: 'boreFix', index: I() }); g.tbmTick(1); check(fixLeft(p).eisenbarren === 20 && p.state === 'worn', 'Teillieferung zählt');
  seq = 0.99; s.carry = { eisenbarren: 25 }; const r = g.dispatch({ type: 'boreFix', index: I() }); check(r.fixed && !r.again && s.carry.eisenbarren === 5, 'repariert, Rest bleibt bei dir'); run(() => d() >= 249); check(d() >= 249 && p.srv.at === null && headLeft(p, d()) >= 0.49, 'hält bis zur nächsten Schicht'); }
// ---- zweiter Schaden
{ seq = 0.5; const T = mk(260); T.run(() => T.p.state === 'worn'); seq = 0.1; const r = T.gift(); check(r.again && T.p.srv.at > T.d() + 5 && T.p.srv.at < 450, 'Pech: zweiter Schaden, noch in derselben Schicht'); check(fixBars(T.p).eisenbarren === 20 && fixBars(T.p).kupferbarren === 13, 'kostet die Hälfte');
  seq = 0; T.g.tbmTick(1); T.run(() => T.p.state === 'worn'); check(!T.gift().again && T.p.srv.at === null, 'ein drittes Mal gibt es nie');
  const c = JSON.parse(JSON.stringify(T.s)); normalizeState(c); check(c.placed.find((q) => q.t === 'tbm').srv.n === 2, 'bleibt nach dem Laden'); }
// ---- bis zum Kern: Häufigkeit
{ seq = null; let tot = 0, sec = 0; const N = 12, per = [];
  for (let k = 0; k < N; k++) { const T = mk(0), cnt = {}; T.run(() => { if (T.p.state === 'worn') { cnt[T.p.srv.k] = (cnt[T.p.srv.k] || 0) + 1; T.gift(); } return T.d() > 2990; }, 60000); per.push(cnt); for (const q in cnt) { tot += cnt[q]; if (cnt[q] === 2) sec++; } }
  check(per.every((c) => Object.keys(c).length === 8 && Object.values(c).every((n) => n <= 2)), 'in jeder Schicht einmal, höchstens zweimal'); check(sec > 10 && sec < 60, 'immer bis zum Stillstand gefahren: ' + (sec / N / 8 * 100).toFixed(0) + ' % zweite Schäden (Vorgabe 35 %)'); }
// ---- mitten in der Schicht geladen (alter Spielstand)
{ seq = 0.5; const T = mk(440); T.run(() => T.d() > 441); check(T.p.srv.at === null, 'kurz vor der Grenze: kein Verschleiß mehr in dieser Schicht'); const U = mk(800); U.run(() => U.d() > 801); check(U.p.srv.at > 850 && U.p.srv.at < 1000, 'mitten drin: zählt ab hier'); }
done();
