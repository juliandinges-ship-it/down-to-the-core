// 0.5.319: the soil down to the clay in layers (Julian chose variant D): dark topsoil as deep as bare hands get, then orange brown, sandy yellow,
// reddish and greyish bands with uneven borders, stones sitting in it. Colour and pattern only – what you dig stays soil. Shader text for terrain.js:
// the depth below the old surface comes as −vDA.a (see gestein.js), the switch for the stones as dttcAir.y.
export const LAYERS = [ // [from m, blend m, tone]: multiplies the photo of the soil
  [0, 0, [0.34, 0.31, 0.32]], [0.38, 0.2, [0.98, 0.80, 0.66]], [1.35, 0.25, [1.45, 1.36, 1.18]], [2.4, 0.2, [0.96, 0.66, 0.52]], [3.5, 0.2, [1.18, 1.24, 1.32]], [4.7, 0.3, [1.12, 0.86, 0.62]],
];
const f = (v) => v.toFixed(3), v3 = (a) => `vec3(${a.map(f).join()})`, st = (a, b) => `smoothstep(${f(a)}, ${f(b)}, e)`;
export const SOIL_DEF = `
  vec3 eH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  // stones in the ground: x = how much stone, y = shade, z = its own tone
  vec3 eStone(vec3 p, float share) { vec3 i = floor(p), f = p - i, id = vec3(0.0), dv = vec3(0.0); float best = 9.0;
    for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) for (int c = 0; c < 2; c++) { vec3 o = vec3(float(a), float(b), float(c)) + floor(f - 0.5), h = eH(i + o); if (h.x > share) continue;
      vec3 r = (o + 0.5 + (h.yzx - 0.5) * 0.5 - f) * vec3(1.0, 1.35, 1.0); float s = 0.2 + 0.26 * h.y, d = length(r) / s; if (d < best) { best = d; id = h; dv = r / s; } }
    return vec3(1.0 - smoothstep(0.82, 1.0, best), 0.72 + 0.5 * clamp(-dv.y, -0.6, 0.8), id.z); }`;
// low = „Niedrig“: layers without the fine bands and without stones
export const soilCode = (low) => `
  { float ed = max(0.0, -vDA.a);
    if (ed > 0.02) {
      float nn = dttcTri(dttcSoil, vPositionW * 0.13, dTw, 0.13).g / 0.33 - 1.0, e = ed + nn * 0.45; vec3 k = ${v3(LAYERS[0][2])};
      ${LAYERS.slice(1).map(([at, bl, c]) => `k = mix(k, ${v3(c)}, ${st(at, at + bl)});`).join(' ')}
      ${low ? '' : 'float b = dot(dttcTri(dttcClay, vec3(vPositionW.x * 0.05, vPositionW.y * 1.3, vPositionW.z * 0.05), dTw, 1.3), vec3(0.333)) / 0.58; k *= mix(1.0, b, 0.55 * smoothstep(0.5, 0.9, e));'}
      sc *= mix(vec3(1.0), k, smoothstep(0.02, 0.12, ed));
      ${low ? '' : `float on = dttcAir.y * smoothstep(0.12, 0.35, ed) * (1.0 - smoothstep(9.0, 20.0, dDist0));
      if (on > 0.01) {
        float gravel = ${st(1.35, 1.6)} * (1.0 - ${st(2.3, 2.5)}) * 0.6;
        vec3 s1 = eStone(vPositionW * 2.6 + nn * 0.2, 0.26 + 0.10 * ${st(0.5, 0.8)} + 0.5 * gravel), s2 = eStone(vPositionW * 6.5 + 7.3, 0.26 + 0.55 * gravel);
        if (s1.x + s2.x > 0.0) {
          vec3 rt = dttcTri(dttcRock, vPositionW * 0.9, dTw, 0.9), tone = mix(vec3(0.36, 0.39, 0.43), vec3(0.62), s1.z) * (0.55 + 0.45 * dot(rt, vec3(0.333)) / 0.431);
          sc = mix(sc, tone * 0.92 * s2.y, s2.x * on * 0.9); sc = mix(sc, tone * s1.y, s1.x * on);
        }
      }`}
    }
  }`;
