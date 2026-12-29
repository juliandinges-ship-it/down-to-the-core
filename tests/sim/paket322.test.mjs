// 0.5.322: Schaufel und Spaten: neue Bewegung aus Schlüsselposen, Blatt trifft das Ziel und steckt im Boden, Symbole aus dem Modell
import { check, done } from './_helpers.mjs';
import { existsSync } from 'node:fs';
import { STROKE, BITE, TOSS, REACH, strokePose, vmPose } from '../../src/player/viewmodel.js';
import { ICONS } from '../../src/ui/icons.js';
const tanV = Math.tan(30 * Math.PI / 180), flat = (p) => [p.R.x, p.R.y, p.R.z, ...p.D, p.roll, p.g];
// Spitze des Blatts in Kamerakoordinaten (Griff + Stiel + Vorwärtsneigung)
const tip = (id, t) => { const p = strokePose(id, t), l = Math.hypot(p.D[0], p.D[1], 1), d = [p.D[0] / l, p.D[1] / l, 1 / l], c = Math.hypot(d[0], d[2]), f = [-d[0] * d[1] / c, c, -d[2] * d[1] / c], [L, F] = REACH[id]; return [p.R.x, p.R.y, p.R.z].map((v, j) => v + d[j] * L + f[j] * F); };
for (const id of ['schaufel', 'spaten']) {
  const K = STROKE[id]; check(K[0].t === 0 && K.at(-1).t === 1 && K.every((k, i) => !i || k.t > K[i - 1].t), id + ': Posen in Reihenfolge');
  check(flat(strokePose(id, 0)).every((v, i) => Math.abs(v - flat(strokePose(id, 1))[i]) < 1e-9), id + ': endet in der Ruhehaltung');
  check(K.every((k) => { const a = flat(strokePose(id, k.t)), b = [...k.R, ...k.D, k.r, k.g]; return a.every((v, i) => Math.abs(v - b[i]) < 1e-9); }), id + ': geht durch jede Pose');
  let jump = 0, cam = true; for (let i = 1; i <= 200; i++) { const a = flat(strokePose(id, (i - 1) / 200)), b = flat(strokePose(id, i / 200)); jump = Math.max(jump, ...a.map((v, j) => Math.abs(v - b[j]))); const p = strokePose(id, i / 200); if (p.R.z < 0.4 || Math.abs(p.R.y / p.R.z) > tanV) cam = false; }
  check(jump < 0.12, `${id}: kein Sprung (${jump.toFixed(3)})`); check(cam, id + ': rechte Hand bleibt im Bild und weg von der Kamera');
  const h = tip(id, BITE[id][0]), g = tip(id, BITE[id][2] * 0.8); check(Math.hypot(h[0] / h[2], h[1] / h[2]) < 0.16, `${id}: das Blatt setzt nah am Fadenkreuz an (${(h[0] / h[2]).toFixed(2)}, ${(h[1] / h[2]).toFixed(2)})`); check(g[2] > h[2] + 0.08, `${id}: und fährt ${((g[2] - h[2]) * 100).toFixed(0)} cm hinein`);
  check(TOSS[id][0] > BITE[id][1] && strokePose(id, TOSS[id][1]).roll > 0.8, id + ': geworfen wird erst, wenn das Blatt aus dem Boden ist');
  check(ICONS[id].includes(`assets/icons/${id}.webp`) && existsSync(new URL(`../../assets/icons/${id}.webp`, import.meta.url)), id + ': Symbol aus dem Modell liegt bei');
}
check(strokePose('spaten', 0.24).g < strokePose('schaufel', 0.24).g && strokePose('spaten', 0.73).roll > strokePose('schaufel', 0.68).roll, 'Spaten: Hände dicht am Griff, Block wird umgedreht');
check(vmPose({ kind: 'shovel', id: 'spaten', dig: 0.5, phase: 0, walk: 0, time: 0 }).D[0] !== vmPose({ kind: 'shovel', id: 'schaufel', dig: 0.5, phase: 0, walk: 0, time: 0 }).D[0], 'beide graben unterschiedlich');
done();
