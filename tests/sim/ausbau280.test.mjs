// 0.5.280: Bohrmaschine erst ab 150 m, hält an jeder Schichtgrenze, bis der Ausbau aus Barren sitzt und Pumpen, Lüfter und Sohle passen
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game, normalizeState, tbmUnlocked } from '../../src/game/game.js';
import { STAGES, BAR_FROM, barsLeft, nextStage, stageNeeds } from '../../src/game/ausbau.js';
import { MATERIALS, REGIONS } from '../../src/data/catalog.js';
import { BARS } from '../../src/game/logistics.js';
import { SOHLEN, SCHACHT } from '../../src/game/schacht.js';
import { makeStopWatch } from '../../src/game/meldung.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'granit', dig: () => true, depthAt: () => 10, undermines: () => null, floorY: () => 0 };
// ---- Tabelle
check(STAGES.every((S, i) => (!i || S.at > STAGES[i - 1].at) && REGIONS.some((r) => r.to === S.at) && Object.keys(S.bars).every((m) => BARS.has(m) && MATERIALS[m] && BAR_FROM[m])), 'jede Grenze ist eine Schichtgrenze, alle Barren gibt es');
check(STAGES.every((S, i) => !S.sole || (SOHLEN.some((q) => q.d === S.sole) && S.sole + SCHACHT.sump < S.at && S.sole > STAGES[i - 1].at)), 'verlangte Sohlen liegen in der Schicht darüber');
// ---- Freischaltung
{ const s = newState(1), g = new Game(s, world); s.money = 1e7; check(g.dispatch({ type: 'buyItem', id: 'tbm' }).reason === 'needDeep' && s.money === 1e7, 'vor 150 m nicht zu kaufen');
  s.stats.maxDepth = 150; check(g.dispatch({ type: 'buyItem', id: 'tbm' }).ok && s.items.tbm === 1, 'ab 150 m schon'); s.stats.maxDepth = 20; check(tbmUnlocked(s), 'wer eine hat, darf weiter kaufen'); }
// ---- Fahrt
const s = newState(1), g = new Game(s, world), ev = []; g.on((e) => ev.push(e)); g.powerUse = () => ({}); s.items.tbm = 1; s.gear.push('tbm2', 'tbm3', 'tbm4');
g.dispatch({ type: 'place', item: 'tbm', x: 0, y: 0, z: 0, yaw: 0 }); const tb = s.placed.find((p) => p.t === 'tbm'), I = () => s.placed.indexOf(tb), depth = () => tb.oy - tb.y;
const fix = () => { while (tb.srv && tb.srv.at !== null) if (!g.dispatch({ type: 'boreFix', index: I(), gift: true }).ok) break; }; // (wear: verschleiss281.test.mjs)
const run = (n) => { for (let i = 0; i < n && tb.on; i++) { tb.load = {}; g.tbmTick(1); if (tb.state === 'worn') fix(); } };
g.dispatch({ type: 'tbmToggle', index: I() }); run(900); check(Math.abs(depth() - 150) < 0.35 && tb.state === 'stage' && tb.on, 'steht bei 150 m (' + depth().toFixed(1) + ' m)');
{ const w = makeStopWatch(); let m = []; for (let i = 0; i < 6; i++) m = m.concat(w([tb], 1)); check(m.length === 1 && m[0].reason === 'stage', 'eine Meldung zum Stillstand'); }
check(g.dispatch({ type: 'boreBars', index: I() }).reason === 'noBars', 'ohne Barren abgelehnt');
s.carry = { erde: 1, eisenbarren: 25 }; let r = g.dispatch({ type: 'boreBars', index: I() }); check(r.ok && r.kg === 25 && !r.fitted && s.carry.erde === 1 && !s.carry.eisenbarren && barsLeft(s).eisenbarren === 15, 'Teillieferung zählt, anderes bleibt in der Hand');
run(20); check(tb.state === 'stage', 'halb geliefert: steht weiter');
s.carry = { eisenbarren: 25 }; r = g.dispatch({ type: 'boreBars', index: I() }); check(r.fitted === STAGES[0] && s.carry.eisenbarren === 10 && s.bore.stage === 1, 'fertig: Rest bleibt bei dir');
run(400); check(Math.abs(depth() - 250) < 0.35 && tb.state === 'stage', 'fährt von selbst weiter bis 250 m');
s.carry = { kupferbarren: 150 }; g.dispatch({ type: 'boreBars', index: I() }); run(20); check(tb.state === 'stage' && stageNeeds(s, g.shaftOf(tb), STAGES[1]).filter((q) => !q.ok).map((q) => q.k).join() === 'pumps,sole', 'Barren allein reichen nicht: Pumpe und Sohle fehlen');
s.placed.push({ t: 'pumpe', x: 9, y: 0, z: 9, pw: false }); run(5); s.placed.at(-1).pw = true; check(tb.state === 'stage', 'Pumpe ohne Strom zählt nicht');
g.dispatch({ type: 'tbmSoles', index: I(), d: 200 }); g.dispatch({ type: 'tbmSoles', index: I(), d: 350 }); run(3); check(tb.state === 'run' && depth() > 250, 'alles da: weiter');
run(3000); check(tb.state === 'done' && Math.abs(depth() - 356) < 0.4, 'Sohle als Ziel gilt wie bisher');
// ---- alles vorbereitet: ohne Halt durch
s.placed.push({ t: 'pumpe', x: 9, y: 0, z: 9, pw: true }, { t: 'luefter', x: 9, y: 0, z: 9, pw: true }, { t: 'luefter', x: 9, y: 0, z: 9, pw: true });
while (nextStage(s)) g.dispatch({ type: 'boreBars', index: I(), gift: true }); check(s.bore.stage === STAGES.length, 'alle Ausbauten im Voraus möglich');
for (const S of SOHLEN) if (S.d > 350) g.dispatch({ type: 'tbmSoles', index: I(), d: S.d }); tb.on = true; let halt = 0; for (let i = 0; i < 12000 && tb.on; i++) { tb.load = {}; g.tbmTick(1); if (tb.state === 'stage') halt++; if (tb.state === 'worn') fix(); } check(halt === 0 && tb.state === 'done' && depth() > 2750, 'gut vorbereitet bohrt sie ohne Halt (' + depth().toFixed(0) + ' m)');
// ---- alte Spielstände
{ const o = newState(3); delete o.bore; o.placed.push({ t: 'tbm', x: 0, y: -480, oy: 0, ox: 0, oz: 0, z: 0, on: true, soles: [], load: {} }); normalizeState(o); check(o.bore.stage === 3 && nextStage(o).at === 700, 'Maschine bei 480 m: 150, 250 und 450 m gelten als eingebaut');
  const q = newState(3); delete q.bore; normalizeState(q); check(q.bore.stage === 0 && !tbmUnlocked(q), 'ohne Maschine von vorn');
  const c = JSON.parse(JSON.stringify(s)); normalizeState(c); check(c.bore.stage === s.bore.stage, 'bleibt nach dem Laden'); }
done();
