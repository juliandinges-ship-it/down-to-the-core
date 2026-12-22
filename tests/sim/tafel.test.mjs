// 0.5.236: Tafel an der Waage (Preise, Aufträge) und Verkauf mit einem Druck auf E
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { MATERIALS } from '../../src/data/catalog.js';
import { boardData, boardKey, scaleOffer, BOARD_MAX } from '../../src/game/tafel.js';
const s = newState(3), g = new Game(s, { insideProperty: () => true, canBuild: () => true }); s.orders = [];
let d = boardData(g); check(d.prices.map((p) => p.mat).join() === 'erde,lehm,feldstein' && !d.orders.length, 'am Anfang: drei Preise, keine Aufträge');
check(d.prices.every((p) => p.price === g.sellPrice(p.mat)), 'die Tafel zeigt genau den Preis, der bezahlt wird');
const k0 = boardKey(d, 'de'); check(boardKey(boardData(g), 'de') === k0, 'ohne Änderung wird nicht neu gemalt'); s.day++; check(boardKey(boardData(g), 'de') !== k0, 'neuer Tag, neue Preise: neu malen');
s.orders = [{ id: 1, mat: 'erde', kg: 40, done: 10, reward: 60, until: s.day + 2 }]; d = boardData(g); check(d.orders[0].left === 2 && d.prices.find((p) => p.mat === 'erde').want, 'Auftrag mit Restzeit, gesuchter Rohstoff ist markiert');
s.stats.found = {}; for (const m of Object.keys(MATERIALS)) s.stats.found[m] = 1; d = boardData(g); check(d.prices.length === BOARD_MAX && d.prices.some((p) => p.mat === 'erde') && d.prices.some((p) => p.mat === 'kernmetall'), `viele Funde: höchstens ${BOARD_MAX} Zeilen, Gesuchtes bleibt immer stehen`);
s.carry = { erde: 5, lehm: 2 }; const o = scaleOffer(g, []), m0 = s.money, r = g.dispatch({ type: 'sell', near: [] }); check(Math.abs(o.kg - 7) < 1e-9 && r.ok && Math.abs(s.money - m0 - o.eur) < 0.011, `angezeigter Betrag = bezahlter Betrag (${o.eur.toFixed(2)} €)`);
check(boardData(g).orders[0].done === 15, 'der Auftrag auf der Tafel zählt mit'); check(scaleOffer(g, []).kg === 0 && g.dispatch({ type: 'sell', near: [] }).reason === 'nothingToSell', 'leer: nichts passiert');
done();
