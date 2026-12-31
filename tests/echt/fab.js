// Bauen über die echte Baulogik des Spiels (Builder.update / routeClick / dispatch)
window.F = (() => {
  const d = () => window.__dttc, B = () => d().builder, G = () => d().game, S = () => d().state;
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const ground = (x, z, y = 4.9) => { const r = d().grid.raycast(x, y, z, 0, -1, 0, 400, 0.05); return r ? r.y : d().grid.heightAt(x, z); };
  const aim = (x, z, y) => { const g = y === undefined ? ground(x, z) : y; const n = d().grid.normalAt(x, g, z); return { x, y: g, z, n: y === undefined ? n : [0, 1, 0], dist: 2, t: 2 }; };
  const F = {
    sum, ground, aim,
    rich() { const s = S(); s.money = 1e12; for (const g of ['taschenlampe', 'kuehl1', 'kuehl2', 'grund1']) if (!s.gear.includes(g)) s.gear.push(g); s.items.lok = Math.max(1, s.items.lok || 0); s.known = s.known || {}; s.known.lok = 1; },
    gear(list) { const s = S(); s.gear = s.gear.filter((g) => !/^(band|winde|korb|srx)/.test(g)).concat(list); },
    clear() { const s = S(); let guard = 0; while (s.placed.length && guard++ < 5000) { const p = s.placed[s.placed.length - 1]; if (p.t === 'lok') p.on = false; const r = G().dispatch({ type: 'unplace', index: s.placed.length - 1, auto: true }); if (!r.ok) { s.placed.pop(); const o = B().objs.pop(); if (o) B().despawn(o); } } s.heaps = []; s.srPits = []; B().cancelRoute(); T.frame(2); },
    stock(id, n = 1) { const s = S(); s.items[id] = Math.max(s.items[id] || 0, n); },
    place(id, x, z, o = {}) {
      const b = B(); F.stock(id === 'gleis_kurve' ? 'gleis' : id, 1); b.active = true; b.moving = null; b.select(id); b.rot = 0; const a = o.aim || aim(x, z, o.y), py = o.py ?? a.y;
      const px = a.x - Math.sin(o.yaw || 0) * 2, pz = a.z - Math.cos(o.yaw || 0) * 2;
      b.pickRay = null; b.update(a, o.yaw || 0, px, py, pz);
      if (!b.valid) { const r = { ok: false, reason: b.reason, target: b.target }; b.active = false; return r; }
      const r = G().dispatch({ type: 'place', ...b.target }); b.active = false; b.clearGhost(); return r;
    },
    route(id, A, E, o = {}) {
      const b = B(); b.active = true; b.moving = null; b.select(id); b.cancelRoute(); b.pickRay = null; const a = A.n ? A : aim(A.x, A.z, A.y), e = E.n ? E : aim(E.x, E.z, E.y), yaw = Math.atan2(e.x - a.x, e.z - a.z);
      b.update(a, yaw, a.x, a.y, a.z); const start = { dock: b.routeDock, valid: b.valid, reason: b.reason }; if (b.routeClick() !== 'start') { b.active = false; return { ok: false, at: 'start', reason: b.reason, start }; }
      b.update(e, yaw, e.x, e.y, e.z); const info = { start, dock: b.routeDock, valid: b.valid, reason: b.reason, len: b.routeLen, cost: b.routeCost, slope: b.routeSlope };
      const r = b.valid ? b.routeClick() : null; if (!r || !r.many) { b.cancelRoute(); b.active = false; return { ok: false, at: 'ziel', ...info }; }
      const n0 = S().placed.length, res = G().dispatch({ type: 'placeMany', pieces: r.many, merge: r.merge }); b.routeContinue(r); b.cancelRoute(); b.active = false; b.clearGhost();
      return { ok: res.ok, res, ...info, pieces: S().placed.slice(n0) };
    },
    becher(x, z, top, o = {}) {
      const b = B(); F.stock('becherwerk', 60); b.active = true; b.select('becherwerk'); b.bechFoot = null; b.pickRay = null; const a = o.aim || aim(x, z), yaw = o.yaw || 0;
      b.update(a, yaw, a.x, a.y, a.z - 1); if (!b.valid) { b.active = false; return { ok: false, at: 'fuß', reason: b.reason }; }
      b.bechClick(); b.update(top, yaw, top.x, top.y, top.z); if (!b.valid) { const r = { ok: false, at: 'kopf', reason: b.reason, len: b.bechLen }; b.bechFoot = null; b.active = false; return r; }
      b.bechClick(); const r = G().dispatch({ type: 'place', ...b.target }); b.bechFoot = null; b.active = false; b.clearGhost(); return r;
    },
    raw(p) { p.h = p.h || 0; S().placed.push(p); G().emit({ type: 'placed', p }); return p; },
    power(x, z, n = 1) { const out = []; for (let i = 0; i < n; i++) out.push(F.raw({ t: 'generator', x: x + i * 1.6, y: ground(x + i * 1.6, z), z, yaw: 0, h: 0, fuel: 50 })); return out; },
    run(sec, each) { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { T.frame(1); if (each) each(i / 30); } },
    // Hohlraum graben (Quader aus kleinen Kugeln), direkt im Voxelgitter
    box(x0, x1, y0, y1, z0, z1) { const g = d().grid, r = 0.55; for (let y = y1; y >= y0 + r * 0.6; y -= 0.45) for (let x = x0 + r * 0.7; x <= x1 - r * 0.7 + 1e-6; x += 0.4) for (let z = z0 + r * 0.7; z <= z1 - r * 0.7 + 1e-6; z += 0.4) g.dig(x, y, z, r, 3); F.dirty(); T.frame(3); },
    dirty() { const g = d().grid; d().terrain.markDirty(g.chunksForBox({ i0: 0, i1: g.nx, j0: 0, j1: g.ny, k0: 0, k1: g.nz })); },
    floorAt(x, z, yFrom) { const r = d().grid.raycast(x, yFrom, z, 0, -1, 0, 60, 0.03); return r ? r.y : null; },
    at(x, z, yFrom) { return { x, y: F.floorAt(x, z, yFrom), z, n: [0, 1, 0], dist: 2, t: 2 }; },
  };
  return F;
})();
