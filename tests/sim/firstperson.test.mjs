import { check, done } from './_helpers.mjs';
import { vmPose, toolKind, shovelLoad } from '../../src/player/viewmodel.js';
import { ShoulderCamera } from '../../src/player/camera.js';
import { DEFAULT_BINDINGS, BINDING_ORDER } from '../../src/core/input.js';
// 0.5.92: first-person view with hands and tool (switchable to the shoulder camera)
check(toolKind('haende') === 'hands' && toolKind('schaufel') === 'shovel' && toolKind('spitzhacke_plus') === 'pick' && toolKind('presslufthammer') === 'hammer' && toolKind('thermobohrer') === 'drill' && toolKind('loeffel') === 'small', 'Werkzeuge werden den Haltungen zugeordnet');
// visible on screen at FOV 60° (vertical) and 16:9
const tanV = Math.tan(30 * Math.PI / 180), tanH = tanV * 16 / 9;
const inView = (p) => p.z > 0.1 && Math.abs(p.y / p.z) < tanV && Math.abs(p.x / p.z) < tanH;
const base = { dig: -1, phase: 0, walk: 0, sprint: false, time: 0, climbing: false };
const hands = vmPose({ ...base, kind: 'hands' });
check(inView(hands.R) && inView(hands.L), 'leere Hände sind im Bild');
for (const k of ['shovel', 'pick', 'hammer', 'drill', 'small']) {
  const P = vmPose({ ...base, kind: k });
  check(P.showTool && Math.abs(P.R.x) < 0.35 && P.R.y < 0 && P.R.z > 0.3, `Werkzeug „${k}“: rechte Hand unten rechts vor der Kamera`);
}
check(vmPose({ ...base, kind: 'shovel' }).twoHand && vmPose({ ...base, kind: 'hammer' }).twoHand && !vmPose({ ...base, kind: 'small' }).twoHand, 'Schaufel/Hacke/Hammer mit beiden Händen, Kelle mit einer');
// dig animations move and come back
for (const k of ['hands', 'shovel', 'pick', 'hammer']) {
  const rest = vmPose({ ...base, kind: k, raise: 1 }); // (a pick rests raised between two blows)
  let maxD = 0; for (let t = 0; t <= 1; t += 0.05) { const P = vmPose({ ...base, kind: k, dig: t }); maxD = Math.max(maxD, Math.hypot(P.R.x - rest.R.x, P.R.y - rest.R.y, P.R.z - rest.R.z) + Math.abs(P.rx - rest.rx) * 0.2); }
  const end = vmPose({ ...base, kind: k, dig: 1 });
  const back = Math.hypot(end.R.x - rest.R.x, end.R.y - rest.R.y, end.R.z - rest.R.z) + Math.abs(end.rx - rest.rx) * 0.2;
  check(maxD > 0.05 && back < 0.02, `Grabbewegung „${k}“: sichtbarer Ausschlag (${maxD.toFixed(2)}), endet in Ruhehaltung`);
}
// pick: wind-up raises the tool
{ const up = vmPose({ ...base, kind: 'pick', dig: 0 }), hit = vmPose({ ...base, kind: 'pick', dig: 0.12 }); check(up.D[1] > 0.9 && up.D[2] < 0.2 && hit.D[2] > 0.9 && hit.D[0] < -0.3, 'Spitzhacke holt nach oben aus und schlägt nach vorn'); }
// walking bob
const a = vmPose({ ...base, kind: 'shovel', walk: 1, phase: 1.2 }), b = vmPose({ ...base, kind: 'shovel', walk: 1, phase: 2.6 });
check(Math.hypot(a.R.x - b.R.x, a.R.y - b.R.y) > 0.005, 'Hände wippen beim Laufen');
// ladder: tool away, hands alternate
const c1 = vmPose({ ...base, kind: 'shovel', climbing: true, phase: 1.3 }), c2 = vmPose({ ...base, kind: 'shovel', climbing: true, phase: 3.9 });
check(!c1.showTool && (c1.R.y - c1.L.y) * (c2.R.y - c2.L.y) < 0, 'Leiter: Werkzeug weg, Hände greifen abwechselnd');
// bucket: shown in the left hand with free hands, not with a two-handed tool
check(vmPose({ ...base, kind: 'small', bucket: true }).bucket && !vmPose({ ...base, kind: 'shovel', bucket: true }).bucket, 'Eimer in der linken Hand (nicht bei zweihändigem Werkzeug)');

// camera: first person sits at eye level, over-the-shoulder behind
const cam = new ShoulderCamera(null, { sample: () => -1 }, []);
const pos = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
cam.cam = { position: pos, rotation: { set() {} } };
cam.yaw = 0; cam.pitch = 0; cam.mode = 'fp'; cam.eye = 1.62; cam.eyeTarget = 1.62;
cam.update(0.016, 5, 10, 5);
check(Math.abs(pos.y - 11.62) < 0.01 && Math.hypot(pos.x - 5, pos.z - 5) < 0.2, 'Ich-Perspektive: Kamera auf Augenhöhe der Figur');
cam.mode = 'tp'; for (let i = 0; i < 120; i++) cam.update(0.016, 5, 10, 5);
check(pos.z < 4, 'Schulterkamera: hinter der Figur');
check(DEFAULT_BINDINGS.view === 'KeyP' && BINDING_ORDER.includes('view') && !Object.entries(DEFAULT_BINDINGS).some(([k, v]) => k !== 'view' && v === 'KeyP'), 'Taste P zum Umschalten, frei belegbar, keine Doppelbelegung');
// 0.5.112: Erde auf dem Spatenblatt
check(shovelLoad(-1) === 0 && shovelLoad(0.1) === 0, 'Spaten ist vor dem Stich leer');
check(shovelLoad(0.5) > 0.99 && shovelLoad(0.6) > 0.99, 'nach dem Stich liegt Erde auf dem Blatt');
check(shovelLoad(0.7) > 0 && shovelLoad(0.7) < 1 && shovelLoad(0.85) === 0 && shovelLoad(1) === 0, 'Erde wird beim Auskippen weniger, danach leer');
for (const k of ['small', 'hands']) {
  check(shovelLoad(-1, k) === 0 && shovelLoad(0.1, k) === 0 && shovelLoad(0.5, k) > 0.99 && shovelLoad(0.7, k) > 0 && shovelLoad(0.7, k) < 1 && shovelLoad(0.9, k) === 0, k + ': Erde wird geschöpft, hochgetragen und ausgekippt');
  if (k === 'small') continue; // (Löffel, Kinder- und Gartenschaufel: paket325.test.mjs)
  const base = { dig: -1, phase: 0, walk: 0, sprint: false, time: 0, climbing: false }, rest = vmPose({ ...base, kind: k }), end = vmPose({ ...base, kind: k, dig: 1 });
  check(vmPose({ ...base, kind: k, dig: 0.76 }).rx > vmPose({ ...base, kind: k, dig: 0.66 }).rx + 0.1 && Math.abs(end.rx - rest.rx) < 1e-6, k + ': kippt aus und kommt in die Ruhehaltung zurück');
}
{ // die Haltung kippt nach vorn und kommt zurück
  const base = { dig: -1, phase: 0, walk: 0, sprint: false, time: 0, climbing: false };
  const lift = vmPose({ ...base, kind: 'shovel', dig: 0.5 }), tip = vmPose({ ...base, kind: 'shovel', dig: 0.7 }), end = vmPose({ ...base, kind: 'shovel', dig: 1 }), rest = vmPose({ ...base, kind: 'shovel' });
  check(tip.roll > lift.roll + 0.3 && tip.D[0] < lift.D[0] - 0.05, 'Schaufel wird erst waagerecht angehoben, dann zur Seite ausgekippt');
  check(Math.abs(end.roll - rest.roll) < 1e-6 && end.D.every((v, i) => Math.abs(v - rest.D[i]) < 1e-6) && Math.abs(end.R.z - rest.R.z) < 1e-6, 'Spaten kommt in die Ruhehaltung zurück');
}
done();
