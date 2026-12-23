// 0.5.263: Bildlook „warm und golden“
import { check, done } from './_helpers.mjs';
import { LOOK, lookAt, keepRidges } from '../../src/render/licht.js';
const noon = lookAt(1, 0, 0), eve = lookAt(1, 1, 0), night = lookAt(0, 1, 0), mine = lookAt(1, 0, 1);
check(noon.exposure === LOOK.exposure && noon.saturation === LOOK.saturation && noon.sunB === 1, 'mittags volle Farben, weiße Sonne');
check(eve.sunB < 0.6 && eve.sunG < 0.8 && eve.sunG > eve.sunB && eve.fog[0] > eve.fog[1] && eve.fog[1] > eve.fog[2], 'abends goldene Sonne und goldener Dunst'); check(eve.dome[0] > 0.2 && eve.dome[2] < 0 && noon.dome.every((v) => v === 0), 'der Himmel färbt sich nur morgens und abends');
check(night.fog.every((v, i) => Math.abs(v - LOOK.fogNight[i]) < 1e-9) && night.dome.every((v) => Math.abs(v) < 1e-9) && night.env === 1 && night.sun < noon.sun && night.sunB === 1, 'nachts bleibt es dunkel, der Mond wird nicht golden');
check(mine.exposure === LOOK.exposureUnder && mine.saturation === 0 && mine.env === 1 && mine.hemi === 1, 'im Stollen eigene Helligkeit, keine übersättigten Wände');
let jump = 0, last = null; for (let i = 0; i <= 200; i++) { const t = i / 200, k = lookAt(t, 1 - t, t * t), v = [k.exposure, k.sun, k.env, ...k.fog, k.saturation / 30]; if (last) v.forEach((q, j) => { jump = Math.max(jump, Math.abs(q - last[j])); }); last = v; } check(jump < 0.02, 'alles geht weich ineinander über (' + jump.toFixed(4) + ')');
const st = { IncludesShadersStore: { fogFragment: '#ifdef FOG\nfloat fog=CalcFogFactor();\n#ifdef PBR\nfog=toLinearSpace(fog);\n#endif\n#endif' } }; check(keepRidges(st) && /max\(toLinearSpace\(fog\),0\.300\)/.test(st.IncludesShadersStore.fogFragment) && !keepRidges(st), 'ferne Berge behalten etwas Form, nur einmal geändert'); check(!keepRidges(null) && !keepRidges({}), 'ohne Shader passiert nichts');
done();
