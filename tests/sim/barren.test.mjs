// 0.5.292: Metallbarren – lose im Haufen, geordnet auf Paletten; Paletten versorgen Bohrmaschine und Mechaniker
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game, normalizeState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { addHeap, heapNear, heapShape, heapSize, rayHeaps, compact, HEAP, PAL, BAR } from '../../src/game/haufen.js';
import { palletNear, palletSpot, sideStock, palletsAt } from '../../src/game/palette.js';
import { heapChunks, palletChunks, palletTop } from '../../src/render/haufenform.js';
import { ingot, tubBars, bucketBars } from '../../src/render/barren.js';
import { mechTick, MECH } from '../../src/game/mechaniker.js';
const W = { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: () => true, floorY: () => 0 };
const fresh = () => { const s = newState(3); s.minute = 720; return [s, new Game(s, W)]; };
// Haufen
check(heapShape({ eisenbarren: 200 }).r < heapSize(200).r / 2 && heapShape({ erde: 200 }).r === heapSize(200).r, 'Barren sind schwer: der Haufen ist viel kleiner als Erde, Erde bleibt wie bisher');
{ const h = { id: 1, x: 0, y: 0, z: 0, load: { goldbarren: 200 } }, C = heapChunks(h), b = C.filter((c) => c.bar); check(b.length >= 25 && b.length === C.length && b.every((c) => c.m === 'goldbarren' && c.y >= -0.01 && c.y < 0.6), `loser Haufen aus 200 kg: ${b.length} einzelne Barren, keiner schwebt`);
  check(heapChunks({ ...h, load: { goldbarren: 16 } }).length === 2, '16 kg = zwei Barren ohne Kern'); check(heapChunks({ ...h, load: { erde: 100, eisenbarren: 60 } }).some((c) => c.bar) && heapChunks({ ...h, load: { erde: 100, eisenbarren: 60 } }).some((c) => !c.bar && !c.core), 'gemischter Haufen: Brocken und Barren'); }
// Palette: Form
{ const h = { id: 2, x: 5, y: 1, z: 5, yaw: 0.6, pal: 1, load: { eisenbarren: 2000 } }, C = palletChunks(h), b = C.filter((c) => c.bar), c = Math.cos(0.6), s = Math.sin(0.6);
  check(C.filter((q) => q.pallet).length === 1 && b.length > 100 && b.length < 250, `volle Palette: ${b.length} von 250 Barren gezeichnet (innen weggelassen)`);
  check(b.every((q) => { const dx = q.x - 5, dz = q.z - 5, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < 0.6 && Math.abs(v) < 0.4 && q.y >= 1 + PAL.h - 1e-9; }), 'alle Barren liegen auf der Palette'); check(palletTop(2000) < 0.85, `Stapel ${palletTop(2000).toFixed(2)} m hoch`);
  const few = palletChunks({ ...h, load: { eisenbarren: 80, goldbarren: 40 } }).filter((q) => q.bar); check(few.length === 15 && few.slice(0, 10).every((q) => q.m === 'eisenbarren'), 'Metalle nach Sorte sortiert, ein Barren je 8 kg'); }
// Stapeln und nehmen
{ const [s, g] = fresh(); s.conts.push({ uid: 50, id: 'schubkarre_g', where: 'hand', load: { eisenbarren: 90, erde: 10 } }); s.held = 50;
  const r = g.dispatch({ type: 'stackBars', x: 3, y: 0, z: 3, yaw: 0 }), P = s.heaps[0]; check(r.ok && r.kg === 90 && P.pal && P.load.eisenbarren === 90 && s.conts.at(-1).load.erde === 10, 'nur die Barren kommen auf die Palette, die Erde bleibt in der Karre');
  check(!g.dispatch({ type: 'stackBars', x: 3, y: 0, z: 3 }).ok, 'ohne Barren keine Palette'); check(palletNear(s, 3.5, 0, 3) === P && palletSpot(s, W, 3.5, 0, 3) === null && palletSpot(s, W, 8, 0, 8) === 0, 'neue Paletten nur mit Platz');
  addHeap(s, 3, 0, 3, { erde: 50 }); check(s.heaps.length === 2 && !P.load.erde, 'Erde landet nie auf der Palette'); addHeap(s, 3.2, 0, 3, { kupferbarren: 40 }); check(P.load.kupferbarren === 40, 'Barren vom Band werden auf die Palette gestapelt'); check(heapNear(s, 5, 0, 3, { kupferbarren: 1 }) !== P, 'nur wenn das Band direkt darüber endet');
  check(!rayHeaps({ heaps: [P] }, 3, 2, 3, 0, -1, 0, 5), 'die Schaufel gräbt keine Palette ab');
  s.conts.at(-1).load = {}; const t = g.dispatch({ type: 'unstackBars', id: P.id }); check(t.ok && Math.abs(t.kg - 130) < 0.01 && !s.heaps.includes(P), 'alles wieder aufgeladen: die leere Palette ist weg'); s.conts.at(-1).load = { eisenbarren: 100 };
  const q = g.dispatch({ type: 'stackBars', x: 9, y: 0, z: 9 }); s.heaps.at(-1).load.eisenbarren = PAL.cap - 30; s.conts.at(-1).load = { eisenbarren: 100 }; const v = g.dispatch({ type: 'stackBars', id: q.id }); check(v.kg === 30 && g.dispatch({ type: 'stackBars', id: q.id }).reason === 'palFull', 'bei 2.000 kg ist die Palette voll, der Rest bleibt bei dir');
  const n = normalizeState(JSON.parse(JSON.stringify(s))); check(n.heaps.some((h) => h.pal && h.load.eisenbarren === PAL.cap), 'Paletten werden gespeichert'); }
{ const s = { heaps: [] }; for (let i = 0; i < HEAP.max + 5; i++) s.heaps.push({ id: i, x: i * 5, y: 0, z: 0, load: i === 0 ? { goldbarren: 8 } : { erde: 10 + i }, ...(i === 0 ? { pal: 1 } : {}) }); compact(s); check(s.heaps.length === HEAP.max && s.heaps[0].pal && !s.heaps[0].load.erde, 'viele Haufen: die Palette bleibt unangetastet'); }
// Band über einer Palette
{ const [s, g] = fresh(); s.heaps = [{ id: 1, x: 0, y: 0, z: 1.4, yaw: 0, pal: 1, load: { eisenbarren: 1000 } }]; s.nextHeap = 2; const b = { t: 'band', id: 1, x: 0, y: 0, z: 0, yaw: 0, len: 2, load: { eisenbarren: 20 } }; s.placed.push(b); const lo = new Logistics(g, () => []); g.beltLevel = () => 0; for (let i = 0; i < 200; i++) lo.tick(0.1); check(s.heaps.length === 1 && Math.abs(s.heaps[0].load.eisenbarren - 1020) < 0.1, `Band füllt die Palette (${s.heaps[0].load.eisenbarren} kg)`); }
// Bohrmaschine und Mechaniker
{ const [s, g] = fresh(), p = { t: 'tbm', id: 7, x: 0, y: -160, oy: 0, z: 0, yaw: 0, on: false }; s.placed.push(p); s.bore = { stage: 0, stock: {} }; s.heaps = [{ id: 1, x: 4, y: 0, z: 0, pal: 1, load: { eisenbarren: 25 } }, { id: 2, x: 30, y: 0, z: 0, pal: 1, load: { eisenbarren: 500 } }]; s.nextHeap = 3; s.carry = { eisenbarren: 5 };
  check(palletsAt(s, p).length === 1 && g.barsReady({ eisenbarren: 40 }, p) === 30, 'die Maschine sieht deine Hände und die Palette daneben, nicht die ferne'); const r = g.dispatch({ type: 'boreBars', index: s.placed.indexOf(p) }); check(r.ok && r.kg === 30 && s.bore.stock.eisenbarren === 30 && s.heaps.length === 1 && !s.carry.eisenbarren, 'sie verbraucht beides');
  const S = sideStock(s); check(S.length === 1 && S[0].pal && S[0].load.eisenbarren === 30 && S[0].y === 0, 'gelieferte Barren liegen geordnet neben dem Startgerüst'); check(s.heaps.length === 1, 'und zählen nicht als Haufen');
  s.mech = 1; p.srv = { k: 0, from: 150, at: 162, n: 0 }; p.fix = {}; for (let i = 0; i < MECH.time + 2; i++) mechTick(s, 1, () => {}); check(s.heaps[0].load.eisenbarren === 470 && p.srv.n === 1, 'der Mechaniker holt Barren auch von Paletten'); }
// Modelle
{ const I = ingot(); let out = 0; for (let i = 0; i < I.positions.length; i += 3) { const m = I.normals[i] * I.positions[i] + I.normals[i + 1] * (I.positions[i + 1] - BAR.h / 2) + I.normals[i + 2] * I.positions[i + 2]; if (m > 0) out++; } check(out === I.positions.length / 3 && Math.hypot(...I.normals.slice(0, 3)) > 0.99, 'Barrenmodell: alle Flächen zeigen nach außen');
  const a = tubBars(0.3, 0.25, () => 0.22, () => 0.33), b = tubBars(1, 0.25, () => 0.22, () => 0.33); check(a.length < b.length && b.every((q) => Math.abs(q.x) < 0.25 && Math.abs(q.z) < 0.36), `Schubkarre: ${a.length} → ${b.length} Barren, alle in der Wanne`); check(bucketBars(1, 0.1, 0.25).length === 7 && bucketBars(0.05, 0.1, 0.25).length === 1, 'Eimer: 1 bis 7 Barren'); }
done();
