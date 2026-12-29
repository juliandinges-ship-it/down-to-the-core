// 0.5.331: Aufräumen – Trichter nur für Bänder, die auf ihn zeigen; Gleisrand; große Lore und Trichter in der Kurve; Maschinen im Haufen; Mitnehmer am Steilband
import { readFileSync } from 'node:fs';
import { check, done } from './_helpers.mjs';
const { Logistics } = await import('../../src/game/logistics.js'), { Builder } = await import('../../src/game/building.js'), { Game, newState } = await import('../../src/game/game.js');
const { trackBed, pointAt, pieceLen } = await import('../../src/game/rails.js'), { onRails, besideTrack } = await import('../../src/game/gleisabstand.js');
const { heapChunks, carsAt } = await import('../../src/render/haufenform.js'), { heapSize } = await import('../../src/game/haufen.js');
const src = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');

// Band und Trichter
const link = (hx, hz, yaw = 0) => { const s = newState(1), g = new Game(s, { insideProperty: () => true }), L = new Logistics(g, () => []), b = { t: 'band', x: 0, y: 0, z: 0, yaw, len: 2, h: 0, load: {} }, h = { t: 'trichter', x: hx, y: 0, z: hz, yaw: 0, load: {}, top: 0 };
  s.placed.push(b, h); const t = L.targetOf(b, L.nodes(), 'out'); return !!(t && t.node === h); };
check(link(0, 1.8) && link(0.5, 1.9) && link(-0.8, 1.7), 'Band zeigt auf den Trichter (auch etwas schief): verbunden');
check(!link(1.1, 1.2) && !link(-1.1, 1.1), 'Band endet nur zufällig neben dem Trichter: nicht verbunden');
check(link(0.4, 0.9) && link(0, 1), 'Bandende direkt über der Öffnung: immer verbunden');

// Gleis: Schwellenenden und oberste Bodenschicht
{ const p = { t: 'gleis', x: 0, y: 0, z: 0, yaw: 0, len: 4, h: 0 }, B = trackBed(p); check(Math.max(...B.map((q) => Math.abs(q.x))) > 0.4, 'der Boden zählt bis zu den Enden der Schwellen');
  // am Rand entlang kratzen, so oft es geht
  const { makeGenerator } = await import('../../src/world/generator.js'), { VoxelGrid } = await import('../../src/world/voxel.js'), gen = makeGenerator(7);
  for (const [name, rail] of [['gerade', { t: 'gleis', yaw: 0.6, len: 4, h: 0 }], ['Kurve', { t: 'gleis_kurve', yaw: 0.2, r: 3, a: Math.PI / 2, h: 0 }]]) {
    const g = new VoxelGrid(gen), r = { x: 3, z: 3, ...rail }; r.y = g.heightAt(3, 3); const b = Object.create(Builder.prototype); b.grid = g; b.game = { s: { placed: [r] } };
    const had = trackBed(r).filter((q) => g.solid(q.x, q.y - 0.12, q.z)); let n = 0;
    for (let k = 0; k < 12; k++) for (let s = 0.1; s < pieceLen(r); s += 0.35) for (const w of [-1.3, -0.95, -0.7, 0.7, 0.95, 1.3]) { const P = pointAt(r, s), x = P.x + Math.cos(P.yaw) * w, z = P.z - Math.sin(P.yaw) * w, y = g.heightAt(x, z) - 0.1; if (y < r.y - 2) continue; if (!b.undermines(x, y, z, 0.6, 0.8)) { g.dig(x, y, z, 0.6, 0.8); n++; } }
    const lost = had.filter((q) => !g.solid(q.x, q.y - 0.12, q.z)).length; check(n > 20 && lost === 0, `${name}: ${n}× daneben gegraben, unter den Schwellen fehlt nichts (${lost} von ${had.length})`); } }

// Trichter an der Außenseite einer Kurve
{ const K = { t: 'gleis_kurve', x: 0, y: 0, z: 0, yaw: 0, r: 3, a: Math.PI / 2, h: 0 }, P = [K], M = pointAt(K, pieceLen(K) / 2), out = [-Math.cos(M.yaw), Math.sin(M.yaw)];
  const from = { x: M.x + out[0] * 3, z: M.z + out[1] * 3 }, h = { t: 'trichter', x: M.x + out[0] * 0.3, y: 0, z: M.z + out[1] * 0.3, yaw: Math.atan2(out[0], out[1]), top: 1 }, q = besideTrack(h, P, from), d = q && Math.hypot(q.x - M.x, q.z - M.z);
  check(q && !onRails(q, P) && d < 2.05, `Trichter außen an der Kurve: ${d && d.toFixed(2)} m, die Lore kippt noch hinein (bis 2,05 m)`);
  check(/T\.r \|\| 2\.05/.test(src('game/rails.js')), 'Kippweite 2,05 m'); }

// Haufen: die Steine liegen um die Maschine herum
{ const h = { id: 7, x: 0, y: 0, z: 0, load: { feldstein: 700 } }, M = [{ t: 'sieb', x: 0.9, y: 0, z: 0.2, yaw: 0.4 }], S = heapSize(700), cars = carsAt(h, M), c = cars[0];
  check(cars.length === 1 && c.solid, 'die Maschine zählt als Hindernis');
  const inside = (L) => L.filter((k) => { if (k.core || k.y > c.top) return false; const x = k.x - c.x, z = k.z - c.z; return Math.abs(x * c.cos - z * c.sin) < c.w - 0.02 && Math.abs(x * c.sin + z * c.cos) < c.l - 0.02; }).length;
  const a = inside(heapChunks(h)), b = inside(heapChunks(h, 1, null, cars)); check(a > 5 && b === 0, `Steine in der Maschine: vorher ${a}, jetzt ${b}`);
  check(carsAt(h, [{ t: 'grubenlampe', x: 0, y: 0, z: 0 }]).length === 0, 'kleine Dinge wie Lampen zählen nicht'); }

check(/Number\.isFinite\(engine\.getFps\(\)\)/.test(src('main.js')), 'keine „Infinity FPS“ mehr');
check(/cleats\.begin/.test(src('game/building.js')) && /const nc = real \? 0/.test(src('render/belt.js')), 'Steilband: Mitnehmer laufen mit, die festen sind weg');
done();
