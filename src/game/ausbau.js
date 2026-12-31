// 0.5.280: the boring machine has to be extended for every new layer. At each border it stands still until the extension
// is fitted (metal bars) and the mine keeps up: running pumps and fans, a level in the layer it leaves. Pure logic.
// state.bore = { stage: number of extensions fitted (for all machines), stock: { bars already delivered for the next one } }
export const UNLOCK_DEPTH = 150; // the mine must be this deep before the machine can be bought
export const STAGES = [
  { at: 150, de: 'Stützringe', en: 'Support rings', bars: { eisenbarren: 40 } },
  { at: 250, de: 'Wasserdichtung', en: 'Water seals', bars: { kupferbarren: 100 }, pumps: 1, sole: 200 },
  { at: 450, de: 'Verstärkter Antrieb', en: 'Stronger drive', bars: { eisenbarren: 200, zinkbarren: 150 }, pumps: 1, fans: 1, sole: 350 },
  { at: 700, de: 'Hochstromleitung', en: 'High-current line', bars: { silberbarren: 200, zinnbarren: 150 }, pumps: 1, fans: 1, sole: 550 },
  { at: 1000, de: 'Kühlkreislauf', en: 'Cooling circuit', bars: { goldbarren: 80, kupferbarren: 200, eisenbarren: 150 }, pumps: 1, fans: 1, sole: 850 },
  { at: 1400, de: 'Hitzeschild', en: 'Heat shield', bars: { silberbarren: 250, zinkbarren: 250, goldbarren: 40 }, pumps: 1, fans: 2, sole: 1200 },
  { at: 2000, de: 'Druckmantel', en: 'Pressure shell', bars: { platinbarren: 500, zinnbarren: 150, goldbarren: 50 }, pumps: 2, fans: 2, sole: 1700 },
  { at: 2600, de: 'Kernpanzer', en: 'Core armour', bars: { platinbarren: 600, goldbarren: 60, zinnbarren: 100, eisenbarren: 100 }, pumps: 2, fans: 2, sole: 2300 },
];
// where the ore for a bar is found (shown in the menu)
export const BAR_FROM = { eisenbarren: '5–35 m, 250–450 m', kupferbarren: '35–80 m, 150–250 m', zinkbarren: '250–450 m', zinnbarren: '250–450 m', silberbarren: '450–700 m', goldbarren: '700–1.000 m', platinbarren: '1.400–2.000 m', bleibarren: '250–450 m', nickelbarren: '250–450 m' };
export const nextStage = (s) => STAGES[s.bore ? s.bore.stage : 0] || null;
export const barsLeft = (s) => { const S = nextStage(s), out = {}; if (S) for (const m in S.bars) { const r = Math.round((S.bars[m] - (s.bore.stock[m] || 0)) * 1000) / 1000; if (r > 0.001) out[m] = r; } return out; };
const running = (s, t) => s.placed.filter((p) => p.t === t && p.pw).length;
// everything the border needs: [{ k, ok, have, need, m? }]
export function stageNeeds(s, sh, S) {
  const i = STAGES.indexOf(S), fitted = s.bore.stage > i, out = [];
  for (const m in S.bars) { const have = fitted ? S.bars[m] : s.bore.stage === i ? Math.min(S.bars[m], s.bore.stock[m] || 0) : 0; out.push({ k: 'bars', m, have, need: S.bars[m], ok: have >= S.bars[m] - 0.001 }); }
  if (S.pumps) { const n = running(s, 'pumpe'); out.push({ k: 'pumps', have: n, need: S.pumps, ok: n >= S.pumps }); }
  if (S.fans) { const n = running(s, 'luefter'); out.push({ k: 'fans', have: n, need: S.fans, ok: n >= S.fans }); }
  if (S.sole) { const ok = !!sh && sh.soles.includes(S.sole); out.push({ k: 'sole', have: ok ? 1 : 0, need: S.sole, ok }); }
  return out;
}
// the border the machine stands at (or null); a border already crossed never stops it again
export function borderAt(s, depth) {
  const n = nextStage(s); if (n && depth >= n.at - 0.01) return n;
  return STAGES.find((S) => depth >= S.at - 0.01 && depth < S.at + 0.29) || // (it bores in steps of 0.3 m)
    null;
}
export const stageStops = (s, sh, depth) => { const S = borderAt(s, depth); return !!S && stageNeeds(s, sh, S).some((q) => !q.ok); };
// saves from before: whatever a shaft has already passed counts as fitted
export function firstBore(s) {
  let d = 0; for (const sh of s.shafts || []) d = Math.max(d, sh.top - sh.bottom); for (const p of s.placed || []) if (p.t === 'tbm') d = Math.max(d, (p.oy ?? p.y) - p.y);
  s.bore = { stage: STAGES.filter((S) => d > S.at + 0.3).length, stock: {} };
}

// ---- wear of the boring head (0.5.281): one repair in every layer below 150 m, sometimes a second one ----
// p.srv = { k: layer, from, at: depth where the head is used up (null: it lasts to the next layer), n: repairs done in this layer }, p.fix = bars delivered
export const WEAR = { slow: 0.3, slowMul: 0.5, early: 0.7, end: 3000, minRest: 25 };
export const RISK = { early: 0.08, slow: 0.18, dead: 0.35 }; // chance of a second repair: looked after in time, only when it was slow, or run until it stood still
export const FIX = [ // one metal near the surface, more of them further down
  { eisenbarren: 30 }, { eisenbarren: 40, kupferbarren: 25 }, { eisenbarren: 50, zinkbarren: 40 }, { eisenbarren: 60, silberbarren: 40 },
  { zinkbarren: 60, silberbarren: 50, goldbarren: 15 }, { eisenbarren: 60, silberbarren: 60, goldbarren: 20 }, { zinnbarren: 60, goldbarren: 25, platinbarren: 80 }, { eisenbarren: 80, silberbarren: 50, goldbarren: 30, platinbarren: 120 },
];
const layerOf = (d) => { let k = -1; while (k + 1 < STAGES.length && d >= STAGES[k + 1].at - 0.01) k++; return k; };
const layerEnd = (k) => (STAGES[k + 1] ? STAGES[k + 1].at : WEAR.end);
// hold > 1: the skill makes the head last longer (0.5.353); used up only behind the layer = it lasts
const pick = (from, end, a, b, hold = 1) => { if (end - from < WEAR.minRest) return null; const at = Math.round((from + (end - from) * (a + (b - a) * Math.random()) * hold) * 10) / 10; return at >= end ? null : at; };
// nickel steel (0.5.301, voluntary): 50 kg of nickel bars added to a repair → no second damage in this layer, no repair in the next one. p.ni = last layer it holds
export const NICKEL = { m: 'nickelbarren', kg: 50 };
export const nickelIn = (p) => (p.fix || {})[NICKEL.m] || 0;
export const nickelLeft = (p) => { const r = Math.round((NICKEL.kg - nickelIn(p)) * 1000) / 1000; return r > 0.001 ? { [NICKEL.m]: r } : {}; };
export const nickelTo = (p) => (p.ni === undefined ? 0 : p.ni >= STAGES.length - 1 ? Infinity : layerEnd(p.ni)); // down to this depth the head lasts
export function wearIn(p, d) { // a new layer: decide where the head will be used up
  const k = layerOf(d); if (k < 0) { p.srv = null; return; }
  if (!p.srv || p.srv.k !== k) { if (p.ni !== undefined && p.ni < k) delete p.ni; p.srv = { k, from: d, at: p.ni !== undefined ? null : pick(d, layerEnd(k), 0.45, 0.75, p.hold), n: 0 }; p.fix = nickelIn(p) ? { [NICKEL.m]: nickelIn(p) } : {}; }
}
export function headLeft(p, d) { // 1 = new, 0 = used up
  const w = p.srv; if (!w) return 1;
  return Math.max(0, w.at === null ? 1 - 0.5 * (d - w.from) / Math.max(1, layerEnd(w.k) - w.from) : 1 - (d - w.from) / Math.max(0.1, w.at - w.from));
}
export const fixBars = (p) => { const w = p.srv, out = {}; if (w && w.at !== null) for (const m in FIX[w.k]) out[m] = w.n ? Math.ceil(FIX[w.k][m] / 2) : FIX[w.k][m]; return out; }; // the second one costs half
export const canFix = (p, d) => !!p.srv && p.srv.at !== null && headLeft(p, d) <= WEAR.early;
export const fixLeft = (p) => { const n = fixBars(p), out = {}; for (const m in n) { const r = Math.round((n[m] - ((p.fix || {})[m] || 0)) * 1000) / 1000; if (r > 0.001) out[m] = r; } return out; };
export const fixRisk = (p, d) => { const c = headLeft(p, d); return p.srv && p.srv.n ? 0 : c <= 0.001 ? RISK.dead : c < WEAR.slow ? RISK.slow : RISK.early; };
export function repair(p, d) { // → true when a second repair will be due in this layer
  const w = p.srv, ni = nickelIn(p) >= NICKEL.kg - 0.001, again = !ni && Math.random() < fixRisk(p, d);
  if (ni) p.ni = w.k + 1;
  w.n++; w.from = d; w.at = again ? pick(d, layerEnd(w.k), 0.4, 0.8, p.hold) : null; p.fix = {};
  return w.at !== null;
}
