import { check, done } from './_helpers.mjs';
import { Game, newState, prestigeDraft, prestigeState, normalizeState } from '../../src/game/game.js';
import { ACHIEVEMENTS, ACH_SORTED, CATS, TIERS, achScore } from '../../src/data/achievements.js';
// 0.5.114: Erfolge
const mk = () => { const s = newState(5); const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => false }); const ev = []; game.on ? game.on((e) => ev.push(e)) : (game.emit = ((o) => (e) => { ev.push(e); o.call(game, e); })(game.emit)); return { s, game, ev }; };
check(ACHIEVEMENTS.length >= 25 && new Set(ACHIEVEMENTS.map((a) => a.id)).size === ACHIEVEMENTS.length, 'etwa 25 Erfolge mit eindeutigen Namen');
check(ACHIEVEMENTS.every((a) => a.name.de && a.name.en && a.desc.de && a.desc.en), 'alle Erfolge haben DE/EN-Texte');
check(ACHIEVEMENTS.some((a) => a.hidden) && ACHIEVEMENTS.every((a) => (a.money || 0) <= 5000), 'teils versteckt, nur geringe Geldbeträge');
check(ACHIEVEMENTS.filter((a) => a.shards).length <= 6, 'Kernsplitter nur bei wenigen großen Erfolgen');
{ // 0.5.126: Ordnung der Anzeige (leicht oben, schwer unten, jede Kategorie bekannt)
  check(ACHIEVEMENTS.every((a) => CATS[a.cat] && a.tier >= 0 && a.tier < TIERS.length), 'jeder Erfolg hat Kategorie und Stufe');
  check(ACH_SORTED.length === ACHIEVEMENTS.length && ACH_SORTED.every((a, i) => i === 0 || ACH_SORTED[i - 1].tier <= a.tier), 'Anzeige nach Stufe aufsteigend sortiert');
  check(ACH_SORTED.every((a, i) => i === 0 || ACH_SORTED[i - 1].tier < a.tier || achScore(ACH_SORTED[i - 1]) <= achScore(a)), 'innerhalb der Stufe nach Belohnung');
  check(TIERS.every((t) => ACHIEVEMENTS.some((a) => a.tier === t.id)), 'jede Stufe ist besetzt');
  check(ACHIEVEMENTS.find((a) => a.id === 'band').tier === 0 && ACHIEVEMENTS.find((a) => a.id === 'geld100m').tier === 3, 'Einstieg unten in Stufe 0, Geld-Magnat in der höchsten');
}
{
  const { s, game, ev } = mk();
  check(game.achCheck() === 0 && !Object.keys(s.meta.ach).length, 'frisches Spiel: kein Erfolg');
  const m0 = s.money; s.stats.dugKg = 1200; check(game.achCheck() === 1 && s.meta.ach.kg1t && s.money === m0 + 25, '1 Tonne gegraben: Erfolg und 25 € Bonus');
  check(game.achCheck() === 0 && s.money === m0 + 25, 'nur einmal belohnt');
  check(ev.some((e) => e.type === 'ach' && e.ach.id === 'kg1t'), 'Ereignis für die Meldung');
  s.stats.maxDepth = 2600; (s.stats.found = s.stats.found || {}).platinbarren = 1; const sh = s.meta.shards; game.achCheck();
  check(s.meta.ach.tief2500 && s.meta.ach.platin && s.meta.shards === sh + 2, 'große Erfolge geben Kernsplitter');
  s.placed.push({ t: 'solar' }, { t: 'band', len: 250 }); game.achCheck();
  check(!s.meta.ach.solar && !s.meta.ach.strom && !s.meta.ach.band200, 'Hinstellen allein zählt nicht (0.5.358)'); s.stats.w = { strom: 1, solar: 5 }; s.stats.beltKg = 50000; game.achCheck();
  check(s.meta.ach.solar && s.meta.ach.strom && s.meta.ach.band200, 'Betrieb zählt (Solarstrom, Strom, 50 t übers Band)');
  const old = { ...s, stats: { ...s.stats, maxDepth: 2600 } };
  const n = prestigeState(old, prestigeDraft(old));
  check(n.meta.ach.kg1t && n.meta.ach.platin, 'Erfolge bleiben nach dem Neustart');
  n.meta.runs = 2; check(game.achCheck !== undefined && ACHIEVEMENTS.find((a) => a.id === 'neustart').check(n, n.meta), 'Neustart-Erfolg');
}
{ // Savegame ohne meta.ach
  const s = newState(6); delete s.meta.ach; normalizeState(s);
  check(s.meta.ach && typeof s.meta.ach === 'object', 'alter Spielstand ohne Erfolge wird ergänzt');
  const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => false }); game.achCheck();
  check(true, 'Prüfung läuft auf altem Spielstand');
}
{ // Sammler
  const { s, game } = mk();
  for (const a of ACHIEVEMENTS) if (a.check) s.meta.ach[a.id] = 1;
  game.achCheck(); check(s.meta.ach.sammler, 'Sammler: alle anderen Erfolge');
}
done();
