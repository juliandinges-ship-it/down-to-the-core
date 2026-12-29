// 0.5.326: Elektrowerkzeuge: jede Maschine bewegt sich auf ihre Art, Bohrer gehen in den Boden, gebrauchte Oberfläche, eigene Symbole
import { check, done } from './_helpers.mjs';
import { existsSync } from 'node:fs';
import { MACHINE, machineMove } from '../../src/player/maschine.js';
import { TIP, LEFT, drawPower, isPower } from '../../src/render/elektro.js';
import { vmPose, toolKind } from '../../src/player/viewmodel.js';
import { TOOLS } from '../../src/data/catalog.js';
import { ICONS } from '../../src/ui/icons.js';
const ids = TOOLS.filter((t) => t.power).map((t) => t.id); check(ids.length === 7 && ids.every((i) => MACHINE[i] && isPower(i)), 'alle sieben haben eine eigene Bewegung');
const path = (id, key, from = 0) => Array.from({ length: 600 }, (_, i) => machineMove(id, from + i / 100, 1)[key]), span = (a) => Math.max(...a) - Math.min(...a);
for (const id of ids) {
  const m = MACHINE[id], still = machineMove(id, 3, 0); check(still.push === 0 && still.lift === 0 && still.turn === 0 && still.swing === 0, id + ': steht still, wenn sie aus ist');
  // ohne Zittern und Schläge darf nichts springen
  const calm = (t) => { const amp = m.amp, tug = m.tug; m.amp = 0; m.tug = 0; const o = machineMove(id, t, 1); m.amp = amp; m.tug = tug; return [o.push, o.lift * 0.1, o.side * 0.05, o.turn, o.swing]; };
  let jump = 0; for (let t = 0.3; t < 9; t += 1 / 120) jump = Math.max(jump, ...calm(t).map((v, i) => Math.abs(v - calm(t - 1 / 120)[i]))); check(jump < 0.022, `${id}: kein Sprung (${jump.toFixed(3)} je Bild)`);
  const p = path(id, 'push'); if (m.suck) check(span(path(id, 'swing')) > 0.2 && !TIP[id], id + ': schwenkt über den Haufen'); else check(Math.max(...p) > 0.12 && Math.min(...p.slice(200)) < Math.max(...p) * 0.6, `${id}: geht ${(Math.max(...p) * 100).toFixed(0)} cm in den Boden und wieder zurück`);
  if (TIP[id]) { const tip = Math.min(...Object.values(drawPower(id).bit).flatMap((g) => g.p.filter((_, i) => i % 3 === 1))); check(Math.abs(tip + TIP[id]) < 0.025, `${id}: der Bodenschnitt liegt an der Spitze (${tip.toFixed(3)})`); }
  // Hände bleiben im Bild und vor der Kamera
  let ok = true; for (let w = 0; w < 6; w += 0.05) { const P = vmPose({ kind: toolKind(id), id, dig: 0.5, run: 1, work: w, phase: 0, walk: 0, time: w }); if (P.R.z < 0.45 || P.R.z > 1 || Math.abs(P.R.x) > 0.36 || P.R.y > -0.15 || !P.twoHand) ok = false; } check(ok && LEFT[id], id + ': beide Hände bleiben an der Maschine');
  check(ICONS[id].includes(`assets/icons/${id}.webp`) && existsSync(new URL(`../../assets/icons/${id}.webp`, import.meta.url)), id + ': eigenes Symbol');
}
check(span(path('presslufthammer', 'lift')) > 0.9 && span(path('bohrmaschine', 'lift')) < 0.3, 'nur der Hammer hebelt'); check(MACHINE.bohrer_industrie.slow > MACHINE.bohrmaschine.slow * 3, 'der Industriebohrer läuft schwerer an');
const rest = vmPose({ kind: 'drill', id: 'bohrmaschine', dig: -1, run: 0, phase: 0, walk: 0, time: 0 }), on = vmPose({ kind: 'drill', id: 'bohrmaschine', dig: 0.5, run: 1, work: 0, phase: 0, walk: 0, time: 0 }); check(rest.R.y < on.R.y && rest.rx > on.rx, 'in Ruhe hängt die Maschine tiefer');
done();
