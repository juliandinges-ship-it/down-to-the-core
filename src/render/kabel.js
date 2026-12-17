// Draws the cable plan: one mesh for all cables, one for the extra wooden poles.
import { collector, UP } from './belt.js';
import { emit, id } from './becher.js';
import { FAM } from './srad.js';
import { addCaster } from './geo.js';
import { fold, bar, pole } from './strom.js';

function sag(G, a, b, mat) {
  const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), drop = Math.min(0.9, len * 0.035), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1;
  for (const s of [-0.34, 0.34]) { // two wires on the crossarm
    let prev = null;
    for (let i = 0; i <= 12; i++) { const t = i / 12, p = [a.x + dx * t - dz / L * s, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * drop, a.z + dz * t + dx / L * s]; if (prev) bar(G, mat, prev, p, 0.028); prev = p; }
  }
}
export function drawCables(scene, plan) {
  const G = collector(), P = collector(), meshes = [];
  for (const s of plan.spans) sag(G, s.a, s.b, s.on ? 'cable' : 'cableOff');
  for (const r of plan.runs) {
    const mat = r.on ? 'cable' : 'cableOff', t = r.thick ? 0.09 : 0.045, q = r.pts.map((p) => [p.x, p.y, p.z]);
    for (let i = 1; i < q.length; i++) bar(G, mat, q[i - 1], q[i], t);
    for (const [e, p] of [[r.from, q[0]], [r.to, q[q.length - 1]]]) { // plug and riser to the connection point
      const h = e.h ?? (e.t === 'mast' ? 1.0 : 0.6);
      bar(G, mat, p, [e.x, e.y + h, e.z], t);
      if (r.thick) G.box('paint', 0.18, 0.12, 0.18, p[0], p[1] + 0.03, p[2], id, 0.02);
    }
  }
  for (const m of plan.poles) pole(P, (q) => [q[0] + m.x, q[1] + m.y, q[2] + m.z], m.H);
  const root = new BABYLON.TransformNode('kabel', scene);
  for (const [C, name, cast] of [[G, 'kabel_', false], [P, 'mast_', true]]) for (const m of emit(scene, fold(C), root, null, name)) { m.parent = root; if (cast) addCaster(m); meshes.push(m); }
  return root;
}

// the excavator's cable in the air: one tube that follows the machine
export function makeAirCable(scene, on) {
  const mat = new BABYLON.PBRMaterial('airCable', scene); mat.albedoColor = on ? new BABYLON.Color3(0.03, 0.03, 0.035) : new BABYLON.Color3(0.3, 0.08, 0.06); mat.roughness = 0.6; mat.metallic = 0;
  const N = 24, path = Array.from({ length: N + 1 }, (_, i) => new BABYLON.Vector3(0, i * 0.01, 0));
  let mesh = BABYLON.MeshBuilder.CreateTube('airCable', { path, radius: 0.055, tessellation: 6, updatable: true }, scene), last = '';
  mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
  return {
    set(a, b) {
      const key = [b.x, b.y, b.z, a.x, a.z].map((v) => Math.round(v * 40)).join(); if (key === last) return; last = key;
      const drop = Math.min(0.7, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * 0.03);
      for (let i = 0; i <= N; i++) { const t = i / N; path[i].set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * drop, a.z + (b.z - a.z) * t); }
      mesh = BABYLON.MeshBuilder.CreateTube('airCable', { path, instance: mesh });
    },
    dispose() { mesh.dispose(); mat.dispose(); },
  };
}
