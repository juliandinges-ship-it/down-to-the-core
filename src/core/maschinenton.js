// Machine sounds (0.5.171): one looped, procedurally made voice per kind of machine.
// Its volume follows the nearest running machine of that kind; more machines make it a little louder.
import { sfxOut } from './audio.js';

// spec: osc [[type, Hz, level]], noise {type, freq, q, level}, lowpass Hz, lfo {rate, depth} (a rhythm on top), reach = audible distance in m
const VOICES = {
  bagger:   { reach: 45, level: 0.16, osc: [['sawtooth', 42, 1], ['sawtooth', 63, 0.5]], lowpass: 280, noise: { type: 'bandpass', freq: 700, q: 1, level: 0.5 }, lfo: { rate: 3, depth: 0.35 } },
  tbm:      { reach: 40, level: 0.18, osc: [['sine', 27, 1], ['sawtooth', 54, 0.6]], lowpass: 200, noise: { type: 'lowpass', freq: 520, q: 0.8, level: 0.9 }, lfo: { rate: 2.2, depth: 0.2 } },
  band:     { reach: 20, level: 0.07, osc: [], noise: { type: 'bandpass', freq: 1500, q: 1.8, level: 1 }, lfo: { rate: 6, depth: 0.6 } },
  schwer:   { reach: 26, level: 0.12, osc: [['sawtooth', 50, 0.6]], lowpass: 240, noise: { type: 'bandpass', freq: 900, q: 1.2, level: 0.9 }, lfo: { rate: 4.5, depth: 0.5 } },
  brecher:  { reach: 32, level: 0.16, osc: [['sawtooth', 66, 0.6]], lowpass: 360, noise: { type: 'lowpass', freq: 1100, q: 0.8, level: 1 }, lfo: { rate: 5, depth: 0.7 } },
  pumpe:    { reach: 22, level: 0.08, osc: [['sawtooth', 96, 1], ['triangle', 192, 0.4]], lowpass: 420, noise: { type: 'lowpass', freq: 300, q: 0.6, level: 0.3 }, lfo: { rate: 0.7, depth: 0.1 } },
  luefter:  { reach: 26, level: 0.1, osc: [['sine', 88, 0.4]], noise: { type: 'bandpass', freq: 650, q: 0.7, level: 1 }, lfo: { rate: 11, depth: 0.12 } },
  elkran:   { reach: 30, level: 0.1, osc: [['sawtooth', 70, 0.7], ['square', 140, 0.15]], lowpass: 320, noise: { type: 'bandpass', freq: 800, q: 1, level: 0.3 }, lfo: { rate: 2.5, depth: 0.15 } },
  lok:      { reach: 38, level: 0.14, osc: [['sawtooth', 58, 0.8]], lowpass: 300, noise: { type: 'bandpass', freq: 1800, q: 1.4, level: 0.7 }, lfo: { rate: 7, depth: 0.5 } },
  ofen:     { reach: 16, level: 0.1, osc: [['sawtooth', 34, 0.5]], lowpass: 200, noise: { type: 'lowpass', freq: 260, q: 0.6, level: 1 }, lfo: { rate: 0.4, depth: 0.25 } },
};
const MACHINES = new Set(['brecher', 'sieb', 'sortierer2', 'sortierer3', 'becherwerk']);
const sum = (o) => { let t = 0; for (const k in o || {}) t += o[k]; return t; };

// which voice a placed object makes right now (null = silent)
export function voiceOf(p, act) {
  switch (p.t) {
    case 'eimerzug': return p.el && act && act.has(p) ? 'elkran' : null;
    case 'lok': return p.on && (p.st === 'go' || p.st === 'back') ? 'lok' : null;
    case 'bagger': return p.on && p.state === 'run' ? 'bagger' : null;
    case 'srad_a': case 'srad_b': return null; // hat seinen eigenen, ausführlichen Klang (sradfx.js / srad_sound.js)
    case 'tbm': return p.on && p.state === 'run' ? 'tbm' : null;
    case 'band': return p.heavy ? (p.st === 'run' && sum(p.load) > 0.01 ? 'schwer' : null) : sum(p.load) > 0.01 ? 'band' : null;
    case 'pumpe': return p.pw ? 'pumpe' : null;
    case 'luefter': return p.pw ? 'luefter' : null;
    case 'ofen1': case 'ofen2': case 'ofen3': return p.melt && p.st === 'run' ? 'ofen' : null;
    default: return MACHINES.has(p.t) && sum(p.load) > 0.01 && p.st !== 'noPower' && p.st !== 'lowPower' ? 'brecher' : null;
  }
}
// loudness 0..1 of one machine at distance d
export const loudness = (kind, d) => { const r = VOICES[kind].reach; return d >= r ? 0 : (1 - d / r) ** 2; };
// loudness per voice for a listener at (x, y, z): the loudest machine plus a little for each further one
export function mix(placed, x, y, z, act) {
  const best = {}, rest = {};
  for (const p of placed) {
    const k = voiceOf(p, act); if (!k) continue;
    const l = loudness(k, Math.hypot(p.x - x, (p.y - y) * 0.6, p.z - z)); if (l <= 0) continue;
    if (l > (best[k] || 0)) { rest[k] = (rest[k] || 0) + (best[k] || 0); best[k] = l; } else rest[k] = (rest[k] || 0) + l;
  }
  const out = {}; for (const k in best) out[k] = Math.min(1, best[k] + 0.12 * (rest[k] || 0)); return out;
}

let voices = null, noise = null;
function build(ctx, bus, spec) {
  const level = ctx.createGain(); level.gain.value = 0; level.connect(bus);
  const trem = ctx.createGain(); trem.gain.value = 1 - spec.lfo.depth / 2; // rhythm: gain swings between 1-depth and 1
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = spec.lowpass || 12000;
  trem.connect(level);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = spec.lfo.rate; lg.gain.value = spec.lfo.depth / 2; lfo.connect(lg); lg.connect(trem.gain); lfo.start();
  const oscs = spec.osc.map(([type, hz, lv]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz; g.gain.value = lv; o.connect(g); g.connect(lp); o.start(); return o; });
  lp.connect(trem);
  if (spec.noise) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = ctx.createBiquadFilter(); f.type = spec.noise.type; f.frequency.value = spec.noise.freq; f.Q.value = spec.noise.q;
    const g = ctx.createGain(); g.gain.value = spec.noise.level; s.connect(f); f.connect(g); g.connect(trem); s.start();
  }
  return { level, oscs, base: spec.osc.map((o) => o[1]) };
}
// call about 5 times a second with the listener position; load 0..1 raises the pitch a little
export function updateMachineSounds(placed, x, y, z, act) {
  const out = sfxOut(); if (!out) return;
  const { ctx, out: bus } = out, m = mix(placed, x, y, z, act), t = ctx.currentTime;
  if (!voices) {
    if (!Object.keys(m).length) return;
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    voices = {};
  }
  for (const k in m) if (!voices[k]) voices[k] = build(ctx, bus, VOICES[k]);
  for (const k in voices) voices[k].level.gain.setTargetAtTime((m[k] || 0) * VOICES[k].level, t, 0.25);
}

// Aufzug: Lautstärke 0..1 nach Abstand zum nächsten fahrenden Korb (wer mitfährt, hört ihn voll)
export const liftLoudness = (d, riding) => (riding ? 1 : d >= 30 ? 0 : (1 - d / 30) ** 2);

// Klangprobe (klangprobe.html): eine Stimme direkt an- oder ausschalten, volle Lautstärke
export const VOICE_NAMES = Object.keys(VOICES);
export function previewVoice(kind, on) {
  const out = sfxOut(); if (!out || !VOICES[kind]) return;
  const { ctx, out: bus } = out;
  if (!voices) { noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; voices = {}; }
  if (!voices[kind]) voices[kind] = build(ctx, bus, VOICES[kind]);
  voices[kind].level.gain.setTargetAtTime(on ? VOICES[kind].level : 0, ctx.currentTime, 0.1);
}
