// 0.5.263: look of the whole picture – "warm and golden" (Julian's choice out of three): strong warm sun, golden mornings and evenings
// with a sky that joins in, rich colours, soft haze. Pure numbers, so they can be tested without a renderer.
export const LOOK = {
  exposure: 1.4, exposureUnder: 1.15, exposureNight: 1.75,       // open air by day / in the mine / open air at night
  contrast: 1.26, contrastUnder: 1.16, contrastNight: 1.06, vignette: 0.6, saturation: 30, saturationUnder: 0, saturationNight: 0,
  shadowsDensity: 28, highlightsDensity: 50, bloom: 0.25, bloomFrom: 1.35, // (0.5.321: only real lamps shine, no longer white letters, tools or the edges of roofs against the sky)
  sign: [0.06, 0.34],                                           // own light of signs: by day, at night
  fog: 0.0024, fogDay: [0.8, 0.78, 0.72], fogLow: [1.0, 0.62, 0.36], fogNight: [0.025, 0.035, 0.06],
  sun: 2.0, moon: 1.3, warm: 1.3, env: 0.75, hemi: 0.9, sky: [0.75, 0.87, 1.0],
  mineFog: 0.03, mineAir: [0.075, 0.058, 0.042], mineEnv: 0.55, mineHemi: 1.36, // dusty, dark air deep in tunnels
  dome: [0.36, 0.12, -0.12], domeDim: 0.25, ridge: 0.45,
};
const mix = (a, b, t) => a + (b - a) * t;
// day 0…1 (night…day), low 0…1 (sun high…at the horizon), under 0…1 (open air…tunnel)
// deep 0…1: well below the ground (the haze must not swallow the view out of a pit), rich = „Hoch“ and up
export function lookAt(day, low, under, L = LOOK, deep = 0, rich = false) {
  const dk = under * deep, me = rich ? under : 0;
  const up = 1 - under, open = (d, n) => mix(n, d, day), w = L.warm * low * day;
  return {
    exposure: mix(open(L.exposure, L.exposureNight), L.exposureUnder, under),
    contrast: mix(open(L.contrast, L.contrastNight), L.contrastUnder, under),
    saturation: mix(open(L.saturation, L.saturationNight), L.saturationUnder, under),
    sun: open(L.sun, L.moon), sunG: 1 - 0.18 * w, sunB: 1 - 0.42 * w,     // factors on brightness, green and blue of the sun
    env: mix(1, open(L.env, 1), up) * mix(1, L.mineEnv, me), hemi: mix(1, open(L.hemi, 1), up) * mix(1, L.mineHemi, me), // factors on the light from the sky
    fogDensity: mix(L.fog, L.mineFog, dk * dk), fog: L.fogDay.map((v, i) => mix(mix(L.fogNight[i], mix(v, L.fogLow[i], low), day), L.mineAir[i], dk)),
    dome: L.dome.map((v) => v * low * day), domeDim: 1 - L.domeDim * low,
  };
}
// far mountains used to vanish into one flat colour: at least this share of their own light and shade stays visible (all shaders with fog, PBR)
export function keepRidges(store, share = LOOK.ridge) {
  const inc = store && store.IncludesShadersStore, src = inc && inc.fogFragment, a = 'fog=toLinearSpace(fog);';
  if (!src || src.includes('DTTC_RIDGE')) return false;
  if (!src.includes(a)) { console.warn('fog shader looks different, mountains stay flat'); return false; }
  inc.fogFragment = src.replace(a, `fog=max(toLinearSpace(fog),${share.toFixed(3)}); // DTTC_RIDGE`); return true;
}

// Changing the exposure the normal way makes Babylon check every material again (162 of them, 15 ms and more) – in every picture while the day breaks
// or the night passes quickly (0.5.335). The value itself is read anew for each picture anyway; only a change from or to exactly 1 needs that check.
export function quietSet(post, key, v) {
  const c = post && post.imageProcessingConfiguration, f = '_' + key;
  if (c && typeof c[f] === 'number' && c[f] !== 1 && v !== 1) c[f] = v; else post[key] = v;
}
