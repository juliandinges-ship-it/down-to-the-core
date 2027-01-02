// Small signs "EIN" / "AUS" at the openings of machines (0.5.273), readable while you walk around, not only in build mode.
// All plates are thin instances of four meshes (one per text, one stake): at most four draw calls, however many machines stand there.
import { getLang } from '../ui/i18n.js';

// per machine and opening: [side, along, height] of the plate in model space (+z = front) and the heading it faces (0 = front, π = back, ±π/2 = sides)
const BACK = Math.PI, RIGHT = Math.PI / 2, LEFT = -Math.PI / 2;
// mounted flat on the housing where there is a flat wall, otherwise (last value 1) on a small stake beside the opening, so that nothing floats
export const SIGNS = {
  sieb: [['in', 0.58, -0.96, 0.62, BACK, 1], ['out', -0.58, 1.0, 0.62, 0, 1], ['rock', 1.12, 0.56, 0.62, RIGHT, 1]],
  brecher: [['in', 0, -0.82, 1.25, BACK], ['out', 0.62, 1.08, 0.62, 0, 1]],
  kiespresse: [['in', 0, -0.965, 0.98, BACK], ['out', 0.62, 1.08, 0.62, 0, 1]],
  sortierer2: [['in', 0, -0.68, 1.1, BACK], ['out', 0.58, 0.92, 0.62, 0, 1], ['out', 0.5, -0.4, 1.05, RIGHT]],
  sortierer3: [['in', 0, -0.68, 1.1, BACK], ['out', 0.58, 0.92, 0.62, 0, 1], ['out', 0.5, -0.4, 1.05, RIGHT], ['out', -0.5, -0.4, 1.05, LEFT]],
  teiler: [['in', 0.6, -1.02, 0.62, BACK, 1], ['out', -0.6, 1.1, 0.62, 0, 1], ['out', 1.1, -0.6, 0.62, RIGHT, 1]],
  zusammen: [['out', 0.6, 1.1, 0.62, 0, 1]],
  raeumer: [['out', 0.75, 1.24, 0.62, 0, 1]],
  trichter: [['out', 0.62, 1.08, 0.62, 0, 1]],
  ofen1: [['in', 0, -0.66, 1.15, BACK], ['out', 0, 0.78, 1.3, 0]],
  ofen2: [['in', 0, -0.74, 1.1, BACK], ['out', 0, 0.86, 1.3, 0]],
  ofen3: [['in', 0, -1.01, 1.1, BACK], ['out', 0, 1.13, 1.3, 0]],
};
export const SIGN_FAR = 26; // metres: beyond that the text could not be read anyway
export const signText = (kind, de) => (kind === 'in' ? (de ? 'EIN' : 'IN') : kind === 'out' ? (de ? 'AUS' : 'OUT') : de ? 'GESTEIN' : 'ROCK');
// plates near the player → { in: [{ x, y, z, yaw }], out: [...], rock: [...] }
export function signsNear(placed, px, py, pz) {
  const out = { in: [], out: [], rock: [], post: [] };
  for (const p of placed) {
    const S = SIGNS[p.t]; if (!S || p.shaft || Math.hypot(p.x - px, p.z - pz) > SIGN_FAR || Math.abs(p.y - py) > 8) continue;
    const c = Math.cos(p.yaw || 0), s = Math.sin(p.yaw || 0);
    for (const [k, a, b, h, w, stake] of S) {
      const q = { x: p.x + a * c + b * s, y: p.y + h, z: p.z - a * s + b * c, yaw: (p.yaw || 0) + w }; out[k].push(q);
      if (stake) out.post.push({ ...q, x: q.x - Math.sin(q.yaw) * 0.015, z: q.z - Math.cos(q.yaw) * 0.015, y: p.y + h / 2 - 0.05 });
    }
  }
  return out;
}
const POST_H = 0.8;
const LOOK = { in: ['#1f5f8f', '#ffffff'], out: ['#1f7a3c', '#ffffff'], rock: ['#6a5a44', '#ffffff'] };
export function makeSigns(scene) {
  const B = BABYLON, M = {}; let t = 0, lang = '', sig = '';
  for (const k in LOOK) {
    const m = B.MeshBuilder.CreatePlane('schild_' + k, { width: k === 'rock' ? 0.46 : 0.3, height: 0.13, sideOrientation: B.Mesh.FRONTSIDE }, scene);
    const mat = new B.StandardMaterial('schildM_' + k, scene), tex = new B.DynamicTexture('schildT_' + k, { width: k === 'rock' ? 256 : 160, height: 72 }, scene, true);
    mat.diffuseTexture = tex; mat.emissiveColor = new B.Color3(0.28, 0.28, 0.28); mat.specularColor = new B.Color3(0, 0, 0);
    m.material = mat; m.isPickable = false; m.setEnabled(false); M[k] = { m, tex, w: k === 'rock' ? 256 : 160 };
  }
  { const m = B.MeshBuilder.CreateBox('schild_post', { width: 0.03, height: POST_H, depth: 0.02 }, scene), mat = new B.StandardMaterial('schildM_post', scene); mat.diffuseColor = new B.Color3(0.12, 0.12, 0.13); mat.specularColor = new B.Color3(0.05, 0.05, 0.05); m.material = mat; m.isPickable = false; m.setEnabled(false); M.post = { m }; }
  const draw = (de) => { for (const k in LOOK) { const { tex, w } = M[k], g = tex.getContext(); if (!g || !g.fillRect) continue; g.fillStyle = LOOK[k][0]; g.fillRect(0, 0, w, 72); g.strokeStyle = LOOK[k][1]; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, 62); g.fillStyle = LOOK[k][1]; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(signText(k, de), w / 2, 38); tex.update(); } };
  return { sync(dt, placed, px, py, pz) {
    t -= dt; if (t > 0) return; t = 0.4;
    if (lang !== getLang()) { lang = getLang(); draw(lang !== 'en'); }
    const L = signsNear(placed, px, py, pz), s = JSON.stringify(L); if (s === sig) return; sig = s;
    const q = new B.Quaternion(), one = new B.Vector3(1, 1, 1), pos = new B.Vector3();
    for (const k in M) {
      const list = L[k], m = M[k].m; if (!list.length) { m.setEnabled(false); continue; }
      const buf = new Float32Array(list.length * 16);
      list.forEach((a, i) => { B.Quaternion.RotationYawPitchRollToRef(a.yaw + Math.PI, 0, 0, q); pos.set(a.x, a.y, a.z); B.Matrix.Compose(one, q, pos).copyToArray(buf, i * 16); });
      m.thinInstanceSetBuffer('matrix', buf, 16, false); m.thinInstanceRefreshBoundingInfo && m.thinInstanceRefreshBoundingInfo(false); m.setEnabled(true);
    }
  } };
}
