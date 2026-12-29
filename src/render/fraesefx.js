// Dust and crumbs at the cutter head of the tunnel excavator (0.5.299). Everything exists once and serves the nearest machine that is really cutting rock.
export const FX = { far: 45, crumbs: 18 };
// how strong the dust is: only while rock is cut, fading out with the distance
export const dustOf = (o, d) => (o && o.runK > 0.3 && o.rock ? o.runK * Math.max(0, Math.min(1, (FX.far - d) / 15)) : 0);
export function makeFraeseFx({ builder, mkPS, matColor, quality }) {
  const V = (x, y, z) => new BABYLON.Vector3(x, y, z); let ps = null, K = 1;
  const make = () => { K = quality() === 'niedrig' ? 0.4 : 1; ps = {
    dust: mkPS('tbDust', Math.round(90 * K), { minSize: 0.35, maxSize: 1.0, minLifeTime: 1.0, maxLifeTime: 2.4, gravity: V(0, 0.05, 0), direction1: V(-0.6, -0.2, -0.6), direction2: V(0.6, 0.5, 0.6), minEmitPower: 0.2, maxEmitPower: 0.6, minEmitBox: V(-0.2, -0.2, -0.2), maxEmitBox: V(0.2, 0.2, 0.2) }),
    crumb: mkPS('tbCrumb', Math.round(170 * K), { minSize: 0.025, maxSize: 0.085, minLifeTime: 0.35, maxLifeTime: 0.6, gravity: V(0, -9.8, 0), direction1: V(-1, -0.6, -1), direction2: V(1, 0.8, 1), minEmitPower: 0.5, maxEmitPower: 1.5, minEmitBox: V(-0.18, -0.18, -0.18), maxEmitBox: V(0.18, 0.18, 0.18) }) }; };
  const C = (c, k, a) => new BABYLON.Color4(c.r * k, c.g * k, c.b * k, a);
  return { update(eye, day, active) {
    let best = null, bd = FX.far; for (const o of builder.objs) if (o.p && o.p.t === 'bagger' && o.rock && o.runK > 0.3) { const d = Math.hypot(o.p.x - eye.x, o.p.y + 1.5 - eye.y, o.p.z - eye.z); if (d < bd) { bd = d; best = o; } }
    const k = active ? dustOf(best, bd) : 0; if (!ps) { if (!k) return; make(); }
    ps.dust.emitRate = 34 * K * k; ps.crumb.emitRate = bd < FX.crumbs ? 230 * K * k : 0; if (!k) return;
    const M = best.node.metadata.tb, at = M.headWorld(), back = V(-Math.sin(best.p.yaw), 0, -Math.cos(best.p.yaw)), light = 1 - 0.45 * (1 - (best.dark || 0)) * (1 - Math.min(1, day * 1.3)), c = matColor(best.rock, 1), pale = { r: c.r * 0.5 + 0.45, g: c.g * 0.5 + 0.41, b: c.b * 0.5 + 0.36 };
    ps.dust.emitter = at; ps.crumb.emitter = at; ps.dust.gravity = V(back.x * 0.35, 0.05, back.z * 0.35);              // the dust drifts back through the tunnel
    ps.dust.color1 = C(pale, light, 0.5); ps.dust.color2 = C(pale, light * 0.85, 0.3); ps.dust.colorDead = C(pale, light * 0.9, 0); ps.crumb.color1 = C(c, light * 1.25, 1); ps.crumb.color2 = C(c, light * 0.85, 1); ps.crumb.colorDead = ps.crumb.color2;
  } };
}
