// Wenn eine eingeschaltete Abbaumaschine stehen bleibt: neue Meldung (mit Ton) einmal je Stillstand, dazu eine Liste für die feste Zeile.
export const STOP = { wait: 3, quiet: 180 }; // erst nach 3 s Stillstand; derselbe Grund höchstens alle 3 Minuten
const MACHINES = ['srad_a', 'srad_b', 'bagger', 'tbm'];
const REASONS = ['noPower', 'lowPower', 'full', 'money', 'blocked', 'outside', 'stage', 'worn'];

export function makeStopWatch() {
  const seen = new WeakMap(); let clock = 0;
  const watch = (placed, dt) => {
    const out = []; clock += dt;
    for (const p of placed) {
      if (!MACHINES.includes(p.t)) continue;
      let m = seen.get(p); if (!m) seen.set(p, m = { cur: null, t: 0, shown: false, told: {}, ran: false });
      if (p.on) m.ran = true;
      else if (!(m.ran && p.state === 'outside')) { m.cur = null; m.told = {}; m.ran = false; continue; } // switched off by hand: start fresh
      const r = REASONS.includes(p.state) ? p.state : null;
      if (r !== m.cur) { m.cur = r; m.t = 0; m.shown = false; }
      if (!r || m.shown) continue;
      m.t += dt;
      if (m.t < STOP.wait || clock - (m.told[r] ?? -1e9) < STOP.quiet) continue;
      m.shown = true; m.told[r] = clock; out.push({ p, reason: r });
    }
    return out;
  };
  // machines that are standing right now (longer than `wait`): for the line that stays on screen
  watch.active = (placed) => placed.filter((p) => { const m = seen.get(p); return m && m.cur && m.t >= STOP.wait; }).map((p) => ({ p, reason: seen.get(p).cur }));
  return watch;
}
