// 0.5.283: eigene Bestzeiten – Uhr, Etappen, Liste, alte Spielstände, Testmodus
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState, prestigeDraft, prestigeState } from '../../src/game/game.js';
import { BORDERS, TOP, addSplit, addTime, cleanBest, dropTime, hms, diffText, timesBoard, catOf } from '../../src/game/zeit.js';
import { REGIONS, CORE_DEPTH } from '../../src/data/catalog.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'granit', dig: () => true, depthAt: () => 10, undermines: () => null, floorY: () => 0 };
check(BORDERS.length === REGIONS.length - 1 && BORDERS.at(-1) < CORE_DEPTH, 'eine Etappe je Schichtgrenze');
const s = newState(1, 'Alpha'), g = new Game(s, world), ev = []; g.on((e) => { if (e.type === 'split') ev.push(e); });
for (let i = 0; i < 100; i++) g.tick(0.5); check(Math.abs(s.run.t - 50) < 1e-6, 'die Uhr läuft mit dem Spiel'); g.powerTick(5); g.tbmTick(5); check(Math.abs(s.run.t - 50) < 1e-6, 'und nur mit dem Spiel');
s.stats.maxDepth = 36; g.tick(0.5); check(ev.map((e) => e.d).join() === '10,35' && s.run.split[35] === 51 && s.run.k === 2, 'zwei Grenzen auf einmal: beide gemerkt'); g.tick(1); check(ev.length === 2, 'jede nur einmal');
// ---- Vergleich mit der Bestzeit
const B = cleanBest(null); check(addSplit(B, s, 35, 3000) === null && B.frei.split[35] === 3000, 'erste Zeit: noch kein Vergleich'); check(addSplit(B, s, 35, 3300) === 300 && B.frei.split[35] === 3000, 'langsamer: +5 Minuten, Bestzeit bleibt'); check(addSplit(B, s, 35, 2400) === -600 && B.frei.split[35] === 2400, 'schneller: neue Bestzeit');
check(hms(3 * 3600 + 5 * 60 + 9) === '3:05:09' && hms(3900, false) === '1:05' && diffText(-600) === '−10:00' && diffText(4000) === '+1:06:40', 'Zeiten lesbar');
// ---- Ziel
s.run.t = 5000; const a = addTime(B, s, '2026-12-24'); check(a.rank === 1 && B.frei.times.length === 1, 'im Ziel: Platz 1'); addTime(B, s, '2026-12-24'); check(B.frei.times.length === 1, 'derselbe Durchgang nicht doppelt');
for (let i = 0; i < 12; i++) { const q = newState(100 + i, 'N' + i); q.run.t = 4000 + i * 200; addTime(B, q, ''); } check(B.frei.times.length === TOP && B.frei.times.every((e, i, L) => !i || e.t >= L[i - 1].t), 'die zehn schnellsten, sortiert'); { const q = newState(999); q.run.t = 1e6; const r = addTime(B, q, ''); check(r.rank === 0 && B.frei.times.length === TOP, 'zu langsam für die Liste'); }
dropTime(B, B.frei.times[0].id); check(B.frei.times.length === TOP - 1, 'Eintrag löschen'); check(JSON.stringify(cleanBest(JSON.parse(JSON.stringify(B)))) === JSON.stringify(B) && cleanBest({ frei: 5 }).frei.times.length === 0 && cleanBest('x').bonus.times.length === 0, 'speichern und laden, kaputte Daten stören nicht');
// ---- eigene Wertung mit Neustart-Bonus
{ s.stats.maxDepth = 1500; s.stats.earned = 1e7; const D = prestigeDraft(s), n0 = normalizeState(prestigeState(s, D)); check(n0.run.t === 0 && n0.run.k === 0 && !n0.run.est && catOf(n0) === 'frei', 'Neustart: Uhr auf null, ohne gekauften Bonus normale Wertung'); D.perks.bergmann = 1; const n = normalizeState(prestigeState(s, D)); n.run.t = 100; addTime(B, n, ''); check(catOf(n) === 'bonus' && B.bonus.times.length === 1 && B.frei.times.length === TOP - 1, 'mit Bonus: eigene Liste'); }
// ---- alter Spielstand, Testmodus
{ const o = newState(5); delete o.run; o.day = 3; o.minute = 480 + 720; o.stats.maxDepth = 90; normalizeState(o); check(o.run.t === 2 * 1800 + 900 && o.run.est === 1 && o.run.k === 3, 'alter Spielstand: Zeit aus den Spieltagen (' + hms(o.run.t) + ')'); check(addSplit(B, o, 150, 5) === null && !B.frei.split[150], 'seine Etappen setzen keine Bestzeit'); check(addTime(B, o, '').entry.est === 1, 'im Ziel als geschätzt markiert');
  const c = JSON.parse(JSON.stringify(o)); normalizeState(c); check(c.run.t === o.run.t, 'bleibt nach dem Laden'); }
{ const q = newState(6), h = new Game(q, world); q.items.tbm = 1; h.dispatch({ type: 'place', item: 'tbm', x: 0, y: 0, z: 0, yaw: 0 }); h.dispatch({ type: 'boreBars', index: 0, gift: true }); check(q.run.bad === 'dev' && addTime(B, q, '') === null && addSplit(B, q, 10, 1) === null, 'geschenkte Barren: Durchgang zählt nicht'); }
{ const q = newState(7), h = new Game(q, world); q.won = true; h.tick(5); check(q.run.t === 0, 'nach dem Ziel steht die Uhr'); const d = timesBoard(s, B); check(d.rows.length === BORDERS.length && d.rows[1].best === 2400 && d.frei.length === 5, 'Tafel: Etappen und die ersten fünf'); }
done();
