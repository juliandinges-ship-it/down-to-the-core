// 0.5.340 (Julian): every night at 22 o'clock a customer needs something by 6. Each kilo of it pays more at once, all of it brings a bonus on top.
// Voluntary, no fine. state.night = { kind, mats | null (= everything), kg, done, x (times the price), bonus, extra (what it paid so far) } or null. Pure logic.
import { TOOLS } from '../data/catalog.js';
export const NIGHT = { from: 22 * 60, to: 6 * 60, minSold: 100 };
const round = (v, n) => Math.round(v / n) * n, step = (kg) => (kg < 100 ? 5 : kg < 1000 ? 50 : kg < 10000 ? 100 : 1000);
const best = (s, m) => Math.max(0, (s.matNow || {})[m] || 0, ...(s.matDays || []).map((q) => q[m] || 0));   // kg of a good day
const perDay = (s) => { const L = s.soldDays || []; return L.length ? L.reduce((a, b) => a + b, 0) / L.length : s.stats.soldKg || 0; };
const canLoosen = (s) => (s.tools || []).some((id) => (TOOLS.find((t) => t.id === id) || { hard: 0 }).hard >= 3);
// the night is a third of a day: about what you can bring in that time, and always at least the small job
export const KINDS = [
  { id: 'erde', mats: ['erde'], x: 2, ok: () => true, kg: (s) => Math.max(300, best(s, 'erde') * 0.4) },
  { id: 'steine', mats: ['feldstein'], x: 3, ok: (s) => (s.stats.stoneKg || 0) > 0 || best(s, 'feldstein') > 0, kg: (s) => Math.max(canLoosen(s) ? 80 : 40, best(s, 'feldstein') * 0.5) },
  { id: 'lehm', mats: ['lehm'], x: 2, ok: (s) => !!(s.stats.found || {}).lehm, kg: (s) => Math.max(200, best(s, 'lehm') * 0.4) },
  { id: 'gross', mats: null, x: 1.5, ok: (s) => (s.placed || []).some((p) => p.t === 'lore') || !!s.stats.beltPit, kg: (s) => Math.max(1500, perDay(s) * 0.45) },
];
export function startNight(s, price, rnd = Math.random) {
  if (s.night || (s.stats.soldKg || 0) < NIGHT.minSold) return null;
  let L = KINDS.filter((k) => k.ok(s)); if (!s.nights) L = [KINDS[0]]; else if (L.length > 1) L = L.filter((k) => k.id !== s.nightLast);
  if (perDay(s) > 20000) { const G = L.filter((k) => k.id === 'gross'); if (G.length || s.nightLast === 'gross') L = [KINDS[3]]; }   // (a big mine: 300 kg would be over in seconds)
  const k = L[Math.min(L.length - 1, Math.floor(rnd() * L.length))], raw = k.kg(s), kg = round(raw, step(raw)), each = k.mats ? price(k.mats[0]) : (s.stats.earned || 0) / Math.max(1, s.stats.soldKg || 1);
  s.night = { kind: k.id, mats: k.mats, kg, done: 0, x: k.x, bonus: Math.max(20, round(kg * each * 0.3, kg * each > 1000 ? 100 : 5)), extra: 0 }; s.nights = (s.nights || 0) + 1; s.nightLast = k.id; return s.night;
}
// kg of m were sold for `euro`: → { pay (extra money, whole cents), finished } or null
export function nightSale(s, m, kg, euro, pay = (v) => v) {
  const N = s.night; if (!N || N.done >= N.kg || !(kg > 0) || (N.mats && !N.mats.includes(m))) return null;
  const take = Math.min(kg, N.kg - N.done), was = Math.round(N.extra * 100); N.done = Math.round((N.done + take) * 1000) / 1000; N.extra += euro * take / kg * (N.x - 1);
  const finished = N.done >= N.kg - 0.001; if (finished) N.done = N.kg; return { pay: (Math.round(N.extra * 100) - was) / 100 + (finished ? pay(N.bonus) : 0), finished };
}
export function endNight(s) { const N = s.night; s.night = null; return N; }
