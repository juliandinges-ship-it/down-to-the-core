import { check, done } from './_helpers.mjs';
import { Game, newState, prestigeDraft, prestigeState, normalizeState } from '../../src/game/game.js';
import { FINDS, RARITY, FIND_RATE } from '../../src/data/fundstuecke.js';
import { ACHIEVEMENTS } from '../../src/data/achievements.js';
// 0.5.119: Fundstücke – Chance je abgebauter Masse
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const realRandom = Math.random; Math.random = rnd;
const mk = () => { const s = newState(5); const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => false }); const ev = []; game.emit = ((o) => (e) => { ev.push(e); o.call(game, e); })(game.emit); return { s, game, ev }; };
check(FINDS.length >= 24 && new Set(FINDS.map((f) => f.id)).size === FINDS.length, 'mindestens 24 Fundstücke, eindeutige Namen');
check(FINDS.every((f) => f.name.de && f.name.en && f.text.de && f.text.en && f.ic && RARITY[f.r] && f.v > 0 && f.to > f.from), 'alle haben Texte DE/EN, Symbol, Seltenheit, Wert, Tiefe');
const covered = (d) => FINDS.some((f) => d >= f.from && d <= f.to && !f.egg);
check([5, 50, 120, 200, 300, 500, 800, 1200, 1800, 2800].every(covered), 'jede Tiefenregion hat normale Fundstücke');
// Masse zählt, nicht die Anzahl der Stiche: gleiche Gesamtmasse = gleich viele Funde, egal wie klein die Stiche sind
const total = 600000, count = (per) => { const { s, game } = mk(); let n = 0; for (let kg = 0; kg < total; kg += per) if (game.findRoll(per, 300, 'hand')) n++; return n; };
const small = count(0.5), big = count(30);
check(Math.abs(small - big) <= Math.max(40, big * 0.2), `gleiche Masse = ähnlich viele Funde (Löffel-Stiche ${small}, Bohrer-Stiche ${big})`);
check(big > 40 && big < 600000 * FIND_RATE * 1.3, `Menge passt zur Rate (${big} Funde bei ${total / 1000} t)`);
// pro Stich: kleiner Löffel selten, großer Bohrer deutlich öfter
const perStrike = (kg) => { const { game } = mk(); let n = 0; for (let i = 0; i < 20000; i++) if (game.findRoll(kg, 300, 'hand')) n++; return n; };
const a = perStrike(0.4), c = perStrike(40);
check(c > a * 20, `Bohrer-Stich findet viel öfter als Löffel-Stich (${c} vs ${a} von 20.000)`);
// Tiefe: nur passende Stücke
{ const { s, game } = mk(); for (let i = 0; i < 4000; i++) game.findRoll(500, 5, 'hand'); const got = Object.keys(s.meta.finds); check(got.length > 0 && got.every((id) => { const f = FINDS.find((x) => x.id === id); return 5 >= f.from && 5 <= f.to; }), 'in 5 m Tiefe nur Stücke für 5 m'); }
{ const { s, game } = mk(); check(game.findRoll(1e6, -3, 'hand') === null && game.findRoll(0, 100, 'hand') === null, 'keine Funde bei 0 kg oder über der Erde'); }
// einmalige Stücke
{ const { s, game, ev } = mk(); game.addFind('metall'); for (let i = 0; i < 4000; i++) game.findRoll(2000, 2500, 'tbm'); check(s.meta.finds.metall.ever === 1, 'einmaliges Stück kommt nur einmal vor'); }
// neues Stück bevorzugt, Ereignis, Zähler
{ const { s, game, ev } = mk(); const f = game.addFind('ammonit', 'bagger'); check(ev.some((e) => e.type === 'fund' && e.isNew && e.by === 'bagger'), 'Ereignis fund mit neu-Markierung'); game.addFind('ammonit'); check(s.meta.finds.ammonit.n === 2 && s.meta.finds.ammonit.ever === 2 && ev.filter((e) => e.type === 'fund')[1].isNew === false, 'zweites Stück zählt, nicht mehr neu'); }
// Verkaufen
{ const { s, game, ev } = mk(); const m0 = s.money; game.addFind('hufeisen'); game.addFind('hufeisen'); game.addFind('hufeisen'); game.addFind('tonscherbe');
  const r = game.sellFinds('dupes'); check(r.n === 2 && r.sum === 50 && s.money === m0 + 50 && s.meta.finds.hufeisen.n === 1 && s.meta.finds.tonscherbe.n === 1, 'Doppelte verkaufen behält je eines');
  check(game.sellFinds('hufeisen').sum === 25 && s.meta.finds.hufeisen.n === 0 && s.meta.finds.hufeisen.ever === 3, 'Einzeln verkaufen: Sammlung merkt sich den Fund trotzdem');
  check(game.sellFinds('hufeisen').n === 0, 'nichts mehr zu verkaufen'); check(game.sellFinds('all').n === 1 && ev.some((e) => e.type === 'fundSold'), 'Alles verkaufen + Ereignis'); }
// Neustart behält die Sammlung, alter Spielstand ohne Fundstücke
{ const { s, game } = mk(); game.addFind('trilobit'); s.stats.maxDepth = 1200; const n = prestigeState(s, prestigeDraft(s)); check(n.meta.finds.trilobit && n.meta.finds.trilobit.ever === 1, 'Sammlung bleibt nach dem Neustart');
  const o = newState(9); delete o.meta.finds; normalizeState(o); check(o.meta.finds && typeof o.meta.finds === 'object', 'alter Spielstand bekommt eine leere Sammlung'); }
// Erfolge
{ const { s, game } = mk(); game.addFind('hufeisen'); game.achCheck(); check(s.meta.ach.fund1, 'Erfolg: erstes Fundstück');
  for (const f of FINDS.slice(0, 10)) game.addFind(f.id); game.achCheck(); check(s.meta.ach.fund10, 'Erfolg: 10 Fundstücke');
  for (const f of FINDS) game.addFind(f.id); game.achCheck(); check(s.meta.ach.fundAlle, 'Erfolg: alle Fundstücke'); }
Math.random = realRandom; done();
