// 0.5.298: Tunnelbagger als Teilschnittmaschine: fährt gleichmäßig, der Fräskopf arbeitet an der Wand, die wirklich da ist, und die Maschine passt in ihren Stollen
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { BAGGER } from '../../src/game/logistics.js';
const { TB, lagOf, glide, standOn, sweep, sweepLen, headAt, faceAt, boomTo, cylAt, wayAt, wayLen } = await import('../../src/render/fraese.js');
const { baggerColliders } = await import('../../src/game/building.js');
{ // die Logik springt je Schritt 0,5 m, zu sehen ist ein gleichmäßiges Kriechen
  const p = { u: 0, acc: 0 }; let lag = lagOf(p), last = 0, mx = 0, mn = 9; for (let i = 0; i < 60 * 30; i++) { const u0 = p.u; p.acc += BAGGER.speed / 60; if (p.acc >= BAGGER.step) { p.acc -= BAGGER.step; p.u += BAGGER.step; } lag = Math.max(0, glide(lag, lagOf(p), p.u - u0, 1 / 60)); const at = p.u - lag; if (i > 300) { mx = Math.max(mx, at - last); mn = Math.min(mn, at - last); } last = at; }
  check(mx < 0.2 / 60 * 1.6 && mn >= -1e-9, `kein Ruck beim Fahren (höchstens ${(mx * 1000).toFixed(1)} mm je Bild)`);
  check(glide(0.4, 0.5, 0, 1 / 60) < 0.41 && glide(0, 0, 9, 1 / 60) === 0, 'auch ein Halt lässt sie nicht springen; frisch geladen steht sie sofort richtig');
}
// Kopf in Weltmaßen (geneigte Maschine) gegen die Stelle, an der die Logik gräbt
for (const slope of [0, -0.18, -0.36, 0.18]) { let far = 0, low = 9, high = -9, wide = 0; const a = Math.atan(slope), c = Math.cos(a), s = Math.sin(a), C = [BAGGER.R + slope * BAGGER.reach, BAGGER.reach];
  for (const lag of [0, 0.25, 0.5]) for (let t = 0; t < sweepLen; t += 0.1) { const h = headAt(t, lag, TB.lift, slope), y = h[1] + TB.lift, z = h[2] - lag * Math.hypot(1, slope), wy = y * c + z * s - C[0], wz = -y * s + z * c - C[1]; far = Math.max(far, Math.hypot(h[0], wy, wz)); low = Math.min(low, wy); high = Math.max(high, wy); wide = Math.max(wide, Math.abs(h[0]));
      const b = boomTo(h), q = cylAt(b.pitch); if (!(b.len > 1.4 && b.len < 3.25 && Math.abs(b.yaw) < 0.95 && q.len > 0.5 && q.len < 1.12)) far = 99; }
  check(far < TB.face && wide > 0.95 && high > 0.8 && low < -0.8, `Neigung ${slope}: Kopf bestreicht die ganze Stollenwand (bis ${far.toFixed(2)} m um die Mitte), Arm und Zylinder reichen`); }
check(Math.hypot(sweep(0)[0] - sweep(sweepLen)[0], sweep(0)[1] - sweep(sweepLen)[1]) < 1e-9, 'die Bahn des Kopfes schließt sich');
{ // passt sie in den Stollen? echtes Gitter
  const gen = makeGenerator(3), g = new VoxelGrid(gen), X = -5, y = g.heightAt(X, 0) - 20; for (let z = -8; z <= 6; z += BAGGER.step) g.dig(X, y + BAGGER.R, z, BAGGER.cut, 3);
  const wall = (dy) => { let r = 0; while (r < 3 && !g.solid(X + r, y + dy, 0)) r += 0.02; return r; };
  check([0.68, 0.95, 1.2].every((h) => wall(h + TB.lift) > 0.88) && wall(1.89 + TB.lift) > 0.8, 'Rumpf und Dach passen in den gegrabenen Stollen');
  check(!g.solid(X, y + 0.4, 0) && !g.solid(X, y + 2.5, 0) && g.solid(X + 1.45, y + BAGGER.R, 0), 'Stollen über 2 m hoch, aber nicht größer, als die Regeln rechnen');
}
check(standOn([0, 0.01, 0, 0]) < 0.01 && Math.abs(standOn([0.36, 0.38, 0.4, null]) - 0.38) < 1e-9 && standOn([null, null]) === 0 && standOn([-5, 0.1]) === 0.1, 'auf freiem Boden steht sie unten, im runden Stollen auf den Raupen');
let up = true; for (let q = 0.05; q < wayLen; q += 0.05) if (wayAt(q)[1] >= wayAt(q - 0.05)[1] || wayAt(q)[0] <= wayAt(q - 0.05)[0]) up = false; check(up && wayAt(wayLen)[0] > 0.7, 'das Kettenband läuft stetig nach hinten oben, das Ende liegt über dem Förderband');
const K = baggerColliders({ x: 0, y: 0, z: 0, yaw: 0 }, 0.5), K0 = baggerColliders({ x: 0, y: 0, z: 0, yaw: 0 }); check(Math.abs(K0[0].seg[1] - K[0].seg[1] - 0.5) < 1e-9 && K[2].seg[3] === K0[2].seg[3], 'die Hitbox sitzt an der sichtbaren Maschine');
done();
