// 0.5.339: nach der Schubkarre sind vier Wege gleichzeitig offen (Schiene, Förderband, Strom, Tiefe)
import { check, done, openGoals } from './_helpers.mjs';
const { newState, normalizeState } = await import('../../src/game/game.js'), { START, WAYS, GOALS } = await import('../../src/data/catalog.js'), { TIPS } = await import('../../src/data/tips.js');
check(WAYS.map((w) => w.id).join() === 'schiene,band,strom,tiefe' && WAYS.every((w) => w.name.de && w.name.en && w.goals.length >= 6), 'vier Wege mit Namen'); check(new Set(GOALS.map((g) => g.id)).size === GOALS.length && !GOALS.some((g) => g.id === 'build1'), 'jedes Ziel einmal, „Baumodus öffnen“ ist weg');
check(WAYS.every((w) => w.goals.every((g) => g.n.de && g.n.en && g.n.de.length <= 22)), 'jeder Schritt hat einen kurzen Namen'); check(/Tablet: \{k:inventory\}/.test(WAYS[0].goals[0].text.de), 'das Lore-Ziel nennt das Tablet'); check(TIPS.some((t) => t.id === 'wege'), 'ein Tipp erklärt die Wege');
// jeder Schritt ist auch wirklich zu schaffen
{ const A = (id, over = {}) => { const s = newState(1); Object.assign(s.stats, over.stats || {}); s.placed = over.placed || []; return GOALS.find((g) => g.id === id).check(s); };
  const w = (k, n) => ({ stats: { w: { [k]: n } } }); for (const [id, k, n] of [['track25', 'cart25', 2000], ['cart2', 'cart2', 3000], ['loco', 'loco', 20000], ['cartbig', 'big', 30000], ['climb', 'up', 3000], ['mast', 'mast', 5], ['solar', 'solar', 10], ['battery', 'batt', 5], ['wind', 'wind', 20], ['geo', 'geo', 30]]) check(!A(id, w(k, n - 1)) && A(id, w(k, n)), id + ': zählt erst nach ' + n); }
// Spielstand aus 0.5.338
{ const o = newState(2); o.goalVer = 11; o.goal = 12; delete o.goalDone; o.money = 300; o.stats.soldKg = 900; o.conts = [{ uid: 1, id: 'schubkarre', where: 'world', load: {} }]; normalizeState(o); check(openGoals(o) === 'cart,belt,power,pick' && o.money === 300, 'Spielstand beim Ziel Spitzhacke: vier Wege offen, kein Geld geschenkt');
  const c = JSON.parse(JSON.stringify(o)); normalizeState(c); check(openGoals(c) === openGoals(o) && c.goalDone.length === o.goalDone.length, 'Speichern und Laden behält alle Wege'); }
{ const o = newState(2); o.goalVer = 11; o.goal = 11; delete o.goalDone; o.stats.soldKg = 900; normalizeState(o); check(o.goalDone.includes('barrow'), 'wer beim Baumodus-Ziel stand, hat die Schubkarre geschafft'); }
done();
