// 0.5.254: jedes weitere Stück einer Maschine kostet 15 % mehr, Verkauf gibt das Geld zurück und senkt den Preis wieder
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { PLACEABLES, RISE, itemPrice, sellBack, ownedCount } from '../../src/data/catalog.js';
const it = (id) => PLACEABLES.find((p) => p.id === id);
const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1 });
const buy = (id) => g.dispatch({ type: 'buyItem', id }), sell = (id) => g.dispatch({ type: 'sellItem', id }), P = (id) => itemPrice(s, it(id));
s.money = 100000; const paid = []; for (let i = 0; i < 4; i++) { const m = s.money; buy('windrad'); paid.push(m - s.money); }
check(paid.join() === '8000,9200,10580,12170', 'Windräder kosten ' + paid.join(', ') + ' €');
const m4 = s.money; for (let i = 0; i < 3; i++) check(g.dispatch({ type: 'place', item: 'windrad', x: i * 9, y: 0, z: 20, yaw: 0 }).ok, 'aufgestellt ' + (i + 1));
check(ownedCount(s, 'windrad') === 4 && P('windrad') === 13990, 'aufgestellte zählen mit (nächstes ' + P('windrad') + ' €)');
check(sell('windrad').ok && s.money === m4 + 12170 && P('windrad') === 12170, 'verkauft: 12.170 € zurück, Preis wieder eine Stufe tiefer');
check(sell('windrad').reason === 'invalid' && ownedCount(s, 'windrad') === 3, 'aufgestellte lassen sich nicht direkt verkaufen');
const p5 = P('windrad'); g.dispatch({ type: 'unplace', index: s.placed.findIndex((p) => p.t === 'windrad') }); check(P('windrad') === p5, 'abbauen ändert den Preis nicht');
while (s.placed.some((p) => p.t === 'windrad')) g.dispatch({ type: 'unplace', index: s.placed.findIndex((p) => p.t === 'windrad') });
while (sell('windrad').ok); check(s.money === 100000 && P('windrad') === 8000, 'alles verkauft: genau das ganze Geld zurück, Startpreis');
for (const id of RISE.ids) { check(!!it(id), id + ' gibt es im Katalog'); s.money = 1e12; for (let i = 0; i < 12; i++) { if (it(id).requires) s.gear.push(it(id).requires); buy(id); } while (sell(id).ok); check(Math.abs(s.money - 1e12) < 0.01, id + ': kaufen und verkaufen bringt weder Gewinn noch Verlust'); }
s.money = 1000; const b0 = P('band'); buy('band'); buy('band'); check(P('band') === b0 && P('verteiler') === 40 && sell('band').reason === 'invalid', 'Band und Verteiler behalten ihren Preis');
s.placed.push({ t: 'generator', x: 90, y: 0, z: 0, fixed: true }); check(ownedCount(s, 'generator') === 0, 'fest eingebaute Teile zählen nicht'); check(s.stats.earned === 0, 'Verkauf zählt nicht als Einnahme');
done();
