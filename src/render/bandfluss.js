// What is SEEN on a belt (0.5.218), only looks, the game logic is untouched: the logic passes material on in bursts and much
// faster than the eye can follow, so a piece flashed full / empty. Here every piece keeps covered stretches [a, b] (metres
// from its start) that travel forward. Belt pieces in a row hand the stretch on, so a line fills and runs empty from the back.
export const FLOW = { speed: 2.2, hold: 2.5, jam: 0.8 };

export const newFlow = () => ({ segs: [], init: false, ever: false, hold: 0, still: 0, lvl: 0, len: 0 });
export const covered = (st, s) => st.segs.some((g) => s >= g.a && s <= g.b && g.b > g.a);
export const coversEnd = (st) => st.segs.some((g) => g.b >= st.len - 0.05 && g.a < st.len - 0.05);

// is anything still on its way further up the line? Then this piece waits for its front, however far back that is.
export function travelling(up) { for (let k = 0; up && k < 200; k++, up = up.up) if (up.segs.length) return true; return false; }

// fill: share of the capacity the logic holds right now · moving: the logic passes it on · stopped: belt without power
// up: the flow state of the belt piece feeding this one (or null)
export function flowStep(st, dt, len, fill, moving, stopped, up) {
  const has = fill > 0.001;
  st.len = len; st.ever = st.ever || has;
  if (!st.init) { st.init = true; if (has) { st.segs = [{ a: 0, b: len, open: true }]; st.lvl = Math.min(1.6, fill); } }
  st.hold = has ? FLOW.hold : Math.max(0, st.hold - dt);
  st.still = has && !moving ? st.still + dt : 0;
  if (has) st.lvl = st.lvl ? st.lvl + (Math.min(1.6, fill) - st.lvl) * Math.min(1, dt / 2) : Math.min(1.6, fill);
  // jammed or without power: what lies there is shown lying over the whole piece
  if (st.still > FLOW.jam) { st.segs = [{ a: 0, b: len, open: true }]; return st; }
  if (stopped) return st;
  st.up = up;
  const feed = travelling(up) ? st.ever && coversEnd(up) : st.hold > 0;
  let open = st.segs.find((g) => g.open);
  if (feed && !open) st.segs.push((open = { a: 0, b: 0, open: true }));
  else if (!feed && open) open.open = false;
  for (const g of st.segs) { g.b = Math.min(len, g.b + FLOW.speed * dt); if (!g.open) g.a += FLOW.speed * dt; }
  st.segs = st.segs.filter((g) => g.open || g.a < g.b);
  if (!st.segs.length) st.lvl = 0;
  return st;
}
// height of the layer (share of the full heap)
export const layer = (st) => 0.3 + 0.7 * Math.max(0.35, Math.min(1, st.lvl * 1.3)) + 0.25 * Math.max(0, st.lvl - 1);
