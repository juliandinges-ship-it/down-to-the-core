import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
const s=newState(1); const ev=[]; const g=new Game(s,{insideProperty:()=>true}); g.on ? 0:0; const em=g.emit.bind(g); g.emit=(e)=>{ev.push(e.type); em(e);};
s.day=4; s.stats.earned=6000; s.stats.soldKg=9000; s.stats.found={erde:1,lehm:1,kupfererz:1,kohle:1,kalkstein:1};
g.tick(0.1);
console.log('Aufträge:', s.orders.map(o=>`${o.kg} kg ${o.mat} bis Tag ${o.until} → +${o.reward} €`).join(' | '));
const o=s.orders[0]; const m0=s.money;
g.recordSale(o.mat, o.kg/2, 10, true); console.log('halb geliefert', s.orders.find(x=>x.id===o.id)?.done);
g.recordSale(o.mat, o.kg, 10, false); console.log('fertig →', ev.includes('orderDone'), 'Bonus', s.money-m0, 'Rest', s.orders.length);
s.day=20; g.orderT=0; g.tick(0.1); check(ev.includes('orderExpired') && s.orders.length === 3 && s.orders.every(o=>o.until>=20), 'alte Aufträge laufen ab, neue kommen');
console.log('Tag 20: alte abgelaufen', ev.includes('orderExpired'), 'neue', s.orders.length, s.orders.every(o=>o.until>=20));
for(let i=0;i<100;i++) { g.clock+=6; g.recordSale('kohle',10,35,true); } console.log('Einnahmen/h', Math.round(g.incomeRate().perHour), 'Automatik-Anteil', g.incomeRate().autoShare);

// ---- checks ----

check(ev.includes('orderDone'), 'Auftrag wird erfüllt und bezahlt');

done();
