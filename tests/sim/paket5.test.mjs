import { check, done } from './_helpers.mjs';
import { readFileSync, existsSync } from 'fs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder, beltColliders } from '../../src/game/building.js';
import { Game, newState } from '../../src/game/game.js';
// 0.5.107: Förderband-Neubau (Beine überall wo Boden ist, Gelenk nicht breiter als das Band, Materialbett) und Licht (Foto-Himmel, SSAO auf Hoch)
const gen = makeGenerator(7), g = new VoxelGrid(gen);
const s = newState(7);
const game = new Game(s, { insideProperty: () => true });
const B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const X = 8, Z = 2, y0 = g.heightAt(X, Z);
const belt = { t: 'band', x: X, y: y0, z: Z, yaw: 0, len: 10, h: 0 };
const legs0 = B.beltLegs(belt);
check(legs0.length === 6, 'Band 10 m: 6 Stützpunkte (etwa alle 2 m)');
check(legs0.every((l) => l.len > 0.1 && l.len < 0.8), 'auf dem Boden: kurze Beine (' + legs0.map((l) => l.len).join(' / ') + ' m)');
// dig a 3 m deep pit under the middle third of the belt
for (let z = Z - 1.5; z <= Z + 1.5; z += 0.4) for (let y = y0 - 0.2; y > y0 - 3.2; y -= 0.4) g.dig(X, y, z, 0.9, 3);
const legs1 = B.beltLegs(belt);
const mid = legs1.filter((l) => Math.abs(l.s) < 1.3), side = legs1.filter((l) => Math.abs(l.s) > 3);
check(mid.length >= 1 && mid.every((l) => l.len > 2.2), 'über der Grube reichen die Beine bis zum neuen Boden (' + mid.map((l) => l.len).join(' / ') + ' m)');
check(side.every((l) => l.len < 0.8), 'an den Enden bleiben sie kurz');
check(legs0.map((l) => l.len).join() !== legs1.map((l) => l.len).join(), 'Änderung wird erkannt (Band wird neu gebaut)');
// a belt over a deep gap: no legs in the air
const high = { t: 'band', x: X - 14, y: g.heightAt(X - 14, Z) + 12, z: Z, yaw: 0, len: 4, h: 0 };
check(B.beltLegs(high).length === 0, 'mehr als ~8,5 m Luft darunter: keine Beine ins Leere');
check(beltColliders({ ...belt, heavy: 1 })[0].r > beltColliders(belt)[0].r, 'Schwerlastband ist breiter (auch beim Drumherumlaufen)');
const mdl = readFileSync(new URL('../../src/render/models.js', import.meta.url), 'utf8');
const bandSrc = mdl.slice(mdl.indexOf("type === 'band'"), mdl.indexOf("type === 'sieb'"));
check(/cyl\('bJoint', W, W,/.test(bandSrc) && !/bHub/.test(bandSrc), 'Gelenk: runde Bandfläche genau so breit wie das Band (keine überstehende Trommel)');
check(/L \+ OV/.test(bandSrc), 'Abschnitte überlappen leicht – keine Stufen/Spalten an den Übergängen');
const bld = readFileSync(new URL('../../src/game/building.js', import.meta.url), 'utf8');
check(/makeBed\(/.test(bld) && /nl = 2;/.test(bld), 'durchgehendes Materialbett statt vieler Einzelhaufen');
const main = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
check(/hoch: \{[^}]*ssao: true/.test(main) && /hoch: \{[^}]*cascades: 3/.test(main), '„Hoch“: Umgebungsverdeckung (SSAO) und 3 Schattenstufen');
check(/mittel: \{[^}]*ssao: false/.test(main) && /niedrig: \{[^}]*ssao: false/.test(main), '„Mittel“/„Niedrig“ bleiben leicht');
check(existsSync(new URL('../../assets/sky/sky_day.jpg', import.meta.url)) && /skyDome/.test(main), 'Foto-Himmel mit Wolken (CC0) am Tag');
done();
