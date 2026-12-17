import { check, done } from './_helpers.mjs';
import { makeNightSky } from '../../src/render/nacht.js';
const made = [], mesh = () => { const m = { on: true, position: { p: null, set(x, y, z) { this.p = [x, y, z]; } }, setEnabled(v) { this.on = v; } }; made.push(m); return m; };
class Mat {}
globalThis.BABYLON = { StandardMaterial: Mat, Color3: class {}, Mesh: class { constructor() { return mesh(); } }, VertexData: class { applyToMesh() {} },
  DynamicTexture: class { getContext() { return { beginPath() {}, arc() {}, fill() {} }; } update() {} }, MeshBuilder: { CreatePlane: mesh } };
BABYLON.Mesh.BILLBOARDMODE_ALL = 7;
const sky = makeNightSky({}), moon = made[2];
sky.update(0, { x: 0.5, y: 0.8, z: 0.45 });
check(made.length === 3 && made.every((m) => !m.on), 'tagsüber weder Sterne noch Mond');
sky.update(1, { x: -0.5, y: -0.8, z: 0.45 });
check(made.every((m) => m.on) && moon.position.p[1] > 0, 'nachts Sterne und Mond über dem Horizont');
done();
