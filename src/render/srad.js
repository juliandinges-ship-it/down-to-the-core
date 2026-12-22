// Schaufelradbagger (0.5.130), 3D-Modell. Ursprung = Boden unter der Drehmitte, +z = Arbeitsrichtung.
import { buildBelt } from './belt.js';
import { bucketRun } from './becher.js';
import { TURM, BucketLoad, Trail, filledHeights } from './turmlast.js';
import { pbr } from './materials.js';
import { wear } from './wear.js';
import { shadowGen } from './geo.js';
import { SRAD, sliceH, OUT2, planOf, poseOf, sradDark, floorY, fieldLoop, toWorld } from '../game/srad.js';
// Knoten: base (Raupen) · sup (Oberwagen, dreht) · boom (Radausleger) · wheel · disc/arm (Abwurfausleger)
// Feinteile (Geländer, Schrauben, Rollen …) liegen in eigenen Meshes und können ab einer Entfernung ausgeblendet werden (fine).
export const SPECS = {
  srad_a: { key: 'A', no: '45', L: 5.6, D: 4.2, n: 10, bw: 0.62, th: 1.0, tl: 4.4, tw: 0.8, gap: 1.35, deckW: 3.1, deckL: 4.8, mast: 0, cb: 1.5, dl: 4.55, hs: 0.62, mh: 1.2 },
  srad_b: { key: 'B', no: '100', L: 8.6, D: 5.7, n: 12, bw: 0.8, th: 1.25, tl: 5.8, tw: 1.0, gap: 1.75, deckW: 3.8, deckL: 5.8, mast: 4.6, cb: 3.1, dl: 7.2, hs: 0.8, mh: 1.85 },
};
// height of the cable mast on the machine: the cable comes in from above (game/kabel.js)
export const AIR = { srad_a: 6.0, srad_b: 10.8 };
const PED = 0.45; // Drehsockel: darunter läuft der Abwurfausleger durch
// Farben liegen als Vertexfarben im Netz: wenige gemeinsame Materialien (lack, eisen, blank, glow) statt vieler -> wenig Zeichenaufrufe
export const FAM = { paint: ['lack', '#e0a21a'], wheelPaint: ['lack', '#9c2f1f'], grey: ['lack', '#b9bcb8'], motor: ['lack', '#3d6073'], rail: ['lack', '#e3c12c'], concrete: ['lack', '#a09c93'],
  frame: ['eisen', '#34383b'], dark: ['eisen', '#2c2f32'], track: ['eisen', '#5a544d'], black: ['eisen', '#141516'], bucket: ['eisen', '#8b7c69'], rust: ['eisen', '#6a4632'], belt: ['eisen', '#2b2c2d'], cable: ['eisen', '#17181a'], glass: ['eisen', '#20313a'],
  brick: ['ziegel', '#ffffff'], fire: ['glow', '#ffffff'], steel: ['blank', '#8d9297'], bucketEdge: ['blank', '#a39c92'], rope: ['blank', '#4a4d50'], chrome: ['blank', '#e4e8ea'], lamp: ['glow', '#fff6dc'], lampRed: ['glow', '#ff3a26'], amber: ['glow', '#ff9a20'], screen: ['glow', '#2c8a96'] };
// Kettenglied nach d Metern Umlauf (unten nach vorn): Höhe, Lage in Fahrtrichtung, Winkel. hl = halber Radabstand, th = Höhe der Kette
export const trackLen = (hl, th) => 4 * hl + Math.PI * th;
export function trackAt(d, hl, th) {
  const PI = Math.PI, per = trackLen(hl, th), r = th / 2, q = r - 0.045; let s = ((d % per) + per) % per, y, z, a;
  if (s < 2 * hl) { z = -hl + s; y = 0.045; a = 0; } else if ((s -= 2 * hl) < PI * r) { a = s / r; z = hl + Math.sin(a) * q; y = r - Math.cos(a) * q; }
  else if ((s -= PI * r) < 2 * hl) { z = hl - s; y = th - 0.045 - Math.sin(s / (2 * hl) * PI * 3) ** 2 * 0.03; a = PI; } else { s -= 2 * hl; a = PI + s / r; z = -hl + Math.sin(a) * q; y = r - Math.cos(a) * q; }
  return [y, z, a];
}
function buildSRB(scene, t0, M) {
  const S = SPECS[t0], color = null, shadow = shadowGen();
  const tint = (m, mat) => { const c = B3.Color3.FromHexString(mat === 'paint' && color ? color : FAM[mat][1]).toLinearSpace(), n = m.getTotalVertices(), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[4 * i] = c.r; a[4 * i + 1] = c.g; a[4 * i + 2] = c.b; a[4 * i + 3] = 1; } m.setVerticesData('color', a); };
  const B3 = BABYLON, V = (x, y, z) => new B3.Vector3(x, y, z), MB = B3.MeshBuilder, PI = Math.PI;
  const node = (n, par, x, y, z) => { const t = new B3.TransformNode(n, scene); t.parent = par; t.position.set(x, y, z); return t; };
  const root = new B3.TransformNode('srb', scene), lists = new Map(); let fine = false, tris = 0, dc = 0;
  const add = (nd, mat, m) => { if (FAM[mat]) { tint(m, mat); mat = FAM[mat][0]; } m.material = M[mat]; if (!lists.has(nd)) lists.set(nd, {}); const L = lists.get(nd), k = mat + (fine ? '|f' : ''); (L[k] = L[k] || []).push(m); return m; };
  const F = (fn) => { const o = fine; fine = true; fn(); fine = o; };
  const put = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
  // Netz aus Dreiecksliste mit harten Kanten; n = Außenrichtung je Fläche
  const poly = (faces) => { const p = [], no = [], uv = [], id = [];
    for (const [pts, n, edge] of faces) { const b = p.length / 3, UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
      pts.forEach((q, i) => { p.push(...q); no.push(...n); uv.push(...(edge ? [0.5, 0.5] : UV[i % 4])); });
      for (let i = 1; i < pts.length - 1; i++) { const a = pts[0], c = pts[i], d = pts[i + 1], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        const t = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; id.push(b, ...(t > 0 ? [b + i + 1, b + i] : [b + i, b + i + 1])); } }
    const m = new B3.Mesh('p', scene), vd = new B3.VertexData(); Object.assign(vd, { positions: p, normals: no, uvs: uv, indices: id }); vd.applyToMesh(m); return m; };
  // Quader mit gebrochenen Kanten
  const cbox = (w, h, d, c) => { const H = [w / 2, h / 2, d / 2], f = []; c = Math.min(c, H[0] * 0.6, H[1] * 0.6, H[2] * 0.6);
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3;
      for (const s of [-1, 1]) { const q = (x, y) => { const v = [0, 0, 0]; v[a] = s * H[a]; v[b] = x * (H[b] - c); v[e] = y * (H[e] - c); return v; }, n = [0, 0, 0]; n[a] = s; f.push([[q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], n]); }
      for (const s of [-1, 1]) for (const r of [-1, 1]) { const q = (k, z) => { const v = [0, 0, 0]; v[b] = s * (H[b] - (k ? c : 0)); v[e] = r * (H[e] - (k ? 0 : c)); v[a] = z * (H[a] - c); return v; }, n = [0, 0, 0]; n[b] = s * 0.7071; n[e] = r * 0.7071; f.push([[q(0, -1), q(1, -1), q(1, 1), q(0, 1)], n, 1]); } }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const g = (i) => [x * (H[0] - (i === 0 ? 0 : c)), y * (H[1] - (i === 1 ? 0 : c)), z * (H[2] - (i === 2 ? 0 : c))]; f.push([[g(0), g(1), g(2)], [x * 0.577, y * 0.577, z * 0.577], 1]); }
    return poly(f); };
  const box = (nd, mat, w, h, d, x, y, z, rx, ry, rz) => add(nd, mat, put(MB.CreateBox('b', { width: w, height: h, depth: d }, scene), x, y, z, rx, ry, rz));
  const rb = (nd, mat, w, h, d, x, y, z, rx, ry, rz, c = 0.035) => add(nd, mat, put(cbox(w, h, d, c), x, y, z, rx, ry, rz));
  const cyl = (nd, mat, dt, db, h, x, y, z, rx = 0, ry = 0, rz = 0, t = 20) => add(nd, mat, put(MB.CreateCylinder('c', { diameterTop: dt, diameterBottom: db, height: h, tessellation: t }, scene), x, y, z, rx, ry, rz));
  const cx = (nd, mat, d, h, x, y, z, t = 18) => cyl(nd, mat, d, d, h, x, y, z, 0, 0, PI / 2, t); // Zylinder quer (Achse x)
  // Drehkörper um x aus [Abstand, Radius]
  const lathe = (nd, mat, prof, x, y, z, t = 40) => { const m = MB.CreateLathe('l', { shape: prof.map(([a, r]) => V(r, -a, 0)), tessellation: t, sideOrientation: B3.Mesh.DOUBLESIDE }, scene); m.convertToFlatShadedMesh(); return add(nd, mat, put(m, x, y, z, 0, 0, PI / 2)); };
  const ringX = (nd, mat, r1, r2, w, x, y = 0, z = 0, t = 40) => lathe(nd, mat, [[-w / 2, r1], [-w / 2, r2], [w / 2, r2], [w / 2, r1], [-w / 2, r1]], x, y, z, t);
  const look = (d) => { const u = Math.abs(d.y) > 0.95 ? V(0, 0, 1) : V(0, 1, 0), k = B3.Vector3.Dot(u, d); return B3.Quaternion.FromLookDirectionLH(d, u.subtract(d.scale(k)).normalize()); };
  const bar = (nd, mat, a, b, w, h = w, kind = 0) => { const A = V(...a), E = V(...b), d = E.subtract(A), l = Math.hypot(d.x, d.y, d.z); d.normalize(); // kind 0 Vierkant, 1 rund, 2 mit gebrochenen Kanten
    const m = kind === 1 ? MB.CreateCylinder('r', { diameter: w, height: l, tessellation: 8 }, scene) : kind === 2 ? cbox(w, h, l, 0.03) : MB.CreateBox('s', { width: w, height: h, depth: l }, scene);
    m.position = A.add(E).scale(0.5); m.rotationQuaternion = look(d); if (kind === 1) m.rotationQuaternion = m.rotationQuaternion.multiply(B3.Quaternion.RotationAxis(V(1, 0, 0), PI / 2)); return add(nd, mat, m); };
  const tube = (nd, mat, pts, r, t = 8) => { const c = pts.length > 2 ? B3.Curve3.CreateCatmullRomSpline(pts.map((p) => V(...p)), 6).getPoints() : pts.map((p) => V(...p)); return add(nd, mat, MB.CreateTube('t', { path: c, radius: r, tessellation: t, cap: 3 }, scene)); };
  const quad = (nd, mat, w, h, x, y, z, rx, ry, rz, uS = 1, vS = 1) => { const m = MB.CreatePlane('q', { width: w, height: h }, scene), uv = m.getVerticesData('uv'); for (let i = 0; i < uv.length; i += 2) { uv[i] *= uS; uv[i + 1] *= vS; } m.setVerticesData('uv', uv); return add(nd, mat, put(m, x, y, z, rx, ry, rz)); };
  const haz = (nd, w, h, x, y, z, rx = 0, ry = 0, rz = 0) => quad(nd, 'hazard', w, h, x, y, z, rx, ry, rz, w / h / 2, 1);
  // Gitterrost-Laufsteg (Rost + Randprofil)
  const grate = (nd, w, l, x, y, z, rx = 0) => { quad(nd, 'grate', w, l, x, y, z, PI / 2 + rx, 0, 0, w / 0.3, l / 0.3); for (const s of [-1, 1]) box(nd, 'dark', 0.05, 0.11, l, x + s * w / 2, y - 0.02, z, rx); };
  const bolts = (nd, n, r, x, y, z, s = 0.05, d = 0.04) => F(() => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; cx(nd, 'steel', s, d, x, y + Math.sin(a) * r, z + Math.cos(a) * r, 6); } });
  // gusset plate: trapezoid with cut corners instead of a plain square sheet, a visible thickness of 22 mm
  const gusset = (x, y, z, t, q) => { const P = [[-1.25, -0.5], [1.25, -0.5], [1.25, 0.35], [0.62, 1.3], [-0.62, 1.3], [-1.25, 0.35]].map(([u, v]) => [z + u * t, y + q * v * t]), h = 0.011, f = []; for (const s of [-1, 1]) f.push([P.map(([a, b]) => [x + s * h, b, a]), [s, 0, 0]]);
    P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % 6], l = Math.hypot(c - a, d - b) || 1, n = [(d - b) / l, -(c - a) / l], o = ((a + c) / 2 - z) * n[0] + ((b + d) / 2 - (y + q * 0.4 * t)) * n[1] > 0 ? 1 : -1; f.push([[[x - h, b, a], [x + h, b, a], [x + h, d, c], [x - h, d, c]], [0, o * n[1], o * n[0]], 1]); }); return poly(f); };
  const truss = (nd, mat, z0, z1, w0, h0, w1, h1, t, n, y0 = 0, round = true) => {
    const at = (f, sx, sy) => [sx * (w0 + (w1 - w0) * f) / 2, y0 + sy * (h0 + (h1 - h0) * f), z0 + (z1 - z0) * f];
    for (const sx of [-1, 1]) for (const sy of [0, 1]) bar(nd, mat, at(0, sx, sy), at(1, sx, sy), t, t, 2);
    for (let i = 0; i <= n; i++) { const f = i / n;
      for (const sx of [-1, 1]) { bar(nd, mat, at(f, sx, 0), at(f, sx, 1), t * 0.6, t * 0.6, round ? 1 : 0); if (i < n) bar(nd, mat, at(f, sx, i % 2), at((i + 1) / n, sx, 1 - i % 2), t * 0.58, t * 0.58, round ? 1 : 0);
        F(() => { for (const sy of [0, 1]) { const p = at(f, sx, sy), q = sy ? -1 : 1, X = p[0] + sx * t * 0.5; add(nd, mat, gusset(X + sx * 0.012, p[1], p[2], t, q)); box(nd, 'steel', 0.012, 0.012, t * 2.3, X + sx * 0.014, p[1] - q * t * 0.46, p[2]); for (const [u, v] of [[-0.75, 0.1], [0.75, 0.1], [-0.36, 0.95], [0.36, 0.95]]) cx(nd, 'steel', 0.03, 0.026, X + sx * 0.032, p[1] + q * t * v, p[2] + u * t, 6); } }); }
      bar(nd, mat, at(f, -1, 0), at(f, 1, 0), t * 0.6); if (i < n) F(() => bar(nd, mat, at(f, i % 2 ? -1 : 1, 0), at((i + 1) / n, i % 2 ? 1 : -1, 0), t * 0.4)); } };
  const rail = (nd, pts, h = 1.05) => F(() => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.15));
    for (const k of [0.5, 1]) bar(nd, 'rail', [a[0], a[1] + h * k, a[2]], [b[0], b[1] + h * k, b[2]], 0.045, 0.045, 1);
    bar(nd, 'rail', [a[0], a[1] + 0.07, a[2]], [b[0], b[1] + 0.07, b[2]], 0.015, 0.13);
    for (let j = 0; j <= n; j++) { const f = j / n, p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * f); bar(nd, 'rail', p, [p[0], p[1] + h, p[2]], 0.045, 0.045, 1); } } });
  const ladder = (nd, a, b, w = 0.4) => F(() => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(l / 0.28); for (const s of [-1, 1]) bar(nd, 'rail', [a[0] + s * w / 2, a[1], a[2]], [b[0] + s * w / 2, b[1], b[2]], 0.04, 0.06); for (let i = 1; i < n; i++) { const p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * i / n); bar(nd, 'rail', [p[0] - w / 2, p[1], p[2]], [p[0] + w / 2, p[1], p[2]], 0.03, 0.03, 1); } });
  const beams = [], lampBox = (nd, x, y, z, rx = 0.25, s = 1) => { beams.push({ nd, x, y, z, rx, s }); rb(nd, 'dark', 0.26 * s, 0.2 * s, 0.14 * s, x, y, z, rx); box(nd, 'lamp', 0.21 * s, 0.15 * s, 0.02, x, y - Math.sin(rx) * 0.08 * s, z + Math.cos(rx) * 0.075 * s, rx); F(() => bar(nd, 'dark', [x, y - 0.22 * s, z - 0.03], [x, y, z - 0.03], 0.04)); };
  // Muldenband: drei Gurtstreifen, Tragrollen, Untergurt, Trommeln (entlang z)
  const belt = (nd, w, z0, z1, y) => { const l = z1 - z0, c = (z0 + z1) / 2, wm = w * 0.46, ws = w * 0.31, a = 0.42; box(nd, 'belt', wm, 0.025, l, 0, y, c);
    for (const s of [-1, 1]) box(nd, 'belt', ws, 0.025, l, s * (wm / 2 + Math.cos(a) * ws / 2 - 0.005), y + Math.sin(a) * ws / 2, c, 0, 0, s * a);
    box(nd, 'belt', w * 0.92, 0.02, l, 0, y - 0.3, c); for (const z of [z0, z1]) cx(nd, 'steel', 0.3, w + 0.06, 0, y - 0.15, z, 18);
    F(() => { const n = Math.round(l / 0.9); for (let i = 0; i <= n; i++) { const z = z0 + 0.25 + i / n * (l - 0.5); cx(nd, 'steel', 0.09, wm, 0, y - 0.065, z, 10); for (const s of [-1, 1]) cyl(nd, 'steel', 0.09, 0.09, ws, s * (wm / 2 + Math.cos(a) * ws / 2 + 0.01), y + Math.sin(a) * ws / 2 - 0.065, z, 0, 0, PI / 2 + s * a, 10); box(nd, 'dark', w + 0.12, 0.05, 0.07, 0, y - 0.15, z); } }); };
  let BEACON = null, SEAT = null;
  const { th, tl, tw, gap, deckW: dW, deckL: dL, hs, L, D, mh } = S, big = S.key === 'B';

  // ===== Raupenfahrwerk =====
  const base = node('base', root, 0, 0, 0);
  const TRK = { wheels: [], rolls: [], xs: [], n: 0, pl: 0, at: null, nodes: [] };
  for (const sx of [-1, 1]) {
    const x = sx * gap, r = th / 2, hl = tl / 2 - r, o = sx * tw / 2;
    rb(base, 'frame', tw * 0.5, th * 0.42, tl - th * 1.15, x, r * 1.02, 0);
    rb(base, 'paint', 0.06, th * 0.34, tl - th * 1.5, x + o * 0.62, r * 1.08, 0); // Seitenplatte
    F(() => { for (let i = -2; i <= 2; i++) { cx(base, 'dark', th * 0.17, 0.02, x + o * 0.62 + sx * 0.035, r * 1.08, i * tl * 0.115, 14); } });
    for (const [z, drv] of [[-hl, 1], [hl, 0]]) { TRK.wheels.push([sx, x, r, z]); // Antriebsrad / Umlenkrad (drehen sich beim Fahren, Vorlage siehe unten)
      if (drv) cyl(base, 'paint', th * 0.5, th * 0.5, tw * 0.5, x - sx * tw * 0.55, r * 1.05, z, 0, 0, PI / 2, 20); }
    const nr = Math.round((tl - th) / (th * 0.5)); for (let i = 0; i < nr; i++) { const z = -hl + (i + 0.5) / nr * 2 * hl; TRK.rolls.push([sx, x, th * 0.25, z]); F(() => { rb(base, 'frame', 0.05, th * 0.26, th * 0.12, x + sx * tw * 0.27, th * 0.4, z); }); }
    for (const z of [-hl * 0.4, hl * 0.4]) cx(base, 'steel', th * 0.15, tw * 0.5, x, th * 0.83, z, 12);
    const per = 4 * hl + PI * th, pn = Math.round(per / 0.27), pl = per / pn;
    TRK.at = (d) => trackAt(d, hl, th); TRK.n = pn; TRK.pl = pl; TRK.xs.push(x);
    rb(base, 'paint', tw * 0.72, 0.05, tl * 0.5, x, th + 0.1, 0); haz(base, tl * 0.5, 0.14, x + sx * (tw * 0.36 + 0.008), th + 0.03, 0, 0, -sx * PI / 2);
    rb(base, 'paint', 0.05, 0.16, tl * 0.5, x + sx * tw * 0.36 - sx * 0.02, th + 0.03, 0);
    for (const z of [-tl * 0.2, tl * 0.2]) rb(base, 'frame', tw * 0.4, 0.3, 0.12, x, th * 0.86, z);
  }
  { // Vorlagen: ein Kettenglied, ein Rad, eine Laufrolle (je einmal im Netz, gezeichnet als Thin Instances)
    const g = node('trkLink', base, 0, 0, 0), w = node('trkWheel', base, 0, 0, 0), o = node('trkRoll', base, 0, 0, 0); TRK.nodes = [g, w, o];
    rb(g, 'track', tw, 0.055, TRK.pl * 0.93, 0, 0, 0, 0, 0, 0, 0.015); box(g, 'track', tw * 0.98, 0.06, 0.04, 0, -0.04, 0); box(g, 'track', tw * 0.16, 0.08, TRK.pl * 0.6, 0, 0.05, 0);
    lathe(w, 'steel', [[-tw * 0.3, th * 0.12], [-tw * 0.3, th * 0.38], [-tw * 0.1, th * 0.38], [-tw * 0.08, th * 0.43], [tw * 0.08, th * 0.43], [tw * 0.1, th * 0.38], [tw * 0.3, th * 0.38], [tw * 0.3, th * 0.12]], 0, 0, 0, 24);
    cyl(w, 'paint', th * 0.3, th * 0.36, tw * 0.16, tw * 0.36, 0, 0, 0, 0, -PI / 2, 20); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; cx(w, 'steel', 0.05, 0.04, tw * 0.45, Math.sin(a) * th * 0.12, Math.cos(a) * th * 0.12, 6); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; cx(w, 'black', th * 0.13, 0.012, tw * 0.3, Math.sin(a) * th * 0.275, Math.cos(a) * th * 0.275, 16); bar(w, 'paint', [tw * 0.31, Math.sin(a + 0.63) * th * 0.16, Math.cos(a + 0.63) * th * 0.16], [tw * 0.31, Math.sin(a + 0.63) * th * 0.36, Math.cos(a + 0.63) * th * 0.36], 0.03, 0.05); }
    cx(o, 'steel', th * 0.36, tw * 0.5, 0, 0, 0, 16); cx(o, 'frame', th * 0.16, 0.07, tw * 0.28, 0, 0, 10); for (let i = 0; i < 4; i++) { const a = i * PI / 2; cx(o, 'black', 0.06, 0.012, tw * 0.25, Math.sin(a) * th * 0.12, Math.cos(a) * th * 0.12, 10); } }
  for (const z of [-tl * 0.17, tl * 0.17]) rb(base, 'paint', gap * 2, th * 0.4, tl * 0.13, 0, th * 0.82, z, 0, 0, 0, 0.05);
  rb(base, 'paint', dW * 0.66, th * 0.5, tl * 0.44, 0, th * 0.9, 0, 0, 0, 0, 0.06);
  const yT = th * 1.2 + 0.18;
  cyl(base, 'paint', dW * 0.7, dW * 0.62, 0.22, 0, yT - 0.24, 0, 0, 0, 0, 40); cyl(base, 'steel', dW * 0.66, dW * 0.66, 0.14, 0, yT + PED + 0.08, 0, 0, 0, 0, 56);
  F(() => { const n = big ? 78 : 64; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = dW * 0.335; box(base, 'steel', 0.06, 0.12, 0.05, Math.sin(a) * q, yT + PED + 0.08, Math.cos(a) * q, 0, a); } }); // Zahnkranz
  cyl(base, 'paint', dW * 0.5, dW * 0.56, PED + 0.1, 0, yT + PED / 2, 0, 0, 0, 0, 32); bolts(base, 0, 1, 0, 0, 0);
  // Kabeltrommel (Stromanschluss) hinten am Fahrwerk
  { const r = th * 0.62, z = -tl * 0.5 - r * 0.35, y = th * 1.12, w = gap * 0.8, x = gap * 0.55; for (const s of [-1, 1]) { ringX(base, 'paint', r * 0.8, r, 0.05, x + s * w / 2, y, z, 28); for (let i = 0; i < 3; i++) box(base, 'paint', 0.04, r * 1.7, 0.08, x + s * w / 2, y, z, i * PI / 3); bar(base, 'frame', [x + s * (w / 2 + 0.07), th * 0.9, -tl * 0.24], [x + s * (w / 2 + 0.07), y, z], 0.08, 0.14); }
    for (let i = 0; i < 9; i++) ringX(base, 'cable', r * 0.3, r * 0.72, w / 10, x + (i - 4) * w / 9.4, y, z, 22); }

  ladder(base, [-gap * 0.45, 0.35, -tl * 0.3], [-gap * 0.45, yT + 0.1, -dW * 0.3], 0.45);
  // Planierschilde vorn und hinten: sie räumen die Rampe frei
  for (const s of [-1, 1]) { const z = s * (tl / 2 + (big ? 1.15 : 0.95)), w = gap * 2 + tw + 0.3; rb(base, 'paint', w, th * 0.5, 0.08, 0, th * 0.34, z, s * 0.18); rb(base, 'bucketEdge', w, 0.12, 0.05, 0, 0.1, z - s * 0.03, s * 0.35); F(() => { for (let i = -2; i <= 2; i++) box(base, 'paint', 0.06, th * 0.46, 0.12, i * w * 0.22, th * 0.34, z - s * 0.08, s * 0.18); }); for (const x of [-1, 1]) bar(base, 'frame', [x * gap * 0.5, th * 0.7, s * tl * 0.2], [x * gap * 0.62, th * 0.34, z - s * 0.08], 0.14, 0.18, 2); haz(base, w, 0.1, 0, th * 0.6, z + s * (0.05 - 0.04), s * 0.18, s > 0 ? Math.PI : 0); }

  // ===== Oberwagen =====
  const sup = node('sup', root, 0, yT + 0.18 + PED, 0), dz = -dL * 0.08, yD = hs * 0.5 + 0.06, hx = dW / 2 + 0.5, zr = -dL * 0.58, zf = dL * 0.42;
  { // cable mast on the turning axis: whichever way the machine swings, the cable stays in place
    const top = AIR[t0] - (yT + 0.18 + PED), len = top - yD; cyl(sup, 'frame', 0.13, 0.22, len, 0, yD + len / 2, 0, 0, 0, 0, 10); cyl(sup, 'steel', 0.3, 0.3, 0.12, 0, top, 0, 0, 0, 0, 16); cyl(sup, 'lampRed', 0.1, 0.1, 0.1, 0, top + 0.12, 0, 0, 0, 0, 10); }
  for (const s of [-1, 1]) { rb(sup, 'paint', dW * 0.16, hs * 0.55, dL, s * dW * 0.36, hs * 0.24, dz, 0, 0, 0, 0.05); F(() => { for (let i = 0; i < 7; i++) box(sup, 'paint', 0.06, hs * 0.5, 0.035, s * (dW * 0.44 + 0.025), hs * 0.24, zr + 0.4 + i * (dL - 0.8) / 6); }); }
  for (const z of [zf - 0.2, 0, zr + 0.2]) rb(sup, 'paint', dW * 0.7, hs * 0.46, 0.3, 0, hs * 0.24, z);
  box(sup, 'frame', dW, 0.05, dL, 0, yD - 0.035, dz);
  for (const s of [-1, 1]) { grate(sup, 0.52, dL + 0.1, s * (dW / 2 + 0.26), yD, dz); F(() => { for (let i = 0; i < 5; i++) bar(sup, 'frame', [s * dW * 0.44, hs * 0.08, zr + 0.3 + i * (dL - 0.6) / 4], [s * (dW / 2 + 0.48), yD - 0.06, zr + 0.3 + i * (dL - 0.6) / 4], 0.06); }); haz(sup, dL, 0.12, s * (hx + 0.035), yD - 0.02, dz, 0, -s * PI / 2); }
  // Aufstieg: Öffnung hinten rechts im Geländer, Schiebeleiter mit Rückenschutz (sitzt weiter außen als die Raupen)
  { const z0 = zr + 0.12, z1 = zr + 0.78, zc = (z0 + z1) / 2, x = hx + 0.1, y0 = -(yT + 0.18 + PED) + 0.35, y1 = yD + 1.15, w = 0.26;
    rail(sup, [[hx, yD, zf], [hx, yD, z1]]); rail(sup, [[hx, yD, zr], [hx - 0.52, yD, zr]]); rail(sup, [[hx, yD, zr], [hx, yD, z0]]);
    for (const e of [-1, 1]) { rb(sup, 'rail', 0.07, y1 - y0, 0.05, x, (y0 + y1) / 2, zc + e * w, 0, 0, 0, 0.01); bar(sup, 'rail', [x, y1 - 0.02, zc + e * w], [hx - 0.06, y1 - 0.02, zc + e * w], 0.045, 0.045, 1); for (const y of [yD - 0.06, yD - 0.42]) rb(sup, 'frame', 0.16, 0.07, 0.07, hx + 0.04, y, zc + e * w, 0, 0, 0, 0.01); }
    const n = Math.round((yD - y0) / 0.28); for (let i = 0; i <= n; i++) bar(sup, 'steel', [x, y0 + 0.1 + i * (yD - y0 - 0.1) / n, zc - w], [x, y0 + 0.1 + i * (yD - y0 - 0.1) / n, zc + w], 0.032, 0.032, 1);
    haz(sup, 2 * w + 0.06, 0.1, x + 0.042, y0 + 0.2, zc, 0, -PI / 2);
    const yc = y0 + 1.5, m = Math.max(2, Math.round((y1 - yc) / 0.6)); for (let i = 0; i <= m; i++) { const y = yc + (y1 - yc) * i / m, P = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; P.push([x + Math.sin(a) * 0.6, y, zc - Math.cos(a) * 0.34]); } for (let k = 0; k < 8; k++) bar(sup, 'rail', P[k], P[k + 1], 0.012, 0.05); }
    for (const k of [2, 4, 6]) { const a = k / 8 * PI; bar(sup, 'rail', [x + Math.sin(a) * 0.6, yc, zc - Math.cos(a) * 0.34], [x + Math.sin(a) * 0.6, y1, zc - Math.cos(a) * 0.34], 0.035, 0.012); }
    box(sup, 'dark', 0.2, 0.05, z1 - z0, hx + 0.03, yD - 0.02, zc); } rail(sup, [[-hx, yD, zf - (big ? 0 : 1.5)], [-hx, yD, zr]]);
  // Maschinenhäuser
  const mw = dW * 0.32, ml = dL * 0.52, mz = -dL * 0.29;
  for (const sx of [-1, 1]) { const x = sx * (dW / 2 - mw / 2), f = x + sx * mw / 2, yb = yD + 0.06;
    rb(sup, 'paint', mw, mh, ml, x, yb + mh / 2, mz, 0, 0, 0, 0.06); rb(sup, 'frame', mw + 0.06, 0.14, ml + 0.06, x, yb + 0.05, mz); rb(sup, 'grey', mw + 0.16, 0.09, ml + 0.18, x, yb + mh + 0.03, mz);
    const nP = big ? 4 : 3; // Felder: Lüftung, Tür, Lüftung, Klappe
    for (let i = 0; i < nP; i++) { const z = mz - ml / 2 + (i + 0.5) * ml / nP, pw = ml / nP * 0.78, door = i === 1; if (i >= 2) { if (i === 2) { const zz = big ? z + ml / nP / 2 : z; quad(sup, 'sign', big ? 1.4 : 0.78, big ? 0.47 : 0.26, f + sx * 0.012, yb + mh * 0.7, zz, 0, -sx * PI / 2); } continue; }
      F(() => { for (const e of [-1, 1]) box(sup, 'paint', 0.03, mh * 0.8, 0.045, f + sx * 0.015, yb + mh * 0.52, z + e * ml / nP * 0.48); });
      if (door) { rb(sup, 'grey', 0.05, mh * 0.78, pw * 0.82, f + sx * 0.012, yb + mh * 0.5, z, 0, 0, 0, 0.015); F(() => { box(sup, 'steel', 0.05, 0.035, 0.16, f + sx * 0.06, yb + mh * 0.5, z + pw * 0.28); for (const k of [0.22, 0.78]) box(sup, 'dark', 0.04, 0.12, 0.05, f + sx * 0.04, yb + mh * k, z - pw * 0.4); box(sup, 'glass', 0.02, mh * 0.16, pw * 0.4, f + sx * 0.04, yb + mh * 0.74, z); }); }
      else { const h = mh * 0.42; box(sup, 'black', 0.02, h, pw * 0.84, f + sx * 0.004, yb + mh * 0.62, z); F(() => { const k = Math.round(h / 0.075); for (let j = 0; j < k; j++) box(sup, 'grey', 0.07, 0.018, pw * 0.84, f + sx * 0.025, yb + mh * 0.62 + (j - (k - 1) / 2) * h / k, z, 0, 0, -sx * 0.6); for (const e of [-1, 1]) { box(sup, 'grey', 0.06, h + 0.08, 0.05, f + sx * 0.025, yb + mh * 0.62, z + e * pw * 0.43); box(sup, 'grey', 0.06, 0.05, pw * 0.9, f + sx * 0.025, yb + mh * 0.62 + e * (h / 2 + 0.02), z); } }); } }
    // Dach: Lüfter, Auspuff, Haken
    for (const k of big ? [-0.27, 0.22] : [-0.1]) { const z = mz + k * ml, y = yb + mh + 0.08; cyl(sup, 'grey', mw * 0.62, mw * 0.68, 0.17, x, y + 0.08, z, 0, 0, 0, 24); cyl(sup, 'black', mw * 0.54, mw * 0.54, 0.02, x, y + 0.165, z, 0, 0, 0, 24); F(() => { for (let i = 0; i < 4; i++) box(sup, 'dark', mw * 0.54, 0.015, 0.02, x, y + 0.185, z, 0, i * PI / 4); cyl(sup, 'steel', mw * 0.16, mw * 0.16, 0.04, x, y + 0.19, z, 0, 0, 0, 14); }); }
    if (sx > 0) { const X = x + mw * 0.22, Z = mz - ml * (big ? 0.02 : 0.36), y = yb + mh; cyl(sup, 'dark', 0.2, 0.2, 0.5, X, y + 0.3, Z, 0, 0, 0, 16); tube(sup, 'rust', [[X, y + 0.5, Z], [X, y + 0.95, Z], [X, y + 1.1, Z - 0.06], [X, y + 1.18, Z - 0.24]], 0.065, 12); }
    rail(sup, big ? [[f - sx * 0.02, yb + mh + 0.08, mz - ml / 2], [f - sx * 0.02, yb + mh + 0.08, mz + ml / 2]] : [], 0.9);
  }
  for (const s of [-1, 1]) { cyl(sup, 'paint', 0.42, 0.42, 0.62, s * dW * 0.28, yD + 0.36, zf - dL * 0.21, 0, 0, 0, 20); cyl(sup, 'grey', 0.3, 0.36, 0.2, s * dW * 0.28, yD + 0.76, zf - dL * 0.21, 0, 0, 0, 20); } // Schwenkmotoren
  // Kabine
  { const w = big ? 1.45 : 1.3, h = big ? 1.95 : 1.75, d = big ? 1.75 : 1.5, x = -(dW / 2 - w / 2 + (big ? 0.5 : 0.35)), z = zf - d * 0.42 + (big ? 0.5 : 0.3), y = yD + (big ? 0.55 : 0.1), hw = w / 2 - 0.045, hd = d / 2 - 0.045;
    rb(sup, 'frame', w + 0.08, 0.14, d + 0.08, x, y, z); if (big) for (const e of [-1, 1]) { bar(sup, 'frame', [x + 0.4, yD, z + e * 0.5], [x, y, z + e * 0.5], 0.12, 0.12, 2); bar(sup, 'frame', [x - 0.1, yD - 0.1, z - 0.7], [x - 0.3, y, z + e * 0.5], 0.09); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) bar(sup, 'paint', [x + a * hw, y, z + b * hd], [x + a * hw, y + h, z + b * (hd - (b > 0 ? 0.16 : 0))], 0.09, 0.09, 2);
    const gl = (W, H2, X, Y, Z, rx, ry) => quad(sup, 'cabGlass', W, H2, X, Y, Z, rx, ry);
    for (const a of [-1, 1]) { rb(sup, 'paint', 0.07, h * 0.34, d - 0.16, x + a * hw, y + h * 0.2, z); gl(d - 0.2, h * 0.58, x + a * hw, y + h * 0.66, z - 0.04, 0, -a * PI / 2); box(sup, 'paint', 0.06, 0.06, d - 0.16, x + a * hw, y + h * 0.37, z); box(sup, 'dark', 0.05, h * 0.58, 0.05, x + a * hw, y + h * 0.66, z - 0.2); }
    rb(sup, 'paint', w - 0.12, h * 0.9, 0.06, x, y + h * 0.47, z - hd); gl(w - 0.14, h * 0.86, x, y + h * 0.52, z + hd - 0.07, -0.085, PI); box(sup, 'paint', w - 0.12, 0.2, 0.07, x, y + 0.14, z + hd); box(sup, 'dark', w - 0.12, 0.04, 0.05, x, y + h * 0.42, z + hd - 0.05);
    rb(sup, 'grey', w + 0.2, 0.12, d + 0.34, x, y + h + 0.05, z + 0.06, 0, 0, 0, 0.05); rb(sup, 'grey', w * 0.55, 0.2, d * 0.4, x, y + h + 0.2, z - 0.25);
    rb(sup, 'dark', 0.5, 0.12, 0.5, x, y + 0.55, z - 0.2); rb(sup, 'dark', 0.5, 0.66, 0.12, x, y + 0.92, z - 0.45, -0.12); box(sup, 'black', 0.12, 0.45, 0.12, x, y + 0.3, z - 0.2);
    SEAT = { x, y: y + 0.61, z: z - 0.2, h };
    F(() => { for (const a of [-1, 1]) { rb(sup, 'dark', 0.16, 0.14, 0.5, x + a * 0.36, y + 0.72, z - 0.05); bar(sup, 'black', [x + a * 0.36, y + 0.78, z + 0.12], [x + a * 0.36, y + 0.98, z + 0.16], 0.04, 0.04, 1); } rb(sup, 'dark', 0.4, 0.28, 0.06, x + 0.25, y + 1.0, z + 0.45, -0.3); box(sup, 'screen', 0.34, 0.22, 0.01, x + 0.25, y + 1.0, z + 0.415, -0.3);
      bar(sup, 'black', [x - 0.1, y + h * 0.18, z + hd + 0.03], [x + 0.3, y + h * 0.78, z + hd - 0.06], 0.025); for (const a of [-1, 1]) { bar(sup, 'black', [x + a * hw, y + h * 0.8, z + hd], [x + a * (hw + 0.3), y + h * 0.8, z + hd + 0.2], 0.03); rb(sup, 'black', 0.2, 0.36, 0.05, x + a * (hw + 0.32), y + h * 0.7, z + hd + 0.2); } });
    for (const a of [-0.45, 0.45]) lampBox(sup, x + a * w * 0.8, y + h + 0.22, z + d / 2 + 0.06, 0.3); cyl(sup, 'amber', 0.14, 0.16, 0.16, x + w * 0.32, y + h + 0.2, z - d * 0.35, 0, 0, 0, 14); BEACON = [x + w * 0.32, y + h + 0.2, z - d * 0.35];
    if (big) ladder(sup, [x + w * 0.2, yD, z - d / 2 - 0.35], [x + w * 0.2, y + 0.1, z - d / 2 - 0.06], 0.45); }
  // Schaltschrank vorne rechts
  rb(sup, 'grey', 0.5, 0.95, 0.75, dW / 2 - 0.3, yD + 0.5, zf - 0.5); F(() => { box(sup, 'hazard', 0.01, 0.16, 0.16, dW / 2 - 0.044, yD + 0.72, zf - 0.5); box(sup, 'dark', 0.02, 0.86, 0.015, dW / 2 - 0.045, yD + 0.5, zf - 0.3); tube(sup, 'cable', [[dW / 2 - 0.3, yD + 0.1, zf - 0.9], [dW / 2 - 0.35, yD + 0.06, zf - 1.5], [dW * 0.3, yD + 0.06, zf - 2.2]], 0.035); });
  // SR 100: Treppe vom Seitensteg über den Schaltschrank hinauf zum Steg auf dem Ausleger (Laufflächen: sraddeck.js)
  if (big) { const H = 1.18, xa = 1.36, xb = 1.88, xm = (xa + xb) / 2, n = 6, yt = yD + H;
    for (let i = 1; i < n; i++) { const z = 0.3 + (i - 0.5) * 1.2 / n + 0.06, y = yD + H * i / n; rb(sup, 'dark', xb - xa, 0.035, 0.22, xm, y - 0.02, z, 0, 0, 0, 0.01); haz(sup, xb - xa, 0.035, xm, y - 0.02, z - 0.112, 0, 0); }
    for (const x of [xa, xb]) { bar(sup, 'paint', [x, yD, 0.28], [x, yt - 0.04, 1.5], 0.05, 0.16, 2); }
    rail(sup, [[xb + 0.02, yD + 0.12, 0.36], [xb + 0.02, yt, 1.5], [xb + 0.02, yt, 2.42], [1.34, yt, 2.42]], 1.0); rail(sup, [[xa - 0.02, yD + 0.12, 0.36], [xa - 0.02, yt, 1.48], [0.98, yt, 1.48]], 1.0);
    grate(sup, 0.54, 0.96, xm, yt - 0.01, 1.96); grate(sup, 0.66, 0.96, 1.02, yt - 0.01, 1.96); for (const z of [1.52, 2.4]) { rb(sup, 'frame', 1.2, 0.07, 0.06, 1.28, yt - 0.07, z, 0, 0, 0, 0.01); rb(sup, 'frame', 0.07, H - 0.1, 0.07, xb, yD + (H - 0.1) / 2, z, 0, 0, 0, 0.01); } }
  // Auslegerlager
  const yP = yD + (big ? 1.2 : 0.8), zP = zf - 0.5, bw0 = dW * 0.3;
  for (const s of [-1, 1]) { const x = s * (bw0 / 2 + 0.2); for (const z of [-1.0, 0.5]) bar(sup, 'paint', [x, yD, zP + z], [x, yP, zP], 0.14, 0.34, 2); cyl(sup, 'paint', 0.52, 0.52, 0.2, x, yP, zP, 0, 0, PI / 2, 24); bolts(sup, 8, 0.19, x + s * 0.11, yP, zP); F(() => rb(sup, 'paint', 0.05, 0.4, 0.8, x, yD + 0.35, zP - 0.2)); }
  cx(sup, 'steel', 0.22, bw0 + 0.75, 0, yP, zP, 18);

  // ===== Radausleger =====
  const boom = node('boom', sup, 0, yP, zP), t = big ? 0.15 : 0.12, ze = L - D * 0.56, h0 = hs * (big ? 1.25 : 1), h1 = hs * 0.75, w1 = S.bw + 0.5, beltW = Math.min(bw0, w1) * 0.76, bY = big ? h0 * 0.42 : h0 * 0.62;
  if (big) truss(boom, 'paint', 0, ze, bw0, h0, w1, h1, t, 8, -0.12);
  else { // geschweißter Kastenträger
    for (const s of [-1, 1]) { const x0 = s * bw0 / 2, x1 = s * w1 / 2, y = (f, k) => -0.14 + k * (h0 + (h1 - h0) * f), f = []; const P = (a, k, o) => [x0 + (x1 - x0) * a + s * o, y(a, k), ze * a];
      add(boom, 'paint', poly([[[P(0, 0, 0.05), P(1, 0, 0.05), P(1, 1, 0.05), P(0, 1, 0.05)], [s, 0, 0]], [[P(0, 0, -0.05), P(1, 0, -0.05), P(1, 1, -0.05), P(0, 1, -0.05)], [-s, 0, 0]]]));
      for (const k of [0, 1]) bar(boom, 'paint', P(0, k, 0), P(1, k, 0), 0.2, 0.06, 2);
      F(() => { for (let i = 1; i < 6; i++) { const p = P(i / 6, 0.5, 0.07); box(boom, 'paint', 0.05, (h0 + (h1 - h0) * i / 6) * 0.95, 0.04, ...p); } for (let i = 0; i < 6; i++) { const p = P((i + 0.5) / 6, 0.5, 0.052); cx(boom, 'dark', 0.2, 0.006, ...p, 18); } }); }
    for (let i = 0; i <= 4; i++) box(boom, 'paint', bw0 + (w1 - bw0) * i / 4, 0.08, 0.14, 0, -0.14, 0.1 + (ze - 0.2) * i / 4);
    // Bandabdeckung (gewölbte Hauben)
    for (let i = 0; i < 3; i++) { const m = MB.CreateCylinder('hood', { diameter: beltW * 1.16, height: ze * 0.2, tessellation: 20, arc: 0.5, sideOrientation: B3.Mesh.DOUBLESIDE, cap: 0 }, scene); put(m, 0, bY + 0.14, ze * (0.2 + i * 0.235), PI / 2, 0, 0); m.rotation.z = 0; add(boom, 'grey', m); F(() => box(boom, 'dark', 0.12, 0.03, 0.05, 0, bY + 0.16 + beltW * 0.58, ze * (0.2 + i * 0.235))); }
  }
  for (const s of [-1, 1]) { bar(boom, 'paint', [s * w1 / 2, h1 * 0.35, ze - 0.35], [s * w1 / 2, 0, L + 0.12], 0.13, h1 * 0.62, 2); cyl(boom, 'frame', h1 * 0.85, h1 * 0.85, 0.2, s * (w1 / 2 + 0.06), 0, L, 0, 0, PI / 2, 24); bolts(boom, 10, h1 * 0.32, s * (w1 / 2 + 0.17), 0, L, 0.06); }
  { // Radantrieb: Getriebe, Motor, Bremsscheibe
    const x = w1 / 2 + 0.2; rb(boom, 'grey', 0.44, h1 * 1.05, h1 * 1.5, x + 0.2, 0.06, L - h1 * 0.35, 0, 0, 0, 0.08); F(() => { for (let i = 0; i < 4; i++) box(boom, 'grey', 0.46, h1 * 1.1, 0.03, x + 0.2, 0.06, L - h1 * 0.95 + i * h1 * 0.4); });
    const mz2 = L - h1 * 1.9, mr = h1 * 0.62; cyl(boom, 'motor', mr, mr, h1 * 1.1, x + 0.2, 0.1, mz2 - 0.1, PI / 2, 0, 0, 24); cyl(boom, 'dark', mr * 1.06, mr * 0.9, 0.12, x + 0.2, 0.1, mz2 - h1 * 0.55 - 0.15, PI / 2, 0, 0, 24); F(() => { for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; box(boom, 'motor', 0.02, 0.06, h1 * 0.95, x + 0.2 + Math.sin(a) * mr * 0.53, 0.1 + Math.cos(a) * mr * 0.53, mz2 - 0.1, 0, 0, -a); } rb(boom, 'dark', 0.16, 0.12, 0.2, x + 0.2, 0.1 + mr * 0.58, mz2); }); rb(boom, 'frame', 0.5, 0.06, h1 * 1.5, x + 0.15, 0.1 - mr * 0.6, mz2);
    tube(boom, 'cable', [[x + 0.2, 0.1 + mr * 0.5, mz2 - 0.1], [x - 0.02, 0.3, mz2 - 0.5], [w1 / 2 + 0.06, 0.1, mz2 - 1], [(bw0 / 2) + 0.08, 0.06, ze * 0.35], [bw0 / 2 + 0.08, 0, 0.2]], 0.03); }
  belt(boom, beltW, -0.3, ze + 0.1, bY);
  // Übergabeschurre
  { const y = bY + D * 0.15, z = ze + D * 0.06; for (const s of [-1, 1]) box(boom, 'frame', 0.05, D * 0.16, D * 0.3, s * (beltW / 2 + 0.05), y - 0.02, z - 0.06); box(boom, 'frame', beltW + 0.1, 0.05, D * 0.3, 0, y + 0.02, z + 0.04, 0.75); haz(boom, beltW + 0.1, 0.1, 0, y + D * 0.08, z - D * 0.15 - 0.065); }
  if (big) { const wx = bw0 / 2 + 0.42, l = ze - 0.4; grate(boom, 0.6, l, wx, -0.02, l / 2 + 0.1); rail(boom, [[wx + 0.3, 0, 0.45], [wx + 0.3, 0, l + 0.1], [wx - 0.3, 0, l + 0.1]]); F(() => { for (let i = 0; i < 6; i++) bar(boom, 'frame', [bw0 / 2, -0.12, 0.3 + i * l / 6], [wx + 0.3, -0.06, 0.3 + i * l / 6], 0.06); });
    const y = h1 + hs * 0.55; for (const s of [-1, 1]) { bar(boom, 'paint', [s * w1 / 2, h1 - 0.1, ze - 0.15], [s * w1 / 2, y, ze - 0.5], t, t, 2); bar(boom, 'paint', [s * w1 / 2, h1 - 0.05, ze - hs * 1.7], [s * w1 / 2, y, ze - 0.5], t * 0.8, t * 0.8, 2); cyl(boom, 'steel', 0.3, 0.3, 0.07, s * w1 / 2, y + 0.04, ze - 0.5, 0, 0, PI / 2, 20); } cx(boom, 'paint', 0.14, w1, 0, y, ze - 0.5, 14); }
  for (const s of [-1, 1]) lampBox(boom, s * (w1 / 2 + 0.14), h1 + 0.22, ze - 0.55, 0.45, 0.9);

  // ===== Schaufelrad =====
  const wheel = node('wheel', boom, 0, 0, L), R = D / 2, ri = R * 0.75, rw = S.bw * 0.66, bl = 2 * PI / S.n * 0.66;
  for (const s of [-1, 1]) { ringX(wheel, 'wheelPaint', ri * 0.8, ri, 0.05, s * rw / 2, 0, 0, 48); bolts(wheel, S.n * 2, ri * 0.9, s * (rw / 2 + 0.035), 0, 0, 0.055);
    lathe(wheel, 'wheelPaint', [[s * 0.02, ri * 0.82], [s * rw * 0.5, ri * 0.36], [s * rw * 0.56, R * 0.2]], 0, 0, 0, 36);
    F(() => ringX(wheel, 'steel', R * 0.21, R * 0.29, 0.07, s * rw * 0.56, 0, 0, 28)); bolts(wheel, 12, R * 0.25, s * (rw * 0.56 + 0.05), 0, 0, 0.05); }
  lathe(wheel, 'wheelPaint', [[-rw / 2, ri * 0.985], [rw / 2, ri * 0.985]], 0, 0, 0, 48); cx(wheel, 'steel', R * 0.3, w1 - 0.02, 0, 0, 0, 24);
  const P = (rad, b) => [Math.sin(b) * rad, Math.cos(b) * rad];
  for (let i = 0; i < S.n; i++) { const a = i / S.n * 2 * PI, am = a + bl * 0.5;
    for (const s of [-1, 1]) { const p = P(ri * 0.82, am), q = P(R * 0.24, am); bar(wheel, 'wheelPaint', [s * rw * 0.52, ...q], [s * rw * 0.5, ...p], 0.07, R * 0.09, 2); }
    // Schaufel: gewölbter Korb, offen in Drehrichtung
    const cur = []; for (let k = 0; k <= 9; k++) { const u = k / 9; cur.push(P(ri + (R - ri) * Math.sqrt(Math.max(0, 1 - u ** 2.6)), a + bl * (1 - u))); }
    const tap = (k) => S.bw / 2 * (1 - 0.14 * k / 9), path = [-1, 1].map((s) => cur.map((p, k) => V(s * tap(k), p[0], p[1])));
    add(wheel, 'bucket', MB.CreateRibbon('bk', { pathArray: path, sideOrientation: B3.Mesh.DOUBLESIDE }, scene));
    const root0 = P(ri, a + bl); for (const s of [-1, 1]) { const m = MB.CreateRibbon('bs', { pathArray: [cur.map((p, k) => V(s * tap(k), p[0], p[1])), cur.map(() => V(s * S.bw / 2, root0[0], root0[1]))], sideOrientation: B3.Mesh.DOUBLESIDE }, scene); add(wheel, 'bucket', m);
      const e = P(R * 1.005, a + bl); bar(wheel, 'bucketEdge', [s * S.bw / 2, ...root0], [s * S.bw / 2, ...e], 0.05, 0.1); F(() => { const c = P(ri + (R - ri) * 0.45, a + bl * 0.62); box(wheel, 'bucketEdge', 0.03, 0.05, R * bl * 0.6, s * (S.bw / 2 - 0.01), c[0], c[1], PI / 2 - (a + bl * 0.6)); }); }
    bar(wheel, 'bucketEdge', [-S.bw / 2 - 0.03, ...P(R * 1.0, a + bl)], [S.bw / 2 + 0.03, ...P(R * 1.0, a + bl)], R * 0.07, 0.06, 2);
    const nt = big ? 5 : 4; for (let k = 0; k < nt; k++) { const x = (k / (nt - 1) - 0.5) * S.bw * 0.92, p = P(R * 1.0, a + bl), q = P(R * 1.045, a + bl + 0.15 / R); bar(wheel, 'bucketEdge', [x, ...p], [x, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 0.1, 0.08, 2); bar(wheel, 'steel', [x, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [x, ...q], 0.055, 0.045); }
  }

  // ===== Mast, Seile, Gegengewicht =====
  const anchors = [];
  const ballast = (x, y, z, w, h, d) => { const n = big ? 5 : 3; rb(sup, 'paint', w + 0.12, 0.12, d + 0.14, x, y - h / 2 - 0.05, z); for (let i = 0; i < n; i++) rb(sup, 'concrete', w - (i % 2) * 0.04, h / n - 0.025, d, x, y - h / 2 + (i + 0.5) * h / n, z, 0, 0, 0, 0.045);
    for (const s of [-1, 1]) { box(sup, 'frame', 0.1, h + 0.1, 0.05, x + s * w * 0.32, y, z - d / 2 - 0.03); F(() => add(sup, 'steel', put(MB.CreateTorus('o', { diameter: 0.18, thickness: 0.04, tessellation: 14 }, scene), x + s * w * 0.3, y + h / 2 + 0.08, z, PI / 2))); } haz(sup, w, 0.2, x, y - h / 2 - 0.05, z - d / 2 - 0.09); };
  if (big) {
    const yM = yP + S.mast, zM = zP - dL * 0.34, yc = yD + mh + 0.42, zc = -dL * 0.2 - S.cb, yR = yD + mh + 0.1;
    const leg = (s, f) => [s * (dW * 0.3 + (0.4 - dW * 0.3) * f), yD + (yM - yD) * f, zP - 0.7 + (zM - zP + 0.7) * f], bk = (s, f) => [s * (dW * 0.34 + (0.4 - dW * 0.34) * f), yR + (yM - yR) * f, -dL * 0.46 + (zM + dL * 0.46) * f];
    for (const s of [-1, 1]) { bar(sup, 'paint', leg(s, 0), leg(s, 1), 0.2, 0.28, 2); bar(sup, 'paint', bk(s, 0), bk(s, 1), 0.17, 0.2, 2); rb(sup, 'paint', 0.42, 0.06, 0.5, leg(s, 0)[0], yD + 0.03, zP - 0.7); rb(sup, 'paint', 0.4, 0.06, 0.4, bk(s, 0)[0], yR + 0.02, -dL * 0.46);
      F(() => { for (const f of [0.42, 0.65, 0.86]) { const p = leg(s, f); box(sup, 'paint', 0.34, 0.34, 0.025, p[0] - s * 0.06, p[1], p[2] + 0.15, -0.2); } for (const [o, n2, r] of [[leg(s, 0), 4, 0.16]]) for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(sup, 'steel', 0.05, 0.05, 0.05, o[0] + a * r, yD + 0.08, o[2] + b * 0.2, 0, 0, 0, 6); }); }
    for (const [f, g] of [[0.42, 0.65], [0.65, 0.86]]) { bar(sup, 'paint', leg(-1, f), leg(1, g), 0.085, 0.085, 1); bar(sup, 'paint', leg(1, f), leg(-1, g), 0.085, 0.085, 1); bar(sup, 'paint', leg(-1, g), leg(1, g), 0.1, 0.12); } bar(sup, 'paint', leg(-1, 0.42), leg(1, 0.42), 0.1, 0.12);
    // Mastkopf: Bühne, Seilrollen, Warnlicht
    rb(sup, 'paint', 1.15, 0.26, 0.5, 0, yM, zM, 0, 0, 0, 0.05); for (const x of [-0.42, -0.14, 0.14, 0.42]) { lathe(sup, 'steel', [[-0.05, 0.06], [-0.05, 0.33], [0, 0.27], [0.05, 0.33], [0.05, 0.06]], x, yM + 0.34, zM, 28); } for (const x of [-0.54, -0.28, 0, 0.28, 0.54]) rb(sup, 'paint', 0.04, 0.5, 0.3, x, yM + 0.28, zM); cx(sup, 'steel', 0.12, 1.2, 0, yM + 0.34, zM, 14);
    grate(sup, 1.5, 0.6, 0, yM - 0.12, zM - 0.56); rail(sup, [[-0.75, yM - 0.1, zM - 0.3], [-0.75, yM - 0.1, zM - 0.86], [0.75, yM - 0.1, zM - 0.86], [0.75, yM - 0.1, zM - 0.3]], 0.9); { const a = bk(-1, 0), b = bk(-1, 0.96); ladder(sup, [a[0] + 0.1, a[1], a[2] - 0.2], [b[0] + 0.1, b[1], b[2] - 0.2], 0.36); }
    bar(sup, 'dark', [0.5, yM + 0.4, zM], [0.5, yM + 1.25, zM], 0.04, 0.04, 1); cyl(sup, 'lampRed', 0.15, 0.17, 0.2, 0.5, yM + 1.32, zM, 0, 0, 0, 14);
    // Ballastausleger + Seilwinde
    truss(sup, 'paint', -dL * 0.1, zc, dW * 0.46, hs, dW * 0.42, hs * 0.8, t, 6, yc); ballast(0, yc + hs * 0.25, zc - hs * 0.45, dW * 0.74, hs * 1.9, hs * 1.5);
    for (const s of [-1, 1]) for (const z of [-dL * 0.12, -dL * 0.5]) rb(sup, 'frame', 0.16, yc - yR + 0.06, 0.16, s * dW * 0.23, (yc + yR) / 2, z);
    { const zW = -dL * 0.2 - S.cb * 0.42, y = yc + hs * 0.95; for (const s of [-1, 1]) { ringX(sup, 'paint', 0.1, 0.4, 0.05, s * 0.5, y + 0.1, zW, 28); rb(sup, 'frame', 0.08, 0.5, 0.5, s * 0.6, y, zW); } for (let i = 0; i < 12; i++) ringX(sup, 'rope', 0.1, 0.27, 0.07, -0.44 + i * 0.08, y + 0.1, zW, 18); cyl(sup, 'motor', 0.4, 0.4, 0.6, 0.98, y + 0.1, zW, 0, 0, PI / 2, 18); rb(sup, 'frame', 1.9, 0.08, 0.7, 0.2, y - 0.24, zW);
      for (const x of [-0.42, -0.14, 0.14, 0.42]) bar(sup, 'rope', [x, yM + 0.6, zM - 0.1], [x, y + 0.36, zW], 0.04, 0.04, 1); }
    for (const s of [-1, 1]) for (const o of [0, 0.12]) bar(sup, 'rope', [s * (0.48 - o), yM + 0.12, zM - 0.15], [s * (dW * 0.21 - o), yc + hs * 0.9, zc + hs * 0.7], 0.06, 0.06, 1);
    anchors.push([0.42, yM + 0.62, zM + 0.12], [-0.42, yM + 0.62, zM + 0.12], [0.14, yM + 0.62, zM + 0.12], [-0.14, yM + 0.62, zM + 0.12]);
    { const x = dW * 0.37, w = -dL * 0.2 - S.cb * 0.15; grate(sup, 0.55, S.cb * 0.95, x, yc, w - S.cb * 0.28); rail(sup, [[x + 0.27, yc, w + S.cb * 0.18], [x + 0.27, yc, w - S.cb * 0.74]]); }
  } else for (const s of [-1, 1]) ballast(s * dW * 0.31, yD + mh * 0.42, zr - 0.42, dW * 0.34, mh * 0.8, 0.8);

  // ===== Abwurfausleger =====
  const disc = node('disc', base, 0, yT + 0.12, 0), up = 0.14, z0 = -1.35, arm = node('arm', disc, 0, hs * 0.1, z0); arm.rotation.x = up; disc.rotation.y = PI / 2;
  const aY = hs * 0.1, aw = beltW + 0.46; truss(arm, 'paint', 0, -S.dl, aw, hs * 0.75, aw * 0.9, hs * 0.5, t * 0.8, big ? 8 : 6, -hs * 0.45); belt(arm, beltW, -S.dl - 0.15, 0.3, aY);
  { const zb = -(big ? 4.0 : 3.3), yb = hs * (big ? 1.3 : 1.1); for (const s of [-1, 1]) { const x = s * aw / 2; bar(arm, 'paint', [x, hs * 0.2, zb + 0.35], [x * 0.9, yb, zb], 0.09, 0.12, 2); bar(arm, 'paint', [x, hs * 0.2, zb - 0.35], [x * 0.9, yb, zb], 0.09, 0.12, 2); bar(arm, 'rope', [x * 0.9, yb, zb], [x * 0.95, hs * 0.1, -S.dl * 0.93], 0.05, 0.05, 1); bar(arm, 'rope', [x * 0.9, yb, zb], [x, hs * 0.25, -0.4], 0.05, 0.05, 1); } bar(arm, 'paint', [-aw * 0.45, yb, zb], [aw * 0.45, yb, zb], 0.1, 0.1, 2);
    const e = -S.dl - 0.32; for (const s of [-1, 1]) box(arm, 'frame', 0.05, 0.62, 0.62, s * (beltW / 2 + 0.09), -0.12, e); box(arm, 'frame', beltW + 0.2, 0.62, 0.05, 0, -0.12, e - 0.3); haz(arm, beltW + 0.2, 0.16, 0, 0.1, e - 0.33); F(() => { for (let i = 0; i < 6; i++) box(arm, 'black', beltW / 6 - 0.01, 0.34, 0.015, (i - 2.5) * beltW / 6, -0.55, e - 0.28); });
    // pull cord along both sides with emergency stops on brackets
    for (const s of [-1, 1]) F(() => { const x = s * (aw / 2 + 0.1), y = hs * 0.34; tube(arm, 'rust', [[x, y, -0.3], [x, y, -S.dl * 0.95]], 0.006, 5);
      for (const z of [-S.dl * 0.3, -S.dl * 0.72]) { rb(arm, 'rail', 0.1, 0.13, 0.12, x, y, z, 0, 0, 0, 0.015); cx(arm, 'lampRed', 0.05, 0.03, x + s * 0.06, y + 0.01, z, 12); bar(arm, 'frame', [x, y - 0.02, z], [s * aw * 0.47, hs * 0.2, z], 0.035, 0.05); } });
    cyl(arm, 'motor', 0.34, 0.34, 0.5, beltW / 2 + 0.42, aY - 0.15, -S.dl - 0.1, 0, 0, PI / 2, 18); lampBox(arm, -aw / 2 - 0.05, hs * 0.45, -S.dl * 0.9, 0.4, 0.8); lampBox(arm, aw / 2 + 0.05, hs * 0.45, -S.dl * 0.9, 0.4, 0.8); }

  // zusammenfassen: ein Zeichenaufruf je Knoten und Material
  const fines = [];
  for (const [nd, L2] of lists) for (const k in L2) { const [mat, f] = k.split('|'), m = B3.Mesh.MergeMeshes(L2[k], true, true); m.parent = nd; m.name = 'srb_' + nd.name + '_' + k; m.material = M[mat]; m.receiveShadows = true; m.isPickable = false; tris += m.getTotalIndices() / 3; if (f) fines.push(m); else if (shadow && mat !== 'cabGlass') shadow.addShadowCaster(m); dc++; }
  // Ladung in den Schaufeln (nur auf dem Weg nach oben gefüllt)
  const load = MB.CreateIcoSphere('srb_load', { radius: 1, subdivisions: 2, flat: true }, scene); load.material = M.load; load.isPickable = false; load.parent = wheel; load.alwaysSelectAsActiveMesh = true; dc++;
  const lb = new Float32Array(S.n * 16); load.thinInstanceSetBuffer('matrix', lb, 16, false);
  // Seile / Hubzylinder zum Ausleger
  const ropes = [], hy = !big, mk = (d, mat) => { const m = MB.CreateCylinder('srb_rope', { diameter: d, height: 1, tessellation: 12 }, scene); m.parent = sup; tint(m, mat); m.material = M[FAM[mat][0]]; m.isPickable = false; if (shadow) shadow.addShadowCaster(m); dc++; return m; };
  if (hy) for (const s of [-1, 1]) { const a = V(s * (bw0 / 2 + 0.22), yD + 0.12, zP + 0.42), b = V(s * (bw0 / 2 + 0.12), -0.05, L * 0.36); ropes.push({ m: mk(0.19, 'paint'), a, b, f: [0, 0.6] }, { m: mk(0.1, 'chrome'), a, b, f: [0.55, 1] }); }
  else for (const a of anchors) ropes.push({ m: mk(0.05, 'rope'), a: V(...a), b: V(Math.sign(a[0]) * (w1 / 2 - (Math.abs(a[0]) < 0.2 ? 0.2 : 0)), h1 + hs * 0.6, ze - 0.5), f: [0, 1] });
  const pose = (slew, luff) => { sup.rotation.y = slew; boom.rotation.x = -luff; const c = Math.cos(luff), s = Math.sin(luff);
    for (const r of ropes) { const E = V(r.b.x, yP + r.b.y * c + r.b.z * s, zP + r.b.z * c - r.b.y * s), d = E.subtract(r.a), l = Math.hypot(d.x, d.y, d.z); r.m.position = r.a.add(d.scale((r.f[0] + r.f[1]) / 2)); r.m.scaling.y = l * (r.f[1] - r.f[0]); d.scaleInPlace(1 / l); r.m.rotationQuaternion = look(d).multiply(B3.Quaternion.RotationAxis(V(1, 0, 0), PI / 2)); } };
  const q = new B3.Quaternion(), mt = new B3.Matrix(), sc = V(0, 0, 0), tr = V(0, 0, 0);
  // Ketten, Räder und Laufrollen: d = gefahrener Weg (m) nach vorn; unten steht die Kette auf dem Boden still, die Maschine rollt darüber
  const kids = TRK.nodes.map((nd) => nd.getChildMeshes(true)), bufs = [TRK.n * TRK.xs.length, TRK.wheels.length, TRK.rolls.length].map((n) => new Float32Array(n * 16)), one = V(1, 1, 1), q2 = new B3.Quaternion(); let dNow = null;
  const drive = (d) => { if (dNow !== null && Math.abs(d - dNow) < 0.0008) return; const first = dNow === null; dNow = d; let k = 0;
    for (const x of TRK.xs) for (let i = 0; i < TRK.n; i++) { const [y, z, a] = TRK.at(i * TRK.pl - d); B3.Quaternion.RotationAxisToRef(B3.Axis.X, -a, q); tr.set(x, y, z); B3.Matrix.ComposeToRef(one, q, tr, mt); mt.copyToArray(bufs[0], 16 * k++); }
    [[TRK.wheels, th / 2], [TRK.rolls, th * 0.18]].forEach(([L3, r], j) => L3.forEach(([sx, x, y, z], i) => { B3.Quaternion.RotationAxisToRef(B3.Axis.X, (d / r) % (2 * PI) * sx, q); if (sx < 0) { B3.Quaternion.RotationAxisToRef(B3.Axis.Y, PI, q2); q2.multiplyToRef(q, q); } tr.set(x, y, z); B3.Matrix.ComposeToRef(one, q, tr, mt); mt.copyToArray(bufs[j + 1], 16 * i); }));
    kids.forEach((ms, j) => { for (const m of ms) { if (first) { m.thinInstanceSetBuffer('matrix', bufs[j], 16, false); m.thinInstanceRefreshBoundingInfo(true); } else m.thinInstanceBufferUpdated('matrix'); } }); };
  drive(0);
  let ang = 0; const spin = (da, fill = 1) => { ang += da; wheel.rotation.x = -ang; // vorne nach oben
    for (let i = 0; i < S.n; i++) { const a0 = i / S.n * 2 * PI + bl * 0.55; let w = (a0 + ang + 1.6) % (2 * PI); if (w < 0) w += 2 * PI; const f = (w < 0.5 ? w / 0.5 : w < 3.3 ? 1 : w < 3.9 ? 1 - (w - 3.3) / 0.6 : 0) * fill, p = P(ri + (R - ri) * 0.44, a0 + bl * 0.12); sc.set(S.bw * 0.4 * f, (R - ri) * 0.36 * f, R * bl * 0.34 * f); tr.set(0, p[0], p[1]); B3.Quaternion.RotationAxisToRef(B3.Axis.X, -a0 + PI / 2, q); B3.Matrix.ComposeToRef(sc, q, tr, mt); mt.copyToArray(lb, i * 16); } load.thinInstanceBufferUpdated('matrix'); };
  spin(0);
  const pivY = yT + 0.18 + PED + yP, top = yT + 0.18 + PED + (big ? yP + S.mast + 1.4 : yD + 2.1);
  const info = { pivY, zP, reach: zP + L, top, rear: S.dl - z0 + 0.6, width: gap * 2 + tw, beltY: bY + 0.06, ze, armY: aY + 0.06, dc, dcFine: fines.length, tris: Math.round(tris), beltW,
    discEnd: { y: yT + 0.12 + hs * 0.1 + Math.sin(up) * S.dl - 0.3, z: z0 - Math.cos(up) * S.dl - 0.35 }, luffFor: (y) => Math.asin((y - pivY) / L) };
  return { root, base, sup, boom, wheel, disc, arm, load, pose, spin, drive, track: TRK, info, beams, seat: SEAT, beacon: BEACON, fine: (on) => { for (const m of fines) m.setEnabled(on); } };
}

// ---- Materialien (einmal je Szene) ----
let MC = null;
// lamp glasses: dull by day, bright (with bloom) at night
export const setSradNight = (n) => { if (MC) { const v = 0.75 + n * 1.1; MC.glow.albedoColor = new BABYLON.Color3(v, v, v); } };
export const sradMats = (scene) => mats(scene); // (also used by the conveyor belts, see belt.js)
function mats(scene) {
  if (MC && MC.scene === scene) return MC;
  const P = (n, c, m, r, w) => wear(pbr(n, { color: c, metallic: m, roughness: r }), w);
  const lack = { chip: 0.34, rust: 0.12, dirt: 0.6, dust: 0.6, dent: 0.07, scale: 0.6 }, eisen = { chip: 0, rust: 0.25, dirt: 0.6, dust: 0.7, dent: 0.14, scale: 0.9 }, blank = { chip: 0, rust: 0.1, dirt: 0.35, dust: 0.35, dent: 0.08, scale: 1.1 };
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new BABYLON.DynamicTexture('srad_tx', c, scene, true); t.update(); t.wrapU = t.wrapV = 1; t.anisotropicFilteringLevel = 8; return t; };
  const M = { scene, lack: P('srLack', '#ffffff', 0.15, 0.42, lack), eisen: P('srEisen', '#ffffff', 0.35, 0.56, eisen), blank: P('srBlank', '#ffffff', 0.85, 0.36, blank), glow: pbr('srGlow', { color: '#ffffff' }), cabGlass: pbr('srCab', { color: '#9dbccb', metallic: 0, roughness: 0.04, alpha: 0.26 }), load: pbr('srLoad', { color: '#6f4a30', roughness: 1 }) };
  M.glow.unlit = true;
  M.ziegel = wear(pbr('srBrick', { roughness: 0.95, tex: cv(256, 256, (g, w, h) => { g.fillStyle = '#4a4039'; g.fillRect(0, 0, w, h); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; // firebricks: 8 rows of 4, half a brick shifted
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const q = 0.75 + r() * 0.45; g.fillStyle = `rgb(${126 * q | 0},${70 * q | 0},${50 * q | 0})`; const X = x * 64 + (y % 2) * 32 + 2; g.fillRect(X, y * 32 + 2, 60, 28); if (x === -1 && y % 2) g.fillRect(X + 256, y * 32 + 2, 60, 28); g.fillStyle = 'rgba(20,12,8,0.25)'; for (let i = 0; i < 5; i++) g.fillRect(X + r() * 54, y * 32 + 4 + r() * 22, 2 + r() * 5, 2); } }) }), { chip: 0, rust: 0, dirt: 0.5, dust: 0.25, dent: 0.1, scale: 0.9 });
  M.hazard = pbr('srHaz', { roughness: 0.55, tex: cv(128, 64, (g, w, h) => { g.fillStyle = '#e9b414'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; for (const x of [-64, 64]) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 64, h); g.lineTo(x + 128, 0); g.lineTo(x + 64, 0); g.fill(); } }) }); M.hazard.backFaceCulling = false;
  const gt = cv(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#8a8f92'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 11, h); g.fillRect(0, 0, w, 14); g.fillRect(0, 64, w, 14); }); gt.hasAlpha = true;
  M.grate = pbr('srGrate', { tex: gt, metallic: 0.6, roughness: 0.5 }); M.grate.transparencyMode = 1; M.grate.alphaCutOff = 0.4; M.grate.useAlphaFromAlbedoTexture = true; M.grate.backFaceCulling = false;
  M.signOf = {}; for (const no of ['45', '100']) { const t = cv(384, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1b1d1f'; g.font = '700 104px "Barlow Condensed","Arial Narrow",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SR ' + no, w / 2, h / 2 + 6, w - 16); }); t.hasAlpha = true; const m = pbr('srSign' + no, { tex: t, roughness: 0.5 }); m.useAlphaFromAlbedoTexture = true; m.transparencyMode = 2; m.zOffset = -1; M.signOf[no] = m; }
  return (MC = M);
}
const tintMesh = (m, hex) => { const c = BABYLON.Color3.FromHexString(hex).toLinearSpace(), n = m.getTotalVertices(), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[4 * i] = c.r; a[4 * i + 1] = c.g; a[4 * i + 2] = c.b; a[4 * i + 3] = 1; } m.setVerticesData('color', a); return m; };

// ---- Vorschau beim Aufstellen: Feldrahmen + grobe Umrisse ----
export function buildSradGhost(scene, t) {
  const root = new BABYLON.TransformNode('srad_ghost', scene), S = SRAD[t], V = (x, y, z) => new BABYLON.Vector3(x, y, z); planOf(t);
  const loop = fieldLoop(t, 72).map(([v, z]) => V(v, 0.25, z)); loop.push(loop[0].clone());
  const add = (m, x, y, z) => { m.parent = root; m.position.set(x, y, z); m.isPickable = false; return m; };
  add(BABYLON.MeshBuilder.CreateTube('srf', { path: loop, radius: 0.12, tessellation: 6 }, scene), 0, 0, 0);
  const b = (w, h, d, x, y, z, rx = 0) => { const m = add(BABYLON.MeshBuilder.CreateBox('srg', { width: w, height: h, depth: d }, scene), x, y, z); m.rotation.x = rx; };
  b(S.half * 2, 1.1, S.tl, 0, 0.6, 0); b(S.half * 1.7, 1.8, S.tl, 0, 2.6, 0); b(0.8, 0.8, S.L, 0, S.pivY - 0.6, S.zP + S.L / 2, 0.2);
  const w = add(BABYLON.MeshBuilder.CreateCylinder('srw', { diameter: S.R * 2, height: S.bw, tessellation: 24 }, scene), 0, S.R, S.rH); w.rotation.z = Math.PI / 2;
  b(1.2, 2.4, 1.2, S.beltV, 1.2, S.zT); b(2.8, 0.3, 0.9, (S.beltV + S.outV) / 2, 1.2, S.zT); // Grubenband und Abgabe
  return root;
}

// ---- kompletter Bagger im Spiel: Maschine + Grubenband ----
// Knoten: root (Feldmitte, Geländehöhe) → machine (fährt) und belt (Band auf der Sohle, Förderturm, Abgabe am Rand)
export function buildSrad(scene, p) {
  const t = p.t, S = SRAD[t], M = mats(scene), MB = BABYLON.MeshBuilder, V = (x, y, z) => new BABYLON.Vector3(x, y, z), shadow = shadowGen(); planOf(t);
  M.sign = M.signOf[S.no];
  const root = new BABYLON.TransformNode('pl_' + t, scene), m = buildSRB(scene, t, M); m.root.parent = root;
  const N = (n, par) => { const q = new BABYLON.TransformNode(n, scene); q.parent = par; return q; };
  const merged = (par, name, parts) => { const by = {}; for (const [mat, q] of parts) (by[mat] = by[mat] || []).push(q); const out = []; for (const k in by) { const q = BABYLON.Mesh.MergeMeshes(by[k], true, true); q.name = name + k; q.material = M[k]; q.parent = par; q.isPickable = false; q.receiveShadows = true; if (shadow) shadow.addShadowCaster(q); out.push(q); } return out; };
  const bx = (fam, hex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = MB.CreateBox('b', { width: w, height: h, depth: d }, scene); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); return [fam, tintMesh(q, hex)]; };
  const cy = (fam, hex, d, h, x, y, z, rx = 0, rz = 0) => { const q = MB.CreateCylinder('c', { diameter: d, height: h, tessellation: 16 }, scene); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); return [fam, tintMesh(q, hex)]; };
  const Y = '#e0a21a', G = '#34383b', ST = '#8d9297', BE = '#2b2c2d', bw = t === 'srad_b' ? 1.1 : 0.85, HP = Math.PI / 2;
  // Band auf der Sohle (Höhe wird je Scheibe gesetzt)
  const band = N('srBand', root), z0 = -S.zE - 0.7, z1 = S.zT - 0.44, lb = z1 - z0, zm = (z0 + z1) / 2;
  // 0.5.231: the same belt as everywhere else, its surface 0.5 m above the pit floor (band.position.y = surface)
  const BB = 0.6, own = (par, o, x, y, z, yaw = 0) => { const q = buildBelt(scene, null, { noDrive: true, legs: [], ...o }); q.parent = par; q.position.set(x, y, z); q.rotation.y = yaw; return q; };
  own(band, { len: lb }, 0, -0.5, zm);
  const legs = N('srLegs', root), lp = []; for (let z = z0 + 0.4; z < z1; z += 2.4) for (const s of [-1, 1]) { lp.push(bx('eisen', G, 0.08, 1, 0.08, s * 0.355, -0.5, z)); } // 0.5.235: posts under the tower too: it stays standing when the wheel has dug the ground away beneath it
  for (const x of [-1, 1]) for (const z of [-1, 1]) lp.push(bx('eisen', G, 0.1, 1, 0.1, x * bw * 0.62, -0.5, S.zT + z * 0.5)); merged(legs, 'srLegs_', lp);
  // Förderturm: 2-m-Module (Taschengurt senkrecht), so viele wie nötig
  const tower = N('srTower', root), tp = [], H = 2; for (const x of [-1, 1]) for (const z of [-1, 1]) tp.push(bx('lack', Y, 0.12, H, 0.12, x * bw * 0.62, H / 2, z * 0.5));
  for (const z of [-1, 1]) { tp.push(bx('lack', Y, bw * 1.24, 0.08, 0.08, 0, 0.04, z * 0.5)); } for (const x of [-1, 1]) { tp.push(bx('lack', Y, 0.07, 0.08, 1, x * bw * 0.62, 0.04, 0), bx('lack', Y, 0.05, Math.hypot(H, 1) - 0.1, 0.05, x * bw * 0.62, H / 2, 0, Math.atan2(1, H))); }
  // 0.5.233: a real bucket belt. The rising buckets (open side up) hang on the +x side, the empty ones come down upside down on −x,
  // the side the material leaves to. Both belts are part of the modules; the buckets are modules of their own that slide by one pitch.
  const RB = 0.22, HB = t === 'srad_b' ? 0.38 : 0.3, YD = 2.0; // belt distance from the middle, half bucket width, height of the upper drum
  for (const x of [-1, 1]) tp.push(bx('eisen', BE, 0.02, H, HB * 2 + 0.08, x * RB, H / 2, 0)); const tw = merged(tower, 'srTower_', tp);
  const lane = (n) => { const q = N(n, tower); q.rotation.y = -HP; return q; }, upN = lane('srUp'), dnN = lane('srDown'), per = H / TURM.pitch; // (turned: the runs of becher.js lie at −z / +z)
  const buckets = [...bucketRun(scene, upN, 1, per, TURM.pitch, RB, HB, 'srUp_'), ...bucketRun(scene, dnN, -1, per, TURM.pitch, RB, HB, 'srDn_')];
  const fill = (() => { const L = []; for (let i = 0; i < 7; i++) { const r = (k) => { const v = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return v - Math.floor(v); }, q = MB.CreateIcoSphere('f', { radius: 1, subdivisions: 1, flat: true }, scene), a = 0.055 + r(1) * 0.035; q.scaling.set(a * 1.3, a * 0.8, a); q.rotation.set(r(2) * 6, r(3) * 6, 0); q.position.set((i / 6 - 0.5) * (2 * HB - 0.16), 0.155 + r(4) * 0.05, -(RB + 0.075 + r(5) * 0.05)); L.push(q); }
    const q = MB.CreateBox('f', { width: 2 * HB - 0.03, height: 0.03, depth: 0.14 }, scene); q.position.set(0, 0.145, -(RB + 0.085)); L.push(q); const m1 = BABYLON.Mesh.MergeMeshes(L, true, true); m1.name = 'srFill'; m1.parent = upN; m1.material = M.load; m1.isPickable = false; m1.alwaysSelectAsActiveMesh = true; m1.isVisible = false; return m1; })();
  // 0.5.234: small lamps up the tower (every third module) and a pair of floodlights about 6 m over the pit floor, facing the machine
  const LW = '#fff1cf', lampT = merged(tower, 'srLampT_', [bx('glow', '#2c2f32', 0.1, 0.2, 0.28, bw * 0.62 + 0.11, 1, -0.5), bx('glow', LW, 0.02, 0.15, 0.22, bw * 0.62 + 0.17, 0.99, -0.5)]);
  const flood = N('srFlood', root); { const o = []; o.push(bx('glow', '#d9a01c', 0.08, 0.08, 1.3, bw * 0.62 + 0.1, 0, 0)); for (const z of [-0.42, 0.42]) o.push(bx('glow', '#2c2f32', 0.16, 0.3, 0.42, bw * 0.62 + 0.22, 0, z, 0, 0, -0.35), bx('glow', '#ffffff', 0.02, 0.24, 0.35, bw * 0.62 + 0.305, -0.03, z, 0, 0, -0.35)); merged(flood, 'srFloodL_', o); }
  // boot on the pit floor (y 0 = floor): the pit belt drops into it, the buckets scoop it out
  const boot = N('srBoot', root); { const o = [], B = 0.5; o.push(bx('lack', Y, 2 * B, 0.24, 0.05, 0, 0.12, -0.5), bx('lack', Y, 2 * B, 0.62, 0.05, 0, 0.31, 0.5), bx('eisen', G, 2 * B, 0.04, 1, 0, 0.02, 0)); for (const x of [-1, 1]) o.push(bx('lack', Y, 0.05, 0.62, 0.62, x * B, 0.31, 0.2), bx('lack', Y, 0.05, 0.24, 0.4, x * B, 0.12, -0.3), bx('eisen', G, 0.1, 0.2, 0.2, x * (B + 0.03), 0.3, 0.2)); o.push(bx('eisen', G, 2 * B + 0.06, 0.05, 0.08, 0, 0.63, 0.5)); merged(boot, 'srBoot_', o); }
  // Kopf am Grubenrand: Umlenkung, kurzes Band nach außen, Schaltkasten
  const head = N('srHead', root), w = S.beltV - S.outV, hp = []; // w = Weg bis zur Abgabe
  // the belts run on above the rim, over the drum under a hood; there the buckets tip over and a steep chute leads down to the discharge belt
  for (const x of [-1, 1]) hp.push(bx('eisen', BE, 0.02, YD, HB * 2 + 0.08, x * RB, YD / 2, 0));
  hp.push(cy('blank', ST, 2 * RB, HB * 2 + 0.1, 0, YD, 0, HP), cy('blank', ST, 0.1, 1.24, 0, YD, 0, HP), cy('lack', '#3d6073', 0.34, 0.5, 0, YD, -0.92, HP), bx('lack', '#b9bcb8', 0.3, 0.36, 0.22, 0, YD, -0.62));
  { const g = '#b9bcb8', hx = 0.56, hz = 0.53, y0 = 1.62, y1 = 2.62, ym = (y0 + y1) / 2, h = y1 - y0; for (const z of [-1, 1]) hp.push(bx('lack', g, 2 * hx, h, 0.03, 0, ym, z * hz)); hp.push(bx('lack', g, 0.03, h, 2 * hz, hx, ym, 0), bx('lack', g, 0.03, h * 0.55, 2 * hz, -hx, y1 - h * 0.275, 0), bx('lack', g, 2 * hx + 0.08, 0.04, 2 * hz + 0.08, 0, y1, 0));
    for (const z of [-1, 1]) hp.push(bx('lack', Y, 2 * hx + 0.06, 0.09, 0.06, 0, y0, z * hz)); hp.push(bx('lack', Y, 0.06, 0.09, 2 * hz, hx, y0, 0)); }
  const CH = [[-0.44, 1.84], [-1.02, 0.78]], cl = Math.hypot(CH[1][0] - CH[0][0], CH[1][1] - CH[0][1]), ca = Math.atan2(CH[1][1] - CH[0][1], CH[1][0] - CH[0][0]), cx0 = (CH[0][0] + CH[1][0]) / 2, cy0 = (CH[0][1] + CH[1][1]) / 2;
  hp.push(bx('blank', ST, cl, 0.025, 0.66, cx0, cy0, 0, 0, 0, ca)); for (const z of [-1, 1]) hp.push(bx('lack', Y, cl, 0.26, 0.03, cx0 - 0.09, cy0 + 0.05, z * 0.34, 0, 0, ca));
  for (const x of [-1, 1]) for (const z of [-1, 1]) hp.push(bx('lack', Y, 0.12, 1.75, 0.12, x * bw * 0.62, 0.8, z * 0.5));
  // discharge belt: level with the belts outside; the one that joins runs straight on, otherwise it ends round its own drum
  const hl = w - 0.66, hd = (nOut) => own(head, { len: hl, nOut, legs: [{ s: hl / 2 - 0.5, len: 0.33 }] }, -w + hl / 2, 0, 0, -HP), ends = [hd(false), hd(true)]; ends[1].setEnabled(false);
  // 0.5.237: second outlet of the fast SR 100: a branch chute out of the hood onto a second belt further along the rim (built when it is needed)
  let two = null; const second = () => { two = N('srHead2', root); two.position.set(S.beltV, p.ry, S.zT);
    const mk = (nOut) => own(two, { len: hl, nOut, legs: [{ s: hl / 2 - 0.5, len: 0.33 }, { s: -hl / 2 + 0.35, len: 0.33 }] }, -w + hl / 2, 0, OUT2, -HP), e = [mk(false), mk(true)]; e[1].setEnabled(false); two.ends = e;
    const a = V(-0.36, 1.78, 0.42), b = V(-0.98, 0.8, OUT2), d = b.subtract(a), l = d.length(), c = a.add(b).scale(0.5), o = N('srArm2', two); o.position = c; o.rotation.set(-Math.asin(d.y / l), Math.atan2(d.x, d.z), 0);
    merged(o, 'srChute2_', [bx('blank', ST, 0.5, 0.025, l + 0.1, 0, -0.14, 0), bx('lack', Y, 0.03, 0.3, l + 0.1, -0.26, 0, 0), bx('lack', Y, 0.03, 0.3, l + 0.1, 0.26, 0, 0), bx('lack', '#b9bcb8', 0.55, 0.03, l * 0.6, 0, 0.16, -l * 0.18)]);
    merged(two, 'srHead2_', [bx('lack', Y, 0.7, 0.4, 0.05, -1.0, 0.74, OUT2 - 0.32), bx('lack', Y, 0.7, 0.4, 0.05, -1.0, 0.74, OUT2 + 0.32), bx('lack', Y, 0.05, 0.4, 0.66, -0.66, 0.74, OUT2)]); };
  hp.push(bx('lack', '#b9bcb8', 0.4, 0.95, 0.7, -w + 0.8, 0.55, -bw * 0.45 - 0.75), bx('lack', Y, 0.3, 0.5, 0.5, -w + 0.8, 0.02, -bw * 0.45 - 0.75), bx('glow', '#58e07a', 0.06, 0.07, 0.07, -w + 0.58, 0.85, -bw * 0.45 - 0.85), bx('glow', '#ff9a20', 0.16, 0.16, 0.16, 0, 2.72, 0));
  merged(head, 'srHead_', hp);
  // Brocken auf allen Bändern
  const rock = MB.CreateIcoSphere('srRock', { radius: 1, subdivisions: 1, flat: true }, scene); rock.parent = root; rock.material = M.load; rock.isPickable = false; rock.alwaysSelectAsActiveMesh = true;
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); }, cs = t === 'srad_b' ? 0.15 : 0.11, rocks = [], I = m.info;
  for (const [k, n] of [['boom', 40], ['arm', 34], ['fall', 10], ['band', 150], ['boot', 14], ['chute', 26], ['head', 44], ...(t === 'srad_b' ? [['chute2', 20], ['head2', 34]] : [])]) for (let i = 0; i < n; i++) rocks.push({ k, f: (i + rnd(i, 7) * 0.6) / n, o: rnd(i, 3) - 0.5, s: cs * (['band', 'chute', 'head', 'chute2', 'head2'].includes(k) ? 0.62 : 1) * (0.6 + rnd(i, 5) * 0.75), r: rnd(i, 9) * 6 });
  const buf = new Float32Array(rocks.length * 16); rock.thinInstanceSetBuffer('matrix', buf, 16, false);
  const st = { t: 0, w: 0, run: 0, n: -1, lay: -1, by: 0, flow: 0, out: 0, eye: 1e9 }, load = new BucketLoad(), trail = new Trail(), q = new BABYLON.Quaternion(), mt = new BABYLON.Matrix(), sc = V(0, 0, 0), pv = V(0, 0, 0);
  const setTower = (bottom) => { // Module von der Sohle bis zum Rand
    const n = Math.max(1, Math.ceil((p.ry - bottom) / 2)); tower.position.y = p.ry + 0.02; if (n === st.n) return; st.n = n;
    const b = new Float32Array(n * 16); for (let i = 0; i < n; i++) { BABYLON.Matrix.TranslationToRef(0, -2 * (i + 1), 0, mt); mt.copyToArray(b, i * 16); }
    { const k = Math.ceil(n / 3), l = new Float32Array(k * 16); for (let i = 0; i < k; i++) { BABYLON.Matrix.TranslationToRef(0, -2 * (i * 3 + 1), 0, mt); mt.copyToArray(l, i * 16); } for (const x of lampT) { x.thinInstanceSetBuffer('matrix', l, 16, true); x.alwaysSelectAsActiveMesh = true; } }
    for (const x of tw) { x.thinInstanceSetBuffer('matrix', b, 16, true); x.alwaysSelectAsActiveMesh = true; } st.eye = 1e9; };
  // bucket modules and filled buckets around the eye (one module more than the lattice: it runs up into the hood)
  const setBuckets = (eyeY) => {
    if (Math.abs(eyeY - st.eye) > 4 || st.nb !== st.n) { st.eye = eyeY; st.nb = st.n; const ys = []; for (let k = 0; k <= st.n; k++) { const y = -2 * k; if (Math.abs(y + 1 - eyeY) < TURM.near) ys.push(y); }
      for (const [list, off] of [[buckets.filter((x) => x.parent === upN), 0], [buckets.filter((x) => x.parent === dnN), 2]]) for (const x of list) { const b = new Float32Array(Math.max(1, ys.length) * 16); ys.forEach((y, i) => { BABYLON.Matrix.TranslationToRef(0, y + off, 0, mt); mt.copyToArray(b, i * 16); }); x.thinInstanceSetBuffer('matrix', b, 16, true); x.thinInstanceCount = ys.length; x.isVisible = ys.length > 0; x.alwaysSelectAsActiveMesh = true; } st.dirty = true; }
    if (st.dirty) { st.dirty = false; const ys = filledHeights(load.full, H - TURM.pitch, eyeY); fill.isVisible = ys.length > 0; if (ys.length) { const b = new Float32Array(ys.length * 16); ys.forEach((y, i) => { BABYLON.Matrix.TranslationToRef(0, y, 0, mt); mt.copyToArray(b, i * 16); }); fill.thinInstanceSetBuffer('matrix', b, 16, true); } }
  };
  // p.x/p.y/p.z wandern mit der Maschine, der Knoten selbst bleibt in der Feldmitte auf Geländehöhe
  const place = () => { root.position.set(p.ox, 0, p.oz); root.rotation.y = p.yaw; };
  place(); for (const x of [band, legs, tower, head, boot, flood]) x.position.x = S.beltV; tower.position.z = head.position.z = boot.position.z = flood.position.z = S.zT; head.position.y = p.ry;
  const sync = (dt, cam, matOf) => {
    if (p.two && !two) second();
    place(); const run = p.on && p.state === 'run', A = poseOf(p), fl = floorY(p), eye = cam ? Math.hypot(cam.x - p.x, cam.y - p.y, cam.z - p.z) : 0;
    st.run += ((run ? 1 : 0) - st.run) * Math.min(1, dt * (run ? 0.9 : 0.6)); if (!run && st.run < 0.004) st.run = 0; // läuft langsam an und aus
    const work = run && (p.si > 0 || p.lay > 0); st.flow += ((work && A.cut ? 1 : 0) - st.flow) * Math.min(1, dt * 0.7);
    if (eye < 90) m.drive(A.z); m.root.position.set(0, A.y, A.z); m.root.rotation.x = A.pitch; m.pose(A.yaw, A.luff);
    { // the discharge arm lifts and lowers so it stays just above the pit belt, also while the machine is on the ramp
      const chain = []; for (let n = m.arm; n && chain.length < 8; n = n.parent) chain.unshift(n); for (const n of chain) n.computeWorldMatrix(true);
      const len = SPECS[t].dl + 0.3, y = BABYLON.Vector3.TransformCoordinates(V(0, 0, -len), m.arm.getWorldMatrix()).y;
      m.arm.rotation.x = Math.max(-0.15, Math.min(0.65, m.arm.rotation.x + (st.by + 1.3 - y) / len * (st.lifted ? Math.min(1, dt * 2.5) : 1)));
      st.lifted = st.lay >= 0;
    }
    const seen = eye < 150; if (m.root.isEnabled() !== seen) m.root.setEnabled(seen); m.fine(eye < 42);
    // Band auf der Sohle sinkt am Ende jeder Scheibe mit
    const by = fl + 0.5; if (st.lay !== p.lay) { if (st.lay < 0) st.by = by; st.lay = p.lay; } st.by += Math.max(-dt * 0.5, Math.min(dt * 0.5, by - st.by)); if (Math.abs(by - st.by) > 4) st.by = by;
    band.position.y = st.by; legs.position.y = st.by - 0.16; legs.scaling.y = Math.max(0.3, st.by - 0.16 - (fl - sliceH(p))); setTower(st.by - 0.5); boot.position.y = st.by - 0.5; flood.position.y = Math.min(p.ry + 1.45, st.by + 6);
    if (matOf && p.lm && p.lm !== st.lm) { st.lm = p.lm; rock.material = fill.material = m.load.material = matOf(p.lm); }
    if (!seen && Math.hypot(cam.x - p.ox, cam.y - p.ry, cam.z - p.oz) > 90) return;
    st.t += dt * st.run; m.spin(dt * st.run * 0.63 * (1 + 0.45 * (Math.max(p.g || 1, p.bo || 1) - 1)), st.flow); 
    { // the buckets: full ones travel up with the belt, tip out under the hood
      const nb = (st.n + 1) * per, first = !load.full.length; load.size(nb, false); if (first && work && p.lay > 0) load.size(nb, true); if (first) st.dirty = true;
      // what the wheel dug travels along the pit belt first (2.2 m/s) and only then reaches the buckets
      if (first && work) trail.fill(st.flow = 1); trail.push(dt * st.run, st.flow);
      if (load.step(dt * st.run * TURM.speed, trail.at((z1 - A.z) / 2.2) > 0.3)) st.dirty = true;
      upN.position.y = load.ph; dnN.position.y = -load.ph; st.out += (load.out - st.out) * Math.min(1, dt * 3); setBuckets((cam ? cam.y : p.ry) - tower.position.y); }
    // Brocken
    m.root.computeWorldMatrix(true); for (const n of [m.sup, m.boom, m.disc, m.arm]) n.computeWorldMatrix(true); root.computeWorldMatrix(true);
    const inv = BABYLON.Matrix.Invert(root.getWorldMatrix()), Wb = m.boom.getWorldMatrix().multiply(inv), Wa = m.arm.getWorldMatrix().multiply(inv), tip = BABYLON.Vector3.TransformCoordinates(V(0, 0, -SPECS[t].dl - 0.3), Wa);
    const any = Math.max(st.flow, st.run * 0.0) , TC = BABYLON.Vector3.TransformCoordinatesToRef;
    rocks.forEach((c, i) => { let s = c.s * (c.k === 'boom' ? st.flow : c.k === 'chute' || c.k === 'head' ? st.out : c.k === 'chute2' || c.k === 'head2' ? (p.two ? st.out : 0) : c.k === 'band' ? 1 : c.k === 'boot' ? Math.min(1, trail.at((z1 - A.z) / 2.2) * 1.5) : any); const v = st.t * 2.2;
      if (s > 0.01) { if (c.k === 'boom') { const f = (c.f + v / I.ze) % 1; pv.set(c.o * I.beltW * 0.6, I.beltY, I.ze * (1 - f)); TC(pv, Wb, pv); }
        else if (c.k === 'arm') { const f = (c.f + v / SPECS[t].dl) % 1; pv.set(c.o * I.beltW * 0.6, I.armY, 1 - (SPECS[t].dl + 1.2) * f); TC(pv, Wa, pv); }
        else if (c.k === 'fall') { const f = (c.f + st.t * 1.5) % 1; pv.set(tip.x + c.o * 0.4, tip.y - f * f * Math.max(0, tip.y - st.by), tip.z + c.o * 0.3); }
        else if (c.k === 'band') { const len = z1 - 0.1 - A.z, f = (c.f + v / 12) % 1, d = f * 12 - len; s = d > 0.4 ? 0 : c.s * Math.min(1, trail.at(f * 12 / 2.2) * 1.5); pv.set(S.beltV + c.o * BB * 0.75, st.by + 0.04 + Math.abs(c.o) * 0.08 - (d > 0 ? 3.4 * d * d : 0), A.z + f * 12); } // over the end drum into the boot
        else if (c.k === 'boot') { const a = c.f * 6.28 * 3; s *= 1.5; pv.set(S.beltV + c.o * 0.8, st.by - 0.4 + (0.5 - Math.abs(c.o)) * 0.22 + Math.sin(st.t * 5 + a) * 0.012, S.zT - 0.12 + Math.cos(a) * 0.26); }
        else if (c.k === 'chute') { const f = (c.f + st.t * 1.7) % 1, g = f * (0.35 + 0.65 * f); pv.set(S.beltV + CH[0][0] + (CH[1][0] - CH[0][0]) * g - 0.05, p.ry + CH[0][1] + (CH[1][1] - CH[0][1]) * g + 0.05, S.zT + c.o * 0.5); }
        else if (c.k === 'chute2') { const f = (c.f + st.t * 1.7) % 1, g = f * (0.35 + 0.65 * f); pv.set(S.beltV - 0.36 - 0.6 * g + c.o * 0.2, p.ry + 1.74 - 0.98 * g, S.zT + 0.42 + (OUT2 - 0.42) * g + c.o * 0.2); }
        else { const L = w - 0.95, f = (c.f + v * 0.55 / L) % 1; pv.set(S.beltV - 0.95 - L * f, p.ry + 0.54 + Math.abs(c.o) * 0.08, S.zT + (c.k === 'head2' ? OUT2 : 0) + c.o * BB * 0.75); } }
      BABYLON.Quaternion.RotationYawPitchRollToRef(c.r, c.r * 2, c.r * 3, q); sc.set(s, s * 0.8, s); BABYLON.Matrix.ComposeToRef(sc, q, pv, mt); mt.copyToArray(buf, i * 16); });
    rock.thinInstanceBufferUpdated('matrix');
  };
  // --- night: light cones in front of the lamps and the flashing beacon (meshes of their own, hidden by day)
  const cones = [], byNode = new Map(); for (const b of m.beams) { if (b.nd !== m.boom) continue; if (!byNode.has(b.nd)) byNode.set(b.nd, []); byNode.get(b.nd).push(b); }
  const addMat = (n) => { const x = new BABYLON.StandardMaterial(n, scene); x.disableLighting = true; x.emissiveColor = new BABYLON.Color3(1, 0.93, 0.76); x.alphaMode = 1; x.alpha = 0; x.backFaceCulling = false; x.disableDepthWrite = true; x.fogEnabled = false; return x; };
  const coneMat = addMat('srCone'), flashMat = addMat('srFlash'); flashMat.emissiveColor = new BABYLON.Color3(1, 0.5, 0.08);
  for (const [nd, list] of byNode) { const pos = [], col = [], ind = []; for (const b of list) { const l = 4.6 * b.s, r0 = 0.1 * b.s, r1 = 1.05 * b.s, c = Math.cos(b.rx), s = Math.sin(b.rx), n = 14;
      for (let i = 0; i < n; i++) for (const [f, r, a] of [[0, r0, 1], [0.35, r0 + (r1 - r0) * 0.35, 0.3], [1, r1, 0]]) { const w = i / n * 2 * Math.PI, x = Math.cos(w) * r, y = Math.sin(w) * r, z = 0.1 + f * l; pos.push(b.x + x, b.y + y * c - z * s, b.z + y * s + z * c); col.push(1, 1, 1, a); }
      const o = pos.length / 3 - n * 3; for (let i = 0; i < n; i++) for (const k of [0, 1]) { const A = o + i * 3 + k, B = o + (i + 1) % n * 3 + k; ind.push(A, B, A + 1, B, B + 1, A + 1); } }
    const q = new BABYLON.Mesh('srCones', scene), vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, colors: col, indices: ind }); vd.applyToMesh(q); q.hasVertexAlpha = true; q.parent = nd; q.material = coneMat; q.isPickable = false; q.setEnabled(false); cones.push(q); }
  const flash = MB.CreatePlane('srFlash', { size: 1.5 }, scene); { const n = 20, pos = [0, 0, 0], col = [1, 1, 1, 1], ind = []; for (let i = 0; i < n; i++) { const w = i / n * 2 * Math.PI; pos.push(Math.cos(w) * 0.7, Math.sin(w) * 0.7, 0); col.push(1, 1, 1, 0); ind.push(0, i + 1, (i + 1) % n + 1); } const vd = new BABYLON.VertexData(); Object.assign(vd, { positions: pos, colors: col, indices: ind }); vd.applyToMesh(flash); }
  flash.hasVertexAlpha = true; flash.billboardMode = 7; if (root.onDisposeObservable) root.onDisposeObservable.add(() => flash.dispose()); flash.material = flashMat; flash.isPickable = false; flash.setEnabled(false);
  let nt = 0;
  const night = (n, d, dt) => { st.night = n; const on = n > 0.02 && d < 140; if (cones[0].isEnabled(false) !== on) for (const c of cones) c.setEnabled(on); if (on) coneMat.alpha = 0.1 * n;
    nt = (nt + dt) % 1.1; const f = st.run > 0.05 && d < 140 ? Math.max(0, 1 - Math.abs(nt - 0.2) / 0.16) : 0; if (flash.isEnabled(false) !== f > 0) flash.setEnabled(f > 0); if (f > 0) flash.position = BABYLON.Vector3.TransformCoordinates(V(...m.beacon), m.sup.getWorldMatrix()); if (f > 0) flashMat.alpha = f * (0.25 + 0.55 * n); };
  // where it digs and where the yield drops onto the pit conveyor (world)
  const spots = () => { const R = SPECS[t].D / 2, TC = BABYLON.Vector3.TransformCoordinates; return { cut: TC(V(0, -R * 0.35, SPECS[t].L + R * 0.8), m.boom.getWorldMatrix()), drop: TC(V(S.beltV, st.by + 0.15, poseOf(p).z), root.getWorldMatrix()) }; };
  // the two real work lights: boom lamps on the cut, floodlight on the tower onto the machine, the belt and the pit floor (world position + direction)
  const lights = () => { const W = m.boom.getWorldMatrix(), TC = BABYLON.Vector3.TransformCoordinates, TN = BABYLON.Vector3.TransformNormal, b = m.beams.find((q) => q.nd === m.boom), [fx, fz] = toWorld(p, S.beltV + 1.1, S.zT - 0.2), f = V(fx, flood.position.y, fz);
    return [{ pos: TC(V(0, b.y + 0.3, b.z), W), dir: TN(V(0, -Math.sin(0.42), Math.cos(0.42)), W).normalize() }, { pos: f, dir: V(p.x, p.y + 0.8, p.z).subtract(f).normalize() }]; };
  // lamps that light the ground and the walls in the terrain shader (cheap). dark: at work in the dark, night: also the one at the rim
  const glows = (dark = 1, night = 1) => { const at = (v, l, y, r = 7) => { const [x, z] = toWorld(p, v, l); return { x, y, z, r: r * Math.sqrt(dark) }; }, L = [], A = poseOf(p);
    if (night > 0.3) L.push(at(S.outV + 0.8, S.zT, p.ry + 1.9)); if (dark < 0.08) return L;
    L.push(at(S.beltV + 0.6, S.zT - 0.3, st.by + 1.4, 8), at(S.beltV + 0.5, (z0 + z1) / 2, st.by + 1.8, 8), at(2.2, A.z, p.y + 2.4, 9), at(-2.2, A.z, p.y + 2.4, 9), at(0, A.z - S.tail, p.y + 2.6, 8));
    for (let i = 0; i < Math.ceil(st.n / 3); i++) { const y = p.ry - 2 * (i * 3 + 1) + 1; if (y > st.by + 2.5 && y < p.ry - 0.5) L.push(at(S.beltV + 0.9, S.zT - 0.5, y)); }
    return L; };
  const frames = () => { for (const n of [root, m.root, m.sup, m.boom]) n.computeWorldMatrix(true); return { sup: m.sup.getWorldMatrix().m, boom: m.boom.getWorldMatrix().m }; };
  root.metadata = { joined: (on, on2) => { ends[0].setEnabled(!on); ends[1].setEnabled(!!on); if (two) { two.ends[0].setEnabled(!on2); two.ends[1].setEnabled(!!on2); } }, sync, frames, tip: () => { for (const n of [root, m.root, m.sup]) n.computeWorldMatrix(true); return BABYLON.Vector3.TransformCoordinates(V(0, AIR[t] - m.sup.position.y, 0), m.sup.getWorldMatrix()); }, machine: m, seat: m.seat, pose: () => ({ yaw: m.sup.rotation.y, luff: -m.boom.rotation.x }), wheelAt: () => m.wheel.getAbsolutePosition(), st, night, spots, lights, glows };
  sync(0, null, null);
  return root;
}
