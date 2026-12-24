// 0.5.277: Tasten und Angaben zum Gerät getrennt
import { check, done } from './_helpers.mjs';
import { splitPrompt, fillOf } from '../../src/ui/anzeige.js';
const L = splitPrompt([['E', 'Lore schieben'], ['Q', 'Lore kippen'], ['ℹ', 'Lore: 320 kg / 500 kg']]);
check(L.keys.map((k) => k[0]).join('') === 'EQ' && L.cards.length === 1 && L.cards[0].name === 'Lore' && L.cards[0].lines[0].fill === 0.64, 'Lore: links nur Tasten, rechts Name und Füllstand');
const T = splitPrompt([['E', 'Schieber öffnen'], ['ℹ', 'Trichter: 500 kg / 500 kg · Schieber zu · ⚠ voll · ⚡ kein Strom'], ['X', 'Trichter aufheben']]);
check(T.keys.length === 2 && T.cards[0].lines.map((l) => (l.warn ? '!' : '') + l.t).join('|') === '500 kg / 500 kg|Schieber zu|!voll|!kein Strom', 'Warnungen sind gekennzeichnet');
const G = splitPrompt([['E', 'Einstellen', 'Teiler: 50/50 · ⚠ kein Ausgang'], ['⚠', 'Förderband: staut sich'], ['⚡', 'Generator: Kohle 12,5 kg / 50 kg'], ['ℹ', 'Netz: 5 / 15 kW']]);
check(G.keys.length === 1 && G.cards.map((c) => c.name).join() === 'Teiler,Förderband,Generator,Netz' && G.cards[1].lines[0].warn && G.cards[2].lines[0].fill === 0.25 && G.cards[3].lines[0].fill === null, 'Angaben hinter „Einstellen“, Band nur mit Warnung, Generator mit Balken');
check(fillOf('1.250 kg / 5.000 kg') === 0.25 && fillOf('1,250 kg / 5,000 kg') === 0.25 && fillOf('2.5 / 5 kg') === 0.5 && fillOf('12 / 40 m') === null, 'Zahlen deutsch und englisch');
const N = splitPrompt([['!', 'Der Schacht ist zu tief: mehr Seil nötig'], null]); check(N.cards[0].lines[0].warn && N.keys.length === 0 && splitPrompt(null).cards.length === 0, 'reine Warnung, leere Liste');
done();
