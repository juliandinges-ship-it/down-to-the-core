// Small helpers shared by the buyer's hall and the Annahme.
import { box } from '../render/geo.js';
import { pbr, canvasTexture, signLight } from '../render/materials.js';
// box with texture coordinates in metres (large walls would otherwise stretch one picture over their whole length)
export function wbox(n, w, h, d, r, p, mat, rot = null, cast = true, tile = 1.2) {
  const q = box(n, w, h, d, r, p, mat, rot, cast), uv = q.getVerticesData && q.getVerticesData('uv'); if (!uv || !uv.length) return q;
  const nor = q.getVerticesData('normal'), pos = q.getVerticesData('position');
  for (let i = 0; i < pos.length / 3; i++) { const nx = Math.abs(nor[i * 3]), ny = Math.abs(nor[i * 3 + 1]); uv[i * 2] = (nx > 0.5 ? pos[i * 3 + 2] : pos[i * 3]) / tile; uv[i * 2 + 1] = (ny > 0.5 ? pos[i * 3 + 2] : pos[i * 3 + 1]) / tile; }
  q.setVerticesData('uv', uv); return q;
}
export function signTex(name, text, sub, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#1c262d'; g.fillRect(0, 0, w, h); g.fillStyle = '#dfe0da'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${h * 0.5}px Inter, Arial, sans-serif`; g.fillText(text, w / 2, h * 0.36, w * 0.94); g.fillStyle = '#ffc861'; g.font = `700 ${h * 0.25}px Inter, Arial, sans-serif`; g.fillText(sub, w / 2, h * 0.8, w * 0.94);
  const t = canvasTexture(name, c), m = pbr(name + 'M', { tex: t, roughness: 0.8 }); return signLight(m, t);
}
