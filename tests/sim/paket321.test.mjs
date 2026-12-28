// 0.5.321: Schilder leuchten tagsüber nicht mehr, der Schein gehört den Lampen, die Theke steht an der rechten Wand
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { LOOK } from '../../src/render/licht.js';
const src = (f) => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
check(LOOK.bloomFrom > 1.2 && LOOK.bloom <= 0.3, 'nur was heller ist als weiße Farbe im Licht bekommt einen Schein');
check(LOOK.sign[0] < 0.1 && LOOK.sign[1] > LOOK.sign[0] * 3 && LOOK.sign[1] < LOOK.bloomFrom, 'Schilder: am Tag fast ohne eigenes Licht, nachts lesbar, nie mit Schein');
check(/setSigns\(scene, LOOK\.sign/.test(src('main.js')), 'der Tageslauf stellt die Schilder');
for (const f of ['world/hallteile.js', 'world/laden.js', 'world/buildings.js']) check(/signLight\(/.test(src(f)) && !/emissiveColor = new BABYLON\.Color3\(0\.(45|35|3), /.test(src(f)), f + ': kein festes Leuchten mehr');
done();
