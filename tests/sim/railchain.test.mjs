import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Builder } = await import('../../src/game/building.js');
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, loadSum } = await import('../../src/game/logistics.js');
const { Rails, placeFrom, openEnds, buildNet } = await import('../../src/game/rails.js');
const gen=makeGenerator(5), g=new VoxelGrid(gen);
const cx=3, cz=3, top=g.heightAt(cx,cz);
for (let y=top; y>top-22; y-=0.25) { g.dig(cx,y,cz,0.8,3); for (const dx of [-0.45,0.45]) for (const dz of [-0.45,0.45]) g.dig(cx+dx,y,cz+dz,0.75,3); }
const s=newState(1); s.minute=600; s.money=0;
const game=new Game(s,{ insideProperty:()=>true, materialAt:()=> 'kalkstein', dig:()=>true, depthAt:()=>20 });
game.powerUse=()=>({});
const lift={t:'aufzug',x:cx,y:top,z:cz,yaw:0,py:0};
const fy=top-20;
s.placed.push(lift, {t:'band',x:cx+2.15,y:top,z:cz,yaw:Math.PI/2}, {t:'abwurf',x:cx+4.2,y:top,z:cz,yaw:0});
// track from x=cx-14 to the shaft edge (ends 1.3 m before the shaft centre)
const tr=[{t:'gleis',x:cx-13.3,y:fy,z:cz,yaw:Math.PI/2,h:0}];
for(let i=0;i<5;i++){ const e=openEnds(buildNet(tr)).sort((a,b)=>b.x-a.x)[0]; tr.push(placeFrom('gleis',e,e.out,0,0)); }
s.placed.push(...tr);
const lok={t:'lok',x:cx-3.2,y:fy,z:cz,yaw:Math.PI/2,id:1,cp:[2]}, c1={t:'lore',x:cx-5.05,y:fy,z:cz,yaw:Math.PI/2,id:2,cp:[1,3],load:{}}, c2={t:'lore',x:cx-6.9,y:fy,z:cz,yaw:Math.PI/2,id:3,cp:[2],load:{}};
s.placed.push(lok,c1,c2);
const B=Object.create(Builder.prototype); B.grid=g; B.game=game;
const o={ lift:{p:lift,y:0,bottom:B.scanBottom(cx,top,cz,0),target:null}, node:{}, p:lift }; B.objs=[o];
const L=new Logistics(game, ()=>[o.lift]);
const R=new Rails(game, ()=>{ const T=[]; for(const p of s.placed) if(p.t==='abwurf'){ if(!p.load)p.load={}; T.push({x:p.x,y:p.y,z:p.z,r:2.2,load:p.load,cap:400}); }
  const Lf=o.lift; if(!lift.load) lift.load={}; if(Lf.target===null) T.push({x:lift.x,y:lift.y+Lf.y,z:lift.z,r:1.9,load:lift.load,cap:L.liftCap(),fed:()=>{Lf.fedAt=Lf.y;Lf.lastFeed=0;}}); return T; });
R.sync(); console.log('on track', R.onTrack(lok), R.onTrack(c1), R.onTrack(c2), 'lok at', lok.x.toFixed(2));
// first: move the train back to the loading end, player digs 600 kg into the carts
R.moveConsist(lok,-20); console.log('loading end: lok', lok.x.toFixed(2), 'last cart', c2.x.toFixed(2));
c1.load={kalkstein:300}; c2.load={kupfererz:200};
R.toggleLoco(lok); console.log('go', lok.go);
const ctrl={x:100,y:100,z:100}; const log=[]; let last='';
for(let t=0;t<200;t+=0.1){ R.tick(0.1); L.tick(0.1); const tg=L.autoTarget(o.lift,0.1); if(tg!==null) B.callLift(o,tg); B.tickLifts(0.1,ctrl);
  const st=lok.st+'|lift '+(o.lift.target===null?o.lift.y.toFixed(0):'moving'); if(st!==last){ log.push(t.toFixed(1)+'s '+st+' load '+(loadSum(c1.load)+loadSum(c2.load)).toFixed(0)+' lift '+loadSum(lift.load).toFixed(0)); last=st; } }
console.log(log.slice(0,16).join('\n')); console.log('money', s.money, 'sold', s.stats.soldKg);

// ---- checks ----

check(s.stats.soldKg >= 499, 'Grubenbahn → Aufzugsplattform → Band → Annahme: alle 500 kg verkauft');

done();
