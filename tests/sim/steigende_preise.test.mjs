// 0.5.254: jedes weitere Stück einer Maschine kostet 15 % mehr, Verkauf gibt das Geld zurück und senkt den Preis wieder
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { PLACEABLES, RISE, itemPrice, ownedCount } from '../../src/data/catalog.js';
const it = (id) => PLACEABLES.find((p) => p.id === id);
const s = newState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 1 });
let X = 0; const buy = (id) => g.dispatch({ type: 'place', item: id, x: X -= 9, y: 0, z: 20, yaw: 0 }), P = (id) => itemPrice(s, it(id));
const sell = (id) => { const i = s.placed.findIndex((p) => p.t === id && !p.fixed); return i < 0 ? { ok: false } : g.dispatch({ type: 'unplace', index: i }); };
s.money = 100000; const paid = []; for (let i = 0; i < 4; i++) { const m = s.money; buy('windrad'); paid.push(m - s.money); }
check(paid.join() === '8000,9200,10580,12170', 'Windräder kosten beim Aufstellen ' + paid.join(', ') + ' €');
check(ownedCount(s, 'windrad') === 4 && P('windrad') === 13990, 'nächstes ' + P('windrad') + ' €');
const m4 = s.money; check(sell('windrad').money === 12170 && s.money === m4 + 12170 && P('windrad') === 12170, 'abgebaut: 12.170 € zurück, Preis eine Stufe tiefer');
while (sell('windrad').ok); check(s.money === 100000 && P('windrad') === 8000, 'alles abgebaut: genau das ganze Geld zurück, Startpreis');
for (const id of RISE.ids) { check(!!it(id), id + ' gibt es im Katalog'); if (it(id).needs) continue; s.money = 1e12; if (it(id).requires) s.gear.push(it(id).requires); let n = 0; for (let i = 0; i < 12; i++) if (buy(id).ok) n++; while (sell(id).ok); check(n > 0 && Math.abs(s.money - 1e12) < 0.01, id + ': auf- und abbauen bringt weder Gewinn noch Verlust (' + n + '×)'); }
s.money = 1000; const b0 = P('band'); buy('band'); buy('band'); check(P('band') === b0 && P('verteiler') === 40 && s.money === 840, 'Band und Verteiler behalten ihren Preis');
s.placed.push({ t: 'generator', x: 90, y: 0, z: 0, fixed: true }); check(ownedCount(s, 'generator') === 0, 'fest eingebaute Teile zählen nicht'); check(s.stats.earned === 0, 'Abbauen zählt nicht als Einnahme');
done();
