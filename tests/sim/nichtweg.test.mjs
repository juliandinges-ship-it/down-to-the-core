import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
// 0.5.101: Gebautes verschwindet nie von selbst – auch Schienen und Maschinen ohne Boden bleiben stehen
const gen = makeGenerator(7), g = new VoxelGrid(gen);
const s = newState(7);
const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a) });
const B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, objs: [], col: [] });
const y0 = g.heightAt(0, 0) + 30; // weit über dem Boden: kein fester Grund
s.placed.push({ t: 'gleis', x: 0, y: y0, z: 0, yaw: 0, len: 2, id: 1 });
s.placed.push({ t: 'trichter', x: 5, y: y0, z: 0, yaw: 0, id: 2 });
s.placed.push({ t: 'sieb', x: 9, y: y0, z: 0, yaw: 0, id: 3 });
check(!B.supported(s.placed[0]) && !B.supported(s.placed[1]), 'Vorbedingung: Schiene und Trichter haben keinen Boden');
B.checkSupport(game);
check(s.placed.length === 3, 'nach dem Prüflauf steht alles noch (nichts wird still ins Lager gelegt)');
check((s.items.gleis || 0) === 0, 'kein Gleis wurde ungefragt ins Lager zurückgegeben');
done();
