import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { POWER } from '../../src/game/power.js';
const s=newState(1); const game=new Game(s,{insideProperty:()=>true,materialAt:()=>'erde',dig:()=>true});
const gen={t:'generator',x:0,y:0,z:0,fuel:50}; s.placed.push(gen);
const A={t:'brecher',x:4,y:0,z:0}, B={t:'sortierer3',x:4.5,y:0,z:0};
game.powerTick(0.1);
console.log('1 Generator: cap', game.power.grids[0].cap, 'kW');
check(!!game.powerUse(A,4,0,0,10) && !!game.powerUse(B,4.5,0,0,4), '15 kW reichen für Brecher + Sortierer'); check(!game.powerUse('tool',1,0,0,4) && game.power.fail === 'lowPower', 'ein weiterer Verbraucher überlastet das Netz');
// fuel at 14 kW for 10 min
for(let i=0;i<6000;i++){ game.powerTick(0.1); game.powerUse(A,4,0,0,10); game.powerUse(B,4.5,0,0,4); }
check(gen.fuel < 50 && gen.fuel > 40, 'Kohle wird nach Last verbraucht');
console.log('  Kohle nach 10 min bei 14 kW:', (50-gen.fuel).toFixed(2),'kg verbraucht (Tank 50 kg reicht', (50/((50-gen.fuel)/10)).toFixed(0),'min)');
// tool priority: tool used once (fails), next tick reserved before machines
s.tool='presslufthammer'; game.toolUseT=0.7; game.player={x:1,y:0,z:0};
game.powerTick(0.1); const m1=!!game.powerUse(A,4,0,0,10), m2=!!game.powerUse(B,4.5,0,0,4);
check(m1 && !m2, 'Werkzeug hat Vorrang, die letzte Maschine bleibt stehen');
// wind + battery
s.placed.length=0; s.tool='haende'; game.toolUseT=0;
const w={t:'windrad',x:0,y:0,z:0}, ak={t:'akku',x:3,y:0,z:0,e:0}; s.placed.push(w,ak);
let t=0; for(;t<600;t+=0.5) game.powerTick(0.5);
check(ak.e > 0.5 * POWER.battCap, 'Windrad lädt den Akku');
console.log('Windrad + Akku, 10 min ohne Last: Akku', Math.round(ak.e/POWER.battCap*100),'%, Wind jetzt', Math.round(game.power.wind*100),'%');
let ok=0,n=0; for(t=0;t<300;t+=0.5){ game.powerTick(0.5); n++; if(game.powerUse(A,4,0,0,30)) ok++; }
console.log('  30 kW Last 5 min: versorgt', Math.round(ok/n*100),'% der Zeit, Akku danach', Math.round(ak.e/POWER.battCap*100),'%');
// calm periods over an hour
let calm=0; for(t=0;t<3600;t+=1){ if(game.power.wind===0) calm++; game.powerTick(1);} console.log('  Flaute-Anteil über 1 h:', Math.round(calm/36),'%');
// geothermal + TBM
s.placed.length=0; s.placed.push({t:'geothermie',x:0,y:-1200,z:0}); game.powerTick(0.1);
check(!!game.powerUse('tbm',0,-1200,10,40), 'Erdwärme versorgt die Tunnelbohrmaschine');
// verteiler chain: generator at surface, junctions every 25 m down
s.placed.length=0; s.placed.push({t:'generator',x:0,y:0,z:0,fuel:10}); for(let i=1;i<=6;i++) s.placed.push({t:'verteiler',x:0,y:-25*i,z:0});
game.powerTick(0.1); check(!!game.powerUse('x',0,-170,0,4) && !game.powerUse('y',0,-200,0,4), 'Verteilerkette leitet Strom bis zur letzten Station (+30 m)');

// 5 m ground cables: surface machines need a junction close by, a pole with a junction feeds them
s.placed.length=0; s.placed.push({t:'generator',x:0,y:0,z:0,fuel:10},{t:'strommast',x:4,y:0,z:0},{t:'strommast',x:30,y:0,z:0},{t:'verteiler',x:30,y:0,z:0,m:1}); game.powerTick(0.1);
check(game.power.grids.length===1, 'Generator, Mast, Mast, Verteiler am Mast: ein Netz');
check(!!game.powerUse({t:'ofen1'},34,0,0,4) && !game.powerUse({t:'ofen1'},37,0,0,4), 'Maschine nur bis 5 m am Verteiler');
check(!!game.powerUse({t:'srad_a'},55,0,0,1) && !game.powerUse({t:'srad_a'},70,0,0,1), 'Bagger: Mast in 30 m');
check(!!game.powerUse('tool',20,0,0,1), 'Handwerkzeug wie bisher 30 m');

// ---- checks ----

done();
