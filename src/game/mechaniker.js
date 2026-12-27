// 0.5.282: the mechanic. Paid by the day, repairs the heads of all boring machines in time – with bars from your pallets and silos.
import { pallets, inPallets, takeBars } from './palette.js';
import { headLeft, canFix, fixLeft, repair, nickelLeft, nickelTo, NICKEL } from './ausbau.js';
export const MECH = { wage: 10000, at: 0.6, time: 45 }; // € a day, starts at this condition, seconds of work
const r3 = (v) => Math.round(v * 1000) / 1000;
export function siloHas(s, need) { const miss = {}; for (const m in need) { let n = 0; for (const p of s.placed) if (p.t === 'lager' && p.load) n += p.load[m] || 0; n += inPallets(pallets(s), m); if (n < need[m] - 0.001) miss[m] = r3(need[m] - n); } return miss; }
export function takeOut(s, want) { const got = takeBars(s, pallets(s), want), need = {}; for (const m in want) need[m] = want[m] - (got[m] || 0);   // pallets first
  for (const m in need) { let n = need[m]; for (const p of s.placed) { if (n <= 0.0005) break; if (p.t !== 'lager' || !p.load || !p.load[m]) continue; const a = Math.min(n, p.load[m]); p.load[m] = r3(p.load[m] - a); if (p.load[m] <= 0.001) delete p.load[m]; n -= a; } } }
export function mechTick(s, dt, emit) {
  if (!s.mech) return;
  for (const p of s.placed) {
    if (p.t !== 'tbm' || !p.srv) continue;
    const d = (p.oy ?? p.y) - p.y; if (!canFix(p, d) || headLeft(p, d) > MECH.at) { p.mt = 0; p.mMiss = 0; continue; }
    const need = fixLeft(p), miss = siloHas(s, need);
    if (Object.keys(miss).length) { p.mt = 0; if (!p.mMiss) { p.mMiss = 1; emit({ type: 'mechMiss', miss }); } continue; }
    p.mMiss = 0; p.mt = (p.mt || 0) + dt; if (p.mt < MECH.time) continue;
    takeOut(s, need); const nl = nickelLeft(p); if (Object.keys(nl).length && !Object.keys(siloHas(s, nl)).length) { takeOut(s, nl); (p.fix || (p.fix = {}))[NICKEL.m] = NICKEL.kg; } // nickel at hand goes into it (0.5.301)
    p.mt = 0; const again = repair(p, d); p.wornTold = false; emit({ type: 'boreFixed', again, at: p.srv.at, mech: true, ni: p.ni !== undefined, to: nickelTo(p) });
  }
}
export function mechPay(s, emit) { if (!s.mech) return; if (s.money < MECH.wage) { s.mech = 0; emit({ type: 'mechGone' }); return; } s.money = Math.round((s.money - MECH.wage) * 100) / 100; emit({ type: 'mechPaid' }); }
