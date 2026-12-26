// 0.5.289: the buyer's hall moved to the middle and the Minenbedarf further north – also in saved games (Julian's decision).
// What stood where buildings, scale or entrances are now goes back to storage, loads and heaps there are sold, containers wait in front of the shop.
import { LAYOUT } from '../world/generator.js';
import { zoneOf, zoneAt } from './bauregeln.js';
import { isVehicle } from './rails.js';
import { heapKg } from './haufen.js';
export const SITE = 2;
export function moveSite(game) {
  const s = game.s; if ((s.site || 1) >= SITE) return null; s.site = SITE;
  const names = {}; let n = 0, money = 0, conts = 0;
  for (let i = s.placed.length - 1; i >= 0; i--) {
    const p = s.placed[i]; if (!p || p.fixed || !(isVehicle(p.t) ? zoneAt(p.x, p.z, 0.8) : zoneOf(p, s.shafts || []))) continue;
    if (p.x < 24.3) continue; // (nothing moved on the property)
    if (p.t === 'lok') p.on = false;
    if (game.dispatch({ type: 'unplace', index: i, auto: true }).ok) { n++; names[p.t] = (names[p.t] || 0) + 1; i = Math.min(i, s.placed.length); }
  }
  s.heaps = (s.heaps || []).filter((h) => {
    if (!zoneAt(h.x, h.z, 0.5)) return true;
    if (heapKg(h) > 0) for (const m in h.load) money += h.load[m] * game.sellPrice(m); return false;
  });
  money = Math.round(money * 100) / 100; s.money = Math.round((s.money + money) * 100) / 100;
  const D = LAYOUT.shopDoor;
  for (const c of s.conts) if (c.where === 'world' && zoneAt(c.x, c.z, 0.5)) { c.x = D.x - 3.2 - Math.floor(conts / 4) * 1.4; c.z = D.z - 4.3 - (conts % 4) * 0.9; c.y = null; conts++; }
  return { n, money, conts, names };
}
