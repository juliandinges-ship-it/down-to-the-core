import { check, done } from './_helpers.mjs';
const { Logistics, crush, loadSum } = await import('../../src/game/logistics.js');
const s={ placed:[], stats:{soldKg:0,earned:0}, money:0, skills:{handel:0}, day:1, gear:[] };
let power=true;
const game={ s, emit(){}, goalCheck(){}, sellPrice:(m)=>({kupfererz:7,kalkstein:2.5,eisenerz:6,erzgestein:3,zinnerz:9,schotter:0.8,erde:0.25,kohle:3.5}[m]||1), powerSource:()=>power?gen:null, liftLevel:()=>0, beltLevel:()=>0 };
const gen={t:'generator',x:0,y:0,z:-20,yaw:0,fuel:10};
console.log('crush 100 kg Erzgestein + 50 kg Erde ->', JSON.stringify(crush({erzgestein:100, erde:50})));
// 1) sieve -> crusher: hopper(0,0) yaw=0 (forward +z)
const hop={t:'trichter',x:0,y:0,z:0,yaw:0,load:{kalkstein:60,kupfererz:20,erde:20}};
const belt={t:'band',x:0,y:0,z:1.9,yaw:0,load:{}};
const sieve={t:'sieb',x:0,y:0,z:3.7,yaw:0,load:{}};          // in at z 2.9, out at 4.5, right chute at x+0.95
const crusher={t:'brecher',x:1.9,y:0,z:3.7,yaw:Math.PI/2,load:{}}; // in at x 0.95 (back), out at x 2.85
const st1={t:'abwurf',x:3.9,y:0,z:3.7,yaw:0,load:{}};        // crusher output -> station (r 1.6)
const st2={t:'abwurf',x:0,y:0,z:5.9,yaw:0,load:{}};          // sieve front -> station
s.placed.push(hop,belt,sieve,crusher,st1,st2,gen);
const L=new Logistics(game,()=>[]);
let sold={}; const origEmit=game.emit; game.emit=(e)=>{ if(e.type==='autoSold') {} };
const snap=()=>{}; 
// capture what stations receive
const recv={st1:{},st2:{}}; const tap=(st,key)=>{ for(const m in st.load) recv[key][m]=(recv[key][m]||0)+st.load[m]; };
for(let t=0;t<80;t+=0.1){ L.tick(0.1); if (L.sellT<0.11) {} tap(st1,'st1'); tap(st2,'st2'); st1.load={}; st2.load={}; }
console.log('sieve side:', sieve.side, '| crusher state', crusher.st, '| to station behind crusher:', JSON.stringify(Object.fromEntries(Object.entries(recv.st1).map(([k,v])=>[k,+v.toFixed(1)]))), '| sieve front:', JSON.stringify(Object.fromEntries(Object.entries(recv.st2).map(([k,v])=>[k,+v.toFixed(1)]))), '| left in hopper', loadSum(hop.load).toFixed(1));
// 2) no power -> crusher stops
power=false; crusher.load={erzgestein:10}; L.tick(0.5); console.log('no power: crusher', crusher.st, 'still holds', loadSum(crusher.load)); power=true;
// 3) sorter 3: left = kohle -> generator, right = kupfererz -> station, rest straight -> station
s.placed.length=0;
const hop2={t:'trichter',x:10,y:0,z:0,yaw:0,load:{kohle:30,kupfererz:20,kalkstein:40}};
const so={t:'sortierer3',x:10,y:0,z:1.8,yaw:0,load:{},sel:{L:['kohle'],R:['kupfererz']}}; // in z 0.9 (hopper out z 0.9)
const g2={t:'generator',x:9.1,y:0,z:1.8,yaw:0,fuel:5};       // left port at x-0.9
const sR={t:'abwurf',x:11.6,y:0,z:1.8,yaw:0,load:{}};       // right port x+0.9 (r1.6 from 10.9 ok)
const sF={t:'abwurf',x:10,y:0,z:3.6,yaw:0,load:{}};
game.powerSource=()=>g2;
s.placed.push(hop2,so,g2,sR,sF);
const rec={R:{},F:{}};
for(let t=0;t<40;t+=0.1){ L.tick(0.1); for(const [k,st] of [['R',sR],['F',sF]]){ for(const m in st.load) rec[k][m]=(rec[k][m]||0)+st.load[m]; st.load={}; } }
console.log('sorter sides', so.sides, '| generator fuel', g2.fuel.toFixed(2), '| right station', JSON.stringify(rec.R), '| straight', JSON.stringify(rec.F), '| hopper left', loadSum(hop2.load).toFixed(1));

// ---- checks ----

check((recv.st1.kupfererz||0) > 1 && (recv.st1.schotter||0) === 0 && (recv.st1.erde||0) > 15, 'Sieb → Steinbrecher: Resterz, Erde läuft unverändert durch (0.5.284)');
check(!recv.st2.kalkstein && (recv.st2.kupfererz||0) > 15, 'Sieb lässt nur Wertvolles geradeaus durch');
check(g2.fuel > 30, 'Sortierer: Kohle läuft in den Generator');
check((rec.R.kupfererz||0) > 15 && !rec.R.kalkstein && (rec.F.kalkstein||0) > 30, 'Sortierer: rechts Kupfer, geradeaus der Rest');

done();
