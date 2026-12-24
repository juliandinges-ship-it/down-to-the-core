// 0.5.283: own best times. The clock runs only while you play (not in menus). Pure logic, the list itself lives in core/bestzeiten.js.
// state.run = { t: seconds played, k: borders passed, split: { depth: seconds }, est: 1 = older save, time worked out from its days, bad: 'dev' = test keys used }
import { REGIONS } from '../data/catalog.js';
export const BORDERS = REGIONS.slice(0, -1).map((r) => r.to); // 10 m … 2,600 m; the finish is the sold core metal
export const TOP = 10;
export const newRun = () => ({ t: 0, k: 0, split: {}, est: 0, bad: null });
const passed = (d) => BORDERS.filter((b) => d >= b).length;
// an older save: every game day is half an hour of play, so its time can be worked out
export function firstRun(s, daySec, dayMin = 1440, from = 480) {
  const t = Math.max(0, (((s.day || 1) - 1) * dayMin + (s.minute || from) - from) / dayMin * daySec), k = passed((s.stats && s.stats.maxDepth) || 0);
  s.run = { ...newRun(), t: Math.round(t), k, est: t > 60 || k ? 1 : 0 };
}
export function runTick(s, dt, emit) {
  const R = s.run; if (!R || s.won) return; R.t += dt;
  while (R.k < BORDERS.length && (s.stats.maxDepth || 0) >= BORDERS[R.k]) { const d = BORDERS[R.k++]; R.split[d] = Math.round(R.t); emit({ type: 'split', d, t: Math.round(R.t) }); }
}
export const withBonus = (s) => Object.values((s.meta && s.meta.perks) || {}).some((n) => n > 0);
export const catOf = (s) => (withBonus(s) ? 'bonus' : 'frei');
// ---- the list: { frei: { times: [entry], split: { depth: seconds } }, bonus: {…} } ----
export const emptyBest = () => ({ frei: { times: [], split: {} }, bonus: { times: [], split: {} } });
export function cleanBest(B) { const E = emptyBest(); for (const c in E) { const q = B && B[c]; if (q && Array.isArray(q.times)) E[c].times = q.times.filter((x) => x && x.t > 0).slice(0, TOP); if (q && q.split) for (const d of BORDERS) if (q.split[d] > 0) E[c].split[d] = q.split[d]; } return E; }
// → seconds ahead (−) or behind (+) the old best, null: first time here
export function addSplit(B, s, d, t) { if (s.run.bad || s.run.est) return null; const q = B[catOf(s)].split, old = q[d]; if (!old || t < old) q[d] = t; return old ? t - old : null; }
// → { entry, rank } or null when the run does not count
export function addTime(B, s, date) {
  if (s.run.bad) return null; const L = B[catOf(s)].times, entry = { id: `${s.seed}-${Math.round(s.run.t)}`, t: Math.round(s.run.t), name: s.name, day: s.day, date, run: (s.meta && s.meta.runs) || 1, cond: [...((s.meta && s.meta.cond) || [])], est: s.run.est ? 1 : 0 };
  if (!L.some((x) => x.id === entry.id)) { L.push(entry); L.sort((a, b) => a.t - b.t); } const rank = L.findIndex((x) => x.id === entry.id) + 1; L.length = Math.min(L.length, TOP);
  return { entry, rank: rank <= TOP ? rank : 0 };
}
export const dropTime = (B, id) => { for (const c in B) B[c].times = B[c].times.filter((x) => x.id !== id); };
export function hms(t, sec = true) { const a = Math.max(0, Math.floor(t)), h = Math.floor(a / 3600), m = Math.floor(a / 60) % 60, p = (v) => String(v).padStart(2, '0'); return sec ? `${h}:${p(m)}:${p(a % 60)}` : `${h}:${p(m)}`; }
export const diffText = (v) => (v < 0 ? '−' : '+') + (Math.abs(v) >= 3600 ? hms(Math.abs(v)) : `${Math.floor(Math.abs(v) / 60)}:${String(Math.abs(v) % 60).padStart(2, '0')}`);
// what the board beside the shop shows
export function timesBoard(s, B) {
  const c = catOf(s), R = s.run; return { c, t: Math.floor(R.t / 60) * 60, bad: R.bad, est: R.est, won: !!s.won, rows: BORDERS.map((d, i) => ({ d, now: R.split[d] || null, best: B[c].split[d] || null, here: i === R.k })), frei: B.frei.times.slice(0, 5), bonus: B.bonus.times.slice(0, 5) };
}
