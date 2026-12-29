// 0.5.324: nach einem Grabschlag werden alle Schattenstufen im selben Bild neu gezeichnet (sonst verdunkelt der alte Boden das frische Loch ein Bild lang)
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { TerrainRenderer } from '../../src/world/terrain.js';
import { takeTurns } from '../../src/render/schatten.js';
{ const T = Object.create(TerrainRenderer.prototype); let n = 0; Object.assign(T, { dirtyGroups: new Set(['a']), buildGroup() { n++; } }); T.flushGroups(); check(n === 1 && T.shown === true, 'neuer Boden meldet sich'); T.shown = false; T.flushGroups(); check(!T.shown, 'ohne neuen Boden keine Meldung'); }
{ const M = () => ({ copyFrom() {}, clone: M, copyToArray() {} }), L = () => [M(), M(), M()], cam = { getViewMatrix: () => ({ m: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] }), globalPosition: { x: 0, y: 0, z: 0 } }, sm = { _renderToTarget() {} };
  const sh = { numCascades: 3, getShadowMap: () => sm, _computeMatrices() {}, _viewMatrices: L(), _projectionMatrices: L(), _transformMatrices: L(), _transformMatricesAsArray: [], _lightDirection: { x: 0, y: -1, z: 0 } }, c = takeTurns({ activeCamera: cam }, sh), due = () => { sh._computeMatrices(); return c.due.filter(Boolean).length; };
  check(due() === 3 && due() === 1, 'sonst wechseln sich die Stufen ab'); c.again(1); check(due() === 3 && due() === 1, 'nach dem Graben genau ein Bild lang alle'); c.again(); c.again(1); check(due() === 3 && due() === 3 && due() === 1, 'ein größerer Wunsch bleibt bestehen'); }
const main = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'), a = main.indexOf('terrain.update(performance.now()'), b = main.indexOf('shadowTurns.again(1)'); check(a > 0 && b > a && b - a < 400, 'main.js: direkt nach dem Boden');
done();
