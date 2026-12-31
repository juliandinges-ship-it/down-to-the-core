// Build mode helper: arrows at the inputs/outputs of conveyors and machines.
// green = connected, orange = output leads nowhere yet (red is only for “does not fit”, 0.5.348), blue = input nobody feeds yet, yellow = open track end, big orange one from above = hangs in the air.
export const PORT_COL = { ok: [0.25, 0.85, 0.35], open: [1.0, 0.6, 0.1], bad: [0.95, 0.25, 0.2], in: [0.3, 0.6, 1.0], rail: [1.0, 0.8, 0.2], run: [1.0, 0.55, 0.1] };

export class PortView {
  constructor(scene) {
    const m = BABYLON.MeshBuilder.CreateCylinder('portArrow', { diameterTop: 0, diameterBottom: 0.26, height: 0.38, tessellation: 8 }, scene);
    m.bakeTransformIntoVertices(BABYLON.Matrix.RotationX(Math.PI / 2)); // tip along +z
    const mat = new BABYLON.StandardMaterial('portArrowMat', scene);
    mat.disableLighting = true; mat.emissiveColor = new BABYLON.Color3(1, 1, 1);
    m.material = mat; m.isPickable = false; m.setEnabled(false);
    m.thinInstanceRegisterAttribute('color', 4);
    this.mesh = m; this.t = 0;
  }
  // list: [{ x, y, z, yaw (direction the arrow points), c: [r,g,b] }]
  show(list) {
    const n = list.length;
    if (!n) { this.mesh.setEnabled(false); return; }
    const mats = new Float32Array(n * 16), cols = new Float32Array(n * 4);
    const q = new BABYLON.Quaternion(), one = new BABYLON.Vector3(1, 1, 1), pos = new BABYLON.Vector3();
    list.forEach((a, i) => {
      BABYLON.Quaternion.RotationYawPitchRollToRef(a.yaw, a.pitch || 0, 0, q); pos.set(a.x, a.y, a.z);
      BABYLON.Matrix.Compose(a.big ? new BABYLON.Vector3(a.big, a.big, a.big) : one, q, pos).copyToArray(mats, i * 16);
      cols.set([a.c[0], a.c[1], a.c[2], 1], i * 4);
    });
    this.mesh.thinInstanceSetBuffer('matrix', mats, 16, false);
    this.mesh.thinInstanceSetBuffer('color', cols, 4, false);
    this.mesh.setEnabled(true);
  }
  hide() { this.mesh.setEnabled(false); }
}
