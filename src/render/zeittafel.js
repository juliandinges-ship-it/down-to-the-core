// 0.5.283: the board with your best times, on the meadow beside the shop
import { REGIONS } from '../data/catalog.js';
import { hms } from '../game/zeit.js';
import { tn } from '../ui/i18n.js';
import { box, plane } from './geo.js';
export const TIMES_POS = { x: 31.2, z: 20.6, rot: -Math.PI / 2 - 0.5, half: 1.55 };
const W = 1280, H = 787, FONT = 'px "Segoe UI", Arial, sans-serif';
export function buildTimes(scene, n, wood) {
  const B = BABYLON;
  for (const x of [-1, 1]) { box('zeitPfosten', 0.14, 3.4, 0.14, n, [x * TIMES_POS.half, 1.5, -0.08], wood); }
  box('zeitRahmen', 3.7, 2.3, 0.12, n, [0, 2.05, 0], wood); box('zeitDach', 3.9, 0.08, 0.5, n, [0, 3.26, 0.12], wood);
  const tex = new B.DynamicTexture('zeitTex', { width: W, height: H }, scene, true), m = new B.StandardMaterial('zeitMat', scene);
  tex.anisotropicFilteringLevel = 8; m.emissiveTexture = tex; m.disableLighting = true; m.emissiveColor = new B.Color3(0, 0, 0); m.specularColor = new B.Color3(0, 0, 0);
  plane('zeitBild', 3.44, 2.1, n, [0, 2.05, 0.075], m, [0, Math.PI, 0]);
  return { draw: (d, lang) => { paintTimes(tex.getContext(), d, lang); tex.update(); } };
}
export function paintTimes(c, d, lang) {
  const de = lang !== 'en', T = (s, x, y, f, col, al = 'left', max) => { c.font = f + FONT; c.fillStyle = col; c.textAlign = al; if (max) c.fillText(s, x, y, max); else c.fillText(s, x, y); }, R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  R('#1b1511', 0, 0, W, H); T(de ? 'BESTZEITEN' : 'BEST TIMES', 34, 66, 'bold 48', '#ffb02e');
  T(d.bad ? (de ? 'zählt nicht: Testmodus' : 'does not count: test mode') : `${de ? 'dieser Durchgang' : 'this run'}: ${d.est ? '≈ ' : ''}${hms(d.t, false)} h`, 700, 62, '28', d.bad ? '#ff8a5c' : '#e8d9c5', 'right');
  R('#4a3a2c', 724, 26, 4, H - 52);
  T(de ? 'Schichtgrenze' : 'Layer', 46, 112, '24', '#b9a58c'); T(de ? 'jetzt' : 'now', 520, 112, '24', '#b9a58c', 'right'); T(de ? 'Bestzeit' : 'best', 692, 112, '24', '#b9a58c', 'right');
  d.rows.forEach((r, i) => { const y = 124 + i * 58; R(r.here ? '#4a3516' : i % 2 ? '#241c16' : '#2d231b', 30, y, 676, 54); const nx = REGIONS[i + 1];
    T(`${r.d.toLocaleString(de ? 'de-DE' : 'en-US')} m`, 46, y + 38, 'bold 30', '#f4eadc'); T(nx ? tn(nx.name) : '', 184, y + 37, '23', '#b9a58c', 'left', 205);
    T(r.now ? hms(r.now) : '–', 520, y + 38, '30', r.now && r.best && r.now <= r.best ? '#7dff9a' : '#f4eadc', 'right'); T(r.best ? hms(r.best) : '–', 692, y + 38, '30', '#ffd27a', 'right'); });
  const list = (L, y0, title) => { T(title, 752, y0, 'bold 32', '#ffb02e'); for (let i = 0; i < 5; i++) { const e = L[i], y = y0 + 14 + i * 58; R(i % 2 ? '#241c16' : '#2d231b', 746, y, 504, 54); T(`${i + 1}.`, 760, y + 38, 'bold 30', '#b9a58c'); if (e) { T((e.est ? '≈ ' : '') + hms(e.t), 1236, y + 38, 'bold 32', i ? '#f4eadc' : '#7dff9a', 'right'); T(e.name, 806, y + 38, '28', '#f4eadc', 'left', 250); } else T('–', 1236, y + 38, '30', '#6d5c4b', 'right'); } };
  T(de ? 'BIS ZUM ERDKERN' : 'TO THE CORE', 752, 66, 'bold 40', '#f4eadc'); list(d.frei, 122, de ? 'ohne Neustart-Bonus' : 'without restart bonus'); list(d.bonus, 468, de ? 'mit Neustart-Bonus' : 'with restart bonus');
}
