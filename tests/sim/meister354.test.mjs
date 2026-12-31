// 0.5.354: neue Meisteraufgaben: alle Edelsteine an einem Tag, alle neun Barren an einem Tag, 100 t in einer Nacht
import { check, done } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { START, FIRST, MASTER, GEMS, ALL_BARS, MATERIALS, GOALS } from '../../src/data/catalog.js';
const M = (id) => MASTER.find((q) => q.id === id), mk = () => { const s = newState(7); s.minute = 600; s.goalDone = START.slice(0, FIRST).map((q) => q.id); const g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }); g.tick(0.1); return { s, g }; };
const sell = (g, m, kg) => { g.s.stats.soldKg += kg; g.recordSale(m, kg, 0, true); }, to = (g, minute) => { for (let i = 0; i < 1e5 && Math.floor(g.s.minute) !== minute; i++) g.tick(0.5); };
check(MASTER.length === 8 && !M('m_ruhe') && GEMS.length === 6 && ALL_BARS.length === 9 && [...GEMS, ...ALL_BARS].every((m) => MATERIALS[m]), 'acht Meisteraufgaben, sechs Edelsteine, neun Barren');
for (const [id, L, kg] of [['m_edel', GEMS, 20], ['m_sorten', ALL_BARS, 50]]) {
  { const { s, g } = mk(), q = M(id); check(q.hint(s) === null && q.prog(s)[0] === 0, `${id}: am Anfang kein Hinweis`); for (const m of L.slice(1)) sell(g, m, kg); sell(g, L[0], kg - 1); check(!q.check(s) && q.prog(s)[0] === L.length - 1 && q.hint(s).de === 'Heute fehlt noch: ' + MATERIALS[L[0]].name.de, `${id}: 1 kg zu wenig, der Hinweis nennt was fehlt`);
    sell(g, L[0], 1); check(q.check(s) && q.hint(s) === null, `${id}: geschafft, auch in zwei Verkäufen`); g.tick(1); check(s.goalClaim.includes(id) || s.goalDone.includes(id), `${id}: liegt zum Abholen bereit`); s.matNow = {}; check(q.check(s) && q.prog(s)[0] === L.length, `${id}: bleibt am nächsten Tag geschafft`); }
  { const { s, g } = mk(), q = M(id); for (const m of L.slice(1)) sell(g, m, 500); to(g, 1439); to(g, 10); sell(g, L[0], 500); check(!q.check(s) && q.prog(s)[0] === 1, `${id}: auf zwei Tage verteilt zählt nicht`); }
}
{ const { s, g } = mk(), q = M('m_nacht'); sell(g, 'erde', 200000); check(!q.check(s) && !s.best.nightT, 'tagsüber zählt nicht'); to(g, 1325); sell(g, 'erde', 60000); to(g, 1439); to(g, 300); sell(g, 'erde', 39999); check(!q.check(s) && s.best.nightT === 99.999, '99,999 t reichen nicht, über Mitternacht wird weitergezählt'); to(g, 365); sell(g, 'erde', 50000); check(!q.check(s), 'nach 6 Uhr zählt nicht mehr');
  to(g, 1325); sell(g, 'erde', 1); check(s.nightKg === 1, 'die nächste Nacht beginnt bei null'); sell(g, 'erde', 99999); check(q.check(s), '100 t in einer Nacht'); }
{ const s = newState(7); s.pins = ['m_ruhe', 'm_edel']; s.goalDone = ['m_ruhe']; delete s.nightKg; normalizeState(s); const g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde' }); s.minute = 1380; sell(g, 'erde', 5); check(!s.pins.includes('m_ruhe') && s.pins.includes('m_edel') && s.nightKg === 5, 'Spielstand mit der alten Aufgabe lädt ohne Fehler'); }
check(new Set(GOALS.map((q) => q.id)).size === GOALS.length, 'jede Kennung nur einmal'); done();
