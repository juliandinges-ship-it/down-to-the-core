import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Controller } from '../../src/player/controller.js';
import { beltColliders } from '../../src/game/building.js';
import { Game, DIG_SIZE } from '../../src/game/game.js';
import { TOOLS } from '../../src/data/catalog.js';
// 0.5.90: belts are solid (walk around, jump over, crouch underneath) and a strike digs a bigger hole for the same kg
const flat = { sample: (x, y, z) => -y }; // flat ground at y = 0
const walk = (c, dx, steps = 40) => { let moved = 0; for (let i = 0; i < steps; i++) if (c.tryMove(c.x + dx, c.z)) moved++; return moved; };

// ---- a belt on the ground across the way (runs along z at x = 2)
const ground = { t: 'band', x: 2, y: 0, z: 0, yaw: 0, len: 6, h: 0, lg: 0 };
const col = [...beltColliders(ground)];
const c = new Controller(flat, col); c.setPos(0, 0, 0);
walk(c, 0.05, 80);
check(c.x < 2 - 0.3, 'Band am Boden: man läuft nicht mehr hindurch (stoppt bei x = ' + c.x.toFixed(2) + ')');
c.y = 0.6; const over = walk(c, 0.05, 40); // in the air above it (jump)
check(over > 10 && c.x > 2.5, 'drüberspringen geht');

// ---- a belt on a trestle: 1.0 m clearance (surface 1.5 m) – crouch under it, standing you bump into it
const high = { t: 'band', x: 2, y: 1.0, z: 0, yaw: 0, len: 6, h: 0, lg: 1.0 };
const c2 = new Controller(flat, beltColliders(high)); c2.setPos(0, 0, 0);
walk(c2, 0.05, 80);
check(c2.x < 1.8, 'hohes Band: aufrecht stößt man mit dem Kopf an');
c2.crouch = true; walk(c2, 0.05, 80);
check(c2.x > 2.5, 'geduckt passt man darunter durch');
c2.crouch = false;
// ---- a belt on a tall trestle: walk under it upright
const tall = { t: 'band', x: 2, y: 2.0, z: 0, yaw: 0, len: 6, h: 0, lg: 2.0 };
const c3 = new Controller(flat, beltColliders(tall)); c3.setPos(0, 0, 0);
walk(c3, 0.05, 80);
check(c3.x > 2.5, 'sehr hohes Band (2 m Gestell): aufrecht darunter durch');

// ---- inclined belt: the colliders follow the slope
const up = { t: 'band', x: 2, y: 1.5, z: 0, yaw: Math.PI / 2, len: 6, h: 3, lg: 1.5 };
const cs = beltColliders(up);
check(cs.length >= 4 && cs[0].maxY < cs[cs.length - 1].maxY - 2, 'schräges Band: Kollision steigt mit (' + cs.length + ' Stücke)');

// ---- stuck inside a belt (landed on it): you can walk out
const c4 = new Controller(flat, beltColliders(ground)); c4.setPos(2, 0, 0);
const out = walk(c4, -0.05, 30);
check(out > 10 && c4.x < 1.3, 'wer im Band steckt, kommt wieder heraus');

// ---- bigger hole per strike, same kg
const T = TOOLS.find((t) => t.id === 'schaufel');
const shaft = (seed) => {
  const gg = new VoxelGrid(makeGenerator(seed));
  const s = newState(seed); s.money = 0;
  const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: (x, y, z, R, a) => !!gg.dig(x, y, z, R, a) });
  game.handsCap = () => 1000; // carry everything – only the hole size matters here
  s.tools.push('schaufel'); s.tool = 'schaufel';
  const x = 5, z = 5, top = gg.heightAt(x, z);
  const floorAt = () => { const h = gg.raycast(x, top + 1, z, 0, -1, 0, 30, 0.02); return h ? h.y : top - 30; };
  let n = 0, kg = 0;
  while (top - floorAt() < 2 && n < 300) { game.digCooldown = 0; s.stamina = 999; const r = game.dispatch({ type: 'dig', x, y: floorAt() - 0.05, z }); if (!r.ok) { console.log('  ', r.reason); break; } kg = r.kg; n++; }
  return { n, kg, s };
};
const keep = { ...DIG_SIZE };
DIG_SIZE.radius = 1; DIG_SIZE.depth = 1; const before = shaft(3);
Object.assign(DIG_SIZE, keep); const now = shaft(3);
console.log('  Schaufel, 2 m tief an einer Stelle: vorher ' + before.n + ' Schläge, jetzt ' + now.n + ' · kg pro Schlag vorher ' + before.kg + ', jetzt ' + now.kg);
check(now.n > 0 && now.n * 1.8 <= before.n, 'Loch pro Schlag deutlich größer (mind. 1,8× schneller in die Tiefe)');
check(now.kg === before.kg, 'Ertrag pro Schlag bleibt gleich (' + now.kg + ' kg)');
check(Math.abs(now.s.digs[0][3] - T.radius * DIG_SIZE.radius) < 0.01, 'gespeicherte Grabung nutzt den großen Radius (Laden stellt das Loch richtig her)');

done();
