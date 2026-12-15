// 0.5.133: in selbst gegrabenen, engen Löchern darf die Spielfigur nie dauerhaft feststecken
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Controller } from '../../src/player/controller.js';
const gen = makeGenerator(7); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let n = 0, zero = 0, freed = 0, inside = 0, far = 0;
for (let k = 0; k < 400; k++) {
  const g = new VoxelGrid(gen), c = new Controller(g, []); c.setPos(9.9, g.heightAt(9.9, 2.3) + 0.1, 2.3);
  const go = (mx, mz, t, j) => { for (let i = 0; i < t * 60; i++) { c.update(1 / 60, { mx, mz, jump: j && i % 45 === 0, climb: 0 }, 3.2); } };
  go(0, 0, 0.3);
  for (let d = 0; d < 14; d++) { const a = rnd() * 6.28, e = rnd(), r = 0.35 + rnd() * 0.75; g.dig(c.x + Math.sin(a) * e, c.y - 0.2 + rnd() * 0.5, c.z + Math.cos(a) * e, r, 0.8 + rnd() * 2.2); go(Math.sin(a) * rnd(), Math.cos(a) * rnd(), 0.5); }
  c.setPos(c.x, c.y + 0.05, c.z); go(0, 0, 0.2); n++; // wie nach dem Neuladen
  // einen Schritt in 8 Richtungen versuchen, mit Springen – so wie ein Spieler es tun würde
  const p = [c.x, c.y, c.z], walk = () => { let b = 0; const q = [c.x, c.y, c.z]; for (let a = 0; a < 8; a++) { c.setPos(...q); go(Math.sin(a * 0.785), Math.cos(a * 0.785), 1, true); b = Math.max(b, Math.hypot(c.x - q[0], c.z - q[2])); } c.setPos(...q); return b; };
  if (walk() < 0.12) { zero++; if (c.wedged() && c.freeSelf()) { if (walk() > 0.2) freed++; if (g.solid(c.x, c.y + 0.55, c.z) || g.solid(c.x, c.y + 1.6, c.z)) inside++; if (Math.hypot(c.x - p[0], c.y - p[1], c.z - p[2]) > 4) far++; } }
}
check(n === 400 && zero > 0 && freed === zero, `alle Festgesteckten kommen automatisch frei (${freed} von ${zero}, bei ${n} Löchern)`);
check(inside === 0 && far === 0, `Befreien setzt einen nie in den Fels und nie weit weg (${inside}, ${far})`);
{ const g = new VoxelGrid(gen), c = new Controller(g, []); c.setPos(0, g.heightAt(0, 0) - 6, 0); check(c.freeDirs() === 0, 'mitten im Fels: keine Richtung frei'); for (const h of [0.4, 1, 1.6]) g.dig(1.3, c.y + h, 0, 1.8, 3); check(c.freeSelf(), 'Hohlraum daneben wird gefunden'); }
{ const g = new VoxelGrid(gen), c = new Controller(g, [{ x: 0, z: 0, r: 0.85 }]); c.setPos(0.2, g.heightAt(0.2, 0) + 0.05, 0); check(c.freeDirs() === 8, 'in einer Maschine stehend kommt man heraus'); }
done();
