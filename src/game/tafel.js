// 0.5.236: what the board next to the buyer's scale shows (pure data, no rendering): prices of everything found so far and the open orders.
import { FUNDE } from '../data/funde.js';
import { MATERIALS } from '../data/catalog.js';
const START = ['erde', 'lehm', 'feldstein'];
export const BOARD_MAX = 24; // rows (2 columns of 12); more finds: the cheapest ones make room, ordered materials always stay
export function boardData(game) {
  const s = game.s, found = s.stats.found || {}, want = new Set(s.orders.map((o) => o.mat));
  let ids = Object.keys(MATERIALS).filter((m) => MATERIALS[m].price > 0 && (START.includes(m) || found[m]));
  for (const m of want) if (!ids.includes(m)) ids.push(m);
  if (ids.length > BOARD_MAX) { const keep = new Set([...ids].sort((a, b) => (want.has(b) - want.has(a)) || MATERIALS[b].price - MATERIALS[a].price).slice(0, BOARD_MAX)); ids = ids.filter((m) => keep.has(m)); }
  return { prices: ids.map((m) => ({ mat: m, price: game.sellPrice(m), want: want.has(m) })), orders: s.orders.slice(0, 3).map((o) => ({ mat: o.mat, kg: o.kg, done: o.done, reward: game.orderPay ? game.orderPay(o.reward) : o.reward, left: o.until - s.day })), day: s.day };
}
export const boardKey = (d, lang) => lang + d.day + d.prices.map((p) => p.mat + p.price).join() + d.orders.map((o) => o.mat + o.kg + '/' + Math.floor(o.done) + '/' + o.left).join();
// what one press of E at the scale would bring
export function scaleOffer(game, near) { let kg = 0, eur = 0; for (const L of game.sellLoads(near)) for (const m in L) { kg += L[m]; eur += L[m] * game.sellPrice(m); } for (const k of game.s.hands) eur += FUNDE[k].v; return { kg, eur }; }

// what was sold, the most first: [[material, kg]…], more than four kinds end in one line ['', kg] (0.5.335)
export function matList(L, most = 4) {
  const A = Object.entries(L || {}).filter(([, kg]) => kg > 0.004).sort((a, b) => b[1] - a[1]);
  return A.length <= most ? A : [...A.slice(0, most - 1), ['', A.slice(most - 1).reduce((n, q) => n + q[1], 0)]];
}

// the night order in one line (0.5.340)
export function nightLine(N, de, name) {
  const kg = N.kg.toLocaleString(de ? 'de-DE' : 'en-US'), what = N.mats ? name(N.mats[0]) : de ? 'Material (egal welches)' : 'of any material', x = N.x === 1.5 ? (de ? 'zum 1,5-fachen Preis' : 'at 1.5 times the price') : N.x === 3 ? (de ? 'zum dreifachen Preis' : 'at three times the price') : de ? 'zum doppelten Preis' : 'at twice the price';
  return de ? `Liefere bis 6 Uhr ${kg} kg ${what} ${x}. Bonus ${N.bonus.toLocaleString('de-DE')} €.` : `Deliver ${kg} kg ${what} by 6 o’clock ${x}. Bonus ${N.bonus.toLocaleString('en-US')} €.`;
}
