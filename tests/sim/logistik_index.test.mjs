// 0.5.186: Förderlogik mit Raster pro Tick (statt jeden Knoten mit jedem zu vergleichen): Ergebnis identisch, deutlich schneller
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, loadSum } = await import('../../src/game/logistics.js');
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const make = (rows, len) => {
  const s = newState(1); s.minute = 600; s.money = 0;
  const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 0 });
  const yaw = Math.PI / 2;
  for (let r = 0; r < rows; r++) {
    const z = r * 8, tee = r % 2 === 1;
    s.placed.push({ t: 'trichter', x: 0, y: 0, z, yaw, load: { erde: 200, kies: 60, kupfererz: 40 } });
    for (let i = 0; i < len; i++) s.placed.push({ t: 'band', x: 1.9 + i * 2, y: 0, z, yaw, len: 2, h: 0, load: {} });
    const ex = 1.9 + (len - 1) * 2 + 1;           // end of the last belt
    if (tee) {                                    // splitter: straight on to the sale, the side outlet (right) to a second sale
      s.placed.push({ t: 'teiler', x: ex + 0.9, y: 0, z, yaw, load: {} });
      s.placed.push({ t: 'band', x: ex + 2.8, y: 0, z, yaw, len: 2, h: 0, load: {} }, { t: 'abwurf', x: ex + 4.8, y: 0, z, yaw: 0, load: {} });
      s.placed.push({ t: 'band', x: ex + 0.9, y: 0, z: z - 1.9, yaw: Math.PI, len: 2, h: 0, load: {} }, { t: 'abwurf', x: ex + 0.9, y: 0, z: z - 3.9, yaw: 0, load: {} });
    } else s.placed.push({ t: 'abwurf', x: ex + 1.1, y: 0, z, yaw: 0, load: {} });
  }
  return { s, game, L: new Logistics(game, () => []) };
};
const fp = (w) => JSON.stringify([w.s.placed.map((p) => [p.t, p.out ?? null, Object.entries(p.load || {}).map(([k, v]) => [k, Math.round(v * 1e6)])]), Math.round(w.s.money * 1e4), w.s.stats && Math.round((w.s.stats.soldKg || 0) * 1e4)]);
const run = (noIndex, rows, len, ticks, edit) => {
  seed = 12345; const w = make(rows, len); w.L.noIndex = noIndex; let max = 0, tot = 0;
  for (let t = 0; t < ticks; t++) {
    if (edit) edit(w, t);
    const a = performance.now(); w.L.tick(0.1); const d = performance.now() - a; tot += d; if (d > max) max = d;
  }
  return { w, avg: tot / ticks, max };
};
// 1) small world, everything runs through to the sale; same result, including after placing / removing parts
const edit = (w, t) => {
  // row 2 is a splitter row (odd rows), row 3 a plain one
  const P = w.s.placed;
  if (t === 150) { w.cut = P.findIndex((p) => p.t === 'band' && p.z === 16 && p.x > 10); w.piece = P.splice(w.cut, 1)[0]; }       // remove a belt piece in row 3
  if (t === 250) P.splice(w.cut, 0, w.piece);                                                                                    // put it back
  if (t === 300) P.push({ t: 'trichter', x: 5, y: 0, z: 2.5, yaw: Math.PI / 2, load: { erde: 80 } });                            // new hopper beside a belt (feeds it from the side)
};
const A = run(true, 4, 12, 400, edit), B = run(false, 4, 12, 400, edit);
check(fp(A.w) === fp(B.w), 'Raster und einfache Suche liefern nach 400 Takten genau denselben Stand (inkl. Abbau, Wiedereinbau, neuer Trichter)');
check(A.w.s.stats.soldKg > 400 && A.w.s.money > 0, `Material wird wirklich verkauft (${A.w.s.stats.soldKg.toFixed(0)} kg)`);
// 2) every output finds the same target with and without the grid
{
  const w = make(6, 20); const nodes = w.L.nodes(); w.L._ctx = w.L._index(nodes); let same = true, n = 0;
  for (const p of nodes) for (const k of ['out', 'R', 'L']) { const a = w.L.targetOf(p, nodes, k); w.L._ctx = null; const b = w.L.targetOf(p, nodes, k); w.L._ctx = w.L._index(nodes); n++; if ((a && a.node) !== (b && b.node) || (a && a.d) !== (b && b.d)) same = false; }
  w.L._ctx = null; check(same && n > 300, `targetOf identisch für alle ${n} Ausgänge`);
}
// 3) timing with about 400 belt pieces
const big = (noIndex) => run(noIndex, 10, 40, 20);
const slow = big(true), fast = big(false);
console.log(`  Zeit je Takt, 400 Bandstücke: einfach ${slow.avg.toFixed(2)} ms, Raster ${fast.avg.toFixed(2)} ms (max ${fast.max.toFixed(2)})`);
check(fast.avg < slow.avg / 2, 'mit Raster mindestens doppelt so schnell wie die einfache Suche');
check(fast.avg < 6, 'unter 6 ms je Takt bei 400 Bandstücken');
done();
