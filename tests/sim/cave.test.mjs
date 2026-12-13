import { check, done } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
for (const withProp of [false, true]) {
  const gen=makeGenerator(3), g=new VoxelGrid(gen);
  const s=newState(3); s.tools=['haende','spaten','spitzhacke']; s.tool='spaten'; s.minute=600;
  const world={ insideProperty:()=>true, materialAt:(x,y,z)=>gen.materialAt(x,y,z,g.heightAt(x,z)), dig:(x,y,z,R,a)=>!!g.dig(x,y,z,R,a), depthAt:(x,y,z)=>g.heightAt(x,z)-y, ceilingAbove:(x,y,z,m)=>!!g.raycast(x,y,z,0,1,0,m,0.1) };
  const game=new Game(s, world); const ev=[]; game.on(e=>{ if(['caveWarn','cavein'].includes(e.type)) ev.push(e.type); });
  const top=g.heightAt(2,2), ty=top-40;
  if (withProp) s.placed.push({t:'stuetze',x:3,y:ty-0.6,z:2,yaw:0,h:2.2});
  // carve a horizontal tunnel at 8 m depth (world digs, then game digs to count instability)
  for (let x=1;x<6;x+=0.4) { g.dig(x,ty,2,0.9,3); }
  let n=0; for (let x=1;x<6;x+=0.4) { game.digCooldown=0; s.stamina=100; s.carry={}; const r=game.dispatch({type:'dig',x,y:ty+0.3,z:2.4}); if(r.ok) n++; }
  const before=g.sample(3,ty,2);
  for (let i=0;i<100;i++) game.caveTick(0.1);
  check(withProp ? !ev.includes('cavein') : ev.includes('cavein'), withProp ? 'mit Stütze: kein Einsturz' : 'ohne Stütze: Stollen stürzt ein');
  if (!withProp) {
    // dig the rock above away (open pit) → old warnings vanish, nothing collapses any more
    game.dispatch && 0;
    for (let y2 = ty + 1.5; y2 < top + 1; y2 += 0.4) for (let x = 1; x < 6; x += 0.5) g.dig(x, y2, 2, 1.3, 3);
    s.cave = { k: { v: 99, x: 3, y: ty, z: 2, mat: 'erde', t: 0 } };
    const evn = ev.length; for (let i = 0; i < 60; i++) game.caveTick(0.1);
    check(!Object.keys(s.cave).length && ev.length === evn, 'offene Grube: alte Einsturz-Warnung verschwindet, kein Einsturz');
  }
  console.log(withProp?'WITH prop':'NO prop', 'game digs ok',n,'events',ev.join(','),'risk now', game.caveRisk(3,ty,2).toFixed(2), 'tunnel density before/after', before.toFixed(2), g.sample(3,ty+0.8,2).toFixed(2));
}

// ---- checks ----

// switched off in the settings: digging under a ceiling leaves no danger behind, nothing collapses
{
  const gen = makeGenerator(3), g = new VoxelGrid(gen);
  const s = newState(3); s.tools = ['haende', 'spaten']; s.tool = 'spaten'; s.minute = 600;
  const world = { insideProperty: () => true, materialAt: (x, y, z) => gen.materialAt(x, y, z, g.heightAt(x, z)), dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a), depthAt: (x, y, z) => g.heightAt(x, z) - y, ceilingAbove: (x, y, z, m) => !!g.raycast(x, y, z, 0, 1, 0, m, 0.1) };
  const game = new Game(s, world); game.caveOn = false; const ev = []; game.on((e) => { if (['caveWarn', 'cavein'].includes(e.type)) ev.push(e.type); });
  const ty = g.heightAt(2, 2) - 40;
  for (let x = 1; x < 6; x += 0.4) g.dig(x, ty, 2, 0.9, 3);
  for (let x = 1; x < 6; x += 0.4) { game.digCooldown = 0; s.stamina = 100; s.carry = {}; game.dispatch({ type: 'dig', x, y: ty + 0.3, z: 2.4 }); }
  for (let i = 0; i < 60; i++) game.caveTick(0.1);
  check(!ev.length && !Object.keys(s.cave || {}).length, 'Einstürze aus: keine Warnung, kein Einsturz');
}
done();
