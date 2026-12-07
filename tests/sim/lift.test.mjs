import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Controller } = await import('../../src/player/controller.js');
const { Builder } = await import('../../src/game/building.js');
const gen=makeGenerator(5), g=new VoxelGrid(gen);
const cx=3, cz=3, top=g.heightAt(cx,cz);
// dig a 1.8 m wide, 30 m deep shaft
for (let y=top; y>top-30; y-=0.25) { g.dig(cx,y,cz,0.8,3); for (const dx of [-0.45,0.45]) for (const dz of [-0.45,0.45]) g.dig(cx+dx,y,cz+dz,0.75,3); }
const B = Object.create(Builder.prototype); B.grid=g; const cont={where:'world',x:3.2,y:null,z:3.1}; B.game={ emit:()=>{}, liftSpec:()=>({speed:3,max:400}), s:{conts:[cont]} };
const p={t:'aufzug',x:cx,y:top,z:cz,yaw:0.3};
const bottom=B.scanBottom(p.x,p.y,p.z,p.yaw); console.log('shaft free depth', bottom.toFixed(2));
const o={ lift:{p,y:0,bottom,target:null}, node:{} };
B.objs=[o];
// setLiftGeometry is a BABYLON no-op stub here
const c=new Controller(g,[]); c.setPos(cx, top+0.05, cz); c.floors=B.tickLifts(0,c); cont.y=top;
for(let i=0;i<30;i++){ c.floors=B.tickLifts(1/30,c); c.update(1/30,{mx:0,mz:0},3); }
console.log('standing on platform at top, y', c.y.toFixed(2), 'top', top.toFixed(2), 'onLift', !!B.liftAt(c.x,c.y,c.z));
B.rideLift(o,-1); let t=0;
while(o.lift.target!==null && t<60){ c.floors=B.tickLifts(1/30,c); c.update(1/30,{mx:0,mz:0},3); t+=1/30; }
check(Math.abs(c.y - (top + o.lift.y)) < 0.3 && o.lift.y < -18, 'Spieler fährt mit nach unten');
console.log('after ride down t',t.toFixed(1),'s player y',c.y.toFixed(2),'platform world y',(top+o.lift.y).toFixed(2),'onLift',!!B.liftAt(c.x,c.y,c.z));
B.rideLift(o,1); t=0;
while(o.lift.target!==null && t<60){ c.floors=B.tickLifts(1/30,c); c.update(1/30,{mx:0,mz:0},3); t+=1/30; }
console.log('after ride up t',t.toFixed(1),'player y',c.y.toFixed(2),'top',top.toFixed(2));
// stop midway & walk off test
B.rideLift(o,-1); for(let i=0;i<150;i++){ c.floors=B.tickLifts(1/30,c); c.update(1/30,{mx:0,mz:0},3);} B.rideLift(o,0);
for(let i=0;i<30;i++){ c.floors=B.tickLifts(1/30,c); c.update(1/30,{mx:0,mz:0},3);} console.log('stopped midway: player y',c.y.toFixed(2),'platform',(top+o.lift.y).toFixed(2));
for (const d of [1.0,1.2,1.5,3,10]) { let r=''; for (let a=-1;a<8;a++){ const px=a<0?cx:cx+Math.cos(a*Math.PI/4)*0.5, pz=a<0?cz:cz+Math.sin(a*Math.PI/4)*0.5; r+=g.solid(px,top-d-0.04,pz)?'#':'.'; } console.log('d',d,r, g.sample(cx,top-d,cz).toFixed(2)); }

console.log('container y after rides', cont.y.toFixed(2), 'platform', (top+o.lift.y).toFixed(2));
// player at bottom of shaft? call from top rim:
c.setPos(cx+1.5, top+0.05, cz); for(let i=0;i<10;i++){ c.floors=B.tickLifts(1/30,c); c.update(1/30,{mx:0,mz:0},3);}
const n=B.liftNear(c.x,c.y,c.z); console.log('call from rim available', !!n, n && n.rel.toFixed(2));
if(n){ B.callLift(n.o,n.rel); let t=0; while(o.lift.target!==null&&t<30){ c.floors=B.tickLifts(1/30,c); t+=1/30;} console.log('called up in',t.toFixed(1),'s; platform rel',o.lift.y.toFixed(2)); }
// cable limit
B.game.liftSpec=()=>({speed:1.6,max:20}); B.rideLift(o,-1); console.log('with 20 m cable: bottom', o.lift.bottom.toFixed(1), 'tooDeep', o.lift.tooDeep);

// ---- checks ----

check(-bottom > 18, 'Schacht wird als frei erkannt ('+(-bottom).toFixed(1)+' m)');
check(n && Math.abs(o.lift.y) < 0.05, 'Aufzug lässt sich vom Rand rufen und kommt hoch');
check(o.lift.tooDeep === true, 'zu kurzes Seil wird erkannt');

done();
