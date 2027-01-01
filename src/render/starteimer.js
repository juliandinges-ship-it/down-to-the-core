// The bucket you begin with (1.5 kg): an old food tin with a bent wire for a handle. Own geometry, surface painted from noise.
import { coneShape } from './ladung.js';
import { addCaster } from './geo.js';
import { surf, spin, fundMats, tint } from './fundmodelle.js';
// an old food tin: ribbed, rusty at both ends, what is left of a paper label, a bent wire for a handle
export function buildTin(scene) {
  const { hex, lerp, ss } = tint, FM = fundMats(scene), E = hex('#5d4530'), R = 0.056, H = 0.13;
  const m = scene.dttcTin || (scene.dttcTin = surf('blechdose', 41, (x, y, f) => { const v = y / 256, a = f(x, y, 4, 6), b = f(x + 40, y + 90, 12, 4), L = f(x + 130, y + 20, 5, 5); let q = lerp(hex('#77777a'), hex('#b3b2ab'), ss(0.3, 0.7, a)), z = a * 0.4;
    const u = x / 512, rag = 0.07 * (L - 0.5), on = u > 0.06 + rag * 0.6 && u < 0.6 + rag * 2.2 && v > 0.2 + rag && v < 0.8 + rag * 1.6 && b < 0.74;
    if (on) { z += 0.25; q = v < 0.33 || v > 0.68 ? hex('#7d3026') : hex('#cdbf98'); if (Math.abs(v - 0.345) < 0.012 || Math.abs(v - 0.665) < 0.012) q = hex('#b08f3e'); for (const cx of [0.17, 0.42]) { const dx = (u - cx) * 2.65, dy = v - 0.505, r = Math.hypot(dx, dy * 1.05); if (r < 0.115) q = lerp(hex('#a5352a'), hex('#c9553f'), ss(0.02, -0.08, dy + dx * 0.4)); if (Math.abs(dx) < 0.07 && dy < -0.085 && dy > -0.135 + Math.abs(dx) * 0.55) q = hex('#55703a'); } q = lerp(q, [128, 104, 76], 0.16 + 0.42 * ss(0.4, 0.72, a)); }
    const rost = Math.max(ss(0.17, 0.02, v + (b - 0.5) * 0.16), ss(0.8, 0.97, v + (b - 0.5) * 0.2), on ? 0 : ss(0.55, 0.68, b)); q = lerp(q, lerp(hex('#4a2c1d'), hex('#a1663b'), ss(0.35, 0.68, f(x, y + 50, 14, 4))), rost * 0.95); z += rost * 0.3 * b; q = lerp(q, E, ss(0.56, 0.74, f(x + 77, y, 3, 5)) * 0.55); return [q, z]; }, { roughness: 0.58, metallic: 0.35, deep: 2.4 }, 512, 256));
  const root = new BABYLON.TransformNode('bucket', scene), holder = new BABYLON.TransformNode('bucketHolder', scene), ax = new BABYLON.TransformNode('tin', scene); holder.parent = root; ax.parent = holder; ax.rotation.z = Math.PI / 2; ax.scaling.y = -1;
  const rib = (x) => { const t = x / H; return t > 0.2 && t < 0.82 ? 0.0011 * Math.cos(t * 78) : 0; }, dent = (r, x, t) => r - 0.005 * Math.exp(-(((Math.atan2(Math.sin(t - 4.4), Math.cos(t - 4.4))) / 0.4) ** 2) - (((x - 0.05) / 0.022) ** 2)), N = 64;
  const O = [[0, 0.003], [R - 0.004, 0.003], [R - 0.002, 0], [R + 0.0012, 0.0012], [R + 0.0012, 0.0035], [R, 0.005]]; for (let i = 1; i <= N; i++) { const x = 0.005 + i / N * (H - 0.008); O.push([R + rib(x), x]); } O.push([R + 0.0018, H - 0.002], [R + 0.0022, H], [R + 0.001, H + 0.0016], [R - 0.0008, H + 0.001]);
  const I = []; for (let i = N; i >= 0; i--) { const x = 0.006 + i / N * (H - 0.007); I.push([R + rib(x) - 0.0014, x]); } I.push([0, 0.006]);
  const body = spin(scene, O, m, { k: 52, axial: [H, 0], warp: dent }), inn = spin(scene, I, FM.rostD, { k: 40, su: 2, warp: dent }); body.parent = inn.parent = ax;
  const top = H + 0.085, V = (x, y, z) => new BABYLON.Vector3(x, y, z), path = []; for (let i = 0; i <= 36; i++) { const a = Math.PI * i / 36, w = Math.sin(a); path.push(V(Math.cos(a) * (R + 0.005) + 0.0025 * Math.sin(a * 5) * w, H - 0.013 + Math.pow(w, 0.7) * (top - H + 0.013) + 0.0015 * Math.sin(a * 7), 0.003 * Math.sin(a * 2))); }
  const wire = BABYLON.MeshBuilder.CreateTube('startWire', { path, radius: 0.0017, tessellation: 8 }, scene); wire.parent = holder; wire.material = FM.rostD; for (const x of [-1, 1]) { const h = BABYLON.MeshBuilder.CreateTorus('startEar', { diameter: 0.0085, thickness: 0.003, tessellation: 14 }, scene); h.parent = holder; h.rotation.z = Math.PI / 2; h.position.set(x * (R + 0.003), H - 0.013, 0); h.material = FM.rostD; }
  for (const q of holder.getChildMeshes()) { q.receiveShadows = true; q.isPickable = false; addCaster(q); if (q.material) q.material.backFaceCulling = false; }
  holder.position.set(0, -top, 0); const dims = { bottom: 0.007, rim: H - 0.004, rTop: R - 0.003, rBot: R - 0.003 }, fill = new BABYLON.Mesh('bucketFill', scene); fill.parent = holder; fill.isPickable = false; fill.isVisible = false; fill.receiveShadows = true;
  return { root, fill, shape: coneShape(dims.rBot, dims.rTop, dims.bottom, dims.rim, 0.005), s: 1, glb: true, dims, gripH: top };
}
