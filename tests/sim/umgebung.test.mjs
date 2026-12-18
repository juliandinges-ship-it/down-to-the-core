import { check, done } from './_helpers.mjs';
const P = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ connect() {}, start() {}, stop() {}, gain: P(), frequency: P(), Q: P(), buffer: null });
const timers = [];
globalThis.setInterval = (fn) => { timers.push(fn); return 0; };
globalThis.window = { AudioContext: class { constructor() { this.currentTime = 0; this.sampleRate = 800; this.destination = {}; this.state = 'running'; }
  createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createBufferSource() { return node(); } createConvolver() { return node(); }
  createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; } } };
const a = await import('../../src/core/audio.js');
const day = a.ambienceLevels(1, 0), night = a.ambienceLevels(0, 0), cave = a.ambienceLevels(1, 1);
check(day.birds === 1 && night.birds === 0 && cave.birds === 0, 'Vögel nur tagsüber über Tage');
check(night.crickets > 0 && day.crickets === 0 && cave.crickets === 0, 'Grillen nur nachts über Tage');
check(cave.cave > 0 && day.cave === 0 && cave.drips === 1, 'Höhlenklang nur unter Tage');
check(Math.max(day.wind, night.crickets, cave.cave) <= 0.03, 'Umgebung bleibt sehr leise');
a.initAudio(); a.setAmbience(1, false); a.setAmbience(0, true); timers.forEach((f) => { f(); f(); });
check(true, 'Umgebung läuft ohne Fehler');
done();
