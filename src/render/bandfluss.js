// What is SEEN on a belt (0.5.218), only looks. Every piece keeps covered stretches [a, b] (metres from its start) that travel
// forward. Belt pieces in a row hand the stretch on, so a line fills and runs empty from the back. Since 0.5.232 the game logic
// takes just as long for the way (LOGI.beltSpeed = FLOW.speed), so what falls off the end is what arrives there.
// ramp: the layer rises / falls over this length at its edges, so an edge glides instead of jumping (0.5.221)
export const FLOW = { speed: 1.2, hold: 1.5, jam: 0.8, ramp: 0.2 };

export const newFlow = () => ({ segs: [], ups: [], mix: {}, mat: null, init: false, ever: false, since: 99, hold: 0, still: 0, lvl: 0, len: 0 });
// how much of the layer lies s metres from the start (0 … 1); stretches may reach past both ends by one ramp
export function weight(st, s) {
  let w = 0;
  for (const g of st.segs) w = Math.max(w, Math.min(1, (g.b - s) / FLOW.ramp, (s - g.a) / FLOW.ramp));
  return Math.max(0, w);
}
export const covered = (st, s) => weight(st, s) > 0;
export const coversEnd = (st) => st.segs.some((g) => g.b >= st.len && g.a < st.len - FLOW.ramp);
const full = (len) => ({ a: -FLOW.ramp, b: len + FLOW.ramp, open: true });

// is anything still on its way further up the line? Then this piece waits for its front, however far back that is.
export function travelling(ups) {
  const todo = ups.map((u) => u.st), seen = new Set();
  while (todo.length && seen.size < 200) { const st = todo.pop(); if (seen.has(st)) continue; seen.add(st); if (st.segs.length) return true; for (const u of st.ups) todo.push(u.st); }
  return false;
}
// colour of the layer: the material that makes up most of what came by lately – bursts of another one do not repaint the piece
export function colourOf(st, load, dt) {
  let any = false; for (const m in load) if (load[m] > 0) any = true;
  if (!any) return st.mat;
  const w = Object.keys(st.mix).length ? Math.min(1, dt / 6) : 1;
  for (const m of new Set([...Object.keys(st.mix), ...Object.keys(load)])) st.mix[m] = (st.mix[m] || 0) * (1 - w) + (load[m] || 0) * w;
  let top = null; for (const m in st.mix) if (!top || st.mix[m] > st.mix[top]) top = m;
  if (!st.mat || st.mix[top] > (st.mix[st.mat] || 0) * 1.4) st.mat = top;
  return st.mat;
}

// Mixed loads (0.5.224): every lump stands for one material, as often as that material makes up the mix.
// Fixed order, so a small change of the shares only turns the few lumps at the borders.
export function mixShares(mix) {
  let tot = 0; for (const m in mix) tot += mix[m];
  const list = Object.keys(mix).filter((m) => mix[m] > tot * 0.04).sort();
  let sum = 0, acc = 0; for (const m of list) sum += mix[m];
  return list.map((m) => [m, (acc += mix[m] / sum)]);
}
export const lumpMaterial = (shares, u) => { for (const [m, top] of shares) if (u < top) return m; return shares.length ? shares[shares.length - 1][0] : null; };

// fill: share of the capacity the logic holds right now · moving: the logic passes it on · stopped: belt without power
// fed: something new came onto the piece just now (what lies on it may still be travelling)
// ups: what feeds this piece – [{ st, direct }], direct = belt straight onto belt (else through a merger, splitter …)
export function flowStep(st, dt, len, fill, moving, stopped, ups = [], fed = fill > 0.001) {
  const has = fill > 0.001;
  st.len = len; st.ever = st.ever || has; st.since = fed ? 0 : st.since + dt;
  if (!st.init) { st.init = true; if (has) { st.segs = [full(len)]; st.lvl = Math.min(1.6, fill); } }
  st.hold = fed ? FLOW.hold : Math.max(0, st.hold - dt);
  st.still = has && !moving ? st.still + dt : 0;
  if (has) st.lvl = st.lvl ? st.lvl + (Math.min(1.6, fill) - st.lvl) * Math.min(1, dt / 2) : Math.min(1.6, fill);
  // jammed or without power: what lies there is shown lying over the whole piece
  if (st.still > FLOW.jam) { st.segs = [full(len)]; return st; }
  if (stopped) return st;
  st.ups = ups;
  let feed = st.hold > 0;
  if (travelling(ups)) {
    // behind a merger or splitter only if material really came this way lately
    // (once the one before has no supply any more, its run-out is simply followed)
    const from = ups.find((u) => u.st.segs.length && coversEnd(u.st) && (u.direct ? st.ever : st.since < 30 && (st.hold > 0 || u.st.hold <= 0)));
    feed = !!from;
    if (from && from.direct) st.lvl = from.st.lvl; // same height as the piece before: no step at the seam
  }
  let open = st.segs.find((g) => g.open);
  if (feed && !open) st.segs.push((open = { a: -FLOW.ramp, b: 0, open: true }));
  else if (!feed && open) open.open = false;
  for (const g of st.segs) { g.b = Math.min(len + FLOW.ramp, g.b + FLOW.speed * dt); if (!g.open) g.a += FLOW.speed * dt; }
  st.segs = st.segs.filter((g) => g.open || (g.a < g.b && g.a < len));
  if (!st.segs.length) st.lvl = 0;
  return st;
}
// height of the layer (share of the full heap)
export const layer = (st) => 0.3 + 0.7 * Math.max(0.35, Math.min(1, st.lvl * 1.3)) + 0.25 * Math.max(0, st.lvl - 1);
