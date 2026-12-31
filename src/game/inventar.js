// The five places you carry things in (0.5.277). s.slots: null | { t: tool id } | { c: uid of a bucket }.
// Everything you own but do not carry hangs on the tool wall at the shop (s.chest, see wand.js) or lies somewhere in the world (s.lying).
// Buckets: any number, any mix. A bucket in a slot is in your left hand (where 'hand') or on the belt (where 'belt'). Wheelbarrows never take a place.
import { TOOLS, CONTAINERS } from '../data/catalog.js';
import { syncHooks } from './wand.js';

export const SLOTS = 5;
export const PICK_REACH = { cont: 2.6, tool: 2.4 };   // m: buckets, barrows, sacks and things dropped / tools lying around (0.5.333; before 2.0 and 1.8)
export const CHEST_REACH = 9;   // m around the shop door
const isBarrow = (c) => { const q = CONTAINERS.find((x) => x.id === c.id) || {}; return !!(q.barrow || q.sack); }; // what never takes a place: wheelbarrows and sacks of coal (0.5.320)
const toolOf = (id) => TOOLS.find((t) => t.id === id);
export function familyOf(id) {
  const t = toolOf(id); if (!t || id === 'haende') return null;
  return t.sucks ? 'sauger' : t.power ? 'elektro' : t.hard >= 3 ? 'hacke' : 'schaufel';
}
export const slotOfTool = (s, id) => s.slots.findIndex((q) => q && q.t === id);
export const slotOfCont = (s, uid) => s.slots.findIndex((q) => q && q.c === uid);
export const countTool = (s, id) => s.tools.reduce((n, q) => n + (q === id ? 1 : 0), 0);
export const freeSlot = (s) => s.slots.findIndex((q) => !q);

// keeps the places consistent: things that are gone leave, tools that are nowhere get a free place or go into the chest
export function syncSlots(s) {
  if (!Array.isArray(s.slots)) s.slots = [];
  s.slots = Array.from({ length: SLOTS }, (_, i) => s.slots[i] || null);
  if (!s.chest) s.chest = []; if (!s.lying) s.lying = [];
  // s.tools may name a tool several times (0.5.312): every copy is in a place, lies about or waits in the chest; you carry one of a kind at most
  const used = {}, seen = new Set(), take = (id) => { if (id === 'haende' || (used[id] || 0) >= countTool(s, id)) return false; used[id] = (used[id] || 0) + 1; return true; };
  s.slots = s.slots.map((q) => {
    if (!q) return null;
    if (q.t) { if (seen.has(q.t) || !take(q.t)) return null; seen.add(q.t); return q; }
    const c = s.conts.find((x) => x.uid === q.c);
    if (!c || c.where === 'world' || isBarrow(c) || seen.has(q.c)) return null;
    seen.add(q.c); return q;
  });
  s.lying = s.lying.filter((l) => take(l.id));
  s.chest = s.chest.filter((id) => take(id));
  for (const c of s.conts) if (c.where !== 'world' && !isBarrow(c) && slotOfCont(s, c.uid) < 0) { const f = freeSlot(s); if (f >= 0) s.slots[f] = { c: c.uid }; }
  for (const id of s.tools) {
    if (!take(id)) continue;
    const f = slotOfTool(s, id) < 0 ? freeSlot(s) : -1; if (f >= 0) s.slots[f] = { t: id }; else s.chest.push(id);
  }
  for (const c of s.conts) if (c.shelf !== undefined && c.where !== 'world') delete c.shelf;
  if (s.tool !== 'haende' && slotOfTool(s, s.tool) < 0) s.tool = 'haende';
  syncHooks(s);
}
// saves from before 0.5.277: the bucket in your hand and the best tool of each kind come along, the rest waits in the chest
export function firstSlots(s) {
  s.slots = Array(SLOTS).fill(null); s.chest = []; s.lying = [];
  const h = s.conts.find((c) => c.uid === s.held); let i = 0;
  if (h && !isBarrow(h)) s.slots[i++] = { c: h.uid };
  const was = familyOf(s.tool);
  for (const fam of ['schaufel', 'hacke', 'elektro', 'sauger']) {
    const best = s.tools.filter((id) => familyOf(id) === fam).sort((a, b) => toolOf(b).price - toolOf(a).price)[0];
    if (best) { s.slots[i++] = { t: best }; if (fam === was) s.tool = best; }
  }
  for (const id of s.tools) if (id !== 'haende' && slotOfTool(s, id) < 0) s.chest.push(id);
  syncSlots(s);
}
// what is in a place, for the display: { id, bucket, load, cap } or null
export function slotView(s, i) {
  const q = s.slots && s.slots[i]; if (!q) return null;
  if (q.t) return { id: q.t, on: s.tool === q.t };
  const c = s.conts.find((x) => x.uid === q.c); if (!c) return null;
  let kg = 0; for (const m in c.load) kg += c.load[m];
  return { id: c.id, bucket: true, on: s.held === c.uid, kg, cap: (CONTAINERS.find((x) => x.id === c.id) || {}).cap || 1 };
}
// next / previous place with a tool in it (mouse wheel)
export function wheelSlot(s, dir) {
  const L = s.slots.map((q, i) => (q && q.t ? i : -1)).filter((i) => i >= 0); if (!L.length) return -1;
  const k = L.indexOf(slotOfTool(s, s.tool));
  return k < 0 ? L[dir > 0 ? 0 : L.length - 1] : L[(((k + dir) % L.length) + L.length) % L.length];
}
export const isBucket = (c) => !!c && !isBarrow(c);
