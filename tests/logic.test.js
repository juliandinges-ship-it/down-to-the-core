import { makeGenerator, LAYOUT, REGION } from '../src/world/generator.js';
import { VoxelGrid, meshChunk } from '../src/world/voxel.js';
import { Game, newState } from '../src/game/game.js';
const assert=(c,m)=>{ if(!c){ console.error('FAIL',m); process.exitCode=1;} else console.log('ok',m); };
let t=performance.now();
const gen=makeGenerator(12345);
const g=new VoxelGrid(gen);
console.log('grid', g.nx,g.ny,g.nz,'chunks',g.chunksX,g.chunksY,g.chunksZ,'ms',(performance.now()-t)|0);
// heights sane
let hmin=1e9,hmax=-1e9; for(let i=0;i<g.h0.length;i++){hmin=Math.min(hmin,g.h0[i]);hmax=Math.max(hmax,g.h0[i]);}
console.log('region h range',hmin.toFixed(2),hmax.toFixed(2));
assert(hmax<REGION.y1-0.5 && hmin>REGION.y0+3,'region surface within voxel bounds');
for (const k of ['shop','buyer']) console.log(k,'h',gen.height(LAYOUT[k].x,LAYOUT[k].z).toFixed(2));
console.log('far mountain h', gen.height(600,300).toFixed(1), 'lake', gen.height(LAYOUT.lake.x,LAYOUT.lake.z).toFixed(2));
// mesh all
t=performance.now(); let verts=0,tris=0,chunks=0,bad=0;
const wf=(x,y,z,nx,ny,nz,h0)=>gen.vertexWeights(x,y,z,nx,ny,nz,h0);
for(let c=0;c<g.chunksZ;c++)for(let a=0;a<g.chunksX;a++){const [b0,b1]=g.surfaceRows(a,c); for(let b=b0;b<=b1;b++){const r=meshChunk(g,a,b,c,wf); if(!r)continue; chunks++; verts+=r.positions.length/3; tris+=r.indices.length/3;
 for(const v of r.positions) if(!Number.isFinite(v)) bad++; for(const v of r.normals) if(!Number.isFinite(v)) bad++; const n=r.positions.length/3; for(const i of r.indices) if(i>=n) bad++; }}
console.log('mesh chunks',chunks,'verts',verts,'tris',tris,'ms',(performance.now()-t)|0);
assert(bad===0 && tris>1000,'mesh valid');
// raycast down at property center
const hit=g.raycast(0,3,0,0,-1,0,10); assert(hit && Math.abs(hit.y-g.heightAt(0,0))<0.05,'raycast hits surface '+(hit&&hit.y.toFixed(3)));
// game dig
const st=newState(12345);
const world={dig:(x,y,z,R,a)=>!!g.dig(x,y,z,R,a), materialAt:(x,y,z)=>gen.materialAt(x,y,z,g.heightAt(x,z)), insideProperty:(x,z)=>gen.insideProperty(x,z)};
const game=new Game(st,world);
let n=0; for(let i=0;i<40;i++){ game.digCooldown=0; st.stamina=100; const h=g.raycast(0,3,0,0,-1,0,10); if(!h)break; const r=game.dispatch({type:'dig',x:h.x,y:h.y,z:h.z}); if(r.ok) n++; else {console.log('stop',r.reason); break;} }
console.log('digs',n,'carry',game.loadOf(game.held().load),'cap',game.capOf(game.held()), 'hole depth', (g.heightAt(0,0)-g.raycast(0,3,0,0,-1,0,10).y).toFixed(3));
assert(game.loadOf(game.held().load)<=game.capOf(game.held())+1e-6,'capacity respected');
const out=game.dispatch({type:'dig',x:20,y:0,z:0}); assert(!out.ok && out.reason==='outside','outside property blocked');
st.minute=10*60; const s=game.dispatch({type:'sell'}); assert(s.ok && st.money>0,'sell '+st.money);
st.minute=23*60; assert(!game.dispatch({type:'sell'}).ok,'closed at night');
st.minute=10*60; st.money=10; assert(game.dispatch({type:'buyTool',id:'loeffel'}).ok && st.tool==='loeffel','buy spoon');
// deep dig: tunnel sideways test
for(let i=0;i<300;i++){ g.dig(5,-2,5,0.6,0.2); } const sideHit=g.raycast(5,-2,5,1,0,0,5); console.log('tunnel wall at', sideHit&&sideHit.x.toFixed(2));
assert(sideHit && sideHit.x>5.3,'cavity carved');
// remesh after dig is valid
const keys=g.chunksForBox({i0:80,i1:95,j0:60,j1:75,k0:80,k1:95}); console.log('dirty chunks',keys.length);
// materials distribution
const cnt={}; for(let i=0;i<20000;i++){const x=Math.random()*24-12,z=Math.random()*24-12,y=-Math.random()*20; const m=gen.materialAt(x,y,z,g.heightAt(x,z)); cnt[m]=(cnt[m]||0)+1;} console.log('materials',cnt);
