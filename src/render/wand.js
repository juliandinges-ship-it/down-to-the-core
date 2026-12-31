// The tool wall on the veranda (0.5.347): boards, equal iron hooks and a shelf (part of the shop), and the tools that hang there. Places and rules: game/wand.js
import { box, cyl, plane } from './geo.js';
import { buildTool } from './models.js';
import { WAND, HOOKS, hookAt } from '../game/wand.js';
import { wbox } from '../world/hallteile.js';
export function buildWand(scene, r, m, p, sign) {
  const T = 1.2, part = (x, z, ry) => { const n = new BABYLON.TransformNode('wand', scene); n.parent = r; n.position.set(x, WAND.floor, z); n.rotation.y = ry; return n; }, A = part(...WAND.a, 0), B = part(...WAND.b, Math.PI / 2);
  for (const [n, w] of [[A, 2.96], [B, 3.1]]) { wbox('wandBrett', w, 2.46, 0.05, n, [0, 1.33, 0], p.pale, null, true, T); for (const y of [0.1, 2.56]) box('wandLeiste', w + 0.04, 0.1, 0.08, n, [0, y, 0.01], p.red); wbox('wandHolz', w - 0.06, 0.13, 0.04, n, [0, WAND.y, 0.045], p.wall, null, false, T); }
  box('wandEcke', 0.14, 2.62, 0.16, r, [-5.89, WAND.floor + 1.31, 3.74], p.red);   // corner post, closes the gap between the two walls
  wbox('wandRueck', 3.1, 2.46, 0.03, B, [0, 1.33, -0.045], p.wall, null, false, T);   // seen from outside
  for (let i = 0; i < HOOKS; i++) { const h = hookAt(i), n = i < WAND.n ? A : B, x = i < WAND.n ? h.x - WAND.a[0] : WAND.b[1] - h.z, y = WAND.y, z = WAND.z, s = m.steelDark;
    box('wandHaken', 0.07, 0.17, 0.014, n, [x, y - 0.01, z + 0.007], s, null, false); for (const q of [-0.07, 0.05]) cyl('wandHaken', 0.02, 0.02, 0.012, n, [x, y + q, z + 0.018], s, [Math.PI / 2, 0, 0], 6, false);
    cyl('wandHaken', 0.022, 0.026, 0.17, n, [x, y - 0.01, z + 0.09], s, [Math.PI / 2 - 0.12, 0, 0], 8, false); cyl('wandHaken', 0.02, 0.022, 0.07, n, [x, y + 0.03, z + 0.178], s, [0.2, 0, 0], 8, false); }
  wbox('wandBord', 2.9, 0.05, 0.44, A, [0, WAND.shelf - 0.025, 0.25], p.wall, null, true, T); for (const x of [-1.3, 0, 1.3]) wbox('wandBein', 0.07, WAND.shelf - 0.05, 0.36, A, [x, (WAND.shelf - 0.05) / 2, 0.23], p.wall, null, true, T);
  box('wandSchild', 1.7, 0.33, 0.05, A, [0, 2.76, 0.02], p.red, null, false); plane('wandSchrift', 1.6, 0.25, A, [0, 2.76, 0.05], sign, [0, Math.PI, 0]);
}
export class WandViews {
  constructor(scene, game, at) { this.scene = scene; this.game = game; this.root = new BABYLON.TransformNode('wandWerkzeug', scene); this.root.position.set(at.x, at.y, at.z); this.root.rotation.y = at.rot; this.V = []; }
  update(px, pz) {
    const H = this.game.s.hooks || [], near = Math.hypot(px - this.root.position.x, pz - this.root.position.z) < 30; if (near !== this.near) { this.near = near; this.root.setEnabled(near); }
    if (!near) return; for (let i = 0; i < Math.max(H.length, this.V.length); i++) { const v = this.V[i], id = H[i] || null; if ((v ? v.id : null) === id) continue; if (v) v.n.dispose(false, false); this.V[i] = id ? { id, n: this.hang(id, i) } : null; }
  }
  hang(id, i) {
    const t = buildTool(id, this.scene, 'wand'), pick = id.startsWith('spitzhacke'), b = t.getHierarchyBoundingVectors(true), p = hookAt(i, Math.floor(i / HOOKS)), n = new BABYLON.TransformNode('wandPlatz', this.scene); n.parent = this.root; n.position.set(p.x, p.y, p.z); n.rotation.y = p.yaw;
    t.parent = n; t.rotationQuaternion = null; t.rotation.set(0, pick ? Math.PI / 2 : 0, 0); t.position.set(0, 0.03 - Math.min(b.max.y, 0.12), (pick ? 0.045 : Math.max(0.03, -b.min.z)) + 0.05); for (const q of t.getChildMeshes(false)) q.isPickable = false; return n;
  }
}
