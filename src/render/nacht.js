// Night sky: stars and a moon. Three draw calls, only drawn when it is dark.
export function makeNightSky(scene) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flat = (name) => { const m = new BABYLON.StandardMaterial(name, scene); m.disableLighting = true; m.fogEnabled = false; m.backFaceCulling = false; m.diffuseColor = new BABYLON.Color3(0, 0, 0); m.specularColor = new BABYLON.Color3(0, 0, 0); return m; };
  const sky = (mesh, mat) => { mesh.material = mat; mesh.infiniteDistance = true; mesh.applyFog = false; mesh.isPickable = false; mesh.alphaIndex = -1; mesh.setEnabled(false); return mesh; };
  const stars = [[800, 1.5, 0.6], [110, 3, 1]].map(([n, size, bright], k) => {
    const pos = [], ind = [];
    for (let i = 0; i < n; i++) { const y = 0.03 + rnd() * 0.97, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y); pos.push(Math.cos(a) * r * 2000, y * 2000, Math.sin(a) * r * 2000); ind.push(i); }
    const mesh = new BABYLON.Mesh('stars' + k, scene), vd = new BABYLON.VertexData(); vd.positions = pos; vd.indices = ind; vd.applyToMesh(mesh);
    const mat = flat('starMat' + k); mat.pointsCloud = true; mat.pointSize = size; mat.emissiveColor = new BABYLON.Color3(bright * 0.9, bright * 0.93, bright);
    return { mesh: sky(mesh, mat), mat };
  });
  const tex = new BABYLON.DynamicTexture('moonTex', 128, scene, true);
  const c = tex.getContext(); c.fillStyle = '#e9ecf2'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(120,128,145,0.35)';
  for (const [x, y, r] of [[46, 40, 15], [78, 58, 20], [52, 86, 11], [88, 90, 7], [36, 68, 6]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  tex.update(); tex.hasAlpha = true;
  const moon = BABYLON.MeshBuilder.CreatePlane('moon', { size: 90 }, scene), mm = flat('moonMat');
  mm.emissiveTexture = tex; mm.opacityTexture = tex; moon.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; sky(moon, mm);
  return {
    // night 0..1, sunDir = direction towards the sun (the moon stands where the moonlight comes from)
    update(night, sunDir) {
      const a = Math.max(0, Math.min(1, (night - 0.5) * 2)), up = -sunDir.y > 0.02;
      for (const s of stars) { s.mesh.setEnabled(a > 0.01); s.mat.alpha = a; }
      moon.setEnabled(a > 0.01 && up); mm.alpha = a;
      if (up) { const l = Math.hypot(sunDir.x, sunDir.y, sunDir.z) || 1; moon.position.set(sunDir.x / l * 1900, -sunDir.y / l * 1900, sunDir.z / l * 1900); }
    },
  };
}
