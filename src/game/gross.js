// 0.5.282: big orders. Two customers ask for metal bars (deeper also gems), you take one. Everything you sell while it runs counts.
// state.big = { offers: [], job: null, next: day of the next offers, done: orders fulfilled }. Pure logic.
import { MATERIALS } from '../data/catalog.js';
export const BIG = { from: 150, small: { n: 0.6, days: 3, share: 0.35, shards: 1 }, large: { n: 1.4, days: 5, share: 0.9, shards: 3 }, value: 1.5, pause: 1, stay: 2 };
// [bar or gem, mine must be this deep, kg of a middling order, its ore: only once you have found it (not every shaft has some, 0.5.301)]
const METALS = [['eisenbarren', 0, 100], ['kupferbarren', 0, 80], ['zinkbarren', 300, 90], ['zinnbarren', 300, 80], ['bleibarren', 300, 90, 'bleierz'], ['nickelbarren', 300, 60, 'nickelerz'], ['silberbarren', 520, 70], ['goldbarren', 780, 35], ['platinbarren', 1500, 90]];
const GEMS = [['topas', 15], ['amethyst', 15], ['smaragd', 10], ['saphir', 8], ['rubin', 8], ['diamant', 5]]; // only what you have found before
export const CLIENTS = [['Schiffswerft', 'Shipyard'], ['Glockengießerei', 'Bell foundry'], ['Kabelwerk', 'Cable works'], ['Maschinenfabrik', 'Machine works'], ['Goldschmiede', 'Goldsmith'], ['Uhrenmanufaktur', 'Watchmaker'], ['Batteriefabrik', 'Battery works'], ['Edelstahlwerk', 'Stainless steel mill']];
const euroPerDay = (s) => { const E = s.earnDays || []; return E.length ? E.reduce((a, b) => a + b, 0) / E.length : (s.stats.earned || 0) / Math.max(1, s.day); };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function makeOffer(s, size) {
  const F = s.stats.found || {}, d = s.stats.maxDepth || 0, Z = BIG[size], grow = Math.min(2.5, 1 + 0.15 * (s.big.done || 0)), items = [];
  const metals = shuffle(METALS.filter((q) => d >= q[1] && (!q[3] || F[q[3]] || F[q[0]]))), want = size === 'small' ? (d < 450 ? 1 : 2) : d < 300 ? 2 : 3;
  for (const [m, , kg] of metals.slice(0, want)) items.push({ m, kg: Math.max(5, Math.round(kg * Z.n * grow * (0.85 + Math.random() * 0.3) / 5) * 5), done: 0 });
  if (size === 'large') { const g = shuffle(GEMS.filter((q) => (s.stats.found || {})[q[0]]))[0]; if (g) items.push({ m: g[0], kg: Math.max(2, Math.round(g[1] * Math.sqrt(grow))), done: 0 }); }
  const value = items.reduce((a, q) => a + q.kg * MATERIALS[q.m].price, 0);
  return { size, items, bonus: Math.round((value * BIG.value + euroPerDay(s) * Z.share) / 100) * 100 + 500, days: Z.days, shards: Z.shards, who: Math.floor(Math.random() * CLIENTS.length) };
}
// every few seconds: offers come, run out, a job that took too long ends (without a fine) → event names
export function bigTick(s) {
  const B = s.big; if (!B) return null;
  if (B.job) { if (s.day > B.job.until) { B.job = null; B.next = s.day + BIG.pause; return 'late'; } return null; }
  if (B.offers.length) { if (s.day <= B.stay) return null; B.offers = []; B.next = s.day; }
  if ((s.stats.maxDepth || 0) < BIG.from || s.day < (B.next || 0)) return null;
  B.offers = [makeOffer(s, 'small'), makeOffer(s, 'large')]; B.stay = s.day + BIG.stay; return 'offers';
}
export function takeBig(s, i) { const B = s.big, o = B.offers[i]; if (!o || B.job) return false; B.job = { ...o, until: s.day + o.days }; B.offers = []; return true; }
export function dropBig(s) { const B = s.big; if (!B.job) return false; B.job = null; B.next = s.day + BIG.pause; return true; }
// something was sold: → the finished job, else null
export function bigSale(s, m, kg) {
  const J = s.big && s.big.job; if (!J) return null; const q = J.items.find((x) => x.m === m); if (!q || q.done >= q.kg) return null;
  q.done = Math.round(Math.min(q.kg, q.done + kg) * 1000) / 1000; if (J.items.some((x) => x.done < x.kg)) return null;
  s.big.job = null; s.big.done = (s.big.done || 0) + 1; s.big.next = s.day + BIG.pause; s.stats.bigShards = (s.stats.bigShards || 0) + J.shards; return J;
}
