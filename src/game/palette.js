// 0.5.292: bars (Barren) are kept in order on pallets. A pallet is a heap with pal = 1 and a yaw in s.heaps: { id, x, y, z, yaw, pal, load }.
// By hand you stack bars on it; bars from a belt that ends over it are stacked too; everything else makes a loose heap. Pure logic.
import { addHeap, heapKg, sumKg, onlyBars, PAL } from './haufen.js';
export { PAL, onlyBars };
const r3 = (v) => Math.round(v * 1000) / 1000;
export const pallets = (s) => (s.heaps || []).filter((h) => h.pal);
// the pallet next to a place (within reach), nearest first
export function palletNear(s, x, y, z, reach = PAL.reach) {
  let b = null, bd = reach; for (const h of pallets(s)) { const d = Math.hypot(h.x - x, h.z - z); if (d < bd && Math.abs(h.y - y) < 1.6) { bd = d; b = h; } } return b;
}
export const barsIn = (load) => { const o = {}; for (const m in load) if (m.endsWith('barren') && load[m] > 0.0005) o[m] = load[m]; return o; };
// is there room for a new pallet at (x, z)? level ground, nothing built and no heap there
export function palletSpot(s, world, x, y, z, solid = () => false) {
  const f = world.floorY ? world.floorY(x, y + 0.9, z) : y; if (f === null || f === undefined || Math.abs(f - y) > 0.8) return null;
  if (world.floorY) for (const [a, b] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) { const g = world.floorY(x + a, y + 0.9, z + b); if (g === null || g === undefined || Math.abs(g - f) > 0.35) return null; }
  if ((s.heaps || []).some((h) => Math.hypot(h.x - x, h.z - z) < (h.pal ? 1.35 : 1.3) && Math.abs(h.y - f) < 1.5)) return null;
  if (s.placed.some((p) => { const l = p.t === 'band' ? (p.len || 2) / 2 : 0, u = l ? Math.max(-l, Math.min(l, (x - p.x) * Math.sin(p.yaw) + (z - p.z) * Math.cos(p.yaw))) : 0; return Math.abs(p.y - f) < 2 && Math.hypot(p.x + u * Math.sin(p.yaw || 0) - x, p.z + u * Math.cos(p.yaw || 0) - z) < (l ? 1.0 : 1.25); })) return null;
  return solid(x, f, z) ? null : f;
}
// stack the bars of `src` on pallet h (or on a new one at `at`) → kg
export function stackBars(s, src, h, at) {
  const bars = barsIn(src), have = sumKg(bars); if (have < 0.02) return { kg: 0, h: null };
  if (!h) { h = { id: s.nextHeap || 1, x: r3(at.x), y: r3(at.y), z: r3(at.z), yaw: r3(at.yaw || 0), pal: 1, load: {} }; s.nextHeap = h.id + 1; (s.heaps || (s.heaps = [])).push(h); }
  const k = Math.min(1, Math.max(0, PAL.cap - heapKg(h)) / have); let kg = 0;
  for (const m in bars) { const a = r3(bars[m] * k); if (a <= 0) continue; h.load[m] = r3((h.load[m] || 0) + a); src[m] = r3(src[m] - a); if (src[m] <= 0.001) delete src[m]; kg += a; }
  return { kg: r3(kg), h };
}
// take the amounts in `need` out of the pallets of `list`; → what was taken
export function takeBars(s, list, need) {
  const got = {}; for (const m in need) { let n = need[m]; for (const h of list) { if (n <= 0.0005) break; const a = Math.min(n, h.load[m] || 0); if (a <= 0) continue; h.load[m] = r3(h.load[m] - a); if (h.load[m] <= 0.001) delete h.load[m]; n -= a; got[m] = r3((got[m] || 0) + a); } }
  s.heaps = s.heaps.filter((h) => heapKg(h) >= 0.001); return got;
}
export const inPallets = (list, m) => list.reduce((a, h) => a + (h.load[m] || 0), 0);
// pallets that belong to a boring machine: the ones standing around its start frame
export const palletsAt = (s, p) => pallets(s).filter((h) => Math.hypot(h.x - p.x, h.z - p.z) < PAL.work && Math.abs(h.y - (p.oy ?? p.y)) < 3);
// bars already delivered to a boring machine (extension, repair) wait on a pallet beside its start frame until they are used. Only shown, they belong to the machine.
export function sideStock(s) {
  const out = []; let first = true;
  for (const p of s.placed || []) {
    if (p.t !== 'tbm') continue;
    const load = { ...(p.fix || {}) }; if (first) for (const m in (s.bore && s.bore.stock) || {}) load[m] = r3((load[m] || 0) + s.bore.stock[m]); first = false;
    if (sumKg(load) < 0.5) continue;
    const yaw = p.yaw || 0, u = 2.75, v = 0.2; out.push({ id: 'tbm' + p.id + ':' + Math.round(p.x * 10) + ':' + Math.round(p.z * 10), pal: 1, x: p.x + u * Math.cos(yaw) + v * Math.sin(yaw), y: p.oy ?? p.y, z: p.z - u * Math.sin(yaw) + v * Math.cos(yaw), yaw: yaw + Math.PI / 2, load });
  }
  return out;
}
