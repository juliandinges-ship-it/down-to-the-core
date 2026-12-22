// 0.5.234: Licht am Schaufelradbagger auch tagsüber in der Tiefe, offene Gruben sind heller als Schächte
import { check, done } from './_helpers.mjs';
const { sradDark } = await import('../../src/game/srad.js');
const { openSky, underground } = await import('../../src/render/himmel.js');
const { makeGenerator } = await import('../../src/world/generator.js'); const { VoxelGrid } = await import('../../src/world/voxel.js');
const p = (d) => ({ t: 'srad_a', oy: 0, ry: 0, y: -d });
check(sradDark(p(0), 0) === 0 && sradDark(p(1), 0) === 0, 'am Tag an der Oberfläche: aus');
check(sradDark(p(4), 0) > 0.3 && sradDark(p(8), 0) === 1 && sradDark(p(100), 0) === 1, 'am Tag in der Grube: an, je tiefer desto heller');
check(sradDark(p(0), 1) === 1 && sradDark(p(4), 0.9) === 0.9, 'nachts wie bisher');
const g = new VoxelGrid(makeGenerator(3)), h = (x, z) => g.heightAt(x, z);
const eye = (x, z) => { const r = g.raycast(x, h(x, z) + 1, z, 0, -1, 0, 40, 0.05); return [x, r.y + 1.6, z]; };
check(openSky(g, 0, h(0, 0) + 1.6, 0) > 0.95, 'auf der Wiese: ganz offener Himmel');
for (let d = 0; d < 8; d += 0.4) g.dig(-12, h(-12, -12) - d, -12, 1, 4);
const shaft = openSky(g, ...eye(-12, -12)); check(shaft < 0.2, `enger Schacht: kaum Himmel (${shaft.toFixed(2)})`);
for (let x = 2; x <= 16; x += 1) for (let z = 2; z <= 16; z += 1) for (let d = 0; d < 5; d += 0.7) g.dig(x, h(x, z) - d, z, 1.3, 4);
const pit = openSky(g, ...eye(9, 9)); check(pit > 0.8, `breite Grube: offener Himmel (${pit.toFixed(2)})`);
check(openSky(g, -12, h(-12, -12) - 30, -12) === 0, 'im Fels: keiner');
check(underground(1, shaft) > 0.9 && underground(1, pit) < 0.4 && underground(0, 1) === 0, 'Schacht bleibt dunkel, Grube bekommt Tageslicht');
done();
