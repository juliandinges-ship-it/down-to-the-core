// 0.5.266: what the walls of the mine look like. Until now every rock below 80 m had the same photo and ores could not be seen at all.
// Each point of the ground carries the colour of its host rock and – smoothly, 0.5 = edge – the nearest vein. Pure data, the shader is in terrain.js.
import { MATERIALS } from '../data/catalog.js';
// Shader text (terrain.js): towards plain soil the host colour runs out to 0, this brings its brightness back. so = share of plain soil, hs = sum of the host colour.
// 0.5.344: never brighter than rock can be. Ore in soil used to have plain soil AND a full host colour: it was lifted 8 times and glared white around every vein down to 8 m.
export const HOST_LIFT = 'max(max(1.0, 0.8 / max(0.02, hs)), min(1.0 / (1.0 - so), mix(2.4, 1.0, so / 0.88) / max(0.02, hs)))';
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
  const [o, w] = ore, q = rgb[o]; if (h === 'erde') return [0, 0, 0, -Math.max(0, Math.min(20, d)), q[0] * w, q[1] * w, q[2] * w, w]; // (ore in soil: the layers of the soil run on around it, 0.5.344)
  return [c[0], c[1], c[2], KIND[o] * w, q[0] * w, q[1] * w, q[2] * w, w];
}
