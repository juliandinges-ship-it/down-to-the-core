import { check, done } from './_helpers.mjs';
const { Builder } = await import('../../src/game/building.js');
const { Logistics } = await import('../../src/game/logistics.js');
const s={placed:[{t:'trichter',x:0,y:0,z:0,yaw:0,load:{}},{t:'band',x:0,y:0,z:1.9,yaw:0,load:{}},{t:'sieb',x:0,y:0,z:3.7,yaw:0,load:{}}]};
const game={s}; const L=new Logistics(game,()=>[]);
const B=Object.create(Builder.prototype); B.logi=L; B.rails=null;
const name=(c)=>c[0]>0.9&&c[1]>0.7?'gelb':c[0]>0.9?'rot':c[2]>0.9?'blau':'grün';
const out=B.portArrows(0,0,0,null).map(a=>`(${a.x.toFixed(1)},${a.z.toFixed(1)})→${name(a.c)}`);
console.log(out.join('  '));
// ghost: a crusher at the sieve's right chute
const g=B.portArrows(0,0,0,{item:'brecher',x:1.9,y:0,z:3.7,yaw:Math.PI/2}); B.valid=true;
const g2=B.portArrows(0,0,0,{item:'brecher',x:1.9,y:0,z:3.7,yaw:Math.PI/2}).map(a=>`(${a.x.toFixed(1)},${a.z.toFixed(1)})→${name(a.c)}`);
console.log('mit Vorschau Brecher:', g2.join('  '));

// ---- checks ----

check(out.filter(x=>x.endsWith('rot')).length === 2 && out.filter(x=>x.endsWith('grün')).length === 4, 'verbundene Anschlüsse grün, offene rot');
check(g2.filter(x=>x.endsWith('rot')).length === 2, 'Vorschau: Brecher an der Sieb-Rutsche wird grün');

done();
