// Beim Laden eines Spielstands müssen auch tief gegrabene Bereiche Gelände-Stücke bekommen
// (früher wurden nur die Reihen an der Ursprungsoberfläche gebaut → graue Löcher bis zum nächsten Schlag).
import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
const gen = makeGenerator(7), g = new VoxelGrid(gen), top = g.heightAt(2, 3);
const boxes = [];
for (let y = top; y > top - 30; y -= 0.4) { const b = g.dig(2, y, 3, 1.2, 3); if (b) boxes.push(b); }
const vox = JSON.parse(JSON.stringify(g.exportPages()));
const g2 = new VoxelGrid(gen); g2.importPages(vox);
const have = new Set([...g2.dugChunks()].map(([a, b, c]) => a + '_' + b + '_' + c));
const want = new Set(); for (const b of boxes) for (const k of g.chunksForBox(b)) want.add(k);
const miss = [...want].filter((k) => !have.has(k));
check(miss.length === 0, 'alle beim Graben betroffenen Stücke sind nach dem Laden dabei ' + miss.slice(0, 5).join(','));
// Stücke unterhalb der Reihen, die buildAll() von der Ursprungsoberfläche aus baut
const a0 = Math.floor((2 - g2.x0) / g2.vs / 15), c0 = Math.floor((3 - g2.z0) / g2.vs / 15), [, bTop] = g2.surfaceRows(a0, c0);
const deeper = [...g2.dugChunks()].filter(([a, b, c]) => a === a0 && c === c0 && b < bTop);
check(deeper.length > 0, 'es gibt gegrabene Stücke unterhalb der Oberflächenreihen (' + deeper.length + ')');
check([...new VoxelGrid(gen).dugChunks()].length === 0, 'ohne gegrabene Seiten gibt es nichts nachzubauen');
done();
