// 0.5.243: what you see in the boring machine's shaft – lift, rings, lamps, railing, bridges and chamber timber.
// A few boxes drawn many times (thin instances); only the part within ±45 m of the player is filled in.
import { SCHACHT, ROOM, liftPoint, cageY, stopsOf, lampsOf, railSegs, liftSegs, CONVEY } from '../game/schacht.js';
import { pbr } from './materials.js';

let mats = null;
function materials(scene) {
  if (mats && mats.scene === scene) return mats;
  const glow = new BABYLON.StandardMaterial('schachtLicht', scene);
  glow.emissiveColor = new BABYLON.Color3(1, 0.82, 0.45); glow.disableLighting = true;
  return (mats = { scene, glow, steel: pbr('schachtStahl', { color: '#8a9096', metallic: 0.7, roughness: 0.45 }), paint: pbr('schachtGelb', { color: '#d99a1c', roughness: 0.55 }),
    wood: pbr('schachtHolz', { color: '#7a5a38', roughness: 0.85 }), dark: pbr('schachtRost', { color: '#3f4246', metallic: 0.6, roughness: 0.6 }) });
}
const M4 = (x, y, z, yaw, w, h, d, out) => BABYLON.Matrix.Compose(new BABYLON.Vector3(w, h, d), BABYLON.Quaternion.RotationYawPitchRoll(yaw, 0, 0), new BABYLON.Vector3(x, y, z)).copyToArray(out, out.length);

export function makeShaftLayer(scene) {
  const views = new Map();
  const view = (sh) => {
    const Mt = materials(scene), mk = (k) => { const m = BABYLON.MeshBuilder.CreateBox('schacht_' + k + sh.id, { size: 1 }, scene); m.material = Mt[k]; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; return m; };
    const set = () => ({ paint: mk('paint'), steel: mk('steel'), glow: mk('glow'), wood: mk('wood'), dark: mk('dark') });
    const set2 = (k0) => Object.fromEntries(Object.entries(set()).map(([k, m]) => [k, (m.name = k0 + k + sh.id, m)]));
    const one = (k0) => { const m = mk('paint'); m.name = k0 + 'paint' + sh.id; m.setEnabled(false); return m; };   // (0.5.292: the four unused parts of each were left over as black boxes in the middle of the property)
    return { sig: '', off: 0, up: one('auf_'), down: one('ab_'), meshes: set(), cage: buildCage(set2('korb_'), mk('steel')), headframe: true };
  };
  // the cage, built once around its own floor centre; only its position changes while it drives
  function buildCage(meshes, cable) {
    const B = { paint: [], steel: [], glow: [], wood: [], dark: [] }, h = SCHACHT.cageHalf, e = SCHACHT.cageDeep, box = (k, x, y, z, w, hh, d) => M4(x, y, z, 0, w, hh, d, B[k]);
    for (let u = -h + 0.08; u < h; u += 0.14) box('dark', u, -0.03, 0, 0.09, 0.05, 2 * e); // grating floor
    for (const sx of [-h, h]) for (const sz of [-e, e]) box('paint', sx, 1.15, sz, 0.08, 2.3, 0.08);
    for (const y of [-0.06, 2.3]) { for (const sz of [-e, e]) box('paint', 0, y, sz, 2 * h + 0.08, 0.1, 0.08); for (const sx of [-h, h]) box('paint', sx, y, 0, 0.08, 0.1, 2 * e + 0.08); }
    box('steel', 0, 2.36, 0, 2 * h - 0.1, 0.04, 2 * e - 0.1); // roof
    for (const y of [0.55, 1.1]) { box('paint', 0, y, -e, 2 * h, 0.05, 0.05); for (const sx of [-h, h]) box('paint', sx, y, 0, 0.05, 0.05, 2 * e); } // (+z is the open door side)
    for (let u = -h + 0.19; u < h; u += 0.19) box('steel', u, 0.55, -e, 0.02, 1.1, 0.02);
    for (let u = -e + 0.19; u < e; u += 0.19) for (const sx of [-h, h]) box('steel', sx, 0.55, u, 0.02, 1.1, 0.02);
    box('dark', 0, 2.2, -e + 0.1, 0.24, 0.08, 0.12); box('glow', 0, 2.12, -e + 0.1, 0.18, 0.08, 0.08);
    for (const k in B) { const m = meshes[k]; if (B[k].length) m.thinInstanceSetBuffer('matrix', new Float32Array(B[k]), 16, true); else m.setEnabled(false); }
    return { meshes, cable, used: Object.keys(B).filter((k) => B[k].length) };
  }
  // the cage drives: move it and let the rope run from its roof up to the pulley
  function drive(V, sh, show) {
    const C = V.cage, y = cageY(sh), [x, z] = liftPoint(sh, 0, SCHACHT.cageAt), on = show && sh.top - sh.lb >= 2;
    for (const k of C.used) { const m = C.meshes[k]; m.setEnabled(on); m.position.set(x, y, z); m.rotation.y = sh.yaw + Math.PI; }
    C.cable.setEnabled(on);
    const len = sh.top + 3.3 - (y + 2.36); C.cable.position.set(x, y + 2.36 + len / 2, z); C.cable.scaling.set(0.035, len, 0.035);
  }
  function fill(V, sh, py) {
    const B = { paint: [], steel: [], glow: [], wood: [], dark: [] }, box = (k, x, y, z, yaw, w, h, d) => M4(x, y, z, yaw, w, h, d, B[k]);
    const R = SCHACHT.R, yaw = sh.yaw, sx = Math.cos(yaw), sz = -Math.sin(yaw), bx = -Math.sin(yaw), bz = -Math.cos(yaw); // sideways / towards the chambers
    const lo = Math.max(sh.lb, py - 45), hi = Math.min(sh.top, py + 45), built = sh.top - sh.lb >= 2, c = SCHACHT.cageAt, h = SCHACHT.cageHalf;
    // guide rails left and right of the cage, held by a cross brace every 4 m
    if (built && py + 45 > sh.lb) for (const s of [-1, 1]) {
      const [x, z] = liftPoint(sh, s * (h + 0.09), c), top = hi >= sh.top ? sh.top + 3.3 : hi;
      box('steel', x, (lo + top) / 2, z, yaw, 0.07, Math.max(0.1, top - lo), 0.12);
      const len = Math.sqrt(R * R - c * c) - h - 0.09, [ax, az] = liftPoint(sh, s * (h + 0.09 + len / 2), c);
      for (let k = Math.ceil((sh.top - hi) / 4); sh.top - k * 4 - 2 >= lo; k++) box('dark', ax, sh.top - k * 4 - 2, az, yaw, len, 0.07, 0.07);
    }
    // headframe over the hole: two posts outside the railing, a beam and the pulley (stays when the machine is gone)
    if (built && py > sh.top - 45) {
      const [mx, mz] = liftPoint(sh, 0, c);
      for (const s of [-1, 1]) { const [x, z] = liftPoint(sh, s * 2.45, c); box('paint', x, sh.top + 1.75, z, yaw, 0.16, 3.5, 0.16); }
      box('paint', mx, sh.top + 3.55, mz, yaw, 5.06, 0.2, 0.18);
      box('dark', mx, sh.top + 3.35, mz, yaw, 0.1, 0.32, 0.32);
    }
    // bucket belt up to the head bunker, with the cable beside it (only when there is a sole to serve)
    V.up.setEnabled(false); V.down.setEnabled(false);
    if (sh.soles.length) {
      const low = sh.top - Math.max(...sh.soles), a = Math.max(low - 0.2, py - 45), z0 = Math.min(sh.top + 3, py + 45), P = (side, q) => liftPoint(sh, side, q);
      if (z0 > a) {
        for (const dq of [-0.13, 0.13]) { const [x, z] = P(CONVEY.side, CONVEY.q + dq); box('dark', x, (a + z0) / 2, z, yaw, 0.3, z0 - a, 0.02); }
        for (const ds of [-0.22, 0.22]) { const [x, z] = P(CONVEY.side + ds, CONVEY.q); box('steel', x, (a + z0) / 2, z, yaw, 0.05, z0 - a, 0.05); }
        for (let y = Math.ceil(a / 2) * 2; y < z0; y += 2) { const [x, z] = P(CONVEY.side, CONVEY.q); box('steel', x, y, z, yaw, 0.46, 0.05, 0.05); }
        { const [x, z] = P(2.0, 0.9); box('dark', x, (a + Math.min(z0, sh.top)) / 2, z, yaw, 0.05, Math.max(0.1, Math.min(z0, sh.top) - a), 0.05); } // power cable
        for (const [mesh, dq] of [[V.up, -0.2], [V.down, 0.2]]) {
          const list = [], [x, z] = P(CONVEY.side, CONVEY.q + dq);
          for (let y = Math.ceil(a / 0.6) * 0.6; y < z0 - 0.3; y += 0.6) M4(x, y, z, yaw, 0.34, 0.14, 0.13, list);
          if (list.length) { mesh.setEnabled(true); mesh.thinInstanceSetBuffer('matrix', new Float32Array(list), 16, false); }
        }
      }
      // feed chute at every sole, and at the top the chute over into the bunker
      const chute = (s1, q1, y1, s2, q2, y2) => {
        const [x1, z1] = P(s1, q1), [x2, z2] = P(s2, q2), h = Math.hypot(x2 - x1, z2 - z1), m = BABYLON.Matrix.Compose(new BABYLON.Vector3(0.4, 0.14, Math.hypot(h, y2 - y1)),
          BABYLON.Quaternion.RotationYawPitchRoll(Math.atan2(x2 - x1, z2 - z1), -Math.atan2(y2 - y1, h), 0), new BABYLON.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
        m.copyToArray(B.paint, B.paint.length);
      };
      for (const d of sh.soles) { const f = sh.top - d; if (Math.abs(f - py) < 45) chute(-2.3, 3.4, f + 0.55, CONVEY.side, CONVEY.q + 0.2, f + 0.2); }
      if (py > sh.top - 45) chute(CONVEY.side, CONVEY.q, sh.top + 3, -3.8, CONVEY.q, sh.top + 1.55);
    }
    // steel ribs every 4 m, open where a chamber is
    const atSole = (y) => sh.soles.some((d) => y > sh.top - d - 0.3 && y < sh.top - d + ROOM.h + 0.3);
    for (let k = 1; ; k++) {
      const y = sh.top - k * SCHACHT.ringStep; if (y < Math.max(sh.bottom + 1, py - 45)) break; if (y > py + 45 || atSole(y)) continue;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; box('steel', sh.x + Math.sin(a) * (R - 0.04), y, sh.z + Math.cos(a) * (R - 0.04), a, R * 0.27, 0.14, 0.08); }
    }
    // lamps (shaft wall and chambers): housing and glowing glass
    for (const l of lampsOf(sh, py)) { const a = Math.atan2(l.x - sh.x, l.z - sh.z); box('dark', l.x, l.y + 0.13, l.z, a, 0.3, 0.07, 0.2); box('glow', l.x, l.y, l.z, a, 0.2, 0.18, 0.12); }
    // stops: a bridge from the cage to the ground
    for (const q of stopsOf(sh)) {
      if (q.kind === 'bottom' || !built || Math.abs(q.y - py) > 45) continue;
      for (let u = -0.93; u < 1; u += 0.16) { const [x, z] = liftPoint(sh, u, c + SCHACHT.cageDeep + 0.25); box('dark', x, q.y - 0.03, z, yaw, 0.1, 0.05, 0.7); }
    }
    // soles: timber frames in the chamber
    for (const d of sh.soles) {
      const f = sh.top - d; if (Math.abs(f - py) > 45) continue;
      for (let q = 3; q < ROOM.far; q += 1.6) {
        for (const s of [-1, 1]) box('wood', sh.x + bx * q + sx * s * (ROOM.half - 0.15), f + ROOM.h / 2 - 0.1, sh.z + bz * q + sz * s * (ROOM.half - 0.15), yaw, 0.2, ROOM.h - 0.2, 0.2);
        box('wood', sh.x + bx * q, f + ROOM.h - 0.2, sh.z + bz * q, yaw, 2 * ROOM.half - 0.1, 0.22, 0.24);
      }
    }
    // railing around the hole
    if (py > sh.top - 45) for (const c of railSegs(sh)) {
      const [x1, z1, x2, z2] = c.seg, len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1);
      box('paint', x1, sh.top + 0.52, z1, a, 0.06, 1.08, 0.06);
      for (const h of [0.6, 1.05]) box('paint', (x1 + x2) / 2, sh.top + h, (z1 + z2) / 2, a, 0.045, 0.045, len);
    }
    // hand rails and closed gates at the stops (the same lines you bump into; the first four are the cage itself)
    for (const g of liftSegs(sh).slice(4)) {
      if (g.minY > 1e8 || Math.abs(g.minY - py) > 45) continue;
      const [x1, z1, x2, z2] = g.seg, len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), f = g.minY + 0.3;
      for (const x of [[x1, z1], [x2, z2]]) box('paint', x[0], f + 0.55, x[1], a, 0.06, 1.1, 0.06);
      for (const y of [0.6, 1.07]) box('paint', (x1 + x2) / 2, f + y, (z1 + z2) / 2, a, 0.045, 0.045, len);
    }
    for (const k in B) { const m = V.meshes[k]; if (B[k].length) { m.setEnabled(true); m.thinInstanceSetBuffer('matrix', new Float32Array(B[k]), 16, false); } else m.setEnabled(false); }
  }
  return {
    // the buckets run while something is carried up
    run(id, dt) { const V = views.get(id); if (!V) return; V.off = (V.off + dt * 1.6) % 0.6; V.up.position.y = V.off; V.down.position.y = -V.off; },
    sync(shafts, px, py, pz) {
      for (const [id, V] of views) if (!(shafts || []).some((q) => q.id === id)) { for (const k in V.meshes) V.meshes[k].setEnabled(false); V.up.setEnabled(false); V.down.setEnabled(false); V.sig = 'gone'; if (V.root) V.root.setEnabled(false); views.delete(id); }
      for (const sh of shafts || []) {
        let V = views.get(sh.id);
        const near = Math.hypot(sh.x - px, sh.z - pz) < 70;
        if (!V) { if (!near) continue; V = view(sh); views.set(sh.id, V); }
        const sig = near ? Math.round(py / 16) + ':' + Math.floor(sh.lb / 2) + ':' + Math.floor(sh.bottom / 4) + ':' + sh.soles.join() + ':' + (sh.go == null ? Math.round(cageY(sh) * 10) : 'go') : 'far';
        drive(V, sh, near);
        if (sig === V.sig) continue;
        V.sig = sig;
        if (near) fill(V, sh, Math.round(py / 16) * 16); else { for (const k in V.meshes) V.meshes[k].setEnabled(false); V.up.setEnabled(false); V.down.setEnabled(false); }
      }
    },
  };
}
