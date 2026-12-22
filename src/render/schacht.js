// 0.5.243: what you see in the boring machine's shaft – ladder, rings, lamps, railing, gratings and chamber timber.
// A few boxes drawn many times (thin instances); only the part within ±45 m of the player is filled in.
import { SCHACHT, ROOM, ladderAt, lampsOf, railSegs } from '../game/schacht.js';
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
    return { sig: '', meshes: { paint: mk('paint'), steel: mk('steel'), glow: mk('glow'), wood: mk('wood'), dark: mk('dark') } };
  };
  function fill(V, sh, py) {
    const B = { paint: [], steel: [], glow: [], wood: [], dark: [] }, box = (k, x, y, z, yaw, w, h, d) => M4(x, y, z, yaw, w, h, d, B[k]);
    const L = ladderAt(sh), R = SCHACHT.R, yaw = sh.yaw, sx = Math.cos(yaw), sz = -Math.sin(yaw); // sideways along the ladder
    const lo = Math.max(sh.lb, py - 45), hi = Math.min(sh.top, py + 45);
    // ladder: two rails, a rung every 30 cm, a bracket every 2 m
    if (hi > lo + 0.3) {
      for (const s of [-1, 1]) box('paint', L.x + sx * 0.25 * s, (lo + hi + (hi >= sh.top ? 1 : 0)) / 2, L.z + sz * 0.25 * s, yaw, 0.05, hi - lo + (hi >= sh.top ? 1 : 0), 0.05);
      for (let k = Math.ceil((sh.top - hi) / 0.3); sh.top - k * 0.3 >= lo; k++) box('paint', L.x, sh.top - k * 0.3, L.z, yaw, 0.5, 0.035, 0.035);
      for (let k = Math.ceil((sh.top - hi) / 2); sh.top - k * 2 >= lo; k++) box('dark', L.x + L.fx * 0.08, sh.top - k * 2, L.z + L.fz * 0.08, yaw, 0.62, 0.06, 0.12);
    }
    // steel ribs every 4 m, open where a chamber is
    const atSole = (y) => sh.soles.some((d) => y > sh.top - d - 0.3 && y < sh.top - d + ROOM.h + 0.3);
    for (let k = 1; ; k++) {
      const y = sh.top - k * SCHACHT.ringStep; if (y < Math.max(sh.bottom + 1, py - 45)) break; if (y > py + 45 || atSole(y)) continue;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; box('steel', sh.x + Math.sin(a) * (R - 0.04), y, sh.z + Math.cos(a) * (R - 0.04), a, R * 0.27, 0.14, 0.08); }
    }
    // lamps (shaft wall and chambers): housing and glowing glass
    for (const l of lampsOf(sh, py)) { const a = Math.atan2(l.x - sh.x, l.z - sh.z); box('dark', l.x, l.y + 0.13, l.z, a, 0.3, 0.07, 0.2); box('glow', l.x, l.y, l.z, a, 0.2, 0.18, 0.12); }
    // soles: grating over the ladder half, timber frames in the chamber
    for (const d of sh.soles) {
      const f = sh.top - d; if (Math.abs(f - py) > 45) continue;
      const bx = L.fx, bz = L.fz;
      for (let u = -R + 0.25; u < R; u += 0.22) { const len = Math.sqrt(Math.max(0, R * R - u * u)); box('dark', sh.x + sx * u + bx * len / 2, f - 0.03, sh.z + sz * u + bz * len / 2, yaw, 0.07, 0.05, len); }
      for (const q of [0.05, R * 0.55]) box('steel', sh.x + bx * q, f - 0.09, sh.z + bz * q, yaw, 2 * Math.sqrt(R * R - q * q), 0.1, 0.08);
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
    for (const k in B) { const m = V.meshes[k]; if (B[k].length) { m.setEnabled(true); m.thinInstanceSetBuffer('matrix', new Float32Array(B[k]), 16, false); } else m.setEnabled(false); }
  }
  return {
    sync(shafts, px, py, pz) {
      for (const sh of shafts || []) {
        let V = views.get(sh.id);
        const near = Math.hypot(sh.x - px, sh.z - pz) < 70;
        if (!V) { if (!near) continue; V = view(sh); views.set(sh.id, V); }
        const sig = near ? Math.round(py / 8) + ':' + Math.floor(sh.lb / 2) + ':' + Math.floor(sh.bottom / 4) + ':' + sh.soles.join() : 'far';
        if (sig === V.sig) continue;
        V.sig = sig;
        if (near) fill(V, sh, Math.round(py / 8) * 8); else for (const k in V.meshes) V.meshes[k].setEnabled(false);
      }
    },
  };
}
