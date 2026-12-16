// Sound of the bucket-wheel excavator, made entirely in the browser (Web Audio, no files): electric drives, the wheel biting into the
// ground bucket by bucket, rattling belts, tracks – plus a warning horn before it starts. Works with any AudioContext (the tests use an offline one).
const lerpTo = (p, v, t, c) => p.setTargetAtTime(v, t, c);

// loop of earth noise: hiss with grains and stones knocking about, seamless at the joint
function gritBuffer(ac, sec = 4) {
  const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let a = 0, seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < n; i++) { a = a * 0.86 + (r() * 2 - 1) * 0.14; d[i] = a * 1.1; }
  for (let k = 0; k < sec * 55; k++) { const at = Math.floor(r() * n), len = Math.floor(ac.sampleRate * (0.003 + r() * 0.022)), g = 0.12 + r() ** 3 * 0.75, w = 0.05 + r() * 0.5; for (let i = 0; i < len; i++) d[(at + i) % n] += Math.sin(i * w) * g * Math.exp(-5 * i / len); }
  const f = Math.floor(ac.sampleRate * 0.1); for (let i = 0; i < f; i++) { const m = i / f; d[n - f + i] = d[n - f + i] * (1 - m) + d[i] * m * 0.5 + d[f - 1 - i] * m * 0.5; }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= pk;
  return b;
}

/* big = the SR 100 (deeper, slower). set({ vol, pan, run, cut, drive, muffle }, t): vol 0…1 at the listener, run/cut/drive 0…1 */
export function sradVoice(ac, out, big = false) {
  const P = big ? 0.8 : 1, g = (v = 0) => { const q = ac.createGain(); q.gain.value = v; return q; };
  const filt = (type, f, q = 0.7) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const osc = (type, f) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
  const main = g(), air = filt('lowpass', 9000), pan = ac.createStereoPanner ? ac.createStereoPanner() : g(1); const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -18; cmp.ratio.value = 5; cmp.attack.value = 0.004; cmp.release.value = 0.18; const trim = g(0.8); chain(main, air, cmp, trim, pan, out); // (stones may not clip)
  // drives: mains hum with beating overtones, pitch runs up with the machine
  const hum = g(); hum.connect(main); const hf = filt('lowpass', 900); hf.connect(hum);
  const oscs = [['sawtooth', 49, 0.26], ['sawtooth', 49.7, 0.26], ['sawtooth', 98.4, 0.22], ['triangle', 196.6, 0.22], ['triangle', 295, 0.1]].map(([t, f, v]) => { const o = osc(t, f * P), k = g(v); chain(o, k, hf); return [o, f * P]; });
  const whine = osc('sine', 610 * P), wg = g(0.02); chain(whine, wg, hum); oscs.push([whine, 610 * P]);
  // wheel: grit through two bands, swelling with every bucket
  const buf = gritBuffer(ac), loop = (rate) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(); return s; };
  const cut = g(); cut.connect(main); const beat = g(0.62); beat.connect(cut); const lfo = osc('sine', big ? 1.1 : 0.9), ld = g(0.38); chain(lfo, ld); ld.connect(beat.gain);
  const g1 = loop(0.62 * P), b1 = g(1.0), b2 = g(2.0); chain(g1, filt('lowpass', 420 * P, 0.9), b1, beat); chain(g1, filt('bandpass', 1700 * P, 0.55), b2, beat);
  // belts and idlers: light rattle
  const belt = g(); belt.connect(main); const g2 = loop(1.35), tr = g(0.6); chain(g2, filt('bandpass', 2700, 0.7), tr, belt); const l2 = osc('triangle', 7.3 * P), d2 = g(0.3); chain(l2, d2); d2.connect(tr.gain);
  // tracks: slow metallic grinding while it drives
  const drv = g(); drv.connect(main); const g3 = loop(0.4), tg = g(0.5); chain(g3, filt('bandpass', 260 * P, 2.2), tg, drv); const l3 = osc('square', 2.1 * P), d3 = g(0.28), l3f = filt('lowpass', 14); chain(l3, l3f, d3); d3.connect(tg.gain);
  return {
    main,
    set(o, t = ac.currentTime) {
      const run = o.run || 0; lerpTo(main.gain, (o.vol || 0) * 1.05, t, 0.12); if (pan.pan) lerpTo(pan.pan, Math.max(-0.8, Math.min(0.8, o.pan || 0)), t, 0.1);
      lerpTo(air.frequency, 700 + 8300 * (1 - (o.muffle || 0)), t, 0.2);
      lerpTo(hum.gain, run * 0.26, t, 0.15); for (const [q, f] of oscs) lerpTo(q.frequency, f * (0.45 + 0.55 * run) * (1 - 0.025 * (o.cut || 0)), t, 0.2);
      lerpTo(cut.gain, (o.cut || 0) * 1.15, t, 0.18); lerpTo(belt.gain, run * 0.75, t, 0.2); lerpTo(drv.gain, (o.drive || 0) * 1.3, t, 0.15);
    },
    // two blasts of the starting horn
    horn(vol = 1, t = ac.currentTime) { for (const at of [0, 0.62]) { const k = g(); k.connect(air); const f = filt('lowpass', 2200, 1); f.connect(k); const t0 = t + at; k.gain.setValueAtTime(0, t0); k.gain.linearRampToValueAtTime(0.2 * vol, t0 + 0.04); k.gain.setValueAtTime(0.2 * vol, t0 + 0.36); k.gain.linearRampToValueAtTime(0, t0 + 0.46);
      for (const q of [311, 392]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q * P; o.connect(f); o.start(t0); o.stop(t0 + 0.5); } } },
    // stones tumbling off the discharge boom
    knock(vol = 1, t = ac.currentTime) { const s = ac.createBufferSource(), k = g(), f = filt('bandpass', 380 + Math.random() * 500, 1.6); s.buffer = buf; s.playbackRate.value = 0.5 + Math.random() * 0.5; chain(s, f, k, main); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(1.1 * vol, t + 0.006); k.gain.exponentialRampToValueAtTime(0.001, t + 0.22); s.start(t, Math.random() * 3); s.stop(t + 0.25); },
  };
}
// loudness over distance: full next to it, half at 13 m, silent from 110 m
export const sradLoud = (d) => (d >= 110 ? 0 : (1 / (1 + (d / 13) ** 1.7)) * Math.min(1, (110 - d) / 25));
