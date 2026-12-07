import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Builder } = await import('../../src/game/building.js');
const gen=makeGenerator(5), g=new VoxelGrid(gen);
const B=Object.create(Builder.prototype); B.grid=g;
const x=5,z=-5, y=g.heightAt(x,z), y2=g.heightAt(x,z+2);
check(!B.groundUnder({t:'gleis',x,y,z,yaw:0,h:+(y2-y).toFixed(2)}), 'Gleis auf festem Boden erlaubt');
check(B.groundUnder({t:'gleis',x,y:y+0.6,z,yaw:0,h:0}) === 'noGround', 'schwebendes Gleis abgelehnt');
check(B.groundUnder({t:'gleis',x,y:y-0.5,z,yaw:0,h:0}) === 'noGround', 'eingegrabenes Gleis abgelehnt');
// dig a hole in the middle
for (let i=0;i<4;i++) g.dig(x,y-0.2,z+1,0.6,3);
check(B.groundUnder({t:'gleis',x,y,z,yaw:0,h:+(y2-y).toFixed(2)}) === 'noGround', 'Gleis über einem Loch abgelehnt');

// ---- checks ----

done();
