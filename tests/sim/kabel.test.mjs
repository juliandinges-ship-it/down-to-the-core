import assert from 'node:assert';
import { planCables, cableAt, route, crosses, KABEL } from '../../src/game/kabel.js';
const env = { surface: () => 0, ground: () => 0 };
const n = (t, x, z, y = 0) => ({ t, x, y, z, on: true });
// two junctions: overhead with poles in between
let r = planCables([n('strommast', 0, 0), n('strommast', 25, 0)], [], env);
assert.equal(r.spans.length, 2); assert.equal(r.poles.length, 1); assert.equal(r.runs.length, 0);
// device close to a junction: cable on the ground
r = planCables([n('akku', 0, 0), n('verteiler', 4, 0)], [], env);
assert.equal(r.spans.length, 0); assert.equal(r.runs.length, 1);
// device far away gets its own pole, overhead to the junction
r = planCables([n('windrad', 0, 0), n('strommast', 14, 0)], [], env);
assert.equal(r.poles.length, 1); assert.equal(r.spans.length, 1); assert.equal(r.runs.length, 1);
// underground: only floor cables; machines get a thick one; out of range none
r = planCables([n('verteiler', 0, 0, -9), n('verteiler', 10, 0, -9)], [{ t: 'srad_a', x: 14, y: -9, z: 0 }, { t: 'ofen1', x: 80, y: 0, z: 0 }], env);
assert.equal(r.spans.length, 0); assert.equal(r.poles.length, 0); assert.equal(r.runs.length, 2); assert.equal(r.runs.filter((q) => q.thick).length, 1);
assert.ok(KABEL.poleH > 3, 'high enough to walk under');
// ground junction: cables stay on the ground, also over long distances; no digging under them
r = planCables([n('verteiler', 0, 0), n('windrad', 20, 0)], [], env);
assert.equal(r.spans.length, 0); assert.equal(r.poles.length, 0); assert.equal(r.runs.length, 1);
assert.ok(cableAt(r.runs, r.poles, 10, 0, 0, 0.4)); assert.ok(!cableAt(r.runs, r.poles, 10, 0, 3, 0.4)); assert.ok(!cableAt(r.runs, r.poles, 10, -4, 0, 0.4));
// excavator field: cables go around it, the excavator hangs from a tall mast at the edge
const F = { toL: (x, z) => [x, z], toW: (v, l) => [v, l], v: 7, l: 9 };
const way = route({ x: -12, y: 0, z: 0 }, { x: 12, y: 0, z: 0 }, [F]);
assert.ok(way.length > 2); for (let i = 1; i < way.length; i++) assert.ok(!crosses(F, way[i - 1], way[i]));
r = planCables([n('verteiler', 12, 0)], [{ t: 'srad_a', x: 0, y: 0, z: 0, air: { x: -8.6, z: 0, H: 7.5 } }], env, 30, [F]);
assert.equal(r.air.length, 1); assert.equal(r.air[0].at.y, 7.5); assert.equal(r.poles.length, 1);
assert.ok(r.runs[0].pts.every((p) => Math.abs(p.x) > 7 || Math.abs(p.z) > 9), 'nothing on the ground inside the field');
console.log('kabel ok');
