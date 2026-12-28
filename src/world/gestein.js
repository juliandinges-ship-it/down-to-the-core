// 0.5.266: what the walls of the mine look like. Until now every rock below 80 m had the same photo and ores could not be seen at all.
// Each point of the ground carries the colour of its host rock and – smoothly, 0.5 = edge – the nearest vein. Pure data, the shader is in terrain.js.
import { MATERIALS } from '../data/catalog.js';
export const HOST = { raseneisen: (d) => (d < 8 ? 'erde' : 'lehm'), malachit: 'sand', kohle: (d) => (d < 150 ? 'sandstein' : 'kalkstein'), kupfererz: 'kalkstein', nickelerz: 'erzgestein', zinkerz: 'erzgestein', zinnerz: 'erzgestein', bleierz: 'erzgestein', eisenerz: 'erzgestein', topas: 'quarzgestein', amethyst: 'quarzgestein', silbererz: 'quarzgestein', quarz: 'quarzgestein', smaragd: 'granit', golderz: 'granit', rubin: 'basalt', saphir: 'basalt', obsidian: 'basalt', schwefel: 'basalt', diamant: 'mantelgestein', platin: 'mantelgestein', magmakristall: 'kernschlacke' };
// how it shines: below 0.5 dull or glassy, 1 metal, 2 gem
export const KIND = { raseneisen: 0.5, malachit: 0.45, kohle: 0.3, kupfererz: 1, nickelerz: 1, zinkerz: 1, zinnerz: 1, bleierz: 1, eisenerz: 0.6, silbererz: 1, golderz: 1, platin: 1, topas: 2, amethyst: 2, quarz: 0.45, smaragd: 2, rubin: 2, saphir: 2, diamant: 2, obsidian: 2, magmakristall: 2, schwefel: 0 };
const rgb = {}; for (const k in MATERIALS) { const h = MATERIALS[k].color; rgb[k] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); }
// (a few tones as they read under lamp light; the catalogue colours are for icons and heaps)
Object.assign(rgb, { lehm: [0.66, 0.47, 0.32], erzgestein: [0.5, 0.43, 0.38], basalt: [0.56, 0.52, 0.52], eisenerz: [0.5, 0.25, 0.17], schiefer: [0.35, 0.37, 0.4], kohle: [0.09, 0.09, 0.1], obsidian: [0.2, 0.16, 0.27], nickelerz: [0.66, 0.63, 0.5], quarz: [0.8, 0.82, 0.84], mantelgestein: [0.52, 0.36, 0.28], kernschlacke: [0.5, 0.22, 0.12] });
// 8 numbers per point: host rock r g b, kind · weight | ore r g b · weight, weight. No host = plain soil: the 4th number is then minus its depth, for the layers in erdschichten.js
export function rockOf(m, d, ore) {
  if ((m === 'erde' && !ore) || d < 0.9) return [0, 0, 0, -Math.max(0, Math.min(20, d)), 0, 0, 0, 0];
  const h = HOST[m] ? (typeof HOST[m] === 'function' ? HOST[m](d) : HOST[m]) : m, c = rgb[h];
  if (!ore) return [c[0], c[1], c[2], 0, 0, 0, 0, 0];
  const [o, w] = ore, q = rgb[o]; return [c[0], c[1], c[2], KIND[o] * w, q[0] * w, q[1] * w, q[2] * w, w];
}
