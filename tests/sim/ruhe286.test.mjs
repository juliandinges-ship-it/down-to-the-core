// 0.5.286: Ausruhen bis 6 Uhr (Zeit vergeht wirklich) und Aufträge nach den letzten zwei Tagen
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { MATERIALS } from '../../src/data/catalog.js';
import { canRest, minutesLeft, Rest, REST } from '../../src/game/ruhe.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 0, undermines: () => null, floorY: () => 0 };
check(!canRest(12 * 60) && !canRest(REST.from - 1) && canRest(REST.from) && canRest(10) && !canRest(REST.to), 'ausruhen nur von 22 bis 6 Uhr'); check(minutesLeft(23 * 60) === 7 * 60 && minutesLeft(60) === 5 * 60, 'Restzeit über Mitternacht');
{ const s = newState(1), g = new Game(s, world); s.minute = 23 * 60; s.day = 3; s.stats.earned = 100; let clock = 0, steps = 0, t = 0; const R = new Rest(s); const step = (h) => { g.tick(h); clock += h; steps++; s.stats.earned += h; };
  let frames = 0; while (!R.run(step, () => (t += 5), 28)) { frames++; if (frames === 3) check(R.part > 0 && R.part < 1, 'Fortschritt zwischen 0 und 1'); if (frames > 1e5) break; }
  check(frames > 10 && s.day === 4 && Math.abs(s.minute - 360) < 0.2 && R.done && R.part === 1, 'viele kleine Schritte, bis 6 Uhr am nächsten Tag (' + frames + ' Bilder)'); check(Math.abs(clock - 7 * 60 / 1440 * 1800) < 0.3 && Math.abs(s.run.t - clock) < 1e-6, 'es vergeht genau so viel Spielzeit wie sonst (' + clock.toFixed(0) + ' s), auch für die Bestzeit'); check(Math.abs(R.income - clock) < 1e-6, 'Einnahmen der Nacht'); check(R.run(() => check(false, 'kein Schritt mehr nach 6 Uhr'), () => 0), 'danach passiert nichts mehr'); }
{ const s = newState(1), g = new Game(s, world); s.minute = 1320; const R = new Rest(s); let f = 0; while (!R.run((h) => g.tick(h), () => 0, 28, 1 / 40)) f++; check(f / 40 > 4 && f / 40 < 5, 'auch eine kleine Mine sieht man vorbeiziehen (' + (f / 40).toFixed(1) + ' s)'); }
check(new Rest(Object.assign(newState(1), { minute: 700 })).done, 'tagsüber sofort fertig');
// ---- Aufträge
const offers = (f) => { let v = 0, r = 0, n = 0; for (let i = 0; i < 40; i++) { const s = newState(1), g = new Game(s, world); s.day = 11; s.stats.earned = 200000; s.stats.soldKg = 200000; s.stats.found = { kohle: 1, kalkstein: 1, kupfererz: 1, schiefer: 1 }; f(s); g.orderTick(); for (const o of s.orders) { v += o.kg * MATERIALS[o.mat].price; r += o.reward; n++; } } return { v: v / n, r: r / n }; };
const alt = offers(() => {}), neu = offers((s) => { s.earnDays = [90000, 110000]; s.soldDays = [60000, 60000]; }); check(neu.r > alt.r * 3.5 && neu.r < alt.r * 6.5, 'wer zuletzt fünfmal so viel verdient hat wie im Schnitt, bekommt passende Aufträge (Bonus ' + Math.round(alt.r) + ' → ' + Math.round(neu.r) + ' €)');
{ const s = newState(1), g = new Game(s, world); for (const k of [0, 500, 1500, 1800]) { s.stats.soldKg = k; g.dayEnd(); } check(s.soldDays.join() === '1000,300', 'verkaufte Kilos der letzten zwei Tage'); const o = newState(2); delete o.soldDays; delete o.soldBase; normalizeState(o); check(Array.isArray(o.soldDays) && o.soldBase === null, 'alte Spielstände laden'); }
done();
