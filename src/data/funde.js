// Things people lost or threw away, lying in the soil (Julian, 01.01.2027). Digging by hand leaves them on the ground, they are carried in your
// hands (coins are money at once) and sold at the scale for a fixed price each, never by the kilo. Numbers and prices only, see game/funde.js.
const n = (de, en) => ({ de, en });
export const FUNDE = {
  cent: { v: 0.05, coin: 1, w: 30, name: n('Münze (5 Cent)', 'Coin (5 cents)') },
  mess: { v: 0.5, coin: 1, w: 15, name: n('Münze (50 Cent)', 'Coin (50 cents)') },
  euro: { v: 1, coin: 1, w: 8, name: n('Münze (1 Euro)', 'Coin (1 euro)') },
  flasche: { v: 0.08, w: 20, name: n('Braune Pfandflasche', 'Brown returnable bottle') },
  flascheG: { v: 0.15, w: 15, name: n('Grüne Pfandflasche', 'Green returnable bottle') },
  dose: { v: 0.25, w: 12, name: n('Pfanddose', 'Returnable can') },
  schluessel: { v: 0.5, deep: 1, w: 35, name: n('Alter Schlüssel', 'Old key') },
  schraubenschluessel: { v: 1, deep: 1, w: 28, name: n('Rostiger Schraubenschlüssel', 'Rusty wrench') },
  hammer: { v: 1.5, deep: 1, w: 22, name: n('Alter Hammer', 'Old hammer') },
  axt: { v: 2, deep: 1, w: 15, name: n('Axtkopf', 'Axe head') },
  hufeisen: { v: 25, from: 5, to: 20, p: 0.0018, name: n('Hufeisen', 'Horseshoe') },
  silber: { v: 80, coin: 1, from: 3, to: 20, p: 0.0007, name: n('Silbermünze', 'Silver coin') },
};
// base: chance of one strike with 0.4 kg in the top metre; more kg per strike find more, but not in proportion. bands: [down to m, factor]
export const FUND = { base: 0.05, kg: 0.4, pow: 0.27, bands: [[1, 1], [3, 0.5], [5, 0.25]], max: 60, reach: 1.1, hands: 4, first: [0.8, 5] };
