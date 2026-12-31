import { check, done, openGoals } from './_helpers.mjs';
import { Game, newState, normalizeState } from '../../src/game/game.js';
import { GOALS } from '../../src/data/catalog.js';
const s=newState(1); const g=new Game(s,{ insideProperty:()=>true, materialAt:()=> 'erde', dig:()=>true, depthAt:()=>0.3 });
const ev=[]; g.on(e=>{ if(e.type==='goal') { ev.push(e.goal.id); g.claim(e.goal.id); } });
s.minute=10*60;
for(let i=0;i<20;i++){ g.digCooldown=0; s.stamina=100; g.dispatch({type:'dig',x:0,y:-3,z:0}); }
console.log('after digs goal', s.goal, GOALS[s.goal].id, 'events', ev, 'money', s.money, 'maxDepth', s.stats.maxDepth);
const old=newState(2); old.tools=['haende','loeffel','spaten']; old.stats.dugKg=100; old.stats.soldKg=50; old.stats.earned=80; old.gear=['taschenlampe']; delete old.goal; delete old.goalDone; delete old.goalVer; delete old.stats.maxDepth;
normalizeState(old); console.log('old save starts at goal', old.goal, GOALS[old.goal].id);
console.log('loadSlow empty', g.loadSlow());

// ---- checks ----

check(ev.length >= 1 && s.money > 0, 'erstes Ziel nach dem Graben erreicht');
check(old.goalDone.includes('sell1') && old.goalDone.includes('dig2') === (old.stats.hits >= 2 || old.stats.dugKg >= 1), 'alter Spielstand überspringt erfüllte Ziele');

done();
