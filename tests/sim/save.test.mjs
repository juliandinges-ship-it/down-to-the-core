import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
const gen=makeGenerator(7), g=new VoxelGrid(gen);
const digs=[]; const top=g.heightAt(0,0);
// a typical mine: shaft 0..-200 m, galleries every 20 m, plus a TBM shaft to -1500
for(let y=top;y>top-200;y-=0.4){ g.dig(0,y,0,1.0,3); digs.push([0,y,0,1,3]); }
for(let lv=1;lv<=10;lv++){ const y=top-20*lv; for(let x=0;x<22;x+=0.4){ g.dig(x,y,0,1.0,3); digs.push([x,y,0,1,3]); g.dig(-x,y,x*0.5,0.9,3); digs.push([-x,y,x*0.5,0.9,3]); } }
for(let y=top-200;y>top-1500;y-=0.3){ g.dig(10,y,10,1.45,3); digs.push([10,y,10,1.45,3]); }
// lots of small strikes on the surface area
for(let i=0;i<20000;i++){ const x=(Math.random()-0.5)*40, z=(Math.random()-0.5)*40; const y=g.heightAt(x,z)-Math.random()*3; g.dig(x,y,z,0.5,0.3); digs.push([+x.toFixed(3),+y.toFixed(3),+z.toFixed(3),0.5,0.3]); }
const oldSize=JSON.stringify(digs).length;
let t0=performance.now(); const vox=g.exportPages(); const t1=performance.now()-t0;
const newSize=JSON.stringify(vox).length;
console.log('Grabschläge', digs.length, '| alt (Liste):', (oldSize/1e6).toFixed(2),'MB | neu (Seiten):', (newSize/1e6).toFixed(2),'MB,', Object.keys(vox.p).length,'Seiten, Export', t1.toFixed(0),'ms');
// second export with 1 page dirty
g.dig(0,top-5,0,0.5,0.3); t0=performance.now(); g.exportPages(); console.log('erneuter Export nach 1 Schlag:', (performance.now()-t0).toFixed(1),'ms');
// load & compare
const g2=new VoxelGrid(gen); t0=performance.now(); g2.importPages(JSON.parse(JSON.stringify(vox))); const tl=performance.now()-t0;
const g3=new VoxelGrid(gen); t0=performance.now(); for(const d of digs) g3.dig(...d); const tr=performance.now()-t0;
let maxErr=0, n=0; for(const [k,pg] of g.pages){ if(k===undefined) continue; const pg2=g2.pages.get(k); if(!pg2){ continue;} for(let i=0;i<4096;i+=7){ maxErr=Math.max(maxErr,Math.abs(pg[i]-pg2[i])); n++; } }
console.log('Laden neu', tl.toFixed(0),'ms vs. alles nachspielen', tr.toFixed(0),'ms | max. Abweichung', maxErr.toFixed(4), '(Stichproben', n,')');
// realistic long game: 150k strikes inside one mine volume (shafts/galleries, re-dug areas)
const h=new VoxelGrid(gen); const d2=[]; const t2=h.heightAt(0,0);
for(let i=0;i<150000;i++){ const lv=Math.floor(Math.random()*15); const x=(Math.random()-0.5)*30, z=(Math.random()<0.5?0:(Math.random()-0.5)*30); const y=t2-10-lv*25-Math.random()*2.5; h.dig(x,y,z,0.6,0.4); d2.push([+x.toFixed(3),+y.toFixed(3),+z.toFixed(3),0.6,0.4]); }
const v2=h.exportPages(); console.log('Langes Spiel: 150.000 Schläge | alt:', (JSON.stringify(d2).length/1e6).toFixed(2),'MB | neu:', (JSON.stringify(v2).length/1e6).toFixed(2),'MB,', Object.keys(v2.p).length,'Seiten');
const zlib = await import('zlib');
const raw=JSON.stringify(v2); const z=zlib.deflateRawSync(Buffer.from(raw)); console.log('mit deflate:', (z.length/1e6).toFixed(2),'MB → als base64', (z.length*4/3/1e6).toFixed(2),'MB');
// deflate on raw bytes instead of base64 strings
let tot=0; const all=[]; for (const k in v2.p) { const b=Buffer.from(v2.p[k],'base64'); all.push(b); tot+=b.length; } const zz=zlib.deflateRawSync(Buffer.concat(all)); console.log('rohe Bytes', (tot/1e6).toFixed(2),'MB, deflate auf Bytes', (zz.length/1e6).toFixed(2),'MB → base64', (zz.length*4/3/1e6).toFixed(2),'MB');

// ---- checks ----

check(maxErr < 0.03, 'Weltdaten nach Speichern/Laden gleich (Abweichung '+maxErr.toFixed(3)+')');
check(JSON.stringify(v2).length < JSON.stringify(d2).length * 0.6, 'kompaktes Format deutlich kleiner als die Schlagliste');
check(z.length < 1.5e6, 'großes Bergwerk gepackt unter 1,5 MB');

done();
