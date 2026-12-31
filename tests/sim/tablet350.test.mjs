// 0.5.350: Tablet statt Baumenü: Bauteile, Tiefenanzeige, „Hier liegt noch Geld“, Stundenkurve, kg je Stunde, Tasten
import { existsSync, readFileSync } from 'node:fs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { potential, hourTick, HOURS } from '../../src/game/potenzial.js';
import { partInfo, shaftScale, GROUP_LOOK } from '../../src/ui/tablet.js';
import { BUILD_GROUPS, PLACEABLES } from '../../src/data/catalog.js';
import { DEFAULT_BINDINGS, BINDING_ORDER, PAD_DEFAULT } from '../../src/core/input.js';
let bad = 0; const check = (ok, tx) => { console.log((ok ? '  ok ' : '  FEHLER ') + tx); if (!ok) bad++; };
const world = { solid: () => false, materialAt: () => 'erde', dig: () => 0, heightAt: () => 0, floorY: () => 0 };
const s = newState(1), g = new Game(s, world);
// jedes Teil hat ein Bild und eine Gruppe
const ids = BUILD_GROUPS.flatMap((x) => x.items);
check(ids.length === 39 && ids.every((id) => existsSync(new URL(`../../assets/teile/${id}.webp`, import.meta.url))), 'alle 39 Teile haben ein Bild');
check(BUILD_GROUPS.every((x) => GROUP_LOOK[x.id] && ids.includes(GROUP_LOOK[x.id][2])), 'jede Gruppe hat Farben und ein Bild');
check(PLACEABLES.filter((p) => !p.hidden).every((p) => ids.includes(p.id)), 'jedes baubare Teil steht im Tablet');
// Teile: Geld, Sperren
s.money = 0; check(partInfo(g, 'generator').poor && !partInfo(g, 'generator').can, 'ohne Geld nicht aufstellbar');
s.money = 1000; check(partInfo(g, 'generator').can && partInfo(g, 'generator').price === 800, 'mit Geld aufstellbar, 800 €');
check(partInfo(g, 'tbm').locked.includes('150 m') && !partInfo(g, 'tbm').can, 'Tunnelbohrmaschine erst ab 150 m');
check(/je m/.test(partInfo(g, 'band').priceTxt), 'Förderband mit Preis je Meter');
// Aufzug an der Seite
{ const a = shaftScale(3.2, 5.4); check(a.bottom > 10 && a.bottom < 12 && a.marks.length === 1 && a.marks[0].d === 10, 'bei 3,2 m reicht das Bild bis zur nächsten Schicht (10 m)');
  for (const d of [0, 9.99, 10, 149, 300, 999, 2500, 6000, 99999]) { const q = shaftScale(d, d); check(q.bottom > d && q.marks.every((m) => m.d <= q.bottom) && q.marks.every((m, i) => q.marks.every((n, k) => i === k || Math.abs(m.d - n.d) >= q.bottom * 0.13)), `Tiefe ${d} m: im Bild, Marken ohne Überlappung (${q.marks.length})`); } }
// Hier liegt noch Geld
check(potential(g).length === 0, 'neue Mine: nichts liegt herum');
s.heaps.push({ id: 1, x: 0, y: 0, z: 0, load: { lehm: 100 } }); s.conts.push({ uid: 99, id: 'eimer_klein', where: 'world', load: { erde: 10 } }); s.conts.push({ uid: 98, id: 'kohlesack', where: 'world', load: { kohle: 25 } });
s.placed.push({ t: 'lore', x: 0, y: 0, z: 0, load: { lehm: 500 } }); s.orders = [{ mat: 'lehm', kg: 50, done: 20, reward: 12, until: 9 }];
{ const p = potential(g), by = (id) => p.find((q) => q.id === id); check(by('carts') && by('heaps') && by('conts') && p[0].id === 'carts', 'Lore, Haufen und Eimer erkannt, das Wertvollste zuerst');
  check(Math.abs(by('heaps').eur - 100 * g.sellPrice('lehm')) < 0.01, 'Wert nach dem heutigen Verkaufspreis'); check(by('conts').kg === 10, 'Kohlesack zählt nicht (Brennstoff)'); check(by('order').left === 30 && by('order').eur === 12, 'offener Auftrag mit Restmenge und Bonus'); }
// Stundenkurve
{ const q = newState(2); hourTick(q); q.minute += 60; q.stats.earned = 50; q.stats.soldKg = 80; hourTick(q); check(q.hours.list.length === 1 && q.hours.list[0][0] === 50 && q.hours.list[0][1] === 80, 'eine Spielstunde: 50 € und 80 kg');
  q.minute += 180; q.stats.earned = 60; hourTick(q); check(q.hours.list.length === 4 && q.hours.list[1][0] === 10, 'übersprungene Stunden werden aufgefüllt');
  for (let i = 0; i < 200; i++) { q.day++; hourTick(q); } check(q.hours.list.length <= HOURS, 'höchstens 48 Stunden im Spielstand'); const alt = JSON.parse(JSON.stringify(newState(3))); delete alt.hours; const n = normalizeState(alt); hourTick(n); check(n.hours.list.length === 0, 'alter Spielstand ohne Kurve lädt'); }
// kg je Stunde
{ const q = new Game(newState(4), world); q.clock = 600; q.recordSale('lehm', 100, 40, true); q.recordSale('lehm', 50, 20, false); const r = q.incomeRate(); check(Math.round(r.kgPerHour) === 900 && Math.round(r.kgAuto) === 600 && Math.round(r.perHour) === 360, '150 kg in 10 Minuten = 900 kg je Stunde, davon 600 automatisch'); }
// Tasten
check(!('build' in DEFAULT_BINDINGS) && !BINDING_ORDER.includes('build') && DEFAULT_BINDINGS.inventory === 'Tab' && PAD_DEFAULT.build === 14, 'keine Taste B mehr, Tab öffnet das Tablet, Controller behält seinen Knopf');
for (const f of ['ui/i18n.js', 'data/tips.js', 'data/catalog.js']) check(!readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8').includes('{k:build}'), `${f}: kein Hinweis auf die alte Taste`);
process.exit(bad ? 1 : 0);
