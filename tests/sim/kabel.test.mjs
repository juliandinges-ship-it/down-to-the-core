import assert from 'node:assert';
import { planCables, cableAt, route, crosses, KABEL } from '../../src/game/kabel.js';
const env = { surface: () => 0, ground: () => 0 };
const n = (t, x, z, y = 0) => ({ t, x, y, z, on: true });
// two poles: overhead, both wires end exactly on a crossarm, the crossarm lies across the line
let r = planCables([n('strommast', 0, 0), n('strommast', 18, 18)], [], env);
assert.equal(r.spans.length, 2); assert.equal(r.arms.length, 2);
for (const s of r.spans) for (const e of [s.a, s.b]) assert.ok(r.arms.some((a) => Math.abs(Math.hypot(e.x - a.x, e.z - a.z) - KABEL.wire) < 1e-6 && e.y === a.y), 'wire on an insulator');
assert.ok(Math.abs(r.arms[0].ux + r.arms[0].uz) < 1e-6, 'arm across the line');
// a branch at right angles gets a second crossarm below
r = planCables([n('strommast', 0, 0), n('strommast', 20, 0), n('strommast', 0, 20)], [], env);
assert.equal(r.arms.filter((a) => a.x === 0 && a.z === 0).length, 2);
// ground cables reach 5 m, not more
assert.equal(planCables([n('akku', 0, 0), n('verteiler', 4, 0)], [], env).runs.length, 1);
assert.equal(planCables([n('akku', 0, 0), n('verteiler', 6, 0)], [], env).runs.length, 0);
assert.equal(planCables([n('windrad', 0, 0), n('strommast', 4, 0)], [], env).runs.length, 1);
// junction on a pole feeds a machine within 5 m, a bare pole does not
assert.equal(planCables([n('strommast', 0, 0)], [{ t: 'ofen1', x: 3, y: 0, z: 0 }], env).runs.length, 0);
assert.equal(planCables([n('strommast', 0, 0), n('verteiler', 0, 0)], [{ t: 'ofen1', x: 3, y: 0, z: 0 }], env).runs.length, 1);
// underground: only floor cables; machines get a thick one; out of range none
r = planCables([n('verteiler', 0, 0, -9), n('verteiler', 10, 0, -9)], [{ t: 'srad_a', x: 14, y: -9, z: 0 }, { t: 'ofen1', x: 80, y: 0, z: 0 }], env);
assert.equal(r.spans.length, 0); assert.equal(r.poles.length, 0); assert.equal(r.runs.length, 2); assert.equal(r.runs.filter((q) => q.thick).length, 1);
assert.ok(KABEL.poleH > 3, 'high enough to walk under');
r = planCables([n('verteiler', 0, 0), n('windrad', 5, 0)], [], env);
assert.ok(cableAt(r.runs, r.poles, 2.5, 0, 0, 0.4)); assert.ok(!cableAt(r.runs, r.poles, 2.5, 0, 3, 0.4)); assert.ok(!cableAt(r.runs, r.poles, 2.5, -4, 0, 0.4));
// excavator field: cables go around it, the excavator hangs from a tall mast at the edge
const F = { toL: (x, z) => [x, z], toW: (v, l) => [v, l], v: 7, l: 9 };
const way = route({ x: -12, y: 0, z: 0 }, { x: 12, y: 0, z: 0 }, [F]);
assert.ok(way.length > 2); for (let i = 1; i < way.length; i++) assert.ok(!crosses(F, way[i - 1], way[i]));
r = planCables([n('strommast', 12, 0)], [{ t: 'srad_a', x: 0, y: 0, z: 0, air: { x: -8.6, z: 0, H: 7.5 } }], env, [F]);
assert.equal(r.air.length, 1); assert.equal(r.air[0].at.y, 7.5); assert.ok(r.spans.length >= 2);
// line bends around a turbine standing in its way
const T = { toL: (x, z) => [x - 10, z], toW: (v, l) => [10 + v, l], v: 0.5, l: 0.5 };
r = planCables([n('strommast', 0, 0), n('strommast', 20, 0)], [], env, [T]);
assert.ok(r.poles.length >= 1, 'bend pole'); assert.ok(r.spans.every((s) => !crosses(T, s.a, s.b, 0.1)));
console.log('kabel ok');
