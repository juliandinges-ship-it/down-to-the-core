// Procedural Web Audio sound effects (no audio files needed yet).
let ctx = null, master = null, sfxBus = null, musicBus = null;
let sfxOn = true, musicOn = true; // 0.5.126: switchable in the settings (music bus is ready, no music tracks yet)
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 1 : 0; musicBus.connect(master);
    startAmbience(); loadSamples();
  } catch (e) { ctx = null; }
}
export function setVolume(v) { if (master) master.gain.value = v; }
export function setSfx(on) { sfxOn = !!on; if (sfxBus) sfxBus.gain.value = sfxOn ? 1 : 0; }
export function setMusic(on) { musicOn = !!on; if (musicBus) musicBus.gain.value = musicOn ? 1 : 0; }
export const sfxOut = () => (ctx && sfxBus ? { ctx, out: sfxBus } : null); // for continuous machine sounds

function noiseBuffer(sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function burst({ dur = 0.25, freq = 800, q = 0.8, gain = 0.5, type = 'lowpass', attack = 0.005, pitchDrop = 0 }) {
  if (!ctx) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur + 0.05);
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  if (pitchDrop) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * pitchDrop), ctx.currentTime + dur);
  const g = ctx.createGain(); const t = ctx.currentTime;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t); src.stop(t + dur + 0.05);
}
function tone(freq, dur, gain = 0.2, type = 'sine', delay = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}

// Lift motor: continuous hum while a platform moves (pitch follows speed), clunk on start/stop.
let liftHum = null;
export function setLiftHum(on, speed = 1, vol = 1) {
  if (!ctx) return;
  if (!liftHum) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55;
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 110;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0;
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(sfxBus); o.start(); o2.start();
    liftHum = { o, o2, g };
  }
  const t = ctx.currentTime;
  liftHum.g.gain.setTargetAtTime(on ? 0.06 * vol : 0, t, 0.12);
  liftHum.o.frequency.setTargetAtTime(48 + speed * 6, t, 0.2); liftHum.o2.frequency.setTargetAtTime(96 + speed * 12, t, 0.2);
}

// Wetter (0.5.269): Regen als dauerndes Rauschen (unter Dach und unter Tage gedämpft), Donner als langes, tiefes Grollen
let rainS = null;
export function setRain(vol, muffled = false) {
  if (!ctx) return; if (!rainS) { if (vol <= 0) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuffer(5); s.loop = true; f.type = 'lowpass'; f.frequency.value = 5200; h.type = 'highpass'; h.frequency.value = 420; g.gain.value = 0; s.connect(f); f.connect(h); h.connect(g); g.connect(sfxBus); s.start(); rainS = { f, g }; }
  const t = ctx.currentTime; rainS.g.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)) * 0.085, t, 0.8); rainS.f.frequency.setTargetAtTime(muffled ? 1100 : 5200, t, 0.4);
}
export function thunder(loud = 1) {
  if (!ctx) return; const t = ctx.currentTime, dur = 4.5, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), k = Math.max(0.05, Math.min(1, loud)); s.buffer = noiseBuffer(dur + 0.1); f.type = 'lowpass'; f.frequency.setValueAtTime(160 + 380 * k, t); f.frequency.exponentialRampToValueAtTime(70, t + dur * 0.6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75 * k, t + 0.08); for (const [q, v] of [[0.6, 0.3], [0.95, 0.55], [1.7, 0.2], [2.2, 0.32]]) g.gain.linearRampToValueAtTime(v * k, t + q); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur + 0.1);
}

let genHum = null;
export function setGenHum(vol) {
  if (!ctx) return;
  if (!genHum) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 38;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    const g = ctx.createGain(); g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(sfxBus); o.start(); lfo.start();
    genHum = { g };
  }
  genHum.g.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)) * 0.07, ctx.currentTime, 0.3);
}

// Echte Aufnahmen (Kenney, CC0; Julians Auswahl aus der Klangprobe). Fehlt eine Datei oder ist sie noch nicht geladen, spielt der erzeugte Ton.
const SAMPLES = {
  dig: 'impact/impact_mining_002', step: 'impact/footstep_grass_002', coins: 'rpg/handle_coins_2', click: 'interface/click_001', error: 'interface/error_008',
  drill: 'impact/impact_metal_light_001', stepPath: 'impact/footstep_concrete_001', land: 'impact/impact_soft_heavy_000', couple: 'rpg/metal_latch', ach: 'jingles/jingles_steel_0',
  pourA: 'oga/schuett_a', pourB: 'oga/schuett_b', pourC: 'oga/schuett_c',
};
const sampleBuf = {};
async function loadSamples() {
  if (typeof fetch !== 'function') return;
  for (const k in SAMPLES) {
    try {
      const r = await fetch(new URL(`../../assets/sound/${SAMPLES[k]}.ogg`, import.meta.url));
      sampleBuf[k] = await ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) { /* bleibt beim erzeugten Ton */ }
  }
}
// plays a loaded sample (true) or returns false so the caller can use the synthesized fallback; rate = pitch, vary = random pitch spread
export function playSample(name, gain = 1, rate = 1, vary = 0.06) {
  const b = ctx && sfxBus && sampleBuf[name]; if (!b) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary); g.gain.value = gain;
  s.connect(g); g.connect(sfxBus); s.start(); return true;
}
// The recordings of the calls (0.5.364), Hanne: lang = 'de', you: 'spieler/de'. Only what is listed in stimmen.json is loaded. Resolves to { dur, ended, stop } or null when there is none
let voices = null;
export async function voice(lang, name) {
  if (typeof fetch !== 'function') return null;
  try {
    const at = (f) => new URL('../../assets/sound/anruf/' + f, import.meta.url);
    if (!voices) voices = fetch(at('stimmen.json')).then((r) => r.json()).catch(() => ({}));
    if (!((await voices)[lang] || []).includes(name) || !ctx) return null;
    const b = await ctx.decodeAudioData(await (await fetch(at(`${lang}/${name}.mp3`))).arrayBuffer()), s = ctx.createBufferSource();
    s.buffer = b; s.connect(master); const ended = new Promise((r) => { s.onended = r; }); s.start(); return { dur: b.duration, ended, stop() { try { s.stop(); } catch (e) { /* over */ } } };
  } catch (e) { return null; }
}
export const samplesReady = (name) => !!sampleBuf[name];

export const sfx = {
  drill() { if (playSample('drill', 0.6, 1, 0.08)) return; burst({ dur: 0.3, freq: 2400, q: 2.5, gain: 0.22, type: 'bandpass' }); burst({ dur: 0.25, freq: 600, q: 1, gain: 0.25 }); },
  liftClunk() { burst({ dur: 0.22, freq: 260, q: 1.4, gain: 0.4, pitchDrop: 0.6 }); tone(140, 0.12, 0.06, 'square'); },
  dig(mat) {
    if (playSample('dig', 0.7, mat === 'lehm' ? 0.9 : mat === 'feldstein' ? 1.1 : 1)) return;
    if (mat === 'feldstein') { burst({ dur: 0.18, freq: 2600, q: 3, gain: 0.35, type: 'bandpass' }); tone(1450, 0.15, 0.08, 'triangle'); }
    else if (mat === 'lehm') burst({ dur: 0.3, freq: 420, q: 1.2, gain: 0.55, pitchDrop: 0.5 });
    else burst({ dur: 0.28, freq: 700, q: 0.7, gain: 0.5, pitchDrop: 0.4 });
    setTimeout(() => burst({ dur: 0.35, freq: 1800, q: 0.5, gain: 0.08, type: 'highpass', attack: 0.04 }), 60);
  },
  // Schütten: Körner rieseln, je mehr kg desto länger (0,3–1,6 s), dazu ein dumpfer Aufprall
  pour(kg = 10) {
    // echte Aufnahmen (gemischte Vorschläge A/B/C): zufällig eine; ab ~60 kg kommt eine zweite zeitversetzt dazu, ab ~250 kg eine dritte
    const names = ['pourA', 'pourB', 'pourC'].filter((n) => sampleBuf[n]);
    if (names.length) {
      const first = names[Math.floor(Math.random() * names.length)], gain = Math.min(0.9, 0.45 + Math.sqrt(Math.max(0, kg)) * 0.03);
      playSample(first, gain, 1, 0.08);
      if (kg >= 60) setTimeout(() => playSample(names[Math.floor(Math.random() * names.length)], gain * 0.8, 0.92, 0.08), 260);
      if (kg >= 250) setTimeout(() => playSample(names[Math.floor(Math.random() * names.length)], gain * 0.7, 0.85, 0.08), 560);
      return;
    }
    const dur = Math.max(0.3, Math.min(1.6, 0.3 + Math.sqrt(Math.max(0, kg)) * 0.12));
    burst({ dur, freq: 1500, q: 0.6, gain: 0.3, type: 'bandpass', attack: 0.04, pitchDrop: 0.45 });
    burst({ dur: dur * 0.8, freq: 5000, q: 0.5, gain: 0.05, type: 'highpass', attack: 0.06 });
    setTimeout(() => burst({ dur: 0.2, freq: 220, q: 1, gain: 0.3, pitchDrop: 0.6 }), 40);
  },
  step(surface) { if (surface === 'wasser') { burst({ dur: 0.16, freq: 1500, q: 0.9, gain: 0.1, attack: 0.012, pitchDrop: 0.35 }); burst({ dur: 0.3, freq: 3200, q: 0.7, gain: 0.035, type: 'bandpass', attack: 0.05, pitchDrop: 0.5 }); return; } if (surface === 'path' ? playSample('stepPath', 0.35, 1, 0.08) : playSample('step', 0.35, 1, 0.1)) return; burst({ dur: 0.09, freq: surface === 'path' ? 1600 : 900, q: 0.6, gain: 0.07 }); },
  // out of breath (0.5.284): in and out, quiet
  pant() { burst({ dur: 0.34, freq: 1500, q: 0.8, gain: 0.07, type: 'bandpass', attack: 0.14 }); setTimeout(() => burst({ dur: 0.5, freq: 850, q: 0.7, gain: 0.1, type: 'bandpass', attack: 0.08, pitchDrop: 0.7 }), 430); },
  land() { if (playSample('land', 0.7, 1, 0.05)) return; burst({ dur: 0.2, freq: 500, gain: 0.35, pitchDrop: 0.5 }); },
  fund(rare) { [880, 1175, 1568, 2093].slice(0, rare ? 4 : 2).forEach((f, i) => tone(f, 0.22, 0.1, 'sine', i * 0.09)); },
  ring() { for (const d of [0, 0.42]) { tone(784, 0.16, 0.09, 'triangle', d); tone(1047, 0.26, 0.09, 'triangle', d + 0.13); } },
  coins() { if (playSample('coins', 0.6, 1, 0.03)) return; [1320, 1760, 2093].forEach((f, i) => tone(f, 0.18, 0.09, 'triangle', i * 0.07)); },
  buy() { if (playSample('click', 0.45, 1, 0.02)) return; tone(880, 0.12, 0.1, 'triangle'); tone(1320, 0.2, 0.1, 'triangle', 0.09); },
  error() { if (playSample('error', 0.5, 1, 0)) return; tone(220, 0.15, 0.1, 'square'); },
  couple() { if (playSample('couple', 0.6, 1, 0.04)) return; sfx.liftClunk(); },
  achievement() { if (playSample('ach', 0.6, 1, 0)) return; sfx.fund(true); },
  click() { if (playSample('click', 0.35, 1, 0.03)) return; tone(1200, 0.04, 0.05, 'square'); },
};

// Umgebung (0.5.173), bewusst sehr leise: Wind, Vögel (Tag), Grillen (Nacht), unter Tage dumpfes Dröhnen + Tropfen mit Hall.
// Pegel je Schicht aus Tageslicht (0 Nacht … 1 Tag) und "unter Tage" (0 … 1); testbar ohne Audio.
export function ambienceLevels(day, under) {
  const d = Math.max(0, Math.min(1, day)), u = Math.max(0, Math.min(1, under)), over = 1 - u;
  return { wind: 0.03 * over + 0.008 * u, birds: d * over, crickets: (1 - d) * over * 0.012, cave: u * 0.02, drips: u };
}
let amb = null;
function startAmbience() {
  const mk = (type, freq, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; };
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const loopNoise = () => { const s = ctx.createBufferSource(); s.buffer = noiseBuffer(4); s.loop = true; s.start(); return s; };
  // Wind: langsame Böen
  const windG = gain(0.03);
  const wn = loopNoise(), wf = mk('lowpass', 380); wn.connect(wf); wf.connect(windG); windG.connect(sfxBus);
  const gust = ctx.createOscillator(), gg = gain(0.012); gust.frequency.value = 0.11; gust.connect(gg); gg.connect(windG.gain); gust.start();
  // Grillen: schnelles Zirpen, in langsamen Gruppen
  const crG = gain(0), cr = ctx.createOscillator(); cr.frequency.value = 4400;
  const am = gain(0.5), amL = ctx.createOscillator(), amLg = gain(0.5); amL.frequency.value = 27; amL.connect(amLg); amLg.connect(am.gain);
  const env = gain(0.5), envL = ctx.createOscillator(), envLg = gain(0.5); envL.frequency.value = 0.55; envL.connect(envLg); envLg.connect(env.gain);
  cr.connect(am); am.connect(env); env.connect(crG); crG.connect(sfxBus); cr.start(); amL.start(); envL.start();
  // Höhle: dumpfes Dröhnen + Hall für die Tropfen
  const caveG = gain(0), cn = loopNoise(), cf = mk('lowpass', 110); cn.connect(cf); cf.connect(caveG); caveG.connect(sfxBus);
  const dripG = gain(0), conv = ctx.createConvolver(), ir = ctx.createBuffer(1, ctx.sampleRate * 1.6, ctx.sampleRate), d = ir.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.35));
  conv.buffer = ir; conv.connect(dripG); dripG.connect(sfxBus);
  amb = { windG, crG, caveG, dripG, conv, birds: 1, drips: 0 };
  setInterval(() => {
    if (!ctx || amb.birds < 0.2 || Math.random() > 0.3 * amb.birds) return;
    const base = 2200 + Math.random() * 1800;
    for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) tone(base + Math.random() * 400, 0.08, 0.012 * amb.birds, 'sine', i * 0.11);
  }, 2500);
  setInterval(() => {
    if (!ctx || amb.drips < 0.3 || Math.random() > 0.5) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, f = 1500 + Math.random() * 1200;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.08);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g); g.connect(amb.conv); o.start(t); o.stop(t + 0.15);
  }, 2200);
}
export function setAmbience(day, underground) {
  if (!amb || !ctx) return;
  const L = ambienceLevels(day, underground ? 1 : 0), t = ctx.currentTime;
  amb.birds = L.birds; amb.drips = L.drips;
  amb.windG.gain.setTargetAtTime(L.wind, t, 1.5); amb.crG.gain.setTargetAtTime(L.crickets, t, 1.5);
  amb.caveG.gain.setTargetAtTime(L.cave, t, 1.5); amb.dripG.gain.setTargetAtTime(0.05 * L.drips, t, 1);
}
