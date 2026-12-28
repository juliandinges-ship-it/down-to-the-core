// 0.5.258: dynamic resolution and running measurement (no Babylon in here, so it can be tested as plain arithmetic).
// scale = hardware scaling: bigger = fewer pixels = blurrier. The picture gets blurrier only when the graphics chip is the brake,
// and goes back to sharp as soon as the measured graphics time says there is room.
export const RES = { step: 0.15, over: 1.5, low: 42, budget: 19, tick: 0.5, slow: 2, room: 2, check: 2.5, gain: 3, loss: 2.5, tryEvery: 12, pause: 30, maxPause: 120, maxVain: 240 };
export const median = (a) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };

export class Resolution {
  constructor(scale) { this.reset(scale); this.log = []; }
  reset(scale) { this.scale = scale; this.slowT = this.roomT = this.lowT = this.pauseT = this.waitT = 0; this.trial = null; this.fail = this.vain = 0; }
  // after menus, loading or a test: start judging afresh, but keep the scale. An unfinished trial is dropped.
  rest() { this.slowT = this.roomT = this.lowT = 0; this.trial = null; }
  set(to, why, m, now) { const from = this.scale; to = Math.round(to * 1000) / 1000; this.scale = to; this.log.push({ now, from, to, why, ...m }); if (this.log.length > 12) this.log.shift(); }
  // every half second while playing. m = { fps, cpu, gpu } (gpu 0 = the browser does not tell)
  step(m, base, now = 0) {
    const R = RES, max = base * R.over, sharper = Math.max(base, this.scale - R.step), blurrier = Math.min(max, this.scale + R.step);
    this.pauseT = Math.max(0, this.pauseT - R.tick); this.waitT = Math.max(0, this.waitT - R.tick);
    if (this.trial) {
      const T = this.trial; T.t -= R.tick; if (T.t > 0) return this.scale;
      this.trial = null;
      if (T.dir > 0) { if (m.fps < T.fps + R.gain) { this.set(T.from, 'bringt nichts', m, now); this.pauseT = Math.min(R.maxVain, R.pause * 2 ** this.vain++); } else this.vain = 0; } // (0.5.310: each vain try doubles the wait – it blurred the picture for 3 s every half minute)
      else if (m.fps < T.fps - R.loss && m.fps < 56 && !(m.gpu > 0 && m.cpu >= m.gpu)) { this.set(T.from, 'zu langsam', m, now); this.fail++; this.waitT = Math.min(R.maxPause, 15 * 2 ** this.fail); }
      else this.fail = 0;
      return this.scale;
    }
    this.slowT = m.fps < R.low ? this.slowT + R.tick : 0;
    // the graphics chip is the brake only when it needs longer than the processor (0.5.259: Julian's laptop had 22 ms graphics
    // but 25 ms processor – fewer pixels changed nothing); without a reading we have to try
    const gpuBrake = !(m.gpu > 0) || (m.gpu > 0.75 * 1000 / Math.max(1, m.fps) && m.gpu > (m.cpu || 0) * 1.05);
    if (this.slowT >= R.slow && this.pauseT <= 0 && gpuBrake && this.scale < max - 0.001) {
      this.trial = { dir: 1, from: this.scale, fps: m.fps, t: R.check }; this.slowT = this.roomT = this.lowT = 0; this.set(blurrier, m.gpu > 0 ? 'Grafik bremst' : 'zu wenig FPS', m, now); return this.scale;
    }
    if (this.scale <= base + 0.001) { this.roomT = this.lowT = 0; return this.scale; }
    // graphics time expected one step sharper (all of it counted as pixels = cautious)
    const next = m.gpu * (this.scale / sharper) ** 2, room = m.gpu > 0 ? next <= R.budget || next <= m.cpu : m.fps > 56; // (sharper is free while the processor needs longer anyway)
    this.roomT = room ? this.roomT + R.tick : 0; this.lowT += R.tick;
    if (this.waitT <= 0 && (this.roomT >= R.room || (this.lowT >= R.tryEvery && m.fps >= R.low))) {
      this.trial = { dir: -1, from: this.scale, fps: m.fps, t: R.check }; const why = this.roomT >= R.room ? 'Luft vorhanden' : 'Versuch'; this.roomT = this.lowT = this.slowT = 0; this.set(sharper, why, m, now);
    }
    return this.scale;
  }
}

// running measurement: half-second values for the resolution, ten-second values for the fault report. Only while really playing.
export class Meter {
  constructor() { this.ms = []; this.win = { ms: [], cpu: [], gpu: [] }; this.ten = { ms: [], cpu: [], gpu: [], belt: [], draw: [] }; this.t = 0; this.t10 = 0; this.rows = []; this.skip = 1; }
  pause() { this.skip = 1; this.win = { ms: [], cpu: [], gpu: [] }; this.t = 0; } // the first second after a menu does not count
  // returns { fps, cpu, gpu } every half second, else null
  frame(ms, cpu, gpu, scale, now = 0, part = null) { // part = { belt, draw } ms of the processor time
    if (!(ms > 0)) return null;
    if (this.skip > 0) { this.skip -= ms / 1000; return null; }
    this.ms.push(ms); if (this.ms.length > 1800) this.ms.shift();
    for (const w of [this.win, this.ten]) { w.ms.push(ms); if (cpu > 0) w.cpu.push(cpu); if (gpu > 0) w.gpu.push(gpu); }
    if (part) { this.ten.belt.push(part.belt); this.ten.draw.push(part.draw); }
    this.t += ms / 1000; this.t10 += ms / 1000;
    if (this.t10 >= 10) { const T = this.ten; this.rows.push({ now, fps: T.ms.length / this.t10, cpu: median(T.cpu), gpu: median(T.gpu), belt: median(T.belt), draw: median(T.draw), scale }); if (this.rows.length > 18) this.rows.shift(); this.ten = { ms: [], cpu: [], gpu: [], belt: [], draw: [] }; this.t10 = 0; }
    if (this.t < RES.tick) return null;
    const W = this.win, m = { fps: 1000 / median(W.ms), cpu: median(W.cpu), gpu: median(W.gpu) }; // median: one hitch (saving, loading) must not blur the picture
    this.win = { ms: [], cpu: [], gpu: [] }; this.t = 0; return m;
  }
  sum() { const a = this.ms; if (!a.length) return { fps: 0, worst: 0, secs: 0 }; const s = a.reduce((x, y) => x + y, 0), b = [...a].sort((x, y) => y - x); return { fps: a.length * 1000 / s, worst: 1000 / b[Math.floor(b.length * 0.05)], secs: s / 1000 }; }
}

const n1 = (v) => (v > 0 ? v.toFixed(1) : '–');
export function reportLines(meter, res, now, clock) {
  const row = (r) => `  ${clock(r.now)}  ${r.fps.toFixed(0)} FPS · Prozessor ${n1(r.cpu)} ms${r.draw > 0 ? ` (Zeichnen ${n1(r.draw)}, Bänder ${n1(r.belt)}, Rest ${n1(r.cpu - r.draw - r.belt)})` : ''} · Grafik ${n1(r.gpu)} ms · Skalierung ${r.scale.toFixed(2)}`;
  const ch = (l) => `  ${clock(l.now)}  ${l.from.toFixed(2)} → ${l.to.toFixed(2)} (${l.why}; ${l.fps.toFixed(0)} FPS, Prozessor ${n1(l.cpu)}, Grafik ${n1(l.gpu)} ms)`;
  return [`Verlauf (je 10 s Spielzeit, ohne Menüs):\n${meter.rows.map(row).join('\n') || '  noch keine 10 s gespielt'}`, `Auflösung geändert:\n${res.log.map(ch).join('\n') || '  nie'}`];
}
