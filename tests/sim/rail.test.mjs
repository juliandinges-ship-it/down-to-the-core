import { check, done } from './_helpers.mjs';
import { Rails, buildNet, placeFrom, pieceLen, pointAt, openEnds, RAIL } from '../../src/game/rails.js';
const placed=[]; const s={placed};
// straight line of 5 pieces east-ish, then a curve, then 3 straights
let p={t:'gleis',x:0,y:0,z:0,yaw:0,h:0}; placed.push(p);
for(let i=0;i<4;i++){ const e=openEnds(buildNet(placed)).find(o=>o.z>1); placed.push(placeFrom('gleis',e,e.out,0,0)); }
let e=openEnds(buildNet(placed)).sort((a,b)=>b.z-a.z)[0]; placed.push(placeFrom('gleis_kurve',e,e.out,0,0));
for(let i=0;i<3;i++){ const net=buildNet(placed); const e=openEnds(net).sort((a,b)=>b.x-a.x)[0]; placed.push(placeFrom('gleis',e,e.out,0,i===1?0.3:0)); }
const net=buildNet(placed); console.log('pieces',net.pcs.length,'open ends',openEnds(net).map(o=>`(${o.x.toFixed(2)},${o.y.toFixed(2)},${o.z.toFixed(2)})`).join(' '));
// curve attached by far end (other turn)
const net2=buildNet([{t:'gleis',x:0,y:0,z:0,yaw:0,h:0}]); const e2=openEnds(net2).find(o=>o.z>1);
const c2=placeFrom('gleis_kurve',e2,e2.out,1,0); const n3=buildNet([{t:'gleis',x:0,y:0,z:0,yaw:0,h:0},c2]); console.log('far-end curve linked:', !!n3.pcs[0].link[1], 'other end', openEnds(n3).map(o=>`(${o.x.toFixed(2)},${o.z.toFixed(2)})`).join(' '));
// vehicles
const hop={x:0,y:0,z:0,r:1.8,load:{},cap:120};
const game={ s, emit(){}, powerSource:()=>({fuel:10}) };
const R=new Rails(game, ()=>[hop]);
const lok={t:'lok',x:0,y:0,z:5,yaw:0,id:1,cp:[]}; const c1={t:'lore',x:0,y:0,z:3.1,yaw:0,id:2,cp:[],load:{}}; const cB={t:'lore',x:0,y:0,z:1.2,yaw:0,id:3,cp:[],load:{}};
placed.push(lok,c1,cB); R.sync();
console.log('on track', R.onTrack(lok), R.onTrack(c1), R.onTrack(cB));
// push cart c1 backwards into cB -> couple
let r=R.moveConsist(c1,-1); console.log('bump c1->cB moved',r.moved.toFixed(2),'blocked',r.blocked,'cp',c1.cp);
r=R.moveConsist(lok,-2); console.log('lok->c1 couple', lok.cp, 'consist', R.consist(lok).length);
// pull the train forward through the curve
r=R.moveConsist(lok,9); console.log('pulled', r.moved.toFixed(2), 'lok at', lok.x.toFixed(2), lok.z.toFixed(2), 'last cart', cB.x.toFixed(2), cB.z.toFixed(2));
const gaps=[[lok,c1],[c1,cB]].map(([a,b])=>Math.hypot(a.x-b.x,a.z-b.z).toFixed(2)); console.log('gaps (euclid, curve shortens)',gaps);
// back to start, fill carts, automatic run
R.moveConsist(lok,-20); console.log('back at start cart', cB.z.toFixed(2));
// station at far end
const far=openEnds(R.net).sort((a,b)=>b.x-a.x)[0]; const st={x:far.x,y:far.y,z:far.z+1.2,r:2,load:{},cap:400};
R.targets=()=>[st];
c1.load={kupfererz:300}; cB.load={kalkstein:290};
R.toggleLoco(lok); console.log('go dir', lok.go);
let t=0, states=[]; for(;t<60;t+=0.1){ R.tick(0.1); if(states[states.length-1]!==lok.st) states.push(lok.st); }
const loadSum0 = Object.values(st.load).reduce((a,b)=>a+b,0);
console.log('states', states.join('>'), 'station', JSON.stringify(st.load), 'cart loads', JSON.stringify(c1.load), JSON.stringify(cB.load));

// ---- checks ----

check(R.consist(lok).length === 3, 'Lok und zwei Loren gekuppelt');
check(states.includes('unload') && loadSum0 > 0, 'Lok fährt, kippt an der Station ab');

done();
