// 0.5.236: price and order board next to the buyer's scale: posts, frame and roof join the building's own meshes, the face is one canvas texture
import { MATERIALS } from '../data/catalog.js';
import { tn } from '../ui/i18n.js';
import { box, plane } from './geo.js';
export const BOARD_POS = { x: -5.7, z: 9.5, rot: 0.55, post: 1.55 }; // in the buyer's coordinates
const W = 1536, H = 944, FONT = 'px "Segoe UI", Arial, sans-serif';
export function buildBoard(scene, parent, mat) {
  const B = BABYLON, n = new B.TransformNode('tafel', scene); n.parent = parent; n.position.set(BOARD_POS.x, 0, BOARD_POS.z); n.rotation.y = BOARD_POS.rot;
  for (const x of [-1, 1]) { box('tafelPfosten', 0.12, 3.4, 0.12, n, [x * BOARD_POS.post, 1.5, -0.08], mat); box('tafelFuss', 0.4, 0.12, 0.4, n, [x * BOARD_POS.post, 0.02, -0.08], mat); }
  box('tafelRahmen', 3.7, 2.3, 0.12, n, [0, 2.05, 0], mat); box('tafelDach', 3.9, 0.08, 0.5, n, [0, 3.26, 0.12], mat);
  const tex = new B.DynamicTexture('tafelTex', { width: W, height: H }, scene, true), m = new B.StandardMaterial('tafelMat', scene);
  tex.anisotropicFilteringLevel = 8; m.emissiveTexture = tex; m.disableLighting = true; m.emissiveColor = new B.Color3(0, 0, 0); m.specularColor = new B.Color3(0, 0, 0);
  plane('tafelBild', 3.44, 2.1, n, [0, 2.05, 0.075], m, [0, Math.PI, 0]);
  return { node: n, draw: (d, lang) => { paintBoard(tex.getContext(), d, lang); tex.update(); } };
}
export function paintBoard(c, d, lang) {
  const de = lang !== 'en', T = (s, x, y, f, col, al = 'left', max) => { c.font = f + FONT; c.fillStyle = col; c.textAlign = al; if (max) c.fillText(s, x, y, max); else c.fillText(s, x, y); }, R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const num = (v, k) => v.toLocaleString(de ? 'de-DE' : 'en-US', { minimumFractionDigits: k, maximumFractionDigits: k });
  R('#10181d', 0, 0, W, H); T(de ? 'PREISE' : 'PRICES', 40, 86, 'bold 58', '#ffb02e'); T(de ? '€ je kg' : '€ per kg', 660, 86, '40', '#c8d4da', 'right'); T(de ? 'AUFTRÄGE' : 'ORDERS', 740, 86, 'bold 58', '#ffb02e'); R('#33434d', 696, 36, 4, H - 72);
  const n = d.prices.length, two = n > 9, per = two ? Math.ceil(n / 2) : Math.max(7, n), rh = Math.min(two ? 80 : 112, 800 / per), cw = two ? 316 : 640, fs = Math.min(two ? 36 : 62, rh * 0.56);
  d.prices.forEach((p, i) => { const x = 30 + Math.floor(i / per) * (cw + 8), k = i % per, y = 118 + k * rh, b = y + rh * 0.62, q = rh * 0.44;
    R(k % 2 ? '#141f26' : '#1c2b34', x, y, cw, rh - 6); R('#5b6b75', x + 10, y + (rh - 6 - q) / 2 - 2, q + 4, q + 4); R(MATERIALS[p.mat].color || '#888', x + 12, y + (rh - 6 - q) / 2, q, q);
    T(tn(MATERIALS[p.mat].name), x + q + 26, b, 'bold ' + fs, p.want ? '#ffd27a' : '#eef3f5', 'left', cw - q - 26 - fs * 3.4); T(num(p.price, p.price >= 100 ? 0 : 2), x + cw - 12, b, 'bold ' + fs, '#7dff9a', 'right'); });
  if (!d.orders.length) { const s = de ? (d.day < 2 ? ['Ab Tag 2 gibt es hier', 'jeden Morgen Aufträge', 'mit Bonus.'] : ['Gerade keine Aufträge.', 'Morgen früh kommen neue.']) : (d.day < 2 ? ['From day 2 you find', 'orders with a bonus here', 'every morning.'] : ['No orders right now.', 'New ones tomorrow morning.']); s.forEach((l, i) => T(l, 750, 210 + i * 62, '50', '#eef3f5')); }
  d.orders.forEach((o, i) => { const y = 118 + i * 266; R('#1c2b34', 726, y, 776, 250); T(`${num(o.kg, 0)} kg ${tn(MATERIALS[o.mat].name)}`, 754, y + 68, 'bold 48', '#eef3f5', 'left', 470);
    T(o.left <= 0 ? (de ? 'letzter Tag' : 'last day') : de ? `noch ${o.left} Tag${o.left > 1 ? 'e' : ''}` : `${o.left} day${o.left > 1 ? 's' : ''} left`, 1476, y + 66, '36', o.left <= 0 ? '#ff8a5c' : '#9fb0ba', 'right');
    R('#0a1014', 754, y + 98, 722, 32); R('#4fc46f', 754, y + 98, 722 * Math.min(1, o.done / o.kg), 32); T(`${num(Math.floor(o.done), 0)} / ${num(o.kg, 0)} kg`, 754, y + 202, '40', '#c8d4da'); T(`Bonus ${num(o.reward, 0)} €`, 1476, y + 202, 'bold 46', '#7dff9a', 'right'); });
}
