import { check, done } from './_helpers.mjs';
import { Game, newState, prestigeDraft, prestigeState, normalizeState } from '../../src/game/game.js';
import { WERT, WERT_RATE, RARITY } from '../../src/data/fundstuecke.js';
// 0.5.128: Wertfunde – Münzen, Nuggets, Edelsteine: selten, sofort Geld, nicht in der Sammlung
let seed = 777; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const realRandom = Math.random; Math.random = rnd;
const mk = () => { const s = newState(5); const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => false }); const ev = []; game.emit = (e) => { ev.push(e); }; return { s, game, ev }; };
check(WERT.length >= 6 && new Set(WERT.map((w) => w.id)).size === WERT.length, 'mindestens 6 Wertfunde, eindeutige Namen');
check(WERT.every((w) => w.name.de && w.name.en && w.ic && RARITY[w.r] && w.v > 0 && w.to > w.from), 'alle mit Namen DE/EN, Symbol, Seltenheit, Wert, Tiefe');
{ // sofort Geld, kein Lagerbestand
  const { s, game, ev } = mk(); const m0 = s.money, e0 = s.stats.earned;
  Math.random = () => 0; // sicherer Treffer, erster Eintrag im Pool
  const w = game.wertRoll(1e6, 20); Math.random = rnd;
  check(w && w.id === 'silbermuenze', 'Treffer in 20 m Tiefe ist eine Münze');
  check(s.money === m0 + w.v && s.stats.earned === e0 + w.v, 'Geld sofort gutgeschrieben (auch bei „verdient insgesamt“)');
  check(s.meta.wert.silbermuenze === 1 && !(s.meta.finds && s.meta.finds.silbermuenze), 'nur Zähler, nicht in der Sammlung');
  check(ev.some((e) => e.type === 'wert' && e.w.id === 'silbermuenze'), 'Ereignis für die Meldung');
}
{ // Tiefe und Menge
  const { game } = mk();
  check(game.wertRoll(1e6, 5000) === null && game.wertRoll(1e6, -1) === null, 'außerhalb der Tiefenbereiche nichts');
  const { s: s2, game: g2 } = mk(); let n1 = 0, n2 = 0; const N = 4000;
  for (let i = 0; i < N; i++) { if (g2.wertRoll(0.4, 100)) n1++; }
  for (let i = 0; i < N; i++) { if (g2.wertRoll(60, 100)) n2++; }
  check(n1 < n2 * 0.2, `Löffel (0,4 kg) findet viel seltener als Bohrer (60 kg): ${n1} vs ${n2}`);
  const exp = N * (1 - Math.exp(-60 * WERT_RATE)); check(n2 > exp * 0.7 && n2 < exp * 1.3, `Erwartung passt (${n2} ≈ ${Math.round(exp)})`);
  check(n2 / N < 0.35, 'bleibt selten (Bohrer: weniger als jeder dritte Block)');
}
{ // findRoll ruft den Wertwurf mit auf und Spielstand-Kompatibilität
  const { s, game, ev } = mk(); for (let i = 0; i < 3000; i++) game.findRoll(60, 150, 'hand');
  check(ev.some((e) => e.type === 'wert') && ev.some((e) => e.type === 'fund'), 'findRoll liefert beides: Fundstücke und Wertfunde');
  const old = JSON.parse(JSON.stringify(newState(1))); delete old.meta.wert; const n = normalizeState(old);
  check(n.meta.wert && typeof n.meta.wert === 'object', 'alter Spielstand ohne meta.wert wird ergänzt');
  const o2 = { ...s, stats: { ...s.stats } }; const p = prestigeState(o2, prestigeDraft(o2));
  check(JSON.stringify(p.meta.wert) === JSON.stringify(s.meta.wert), 'Zähler bleibt nach dem Neustart erhalten');
}
Math.random = realRandom; done();
