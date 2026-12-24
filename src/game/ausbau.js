// 0.5.280: the boring machine has to be extended for every new layer. At each border it stands still until the extension
// is fitted (metal bars) and the mine keeps up: running pumps and fans, a level in the layer it leaves. Pure logic.
// state.bore = { stage: number of extensions fitted (for all machines), stock: { bars already delivered for the next one } }
export const UNLOCK_DEPTH = 150; // the mine must be this deep before the machine can be bought
export const STAGES = [
  { at: 150, de: 'Stützringe', en: 'Support rings', bars: { eisenbarren: 40 } },
  { at: 250, de: 'Wasserdichtung', en: 'Water seals', bars: { kupferbarren: 150 }, pumps: 1, sole: 200 },
  { at: 450, de: 'Verstärkter Antrieb', en: 'Stronger drive', bars: { eisenbarren: 400, zinkbarren: 200 }, pumps: 1, fans: 1, sole: 350 },
  { at: 700, de: 'Hochstromleitung', en: 'High-current line', bars: { silberbarren: 300, zinnbarren: 250 }, pumps: 1, fans: 1, sole: 550 },
  { at: 1000, de: 'Kühlkreislauf', en: 'Cooling circuit', bars: { goldbarren: 120, kupferbarren: 300 }, pumps: 1, fans: 1, sole: 850 },
  { at: 1400, de: 'Hitzeschild', en: 'Heat shield', bars: { silberbarren: 500, zinkbarren: 500 }, pumps: 1, fans: 2, sole: 1200 },
  { at: 2000, de: 'Druckmantel', en: 'Pressure shell', bars: { platinbarren: 800 }, pumps: 2, fans: 2, sole: 1700 },
  { at: 2600, de: 'Kernpanzer', en: 'Core armour', bars: { platinbarren: 1000, goldbarren: 200 }, pumps: 2, fans: 2, sole: 2300 },
];
// where the ore for a bar is found (shown in the menu)
export const BAR_FROM = { eisenbarren: '5–35 m, 250–450 m', kupferbarren: '35–80 m, 150–250 m', zinkbarren: '250–450 m', zinnbarren: '250–450 m', silberbarren: '450–700 m', goldbarren: '700–1.000 m', platinbarren: '1.400–2.000 m' };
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
