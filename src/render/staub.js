// 0.5.266: fine dust drifting in the light of the mine lamps (only underground, only „Hoch“ and up)
export const MOTES = { max: 240, rate: 34, box: [5.5, 1.3, 5.5] };
export function makeMotes(scene, texture) {
  const V = (x, y, z) => new BABYLON.Vector3(x, y, z), C = (r, g, b, a) => new BABYLON.Color4(r, g, b, a), ps = new BABYLON.ParticleSystem('motes', MOTES.max, scene), [bx, by, bz] = MOTES.box;
  ps.particleTexture = texture; ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD; ps.emitter = V(0, 0, 0); ps.minEmitBox = V(-bx, -by, -bz); ps.maxEmitBox = V(bx, by, bz);
  ps.minSize = 0.007; ps.maxSize = 0.02; ps.minLifeTime = 5; ps.maxLifeTime = 9; ps.gravity = V(0, -0.004, 0); ps.direction1 = V(-0.06, -0.05, -0.06); ps.direction2 = V(0.06, 0.05, 0.06); ps.minEmitPower = 0.3; ps.maxEmitPower = 1; ps.emitRate = 0;
  // each speck fades in and out, so none pops up in front of you
  ps.addColorGradient(0, C(0, 0, 0, 0)); ps.addColorGradient(0.25, C(1, 0.88, 0.68, 0.42)); ps.addColorGradient(0.75, C(1, 0.88, 0.68, 0.42)); ps.addColorGradient(1, C(0, 0, 0, 0));
  let on = false;
  return { ps, update(under, eye, lit) {
    const want = under > 0.35 && lit; if (want !== on) { on = want; if (on) ps.start(); else ps.stop(); }
    if (on) { ps.emitter.set(eye.x, eye.y - 0.1, eye.z); ps.emitRate = MOTES.rate * Math.min(1, under); }
  } };
}
