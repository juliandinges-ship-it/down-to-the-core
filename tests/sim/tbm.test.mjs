import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
Math.random = () => 0.5; // (no lucky finds here: they would add money)
const gen=makeGenerator(2), g=new VoxelGrid(gen);
const s=newState(2); s.money=0;
const game=new Game(s,{ insideProperty:()=>true, materialAt:(x,y,z)=>gen.materialAt(x,y,z,g.heightAt(x,z)), dig:(x,y,z,R,a)=>!!g.dig(x,y,z,R,a), depthAt:(x,y,z)=>g.heightAt(x,z)-y });
const top=g.heightAt(0,0);
s.placed.push({t:'generator',x:4,y:top,z:0,fuel:50},{t:'generator',x:5,y:top,z:0,fuel:50},{t:'generator',x:6,y:top,z:0,fuel:50});
game.dispatch({type:'place',item:'tbm',x:0,y:top,z:0,yaw:0}); // fails without item
s.gear.push('tbm2','tbm3','tbm4'); s.items.tbm=1; s.bore.stage=8; game.dispatch({type:'place',item:'tbm',x:0,y:top,z:0,yaw:0});
const tb=s.placed.find(p=>p.t==='tbm'); game.dispatch({type:'tbmToggle',index:s.placed.indexOf(tb)});
// without a belt: the buffer fills up, nothing is sold
const L=new Logistics(game,()=>[]);
for(let t=0;t<30;t+=0.25){ game.powerTick(0.25); game.tbmTick(0.25); L.tick(0.25); }
const noBelt={state:tb.state}, noBeltMoney=s.money;
// belt from the TBM's output (start point, +z) into a drop pit; belt motor ×8 carries more than it bores
s.placed.push({t:'band',x:0,y:top,z:2.6,yaw:0,len:2,load:{}}, {t:'abwurf',x:0,y:top,z:4.4,yaw:0,load:{}});
s.gear.push('band4');
let t=0; for(;t<200;t+=0.25){ game.powerTick(0.25); game.tbmTick(0.25); L.tick(0.25); }
console.log('after 200 s: TBM depth', (top-tb.y).toFixed(1),'m state', tb.state,'money', s.money.toFixed(2),'fuel', s.placed[0].fuel, 'goal idx', s.goal);
check(s.money > 1000, 'Ausbeute läuft übers Band in die Annahme (' + s.money.toFixed(0) + ' €)');
check(noBeltMoney === 0 && noBelt.state === 'full', 'ohne Band wird nichts verkauft – Speicher läuft voll');
check(top - tb.y > 40, 'bohrt in 200 s über 40 m tief ('+(top-tb.y).toFixed(0)+' m)');
// test core end quickly: jump machine to near the core with plenty of fuel and power via a local generator
tb.y=-2995; s.placed[0].fuel=50; s.placed.push({t:'geothermie',x:4,y:-2995,z:0}); for(let i=0;i<100;i++){ game.powerTick(0.5); game.tbmTick(0.5); L.tick(0.5); }
console.log('near core: state', tb.state, 'on', tb.on, 'coreSold', s.stats.coreSold);

// ---- checks ----

check(top - 40 > -1e9 && (top - tb.y) < 1e9, 'Werte gültig');
check(tb.state === 'core' && !tb.on, 'Tunnelbohrmaschine stoppt am Erdkern');
check((s.stats.coreSold || 0) > 0, 'Kernmetall wird verkauft');

done();
