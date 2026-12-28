// 0.5.316 Steine in der Erde (eigenes Gewicht, Verkauf nach Kilo) und feste Erde ab 0,5 m
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { MATERIALS, TOOLS } from '../../src/data/catalog.js';
import { STONES, stonesOf, fitting } from '../../src/game/steine.js';
const mk = (tool = 'haende') => { const gen = makeGenerator(5), g = new VoxelGrid(gen), s = newState(5); s.minute = 600; if (tool !== 'haende') s.tools.push(tool); s.tool = tool;
  const game = new Game(s, { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, gen.height(x, z)) === 'feldstein' ? 'erde' : gen.materialAt(x, y, z, gen.height(x, z)), dig: (x, y, z, r, a) => g.dig(x, y, z, r, a), depthAt: (x, y, z) => g.heightAt(x, z) - y, floorY: (x, y, z) => { const r = g.raycast(x, y + 0.5, z, 0, -1, 0, 80, 0.1); return r ? (r.t > 0 ? r.y : null) : y; } });
  const down = (x, z) => { const r = g.raycast(x, g.heightAt(x, z) + 1, z, 0, -1, 0, 30, 0.02); return r.y; };
  const dig = (x, z) => { game.digCooldown = 0; s.stamina = 100; const y = down(x, z); return game.dispatch({ type: 'dig', x, y: y - 0.08, z, px: x + 1.5, py: g.heightAt(x, z), pz: z }); }; return { g, s, game, dig, down, h: (x, z) => g.heightAt(x, z) }; };
// ---- feste Erde ----
{ const T = mk(); let r, n = 0; for (let i = 0; i < 40; i++) { T.s.carry = {}; r = T.dig(0, 0); if (r.ok) n++; else break; } const d = T.h(0, 0) - T.down(0, 0); check(r.reason === 'firmSoil' && n >= 2, `mit den Händen ist nach ${n} Schlägen Schluss`); check(d > 0.4 && d < 0.75, `das Loch ist ${d.toFixed(2)} m tief`);
  T.s.tools.push('loeffel'); T.s.tool = 'loeffel'; check(T.dig(0, 0).reason === 'firmSoil', 'der Löffel hilft auch nicht'); T.s.tools.push('kinderschaufel'); T.s.tool = 'kinderschaufel'; T.s.carry = {}; check(T.dig(0, 0).ok, 'mit der Kinderschaufel geht es weiter'); T.s.tool = 'haende'; T.s.carry = {}; check(T.dig(4, 4).ok, 'daneben geht es mit den Händen weiter'); }
check(TOOLS.filter((t) => t.soft).map((t) => t.id).join() === 'haende,loeffel', 'nur Hände und Löffel sind begrenzt');
// ---- wie viele und wie schwer ----
{ let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sum = (kg, d) => { let q = 0, n = 0, most = 0; for (let i = 0; i < 20000; i++) { const l = stonesOf(kg, d, rnd); q += l.reduce((a, b) => a + b, 0); n += l.length; most = Math.max(most, l.length); } return [q / 20000, n / 20000, most]; };
  const a = sum(0.4, 0.2), b = sum(4.8, 1), c = sum(18, 1); check(Math.abs(a[0] - 0.09) < 0.01, `Hände: im Schnitt ${a[0].toFixed(3)} kg je Schlag, alle ${(1 / a[1]).toFixed(1)} Schläge ein Stein`); check(b[0] > 0.7 && b[0] < 1, `Gartenschaufel tiefer: ${b[0].toFixed(2)} kg je Schlag`); check(c[2] <= 3, 'auch der Spaten wirft höchstens drei Steine aus');
  check(STONES.sizes.map((q) => q[0]).join() === '0.1,0.25,0.5,0.8,1.2' && Math.abs(STONES.sizes.reduce((q, e) => q + e[1], 0) - 1) < 1e-9, 'fünf Größen von 0,1 bis 1,2 kg'); }
// ---- liegen bleiben, einsammeln, verkaufen ----
{ const T = mk('gartenschaufel'), { s, game } = T; s.conts = [{ uid: 1, id: 'eimer_gross', where: 'hand', load: {} }]; s.held = 1; let dug = 0; for (let i = 0; i < 60; i++) { s.conts[0].load = {}; const r = T.dig((i % 6) * 0.8, Math.floor(i / 6) % 5 * 0.8); if (r.ok) dug += r.kg; }
  const L = s.stones, kg = L.reduce((q, e) => q + e.kg, 0); check(L.length > 20 && kg > 10, `${dug.toFixed(0)} kg Erde gegraben, ${L.length} Steine mit ${kg.toFixed(1)} kg bleiben liegen`);
  const hang = L.filter((q) => { const r = T.g.raycast(q.x, q.y + 0.3, q.z, 0, -1, 0, 5, 0.02); return !r || Math.abs(r.y - q.y) > 0.13; }); check(!hang.length, 'keiner schwebt oder steckt im Boden ' + hang.length);
  s.conts[0].load = {}; let got = 0, n = 0; for (let i = 0; i < 200 && s.stones.length; i++) { const q = s.stones[0], r = game.dispatch({ type: 'pickStones', x: q.x, y: q.y, z: q.z, px: q.x, py: q.y, pz: q.z }); if (!r.ok) { check(r.reason === 'full' && game.loadOf(s.conts[0].load) > 10.5, 'voller Eimer: nichts passt mehr'); break; } got += r.kg; n += r.n; }
  check(Math.abs(s.conts[0].load.feldstein - got) < 0.01 && n > 5 && Math.abs(s.stats.stoneKg - got) < 0.01, `${n} Steine, ${got.toFixed(2)} kg im Eimer`); const w = s.conts[0].load.feldstein, p = game.sellPrice('feldstein'), e = game.dispatch({ type: 'sell', near: [1] }); check(Math.abs(e.total - w * p) < 0.02 && Math.abs(p - 1) < 0.2, `verkauft nach Kilo: ${w.toFixed(2)} kg für ${e.total.toFixed(2)} €`); }
const kilo = (list) => { const s = newState(1), g = new Game(s, { insideProperty: () => true }); s.conts = [{ uid: 1, id: 'schubkarre', where: 'hand', load: {} }]; s.held = 1; s.stones = list.map((kg, id) => ({ id, x: 0, y: 0, z: 0, kg })); g.dispatch({ type: 'pickStones', x: 0, y: 0, z: 0 }); return s.conts[0].load.feldstein; };
check(kilo(Array(8).fill(0.25)) === 2 && kilo([0.8, 0.8, 0.25, 0.1, 0.05]) === 2, 'gleiches Gewicht, gleicher Preis, egal wie viele Steine; geht auch in die Schubkarre');
check(MATERIALS.feldstein.price === 1, '1 €/kg'); check(fitting([{ kg: 1.2 }], 1, true).length === 1 && !fitting([{ kg: 1.2 }], 1, false).length && fitting([{ kg: 0.8 }, { kg: 0.5 }, { kg: 0.1 }], 1, true).length === 2, 'nur ganze Steine, ein großer geht immer in leere Hände');
{ const o = newState(3); delete o.stones; o.goalVer = 9; normalizeState(o); check(Array.isArray(o.stones), 'alte Spielstände bekommen eine leere Liste'); const s = newState(4), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 0.3, floorY: () => 0 }); for (let i = 0; i < 9000; i++) { g.digCooldown = 0; s.carry = {}; g.dispatch({ type: 'dig', x: i % 30, y: 0, z: 0 }); } check(s.stones.length === STONES.max, 'höchstens ' + STONES.max + ' liegen gleichzeitig herum'); }
done();
