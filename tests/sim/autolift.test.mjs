import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Builder } = await import('../../src/game/building.js');
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, loadSum } = await import('../../src/game/logistics.js');
const gen=makeGenerator(5), g=new VoxelGrid(gen);
const cx=3, cz=3, top=g.heightAt(cx,cz);
for (let y=top; y>top-22; y-=0.25) { g.dig(cx,y,cz,0.8,3); for (const dx of [-0.45,0.45]) for (const dz of [-0.45,0.45]) g.dig(cx+dx,y,cz+dz,0.75,3); }
const s=newState(1); s.minute=600; s.money=0;
const game=new Game(s,{ insideProperty:()=>true, materialAt:()=> 'kalkstein', dig:()=>true, depthAt:()=>20 });
const lift={t:'aufzug',x:cx,y:top,z:cz,yaw:0,py:0};
const fy=top-20; // tunnel level
s.placed.push(lift, {t:'trichter',x:cx-3.9,y:fy,z:cz,yaw:Math.PI/2}, {t:'band',x:cx-2.0,y:fy,z:cz,yaw:Math.PI/2}, {t:'band',x:cx+2.15,y:top,z:cz,yaw:Math.PI/2}, {t:'abwurf',x:cx+4.2,y:top,z:cz,yaw:0});
// hopper filled with mixed material
s.placed[1].load={kalkstein:80, kupfererz:20};
const B=Object.create(Builder.prototype); B.grid=g; B.game=game;
const o={ lift:{p:lift,y:0,bottom:B.scanBottom(cx,top,cz,0),target:null}, node:{}, p:lift }; B.objs=[o];
const L=new Logistics(game, ()=>[o.lift]);
// call lift down to the tunnel level once (player would do this or the first auto trip)
// no manual call: lift must find the belt level itself
const ctrl={x:100,y:100,z:100,vy:0};
let t=0, money0=s.money; const log=[];
for (; t<240; t+=0.1) {
  L.tick(0.1);
  const tg=L.autoTarget(o.lift,0.1); if (tg!==null) { B.callLift(o,tg); log.push(`${t.toFixed(1)}s lift -> ${tg.toFixed(1)} (load ${loadSum(lift.load||{}).toFixed(1)})`); }
  B.tickLifts(0.1, ctrl);
}
console.log(log.slice(0,8).join('\n'));
console.log('hopper left', loadSum(s.placed[1].load).toFixed(1), 'belt', loadSum(s.placed[2].load).toFixed(1), 'lift', loadSum(lift.load).toFixed(1), 'money', s.money, 'soldKg', s.stats.soldKg);

// ---- checks ----

check(s.stats.soldKg > 99, 'Auto-Aufzug findet die Bandhöhe selbst und liefert alles ab');

done();
