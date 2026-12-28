// 0.5.266: Boden unter den Oberflächenteilen der Bagger ist geschützt; Gestein und Erze an den Wänden; Dunst unter Tage
import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Builder } = await import('../../src/game/building.js');
const { sradInit, sradOut, rimPoints, toWorld, carve } = await import('../../src/game/srad.js');
const { rimPointsOf, liftPoint, SCHACHT } = await import('../../src/game/schacht.js');
const { rockOf, HOST, KIND } = await import('../../src/world/gestein.js');
const { MATERIALS } = await import('../../src/data/catalog.js');
const { LOOK, lookAt } = await import('../../src/render/licht.js');
const gen = makeGenerator(7);
const world = (placed, shafts = []) => { const g = new VoxelGrid(gen), b = Object.create(Builder.prototype); b.grid = g; b.game = { s: { placed, shafts } }; return { g, b }; };
// dig like a player who does not give up: from above and sideways, all around the parts
const storm = (g, b, x0, z0, y, r) => { let no = 0, yes = 0; for (let n = 0; n < 3; n++) for (let dy = 0; dy >= -3; dy -= 0.6) for (let a = -r; a <= r; a += 0.8) for (let c = -r; c <= r; c += 0.8) { const q = [x0 + a, y + dy, z0 + c, 0.7, 0.9]; if (b.undermines(...q)) no++; else if (g.dig(...q)) yes++; } return [no, yes]; };

for (const t of ['srad_a', 'srad_b']) for (const two of t === 'srad_b' ? [0, 1] : [0]) {
  const p = { t, x: 0, z: 0, yaw: 0.4 }, { g, b } = world([p]), y = g.heightAt(0, 0);
  sradInit(p, { oy: y, ry: y }, null); if (two) p.two = 1;
  const u = sradOut(p), yaw = Math.PI / 2 + 0.4 + Math.PI, band = { t: 'band', x: u.x + Math.sin(yaw) * 3, y: u.y, z: u.z + Math.cos(yaw) * 3, yaw, len: 6, h: 0 };
  b.game.s.placed.push(band);
  for (let i = -14; i <= 14; i++) for (let k = -14; k <= 14; k++) g.dig(u.x + i / 2, y + 1.2, u.z + k / 2, 0.9, 2); // level the ground a little
  const pts = [...rimPoints(p), ...Builder.beltGround(band, 4)].filter((q) => g.solid(q.x, q.y, q.z));
  check(pts.length > 60, `${t}${two ? ' zwei Ausläufe' : ''}: es gibt Boden zu schützen (${pts.length} Punkte)`);
  const [no, yes] = storm(g, b, u.x, u.z, y, 5);
  check(no > 20 && pts.every((q) => g.solid(q.x, q.y, q.z)), `${t}: Boden unter Turmkopf, Schaltkasten, Auslauf und erstem Band bleibt (${no}× verweigert)`);
  check(yes > 20, `${t}: rundherum darf gegraben werden (${yes}×)`);
  check(b.undermines(u.x, y - 7, u.z, 0.7, 0.9) === null, `${t}: ein Stollen 7 m tiefer bleibt möglich`);
  check(b.undermines(u.x, y - 0.3, u.z, 0.7, 0.9) === t, `${t}: die Meldung nennt den Bagger`);
}
{ const sh = { id: 1, x: 2, z: 3, yaw: 0.7, soles: [20], bottom: 0, lb: 0 }, { g, b } = world([], [sh]); sh.top = g.heightAt(2, 3);
  g.shaft(sh.x, sh.z, SCHACHT.R, sh.top - 12, sh.top + 2);
  const pts = rimPointsOf(sh).filter((q) => g.solid(q.x, q.y, q.z)), [bx, bz] = liftPoint(sh, -4.1, 1.7);
  const [no] = storm(g, b, bx, bz, sh.top, 3), [n2] = storm(g, b, sh.x, sh.z, sh.top, 4);
  check(pts.length > 100 && no > 5 && n2 > 5 && pts.every((q) => g.solid(q.x, q.y, q.z)), `Schachtkopf: Rand, Geländer und Bunker behalten ihren Boden (${pts.length} Punkte)`);
  check(b.undermines(sh.x + SCHACHT.R + 0.8, sh.top - 8, sh.z, 0.7, 0.9) === null, 'in der Tiefe darf man neben dem Schacht graben'); }

// --- walls
const ORES = Object.keys(HOST);
check(ORES.every((o) => MATERIALS[o] && KIND[o] !== undefined), 'jedes Erz hat Farbe, Glanz und Wirtsgestein');
check(rockOf('erde', 5, null).every((v, i) => v === (i === 3 ? -5 : 0)) && rockOf('kalkstein', 0.5, null).every((v, i) => v === (i === 3 ? -0.5 : 0)), 'Erde und Oberfläche ohne Gesteinsfarbe, nur mit ihrer Tiefe (0.5.319)');
const lum = (m, o) => { const r = rockOf(m, 900, o); return o ? (r[4] + r[5] + r[6]) / 3 / r[7] : (r[0] + r[1] + r[2]) / 3; };
check(lum('basalt') > 0.38, 'Vulkangestein ist nicht schwarz');
check(lum('quarz', ['quarz', 1]) < 0.85 && KIND.quarz < 0.5, 'Quarz leuchtet nicht grell');
{ const [r, g, b] = rockOf('nickelerz', 200, ['nickelerz', 1]).slice(4); check(r > g && g > b && r - b < 0.2, 'Nickelerz ist metallisch hell statt moosgrün'); }
let hits = 0, seen = 0; for (let i = 0; i < 60000 && hits < 40; i++) { const x = (i * 7.3) % 60 - 30, z = (i * 3.1) % 50 - 25, y = -80 - (i % 700); const m = gen.materialAt(x, y, z, 0); if (HOST[m]) { hits++; const o = gen.oreNear(x, y, z, 0); if (o && o[1] >= 0.45) seen++; } }
check(hits >= 20 && seen >= hits * 0.95, `wo Erz abgebaut wird, zeigt es die Wand auch (${seen}/${hits})`);

// --- air
const pit = lookAt(1, 0, 0, LOOK, 1, true), deep = lookAt(1, 0, 1, LOOK, 1, true), mid = lookAt(1, 0, 1, LOOK, 1, false);
check(pit.fogDensity === LOOK.fog && pit.env === LOOK.env, 'in einer offenen Grube bleibt die Sicht klar');
check(deep.fogDensity === LOOK.mineFog && deep.fog.every((v, i) => Math.abs(v - LOOK.mineAir[i]) < 1e-9) && deep.env < 1, 'tief im Stollen dunkler, staubiger Dunst');
check(mid.env === 1 && mid.hemi === 1, 'auf „Mittel“ bleibt die Helligkeit unter Tage wie bisher');
done();
