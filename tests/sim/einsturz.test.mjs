import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState, CAVE } from '../../src/game/game.js';
// 0.5.107: Einstürze überarbeitet – ab 35 m, 8 s Warnung, Spieler und Gebautes werden nie verschüttet
function setup(depth) {
  const gen = makeGenerator(3), g = new VoxelGrid(gen);
  const s = newState(3); s.tools = ['haende', 'spaten', 'spitzhacke']; s.tool = 'spaten'; s.minute = 600;
  const world = { insideProperty: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y, ceilingAbove: (x, y, z, m) => !!g.raycast(x, y, z, 0, 1, 0, m, 0.1) };
  const game = new Game(s, world), ev = []; game.on((e) => { if (['caveWarn', 'cavein', 'caveHold'].includes(e.type)) ev.push(e); });
  const ty = g.heightAt(2, 2) - depth;
  for (let x = 1; x < 6; x += 0.4) g.dig(x, ty, 2, 0.9, 3);
  for (let x = 1; x < 6; x += 0.4) { game.digCooldown = 0; s.stamina = 100; s.carry = {}; game.dispatch({ type: 'dig', x, y: ty + 0.3, z: 2.4 }); }
  return { g, s, game, ev, ty };
}
check(CAVE.minDepth === 35 && CAVE.warn === 8, 'Einstürze ab 35 m, Warnzeit 8 s');
{
  const { s, game, ev } = setup(20);
  for (let i = 0; i < 120; i++) game.caveTick(0.1);
  check(!Object.keys(s.cave || {}).length && !ev.length, 'Stollen in 20 m Tiefe: keine Gefahr, kein Einsturz');
}
{
  const { s, game, ev, g, ty } = setup(40);
  check(Object.keys(s.cave || {}).length > 0, 'Stollen in 40 m Tiefe ohne Stütze wird instabil');
  for (let i = 0; i < 75; i++) game.caveTick(0.1);
  check(ev.some((e) => e.type === 'caveWarn') && !ev.some((e) => e.type === 'cavein'), 'nach 7,5 s: nur Warnung, noch kein Einsturz');
  for (let i = 0; i < 10; i++) game.caveTick(0.1);
  check(ev.some((e) => e.type === 'cavein'), 'nach 8 s bricht die Decke ein');
  const after = g.sample(3, ty + 0.8, 2);
  check(after > -0.9, 'Geröll füllt den Stollen teilweise wieder (Dichte ' + after.toFixed(2) + ')');
  check(s.health === 100 || s.health === undefined || s.health >= 100, 'kein Schaden für den Spieler');
}
{
  const { s, game, ev, g, ty } = setup(40);
  game.player = { x: 3, y: ty - 0.6, z: 2 };
  for (let i = 0; i < 200; i++) game.caveTick(0.1);
  const near = ev.filter((e) => e.type === 'cavein' && Math.hypot(e.x - 3, e.z - 2) < 1.6);
  check(ev.some((e) => e.type === 'caveHold') && !near.length, 'Spieler steht drunter: Decke hält, solange er da ist (niemand wird verschüttet)');
  game.player = { x: 30, y: ty, z: 30 };
  for (let i = 0; i < 20; i++) game.caveTick(0.1);
  check(ev.some((e) => e.type === 'cavein'), 'sobald der Spieler weg ist, bricht sie ein');
}
{
  const { s, game, ev, g, ty } = setup(40);
  const lore = { t: 'band', x: 3, y: ty - 0.6, z: 2, yaw: Math.PI / 2, len: 6, h: 0, load: {} };
  s.placed.push(lore);
  const nd = s.digs.length;
  for (let i = 0; i < 120; i++) game.caveTick(0.1);
  const cav = ev.filter((e) => e.type === 'cavein');
  check(cav.length > 0 && cav.every((e) => e.spared), 'Gebautes im Stollen: Decke bricht, aber kein Geröll auf das Gebaute');
  check(s.placed.includes(lore) && !s.digs.slice(nd).some((d) => d[4] < 0 && Math.hypot(d[0] - 3, d[2] - 2) < 2), 'Band bleibt heil und wird nicht zugeschüttet');
}
{
  // hard rock holds much longer than soil
  const g0 = new Game(newState(1), { insideProperty: () => true });
  check(g0.caveLimit('granit') > g0.caveLimit('kalkstein') && g0.caveLimit('kalkstein') > g0.caveLimit('erde'), 'härteres Gestein hält länger');
}
done();
