// Life around the bucket-wheel excavator: dust and crumbs at the wheel and at the transfer points, its sound, its lamps at night.
// Everything exists once and serves the nearest machine, so a second excavator costs nothing extra here.
import { isSrad, SRAD, sradDark } from '../game/srad.js';
import { sradVoice, sradLoud } from '../core/srad_sound.js';
import { setSradNight } from './srad.js';

export const nightOf = (day) => { const f = Math.max(0, Math.min(1, (0.55 - day) / 0.4)); return f * f * (3 - 2 * f); }; // lamps fade in at dusk

export function makeSradFx({ scene, builder, mkPS, matColor, audio, quality, driver }) {
  const V = (x, y, z) => new BABYLON.Vector3(x, y, z), voices = {}; let ps = null, last = null, was = new Map(), knockT = 0, drive = 0, wasNight = -1;
  const make = () => { const K = quality() === 'niedrig' ? 0.4 : 1; ps = {
    k: K,
    cut: mkPS('srDust', Math.round(150 * K), { minSize: 0.7, maxSize: 2.3, minLifeTime: 1.4, maxLifeTime: 3.2, gravity: V(0.25, 0.16, 0.1), direction1: V(-0.8, 0.1, -0.8), direction2: V(0.8, 0.9, 0.8), minEmitPower: 0.25, maxEmitPower: 0.8, minEmitBox: V(-0.8, -0.5, -0.8), maxEmitBox: V(0.8, 0.8, 0.8) }),
    crumb: mkPS('srCrumb', Math.round(140 * K), { minSize: 0.04, maxSize: 0.13, minLifeTime: 0.5, maxLifeTime: 1.0, gravity: V(0, -9.8, 0), direction1: V(-1, -0.4, -1), direction2: V(1, 1.2, 1), minEmitPower: 0.4, maxEmitPower: 1.4, minEmitBox: V(-0.4, -0.2, -0.4), maxEmitBox: V(0.4, 0.6, 0.4) }),
    drop: mkPS('srDrop', Math.round(80 * K), { minSize: 0.5, maxSize: 1.4, minLifeTime: 0.8, maxLifeTime: 1.9, gravity: V(0.1, 0.12, 0.04), direction1: V(-0.6, 0.1, -0.6), direction2: V(0.6, 0.7, 0.6), minEmitPower: 0.2, maxEmitPower: 0.6, minEmitBox: V(-0.3, 0, -0.3), maxEmitBox: V(0.3, 0.2, 0.3) }) }; };
  const tint = (s, mat, a, light) => { const c = matColor(mat, 1), m = (v, w) => (v * 0.55 + w * 0.45) * light; // dust is paler than the ground; particles are not lit, so they are darkened by hand
    s.color1 = new BABYLON.Color4(m(c.r, 0.72), m(c.g, 0.66), m(c.b, 0.58), a); s.color2 = new BABYLON.Color4(m(c.r, 0.6), m(c.g, 0.54), m(c.b, 0.47), a * 0.6); s.colorDead = new BABYLON.Color4(m(c.r, 0.66), m(c.g, 0.6), m(c.b, 0.52), 0); };
  return {
    // eye = listener { x, y, z, yaw }, day 0…1, active = false while the game is paused
    update(dt, eye, day, active, under = 0) {
      const night = nightOf(day); let best = null, bd = 1e9, lit = night;
      for (const o of builder.objs) if (o.p && isSrad(o.p.t) && o.node.metadata) { const d = Math.hypot(o.p.x - eye.x, o.p.y + 2 - eye.y, o.p.z - eye.z); const dark = sradDark(o.p, night); lit = Math.max(lit, dark); o.node.metadata.night(dark, d, dt); if (d < bd) { bd = d; best = o; } }
      // --- the driver: gets in once you come near (one per machine), only drawn close by
      if (driver) for (const o of builder.objs) if (o.p && isSrad(o.p.t) && o.node.metadata && o.node.metadata.seat) { const M = o.node.metadata, d = Math.hypot(o.p.x - eye.x, o.p.y + 3 - eye.y, o.p.z - eye.z);
        if (!M.man && d < 60) { M.man = {}; Promise.resolve(driver(M.seat, M.machine.sup)).then((m) => { if (!m) return; if (o.node.isDisposed && o.node.isDisposed()) { m.dispose(); return; } M.man = m; if (o.node.onDisposeObservable) o.node.onDisposeObservable.add(() => m.dispose()); }).catch((e) => console.warn('driver failed', e)); }
        else if (M.man && M.man.update) M.man.update(dt, d < 55, M.pose(), M.st.run); }
      if (best && Math.abs(lit - wasNight) > 0.01) { wasNight = lit; setSradNight(lit); }
      const A = audio(), hush = (but) => { for (const k in voices) if (k !== but) voices[k].set({ vol: 0 }); };
      if (!best) { hush(null); if (ps && last) for (const k of ['cut', 'crumb', 'drop']) ps[k].emitRate = 0; last = null; return; }
      const p = best.p, M = best.node.metadata, st = M.st, big = p.t === 'srad_b', run = st.run, flow = st.flow;
      // --- dust
      if (!ps && bd < 90) make();
      if (ps) { const on = active && bd < 80, near = on ? Math.min(1, (80 - bd) / 25) : 0, light = 0.36 + 0.64 * Math.min(1, day * 1.3), K = ps.k * (big ? 1.3 : 1);
        if (on && flow > 0.02) { const F = M.spots(), mat = p.lm || 'erde'; ps.cut.emitter = F.cut; ps.crumb.emitter = F.cut; ps.drop.emitter = F.drop; tint(ps.cut, mat, 0.46, light); tint(ps.drop, mat, 0.4, light); const c = matColor(mat, 1); ps.crumb.color1 = new BABYLON.Color4(c.r * light, c.g * light, c.b * light, 1); ps.crumb.color2 = new BABYLON.Color4(c.r * 0.7 * light, c.g * 0.7 * light, c.b * 0.7 * light, 1); ps.crumb.colorDead = ps.crumb.color2; }
        ps.cut.emitRate = 42 * K * flow * near; ps.crumb.emitRate = bd < 35 ? 90 * K * flow * near : 0; ps.drop.emitRate = 26 * K * flow * near; }
      last = best;
      // --- sound
      if (!A) return;
      const v = voices[p.t] || (voices[p.t] = sradVoice(A.ctx, A.out, big)); hush(p.t);
      const z = Math.hypot(p.x - (st.px ?? p.x), p.z - (st.pz ?? p.z)) / Math.max(dt, 1e-3); st.px = p.x; st.pz = p.z; drive += ((z > 0.03 ? Math.min(1, z / 0.5) : 0) - drive) * Math.min(1, dt * 4);
      const vol = active ? sradLoud(Math.max(0, bd - SRAD[p.t].half)) : 0, a = Math.atan2(p.x - eye.x, p.z - eye.z) - eye.yaw;
      v.set({ vol, pan: Math.sin(a) * Math.min(1, bd / 10) * 0.8, run, cut: flow, drive: drive * run, muffle: Math.min(0.9, Math.max(bd / 130, under * 0.5)) });
      // horn before it starts – not after short stops (full belt, switched off for a moment); a machine already running when you load stays quiet
      const on = !!(p.on && p.state === 'run'), k = was.get(p); if (on && k > 8 && vol > 0.02) v.horn(Math.sqrt(vol)); was.set(p, on ? 0 : k === undefined ? 99 : k + (active ? dt : 0));
      knockT -= dt; if (knockT <= 0) { knockT = 0.12 + Math.random() * 0.5; if (flow > 0.3 && vol > 0.03) v.knock(0.3 + Math.random() * 0.5); }
    },
  };
}
