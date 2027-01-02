// 0.5.269: what the weather looks like: rain around the camera, cloud cover, rainbow, lightning. The wet ground, the puddles and the shadows of the
// clouds are part of the haze that every material already has (nassHaze), so machines, grass and hills get them without a pass of their own.
import { CLEAR } from '../game/wetter.js';
import { LAYOUT } from '../world/generator.js';
// drops, machines that raise dust at the same time, highest wetness (below 0.35 there are no puddles)
export const DROPS = { niedrig: { n: 700, dust: 0, wet: 0.3 }, mittel: { n: 1800, dust: 2, wet: 1 }, hoch: { n: 4200, dust: 3, wet: 1 }, ultra: { n: 6500, dust: 4, wet: 1 } };
// roofs [x0, x1, z0, z1]: shop with its veranda, hall. Below 3.4 m it stays dry there
export const ROOFS = [[LAYOUT.shop.x - 7.1, LAYOUT.shop.x + 4.9, LAYOUT.shop.z - 6.4, LAYOUT.shop.z + 6.4], [LAYOUT.buyer.x - 7.1, LAYOUT.buyer.x + 7.1, LAYOUT.buyer.z - 6.1, LAYOUT.buyer.z + 6.1]];
export const underRoof = (x, z) => ROOFS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
const f1 = (v) => v.toFixed(2), DRY = ROOFS.map(([a, b, c, d]) => `step(${f1(a)},wp.x)*step(wp.x,${f1(b)})*step(${f1(c)},wp.y)*step(wp.y,${f1(d)})`).join('+');

// carried in two numbers of the haze that this kind of haze does not use: fogStart = seconds, fogEnd = wetness in percent + shadow of the clouds (0…0.98)
export const pack = (w) => Math.floor(Math.min(0.99, w.wet) * 100) + Math.min(0.98, w.shade * 0.98);
export function nassHaze(store) {
  const inc = store && store.IncludesShadersStore, src = inc && inc.fogFragment, dec = inc && inc.fogFragmentDeclaration;
  if (!src || !dec || src.includes('DTTC_NASS')) return false;
  const at = src.indexOf('float fog=CalcFogFactor();'); if (at < 0) { console.warn('fog shader looks different, no wet ground'); return false; }
  inc.fogFragmentDeclaration = dec + `
#ifdef FOG
#ifdef PBR
float dnN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.0,0.0),vec2(127.1,311.7)),dot(i+vec2(0.0,1.0),vec2(127.1,311.7)),dot(i+vec2(1.0,1.0),vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
float dnRing(vec2 p,float t){ vec2 c=floor(p),f=fract(p)-0.5; float h=fract(sin(dot(c,vec2(41.3,289.1)))*43758.5),k=fract(t*1.3+h),d=length(f-(vec2(fract(h*7.1),fract(h*13.7))-0.5)*0.4); return smoothstep(0.05,0.0,abs(d-k*0.42))*(1.0-k); }
#endif
#endif
`;
  inc.fogFragment = src.slice(0, at) + `// DTTC_NASS
#ifdef PBR
{ float wT=vFogInfos.y,wC=fract(vFogInfos.z+0.0001),wW=floor(vFogInfos.z+0.0001)*0.01; vec2 wp=vPositionW.xz; float wO=smoothstep(-3.0,-0.8,vPositionW.y);
  #ifdef DTTC_POOL
  { vec3 dV=normalize(vEyePosition.xyz-vPositionW); float dF=pow(1.0-max(dV.y,0.0),3.0),dS=0.75+0.5*dnN(wp*0.8+dV.xz*2.0+abs(wT)*0.05); color.rgb=mix(color.rgb,vFogColor*dS,(vColor.g>0.95?0.3:0.12)+0.5*dF); }   // the sky in the pool
  if(wT<0.0&&vColor.g>0.95){ float dP=length(vEyePosition.xyz-vPositionW); color.rgb+=(dnRing(wp*2.6,-wT)+dnRing(wp*3.7+0.37,0.4-wT)+dnRing(wp*5.1+0.71,0.2-wT)*0.7)*0.3*vFogColor*smoothstep(40.0,18.0,dP); }
  #endif
  if(wO>0.0&&(wC>0.01||wW>0.005)){
    if(vPositionW.y<3.4) wW*=1.0-clamp(${DRY},0.0,1.0);
    if(wC>0.01){ vec2 q=wp*0.013+abs(wT)*vec2(0.055,0.02); float n=dnN(q)*0.55+dnN(q*2.1+7.3)*0.3+dnN(q*4.7+3.1)*0.15; color.rgb*=1.0-wO*wC*smoothstep(0.45,0.56,n)*vec3(1.0,0.94,0.84); }
    #ifdef NORMAL
    if(wW>0.005){
      vec3 wV=normalize(vEyePosition.xyz-vPositionW); float up=clamp(normalize(vNormalW).y,0.0,1.0),fr=pow(1.0-max(wV.y,0.0),4.0); wW*=wO;
      #ifdef DTTC_TERRAIN
      float g=vColor.r/(vColor.r+vColor.g+vColor.b+vColor.a+0.001),dE=length(vEyePosition.xyz-vPositionW);
      color.rgb*=1.0-wW*0.38*up*(1.0-0.35*g);
      if(wW>0.35&&dE<85.0){
        float n=dnN(wp*0.45)*0.6+dnN(wp*1.7+5.0)*0.3+dnN(wp*6.0)*0.1,e=0.655-0.2*wW+0.12*g;
        float pd=smoothstep(e,e+0.05,n)*smoothstep(0.985,0.998,up)*smoothstep(85.0,30.0,dE)*(1.0-0.45*g)*min(1.0,(wW-0.35)*2.5);
        float rp=wT<0.0?dnRing(wp*2.3,-wT)+dnRing(wp*3.1+0.37,0.4-wT):0.0; vec3 sk=vFogColor*(0.85+0.5*dnN(wp*0.12+wV.xz*3.0));
        color.rgb=mix(color.rgb,color.rgb*0.45+sk*(0.16+0.84*fr)+rp*0.35*vFogColor,pd);
      }
      color.rgb+=vFogColor*fr*0.1*wW*up;
      #else
      color.rgb*=1.0-wW*0.2; color.rgb+=vFogColor*fr*0.25*wW*up*up;
      #endif
    }
    #endif
  }
}
#endif
` + src.slice(at);
  return true;
}

const SHADERS = {
  dttcRainVertexShader: `precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 viewProjection; uniform vec3 cam,vel,box,off; uniform float len,wid,amt; varying vec2 vU; varying float vF; varying vec3 vP;
void main(){ vec3 b=mod(position*box+off-cam,box)-box*0.5,c=cam+b,d=normalize(vel),s=normalize(cross(d,b+vec3(0.001))); float L=length(b); vec3 p=c+d*(uv.y-0.5)*len+s*(uv.x-0.5)*wid*(0.6+L*0.06);
 vU=uv; vP=c; vF=smoothstep(0.6,2.0,L)*(1.0-smoothstep(box.x*0.38,box.x*0.5,length(b.xz))); gl_Position=fract(position.x*97.0+position.y*31.0)<amt?viewProjection*vec4(p,1.0):vec4(2.0,2.0,2.0,1.0); }`,
  dttcRainFragmentShader: `precision highp float; uniform vec4 col; varying vec2 vU; varying float vF; varying vec3 vP;
void main(){ vec2 wp=vP.xz; if(vP.y<3.4&&${DRY}>0.5) discard; float a=(1.0-abs(vU.x*2.0-1.0))*smoothstep(0.0,0.3,vU.y)*smoothstep(1.0,0.6,vU.y); gl_FragColor=vec4(col.rgb,col.a*a*vF); }`,
  dttcOverVertexShader: 'precision highp float; attribute vec3 position; uniform mat4 worldViewProjection; varying vec3 vP; void main(){ vP=position; gl_Position=worldViewProjection*vec4(position,1.0); }',
  dttcOverFragmentShader: `precision highp float; varying vec3 vP; uniform vec3 lo,hi; uniform float a,t;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1.0,0.0)),f.x),mix(h(i+vec2(0.0,1.0)),h(i+vec2(1.0,1.0)),f.x),f.y); }
void main(){ vec3 d=normalize(vP); vec2 q=d.xz/(max(d.y,0.0)+0.16)*1.1+vec2(t*0.012,t*0.004); float w=n(q*0.7+3.0),v=0.0,k=0.5; vec2 r=q+vec2(w*1.3,w); for(int i=0;i<5;i++){ v+=k*n(r); r=r*2.07+1.7; k*=0.5; }
 float e=smoothstep(0.0,0.3,d.y),m=mix(smoothstep(0.8-0.55*a,1.0-0.55*a,v+0.12),1.0,smoothstep(0.6,1.0,a))*smoothstep(0.0,0.2,a); gl_FragColor=vec4(mix(lo,mix(hi*0.62,hi*1.25,smoothstep(0.28,0.72,v)),e),m); }`,
  dttcBowVertexShader: 'precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection; varying vec2 vU; void main(){ vU=uv; gl_Position=worldViewProjection*vec4(position,1.0); }',
  dttcBowFragmentShader: 'precision highp float; varying vec2 vU; uniform float k; void main(){ float r=length(vU-0.5)*2.0,h=(r-0.86)/0.075; vec3 c=clamp(abs(mod(h*4.68+vec3(4.7,2.7,0.7),6.0)-3.0)-1.0,0.0,1.0); gl_FragColor=vec4(c,k*smoothstep(0.0,0.25,h)*smoothstep(1.0,0.75,h)); }',
};
const mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const GREY = { rain: [0.5, 0.54, 0.57], storm: [0.3, 0.325, 0.365], fog: 0.0058, fogStorm: 0.0085 };
// what the cover does to sun, sky light and haze: factors and colours (pure, tested). up = 1 in the open air … 0 deep in a tunnel
export function greyLook(w, day, up = 1) {
  const c = w.cover ** 1.5, k = 0.06 + 0.94 * day, g = mix3(GREY.rain, GREY.storm, w.storm).map((v) => v * k);
  return { sun: 1 - c * mix(0.76, 0.9, w.storm), hemi: mix(1, mix(2.0, 1.7, w.storm), c * day * up), env: mix(1, mix(1.15, 0.95, w.storm), c * day * up), mix: c * up, fog: g, density: mix(GREY.fog, GREY.fogStorm, w.storm) };
}

export function makeWeather(scene, quality) {
  const Q = DROPS[quality] || DROPS.mittel, V = (x, y, z) => new BABYLON.Vector3(x, y, z), W = { now: CLEAR, flash: 0 }; let T = 0, boltT = 9;
  Object.assign(BABYLON.Effect.ShadersStore, SHADERS);
  const mat = (n, attributes, uniforms) => { const x = new BABYLON.ShaderMaterial(n, scene, { vertex: n, fragment: n }, { attributes, uniforms, needAlphaBlending: true }); x.backFaceCulling = false; x.disableDepthWrite = true; return x; };
  const quiet = (m) => { m.isPickable = false; m.applyFog = false; m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); return m; };
  // --- rain: one mesh, moved by its shader
  const VEL = [1.2, -9.5, 0.6], BOX = [26, 14, 26], off = [0, 0, 0]; let rain, rainM;
  { const p = [], u = [], ix = []; for (let i = 0; i < Q.n; i++) { const r = [Math.random(), Math.random(), Math.random()], b = p.length / 3; for (const q of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(...r); u.push(...q); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    rain = new BABYLON.Mesh('regen', scene); const vd = new BABYLON.VertexData(); vd.positions = p; vd.uvs = u; vd.indices = ix; vd.applyToMesh(rain); rainM = rain.material = mat('dttcRain', ['position', 'uv'], ['viewProjection', 'cam', 'vel', 'box', 'off', 'len', 'wid', 'amt', 'col']); rainM.setVector3('box', V(...BOX)); rainM.setFloat('wid', 0.011); quiet(rain); }
  // --- cloud cover, rainbow
  const over = quiet(BABYLON.MeshBuilder.CreateSphere('wolkendecke', { diameter: 3600, segments: 20, sideOrientation: 1 }, scene)), overM = over.material = mat('dttcOver', ['position'], ['worldViewProjection', 'lo', 'hi', 'a', 't']); over.infiniteDistance = true; over.alphaIndex = 0;
  const bow = quiet(BABYLON.MeshBuilder.CreatePlane('regenbogen', { size: 3000 }, scene)), bowM = bow.material = mat('dttcBow', ['position', 'uv'], ['worldViewProjection', 'k']); bow.alphaIndex = 1;
  // --- lightning: a jagged line far away and one soft glow of the whole sky (no flicker)
  let bolt = null, boltAge = 9, rumble = []; const boltMat = new BABYLON.StandardMaterial('blitz', scene); boltMat.emissiveColor = new BABYLON.Color3(3, 3, 3.6); boltMat.disableLighting = true; boltMat.fogEnabled = false;
  const strike = (cam, fwd) => {
    if (bolt) bolt.dispose(); const yaw = Math.random() < 0.6 ? Math.atan2(fwd.x, fwd.z) + (Math.random() - 0.5) * 0.9 : Math.random() * 6.28, D = 280 + Math.random() * 500, top = V(cam.x + Math.sin(yaw) * D, 250, cam.z + Math.cos(yaw) * D);
    const line = (p, n, w, y1) => { const o = [p]; for (let i = 0; i < n; i++) { const q = o[o.length - 1]; o.push(V(q.x + (Math.random() - 0.5) * w, q.y - (p.y - y1) / n, q.z + (Math.random() - 0.5) * w)); } return o; };
    const main = line(top, 22, 24, 0), parts = [BABYLON.MeshBuilder.CreateTube('b', { path: main, radius: 0.9, tessellation: 4 }, scene)];
    for (const i of [6, 10, 14]) parts.push(BABYLON.MeshBuilder.CreateTube('b', { path: line(main[i], 8, 28, main[i].y * 0.4).slice(0, 6), radius: 0.4, tessellation: 4 }, scene));
    bolt = BABYLON.Mesh.MergeMeshes(parts, true, true); if (bolt) { bolt.name = 'blitz'; bolt.material = boltMat; quiet(bolt); bolt.setEnabled(true); } boltAge = 0; W.flash = 1; rumble.push([D / 340, 1 - D / 1100]);
  };
  // w = weather, day 0…1, up = open air, sunDir = towards the sun, thunder(loudness) = sound
  W.update = (dt, w, day, up, cam, fwd, sunDir, thunder) => {
    W.now = w; T = (T + dt) % 3600; const g = greyLook(w, day, 1);
    scene.fogStart = w.rain > 0.05 ? -Math.max(0.01, T) : T; scene.fogEnd = pack({ wet: Math.min(Q.wet, w.wet), shade: quality === 'niedrig' ? 0 : w.shade * day }); // (negative seconds: it rains, rings on the puddles)
    for (let i = 0; i < 3; i++) off[i] = (off[i] + VEL[i] * (1 + 0.35 * w.storm) * dt) % BOX[i];
    const r = w.rain * up; rain.setEnabled(r > 0.02);
    if (r > 0.02) { const l = 0.3 + 0.7 * day; rainM.setVector3('cam', cam); rainM.setVector3('off', V(...off)); rainM.setVector3('vel', V(VEL[0] + 2.2 * w.storm, VEL[1], VEL[2])); rainM.setFloat('len', 0.42 + 0.3 * w.storm); rainM.setFloat('amt', w.rain); rainM.setColor4('col', new BABYLON.Color4(0.8 * l, 0.86 * l, 0.95 * l, 0.36 * up)); }
    over.setEnabled(w.cover > 0.02 && up > 0.02);
    if (w.cover > 0.02) { const d = 0.06 + 0.94 * day, f = 1 + W.flash * 0.8, light = [0.82, 0.83, 0.84].map((v) => v * d), c = Math.min(1, w.cover ** 2); overM.setVector3('lo', V(...mix3(light, g.fog, c).map((v) => v * f))); overM.setVector3('hi', V(...mix3(light, g.fog.map((v) => v * 0.92), c).map((v) => v * f))); overM.setFloat('a', w.cover); overM.setFloat('t', T); }
    const b = w.bow * day * up * 0.24; bow.setEnabled(b > 0.01);
    if (b > 0.01) { const s = Math.max(-0.32, -sunDir.y), h = Math.hypot(sunDir.x, sunDir.z) || 1, q = Math.sqrt(1 - s * s); bow.position.set(cam.x - sunDir.x / h * q * 1500, cam.y + s * 1500, cam.z - sunDir.z / h * q * 1500); bow.rotation.set(-Math.asin(s), Math.atan2(-sunDir.x, -sunDir.z), 0); bowM.setFloat('k', b); }
    // thunderstorm: a flash every 9 to 26 seconds, the thunder follows as late as it is far
    boltAge += dt; W.flash = Math.max(0, W.flash - dt * 2.2); if (bolt && boltAge > 0.28) { bolt.dispose(); bolt = null; }
    if (w.storm > 0.7 && (boltT -= dt) <= 0) { boltT = 9 + Math.random() * 17; if (up > 0.3) strike(cam, fwd); else rumble.push([0.5, 0.5]); }
    rumble = rumble.filter((q) => { q[0] -= dt; if (q[0] > 0) return true; if (thunder) thunder(q[1] * (0.35 + 0.65 * up)); return false; });
  };
  W.strike = strike;
  return W;
}

// --- dust at running crushers, sieves, sorters and hoppers: a few clouds that serve the nearest machines; rain binds it
export const DUSTY = { brecher: [1.55, 1.15, 1], kiespresse: [0.95, 0.8, 0.8], sieb: [1.2, 0.9, 0.75], sortierer2: [1.2, 0.9, 0.6], sortierer3: [1.2, 0.9, 0.6], trichter: [1.45, 0.85, 0.55] }; // height, size, amount
export function pickDusty(placed, eye, runs, n, reach = 45) {
  return placed.filter((p) => DUSTY[p.t] && Math.abs(p.y - eye.y) < 14 && Math.hypot(p.x - eye.x, p.z - eye.z) < reach && runs(p)).map((p) => [Math.hypot(p.x - eye.x, p.z - eye.z), p]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
}
export function makeMachineDust(scene, quality) {
  const n = (DROPS[quality] || DROPS.mittel).dust, V = (x, y, z) => new BABYLON.Vector3(x, y, z), C = (l, a) => new BABYLON.Color4(0.6 * l, 0.48 * l, 0.36 * l, a); let list = null, t = 0;
  const build = () => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, r = Math.random() * 42, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, R = 6 + Math.random() * 14, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    const tex = new BABYLON.DynamicTexture('staubwolke', c, scene); tex.update(); tex.hasAlpha = true;
    list = Array.from({ length: n }, (_, i) => { const s = new BABYLON.ParticleSystem('maschinenstaub' + i, 150, scene); s.particleTexture = tex; s.emitter = V(0, -100, 0); s.minEmitBox = V(-0.6, -0.3, -0.6); s.maxEmitBox = V(0.6, 0.1, 0.6); s.minLifeTime = 2; s.maxLifeTime = 4; s.gravity = V(0.35, 0.05, 0.12); s.direction1 = V(-0.5, 0.1, -0.5); s.direction2 = V(0.8, 0.5, 0.7); s.minEmitPower = 0.4; s.maxEmitPower = 1; s.minInitialRotation = 0; s.maxInitialRotation = 6; s.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD; s.emitRate = 0;
      s.addSizeGradient(0, 0.6); s.addSizeGradient(1, 2.6); s.start(); return { s, p: null, l: -1 }; });
  };
  return { update(dt, placed, eye, runs, wet, light) {
    if (!n || (t -= dt) > 0) return; t = 0.4; const dry = Math.max(0, 1 - wet * 1.6), near = dry > 0.02 ? pickDusty(placed, eye, runs, n) : []; if (!near.length && !list) return; if (!list) build();
    for (const o of list) if (o.p && !near.includes(o.p)) { o.p = null; o.s.emitRate = 0; }
    for (const p of near) if (!list.some((o) => o.p === p)) { const o = list.find((q) => !q.p); if (o) { o.p = p; const d = DUSTY[p.t]; o.s.emitter = V(p.x, p.y + d[0], p.z); o.s.minScaleX = o.s.maxScaleX = o.s.minScaleY = o.s.maxScaleY = d[1]; } }
    for (const o of list) { if (o.p) o.s.emitRate = 34 * dry * DUSTY[o.p.t][2]; const l = Math.round(light * 10) / 10; if (l !== o.l) { o.l = l; for (const q of [0, 0.15, 1]) o.s.removeColorGradient && o.s.removeColorGradient(q); o.s.addColorGradient(0, C(l, 0)); o.s.addColorGradient(0.15, C(l, 0.28)); o.s.addColorGradient(1, C(l, 0)); } }
  } };
}
