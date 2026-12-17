// the dirt in a bucket must stay inside its wall (it used to poke through low down and flicker)
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { BUCKET } from '../../src/render/models.js';

function wall(lib, material) { // smallest radius of the wall per height, read from the model file
  const d = readFileSync(new URL(`../../assets/models/${lib}.glb`, import.meta.url)), n = d.readUInt32LE(12);
  const j = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n), rings = new Map();
  for (const m of j.meshes) for (const pr of m.primitives) {
    if (m.name !== 'Body' || j.materials[pr.material].name !== material) continue;
    const a = j.accessors[pr.attributes.POSITION], v = j.bufferViews[a.bufferView], st = v.byteStride || 12, o = (v.byteOffset || 0) + (a.byteOffset || 0);
    for (let i = 0; i < a.count; i++) { const at = o + i * st, y = bin.readFloatLE(at + 4), r = Math.hypot(bin.readFloatLE(at), bin.readFloatLE(at + 8)); rings.set(y, Math.min(r, rings.get(y) ?? 9)); }
  }
  return [...rings].sort((a, b) => a[0] - b[0]);
}
const at = (w, y) => { const i = w.findIndex((q) => q[0] >= y); if (i <= 0) return w[i < 0 ? w.length - 1 : 0][1]; const [a, b] = [w[i - 1], w[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
for (const [lib, mat] of [['eimer_klein', 'Galvanized interior'], ['eimer_gross', 'Polyethylene']]) {
  const D = BUCKET[lib], w = wall(lib, mat); let worst = -1;
  for (let i = 0; i <= 50; i++) { const t = i / 50, y = D.bottom + (D.rim - D.bottom) * t; if (y < 0.022) continue; worst = Math.max(worst, D.rBot + (D.rTop - D.rBot) * t - at(w, y)); }
  check(w.length > 3 && worst < 0, `${lib}: Füllung bleibt in der Wand (${(worst * 1000).toFixed(1)} mm)`);
}
done();
