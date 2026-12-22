// 0.5.239: the three material boxes in the buyer's hall fill up with what you sell (display only, no gameplay effect). Every night a lorry takes half away.
import { MATERIALS } from '../data/catalog.js';
export const BAY_FULL = 50000; // kg: heap as high as the box allows
export const BAY_START = ['erde', 'lehm', 'feldstein'];
export function bayAdd(s, m, kg) {
  if (!(kg > 0) || !MATERIALS[m]) return; if (!s.bays) s.bays = {}; if (!s.bayMats) s.bayMats = [...BAY_START];
  s.bays[m] = Math.round(((s.bays[m] || 0) + kg) * 100) / 100;
  if (s.bayMats.includes(m)) return;
  // another material takes over the emptiest box once there is clearly more of it
  let low = 0; for (let i = 1; i < 3; i++) if ((s.bays[s.bayMats[i]] || 0) < (s.bays[s.bayMats[low]] || 0)) low = i;
  if ((s.bays[s.bayMats[low]] || 0) < s.bays[m] * 0.7) s.bayMats[low] = m;
}
export function bayNight(s) { for (const m in s.bays || {}) { s.bays[m] = Math.round(s.bays[m] * 50) / 100; if (s.bays[m] < 5) delete s.bays[m]; } }
// 0 … 1, logarithmic: the first barrow is visible, 50 t fill the box
export const bayFill = (kg) => Math.min(1, Math.log10(1 + Math.max(0, kg) / 100) / Math.log10(1 + BAY_FULL / 100));
export const bayView = (s) => (s.bayMats || BAY_START).map((m) => ({ mat: m, kg: (s.bays || {})[m] || 0, f: bayFill((s.bays || {})[m] || 0) }));
