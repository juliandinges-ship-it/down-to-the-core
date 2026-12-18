import { check, done } from './_helpers.mjs';
import fs from 'node:fs';
// ohne geladene Aufnahmen spielen die erzeugten Töne weiter (kein Absturz), und alle gewählten Dateien existieren
const P = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ connect() {}, start() {}, stop() {}, gain: P(), frequency: P(), Q: P(), buffer: null, playbackRate: P() });
globalThis.setInterval = () => 0; globalThis.fetch = async () => { throw new Error('offline'); };
globalThis.window = { AudioContext: class { constructor() { this.currentTime = 0; this.sampleRate = 800; this.destination = {}; this.state = 'running'; }
  createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } createBufferSource() { return node(); } createConvolver() { return node(); }
  createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; } } };
const a = await import('../../src/core/audio.js'); a.initAudio();
await new Promise((r) => setTimeout(r, 20));
let ok = true; try { a.sfx.dig('erde'); a.sfx.dig('lehm'); a.sfx.step('path'); a.sfx.step('grass'); a.sfx.coins(); a.sfx.click(); a.sfx.error(); a.sfx.drill(); a.sfx.land(); a.sfx.buy(); a.sfx.couple(); a.sfx.achievement(); a.sfx.pour(5); a.sfx.pour(300); } catch (e) { ok = false; }
check(ok, 'ohne Aufnahmen fallen die Töne auf die erzeugten zurück');
check(!a.samplesReady('dig'), 'nichts geladen im Test');
for (const f of ['impact/impact_mining_002', 'impact/footstep_grass_002', 'rpg/handle_coins_2', 'interface/click_001', 'interface/error_008', 'impact/impact_metal_light_001', 'impact/footstep_concrete_001', 'impact/impact_soft_heavy_000', 'rpg/metal_latch', 'jingles/jingles_steel_0', 'oga/schuett_a', 'oga/schuett_b', 'oga/schuett_c']) check(fs.existsSync(`assets/sound/${f}.ogg`), `${f} vorhanden`);
done();
