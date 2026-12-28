// 0.5.282: Großaufträge, Mechaniker, Bedingungen für den nächsten Neustart
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState, prestigeDraft, prestigeState } from '../../src/game/game.js';
import { BIG, bigTick, takeBig } from '../../src/game/gross.js';
import { MECH } from '../../src/game/mechaniker.js';
import { WORLDS, worldPlus } from '../../src/data/welten.js';
import { MATERIALS, shardsFor } from '../../src/data/catalog.js';
import { BARS } from '../../src/game/logistics.js';
import { headLeft, FIX } from '../../src/game/ausbau.js';
const world = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'granit', dig: () => true, depthAt: () => 10, undermines: () => null, floorY: () => 0 };
// ---- Großaufträge
{ const s = newState(1); s.day = 5; s.stats.maxDepth = 100; check(bigTick(s) === null, 'vor 150 m keine'); s.stats.maxDepth = 160; check(bigTick(s) === 'offers' && s.big.offers.length === 2, 'ab 150 m zwei Angebote zur Wahl');
  check(s.big.offers.every((o) => o.items.every((q) => ['eisenbarren', 'kupferbarren'].includes(q.m))), 'nur Metalle, die man schon erreichen kann'); check(s.big.offers[1].bonus > s.big.offers[0].bonus, 'der große zahlt mehr');
  s.day = s.big.stay + 1; const old = s.big.offers; check(bigTick(s) === 'offers' && s.big.offers !== old, 'nicht angenommen: nach zwei Tagen neue Angebote'); }
{ const s = newState(1); s.day = 9; s.stats.maxDepth = 2200; s.stats.found = { rubin: 1 }; s.big.done = 20; bigTick(s); const o = s.big.offers[1]; check(o.items.length === 4 && o.items.at(-1).m === 'rubin' && o.items.slice(0, 3).every((q) => BARS.has(q.m)), 'tief: drei Metalle und ein gefundener Edelstein'); check(o.items.every((q) => q.kg <= 400), 'Mengen wachsen nicht ins Endlose'); }
{ const s = newState(1), g = new Game(s, world), ev = []; g.on((e) => ev.push(e)); s.day = 5; s.stats.maxDepth = 160; s.earnDays = [40000, 20000]; bigTick(s); g.recordSale(s.big.offers[0].items[0].m, 999, 1, false); check(s.big.offers[0].items[0].done === 0, 'vor dem Annehmen zählt nichts');
  check(g.dispatch({ type: 'bigTake', i: 1 }).ok && !g.dispatch({ type: 'bigTake', i: 0 }).ok && s.big.job.until === 10, 'einen angenommen, der andere ist weg'); const J = s.big.job, m0 = s.money, v = J.items.reduce((a, q) => a + q.kg * MATERIALS[q.m].price, 0); check(J.bonus >= v * 1.4 + 30000 * 0.85, 'Bonus wächst mit den Einnahmen der letzten zwei Tage (' + J.bonus + ' €)');
  const [a, b] = J.items; g.recordSale(a.m, a.kg + 50, 1, true); check(a.done === a.kg && s.big.job === J, 'erst ein Metall voll: läuft weiter'); g.recordSale(b.m, b.kg, 1, false); check(!s.big.job && s.money === m0 + J.bonus && s.big.done === 1 && s.stats.bigShards === 3 && ev.some((e) => e.type === 'bigDone'), 'erfüllt: Bonus und Splitter');
  g.recordSale(b.m, 500, 1, false); check(s.money === m0 + J.bonus, 'nur einmal bezahlt'); check(bigTick(s) === null, 'einen Tag Pause'); s.day = 6; check(bigTick(s) === 'offers', 'dann neue');
  takeBig(s, 0); const m1 = s.money; s.day = s.big.job.until + 1; check(bigTick(s) === 'late' && s.money === m1 && !s.big.job, 'Frist um: keine Strafe'); s.day += 1; bigTick(s); takeBig(s, 0); check(g.dispatch({ type: 'bigDrop' }).ok && !s.big.job, 'abgeben geht'); }
{ const s = newState(1), g = new Game(s, world); s.stats.earned = 100; g.dayEnd(); s.stats.earned = 600; g.dayEnd(); s.stats.earned = 900; g.dayEnd(); s.stats.earned = 1000; g.dayEnd(); check(s.earnDays.join() === '300,100', 'gemerkt werden die letzten zwei Tage'); }
{ const o = newState(3); for (const k of ['big', 'mech', 'earnDays', 'earnBase']) delete o[k]; normalizeState(o); check(o.big && o.big.offers.length === 0 && o.mech === 0 && o.earnBase === null, 'alte Spielstände laden'); }
// ---- Mechaniker
{ const rnd = Math.random; Math.random = () => 0.5; const s = newState(1), g = new Game(s, world), ev = []; g.on((e) => ev.push(e)); g.powerUse = () => ({}); s.bore.stage = 8; s.items.tbm = 1; g.dispatch({ type: 'place', item: 'tbm', x: 0, y: 0, z: 0, yaw: 0 }); const p = s.placed.find((q) => q.t === 'tbm'); p.y = -151; p.on = true;
  s.money = 5; check(g.dispatch({ type: 'mech' }).reason === 'money', 'ohne Geld nicht'); s.money = 25000; check(g.dispatch({ type: 'mech' }).ok && s.money === 25000 - MECH.wage, 'eingestellt, erster Tag bezahlt');
  const run = (n) => { for (let i = 0; i < n; i++) { p.load = {}; g.tbmTick(1); } }; let n = 0; while (headLeft(p, p.oy - p.y) > 0.5 && n++ < 2000) run(1); run(10); check(ev.filter((e) => e.type === 'mechMiss').length === 1, 'Barren fehlen: eine Meldung');
  const a = { t: 'lager', x: 5, y: 0, z: 0, load: { eisenbarren: 20, kohle: 5 } }, b = { t: 'lager', x: 9, y: 0, z: 0, load: { eisenbarren: 50 } }; s.placed.push(a, b); run(MECH.time + 2); check(ev.some((e) => e.type === 'boreFixed' && e.mech) && p.srv.n === 1 && !a.load.eisenbarren && b.load.eisenbarren === 50 - (FIX[0].eisenbarren - 20) && a.load.kohle === 5, 'repariert mit Barren aus zwei Silos');
  s.money = 12000; g.dayEnd(); check(s.money === 2000 && s.mech === 1, 'Lohn je Tag'); g.dayEnd(); check(s.money === 2000 && !s.mech && ev.some((e) => e.type === 'mechGone'), 'kein Geld: er geht, keine Schulden'); Math.random = rnd; }
// ---- Bedingungen
{ const s = newState(1); s.stats.maxDepth = 3000; s.stats.earned = 2e7; const base = shardsFor(s); s.stats.bigShards = 6; check(shardsFor(s) === base + 6, 'Großaufträge bringen Splitter'); s.meta.cond = WORLDS.map((w) => w.id); check(shardsFor(s) === Math.floor((base + 6) * (1 + worldPlus(s.meta.cond))) && Math.abs(worldPlus(s.meta.cond) - 0.85) < 1e-9, 'alle Bedingungen: +85 %');
  const D = prestigeDraft(s); D.cond = ['markt', 'hitze']; const n = normalizeState(prestigeState(s, D)); check(n.meta.cond.join() === 'markt,hitze' && !n.big.job && !n.mech, 'Bedingungen gelten in der neuen Welt'); check(!(normalizeState(prestigeState(n)).meta.cond || []).length, 'danach wieder frei wählbar');
  const A = new Game(newState(1), world), B = new Game(newState(1), world); check(Math.abs(B.sellPrice('kohle') / 1 - A.sellPrice('kohle')) < 1e-9, 'ohne Bedingung gleich'); B.s.meta.cond = ['markt', 'hitze', 'wasser']; check(Math.abs(B.sellPrice('kohle') / A.sellPrice('kohle') - 0.8) < 0.002, 'Schwacher Markt: 20 % weniger');
  for (const q of [A, B]) q.s.stats.maxDepth = 200; const ha = A.hazardTick(60, 0, 0, 0, 200), hb = B.hazardTick(60, 0, 0, 0, 200); check(ha.temp === 22 && hb.temp === 25.5, 'Heißer Boden'); check(A.s.haz.water === 0 && B.s.haz.water > 0.4, 'Nasse Erde: Wasser schon bei 200 m'); }
done();
