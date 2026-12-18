// Procedural Web Audio sound effects (no audio files needed yet).
let ctx = null, master = null, ambience = null, sfxBus = null, musicBus = null;
let sfxOn = true, musicOn = true; // 0.5.126: switchable in the settings (music bus is ready, no music tracks yet)
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 1 : 0; musicBus.connect(master);
    startAmbience();
  } catch (e) { ctx = null; }
}
export function setVolume(v) { if (master) master.gain.value = v; }
export function setSfx(on) { sfxOn = !!on; if (sfxBus) sfxBus.gain.value = sfxOn ? 1 : 0; }
export function setMusic(on) { musicOn = !!on; if (musicBus) musicBus.gain.value = musicOn ? 1 : 0; }
export const sfxOut = () => (ctx && sfxBus ? { ctx, out: sfxBus } : null); // for continuous machine sounds
export function musicOut() { return musicBus; } // future: music tracks connect here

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

export const sfx = {
  drill() { burst({ dur: 0.3, freq: 2400, q: 2.5, gain: 0.22, type: 'bandpass' }); burst({ dur: 0.25, freq: 600, q: 1, gain: 0.25 }); },
  creak() { burst({ dur: 0.9, freq: 180, q: 6, gain: 0.35, type: 'bandpass', attack: 0.2, pitchDrop: 0.7 }); setTimeout(() => burst({ dur: 0.5, freq: 3000, q: 0.5, gain: 0.06, type: 'highpass', attack: 0.1 }), 400); },
  rumble() { burst({ dur: 1.8, freq: 120, q: 0.7, gain: 0.9, attack: 0.05, pitchDrop: 0.5 }); burst({ dur: 1.2, freq: 900, q: 0.5, gain: 0.25, attack: 0.1 }); },
  liftClunk() { burst({ dur: 0.22, freq: 260, q: 1.4, gain: 0.4, pitchDrop: 0.6 }); tone(140, 0.12, 0.06, 'square'); },
  dig(mat) {
    if (mat === 'feldstein') { burst({ dur: 0.18, freq: 2600, q: 3, gain: 0.35, type: 'bandpass' }); tone(1450, 0.15, 0.08, 'triangle'); }
    else if (mat === 'lehm') burst({ dur: 0.3, freq: 420, q: 1.2, gain: 0.55, pitchDrop: 0.5 });
    else burst({ dur: 0.28, freq: 700, q: 0.7, gain: 0.5, pitchDrop: 0.4 });
    setTimeout(() => burst({ dur: 0.35, freq: 1800, q: 0.5, gain: 0.08, type: 'highpass', attack: 0.04 }), 60);
  },
  // Schütten: Körner rieseln, je mehr kg desto länger (0,3–1,6 s), dazu ein dumpfer Aufprall
  pour(kg = 10) {
    const dur = Math.max(0.3, Math.min(1.6, 0.3 + Math.sqrt(Math.max(0, kg)) * 0.12));
    burst({ dur, freq: 1500, q: 0.6, gain: 0.3, type: 'bandpass', attack: 0.04, pitchDrop: 0.45 });
    burst({ dur: dur * 0.8, freq: 5000, q: 0.5, gain: 0.05, type: 'highpass', attack: 0.06 });
    setTimeout(() => burst({ dur: 0.2, freq: 220, q: 1, gain: 0.3, pitchDrop: 0.6 }), 40);
  },
  step(surface) { burst({ dur: 0.09, freq: surface === 'path' ? 1600 : 900, q: 0.6, gain: 0.07 }); },
  land() { burst({ dur: 0.2, freq: 500, gain: 0.35, pitchDrop: 0.5 }); },
  fund(rare) { [880, 1175, 1568, 2093].slice(0, rare ? 4 : 2).forEach((f, i) => tone(f, 0.22, 0.1, 'sine', i * 0.09)); },
  coins() { [1320, 1760, 2093].forEach((f, i) => tone(f, 0.18, 0.09, 'triangle', i * 0.07)); },
  buy() { tone(880, 0.12, 0.1, 'triangle'); tone(1320, 0.2, 0.1, 'triangle', 0.09); },
  error() { tone(220, 0.15, 0.1, 'square'); },
  click() { tone(1200, 0.04, 0.05, 'square'); },
};

function startAmbience() {
  // soft wind + occasional birds (day) – gain controlled by setAmbience
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(4); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
  const g = ctx.createGain(); g.gain.value = 0.05;
  src.connect(f); f.connect(g); g.connect(sfxBus); src.start();
  ambience = { g, f, day: 1 };
  setInterval(() => {
    if (!ctx || ambience.day < 0.5 || Math.random() > 0.35) return;
    const base = 2200 + Math.random() * 1800;
    for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) tone(base + Math.random() * 400, 0.08, 0.025, 'sine', i * 0.11);
  }, 2500);
}
export function setAmbience(day, underground) {
  if (!ambience) return;
  ambience.day = day;
  ambience.g.gain.value = underground ? 0.015 : 0.035 + 0.02 * Math.sin(performance.now() * 0.0003);
}
