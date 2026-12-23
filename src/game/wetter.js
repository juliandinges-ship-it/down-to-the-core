// 0.5.269: the weather above the mine („Echte Wetterlagen“, Julian's choice). Pure logic, looks only: money, power and machines are not touched.
// It follows from the world's seed, the day and the clock alone – nothing has to be saved, and after loading it is the same weather as before.
export const WETTER = {
  seg: 180,                  // game minutes per spell (a game day has 1,440 = 30 real minutes)
  rain: 0.15, shower: 0.08, clouds: 0.3,   // share of spells; the rest is sunny
  stormFrom: 3, storm: 0.25, // from day 3 on every fourth day or so has a thunderstorm in the afternoon
  wetIn: 25, dryIn: 150,     // minutes until the ground is soaked / dry again
};
export const KINDS = {
  sonne: { cover: 0, shade: 0.32, rain: 0, storm: 0 }, wolken: { cover: 0.4, shade: 0.55, rain: 0, storm: 0 },
  schauer: { cover: 0.65, shade: 0.35, rain: 0.35, storm: 0 }, regen: { cover: 1, shade: 0, rain: 0.75, storm: 0 }, gewitter: { cover: 1, shade: 0, rain: 1, storm: 1 },
};
export const CLEAR = { ...KINDS.sonne, shade: 0, wet: 0, bow: 0, kind: 'sonne' };
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const hash = (seed, i, k) => { let h = Math.imul(seed | 0, 374761393) ^ Math.imul(i | 0, 668265263) ^ Math.imul(k, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const PER_DAY = 1440 / WETTER.seg;
const stormOf = (seed, day) => (day >= WETTER.stormFrom && hash(seed, day, 5) < WETTER.storm ? (day - 1) * PER_DAY + 4 + (hash(seed, day, 6) < 0.5 ? 0 : 1) : -1);
const raw = (seed, i) => {
  if (i < 5) return i % 2 ? 'wolken' : 'sonne';                                 // the first hours of a new game stay dry
  const day = Math.floor(i / PER_DAY) + 1, st = stormOf(seed, day); if (i === st) return 'gewitter'; if (i === st - 1) return 'wolken';
  const h = hash(seed, i, 1), W = WETTER; return h < W.rain ? 'regen' : h < W.rain + W.shower ? 'schauer' : h < W.rain + W.shower + W.clouds ? 'wolken' : 'sonne';
};
const isWet = (k) => KINDS[k].rain > 0;
export function kindOf(seed, i) { const k = raw(seed, i); return isWet(k) && k !== 'gewitter' && isWet(raw(seed, i - 1)) && isWet(raw(seed, i - 2)) ? 'wolken' : k; } // never an endless run of rain
const falling = (seed, t) => { const i = Math.floor(t / WETTER.seg), m = t - i * WETTER.seg, a = KINDS[kindOf(seed, i - 1)], b = KINDS[kindOf(seed, i)]; // clouds come first, then the rain; rain ends before the sky opens
  return mix(a.rain, b.rain, b.rain > a.rain ? sm(22, 55, m) : sm(0, 22, m)); };
export function weatherAt(seed, day, minute) {
  const t = (day - 1) * 1440 + minute, i = Math.floor(t / WETTER.seg), m = t - i * WETTER.seg, kind = kindOf(seed, i), a = KINDS[kindOf(seed, i - 1)], b = KINDS[kind], u = sm(b.cover >= a.cover ? 0 : 12, b.cover >= a.cover ? 34 : 50, m);
  const o = { kind, cover: mix(a.cover, b.cover, u), shade: mix(a.shade, b.shade, u), storm: mix(a.storm, b.storm, sm(20, 50, m)), rain: falling(seed, t), wet: 0, bow: 0 };
  let w = 0; const t0 = Math.floor(t / 5) * 5 - 480; for (let q = t0; q < t; q += 5) { const d = Math.min(5, t - q), r = falling(seed, q + d / 2); w = Math.min(1, Math.max(0, w + (r > 0.03 ? r / WETTER.wetIn : -1 / WETTER.dryIn) * d)); }
  o.wet = w; o.bow = sm(0.6, 0.85, w) * (1 - sm(0, 0.1, o.rain)) * (1 - sm(0.45, 0.8, o.cover)); return o;
}
