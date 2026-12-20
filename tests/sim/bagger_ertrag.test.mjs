// 0.5.202: Der Tunnelbagger bringt nur Ertrag für Fels, der wirklich entfernt wird (Variante A)
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { BAGGER } from '../../src/game/logistics.js';
const gen = makeGenerator(3), g = new VoxelGrid(gen);
const X = -5, Z = 0, top = g.heightAt(X, Z);
const mk = () => {
  const s = newState(3); s.money = 100000; s.items.bagger = 1;
  const game = new Game(s, { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), removedFrac: (x, y, z, R, a, st) => g.removedFraction(x, y, z, R, a, st), depthAt: (x, y, z) => g.heightAt(x, z) - y });
  game.dispatch({ type: 'place', item: 'bagger', x: X, y: top - 10, z: Z, yaw: 0 });
  const b = s.placed.find((p) => p.t === 'bagger'); game.dispatch({ type: 'baggerSet', index: s.placed.indexOf(b), len: 20, slope: 0, band: false });
  return { s, game, b };
};
// one pass of the whole tunnel; returns kg dug
const pass = (game, b) => { const k0 = game.s.stats.dugKg; b.u = 0; b.x = X; b.z = Z; b.y = top - 10; b.ox = X; b.oy = top - 10; b.oz = Z; let r = 'ok', n = 0; while (r === 'ok' && b.u < b.len - 1e-6 && n++ < 200) r = game.baggerStep(b); return game.s.stats.dugKg - k0; };

check(typeof g.removedFraction === 'function', 'VoxelGrid kann den Anteil neu entfernten Fels messen');
const { s, game, b } = mk();
const full = BAGGER.kgStep * 20 / BAGGER.step;                // 3600 kg bei vollem Ertrag
const k1 = pass(game, b);
check(k1 > full * 0.8 && k1 <= full + 1e-6, `erster Durchgang durch unberührten Fels: nahe am vollen Ertrag (${k1.toFixed(0)} von ${full} kg)`);
const k2 = pass(game, b);
check(k2 < k1 * 0.6, `zweiter Durchgang durch denselben Stollen bringt höchstens die Hälfte (nur das Aufweiten) (${k2.toFixed(0)} kg statt ${k1.toFixed(0)} kg)`);
const k3 = pass(game, b); const k5 = (pass(game, b), pass(game, b));
check(k5 < k1 * 0.1, `fünfter Durchgang bringt praktisch nichts mehr (${k5.toFixed(0)} kg)`);
check(k3 < k1 * 0.25, `dritter Durchgang bringt nur noch wenig (${k3.toFixed(0)} kg)`);
// neuer Stollen daneben (8 m daneben) bringt wieder vollen Ertrag
{ b.z = Z; const k0 = s.stats.dugKg; b.u = 0; b.x = X + 8; b.oz = Z; b.ox = X + 8; b.oy = top - 10; b.y = top - 10; let r = 'ok', n = 0; while (r === 'ok' && b.u < b.len - 1e-6 && n++ < 200) r = game.baggerStep(b); const k4 = s.stats.dugKg - k0; check(k4 > k1 * 0.8, `neuer Stollen daneben bringt wieder vollen Ertrag (${k4.toFixed(0)} kg)`); }
// Welt ohne removedFrac (Altverhalten): voller Ertrag
{ const s2 = newState(3); s2.money = 1e5; s2.items.bagger = 1; const g2 = new VoxelGrid(gen);
  const game2 = new Game(s2, { insideProperty: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g2.dig(x, y, z, R, a), depthAt: () => 5 });
  game2.dispatch({ type: 'place', item: 'bagger', x: X, y: top - 10, z: Z, yaw: 0 }); const b2 = s2.placed[0]; game2.dispatch({ type: 'baggerSet', index: 0, len: 4, slope: 0, band: false });
  const k = pass(game2, b2); check(Math.abs(k - BAGGER.kgStep * 4 / BAGGER.step) < 1e-6, 'ohne Messfunktion bleibt der Ertrag voll'); }
done();
