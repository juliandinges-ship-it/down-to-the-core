// 0.5.358 (Julian): apart from the first steps nothing is rewarded for being bought or set up, only for what it does.
// state.stats.w counts that work: kilos, metres or minutes, see the goals in data/catalog.js. Pure logic.
// keys: cart2 / cart25 (kg into the drop pit with two carts / over 25 m of track), loco, big (kg tipped), hopper, up (kg brought up), lift, winch, split, crush, motor, bars,
//       srad, loose, rock, etool, up3, silo, sift, sort, clear (taken from heaps), vacuum (kg), bore, tunnel (m), fan, strom, mast, solar, wind, batt, geo, pump (minutes); state.stats.toolKg = kg dug with each tool
export function work(s, key, n) { if (!(n > 0) || !s || !s.stats) return; const W = s.stats.w || (s.stats.w = {}); W[key] = (W[key] || 0) + n; }
export const worked = (s, key) => ((s.stats || {}).w || {})[key] || 0;
// one strike with tool t (level of its upgrades: lvl)
export function workDig(s, t, lvl, kg, hard, loosen) {
  const K = s.stats.toolKg || (s.stats.toolKg = {}); K[t.id] = (K[t.id] || 0) + kg;
  if (loosen) work(s, 'loose', kg); if (hard >= 4) work(s, 'rock', kg); if (t.power) work(s, 'etool', kg); if (lvl >= 3) work(s, 'up3', kg);
}
