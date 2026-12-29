// Cutter head of the tunnel excavator (0.5.327): two drums across the boom, a cast body, welded spirals, pick boxes and round picks with hard metal tips that lead in the direction they turn.
const PI = Math.PI, TAU = PI * 2;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
// round body along z: prof = [[z, r], …], gentle bends smooth
export function latheZ(G, mat, prof, tf, seg = 28) {
  const S = prof.slice(1).map(([z1, r1], k) => { const [z0, r0] = prof[k], l = Math.hypot(z1 - z0, r1 - r0) || 1; return [(z1 - z0) / l, (r0 - r1) / l]; });
  const mix = (a, b) => (!b || a[0] * b[0] + a[1] * b[1] < 0.6 ? a : unit([a[0] + b[0], a[1] + b[1]]));
  S.forEach((n, k) => { const [z0, r0] = prof[k], [z1, r1] = prof[k + 1], n0 = mix(n, S[k - 1]), n1 = mix(n, S[k + 1]);
    for (let i = 0; i < seg; i++) { const A = i / seg * TAU, B = (i + 1) / seg * TAU, P = (r, z, a) => [Math.sin(a) * r, Math.cos(a) * r, z], N = (m, a) => [Math.sin(a) * m[0], Math.cos(a) * m[0], m[1]];
      if (r1 < 1e-5) G.face(mat, [P(r0, z0, A), P(r0, z0, B), P(0, z1, A)], [N(n0, A), N(n0, B), [0, 0, n1[1] || 1]], tf); else if (r0 < 1e-5) G.face(mat, [P(0, z0, A), P(r1, z1, B), P(r1, z1, A)], [[0, 0, n0[1] || -1], N(n1, B), N(n1, A)], tf);
      else G.face(mat, [P(r0, z0, A), P(r0, z0, B), P(r1, z1, B), P(r1, z1, A)], [N(n0, A), N(n0, B), N(n1, B), N(n1, A)], tf); } });
}
// round, tapered bar from a to b
export function tube(G, mat, a, b, ra, rb, tf, seg = 10, cap = true) {
  const d = unit(add(b, a, -1)), u = unit(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), w = cross(d, u), at = (i) => { const q = i / seg * TAU; return add(u.map((v) => v * Math.cos(q)), w, Math.sin(q)); };
  for (let i = 0; i < seg; i++) { const p = at(i), q = at(i + 1); G.face(mat, rb < 1e-5 ? [add(a, p, ra), add(a, q, ra), b] : [add(a, p, ra), add(a, q, ra), add(b, q, rb), add(b, p, rb)], rb < 1e-5 ? [p, q, d] : [p, q, q, p], tf); if (cap && rb > 1e-5) G.face(mat, [add(b, p, rb), add(b, q, rb), b], d, tf); }
}
// four-sided block from p0 to p1, half sizes at both ends; e1, e2 = its two side directions
function block(G, mat, p0, p1, e1, e2, [a0, b0], [a1, b1], tf) {
  const P = (p, a, b, i, j) => add(add(p, e1, a * i), e2, b * j), d = unit(add(p1, p0, -1));
  for (const [i, j, n] of [[1, 0, e1], [-1, 0, e1.map((v) => -v)], [0, 1, e2], [0, -1, e2.map((v) => -v)]]) { const c = (p, a, b, k) => (i ? P(p, a, b, i, k) : P(p, a, b, k, j)); G.face(mat, [c(p0, a0, b0, -1), c(p0, a0, b0, 1), c(p1, a1, b1, 1), c(p1, a1, b1, -1)], n, tf); }
  G.face(mat, [P(p1, a1, b1, -1, -1), P(p1, a1, b1, 1, -1), P(p1, a1, b1, 1, 1), P(p1, a1, b1, -1, 1)], d, tf);
}
// body with spirals and picks along local z; it turns so that the angle a (0 = up, growing towards +x) increases
function studded(G, tf, prof, { spirals, twist, picks, z0, z1, big = 1, ghost }) {
  latheZ(G, 'kopf', prof, tf, ghost ? 14 : 36);
  const at = (z) => { let k = 0; while (k < prof.length - 2 && z > prof[k + 1][0]) k++; const [a, r] = prof[k], [b, s] = prof[k + 1], f = Math.min(1, Math.max(0, (z - a) / (b - a || 1))), l = Math.hypot(b - a, s - r) || 1; return { r: r + (s - r) * f, n: [(b - a) / l, (r - s) / l] }; };
  const frame = (a, z) => { const q = at(z), o = [Math.sin(a) * q.n[0], Math.cos(a) * q.n[0], q.n[1]]; return { p: [Math.sin(a) * q.r, Math.cos(a) * q.r, z], o, t: [Math.cos(a), -Math.sin(a), 0], b: cross(o, [Math.cos(a), -Math.sin(a), 0]) }; };
  for (let s = 0; s < spirals; s++) {
    const way = (f) => frame(s / spirals * TAU + f * twist, z0 + (z1 - z0) * f), n = ghost ? 8 : 30;
    // welded spiral: a ridge with sloping sides
    for (let i = 0; i < n; i++) { const A = way(i / n), B = way((i + 1) / n), c = (F, w, h) => add(add(F.p, F.b, w), F.o, h), W = 0.03 * big, w = 0.017 * big, h = 0.027 * big;
      G.face('kopfHell', [c(A, -w, h), c(B, -w, h), c(B, w, h), c(A, w, h)], [A.o, B.o, B.o, A.o], tf); for (const e of [-1, 1]) G.face('kopf', [c(A, e * W, -0.006), c(B, e * W, -0.006), c(B, e * w, h), c(A, e * w, h)], unit(add(A.o.map((v) => v * 0.45), A.b, e)), tf); }
    for (let i = 0; i < picks; i++) { // pick box on the spiral, the pick leans forward by some 45°
      const F = way((i + 0.35) / picks), d = unit(add(F.o.map((v) => v * 0.78), F.t, 0.66)), up = unit(cross(F.b, d)), foot = add(F.p, F.o, 0.012 * big);
      block(G, 'kopfBox', add(foot, d, -0.02 * big), add(foot, d, 0.05 * big), F.b, up, [0.031 * big, 0.036 * big], [0.022 * big, 0.024 * big], tf); if (ghost) continue;
      const q = (k) => add(foot, d, k * big); tube(G, 'kopf', q(0.048), q(0.056), 0.023 * big, 0.023 * big, tf, 10); tube(G, 'meissel', q(0.054), q(0.092), 0.0185 * big, 0.0095 * big, tf, 10, false); tube(G, 'spitze', q(0.092), q(0.116), 0.0095 * big, 0, tf, 8);
    }
    if (!ghost) for (let i = 0; i < 4; i++) { const F = frame((s + 0.5) / spirals * TAU + (i + 0.5) / 4 * twist, z0 + (z1 - z0) * (i + 0.5) / 4); tube(G, 'messing', add(F.p, F.o, -0.01), add(F.p, F.o, 0.014), 0.012, 0.009, tf, 8); } // water jets
  }
}
// two drums across the boom; they roll from the top down the face (head.rotation.x grows)
export function buildDrums(G, ghost) { for (const s of [-1, 1]) studded(G, (q, k) => [s * (q[2] + (k ? 0.235 : 0)), q[1], q[0]], [[-0.165, 0.0], [-0.165, 0.13], [-0.15, 0.17], [-0.09, 0.215], [0, 0.225], [0.08, 0.2], [0.14, 0.15], [0.175, 0.085], [0.185, 0.0]], { spirals: 3, twist: 3.1 , picks: 8, z0: -0.13, z1: 0.15, ghost });
}
