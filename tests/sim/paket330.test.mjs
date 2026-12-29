// 0.5.330: Regen sammelt sich an der tiefsten Stelle der Grube und läuft weiter, wenn man tiefer gräbt (nur Optik)
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
const { makeGenerator } = await import('../../src/world/generator.js'), { VoxelGrid } = await import('../../src/world/voxel.js');
const { Wasser, soak, NASS } = await import('../../src/game/wasser.js');
const world = () => { const g = new VoxelGrid(makeGenerator(7)); return [g, new Wasser(g), g.heightAt(6, 6)]; };
const pit = (g, y0, x0, x1, z0, z1, a, b) => { for (let x = x0; x <= x1; x += 0.4) for (let z = z0; z <= z1; z += 0.4) for (let y = a; y >= b; y -= 0.3) g.dig(x, y0 + y, z, 0.8, 1); };
const all = (w) => { while (!w.scan(200)); }, run = (w, q, s, rain = 0) => { for (let i = 0; i < s * 30; i++) w.update(1 / 30, q, rain); };
const deepest = (g, x, z, y0) => { const r = g.raycast(x, y0 + 1, z, 0, -1, 0, 40, 0.05); return r.y; };
// wie viel Wasser da ist
const rainy = (from, to) => (d, m) => { const t = (d - 1) * 1440 + m; return t >= from && t < to ? 0.75 : 0; };
check(soak(1, 1, 700, () => 0) === 0 && soak(1, 1, 800, rainy(700, 880)) > 0.99, 'nach einem Regenabschnitt steht das Wasser voll');
{ const f = rainy(700, 880), a = soak(1, 1, 1000, f), b = soak(1, 1, 1190, f); check(a < 0.75 && a > 0.4 && b === 0, 'danach versickert es in rund fünf Spielstunden'); let j = 0, l = null; for (let m = 690; m < 1200; m++) { const v = soak(1, 1, m, f); if (l !== null) j = Math.max(j, Math.abs(v - l)); l = v; } check(j < 0.04, `ohne Sprünge (${j.toFixed(3)} je Spielminute)`); }
// unberührtes Gelände
{ const [, w] = world(); all(w); check(w.find(1).pools.length === 0, 'ohne Grube keine Pfütze im Gelände'); }
// Grube mit tiefer Ecke
{ const [g, w, y0] = world(); pit(g, y0, 4, 8, 4, 8, -0.3, -1.2); pit(g, y0, 7, 8, 7, 8, -1.5, -2.1); let t = performance.now(); w.scan(200); const ms = performance.now() - t; t = performance.now(); const r = w.find(1), ms2 = performance.now() - t, low = Math.min(...r.pools.map((p) => p.bottom)), P = r.pools.find((p) => p.bottom === low);
  check(P && Math.abs(P.level - P.bottom - NASS.depth) < 1e-6 && P.bottom < y0 - 2, `Wasser steht in der tiefen Ecke, ${Math.round((P.level - P.bottom) * 100)} cm tief`);
  check(P.cells.every((c) => w.X(c.i) > 6 && w.Z(c.k) > 6), 'und nur dort'); check(r.pools.every((p) => p.level - p.bottom <= NASS.depth + 1e-6), 'nirgends mehr als knöcheltief');
  console.log(`  (Zeit: abtasten ${ms.toFixed(1)} ms, Pfützen ${ms2.toFixed(1)} ms, ${r.pools.length} Pfützen)`);
  run(w, 1, 1); check(w.depthAt(w.X(P.i), P.bottom, w.Z(P.k)) > 0.15 && w.depthAt(0, y0, 0) === 0, 'das Spiel weiß, wo man im Wasser steht');
  // daneben tiefer graben: es läuft dorthin
  pit(g, y0, 5.4, 6.6, 7, 8, -1.2, -3.2); run(w, 1, 1); check(w.flow > 0.2 && w.pools.some((p) => p.gone || p.now > p.level), 'gräbt man daneben tiefer, läuft das alte Wasser ab');
  run(w, 1, 40); const now = w.pools.reduce((a, b) => (a.bottom < b.bottom ? a : b)); check(now.bottom < P.bottom - 0.5 && now.now - now.bottom > 0.15, 'und steht danach an der neuen tiefsten Stelle'); check(!w.pools.some((p) => p.gone), 'die alte Pfütze ist weg');
  run(w, 0, 60); check(w.pools.length === 0, 'ist alles versickert, bleibt nichts zurück'); }
// Stollen und Schacht unter der Grube
{ const [g, w, y0] = world(); pit(g, y0, 4, 7, 4, 7, -0.3, -1.8); for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) g.dig(7 + i * 0.4, y0 - 1.5 - i * 0.14, 5.5, 1.15, 1); all(w); const r = w.find(1), P = r.pools.reduce((a, b) => (a.bottom < b.bottom ? a : b)); check(w.X(P.i) > 10 && P.bottom < y0 - 3 && w.dug[P.i + w.n * P.k] === 0, 'Wasser läuft in einen abfallenden Stollen hinein'); check(r.streams.some((s) => s.length > 5 && s.every((q, i) => !i || Math.hypot(q.x - s[i - 1].x, q.z - s[i - 1].z) < 0.5)), 'der Weg dorthin ist als Rinnsal bekannt'); }
{ const [g, w, y0] = world(); pit(g, y0, 4, 7, 4, 7, -0.3, -1.2); g.shaft(5.5, 5.5, 1, y0 - 60, y0); all(w); const r = w.find(1); check(!r.pools.some((p) => Math.hypot(w.X(p.i) - 5.5, w.Z(p.k) - 5.5) < 1.2) && r.pools.every((p) => p.bottom > y0 - 3), 'in einem tiefen Schacht verschwindet das Wasser'); }
// große, zerklüftete Grube: bleibt schnell
{ const [g, w, y0] = world(); let q = 5; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) g.dig(-12 + R() * 24, y0 - R() * 5, -12 + R() * 24, 0.7 + R() * 0.5, 1); all(w); const t = performance.now(); let r; for (let i = 0; i < 5; i++) r = w.find(1); const ms = (performance.now() - t) / 5; check(ms < 60 && r.pools.length <= NASS.pools + NASS.hops && r.pools.length > 5, `auch in einer großen, zerklüfteten Grube (${r.pools.length} Pfützen, ${ms.toFixed(1)} ms)`);
  const { poolGeo } = await import('../../src/render/pfuetzen.js'); run(w, 1, 8, 1); const G = poolGeo(w, 1), n = G.pos.length / 3; check(G.pos.every(Number.isFinite) && G.uv.length === n * 2 && G.col.length === n * 4 && G.ind.every((i) => i >= 0 && i < n), `die Fläche dazu ist in Ordnung (${G.ind.length / 3} Dreiecke)`); }
// es bremst nicht
check(!/wasser|pool|depthAt/i.test(readFileSync(new URL('../../src/player/controller.js', import.meta.url), 'utf8')) && !/wasser\.js/.test(readFileSync(new URL('../../src/game/game.js', import.meta.url), 'utf8')), 'Laufen und Graben kennen das Regenwasser nicht: es bremst nie');
done();
