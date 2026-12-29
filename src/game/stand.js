// 0.5.332: nothing hangs in the air – stands under belts reach BELT_STAND metres down, the boring machine stops before what is built underground.
// Pure logic (no Babylon).
import { footprint } from './gleisabstand.js';
import { isTrack, isVehicle, trackBed } from './rails.js';
import { isSrad, SMALL } from './srad.js';
import { depthAt } from './bauregeln.js';
import { SCHACHT } from './schacht.js';

export const BELT_STAND = 20;    // longest stand under a belt, a steep belt or a hopper (m)
export const BORE = { side: 0.4, ahead: 1.3, under: 2, roof: 0.7 }; // clear of the shaft wall · stops this far above a thing · things nearer to the surface stand at the start frame · rock that stays between a chamber and what stands above it

// what p covers on the ground: [{ x, z, y0, y1, dist(x, z) }]
const parts = (p) => {
  if (isTrack(p.t)) return trackBed(p).map((q) => ({ x: q.x, z: q.z, r: 0.1, y0: q.y, y1: q.y + 0.3 }));
  if (isVehicle(p.t)) return [{ x: p.x, z: p.z, r: 0.9, y0: p.y, y1: p.y + 1.6 }];
  if (p.t === 'verteiler' && p.m) return [];
  return footprint(p);
};
const counts = (p, me) => p !== me && !p.fixed && p.t !== 'tbm' && !isSrad(p.t);
// first thing in the way when the shaft sh is cut on below the machine me (whose centre is at me.y)
export function boreBlock(placed, sh, me) {
  const lo = me.y - 0.7 - BORE.ahead, top = sh.top - BORE.under;
  return placed.find((p) => counts(p, me) && p.y < Math.min(top, me.y) && Math.hypot(p.x - sh.x, p.z - sh.z) < 16
    && parts(p).some((f) => f.y1 > lo && depthAt(f, sh.x, sh.z) < SCHACHT.R + BORE.side)) || null;
}
// first thing in the way of the chamber R = roomSpec(…): inside it, or standing on what would become its roof
export function roomBlock(placed, R) {
  const s = Math.sin(R.yaw), c = Math.cos(R.yaw), m = BORE.side, y0 = R.y - 0.6, y1 = R.y + R.h + BORE.roof, pts = [];
  for (let a = -R.hw - m; a <= R.hw + m + 1e-6; a += (R.hw + m) / 10) for (let b = -R.hl - m; b <= R.hl + m + 1e-6; b += (R.hl + m) / 10) pts.push([R.x + a * c + b * s, R.z - a * s + b * c]);
  return placed.find((p) => counts(p) && Math.hypot(p.x - R.x, p.z - R.z) < 20 && parts(p).some((f) => f.y1 > y0 && f.y0 < y1 && pts.some(([x, z]) => depthAt(f, x, z) < 0.05))) || null;
}
// small things are packed up and paid back, anything else stops the machine: returns the thing in the way or null
export function clearWay(game, find) {
  for (let i = 0; i < 60; i++) {
    const q = find(); if (!q) return null;
    if (!SMALL.includes(q.t) || !game.dispatch({ type: 'unplace', index: game.s.placed.indexOf(q), auto: true }).ok) return q;
  }
  return null;
}
