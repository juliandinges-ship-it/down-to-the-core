() => {
  const D = window.__dttc, S = D.state, G = D.game, g = D.grid, B = D.builder;
  F.clear(); F.colBase = new Set(B.col); window.F.reset = () => { F.clear(); g.pages.clear(); if (g.dirty) g.dirty.clear(); if (g.enc) g.enc.clear(); S.digs = []; S.shafts = []; for (const c of B.col.slice()) if (!F.colBase.has(c) && !(D.input && c.karre)) { const i = B.col.indexOf(c); if (i >= 0) B.col.splice(i, 1); } if (B.railed) B.railed.clear(); S.heaps = []; S.conts = S.conts.filter((c) => c.where !== 'world'); B.syncShafts && B.syncShafts(); F.dirty(); T.frame(1); };
  if (!S.tools.includes('spaten')) S.tools.push('spaten'); S.tool = 'spaten'; if (G.selectTool) G.selectTool('spaten');
  F.digAt = (h, e) => { G.digCooldown = 0; S.stamina = 999; S.carry = {}; for (const c of S.conts) c.load = {}; return G.dispatch({ type: 'dig', x: h.x, y: h.y, z: h.z, px: e[0], py: e[1], pz: e[2] }); };
  F.ray = (e, t, reach) => { const dx = t[0] - e[0], dy = t[1] - e[1], dz = t[2] - e[2], l = Math.hypot(dx, dy, dz); return g.raycast(e[0], e[1], e[2], dx / l, dy / l, dz / l, reach, 0.05); };
  // Fläche unter dem Gerät
  F.under = (p) => { const f = F.GA.footprint(p), pts = []; for (const q of f) { if (q.y0 > p.y + 0.4) continue; if (q.r !== undefined) { for (let a = -q.r; a <= q.r; a += 0.1) for (let b = -q.r; b <= q.r; b += 0.1) if (a * a + b * b <= q.r * q.r) pts.push([q.x + a, q.z + b]); } else for (let a = q.x0; a <= q.x1 + 1e-6; a += 0.15) for (let b = q.z0; b <= q.z1 + 1e-6; b += 0.15) pts.push([q.x + a * q.c + b * q.s, q.z - a * q.s + b * q.c]); } return pts; };
  F.gap = (p, y) => { const pts = F.under(p), yy = y ?? p.y; let n = 0, mx = 0; for (const [x, z] of pts) { const h = g.raycast(x, yy + 0.15, z, 0, -1, 0, 9, 0.03); const d = h ? yy - h.y : 9; if (d > 0.35) n++; mx = Math.max(mx, d); } return { frei: Math.round(100 * n / Math.max(1, pts.length)), max: Math.round(mx * 100) / 100, n: pts.length }; };
  // Dicke des Bodens unter dem Gerät (von oben bis zum ersten Hohlraum)
  F.crust = (p) => { let m = 9; for (const [x, z] of F.under(p)) { let d = 0; while (d < 4 && g.solid(x, p.y - 0.15 - d, z)) d += 0.1; m = Math.min(m, d); } return Math.round(m * 10) / 10; };
  F.campaign = (p, below) => {
    const pts = F.under(p); let ok = 0, no = 0; const why = {}; const y0 = p.y; const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length, R = Math.max(...pts.map((q) => Math.hypot(q[0] - cx, q[1] - cz)));
    if (below) F.box(cx - R - 1, cx + R + 1, y0 - 5.5, y0 - 2.6, cz - R - 1, cz + R + 1);
    for (let round = 0; round < 10; round++) { let did = 0;
      if (below) { for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 25))) { const [x, z] = pts[i], e = [x + 0.2, y0 - 3.7, z]; if (g.solid(...e)) continue; const h = F.ray(e, [x, y0, z], 3); if (!h || h.y > y0 - 0.03) continue; const r = F.digAt(h, e); if (r.ok) { ok++; did++; } else { no++; why[r.reason] = (why[r.reason] || 0) + 1; } } }
      else for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283, px = cx + Math.sin(t) * (R + 0.45), pz = cz + Math.cos(t) * (R + 0.45), fy = F.floorAt(px, pz, y0 + 1.5); if (fy === null) continue;
        for (const eh of [1.62, 1.05]) for (const k of [1.25, 1.0, 0.8, 0.5, 0]) for (const dp of [0.05, 0.5, 1.2]) { const e = [px, fy + eh, pz], h = F.ray(e, [cx + Math.sin(t) * R * k, y0 - dp, cz + Math.cos(t) * R * k], 3); if (!h) continue; if (y0 - h.y > 4) continue; const r = F.digAt(h, e); if (r.ok) { ok++; did++; } else { no++; why[r.reason] = (why[r.reason] || 0) + 1; } } }
      if (!did) break; }
    return { ok, no, why };
  };
}
