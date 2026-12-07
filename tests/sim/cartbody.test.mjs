import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Controller } from '../../src/player/controller.js';
import { Builder } from '../../src/game/building.js';
// a mine cart is solid: you cannot walk through it – unless you are pushing it
const gen = makeGenerator(3), g = new VoxelGrid(gen);
const x = 4, z = -4, y = g.heightAt(x, z);
const cart = { t: 'lore', x, y, z, yaw: 0, load: {} };
const col = [];
const B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, col, objs: [{ p: cart, node: { position: { set() {} }, rotation: {}, metadata: null } }], game: { s: { placed: [cart] } } });
B.syncRail();
const c = new Controller(g, col);
const walk = () => { c.setPos(x - 2.5, y + 0.05, z); for (let i = 0; i < 90; i++) c.update(1 / 30, { mx: 1, mz: 0 }, 3); return c.x; };
const x1 = walk();
check(x1 < x - 0.6, 'Spieler läuft nicht durch die Lore (bleibt bei x=' + x1.toFixed(2) + ')');
B.pushing = new Set([cart]); B.syncRail();
const x2 = walk();
check(x2 > x1 + 0.3, 'beim Schieben blockiert die eigene Lore nicht');
// a cart deep below does not block you on the surface
B.pushing = null; cart.y = y - 20; B.syncRail();
const x3 = walk();
check(x3 > x + 1, 'Lore 20 m tiefer blockiert an der Oberfläche nicht');
done();
