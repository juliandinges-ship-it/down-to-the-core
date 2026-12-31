// "Money is still lying here" (0.5.350): what the mine has already dug but not sold, worked out from the real loads. Pure logic, shown in the tablet.
import { MATERIALS } from '../data/catalog.js';
const worthOf = (game, L) => { let kg = 0, eur = 0; for (const m in L || {}) if (MATERIALS[m] && L[m] > 0) { kg += L[m]; eur += L[m] * game.sellPrice(m); } return { kg, eur }; };
// -> [{ id, kg, eur, n }], dearest first; orders carry { mat, left, eur } with eur = the bonus on top
export function potential(game) {
  const s = game.s, out = [], sum = (id, loads) => { let kg = 0, eur = 0, n = 0; for (const L of loads) { const w = worthOf(game, L); if (w.kg > 0.05) { kg += w.kg; eur += w.eur; n++; } } if (n && eur >= 0.01) out.push({ id, kg, eur, n }); };
  sum('heaps', (s.heaps || []).map((h) => h.load));
  sum('conts', (s.conts || []).filter((c) => c.where === 'world' && c.id !== 'kohlesack').map((c) => c.load));
  sum('carts', s.placed.filter((p) => p.t === 'lore' || p.t === 'lore_gross').map((p) => p.load));
  sum('silos', s.placed.filter((p) => p.t === 'lager' || (p.t === 'trichter' && p.shut)).map((p) => p.load));
  out.sort((a, b) => b.eur - a.eur);
  for (const o of s.orders || []) if (o.done < o.kg) out.push({ id: 'order', mat: o.mat, left: o.kg - o.done, eur: game.orderPay(o.reward) });
  return out;
}
// what was earned and sold in each of the last 48 hours of the game: s.hours = { h, e, k, list: [[euro, kg], …] }
export const HOURS = 48;
export function hourTick(s) {
  const h = s.day * 24 + Math.floor(s.minute / 60), e = s.stats.earned || 0, k = s.stats.soldKg || 0, H = s.hours;
  if (!H || h < H.h) { s.hours = { h, e, k, list: H ? H.list : [] }; return; }
  if (h === H.h) return;
  H.list.push([Math.round((e - H.e) * 100) / 100, Math.round((k - H.k) * 10) / 10]);
  for (let i = H.h + 1; i < h && i < H.h + HOURS; i++) H.list.push([0, 0]);
  if (H.list.length > HOURS) H.list = H.list.slice(-HOURS);
  H.h = h; H.e = e; H.k = k;
}
