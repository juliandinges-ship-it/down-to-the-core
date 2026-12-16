// Schattenfilter (0.5.140): lässt nur weg, was man nicht sehen kann
import { check, done } from './_helpers.mjs';
import { inCascade, bigEnough, makeShadowFilter } from '../../src/render/schatten.js';
// Stufe: Quadrat 40 × 40 m um den Ursprung, Licht senkrecht (x → x, z → y)
const T = [1 / 20, 0, 0, 0, 0, 0, 1, 0, 0, 1 / 20, 0, 0, 0, 0, 0, 1];
check(inCascade(T, 0, 5, 0, 1) && inCascade(T, 19, 0, -19, 1), 'in der Stufe: wird gezeichnet'); check(inCascade(T, 22, 0, 0, 3), 'ragt vom Rand hinein: wird gezeichnet'); check(!inCascade(T, 60, 0, 0, 3) && !inCascade(T, 0, 0, -60, 3), 'weit daneben: wird weggelassen'); check(inCascade(T, 60, 0, 0, 45), 'großes Teil daneben, das hineinreicht: wird gezeichnet');
check(bigEnough(10, 0.2) && !bigEnough(60, 0.4) && bigEnough(60, 5), 'kleine Teile nur in der Nähe, große auch weit weg'); check(!bigEnough(25, 0.45, false) && bigEnough(25, 0.45, true), 'an der Grenze flackert nichts');
const mesh = (x, r, o = {}) => ({ isEnabled: () => true, isVisible: true, getBoundingInfo: () => ({ boundingSphere: { centerWorld: { x, y: 0, z: 0 }, radiusWorld: r } }), ...o }), sm = {}, cam = { globalPosition: { x: 0, y: 2, z: 0 } };
const f = makeShadowFilter({ activeCamera: cam }, { getShadowMap: () => sm, getCascadeTransformMatrix: () => ({ m: T }) }), L = [mesh(5, 1), mesh(80, 2), mesh(80, 2, { skeleton: {} }), mesh(5, 1, { isVisible: false }), mesh(300, 2, { alwaysSelectAsActiveMesh: true })];
const out = sm.getCustomRenderList(0, L, L.length); check(out.length === 3 && out.includes(L[0]) && out.includes(L[2]) && out.includes(L[4]), 'Auswahl: Nahes, Figuren und ausgedehnte Sammelnetze bleiben'); check(L.length === 5, 'die eigentliche Liste bleibt unangetastet');
f.off(true); check(sm.getCustomRenderList(0, L, 5).length === 0, 'Leistungstest „ohne Schatten“: nichts gezeichnet'); f.off(false); check(sm.getCustomRenderList(0, L, 5).length === 3, 'danach wieder wie vorher'); check(typeof makeShadowFilter({}, null).off === 'function', 'ohne Schatten (Stufe aus): kein Fehler'); done();
