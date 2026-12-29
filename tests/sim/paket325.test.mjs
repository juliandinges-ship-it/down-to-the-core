// 0.5.325: Löffel, Kinder- und Gartenschaufel: gerades Handgelenk, Blatt zum Spieler gekippt, Auskippen zu ihm hin, Symbole aus dem Modell
import { check, done } from './_helpers.mjs';
import { existsSync } from 'node:fs';
import { STROKE, BITE, TOSS, tipOf, strokePose, toolAxes, smallWrist, vmPose } from '../../src/player/viewmodel.js';
import { SMALL } from '../../src/render/kleinwerkzeug.js';
import { MODEL_FILES } from '../../src/render/library.js';
import { ICONS } from '../../src/ui/icons.js';
const flat = (p) => [p.R.x, p.R.y, p.R.z, ...p.D, p.roll], base = { phase: 0, walk: 0, time: 0, kind: 'small' };
for (const id of SMALL) {
  const S = (t) => strokePose(id, t), K = STROKE[id];
  check(K[0].t === 0 && K.at(-1).t === 1 && K.every((k, i) => !i || k.t > K[i - 1].t) && flat(S(0)).every((v, i) => Math.abs(v - flat(S(1))[i]) < 1e-9), id + ': Posen in Reihenfolge, endet in der Ruhehaltung');
  let w = 0, view = true; for (let t = 0; t <= 1; t += 0.01) { const p = S(t); w = Math.max(w, smallWrist(p)); if (p.R.z < 0.4 || Math.abs(p.R.x / p.R.z) > 0.9 || Math.abs(p.R.y / p.R.z) > 0.5) view = false; }
  check(w < 35, `${id}: Handgelenk höchstens ${w.toFixed(0)}° gebeugt`); check(view, id + ': Hand bleibt im Bild');
  const h = tipOf(id, S(BITE[id][0])); check(Math.hypot(h[0] / h[2], h[1] / h[2]) < 0.16, `${id}: setzt nah am Fadenkreuz an (${(h[0] / h[2]).toFixed(2)}, ${(h[1] / h[2]).toFixed(2)})`);
  const face = (t) => { const p = S(t); return toolAxes(p.D, p.roll).z; }; // Richtung der hohlen Seite: y oben, -z zum Spieler
  check([0, 0.3, 0.6].every((t) => face(t)[1] > 0.4 && face(t)[2] < -0.3), id + ': man sieht in die hohle Seite');
  const f = face(TOSS[id][1] - 0.02); check(f[1] < -0.3 && f[2] < 0, `${id}: kippt zum Spieler hin aus (${f.map((v) => v.toFixed(2))})`);
  check(TOSS[id][0] > BITE[id][1], id + ': ausgekippt wird erst, wenn das Blatt aus dem Boden ist');
  const a = vmPose({ ...base, id, dig: 0.72, bucket: true }), b = vmPose({ ...base, id, dig: -1, bucket: true }); check(a.bucket && a.L.x > b.L.x + 0.05, id + ': der Eimer kommt entgegen'); check(!vmPose({ ...base, id, dig: 0.4 }).twoHand, id + ': einhändig');
  check(ICONS[id].includes(`assets/icons/${id}.webp`) && existsSync(new URL(`../../assets/icons/${id}.webp`, import.meta.url)) && !MODEL_FILES.includes('werkzeug_' + id), id + ': Symbol liegt bei, altes Modell wird nicht mehr geladen');
}
done();
