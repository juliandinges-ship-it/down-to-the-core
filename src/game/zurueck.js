// Taking back what was built last (key Z while building): the last steps since the game was loaded, newest first.
// Game.dispatch opens a record for every building command, the commands note in it what they add, swap or cut.
import { PLACEABLES, refundOf } from '../data/catalog.js';
import { buildClash } from './bauregeln.js';
import { isSrad } from './srad.js';

export const UNDO_MAX = 10;
export const UNDO_CMDS = new Set(['placeMany', 'place', 'buildIn', 'ladderUp']);
const r3 = (v) => Math.round(v * 1000) / 1000, r2 = (v) => Math.round(v * 100) / 100;
const FORM = ['x', 'y', 'z', 'yaw', 'h', 'len', 'a', 'r'];
const form = (p) => JSON.stringify(FORM.map((k) => p[k] ?? null));
const kgOf = (L) => Object.values(L || {}).reduce((a, v) => a + v, 0);

export const newStep = () => ({ adds: [], swaps: [], cuts: [], ladders: [] });
export const isStep = (q) => q.adds.length + q.ladders.length > 0;
export const noteAdd = (q, p) => { if (q) q.adds.push(p); };
export const noteSwap = (q, p, P, back) => { if (q) q.swaps.push({ p, at: form(p), gone: [...P.gone], rests: P.rests.map((b) => [b, form(b)]), back }); };
export const noteCut = (q, p, was, part) => { if (q) q.cuts.push({ p, was, now: form(p), part, partNow: form(part) }); };
export const noteLadder = (q, p, k) => { if (q) q.ladders.push({ p, k, n: p.n }); };
export const pieceShape = (p) => ({ ...p });

// why a step cannot be taken back: { reason, keep } (keep = it can be tried again later), or null
export function undoBlock(s, q) {
  const has = (p) => s.placed.includes(p);
  for (const p of q.adds) {
    if (!has(p) || p.fixed) return { reason: 'undoChanged' };
    if (['tbm', 'bagger'].includes(p.t) || isSrad(p.t)) { if (p.on || p.u > 0 || p.lay > 0 || p.si > 0 || (p.t === 'tbm' && (p.soles || []).length)) return { reason: 'undoWorks' }; }
    if (p.t === 'tbm') { const sh = (s.shafts || []).find((o) => o.id === p.sid); if (sh && sh.top - sh.bottom > 0.25) return { reason: 'undoWorks' }; }
    if ((p.t === 'lok' && p.on) || (['lore', 'eimerzug'].includes(p.t) && kgOf(p.load) > 0.01)) return { reason: 'notEmpty', keep: true };
  }
  for (const w of q.swaps) {
    if (form(w.p) !== w.at || w.rests.some(([b, f]) => !has(b) || form(b) !== f)) return { reason: 'undoChanged' };
    const own = new Set([...q.adds, ...w.rests.map(([b]) => b)]), rest = s.placed.filter((o) => !own.has(o));
    for (const b of w.gone) if (buildClash(b, [...rest, ...w.gone.filter((o) => o !== b)], { shafts: s.shafts || [] })) return { reason: 'undoChanged' };
  }
  for (const c of q.cuts) if (!has(c.p) || !has(c.part) || form(c.p) !== c.now || form(c.part) !== c.partNow) return { reason: 'undoChanged' };
  for (const l of q.ladders) if (!has(l.p) || l.p.n !== l.n) return { reason: 'undoChanged' };
  return null;
}

// takes the step back; the caller has asked undoBlock before
export function undoStep(game, q) {
  const s = game.s; let money = 0; const belts = [], heaps = [], what = q.adds.length ? q.adds[q.adds.length - 1] : q.ladders[0].p;
  const name = what.steil ? 'steilband' : what.el ? 'elektrokran' : what.big ? 'lore_gross' : what.t === 'gleis_kurve' ? 'gleis' : what.t;
  const loads = q.swaps.map((w) => { // what lies on the belt stays on it
    const L = {}, take = (p) => { for (const m in p.load || {}) L[m] = (L[m] || 0) + p.load[m]; p.load = {}; };
    for (const [b] of w.rests) take(b); if (!w.p.t.startsWith('ofen')) take(w.p); return L;
  });
  for (const p of [...q.adds].reverse()) { const i = s.placed.indexOf(p); if (i < 0) continue; const r = game._dispatch({ type: 'unplace', index: i, auto: true, quiet: true }); if (r.ok) { money += r.money; heaps.push(...r.heaps); } }
  q.swaps.forEach((w, k) => {
    const len = w.gone.reduce((a, b) => a + (b.len || 2), 0);
    for (const b of w.gone) { b.load = {}; for (const m in loads[k]) b.load[m] = r3(loads[k][m] * (b.len || 2) / len); }
    game.swapBelts(w.rests.map(([b]) => b), w.gone); belts.push(...w.gone); s.money = r2(s.money - w.back); money -= w.back;
  });
  for (const c of [...q.cuts].reverse()) {
    const i = s.placed.indexOf(c.part); s.placed.splice(i, 1); game.emit({ type: 'beltSwap', p: c.part, index: i });
    for (const k of Object.keys(c.p)) if (!(k in c.was)) delete c.p[k];
    for (const k of [...FORM, 'w1']) if (k in c.was) c.p[k] = c.was[k];
    game.emit({ type: 'trackCut', p: c.p, index: s.placed.indexOf(c.p) });
  }
  for (const l of q.ladders) { const e = refundOf(s, PLACEABLES.find((x) => x.id === 'leiter'), l.k); l.p.n -= l.k; s.money = r2(s.money + e); money += e; game.emit({ type: 'ladderUp', p: l.p, index: s.placed.indexOf(l.p) }); }
  return { ok: true, money: r2(money), item: name, n: q.adds.length, belts, heaps };
}
