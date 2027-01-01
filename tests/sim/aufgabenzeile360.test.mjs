// 0.5.360: Aufgabenkasten links: eine Zeile je Aufgabe, immer mit Balken
import { check, done } from './_helpers.mjs';
import { boxRow } from '../../src/game/aufgabenzeile.js';
import { GOALS } from '../../src/data/catalog.js';
import { newState } from '../../src/game/game.js';
const q = { name: 'Erste Fuhren' }, r = boxRow(q, [120.9, 300, 'kg']);
check(r.head === 'Erste Fuhren' && r.side === '120 / 300 kg' && Math.abs(r.part - 0.403) < 1e-3, 'Stand und Balken, abgerundet');
check(boxRow(q, [0, 20000, 'kg']).side === '0 / 20.000 kg' && boxRow(q, [0, 20000, 'kg'], false).side === '0 / 20,000 kg' && boxRow(q, [7.26, 30, 'm']).side === '7,2 / 30 m' && boxRow(q, [9, 5, '']).side === '5 / 5', 'Deutsch, Englisch, Meter, nie über 100 %');
check(boxRow(q, null).part === 0 && boxRow(q, null).side === 'offen' && boxRow({ ...q, done: true }, null).head === '✓ Erste Fuhren' && boxRow({ ...q, done: true }, null).part === 1, 'ohne Zähler: leerer Balken; fertig: Haken und voller Balken');
const s = newState(1); check(GOALS.every((g) => { const b = boxRow({ name: g.n.de }, g.prog ? g.prog(s) : null); return b.row && b.part >= 0 && b.part <= 1 && b.head.length + b.side.length <= 42; }), 'jede Aufgabe des Spiels passt in eine Zeile');
done();
