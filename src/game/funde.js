// Finds that stay on the ground (see data/funde.js): what a strike uncovers, where it comes to rest, what is within reach. Pure logic.
import { FUNDE, FUND } from '../data/funde.js';
import { restSpot } from './steine.js';
const more = (kg) => Math.pow(Math.max(0, kg) / FUND.kg, FUND.pow);
const band = (depth) => (FUND.bands.find((b) => depth <= b[0]) || [0, 0])[1];
// chance of a find with one strike of that many kg (luck = the skill, 0.3 = 30 % more)
export const fundChance = (kg, depth = 0, luck = 0) => FUND.base * more(kg) * band(depth) * (1 + luck);
export function fundRoll(kg, depth, luck = 0, rnd = Math.random) {
  for (const id of ['silber', 'hufeisen']) { const f = FUNDE[id]; if (depth >= f.from && depth <= f.to && rnd() < f.p * more(kg) * (1 + luck)) return id; }
  if (rnd() >= fundChance(kg, depth, luck)) return null;
  const L = Object.keys(FUNDE).filter((id) => FUNDE[id].w && !FUNDE[id].deep === depth <= 1); let x = rnd() * L.reduce((a, id) => a + FUNDE[id].w, 0);
  for (const id of L) if ((x -= FUNDE[id].w) < 0) return id;
  return L[L.length - 1];
}
export function layFind(s, k, at, floorY, rnd = Math.random) {
  const p = restSpot(at, floorY, rnd); if (!p) return null;
  if (s.finds.length >= FUND.max) { const low = s.finds.reduce((a, q) => (FUNDE[q.k].v < FUNDE[a.k].v ? q : a)); s.finds = s.finds.filter((q) => q !== low); }   // the cheapest one makes room
  s.nextFind = (s.nextFind || 0) + 1; const q = { id: s.nextFind, k, ...p }; s.finds.push(q); return q;
}
// what you would pick up at that spot with so many free places: all coins, the rest as far as your hands hold it
export function findsFor(list, free) { let n = free; const got = list.filter((q) => FUNDE[q.k].coin || n-- > 0); return { got, rest: list.length - got.length }; }
