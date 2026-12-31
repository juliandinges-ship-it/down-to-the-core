// The tool wall on the veranda, right of the shop door (0.5.347, Julian): everything you own that does not fit into the five places. Every hook is the same, any tool
// goes on any hook; buckets stand on the shelf below. s.hooks: which tool of s.chest hangs where (more than ten: a second one in front). A bucket on the shelf: c.shelf = place.
import { LAYOUT } from '../world/generator.js';
export const WAND = { a: [-4.36, 3.66], b: [-5.98, 5.3], floor: 0.21, y: 2.1, z: 0.065, step: 0.58, n: 5, shelf: 0.445, shelfZ: 0.27, shelfStep: 0.56 };
export const HOOKS = WAND.n * 2, SHELF = 5, WALL_REACH = 3.2;
// shop coordinates { x, y, z, yaw } of hook i (0 = next to the door), layer = how many hang on it already
export function hookAt(i, layer = 0) {
  const k = i % HOOKS, d = WAND.z + layer * 0.17, y = WAND.floor + WAND.y;
  if (k < WAND.n) return { x: WAND.a[0] + 1.16 - k * WAND.step, y, z: WAND.a[1] + d, yaw: 0 };
  return { x: WAND.b[0] + d, y, z: WAND.b[1] - 1.16 + (k - WAND.n) * WAND.step, yaw: Math.PI / 2 };
}
export const shelfAt = (k) => ({ x: WAND.a[0] + 1.12 - k * WAND.shelfStep, y: WAND.floor + WAND.shelf, z: WAND.a[1] + WAND.shelfZ });
export function inWorld(p, y0 = 0) { const L = LAYOUT.shop, c = Math.cos(L.rot), s = Math.sin(L.rot); return { x: L.x + p.x * c + p.z * s, y: y0 + p.y, z: L.z - p.x * s + p.z * c, yaw: L.rot + (p.yaw || 0) }; }
// keeps the hooks in step with what is stored: gone → hook free, new → next free hook, then a second row in front
export function syncHooks(s) {
  const left = {}; for (const id of s.chest || []) left[id] = (left[id] || 0) + 1; if (!Array.isArray(s.hooks)) s.hooks = [];
  const H = Array.from({ length: Math.max(HOOKS, s.hooks.length) }, (_, i) => { const id = s.hooks[i]; if (!id || !left[id]) return null; left[id]--; return id; });
  for (const id of s.chest || []) if (left[id] > 0) { left[id]--; const f = H.indexOf(null); if (f >= 0) H[f] = id; else H.push(id); }
  while (H.length > HOOKS && !H[H.length - 1]) H.pop(); s.hooks = H; return H;
}
export const freeShelf = (s) => { for (let k = 0; k < SHELF; k++) if (!s.conts.some((c) => c.where === 'world' && c.shelf === k)) return k; return -1; };
// what you look at: { hook, id } (the front one on it, id null = free) or { shelf, uid }. e: eyes, f: view direction
export function wallAim(s, e, f, y0) {
  let best = null, bl = 1e9; const look = (p, r, what) => { const w = inWorld(p, y0), x = w.x - e[0], y = w.y - e[1], z = w.z - e[2], d = Math.hypot(x, y, z), t = x * f[0] + y * f[1] + z * f[2]; if (d > WALL_REACH || t <= 0.2) return; const l = Math.sqrt(Math.max(0, d * d - t * t)); if (l < r && l < bl) { bl = l; best = what; } };
  for (let k = 0; k < HOOKS; k++) { let i = k; while (s.hooks && s.hooks[i + HOOKS]) i += HOOKS; const id = (s.hooks || [])[i] || null, p = hookAt(k), small = id === 'loeffel' || id === 'kinderschaufel' || id === 'gartenschaufel'; for (const [dy, r] of id && !small ? [[-0.15, 0.28], [-0.5, 0.28], [-0.85, 0.28]] : [[-0.1, 0.28], [-0.35, 0.28]]) look({ ...p, y: p.y + dy }, r, { hook: i, id }); }
  for (let k = 0; k < SHELF; k++) { const c = s.conts.find((q) => q.where === 'world' && q.shelf === k), p = shelfAt(k); look({ ...p, y: p.y + 0.16 }, 0.26, { shelf: k, uid: c ? c.uid : null }); }
  return best;
}
// what E does there: { do: 'take' | 'swap' | 'hang' | 'takeBucket' | 'shelve', … } or { no: reason } or null (nothing to do)
export function wallAct(s, w, carries, heldBucket) {
  if (!w) return null;
  if (w.shelf !== undefined) return w.uid !== null ? { do: 'takeBucket', uid: w.uid } : heldBucket ? { do: 'shelve', shelf: w.shelf } : null;
  const tool = s.tool && s.tool !== 'haende' ? s.tool : null;
  if (!w.id) return tool ? { do: 'hang', id: tool, hook: w.hook } : null;
  if (carries(w.id)) return { no: 'twin', id: w.id };
  if (s.slots.some((q) => !q)) return { do: 'take', id: w.id, hook: w.hook, i: s.slots.findIndex((q) => !q) };
  return tool ? { do: 'swap', id: w.id, hook: w.hook, i: s.slots.findIndex((q) => q && q.t === tool), old: tool } : { no: 'swapHand', id: w.id };
}
