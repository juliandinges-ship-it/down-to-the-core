// Build mode: placing ladders, timber props, work lights, machines, belts and tracks.
import { setTbm } from '../render/tbm.js';
import { makeShaftLayer } from '../render/schacht.js';
import { SCHACHT, railSegs, liftSegs, lampsOf, rimPointsOf } from './schacht.js';
import { KRAN, kranOf, kranAt, kranFoot, kranFromFoot, kranCap } from './kran.js';
import { REACH, REACH_UP, farAim, standOff, redLine } from './vorschau.js';
import { buildClash, beltAt, roomAbove, bodyOf, shapesHit, depthAt, canMove, tooFarFull, onPoleOf } from './bauregeln.js';
import { ladderDims, ladderInView, ladderFoot, fitLadder, reachesTop, SECTION } from './leiter.js';
import { buildPlaceable, LIFT, setLiftGeometry, setEimerGeometry, EIMER, mergeUnder, setBeltSlope } from '../render/models.js';
import { addCaster, removeCaster, shadowGen } from '../render/geo.js';
import { Bundles } from '../render/buendel.js';
import { PLACEABLES, BUILD_GROUPS, rises } from '../data/catalog.js';
export { BUILD_GROUPS };
import { makeBed, makeRocks, arcOf, beltSize, ARC, BED_FLAT, rockThin } from '../render/belt.js';
import { BeltRibs, beltPace, beltPath, inPicture, RIB } from '../render/bandgurt.js';
import { newFlow, flowStep, colourOf, mixShares, weight, layer, FLOW } from '../render/bandfluss.js';
import { makeTrackLayer } from '../render/bahn.js';
import { makeSwitchViews } from '../render/weiche.js';
import { TOWER } from '../render/maschinen2.js';
import { deviceHit, MIN_TOP, FOOT_BELOW, liftColliders } from './hitbox.js';
import { guardPoints, standsFirm } from './standflaeche.js';
import { BELT_STAND } from './stand.js';
import { bechPowerY } from './netz.js';
import { makeBuckets } from '../render/becher.js';
import { makeMover, MOVING } from '../render/maschinen.js';
import { planCables } from './kabel.js';
import { pitJoints, pitAimed, pitTail, pickSide, onPit } from './gleisannahme.js';
import { INLINE, FIT, beltAimed, planInsert, planMerge } from './einbau.js';
import { gradePieces, railLine, splitHigh, steepest, underTrack, standsOf, highSolids, aimTrack, HIGH } from './gleishoehe.js';
import { trackPlace, runsAlong } from './weichen.js';
import { onRails, railObstacle, inTrack, besideTrack, footprint } from './gleisabstand.js';
import { NODE_TYPES, DEMAND, chargeOf } from './power.js';
import { drawCables, makeAirCable } from '../render/kabel.js';
import { AIR } from '../render/srad.js';
import { isSrad, sradDark, SRAD, fieldCheck, oldPit, fieldLoop, toWorld, toLocal, sradOut, OUT2, fieldHalf, pitColliders, dischargeBelt, rimPoints } from './srad.js';
import { RAIL, capOfCart, gapOf, isTrack, isVehicle, trackBed, openEnds, placeFrom, pieceLen, pointAt, nearest, connectedTrack, railLeg, railLegTo } from './rails.js';
import { pallets } from './palette.js';
import { heapNear, heapKg, shapeOf, PAL } from './haufen.js';
import { isBar } from '../render/barren.js';
import { isCrystal } from '../render/brocken.js';
import { isGem, under } from '../render/haufenform.js';
import { TB, lagOf, glide, standOn, signalOf, lampsOn, darkAt, lightsOf } from '../render/fraese.js';
const shareOf = (mix, m) => { let t = 0; for (const k in mix) t += mix[k]; return t > 0 ? (mix[m] || 0) / t : 1; };
import { ports, capOf, PIT_REACH, PIT_DOCK, HOPPER_REACH, HOPPER_DOCK, MERGE_REACH, MERGE_DOCK, LAGER_REACH, LAGER_DOCK, HOPPER_TOP, TOP_DOCK, liftDockDir, BAGGER, CART } from './logistics.js';
const LIFT_EDGE = 1.15; // a belt leaving a lift top starts this far from the shaft centre
import { PLACEABLES as PL_ALL, itemPrice } from '../data/catalog.js';
import { PortView, PORT_COL } from '../render/portview.js';
import { makeSigns } from '../render/schilder.js';
const STATIC_TYPES = new Set(['band', 'becherwerk', 'trichter', 'sieb', 'brecher', 'sortierer2', 'sortierer3', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3', 'pumpe', 'generator', 'verteiler', 'strommast', 'akku', 'geothermie', 'leiter', 'grubenlampe']); // (baustrahler not: its light hangs on the lamp head part)
// flat or small pieces: no shadow (each caster is drawn once more per shadow cascade)
const CABLE_H = { generator: 0.6, windrad: 0.8, solar: 0.4, akku: 1.4, bleispeicher: 1.7, geothermie: 1.6 };
const NO_SHADOW = new Set(['band', 'gleis', 'gleis_kurve', 'grubenlampe', 'leiter']);
const BACK = new Set(['band', 'sieb', 'brecher', 'teiler', 'sortierer2', 'sortierer3', 'ofen1', 'ofen2', 'ofen3']); // what a belt can be led to from behind, starting at its inlet
export const BELT_MAX_DEG = 30, BELT_MAX_LEG = 8; // inclined belts: max angle, height that the mouse wheel sets (stands reach further: BELT_STAND)
export const ROUTE_MAX = 60; // metres per click
export const STEIL_MIN_DEG = 30, STEIL_MAX_DEG = 80; // steep belt: angle range
const ROUTE = new Set(['gleis', 'band', 'steilband']); // built as a route: click start, click target
const BECHER_MAX = 60;
// you dig past these: rungs, lamps and rails are no obstacle, and the shafts of lifts and cranes are dug from above
const DIG_PAST = new Set(['leiter', 'grubenlampe', 'gleis', 'gleis_kurve', 'aufzug', 'eimerzug']);
const FLOW_TYPES = new Set(['raeumer', 'trichter', 'band', 'becherwerk', 'sieb', 'brecher', 'sortierer2', 'sortierer3', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3', 'tbm', 'bagger', 'srad_a', 'srad_b']);

// lamp normal packed into the placed object's h field (keeps the save format unchanged)
const encodeNormal = (n) => Math.round((n[0] + 1) * 50) * 10201 + Math.round((n[1] + 1) * 50) * 101 + Math.round((n[2] + 1) * 50);
const decodeNormal = (h) => { h = Math.round(h || 0); if (!h) return [0, 1, 0]; const x = Math.floor(h / 10201), y = Math.floor((h % 10201) / 101), z = h % 101; const v = [x / 50 - 1, y / 50 - 1, z / 50 - 1]; const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };
function orientToNormal(node, n) {
  const up = new BABYLON.Vector3(0, 1, 0), N = new BABYLON.Vector3(n[0], n[1], n[2]).normalize();
  const axis = BABYLON.Vector3.Cross(up, N); const ang = Math.acos(Math.max(-1, Math.min(1, BABYLON.Vector3.Dot(up, N))));
  node.rotationQuaternion = axis.lengthSquared() < 1e-6 ? (ang > 1 ? BABYLON.Quaternion.RotationAxis(new BABYLON.Vector3(1, 0, 0), Math.PI) : BABYLON.Quaternion.Identity()) : BABYLON.Quaternion.RotationAxis(axis.normalize(), ang);
}

// collision pieces of a belt: body from just under the rollers up to the belt surface (+0.5 m over p.y at the ports)
// tunnel excavator: two bars along the crawler tracks, together as wide (2 m) and long as the machine, and one for the boom in front.
// lag: how far the machine you see is still behind the place the logic has reached
export function baggerColliders(p, lag = 0) {
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), at = (side, along) => [p.x + fz * side + fx * (along - lag), p.z - fx * side + fz * (along - lag)], b = { minY: p.y - 1.6, maxY: p.y + 2.4, prop: true };
  return [...[-0.45, 0.45].map((side) => ({ seg: [...at(side, -1.1), ...at(side, 1.35)], r: 0.58, ...b })), { seg: [...at(0, 1.5), ...at(0, 2.7 + lag)], r: 0.45, ...b }];
}
// height of the solid body over the track (measured: cart 1.06 m, loco 1.40 m)
export const vehicleTop = (t, big) => (t === 'lok' ? 1.65 : big ? 1.55 : 1.2);
export function beltColliders(p, J = {}) {
  const P = ports(p), l0 = p.len || 2, c = Math.sin(p.yaw || 0), d = Math.cos(p.yaw || 0), m = (p.h || 0) / l0, ci = J.cIn || 0, co = J.cOut || 0, out = [];
  const A = { x: P.in.x + c * ci, y: P.in.y + m * ci, z: P.in.z + d * ci }, E = { x: P.out.x - c * co, y: P.out.y - m * co, z: P.out.z - d * co }, L = Math.hypot(E.x - A.x, E.z - A.z), n = Math.max(1, Math.ceil(L / 1.5));
  // round bends: short straight pieces along the arc
  for (const e of [0, 1]) { const Q = arcOf(J, e, l0, p.h || 0); if (!Q) continue; const k = Math.max(2, Math.ceil(Q.B / 0.5)), w = (t) => { const q = Q.at(t)([0, 0, 0], 1); return [p.x + q[0] * d + q[2] * c, p.y + q[1], p.z - q[0] * c + q[2] * d]; };
    for (let i = 0; i < k; i++) { const a = w(i / k), b = w((i + 1) / k); out.push({ seg: [a[0], a[2], b[0], b[2]], r: 0.34, maxY: Math.max(a[1], b[1]) + 0.03, under: Math.min(a[1], b[1]) - 0.16, belt: true }); } }
  for (let k = 0; k < n; k++) {
    const t0 = k / n, t1 = (k + 1) / n;
    const y0 = A.y + (E.y - A.y) * t0 + 0.5, y1 = A.y + (E.y - A.y) * t1 + 0.5;
    out.push({ seg: [A.x + (E.x - A.x) * t0, A.z + (E.z - A.z) * t0, A.x + (E.x - A.x) * t1, A.z + (E.z - A.z) * t1], r: 0.34, maxY: Math.max(y0, y1) + 0.03, under: Math.min(y0, y1) - 0.16, belt: true });
  }
  return out;
}

// steep belt (0.5.195): short pieces along the slanted line, each with its own height band – you can walk under the high part,
// but not through the belt itself (side walls are ~0.2 m over the surface)
export function steilColliders(p) {
  const l = p.len || 2, h = p.h || 0, sn = Math.sin(p.yaw || 0), cs = Math.cos(p.yaw || 0), real = Math.hypot(l, h), n = Math.max(1, Math.ceil(real / 0.6)), out = [];
  const at = (t) => [p.x + sn * l * (t - 0.5), p.z + cs * l * (t - 0.5), p.y + h * (t - 0.5) + 0.5];
  for (let k = 0; k < n; k++) { const a = at(k / n), b = at((k + 1) / n); out.push({ seg: [a[0], a[1], b[0], b[1]], r: 0.34, maxY: Math.max(a[2], b[2]) + 0.25, under: Math.min(a[2], b[2]) - 0.16, belt: true }); }
  return out;
}

// 0.5.229: a wooden ladder is solid – three slices following its lean (the ledge at its top stays free)
export function ladderColliders(p) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), { n, k } = ladderDims(p), cuts = []; for (let i = 0; i < 3 * n; i++) cuts.push([i, i === 3 * n - 1 ? i + 0.75 : i + 1]);
  return cuts.map(([a, b]) => ({ obb: true, x: p.x, z: p.z, c, s, x0: -0.27, x1: 0.27, z0: a * k - 0.04, z1: b * k + 0.04, minY: p.y + a - 0.05, maxY: p.y + b }));
}

// ladder on the corner of a silo (0.5.142): foot and climbing direction; on top you stand on the steel grid over the mouth
const SILO_LAD = { a: -Math.PI * 0.75, r: 1.42 };
export function siloLadder(p) { const a = SILO_LAD.a + p.yaw, s = Math.sin(a), c = Math.cos(a); return { x: p.x + s * SILO_LAD.r, z: p.z + c * SILO_LAD.r, fx: -s, fz: -c, yaw: a }; }
// floors on top: the grid and the step next to the ladder – only for someone who is already up there (from below you climb through)
export function siloFloors(placed, x, y, z) {
  const out = []; for (const p of placed || []) { const f = p.y + TOWER.rim; if (p.t !== 'lager' || !p.top || y < f - 0.2 || Math.hypot(p.x - x, p.z - z) > 4) continue; const q = siloLadder(p);
    out.push({ x: p.x, y: f, z: p.z, yaw: q.yaw, half: 0.8 }, { x: p.x - q.fx * 1.2, y: f, z: p.z - q.fz * 1.2, yaw: q.yaw, half: 0.5 }); }
  return out;
}

export class Builder {
  constructor(scene, grid, game, colliders) {
    this.scene = scene; this.grid = grid; this.game = game; this.col = colliders;
    this.objs = [];           // parallel to state.placed: { node, light, collider }
    this.active = false; this.selId = null; this.rot = 0;
    this.ghost = null; this.ghostType = null; this.ghostH = 0; this.valid = false; this.target = null; this.hoverIndex = -1;
    const gm = (name, c) => { const m = new BABYLON.StandardMaterial(name, scene); m.diffuseColor = c.scale(0.25); m.emissiveColor = c.scale(0.5); m.specularColor = BABYLON.Color3.Black(); m.alpha = 0.55; m.disableLighting = false; return m; };
    this.ghostOk = gm('ghostOk', new BABYLON.Color3(0.3, 1, 0.45));
    this.ghostBad = gm('ghostBad', new BABYLON.Color3(1, 0.3, 0.25));
    // 0.5.129: aim ring on the ground (always on top, green = can build, red = cannot, grey = no target) + dock ring (cyan, pulsing)
    const ringMat = (n) => { const q = new BABYLON.StandardMaterial(n, scene); q.disableLighting = true; q.emissiveColor = new BABYLON.Color3(1, 1, 1); q.alpha = 0.9; return q; };
    const mkRing = (name, d, th, mat) => { const r = BABYLON.MeshBuilder.CreateTorus(name, { diameter: d, thickness: th, tessellation: 28 }, scene); r.material = mat; r.isPickable = false; r.renderingGroupId = 1; r.setEnabled(false); return r; };
    this.ringMat = ringMat('buildRingMat'); this.ring = mkRing('buildRing', 1.0, 0.07, this.ringMat);
    this.dockMat = ringMat('buildDockMat'); this.dockMat.emissiveColor = new BABYLON.Color3(0.2, 0.9, 1); this.dockRing = mkRing('buildDockRing', 0.9, 0.09, this.dockMat);
    // Two work lights exist from the start and are moved to the nearest lamps. Adding/removing lights
    // would force every material to recompile its shaders (long freeze, can even crash weak GPUs).
    this.workLights = [0, 1].map((i) => {
      const L = new BABYLON.SpotLight('workLight' + i, new BABYLON.Vector3(0, -50, 0), new BABYLON.Vector3(0, -1, 0), 1.5, 2, scene);
      L.intensity = 0; L.range = 26; L.diffuse = new BABYLON.Color3(1, 0.95, 0.82); L.specular = new BABYLON.Color3(0.35, 0.33, 0.3);
      return L;
    });
    for (const p of game.s.placed) this.objs.push(this.spawn(p));
  }

  // belt joints: where two belts meet at a bend or a change of slope, the later-built one gets a joint drum
  // over the seam (each joint exactly once, also after loading – the order in placed decides)
  // bendIn / bendOut: turn at that end (+ = right), nIn / nOut: a belt is connected there – both belts of a joint need these for their mitred ends
  beltJoints(p) {
    const placed = this.game.s.placed, me = placed.indexOf(p), P = ports(p), J = { hubIn: false, hubOut: false, bendIn: 0, bendOut: 0, nIn: false, nOut: false, eIn: 0, eOut: 0 }; let bIn = null, bOut = null;
    const dir = (q) => [Math.sin(q.yaw), Math.cos(q.yaw), (q.h || 0) / (q.len || 2)], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const bent = (a, b) => { const A = dir(a), B = dir(b); return A[0] * B[0] + A[1] * B[1] < 0.9994 || Math.abs(A[2] - B[2]) > 0.02; };
    const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < (p.srad ? 0.2 : 0.15) && Math.abs(a.y - b.y) < 0.15;
    const all = this.allBelts();
    for (const q of all) {
      const i = q.srad ? -1 : placed.indexOf(q); if (q === p || Math.hypot(q.x - p.x, q.z - p.z) > ((q.len || 2) + (p.len || 2)) / 2 + 0.5) continue;
      const Q = ports(q), older = !p.srad && (me < 0 || i < me); // (the excavator's own belt counts as the oldest: the one you lay carries the curve)
      // small height difference at a seam (up to 15 cm is still 'connected'): both belts move their end half-way, so the surfaces meet without a step (0.5.182, visual only)
      if (near(Q.out, P.in) && !J.eIn) { const dy = Q.out.y - P.in.y; if (Math.abs(dy) > 0.002) J.eIn = Math.round(dy * 5e3) / 1e4; }
      if (near(P.out, Q.in) && !J.eOut) { const dy = Q.in.y - P.out.y; if (Math.abs(dy) > 0.002) J.eOut = Math.round(dy * 5e3) / 1e4; }
      if (near(Q.out, P.in)) { if (!J.nIn) { J.nIn = true; bIn = q; const d = wrap(p.yaw - q.yaw); J.bendIn = Math.abs(d) > 0.035 ? d : 0; } if (older && bent(q, p)) J.hubIn = true; }
      if (near(P.out, Q.in)) { if (!J.nOut) { J.nOut = true; bOut = q; const d = wrap(q.yaw - p.yaw); J.bendOut = Math.abs(d) > 0.035 ? d : 0; } if (older && bent(p, q)) J.hubOut = true; }
    }
    // round bends (0.5.142): how far before the joint the straight parts end, and the slope of the neighbour there
    if (bIn && this.roundable(P.in, bIn, p)) { const d = this.arcCut(bIn, p, J.bendIn); if (d) { J.cIn = d; J.mIn = dir(bIn)[2]; } }
    if (bOut && this.roundable(P.out, p, bOut)) { const d = this.arcCut(p, bOut, J.bendOut); if (d) { J.cOut = d; J.mOut = dir(bOut)[2]; } }
    return J;
  }
  // all belts, with the discharge belts of the excavators in front
  allBelts() { const out = []; for (const q of this.game.s.placed) if (isSrad(q.t)) { out.push(dischargeBelt(q)); if (q.two) out.push(dischargeBelt(q, 1)); } for (const q of this.game.s.placed) if (q.t === 'band') out.push(q); return out; }
  // only where exactly two belts meet, and not for steep belts (their side walls stay straight)
  roundable(at, a, b) {
    if (a.steil || b.steil) return false; let ins = 0, outs = 0;
    for (const q of this.allBelts()) { if (Math.hypot(q.x - at.x, q.z - at.z) > (q.len || 2) / 2 + 0.5) continue; const Q = ports(q); for (const [w, k] of [[Q.in, 1], [Q.out, 0]]) if (Math.hypot(w.x - at.x, w.z - at.z) < 0.15 && Math.abs(w.y - at.y) < 0.15) { if (k) ins++; else outs++; } }
    return ins === 1 && outs === 1;
  }
  // distance from the joint to the beginning of the arc – the same for both belts; 0 = straight on, too short or too sharp for an arc
  arcCut(a, b, bend) {
    const T = Math.tan(Math.abs(bend) / 2); if (!bend || Math.abs(bend) > 2.6) return 0;
    const S = this.allBelts(), room = (q, far) => { if (q.srad) return 1; /* (the chute needs its straight part) */ const w = ports(q)[far]; const busy = S.some((r) => { if (r.t !== 'band' || r === q || Math.hypot(r.x - w.x, r.z - w.z) > (r.len || 2) / 2 + 0.5) return false; const v = ports(r)[far === 'in' ? 'out' : 'in']; return Math.hypot(v.x - w.x, v.z - w.z) < 0.15; }); return (q.len || 2) * (busy ? 0.46 : 0.8); };
    const d = Math.min(Math.max(ARC * T, Math.min(0.35, 5 * T)), room(a, 'in'), room(b, 'out'));
    return d / T < beltSize().out + 0.06 ? 0 : Math.round(d * 1e4) / 1e4;
  }
  // a belt was added or removed: rebuild the belts whose ends look different now
  refreshBelts(at) {
    if (!this.scene) return; if (isSrad(at.t)) { this.refreshBelts(dischargeBelt(at)); if (at.two) this.refreshBelts(dischargeBelt(at, 1)); return; }
    if (at.t !== 'band') return; this.syncDischarge();
    const s = this.game.s.placed;
    // (the size of a bend depends on both belts, so a change may run on to the next neighbour)
    const todo = [at], seen = new Set([at]);
    while (todo.length) { const c = todo.shift();
      for (let i = 0; i < s.length; i++) { const q = s[i], o = this.objs[i]; if (q.t !== 'band' || seen.has(q) || !o || o.p !== q || Math.hypot(q.x - c.x, q.z - c.z) > ((q.len || 2) + (c.len || 2)) / 2 + 0.5) continue;
        if (JSON.stringify(this.beltJoints(q)) !== o.jSig) { seen.add(q); todo.push(q); this.despawn(o); this.objs[i] = this.spawn(q); } } }
  }

  spawn(p) {
    const o = this.spawn1(p);
    if (this.scene && this.scene.onBeforeActiveMeshesEvaluationObservable) {
      if (!this.bundles) { // equal machines are drawn together (render/buendel.js)
        const sg = shadowGen(), list = () => { const sm = sg && sg.getShadowMap && sg.getShadowMap(); return (sm && sm.renderList) || []; };
        this.bundles = new Bundles(this.scene, { caster: (m) => list().includes(m), addCaster, shadows: () => !!sg && !!this.sunOn && this.sunOn() });
        this.scene.onBeforeActiveMeshesEvaluationObservable.add(() => { const c = this.scene.activeCamera; this.bundles.update(this.scene.frustumPlanes, c && c.globalPosition); });
      }
      this.bundles.add(o);
    }
    return o;
  }
  spawn1(p) {
    const J = p.t === 'band' ? this.beltJoints(p) : {};
    const legs = p.t === 'band' ? this.beltLegs(p, J) : undefined;
    const node = buildPlaceable(this.scene, p.t === 'eimerzug' && p.el ? 'elektrokran' : p.t === 'lore' && p.big ? 'lore_gross' : p.t, { h: p.t === 'band' ? (p.h || 0) + (J.eOut || 0) - (J.eIn || 0) : p.h, big: p.big, lg: p.lg, len: p.len, r: p.r, a: p.a, steil: p.steil, legs, p, low: !p.top, ...J });
    // static objects: parts merged per material (fewer draw calls), world matrix frozen
    const isStatic = STATIC_TYPES.has(p.t);
    if (isStatic) mergeUnder(node, true);
    if (!isSrad(p.t)) { node.position.set(p.x, p.y + (p.t === 'band' ? ((J.eIn || 0) + (J.eOut || 0)) / 2 : 0), p.z); node.rotation.y = p.yaw; } // (an excavator's node stays in the middle of its field)
    if (p.t === 'grubenlampe') orientToNormal(node, decodeNormal(p.h));
    if (isStatic) { node.computeWorldMatrix(true); for (const m of node.getChildMeshes(false)) { m.computeWorldMatrix(true); m.freezeWorldMatrix(); } }
    if (NO_SHADOW.has(p.t)) for (const m of node.getChildMeshes(false)) removeCaster(m);
    const o = { node, light: null, collider: null, p, J, jSig: p.t === 'band' ? JSON.stringify(J) : '', legSig: legs ? legs.map((l) => l.s + ':' + l.len).join(',') : '' };
    for (const m of node.getChildMeshes(false)) m.dttcObj = o; // for aiming at placed objects
    if (p.t === 'tbm') { const y0 = p.oy ?? p.y, S = SCHACHT.S; node.scaling.setAll(S); o.collider = { x: p.x, z: p.z, r: 2.05, minY: p.y - 0.5, maxY: p.y + 5.4, prop: true }; this.col.push(o.collider);
      const c = Math.cos(p.yaw), sn = Math.sin(p.yaw); // the legs of the start frame
      o.colliders = [[-1.75, -0.8], [1.75, -0.8], [-1.75, 0.8], [1.75, 0.8]].map(([a, b]) => ({ x: p.x + (a * c + b * sn) * S, z: p.z + (-a * sn + b * c) * S, r: 0.2, minY: y0 - 0.5, maxY: y0 + 4, prop: true }));
      o.colliders.push({ obb: true, x: p.x, z: p.z, c, s: sn, x0: -2.38 * S, x1: -0.37 * S, z0: -0.33 * S, z1: 0.25 * S, minY: y0 - 0.5, maxY: y0 + 7.8, prop: true }); // the mast behind the drum
      this.col.push(...o.colliders); }
    if (isSrad(p.t)) { o.collider = { seg: [p.x, p.z, p.x, p.z + 0.1], r: SRAD[p.t].half, maxY: 0, minY: 0, prop: true }; const u = sradOut(p), T = toWorld(p, SRAD[p.t].beltV - 0.2, SRAD[p.t].zT); o.colliders = [{ seg: [T[0], T[1], u.x, u.z], r: 0.6, maxY: p.ry + 1, minY: p.ry - 1, prop: true }]; o.pit = pitColliders(p); o.colliders.push(...o.pit); this.col.push(o.collider, ...o.colliders); }
    if (MOVING.has(p.t) && this.scene) { o.mover = makeMover(this.scene, p.t, p); o.mover.root.parent = node; }
    if (p.t === 'becherwerk' && this.scene) { o.buckets = makeBuckets(this.scene, p.len); o.buckets.root.parent = node; }
    if (p.t === 'becherwerk') { o.collider = { x: p.x, z: p.z, r: 0.6, minY: p.y - FOOT_BELOW, maxY: p.y + Math.max(3, p.len || 3) + 1.7, prop: true };
      o.colliders = [{ obb: true, x: p.x, z: p.z, c: Math.cos(p.yaw || 0), s: Math.sin(p.yaw || 0), x0: -0.62, x1: 0.62, z0: -1.06, z1: -0.5, minY: p.y - FOOT_BELOW, maxY: p.y + MIN_TOP, prop: true }]; // the boot it is fed into (0.5.272)
      this.col.push(o.collider, ...o.colliders); }
    if (p.t === 'lager' && p.top) { // four posts and the spout: carts, belts and you pass underneath
      o.colliders = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), k = 0.88; const x = p.x + (a * c + b * s) * k, z = p.z + (b * c - a * s) * k; return { seg: [x, z, x, z + 0.02], r: 0.1, maxY: p.y + 2.4, prop: true }; }); // (the posts end at the ring beam)
      const q = siloLadder(p), at = (u, v) => [p.x + q.fx * u + q.fz * v, p.z + q.fz * u - q.fx * v]; // edge of the grid on three sides: walking on does not take you over it (a jump does)
      for (const [a, b] of [[[1.1, -1.1], [1.1, 1.1]], [[-1.1, 1.1], [1.1, 1.1]], [[-1.1, -1.1], [1.1, -1.1]]]) o.colliders.push({ seg: [...at(...a), ...at(...b)], r: 0.05, minY: p.y + TOWER.rim - 0.15, maxY: p.y + TOWER.rim + 0.6, prop: true });
      o.colliders.push({ seg: [p.x, p.z, p.x, p.z + 0.02], r: 1.0, maxY: p.y + TOWER.rim - 0.15, under: p.y + TOWER.shell, prop: true }); // the round body, felt on the ladder
      o.colliders.push({ seg: [p.x, p.z, p.x, p.z + 0.1], r: 0.3, minY: p.y - 2, maxY: p.y + 3, under: p.y + 1.5, prop: true }); for (const c of o.colliders) this.col.push(c);
    } else if (['raeumer', 'trichter', 'sieb', 'pumpe', 'luefter', 'brecher', 'sortierer2', 'sortierer3', 'zusammen', 'teiler', 'lager', 'ofen1', 'ofen2', 'ofen3', 'baustrahler'].includes(p.t)) { o.collider = deviceHit(p); this.col.push(o.collider); }
    if (p.t === 'band') {
      // the belt is an obstacle: walk around it, jump over it or crouch underneath where there is room (pieces of ≤ 1.5 m follow its slope)
      o.colliders = p.steil ? steilColliders(p) : beltColliders(p, J); for (const c of o.colliders) this.col.push(c);
      // material on the belt: one continuous bed (grows with the load) and many lumps riding along
      this.dressBelt(o, node, p, J);
    }
    if (['generator', 'verteiler', 'strommast', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie'].includes(p.t)) { o.collider = deviceHit(p); this.col.push(o.collider); }
    if (isTrack(p.t) && p.st) { o.colliders = highSolids(p); this.col.push(...o.colliders); }
    if (p.t === 'leiter') { o.colliders = ladderColliders(p); this.col.push(...o.colliders); } // 0.5.229: you cannot walk through a ladder
    if (p.t === 'aufzug') {
      o.lift = { p, y: Math.min(0, p.py || 0), bottom: this.scanBottom(p.x, p.y, p.z, p.yaw), target: null };
      o.lift.y = Math.max(o.lift.bottom, o.lift.y);
      setLiftGeometry(node, o.lift.y, o.lift.bottom);
      o.colliders = liftColliders(p); this.col.push(...o.colliders);
    }
    if (p.t === 'eimerzug') {
      o.colliders = kranOf(p).solid.map(([a, b, r]) => ({ seg: [...kranAt(p.x, p.z, p.yaw, ...a), ...kranAt(p.x, p.z, p.yaw, b[0], b[1] + 0.02)], r, maxY: p.y + 1.6, minY: p.y - 0.3, prop: true })); this.col.push(...o.colliders);
      o.eimer = { p, auto: 0, bottom: this.scanBottom(p.x, p.y, p.z, p.yaw, { max: EIMER.maxDepth }, 0.3), spd: 0, scanT: 0 };
      p.by = Math.max(o.eimer.bottom, Math.min(0, p.by || 0));
      setEimerGeometry(node, p.by, 0, p.by * 4);
    }
    if (p.t === 'baustrahler') {
      // light source just in front of the lens, aimed forward and tilted down like the lamp head
      node.computeWorldMatrix(true);
      const lp = (node.metadata && node.metadata.head) || node;
      lp.computeWorldMatrix(true);
      const c = Math.cos(0.45), s = Math.sin(0.45);
      const dir = new BABYLON.Vector3(Math.sin(p.yaw) * c, -s, Math.cos(p.yaw) * c);
      o.light = { pos: lp.getAbsolutePosition().add(dir.scale(0.08)), dir };
    }
    return o;
  }
  // material and running rubber of a belt: bed, lumps, path
  dressBelt(o, node, p, J) {
    const lp = (node.metadata && node.metadata.tilt) || node;
    const bl = Math.hypot(p.len || 2, p.h || 0), seed = Math.round((p.x + p.z) * 10);
    if (this.scene) { const Jl = { ...J, len: p.len || 2, h: p.h || 0, lg: p.lg || 0, steil: p.steil }; o.bed = makeBed(this.scene, bl, seed, Jl); if (o.bed.bow) { const w = o.bed.bow.mesh; w.parent = node; w.position.y = 0.005; w.isVisible = false; } o.bed.parent = lp; o.bed.position.y = 0.005; o.bed.isVisible = false; o.rocks = makeRocks(this.scene, bl, seed, Jl); o.newRocks = (kind) => { const q = makeRocks(this.scene, bl, seed, Jl, kind === 'bar', kind === 'bar' ? null : kind); q.mesh.parent = o.rocks.mesh.parent; return q; }; o.rocks.mesh.parent = lp; o.path = beltPath(bl, Jl); o.tilt = lp; o.run = 0; }
  }
  // the discharge belts of the excavators: built like every other belt and rebuilt when something joins or leaves
  syncDischarge() {
    if (!this.scene) return; const want = new Set(this.allBelts().filter((q) => q.srad)), have = this.dis || (this.dis = []);
    for (const o of have.slice()) if (!want.has(o.p) || JSON.stringify(this.beltJoints(o.p)) !== o.jSig) { o.node.dispose(false, false); have.splice(have.indexOf(o), 1); this.beltKey = null; }
    for (const p of want) if (!have.some((o) => o.p === p)) {
      const J = this.beltJoints(p), L = p.len, legs = [{ s: Math.min(L / 2 - 0.5, L / 2 - (J.cOut || 0) - 0.12), len: 0.33 }]; if (p.side) legs.push({ s: -L / 2 + 0.35, len: 0.33 });
      const node = buildPlaceable(this.scene, 'band', { h: (J.eOut || 0), len: L, legs, p, ...J }); mergeUnder(node, true); node.position.set(p.x, p.y + (J.eOut || 0) / 2, p.z); node.rotation.y = p.yaw;
      node.computeWorldMatrix(true); for (const m of node.getChildMeshes(false)) { m.computeWorldMatrix(true); m.freezeWorldMatrix(); m.isPickable = false; }
      const o = { node, p, J, jSig: JSON.stringify(J) }; this.dressBelt(o, node, p, J); have.push(o); this.beltKey = null;
    }
  }
  despawn(o) {
    if (o.collider) { const i = this.col.indexOf(o.collider); if (i >= 0) this.col.splice(i, 1); }
    for (const c of o.colliders || []) { const i = this.col.indexOf(c); if (i >= 0) this.col.splice(i, 1); }
    if (this.bundles) this.bundles.remove(o);
    if (o.node.metadata && o.node.metadata.kipp) o.node.metadata.kipp.end();
    o.node.dispose(false, false);
  }
  onCut(p, i) { const o = this.objs[i]; if (!o) return; this.despawn(o); this.objs[i] = this.spawn(p); this.standsAgain([{ x: p.x, z: p.z, r: 4 }]); }
  onPlaced(p) { this.standsAgain([{ x: p.x, z: p.z, r: pieceLen(p) || 2 }]); this.objs.push(this.spawn(p)); this.refreshBelts(p); if (isTrack(p.t) || p.t === 'band') this.legsOffTrack(p); }
  // a track or belt laid under a high belt: its legs there are left out
  legsOffTrack(p) { const s = this.game.s.placed; for (let i = 0; i < s.length; i++) if (s[i].t === 'band' && s[i] !== p && ((s[i].lg || 0) > 0.4 || s[i].steil) && Math.hypot(s[i].x - p.x, s[i].z - p.z) < pieceLen(p) + (s[i].len || 2)) this.fitTrestle(s[i], i); }
  onUnplaced(index) { this.standsAgain(); const o = this.objs[index]; if (o) { this.despawn(o); this.objs.splice(index, 1); if (o.p) this.refreshBelts(o.p); } }

  // how many (metres) of a part you could put up right now; with none, noWhy says what is missing (0.5.320: paid when placed)
  canGet(it) {
    const g = this.game, s = g.s, n = s.items[it.id] || 0, m = it.unit === 'm', why = g.lacks(it, m ? 0.1 : 1); this.noWhy = why;
    if (why) return n;
    return n + (rises(it.id) || it.needs ? 1 : m ? Math.floor(s.money / it.price * 10 + 1e-6) / 10 : Math.floor(s.money / it.price + 1e-6));
  }
  // what the build bar shows: only what you own (plus the piece in hand, so it does not vanish when used up)
  visible() {
    const s = this.game.s; if (!s.known) s.known = {};
    for (const k in s.items) if (s.items[k] > 0) s.known[k] = 1; // everything you have had once stays known
    // everything that can be built – unless its gear requirement is missing
    return PLACEABLES.filter((it) => (s.items[it.id] || 0) > 0 || it.id === this.selId || (ROUTE.has(it.id) && s.known && s.known[it.id]) || (!it.hidden && (!it.requires || s.gear.includes(it.requires)))); }
  groups() {
    const vis = new Set(this.visible().map((x) => x.id));
    return BUILD_GROUPS.map((g) => ({ id: g.id, items: g.items.filter((i) => vis.has(i)) })).filter((g) => g.items.length);
  }
  selected() { return PLACEABLES.find((x) => x.id === this.selId) || null; }
  select(id) { if (id !== this.selId) { this.selId = id; this.clearGhost(); this.cancelRoute(); } }
  toggle(on) {
    this.active = on ?? !this.active;
    if (!this.active) { this.clearGhost(); this.cancelRoute(); if (this.portView) this.portView.hide(); this.hoverIndex = -1; }
    else if (!this.selId || !this.visible().some((x) => x.id === this.selId)) { const av = this.visible(); this.selId = av.length ? av[0].id : null; }
  }
  // mouse wheel: through everything visible, group by group
  cycle(d) {
    const all = this.groups().flatMap((g) => g.items); if (!all.length) return;
    const i = all.indexOf(this.selId);
    this.select(all[((i < 0 ? 0 : i + d) % all.length + all.length) % all.length]);
  }
  rotate() { this.rot += Math.PI / 2; }
  // ghost look: drawn on top of the scene (so it is still seen when sunk in the ground or behind a wall), tinted green/red
  paintGhost(root, mat) { for (const m of root.getChildMeshes()) { m.material = mat; m.renderingGroupId = 1; m.isPickable = false; m.receiveShadows = false; } }
  // ring on the ground at the aimed spot + pulsing dock ring; 'idle' when nothing can be aimed at
  updateRing(aim) {
    if (!aim) aim = this.farPt || null;
    const on = this.active && !!this.selected();
    const T = this.target && typeof this.target.x === 'number' ? this.target : null;
    const pt = on ? (T || aim) : null;
    const now = performance.now() * 0.001, pul = 0.5 + 0.5 * Math.sin(now * 7);
    this.ghostOk.alpha = this.ghostBad.alpha = 0.55 + 0.15 * pul;
    if (!pt) { this.ring.setEnabled(false); this.dockRing.setEnabled(false); this.cross = 'idle'; return; }
    const has = !!this.target, ok = has && this.valid;
    this.cross = has ? (ok ? 'ok' : 'bad') : 'idle';
    this.ringMat.emissiveColor.set(ok ? 0.3 : has ? 1 : 0.7, ok ? 1 : has ? 0.3 : 0.7, ok ? 0.45 : has ? 0.25 : 0.7);
    this.ring.position.set(pt.x, pt.y + 0.04, pt.z); this.ring.scaling.setAll(1 + 0.06 * pul); this.ring.setEnabled(true);
    if (this.dockPt && ok) { this.dockRing.position.set(this.dockPt.x, this.dockPt.y + 0.06, this.dockPt.z); this.dockRing.scaling.setAll(0.8 + 0.5 * pul); this.dockRing.setEnabled(true); this.cross = 'dock'; }
    else this.dockRing.setEnabled(false);
  }
  clearGhost() { if (this.ghost) this.ghost.dispose(false, false); this.ghost = null; this.ghostType = null; }

  // aim: { x,y,z,n,dist } from main; camYaw; player pos
  update(aim, camYaw, px, py, pz) {
    const prevTarget = this.target;
    this.flipHint = this.canFlip() ? this.hoverIndex + 1 : 0; if (this.flipHint !== this.flipWas) { this.flipWas = this.flipHint; this.portT = 0; }
    this.target = null; if (this.active) this.hoverIndex = -1; this.dockPt = null; // (outside build mode hoverOnly keeps it between its looks, 10 a second; clearing it here made the key hints flicker, 0.5.318)
    if (!this.active) { this.ring.setEnabled(false); this.dockRing.setEnabled(false); this.cross = null; return; }
    // arrows at inputs/outputs (refreshed 5× per second)
    const now = performance.now();
    if (this.logi && (!this.portT || now - this.portT > 200)) {
      this.portT = now;
      if (!this.portView) this.portView = new PortView(this.scene);
      this.portView.show(this.portArrows(px, py, pz, prevTarget));
    }
    // tracks, carts and locos: a raised track in the line of sight counts, not the ground far below it (0.5.343)
    if (this.pickRay && !this.moving && (this.selId === 'gleis' || isVehicle(this.selId))) { const R = this.pickRay, h = aimTrack(this.game.s.placed, R.o, R.d, Math.min(R.len + 6, aim && aim.t !== undefined ? aim.t : R.len + 6)); if (h) aim = { ...(aim || {}), x: h.x, y: h.y, z: h.z, t: h.t, n: [0, 1, 0] }; }
    this.farPt = null; if (!aim && this.pickRay) aim = this.farPt = farAim(this.grid, this.pickRay, camYaw, px, py, pz); // looking past the ground in reach: the piece stays in front of you (0.5.348)
    this.computeHover(aim);
    if (this.moving) { this.hoverIndex = -1; if (!aim) { if (this.ghost) this.ghost.setEnabled(false); return; } return this.moving.p.t === 'trichter' ? this.updateMove(aim, camYaw, px, py, pz) : this.updateMoveAny(aim, camYaw, px, py, pz); }
    this.preview(aim, camYaw, px, py, pz);
  }
  // what the piece in hand would look like where you aim, and whether it may stand there → this.target, valid, reason
  preview(aim, camYaw, px, py, pz) {
    this.into = null; this.routeInto = false; const it = this.selected();
    if (!it) { if (this.ghost) this.ghost.setEnabled(false); this.hidePool(); return; }
    const count = this.canGet(it);
    if (!ROUTE.has(it.id)) { if (this.route) this.cancelRoute(); this.hidePool(); }
    if (it.id !== 'becherwerk') this.bechFoot = null;
    if (it.id !== 'trichter') this.snapDock = null;
    if (isSrad(it.id)) return this.updateSrad(it, count, camYaw, px, pz); // (shows its field in front of you, wherever you look)
    this.note = ''; let lad = null; const moving = !!this.game.s.placed.moving;
    if (INLINE[it.id] && !moving && this.previewInto(it, aim, px, py, pz, count)) return; // aimed at a belt: it goes into it (0.5.355)
    if (it.id === 'leiter') { const q = this.ladderExtend(count, px, py, pz, aim); if (q) return q; if (aim) { lad = this.ladderSpot(aim, camYaw, px, py, pz, count); aim = lad.aim; } }
    if (!aim) { if (this.ghost) this.ghost.setEnabled(false); this.hidePool(); return; }
    if (ROUTE.has(it.id)) return this.updateRoute(it, aim, camYaw, px, py, pz, count);
    let h = 0;
    const crane = it.id === 'eimerzug' || it.id === 'elektrokran', el = it.id === 'elektrokran';
    let yaw = lad ? lad.yaw : crane ? camYaw - Math.PI / 2 + this.rot : camYaw + this.rot;
    let onPole = null;
    if (it.id === 'verteiler') {
      const taken = (m) => this.game.s.placed.some((q) => q.m && q.t === 'verteiler' && Math.hypot(q.x - m.x, q.z - m.z) < 0.3);
      onPole = this.game.s.placed.find((m) => m.t === 'strommast' && Math.hypot(m.x - aim.x, m.z - aim.z) < 1.2 && Math.abs(m.y - aim.y) < 1.5 && !taken(m)) || null;
      if (onPole) { aim = { ...aim, x: onPole.x, y: onPole.y + 0.02, z: onPole.z, n: [0, 1, 0] }; yaw = camYaw + Math.PI + this.rot; }
    }
    if (it.id === 'lager') { const sn = this.siloSnap(aim); if (sn) { aim = { ...aim, x: sn.x, z: sn.z }; yaw = sn.yaw + Math.round((yaw - sn.yaw) / (Math.PI / 2)) * Math.PI / 2; } this.dockPt = sn ? { x: sn.x, y: aim.y, z: sn.z } : null; }
    // hopper: snaps to belt starts, free belt ends and (with a stand of the right height) to any point along a belt
    let lgS = 0;
    if (it.id === 'trichter') {
      const sn = this.hopperSnap(aim, yaw, null);
      if (sn) { aim = { ...aim, x: sn.x, y: sn.y + 0.02, z: sn.z, n: [0, 1, 0] }; yaw = sn.yaw; lgS = sn.lg; }
      const bt = sn ? null : this.railSide(aim, yaw, null, px, pz); if (bt) { aim = bt.aim; yaw = bt.yaw; lgS = bt.lg; } this.overRail = !!(bt && bt.lg); // aimed at a track: it goes beside it, and higher up if it is to fill carts
      this.snapDock = sn ? sn.dock : null; h = lgS; this.dockPt = sn ? { x: sn.x, y: sn.y, z: sn.z } : null;
    }
    // bucket elevator: reaches up to the original ground level above the aimed spot (3–60 m, paid by the metre)
    let bwLen = 0;
    if (it.id === 'becherwerk' && this.bechFoot) return this.updateBecherTop(it, count, aim);
    if (it.id === 'becherwerk') {
      // 1st click only sets the foot (the head is chosen with the 2nd click): the preview shows the way up to the surface
      h = bwLen = Math.max(3, Math.min(BECHER_MAX, Math.round((this.grid.heightAt(aim.x, aim.z) - aim.y) * 10) / 10));
    }
    // big machines keep clear of you, so you see them from outside and not from within (0.5.348)
    if (this.pickRay && !this.dockPt && !onPole && !lgS && !(it.id === 'trichter' && this.overRail)) { const q = standOff(this.grid, it.id, aim, camYaw, this.rot, px, pz); const no = (a) => this.clashOf({ t: it.id, top: 1, x: a.x, y: a.y, z: a.z, yaw }); if (q && (!no(q) || no(aim))) aim = q; } // (back to where you aim only if it fits there and not further off)
    let floor = aim.n[1] > 0.55;
    let reach = Math.hypot(aim.x - px, aim.z - pz) < REACH && Math.abs(aim.y - lgS * 0.7 - py) < REACH_UP;
    let liftTop = null, liftShaft = true;
    if (it.id === 'grubenlampe' || (lad && lad.ok)) floor = true; // walls and ceilings are fine; a ladder has found its own footing
    if (it.id === 'aufzug') {
      // headframe: top = highest ground just outside the footprint. No shaft needed beforehand –
      // dig it underneath (also standing on the platform); the lift always goes down as far as it is dug
      const c = Math.cos(yaw), sn = Math.sin(yaw), e = LIFT.half + 0.35;
      let top = -1e9;
      for (const [lx, lz] of [[-e, -e], [e, -e], [-e, e], [e, e]]) {
        const hx = aim.x + lx * c + lz * sn, hz = aim.z - lx * sn + lz * c;
        const r = this.grid.raycast(hx, py + 4, hz, 0, -1, 0, 12); if (r) top = Math.max(top, r.y);
      }
      if (top < -1e8) top = py;
      liftTop = top;
      this.shaftFree = -this.scanBottom(aim.x, top, aim.z, yaw); this.noDrop = this.shaftFree < 0.5 ? 'liftNoDrop' : '';
      floor = true; reach = Math.hypot(aim.x - px, aim.z - pz) < REACH;
    }
    // crane: you aim at its foot, the arm reaches away from you – the object's origin is under the bucket
    const foot = aim;
    if (crane) { const [x, z] = kranFromFoot(aim.x, aim.z, yaw, el); aim = { ...aim, x, z }; }
    const legsOk = !crane || this.eimerLegsOk(aim.x, aim.y, aim.z, yaw, el);
    // placing is allowed anywhere it stands; say so if the bucket / cage cannot go down from here
    if (crane) this.noDrop = -this.scanBottom(aim.x, aim.y, aim.z, yaw, { max: 3 }, 0.3) < 0.5 ? 'kranNoDrop' : '';
    else if (it.id !== 'aufzug') this.noDrop = '';
    if (this.rails && (isTrack(it.id) || isVehicle(it.id))) return this.updateRail(it, count, aim, camYaw, px, py, pz);
    const own = this.canBuild(aim.x, aim.z) && this.canBuild(foot.x, foot.z);
    const windClose = it.id === 'windrad' && this.game.s.placed.some((p) => p.t === 'windrad' && Math.hypot(p.x - aim.x, p.z - aim.z) < 7);
    const free = this.game.s.placed.every((p) => p === onPole || (it.id === 'lager' && (p.t === 'band' || isTrack(p.t) || isVehicle(p.t))) || Math.hypot(p.x - aim.x, p.z - aim.z) > 0.45 || Math.abs(p.y - aim.y) > 1); // (a silo may stand over a belt or track)
    // depth rules: wind turbines only outside, geothermal plants only where the rock is hot
    const depthHere = this.grid.heightAt(aim.x, aim.z) - aim.y;
    const depthOk = (it.id === 'windrad' || it.id === 'solar') ? depthHere < 2.5 : it.id === 'geothermie' ? depthHere >= 1000 : true;
    const standOk = it.id !== 'trichter' || !lgS || this.grid.solid(aim.x, aim.y - 0.02 - lgS - 0.12, aim.z);
    const need = it.id === 'becherwerk' ? 3 : 1;
    const rails = !onPole && onRails({ t: crane ? 'eimerzug' : it.id, el: el ? 1 : 0, top: 1, x: aim.x, y: liftTop !== null ? liftTop : aim.y, z: aim.z, yaw, lg: lgS, len: bwLen || undefined }, this.game.s.placed);
    const asPlaced = { t: crane ? 'eimerzug' : it.id, el: el ? 1 : 0, top: 1, x: aim.x, y: liftTop !== null ? liftTop : aim.y, z: aim.z, yaw, lg: lgS, len: bwLen || undefined, m: onPole ? 1 : 0, n: lad ? lad.n : undefined };
    const clash = this.clashOf(asPlaced);
    this.valid = !clash && !rails && floor && reach && own && free && count >= need - 0.051 && liftShaft && depthOk && legsOk && standOk && !windClose;
    this.reason = windClose ? 'windClose' : count <= 0 ? this.noWhy : count < need - 0.051 ? 'money' : !own ? 'buildArea' : !liftShaft ? 'noShaft' : !depthOk ? ((it.id === 'windrad' || it.id === 'solar') ? 'onlySurface' : 'tooShallow') : !floor ? 'notFloor' : !legsOk ? 'noLegs' : !standOk ? 'noStand' : !reach ? 'tooFar' : rails ? 'onRails' : clash ? clash : !free ? 'occupied' : '';
    if (!this.ghost || this.ghostType !== it.id || !!this.ghostM !== !!onPole || ((it.id === 'becherwerk' || it.id === 'trichter') && Math.abs(this.ghostH - h) > 0.05) || (lad && this.ghostN !== lad.n)) {
      this.clearGhost();
      this.ghost = buildPlaceable(this.scene, it.id, { ghostMat: this.ghostOk, h, lg: it.id === 'trichter' ? lgS : undefined, len: it.id === 'becherwerk' ? bwLen : undefined, m: onPole ? 1 : 0, n: lad ? lad.n : undefined });
      this.ghostN = lad ? lad.n : 0; this.ghostType = it.id; this.ghostH = h; this.ghostM = !!onPole;
    }
    this.ghost.setEnabled(true);
    const gy = liftTop !== null ? liftTop : aim.y - 0.02;
    this.ghost.position.set(aim.x, gy, aim.z);
    this.ghost.rotation.y = yaw;
    if (it.id === 'grubenlampe') { orientToNormal(this.ghost, aim.n); this.ghost.position.set(aim.x, aim.y, aim.z); }
    const gm = this.valid ? this.ghostOk : this.ghostBad;
    this.paintGhost(this.ghost, gm);
    this.target = { item: it.id, ...(onPole ? { m: 1 } : {}), ...(lad ? { n: lad.n } : {}), x: aim.x, y: it.id === 'grubenlampe' ? aim.y : onPole ? onPole.y : gy, z: aim.z, yaw, h: it.id === 'grubenlampe' ? encodeNormal(aim.n) : h, ...(it.id === 'becherwerk' ? { len: bwLen, h: 0 } : {}), ...(it.id === 'trichter' && lgS > 0 ? { lg: lgS, h: 0, ...(this.overRail ? { rl: 1 } : {}) } : {}) };
  }

  // a machine over a belt: shown where it will sit in it, turned the way the belt runs → true when this is what is meant
  previewInto(it, aim, px, py, pz, count) {
    const s = this.game.s, hit = beltAimed(s.placed, aim, this.pickRay); if (!hit) return false;
    const P = planInsert(s.placed, it.id, hit); if (!P) return false;
    const q = { t: it.id, x: P.x, y: P.y, z: P.z, yaw: P.yaw }; let why = P.reason || '';
    if (!why && count < 0.949) why = this.noWhy || 'money';
    if (!why && !this.canBuild(q.x, q.z)) why = 'buildArea';
    if (!why && (Math.hypot(q.x - px, q.z - pz) >= REACH || Math.abs(q.y - py) >= REACH_UP)) why = 'tooFar';
    if (!why) { const g = this.groundY(q.x, q.z, q.y); if (g === null || q.y - g > FIT.step) why = 'inHigh'; }
    if (!why) { const all = s.placed; s.placed = [...all.filter((o) => !P.gone.includes(o)), ...P.rests]; try { why = onRails(q, s.placed) ? 'onRails' : this.clashOf(q); } finally { s.placed = all; } }
    this.valid = !why; this.reason = why; this.noDrop = ''; this.into = P.reason ? null : P; if (P.by) this.blockBy = P.by;
    if (!this.ghost || this.ghostType !== it.id || this.ghostM) { this.clearGhost(); this.ghost = buildPlaceable(this.scene, it.id, { ghostMat: this.ghostOk, h: 0 }); this.ghostN = 0; this.ghostType = it.id; this.ghostH = 0; this.ghostM = false; }
    this.ghost.setEnabled(true); this.ghost.position.set(q.x, q.y, q.z); this.ghost.rotation.y = q.yaw; this.paintGhost(this.ghost, why ? this.ghostBad : this.ghostOk);
    this.dockPt = why ? null : { x: q.x, y: q.y, z: q.z };
    this.target = { item: it.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw, belt: s.placed.indexOf(hit.b), u: hit.u }; return true;
  }
  fitBelts(list) { for (const p of list) this.fitTrestle(p, this.game.s.placed.indexOf(p)); this.portT = 0; }

  // ladders (0.5.248): what the pure logic in leiter.js needs to know about the ground
  ladderEnv() {
    const g = this.grid, eye = this.eye;
    return { ground: (x, y, z) => { const h = g.raycast(x, y, z, 0, -1, 0, 40, 0.08); return h ? h.y : null; }, top: (x, z) => g.heightAt(x, z), solid: (x, y, z) => g.sample(x, y, z) > 0,
      free: (x, y, z) => !(eye && eye.blockedBody && eye.blockedBody(x, y, z)) };
  }
  // in a hole it finds footing, direction and length by itself; on open ground it stands where you aim, facing away from you
  ladderSpot(aim, camYaw, px, py, pz, count) {
    const key = [aim.x, aim.y, aim.z, px, py, pz].map((v) => Math.round(v * 20)).join() + ',' + Math.round(camYaw * 15) + ',' + count + ',' + this.game.s.placed.length, C = this.ladCache;
    const own = count + ':' + this.game.s.placed.length, age = C ? performance.now() - C.t : 1e9;
    if (C && C.own === own && age < (C.key === key ? 400 : 120)) { this.note = C.note; return C.r; } // (the search takes a few ms: at most 8 times a second while you look around)
    const env = this.ladderEnv(), fit = fitLadder(env, aim, camYaw, px, py, pz); let r, note = '';
    if (fit) { const n = Math.max(1, Math.min(fit.n, Math.floor(count) || fit.n)); r = { ok: true, n, yaw: fit.yaw, aim: { ...aim, x: fit.x, y: fit.y, z: fit.z, n: [0, 1, 0] } }; if (fit.n > 1 || count < fit.n) note = [fit.n, Math.floor(count)]; }
    else { const f = aim.n[1] > 0.55 ? null : ladderFoot(env, aim, px, py, pz); r = { ok: !!f || aim.n[1] > 0.55, n: 1, yaw: camYaw, aim: f ? { ...aim, ...f, n: [0, 1, 0] } : aim }; }
    this.ladCache = { key, own, t: performance.now(), r, note }; this.note = note; return r;
  }
  // aiming at a standing ladder: put more sections on top of it
  ladderExtend(count, px, py, pz, aim) {
    const seen = ladderInView(this.game.s.placed, this.pickRay, aim && aim.t); if (seen >= 0) this.hoverIndex = seen; // (also between the rungs)
    const i = this.hoverIndex, p = this.game.s.placed[i]; if (!p || p.t !== 'leiter') return null;
    const D = ladderDims(p), env = this.ladderEnv(), need = Math.ceil((env.top(p.x + Math.sin(p.yaw) * 1.3, p.z + Math.cos(p.yaw) * 1.3) - p.y - D.H - 0.5) / SECTION.h), up = Math.max(1, Math.min(SECTION.max - D.n, need)), k = Math.max(1, Math.min(up, Math.floor(count)));
    const reach = Math.hypot(p.x - px, p.z - pz) < 4.2 && py > p.y - 2 && py < p.y + D.H + 2, done = reachesTop(p, env);
    this.reason = D.n >= SECTION.max ? 'ladderMax' : done ? 'ladderTop' : count < 1 ? this.noWhy || 'money' : !reach ? 'tooFar' : ''; this.valid = !this.reason;
    const n = Math.min(SECTION.max, D.n + (done ? 0 : k)); if (!done && D.n < SECTION.max) this.note = [D.n + up, D.n + Math.floor(count), need > 0 ? 1 : 2];
    if (!this.ghost || this.ghostType !== 'leiter' || this.ghostN !== n) { this.clearGhost(); this.ghost = buildPlaceable(this.scene, 'leiter', { ghostMat: this.ghostOk, n }); this.ghostType = 'leiter'; this.ghostN = n; this.ghostM = false; }
    this.ghost.setEnabled(true); this.ghost.position.set(p.x, p.y, p.z); this.ghost.rotation.y = p.yaw; this.paintGhost(this.ghost, this.valid ? this.ghostOk : this.ghostBad);
    this.target = { extend: i, k, x: p.x, y: p.y, z: p.z, yaw: p.yaw };
    return this.target;
  }
  // it has grown: build model and collision anew
  onLadderUp(index) { const o = this.objs[index]; if (!o) return; this.despawn(o); this.objs[index] = this.spawn(o.p); }

  // does something stand in the way, or is this a place that stays clear? → reason or '' (this.blockBy: what stands there)
  clashOf(p, opt = {}) {
    const s = this.game.s, c = buildClash(p, s.placed, { shafts: s.shafts || [], ...opt }); this.blockBy = c && c.by ? c.by : null; this.blockZone = c && c.zone ? c.zone : '';
    if (c) return c.reason;
    if (this.thingClash(p)) return 'thingThere';
    if (this.natureClash(p)) return 'nature';
    if (this.grid && this.grid.sample && !standsFirm(p, (x, y, z) => this.grid.sample(x, y, z) > 0)) return 'overEdge';
    return this.grid && this.grid.sample && !roomAbove(p, (x, y, z) => this.grid.sample(x, y, z) > 0) ? 'noHeadroom' : '';
  }
  // a pallet, a wheelbarrow or a bucket stands where the machine would go: it would be shut in (0.5.304)
  thingClash(p) {
    if (p.t === 'band' || p.t === 'leiter' || p.t === 'grubenlampe' || isTrack(p.t) || isVehicle(p.t) || isSrad(p.t)) return false;
    const s = this.game.s, fs = footprint(p), y0 = p.y - (p.lg || 0), hit = (x, y, z, r) => Math.abs(y - y0) < 1.2 && fs.some((f) => depthAt(f, x, z) < r);
    return pallets(s).some((h) => hit(h.x, h.y, h.z, 0.25)) || (s.conts || []).some((c) => c.where === 'world' && c.y !== null && hit(c.x, c.y, c.z, /^schubkarre/.test(c.id) ? 0.35 : 0.12));
  }
  // 0.5.270: a tree, a rock or something standing around the buildings is in the way (belts: only trees and rocks)
  natureClash(p) {
    if (isTrack(p.t) || isVehicle(p.t) || p.t === 'leiter' || p.t === 'grubenlampe') return false;
    const fs = bodyOf(p), far = 4 + (p.t === 'band' ? (p.len || 2) / 2 : 0);
    for (const c of this.col || []) {
      let g = null;
      if (c.still) { if (Math.hypot(c.x - p.x, c.z - p.z) < c.r + far) g = { x: c.x, z: c.z, r: p.t === 'band' ? c.r * 0.6 : c.r > 0.8 ? c.r - 0.1 : c.r * 0.8, y0: c.minY, y1: c.maxY }; } // (a trunk is slimmer than what stops you, a rock is not)
      else if (c.minX !== undefined && p.t !== 'band' && p.x > c.minX - far && p.x < c.maxX + far && p.z > c.minZ - far && p.z < c.maxZ + far) g = { x: 0, z: 0, c: 1, s: 0, x0: c.minX, x1: c.maxX, z0: c.minZ, z1: c.maxZ, y0: -3, y1: c.maxY };
      if (g && fs.some((f) => shapesHit(f, g))) return true;
    }
    return false;
  }
  // 0.5.271: the machine between you and the ground you aim at → object or null (you do not dig through it). R = { o, d }, from = distance of
  // your eyes on the ray (camera behind you), to = distance of the aimed ground. Checked on the real model: past it, under a belt or between the posts of a silo the way is free
  inTheWay(R, from, to, dt = 0) {
    if (!this.scene || !this.scene.pickWithRay || !BABYLON.Ray || to - from < 0.2) return null;
    this.wayT = (this.wayT || 0) - dt; if (dt > 0 && this.wayT > 0) return this.wayP && this.game.s.placed.includes(this.wayP) ? this.wayP : null;
    this.wayT = 0.1; this.wayP = null;
    const o = R.o, d = R.d, len = to - from - 0.12, ray = new BABYLON.Ray(new BABYLON.Vector3(o.x + d.x * from, o.y + d.y * from, o.z + d.z * from), new BABYLON.Vector3(d.x, d.y, d.z), len);
    const pi = this.scene.pickWithRay(ray, (m) => !!m.dttcObj && !!m.dttcObj.p && m.isEnabled() && !DIG_PAST.has(m.dttcObj.p.t) && !/glow|flow|cone|beam|lump/i.test(m.name));
    if (pi && pi.hit === true && pi.pickedMesh && pi.distance <= len) this.wayP = pi.pickedMesh.dttcObj.p;
    return this.wayP;
  }
  // stands of a raised track, worked out once and again after digging or building near it (0.5.343)
  stands(p) {
    if (!p.st) return null; const C = this.standC || (this.standC = new Map()); let q = C.get(p); if (q) return q;
    const all = this.game.s.placed, near = all.filter((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < pieceLen(p) + 8), belts = near.filter((o) => o.t === 'band'), rail = near.filter((o) => isTrack(o.t)), solid = near.filter((o) => o.t !== 'band' && !isTrack(o.t) && !isVehicle(o.t) && !isSrad(o.t) && o.t !== 'grubenlampe').flatMap(footprint);
    const info = {}; q = standsOf(p, (x, y, z, len) => { const h = this.grid.raycast(x, y, z, 0, -1, 0, len, 0.03); return h ? h.y : null; }, (x, z, y, top, yaw) => inTrack(rail, x, y, z, 1.0) || beltAt(belts, x, z, y, top - 0.2) || [-0.45, 0.45].some((w) => solid.some((f) => f.y1 > y + 0.1 && f.y0 < top - 0.2 && depthAt(f, x + Math.cos(yaw) * w, z - Math.sin(yaw) * w) < 0.1)), info);
    q.miss = info.miss || 0; q.ground = info.ground || 0; C.set(p, q); return q;
  }
  standsAgain(spots = null) { if (!this.standC) return; for (const p of [...this.standC.keys()]) if (!spots || spots.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < (q.r || 1) + pieceLen(p) + 2)) this.standC.delete(p); }
  // which placed object is aimed at (for picking up) → this.hoverIndex
  // keep = the object shown so far: beside it another one must be clearly nearer (0.5.312)
  computeHover(aim, px, py, pz, maxReach = Infinity, near = 1.0, keep = null) {
    this.hoverIndex = -1;
    // hover an existing object (for picking up): first what the crosshair really hits on the models …
    let picked = false;
    const R = this.pickRay;
    if (R && this.scene && this.scene.pickWithRay && BABYLON.Ray) {
      try {
        const ray = new BABYLON.Ray(new BABYLON.Vector3(R.o.x, R.o.y, R.o.z), new BABYLON.Vector3(R.d.x, R.d.y, R.d.z), R.len);
        const pi = this.scene.pickWithRay(ray, (m) => !!m.dttcObj && m.isEnabled());
        if (pi && pi.hit === true && pi.pickedMesh && pi.pickedMesh.dttcObj && (!aim || aim.t === undefined || pi.distance <= aim.t + 0.4)) {
          const i = this.game.s.placed.indexOf(pi.pickedMesh.dttcObj.p);
          if (i >= 0) { this.hoverIndex = i; picked = true; }
        }
      } catch (e) { /* picking is optional */ }
    }
    if (!picked && R) { const h = aimTrack(this.game.s.placed, R.o, R.d, Math.min(R.len, aim && aim.t !== undefined ? aim.t : R.len)); if (h) { this.hoverIndex = h.i; picked = true; } } // a raised track
    // … otherwise the object closest to the aimed ground point
    if (aim && !picked) {
      let best = near;
      this.game.s.placed.forEach((p, i) => {
        // long pieces (belts, tracks): distance to the whole piece, not just its middle
        let c = p;
        if (p.t === 'band' || isTrack(p.t)) {
          const hl = (p.len || 2) / 2;
          const a = p.t === 'band' ? { x: p.x - Math.sin(p.yaw) * hl, z: p.z - Math.cos(p.yaw) * hl } : pointAt(p, 0);
          const b = p.t === 'band' ? { x: p.x + Math.sin(p.yaw) * hl, z: p.z + Math.cos(p.yaw) * hl } : pointAt(p, pieceLen(p));
          const vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
          const u = Math.max(0, Math.min(1, ((aim.x - a.x) * vx + (aim.z - a.z) * vz) / L2));
          c = { x: a.x + vx * u, y: p.y, z: a.z + vz * u };
        }
        const d = Math.hypot(c.x - aim.x, c.z - aim.z) + Math.max(0, Math.abs(c.y - aim.y) - 1.5) - (p === keep ? 0.25 : 0);
        if (d < best) { best = d; this.hoverIndex = i; }
      });
    }
    if (this.hoverIndex >= 0 && maxReach < Infinity) {
      const p = this.game.s.placed[this.hoverIndex];
      const c = isTrack(p.t) ? pointAt(p, pieceLen(p) / 2) : p;
      if (Math.hypot(c.x - px, c.z - pz) > maxReach || Math.abs(c.y - py) > 3) this.hoverIndex = -1;
    }
    this.hoverHit = picked && this.hoverIndex >= 0;
  }
  // outside build mode: aim at objects in reach to pick them up with X
  // (dt given: ten times a second is enough – what you aim at is found among all models, that was a fifth of the whole calculation; 0.5.255)
  hoverOnly(aim, px, py, pz, dt) {
    if (dt !== undefined) { const pl = this.game.s.placed, n = pl.length; this.hovT = (this.hovT || 0) - dt; if (this.hovT > 0 && n === this.hovN && (this.hoverIndex < 0 || pl[this.hoverIndex] === this.hovP)) return; this.hovT = 0.1; this.hovN = n; }
    // 0.5.312: no flicker on the edge between two things: what the crosshair really hits counts at once, everything else only after 0.3 s
    const pl = this.game.s.placed, old = this.hovP && pl.includes(this.hovP) ? this.hovP : null;
    this.computeHover(aim, px, py, pz, 4.5, 0.7, old); const now = pl[this.hoverIndex] || null;
    if (now === old || !old || this.hoverHit) this.hovWait = 0;
    else { this.hovWait = (this.hovWait || 0) + (dt === undefined ? 0 : 0.1); if (this.hovWait < 0.35 && Math.hypot(old.x - px, old.z - pz) < 6) this.hoverIndex = pl.indexOf(old); else this.hovWait = 0; }
    this.hovP = pl[this.hoverIndex];
  }
  clearHover() { this.hovT = 0; this.hoverIndex = -1; this.hovP = null; this.hovWait = 0; }
  canBuild(x, z) { return this.game.world.canBuild ? this.game.world.canBuild(x, z) : this.game.world.insideProperty(x, z); }
  groundY(x, z, yRef) { const h = this.grid.raycast(x, yRef + 1.3, z, 0, -1, 0, 2.8, 0.03); return h ? h.y : null; }

  // ---- routes (tracks, belts): 1st click = start, 2nd click = target; missing pieces are bought on the way ----
  cancelRoute() { this.route = null; this.up = 0; this.bechFoot = null; this.cancelMove(); this.hidePool(); }
  routeStart(it, aim, camYaw) {
    if (it.id === 'gleis') {
      if (this.rails) this.rails.sync();
      let J = null, bd = 1.6;
      for (const e of this.freeEnds()) { const d = Math.hypot(e.x - aim.x, e.z - aim.z) + Math.max(0, Math.abs(e.y - aim.y) - 0.6); if (d < bd) { bd = d; J = e; } }
      if (J) return { x: J.x, y: J.y, z: J.z, out: J.out, fixed: true };
      const pit = pitAimed(this.game.pits, aim), P = pit && pickSide(pitJoints(pit, this.game.s.placed), pit, aim, camYaw);
      if (P) return { x: P.x, y: P.y, z: P.z, out: P.out, fixed: true, dock: 'abwurf', pre: pitTail(P, false) }; // begins on the grate of the drop pit (0.5.342)
      const W = this.rails && !aim.plain ? trackPlace(this.rails.net, aim, undefined, (q) => onPit(this.game.pits, q)) : null; // in the middle of a track: a switch (0.5.343)
      if (W) return { x: W.x, y: W.y, z: W.z, out: Math.cos(W.yaw - camYaw) < 0 ? W.yaw + Math.PI : W.yaw, fixed: true, dock: 'weiche', way: W };
      return { x: aim.x, y: aim.y, z: aim.z, out: Math.round(camYaw / (Math.PI / 4)) * (Math.PI / 4), fixed: false };
    }
    // belt: continue at a free output (hopper, belt end, sieve, machine …), or at the free start of a belt or inlet of a machine: then it is built backwards (0.5.313)
    const o = this.outNear(aim), i = this.inNear(aim); if (i && (!o || i.d < o.d)) return i;
    return o || { x: aim.x, y: aim.y, z: aim.z, fixed: false };
  }
  // open track ends; the ones that lie on the grate of a drop pit are where they belong
  freeEnds() { return this.rails ? openEnds(this.rails.net).filter((e) => !onPit(this.game.pits, e)) : []; }
  outNear(aim) {
    let best = null, bd = 2.2;
    if (this.logi) {
      const nodes = this.logi.nodes();
      for (const q of nodes) for (const key of isSrad(q.t) && !q.two ? ['out'] : ['out', 'R', 'L']) { const o = ports(q)[key]; if (!o || this.logi.targetOf(q, nodes, key)) continue; const d = Math.hypot(o.x - aim.x, o.z - aim.z) + Math.max(0, Math.abs(o.y - aim.y) - 1); if (d < bd) { bd = d; best = { x: o.x, y: o.y, z: o.z, fixed: true, dock: q.t }; } }
      // top of a lift: the belt starts right at the shaft edge on the side you aim at – the lift unloads onto it
      for (const L of this.logi.lifts ? this.logi.lifts() : []) {
        if (this.logi.liftBelt(L, nodes)) continue;
        const ax = aim.x - L.p.x, az = aim.z - L.p.z, al = Math.hypot(ax, az);
        if (al > 3.6 || Math.abs(aim.y - L.p.y) > 1.5) continue;
        const [ux, uz] = liftDockDir(L.p.yaw, al > 0.05 ? ax / al : 0, al > 0.05 ? az / al : -1), d = Math.max(0, al - LIFT_EDGE);
        if (d < bd) { bd = d; best = { x: L.p.x + ux * LIFT_EDGE, y: L.p.y, z: L.p.z + uz * LIFT_EDGE, fixed: true, dock: 'aufzug' }; }
      }
    }
    return best && { ...best, d: bd };
  }
  inNear(aim) {
    if (!this.logi) return null; let best = null, bd = 1.5; const nodes = this.logi.nodes(), fed = new Set();
    for (const q of nodes) for (const key of ['out', 'R', 'L']) { const tg = ports(q)[key] && this.logi.targetOf(q, nodes, key); if (tg && tg.node) fed.add(tg.node); }
    for (const q of nodes) { if (!BACK.has(q.t) || fed.has(q) || q.srad) continue; const i = ports(q).in, d = Math.hypot(i.x - aim.x, i.z - aim.z) + Math.max(0, Math.abs(i.y - aim.y) - 1); if (d < bd) { bd = d; best = { x: i.x, y: i.y, z: i.z, fixed: true, dock: q.t, rev: true, d }; } }
    return best;
  }
  // a leg built backwards: from where you aim (or a free output there) to the start S of what stands already
  backLeg(it, S, E) {
    const near = this.outNear(E), o = near && Math.abs(near.y - E.y) < 1 && Math.hypot(near.x - S.x, near.z - S.z) > 0.8 ? near : null, A = o || E, T = { x: S.x, y: S.y, z: S.z, tight: S.dock || 'band' };
    const plan = it.id === 'steilband' ? this.planSteil(A, T) : this.planBelt(A, T); if (plan.err) return plan;
    return { ...plan, dock: o ? o.dock : null, end: { x: A.x, y: A.y, z: A.z, rev: true } };
  }
  // the wheel while a belt is being laid: height of its next end above the ground (0.5.313)
  raise(d) { this.up = Math.max(0, Math.min(this.selId === 'gleis' ? 12 : BELT_MAX_LEG, (this.up || 0) + d * 0.5)); return this.up; }
  // belt leg: one straight from S to the target (any length), also up or down (max BELT_MAX_DEG).
  // Internally split every ≤ 2 m to hug ramps and stand on trestles over dips; pieces lying on the ground are merged again.
  planBelt(S, E) {
    let dx = E.x - S.x, dz = E.z - S.z, ey = E.y, dock = E.tight || null; // tight: the end is given exactly (built backwards)
    // end exactly at a free input nearby (hopper, sieve, machine, the Annahme, start of a belt …) or over a lift platform
    if (this.logi && !E.tight) {
      let best = null, bd = 2.0;
      const nodes = this.logi.nodes(), fed = new Set();
      for (const q of nodes) { const tg = this.logi.targetOf(q, nodes); if (tg && tg.node) fed.add(tg.node); }
      for (const q of nodes) {
        if (q.t === 'generator') { // aimed at a generator: the belt ends in the middle of its nearest coal mouth (0.5.302)
          const d = Math.hypot(q.x - E.x, q.z - E.z); if (d > 0.8 || d >= bd || Math.abs(q.y - E.y) > 1.6) continue; const c = Math.cos(q.yaw || 0), s = Math.sin(q.yaw || 0), ax = S.x - q.x, az = S.z - q.z, lx = (ax * c - az * s) / 0.58, lz = (ax * s + az * c) / 0.38;
          const [mx, mz] = Math.abs(lx) > Math.abs(lz) ? [Math.sign(lx) * 0.55, 0] : [0, Math.sign(lz) * 0.36]; bd = d; best = { x: q.x + mx * c + mz * s, y: q.y, z: q.z - mx * s + mz * c, t: 'generator' }; continue; }
        if (q.t === 'lore' || (q.t === 'band' && fed.has(q))) continue;
        const i = ports(q).in; if (!i) continue;
        if (q.t === 'abwurf' || q.t === 'trichter' || q.t === 'zusammen' || q.t === 'lager') {
          // Annahme / hopper / merger: aim anywhere on (or next to) the grate or mouth – the belt ends over it, coming from whichever side the start is
          const R = q.t === 'abwurf' ? PIT_REACH : q.t === 'zusammen' ? MERGE_REACH : q.t === 'lager' ? LAGER_REACH : HOPPER_REACH, D = q.t === 'abwurf' ? PIT_DOCK : q.t === 'zusammen' ? MERGE_DOCK : q.t === 'lager' ? LAGER_DOCK : HOPPER_DOCK;
          const d = Math.max(0, Math.hypot(i.x - E.x, i.z - E.z) - R) + (i.top && E.y > q.y - 1 && E.y < i.y + 2 ? 0 : Math.max(0, Math.abs(i.y - E.y) - 1.5));
          if (d < bd) { const ax = S.x - i.x, az = S.z - i.z, al = Math.hypot(ax, az) || 1; bd = d; best = { x: i.x + ax / al * (i.top ? TOP_DOCK : D), y: i.y, z: i.z + az / al * (i.top ? TOP_DOCK : D), t: q.t }; }
          continue;
        }
        const d = Math.hypot(i.x - E.x, i.z - E.z) + Math.max(0, Math.abs(i.y - E.y) - 1.5);
        if (d < bd) { bd = d; best = { x: i.x, y: i.y, z: i.z, t: q.t }; }
      }
      for (const L of this.logi.lifts ? this.logi.lifts() : []) {
        const d = Math.hypot(L.p.x - E.x, L.p.z - E.z) + Math.max(0, Math.abs(L.p.y + L.y - E.y) - 1.5);
        if (d < bd) { bd = d; best = { x: L.p.x, y: L.p.y + L.y, z: L.p.z, t: 'aufzug' }; }
      }
      if (best && E.up && Math.abs(best.y - E.y) > 1) best = null; // led high above it on purpose
      if (best) { dx = best.x - S.x; dz = best.z - S.z; ey = best.y; dock = best.t; }
    }
    // aimed at a track: the belt ends right beside it, so that it drops into the carts there
    let climb = 0; // over a track the end climbs above the rim of the carts, over the last metres (0.5.302)
    if (!dock && !E.up) { const c = this.beltToTrack(S, { x: S.x + dx, y: ey, z: S.z + dz }); if (c) { dx = c.x - S.x; dz = c.z - S.z; ey = c.y; dock = 'gleis'; const d = Math.hypot(dx, dz), m = Math.max(1, Math.ceil(d / 2 - 0.05)), run = d / m * Math.min(2, m); climb = Math.max(0, Math.min(c.rail + CART.belt - ey, (0.56 - Math.max(0, (ey - S.y) / d)) * run)); } }
    const dist = Math.hypot(dx, dz);
    if (dist < 0.8) return { err: 'tooShort' };
    if (dist > ROUTE_MAX) return { err: 'tooLong' };
    const n = Math.max(1, Math.ceil(dist / 2 - 0.05)), seg = dist / n;
    const ux = dx / dist, uz = dz / dist, yaw = Math.atan2(dx, dz), raw = [];
    // heights at the joints: the straight line, lifted onto the terrain where the ground is higher
    const lift = (x, y, z) => { if (!this.grid.solid(x, y + 0.05, z)) return y; for (let k = 0.1; k <= 3; k += 0.1) if (!this.grid.solid(x, y + k + 0.05, z)) return y + k; return y + 3; };
    const J = [S.y];
    for (let k = 1; k < n; k++) J.push(lift(S.x + ux * seg * k, S.y + (ey - S.y) * k / n, S.z + uz * seg * k));
    J.push(ey);
    if (climb) for (let k = Math.max(1, n - 1); k <= n; k++) J[k] += climb * (n === 1 || k === n ? 1 : 0.5);
    let slope = 0;
    for (let i = 0; i < n; i++) {
      const rise = J[i + 1] - J[i], cx = S.x + ux * seg * (i + 0.5), cz = S.z + uz * seg * (i + 0.5), cy = (J[i] + J[i + 1]) / 2;
      const deg = Math.abs(Math.atan2(rise, seg)) * 180 / Math.PI; slope = Math.max(slope, deg);
      const p = { t: 'band', x: cx, y: cy, z: cz, yaw, len: seg, h: Math.abs(rise) < 0.02 ? 0 : rise, lg: 0 };
      const hit = this.grid.raycast(cx, cy + 0.35, cz, 0, -1, 0, BELT_STAND + 0.4, 0.03);
      let bad = deg > BELT_MAX_DEG + 0.01 ? 'beltSteep' : '';
      if (!bad && !hit) bad = 'beltHigh';
      if (!bad) p.lg = Math.max(0, cy - hit.y) < 0.12 ? 0 : Math.max(0, cy - hit.y);
      if (!bad) for (const u of [-0.3, 0, 0.3]) if (this.grid.solid(cx + ux * seg * u, cy + rise * u + 0.65, cz + uz * seg * u)) { bad = 'beltBlocked'; break; }
      p.bad = bad; raw.push(p);
    }
    // merge neighbours lying on the ground with the same slope into one long belt
    const pieces = [];
    for (const p of raw) {
      const q = pieces[pieces.length - 1];
      if (q && !q.bad && !p.bad && !q.lg && !p.lg && Math.abs(q.h / q.len - p.h / p.len) < 0.004) {
        const L = q.len + p.len, h = q.h + p.h;
        q.x = (q.x * q.len + p.x * p.len) / L; q.z = (q.z * q.len + p.z * p.len) / L; q.y = (q.y - q.h / 2) + h / 2; q.len = L; q.h = Math.abs(h) < 0.02 ? 0 : h;
      } else pieces.push(p);
    }
    return { pieces, slope, need: Math.max(0, Math.abs(ey + climb - S.y) / Math.tan(BELT_MAX_DEG * Math.PI / 180) - dist), len: dist, dock, end: { x: S.x + dx, y: ey + climb, z: S.z + dz } };
  }
  // end of a belt S → E that would lie on a track: it moves square to the track, to the near side, until it is just clear of the carts (or null)
  beltToTrack(S, E) {
    const placed = this.game.s.placed;
    const tip = (x, z) => { const l = Math.hypot(x - S.x, z - S.z) || 1, ux = (x - S.x) / l, uz = (z - S.z) / l; return { t: 'band', x: x - ux * 0.25, y: E.y, z: z - uz * 0.25, yaw: Math.atan2(ux, uz), len: 0.5, h: 0 }; };
    const far = Math.hypot(E.x - S.x, E.z - S.z); if (far < 1) return null;
    const on = onRails(tip(E.x, E.z), placed); // aimed at the track itself, or just short of it and heading for it (a cart would not reach that far)
    let P = null, bd = 1.6;
    for (const q of placed) if (isTrack(q.t)) for (let s = 0, L = pieceLen(q); s <= L + 1e-6; s += 0.1) { const c = pointAt(q, Math.min(s, L)), d = Math.hypot(c.x - E.x, c.z - E.z); if (d < bd && Math.abs(c.y - E.y) < 1.2) { bd = d; P = c; } }
    if (!P || (!on && (bd > 1.35 || (P.x - E.x) * (E.x - S.x) + (P.z - E.z) * (E.z - S.z) < 0.7 * bd * far))) return null;
    const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw), side = (S.x - P.x) * rx + (S.z - P.z) * rz < 0 ? -1 : 1;
    for (let d = 0.66; d < 0.98; d += 0.02) { const x = P.x + rx * side * d, z = P.z + rz * side * d; if (!onRails(tip(x, z), placed)) { const g = this.groundY(x, z, E.y); return { x, z, y: g === null ? E.y : g, rail: P.y }; } }
    return null;
  }
  // hopper aimed at a track → { aim, yaw } beside it, or null
  railSide(aim, yaw, skip, px, pz) {
    const c = besideTrack({ t: 'trichter', x: aim.x, y: aim.y, z: aim.z, yaw }, this.game.s.placed.filter((q) => q !== skip), { x: px, z: pz }); if (!c) return null;
    const g = this.groundY(c.x, c.z, aim.y); if (g === null) return null;
    // as high as the roof allows: under a low one it stands on the floor as before (0.5.304)
    const fits = (h) => !(this.grid && this.grid.sample) || roomAbove({ t: 'trichter', top: 1, x: c.x, y: g + h, z: c.z, yaw: c.yaw, lg: h }, (x, y, z) => this.grid.sample(x, y, z) > 0), up = c.feeds ? CART.lifts.find(fits) || 0 : 0;
    return { aim: { ...aim, x: c.x, y: g + 0.02 + up, z: c.z, n: [0, 1, 0] }, yaw: c.yaw, lg: up };
  }
  // steep belt: one straight piece from S to the target, STEIL_MIN_DEG … STEIL_MAX_DEG, may end anywhere (also on a middle level).
  // It hangs on its own frame (no trestle; hitbox only along the belt itself), so the pit stays free. At a free input nearby it docks.
  planSteil(S, E) {
    let ex = E.x, ey = E.y, ez = E.z, dock = E.tight || null;
    if (this.logi && !E.tight) {
      let best = null, bd = 2.0;
      const nodes = this.logi.nodes(), fed = new Set();
      for (const q of nodes) { const tg = this.logi.targetOf(q, nodes); if (tg && tg.node) fed.add(tg.node); }
      for (const q of nodes) {
        if (q.t === 'generator' || q.t === 'lore' || q.t === 'abwurf' || (q.t === 'band' && fed.has(q))) continue;
        const i = ports(q).in; if (!i) continue;
        // hopper or silo filled from above: aim anywhere at it. The end lies over the mouth, high enough that the steep belt clears the rim (0.5.302)
        if (i.top) { const R = q.t === 'lager' ? LAGER_REACH : HOPPER_REACH, d = Math.max(0, Math.hypot(i.x - E.x, i.z - E.z) - R) + (E.y > q.y - 1 && E.y < i.y + 2 ? 0 : Math.max(0, Math.abs(i.y - E.y) - 1.5)); if (d >= bd) continue;
          const ax = S.x - i.x, az = S.z - i.z, al = Math.hypot(ax, az); if (al < 1.2) continue; const [rr, ry] = q.t === 'lager' ? [1.5, q.y + TOWER.rim] : [0.85, q.y + 1.5], run = al - TOP_DOCK; let y = i.y;
          for (let k = 0; k < 6; k++) y = Math.min(i.y + 1.9, Math.max(i.y, ry - 0.25 + (y - S.y) / run * (rr - TOP_DOCK)));
          bd = d; best = { x: i.x + ax / al * TOP_DOCK, y, z: i.z + az / al * TOP_DOCK, t: q.t }; continue; }
        const d = Math.hypot(i.x - E.x, i.z - E.z) + Math.abs(i.y - E.y);
        if (d < bd) { bd = d; best = { x: i.x, y: i.y, z: i.z, t: q.t }; }
      }
      if (best) { ex = best.x; ey = best.y; ez = best.z; dock = best.t; }
    }
    const dx = ex - S.x, dz = ez - S.z, rise = ey - S.y, dist = Math.hypot(dx, dz), real = Math.hypot(dist, rise);
    if (real < 1.5) return { err: 'tooShort' };
    if (real > ROUTE_MAX) return { err: 'tooLong' };
    const deg = Math.atan2(Math.abs(rise), dist) * 180 / Math.PI;
    let bad = deg < STEIL_MIN_DEG - 0.01 ? 'steilFlat' : deg > STEIL_MAX_DEG + 0.01 ? 'steilVertical' : '';
    // the line must run through free space (the ends sit on the wall / floor, so they are left out)
    if (!bad) for (let t = 0.5 / real; t < 1 - 0.5 / real; t += 0.5 / real) if (this.grid.solid(S.x + dx * t, S.y + rise * t + 0.4, S.z + dz * t)) { bad = 'steilBlocked'; break; }
    const yaw = dist < 0.05 ? 0 : Math.atan2(dx, dz);
    const p = { t: 'band', steil: 1, x: S.x + dx / 2, y: S.y + rise / 2, z: S.z + dz / 2, yaw, len: Math.max(0.05, Math.round(dist * 100) / 100), h: Math.round(rise * 100) / 100, lg: 0, bad };
    return { pieces: [p], slope: deg, len: real, dock, end: { x: ex, y: ey, z: ez } };
  }
  // track leg: from S (open end with its heading, or free) through the target point; curve r = 3 m where needed,
  // straights split every ≤ 4 m to follow the ground (max slope like the old pieces), merged again where even
  // the target snaps onto a free track end nearby (magnet): the route then arrives straight into it and ends there
  railEndNear(S, E) {
    if (!this.rails) return null;
    let J = null, bd = 1.6;
    for (const e of this.freeEnds()) {
      if (Math.hypot(e.x - S.x, e.z - S.z) < 0.6) continue; // the end we start from
      const d = Math.hypot(e.x - E.x, e.z - E.z) + Math.max(0, Math.abs(e.y - E.y) - 0.6); if (d < bd) { bd = d; J = e; }
    }
    return J;
  }
  // a leg of track: along the ground if that works, otherwise with one steady slope on stands (0.5.343). From the middle of a track it leaves in the
  // direction that gives the shorter way
  planRailLeg(S, E) {
    const outs = S.way ? [S.out, S.out + Math.PI] : [S.out]; let best = null;
    for (const out of outs) for (const J of this.railGoals(S, E)) { let r = this.legOnce({ ...S, out }, E, J); if (J && !r.err && r.len > 1.5 * Math.hypot(J.x - S.x, J.z - S.z) + 3) r = { err: S.way ? 'railOver' : 'tooClose' }; /* (no loops round to the other side) */ const v = (r.err ? 1e6 : 0) + (r.bad ? 1e4 : 0) + (r.len || 0) + (J && J.off ? J.off * 2 : 0); if (!best || v < best.v - 1e-6) best = { r, v }; }
    if (best.r.err && S.way && trackPlace(this.rails.net, E)) return { err: 'railOver' };
    return best.r;
  }
  // where it could arrive: nothing special, or in the middle of another track, in either direction
  railGoals(S, E) {
    if (E.up || !this.rails || this.railEndNear(S, E) || pitAimed(this.game.pits, E)) return [null];
    const W = trackPlace(this.rails.net, E, undefined, (q) => onPit(this.game.pits, q) || Math.hypot(q.x - S.x, q.z - S.z) < 3);
    return W ? [0, Math.PI].map((o) => ({ x: W.x, y: W.y, z: W.z, out: W.yaw + o, way: W })) : [null];
  }
  legOnce(S, E, goal) {
    const g = this.groundLeg(S, E, goal); if (g.err) return g;
    const all = this.game.s.placed, over = (S.way || goal) && runsAlong(g.pieces, all, S, goal);
    const why = (p) => (p.steep ? 'tooSteep' : p.st ? '' : this.groundUnder(p)), flat = !E.up && !g.pieces.some(why);
    let r = g;
    if (!flat) { // one slope from here to there
      const n = g.pieces.length, last = g.pieces[n - 1], y1 = g.dock ? pointAt(last, pieceLen(last)).y : E.y, ray = (x, y, z, len) => { const h = this.grid.raycast(x, y, z, 0, -1, 0, len, 0.03); return h ? h.y : null; }, solid = (x, y, z) => this.grid.solid(x, y, z), line = railLine(g.pieces, S.y, y1, solid), slope = steepest(line);
      if (slope > HIGH.slope + 1e-4) r = { ...g, pieces: g.pieces.map((p) => ({ ...p, steep: true })), need: line.reduce((a, q, i) => (i ? a + Math.max(0, Math.abs(q[1] - line[i - 1][1]) / HIGH.slope - (q[0] - line[i - 1][0])) : 0), 0) };
      else {
        const pieces = gradePieces(g.pieces, line).flatMap((p) => splitHigh(p, ray)); let high = 0;
        for (const p of pieces) { const u = underTrack(p, ray, solid); high = Math.max(high, u.high); if (u.high > HIGH.gap || u.why || this.groundUnder(p)) p.st = 1; p.bad = u.why; }
        r = { ...g, pieces, high, end: { ...g.end, y: y1 } };
        if (pieces.some((p) => p.bad) && !E.up) { const keep = g.pieces.map(why); if (!keep.includes('noGround')) r = g; }
      }
    }
    r.grade = Math.max(...r.pieces.map((p) => Math.abs(p.h || 0) / pieceLen(p)));
    if (over) for (const p of r.pieces) p.bad = 'railOver';
    r.bad = r.pieces.some((p) => p.steep || p.bad || (!p.st && this.groundUnder(p)));
    r.cuts = [S.way, goal && goal.way].filter((w) => w && w.s !== null).map((w) => ({ p: w.p, s: w.s })); if (goal) r.dock = 'weiche';
    return r;
  }
  groundLeg(S, E, goal) {
    let J = goal || (E.up ? null : this.railEndNear(S, E)), dock = goal ? 'weiche' : 'gleis', way = null;
    if (!J && !E.up && !(S.pre || S.dock === 'abwurf')) { // onto the grate of a drop pit: from the side that gives the shortest way without anything in it (0.5.342)
      const pit = pitAimed(this.game.pits, E); let best = 1e9;
      for (const q of pit ? pitJoints(pit, this.game.s.placed) : []) {
        const g = railLegTo(S, S.fixed ? S.out : null, q); if (g.err) continue;
        const n = g.reduce((a, p) => a + pieceLen(p), 0) + (g.some((p) => this.clashOf({ ...p, y: q.y, h: 0 })) ? 500 : 0) + Math.hypot(E.x - q.x, E.z - q.z);
        if (n < best) { best = n; J = q; way = g; dock = 'abwurf'; }
      }
    }
    const geo = way || (J ? railLegTo(S, S.fixed ? S.out : null, J) : railLeg(S, S.fixed ? S.out : null, E));
    if (geo.err) return geo;
    const tail = dock === 'abwurf' ? pitTail(J, true) : null, total = geo.reduce((a, g) => a + pieceLen(g), 0) + (tail ? tail.len : 0) + (S.pre ? S.pre.len : 0);
    if (total > ROUTE_MAX) return { err: 'tooLong' };
    const perM = RAIL.maxSlope / RAIL.len, raw = [];
    let y = S.y;
    for (const g of geo) {
      const subs = [];
      if (g.t === 'gleis') { const k = Math.max(1, Math.ceil(g.len / RAIL.sub - 0.01)), l = g.len / k; for (let i = 0; i < k; i++) subs.push({ t: 'gleis', x: g.x + Math.sin(g.yaw) * l * i, z: g.z + Math.cos(g.yaw) * l * i, yaw: g.yaw, len: l }); }
      else subs.push(g);
      for (const sub of subs) {
        const p = { ...sub, y, h: 0 }, L = pieceLen(p), far = pointAt(p, L), gy = this.groundY(far.x, far.z, y);
        let dh = gy === null ? 0 : gy - y;
        p.steep = Math.abs(dh) > perM * L + 0.05;
        dh = Math.max(-perM * L, Math.min(perM * L, dh)); if (Math.abs(dh) < 0.04) dh = 0;
        p.h = Math.round(dh * 100) / 100; y += p.h; raw.push(p);
      }
    }
    const pieces = [];
    for (const p of raw) {
      const q = pieces[pieces.length - 1];
      if (q && q.t === 'gleis' && p.t === 'gleis' && !q.steep && !p.steep && Math.abs(q.yaw - p.yaw) < 1e-3 && Math.abs(q.h / q.len - p.h / p.len) < 0.003) { q.len += p.len; q.h = Math.round((q.h + p.h) * 100) / 100; }
      else pieces.push(p);
    }
    const last = pieces[pieces.length - 1];
    if (J) {
      // meet the old track at its height: the last piece takes the difference (within the allowed slope)
      const f0 = pointAt(last, pieceLen(last)), dh = J.y - f0.y, nh = (last.h || 0) + dh;
      if (Math.abs(nh) > perM * pieceLen(last) + 0.05) last.steep = true;
      last.h = Math.round(nh * 100) / 100;
    }
    if (tail) pieces.push(tail);
    if (S.pre) pieces.unshift({ ...S.pre });
    const end = pieces[pieces.length - 1], fin = pointAt(end, pieceLen(end));
    return { pieces, len: total, end: { x: fin.x, y: fin.y, z: fin.z, out: fin.yaw }, ...(J ? { dock } : {}) };
  }
  updateRoute(it, aim, camYaw, px, py, pz, count = 1) {
    if (this.ghost) this.ghost.setEnabled(false);
    const s = this.game.s;
    if (!this.route) {
      // first click sets the start: show where the route would begin
      const S = this.routeStart(it, aim, camYaw);
      const reach = Math.hypot(S.x - px, S.z - pz) < REACH && Math.abs(S.y - py) < REACH_UP;
      const own = this.canBuild(S.x, S.z);
      const first = S.pre ? { ...S.pre } : it.id === 'gleis' ? { t: 'gleis', x: S.x, y: S.y, z: S.z, yaw: S.fixed ? S.out : camYaw, h: 0, len: 1, ...(S.way ? { st: 1 } : {}) } : { t: 'band', x: S.x + Math.sin(camYaw) * (S.rev ? -0.5 : 0.5), y: S.y, z: S.z + Math.cos(camYaw) * (S.rev ? -0.5 : 0.5), yaw: camYaw, h: 0, len: 1 };
      const rails = it.id !== 'gleis' && !S.fixed && onRails({ ...first, len: 0.3, x: S.x, z: S.z }, s.placed);
      const clash = this.clashOf(S.pre ? first : { ...first, len: 0.3, x: S.x, z: S.z });
      this.reason = count <= 0 && this.noWhy ? this.noWhy : !own ? 'buildArea' : !reach ? 'tooFar' : rails ? 'onRails' : clash || ''; this.valid = !this.reason;
      this.showPool([first], [this.valid]);
      this.routeDock = S.fixed ? (S.dock || 'gleis') : null; this.dockPt = S.fixed ? { x: S.x, y: S.y, z: S.z } : null;
      this.target = { routeStart: S };
      return;
    }
    const S = this.route.S, E = this.up ? { ...aim, y: aim.y + this.up, up: this.up } : aim;
    let plan = it.id === 'gleis' ? this.planRailLeg(S, E) : S.rev ? this.backLeg(it, S, E) : it.id === 'steilband' ? this.planSteil(S, E) : this.planBelt(S, E);
    // led onto the side of a belt: a merger is built in there and the new belt ends at it (0.5.356)
    let M = null; this.routeMerge = 0;
    if (it.id === 'band' && !S.rev && !this.up && plan.dock !== 'zusammen') {
      const hit = beltAimed(s.placed, aim, this.pickRay), off = plan.end ? Math.hypot(plan.end.x - aim.x, plan.end.z - aim.z) : 9;
      if (hit && (!plan.dock || off > 0.9)) { M = planMerge(s.placed, S, hit, MERGE_DOCK); const g = M && this.groundY(M.P.x, M.P.z, M.P.y); if (M && M.end && (g === null || M.P.y - g > FIT.step)) M = null;
        if (M && M.end) { const q = this.planBelt(S, M.end); if (q.err) M = null; else { plan = q; M.belt = s.placed.indexOf(hit.b); M.u = hit.u; } } }
    }
    this.steepNeed = plan.need || 0;
    if (plan.err) { this.valid = false; this.reason = plan.err; this.routeDock = null; this.railGrade = this.railHigh = 0; this.showPool([redLine(it.id, S, E)], [false]); this.routeLen = 0; this.routeCost = 0; this.target = { route: [] }; return; }
    const ok = [], all = s.placed, mg = M && M.end ? { t: 'zusammen', x: M.P.x, y: M.P.y, z: M.P.z, yaw: M.P.yaw } : null, mIt = PL_ALL.find((x) => x.id === 'zusammen');
    let why = ''; if (mg) { s.placed = [...all.filter((q) => !M.P.gone.includes(q)), ...M.P.rests]; why = !this.canBuild(mg.x, mg.z) ? 'buildArea' : onRails(mg, s.placed) ? 'onRails' : this.clashOf(mg); s.placed.push(mg); }
    const placed = s.placed;
    for (const p of plan.pieces) {
      let r = '';
      if (p.t === 'band') r = p.bad || (onRails(p, placed) ? 'onRails' : '');
      else { r = p.steep ? 'tooSteep' : p.bad || (p.st ? '' : this.groundUnder(p)); if (!r && !(this.route.S.way || plan.cuts && plan.cuts.length) && placed.some((q) => isTrack(q.t) && Math.hypot(q.x - p.x, q.z - p.z) < 0.3 && Math.abs(q.y - p.y) < 0.5 && Math.cos(q.yaw - p.yaw) > 0.9)) r = 'occupied'; if (!r && railObstacle(p, placed, plan.pieces.filter((q) => isTrack(q.t)))) r = 'railWay'; }
      const fin = p.t === 'band' ? p : pointAt(p, pieceLen(p));
      if (!r && (!this.canBuild(p.x, p.z) || !this.canBuild(fin.x, fin.z))) r = 'buildArea';
      if (!r) { const by = this.blockBy, z = this.blockZone; r = this.clashOf(p, { more: plan.pieces.filter((q) => q.t === 'band') }); if (!r || why) { this.blockBy = by; this.blockZone = z; } }
      ok.push(!r); if (r && !why) why = r;
    }
    s.placed = all; if (why === 'beltCross' && M && M.P.reason) { why = M.P.reason; if (M.P.by) this.blockBy = M.P.by; }
    // metres you do not have in stock are bought right away (price per metre)
    const metres = Math.round(plan.len * 10) / 10, stock = s.items[it.id] || 0;
    if (mg && !(s.items.zusammen >= 1)) this.routeMerge = itemPrice(s, mIt);
    const cost = Math.round((Math.max(0, metres - stock) * PL_ALL.find((x) => x.id === it.id).price + this.routeMerge) * 100) / 100;
    if (!why && cost > s.money) why = 'money';
    this.valid = !why; this.reason = why;
    this.routeLen = metres; this.routeCost = cost; this.routeCount = plan.pieces.length;
    this.routeSlope = plan.slope || 0; this.routeDock = plan.dock || null; this.railGrade = plan.grade || 0; this.railHigh = plan.high || 0;
    if (mg) ok.push(!why); this.routeInto = !!mg;
    this.showPool(mg ? [...plan.pieces, mg] : plan.pieces, cost > s.money ? ok.map(() => false) : ok); // not enough money: all of it red, not just green up to the message (0.5.333)
    this.target = {
      route: plan.pieces.map((p) => ({ item: p.t, x: p.x, y: p.y, z: p.z, yaw: p.yaw, h: p.h || 0, len: p.len, ...(p.t === 'gleis_kurve' ? { r: p.r, a: p.a } : {}), ...(p.st ? { st: 1 } : {}), ...(p.t === 'band' && p.lg ? { lg: p.lg } : {}) })).map((q, i) => (plan.pieces[i].steil ? { ...q, item: 'steilband' } : q)),
      end: plan.end, dock: plan.dock || null, cuts: plan.cuts || [], merge: mg ? { belt: M.belt, u: M.u } : null,
    };
  }
  // left click in build mode with a route item: returns null | 'start' | { many, next, dock }
  // every further click builds up to there and the route goes on from the new end (right click / Q ends it)
  routeClick() {
    const T = this.target; if (!T) return null;
    if (T.routeStart) { if (!this.valid) return null; this.route = { S: T.routeStart }; this.up = 0; return 'start'; }
    if (T.route && this.valid && T.route.length) return { many: T.route, next: T.end, dock: T.dock, cuts: T.cuts, merge: T.merge };
    return null;
  }
  // after a leg was built: go on from its end (tracks keep their heading), or stop when docked onto an input
  routeContinue(r) {
    if (!r || r.dock || !r.next) { this.route = null; this.hidePool(); return; }
    const E = r.next;
    this.route = { S: { x: E.x, y: E.y, z: E.z, out: E.out, fixed: E.out !== undefined, ...(E.rev ? { rev: true, dock: 'band' } : {}) } };
  }
  // preview of several pieces (pooled ghosts: straights/belts stretched to their length, curves cached by shape)
  showPool(pieces, ok) {
    if (!this.ghostPool) this.ghostPool = {};
    const used = {};
    pieces.forEach((p, i) => {
      const key = p.steil ? 'steil' : p.t === 'gleis_kurve' ? 'k' + (p.r || RAIL.R) + ':' + Math.round((p.a === undefined ? Math.PI / 2 : p.a) * 36 / Math.PI) : p.t;
      const arr = this.ghostPool[key] || (this.ghostPool[key] = []), k = used[key] = (used[key] || 0) + 1;
      if (!arr[k - 1]) arr[k - 1] = buildPlaceable(this.scene, p.t, { ghostMat: this.ghostOk, h: 0, len: 2, steil: p.steil, r: p.r, a: p.a === undefined ? undefined : Math.round(p.a * 36 / Math.PI) * Math.PI / 36 });
      const g = arr[k - 1];
      g.setEnabled(true); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw;
      if (p.t === 'gleis_kurve') { g.rotation.x = 0; }
      if (p.t === 'gleis') { const L = p.len || 2; g.rotation.x = -Math.atan2(p.h || 0, L); g.scaling.z = Math.hypot(L, p.h || 0) / 2; }
      else g.rotation.x = 0;
      if (p.t === 'band') setBeltSlope(g, p.h || 0, p.len || 2, 2);
      const gm = ok[i] ? this.ghostOk : this.ghostBad;
      this.paintGhost(g, gm);
    });
    for (const t in this.ghostPool) this.ghostPool[t].forEach((g, i) => { if (i >= (used[t] || 0)) g.setEnabled(false); });
  }
  hidePool() { if (this.ghostPool) for (const t in this.ghostPool) for (const g of this.ghostPool[t]) g.setEnabled(false); }
  // every piece of the line (track or belt) the object at index i belongs to
  lineOf(i) {
    const s = this.game.s, p = s.placed[i]; if (!p) return [];
    if (isTrack(p.t)) return connectedTrack(s.placed, i);
    if (p.t !== 'band' || !this.logi) return [i];
    const nodes = this.logi.nodes(), out = new Set([p]), q = [p];
    while (q.length) {
      const a = q.shift();
      const nxt = this.logi.targetOf(a, nodes); if (nxt && nxt.node && nxt.node.t === 'band' && !out.has(nxt.node)) { out.add(nxt.node); q.push(nxt.node); }
      for (const b of nodes) if (b.t === 'band' && !out.has(b)) { const tg = this.logi.targetOf(b, nodes); if (tg && tg.node === a) { out.add(b); q.push(b); } }
    }
    return [...out].map((b) => s.placed.indexOf(b));
  }
  // the stretch that turns round together (0.5.314): end to start in both directions, up to the next machine, branch or side feed
  runOf(i) {
    const s = this.game.s, p = s.placed[i]; if (!p || p.t !== 'band' || p.fixed) return []; if (!this.logi) return [i];
    const nodes = this.logi.nodes(), belts = nodes.filter((q) => q.t === 'band' && s.placed.includes(q) && !q.fixed), nx = new Map(), from = new Map();
    for (const b of belts) { const tg = this.logi.targetOf(b, nodes); if (tg && tg.node && !tg.mid && belts.includes(tg.node)) { nx.set(b, tg.node); from.set(tg.node, [...(from.get(tg.node) || []), b]); } }
    const out = [p], one = (b) => (from.get(b) || []).length === 1;
    for (let b = nx.get(p); b && one(b) && !out.includes(b); b = nx.get(b)) out.push(b);
    for (let b = p; one(b); ) { b = from.get(b)[0]; if (out.includes(b)) break; out.unshift(b); }
    return out.map((b) => s.placed.indexOf(b));
  }
  // may the rotate key turn the belt looked at? (not while a line is being laid or another part could be put down right here)
  canFlip() {
    const p = this.active && !this.route && !this.moving && !this.bechFoot && this.hoverIndex >= 0 ? this.game.s.placed[this.hoverIndex] : null;
    return !!p && p.t === 'band' && !p.fixed && (ROUTE.has(this.selId) || !this.valid);
  }
  onFlipped(list) {
    const s = this.game.s.placed; if (this.logi) for (const p of list) this.logi.flip(p);
    for (const p of list) { const i = s.indexOf(p), o = this.objs[i]; if (o && this.scene) { this.despawn(o); this.objs[i] = this.spawn(p); } }
    for (const p of list) this.refreshBelts(p); for (const p of list) this.fitTrestle(p, s.indexOf(p)); this.portT = 0;
  }
  // arrows along a belt, every 1.3 m
  beltArrows(p, c, list) { const L = p.len || 2, n = Math.max(1, Math.round(L / 1.3)), sx = Math.sin(p.yaw), sz = Math.cos(p.yaw); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5; list.push({ x: p.x + sx * L * u, y: p.y + (p.h || 0) * u + 0.85, z: p.z + sz * L * u, yaw: p.yaw, c }); } }
  // arrows for the conveyor/machine ports near the player, including the object being placed
  portArrows(px, py, pz, T) {
    const L = this.logi, nodes = L.nodes();
    const ghost = T && FLOW_TYPES.has(T.item) && this.valid ? { t: T.item, x: T.x, y: T.y, z: T.z, yaw: T.yaw, load: {} } : null;
    const all = ghost ? nodes.concat([ghost]) : nodes;
    const near = all.filter((p) => p === ghost || (Math.hypot(p.x - px, p.z - pz) < 24 && Math.abs(p.y - py) < 8));
    const fed = new Set();
    for (const p of all) for (const key of ['out', 'L', 'R']) { const tg = ports(p)[key] && L.targetOf(p, all, key); if (tg && tg.node) fed.add(tg.node); }
    const list = [], run = this.flipHint ? this.runOf(this.flipHint - 1).map((i) => this.game.s.placed[i]) : [];
    if (run.length) { const c = L.targetOf(run[run.length - 1], all) ? PORT_COL.ok : PORT_COL.run; for (const p of run) this.beltArrows(p, c, list); } // the stretch looked at: which way it runs (0.5.314)
    for (const p of this.floating(px, py, pz)) list.push({ x: p.x, y: p.y + 2.1, z: p.z, yaw: 0, pitch: Math.PI / 2, big: 2, c: PORT_COL.run }); // these hang in the air (0.5.332)
    for (const p of near) {
      if (!FLOW_TYPES.has(p.t) || run.includes(p)) continue;
      const P = ports(p);
      for (const key in P) {
        const o = P[key], d = Math.hypot(o.x - p.x, o.z - p.z);
        if (d < 0.1) continue; // round intake: no direction to show
        const yaw = Math.atan2(o.x - p.x, o.z - p.z);
        if (key === 'in') list.push({ x: o.x, y: o.y + 0.5, z: o.z, yaw: yaw + Math.PI, c: fed.has(p) ? PORT_COL.ok : PORT_COL.in });
        else list.push({ x: o.x, y: o.y + 0.75, z: o.z, yaw, c: L.targetOf(p, all, key) ? PORT_COL.ok : PORT_COL.open });
      }
    }
    // which way the belt in hand will run (0.5.313)
    for (const p of (T && T.route) || []) if (p.item === 'band' || p.item === 'steilband') this.beltArrows(p, this.valid ? PORT_COL.ok : PORT_COL.bad, list);
    if (this.selId === 'gleis' && !(this.route && this.route.S.pre)) for (const pit of this.game.pits || []) if (Math.hypot(pit.x - px, pit.z - pz) < 24 && Math.abs(pit.y - py) < 8) for (const J of pitJoints(pit, this.game.s.placed)) list.push({ x: J.x, y: J.y + 0.55, z: J.z, yaw: J.out + (this.route ? Math.PI : 0), c: PORT_COL.rail });
    for (const e of this.freeEnds()) if (Math.hypot(e.x - px, e.z - pz) < 24 && Math.abs(e.y - py) < 8) list.push({ x: e.x, y: e.y + 0.45, z: e.z, yaw: e.out, c: PORT_COL.rail });
    return list;
  }
  // ---- railway placement: tracks snap to open track ends and need solid ground; carts/locos go on a track ----
  groundUnder(piece) {
    const L = pieceLen(piece);
    for (let sv = 0; sv <= L + 1e-6; sv += 0.4) {
      const P = pointAt(piece, Math.min(sv, L)), c = Math.cos(P.yaw), sn = Math.sin(P.yaw);
      for (const side of [-0.42, 0, 0.42]) {
        const x = P.x + side * c, z = P.z - side * sn;
        const hit = this.grid.raycast(x, P.y + 0.45, z, 0, -1, 0, 0.85, 0.03);
        if (!hit) return 'noGround';            // gap, hole or edge underneath
        if (hit.y > P.y + 0.22) return 'noGround'; // rock sticks up through the track
      }
    }
    return '';
  }
  updateRail(it, count, aim, camYaw, px, py, pz) {
    const R = this.rails; R.sync();
    const flip = Math.round(this.rot / (Math.PI / 2)) % 2 === 1;
    let target = null, why = '';
    if (isTrack(it.id)) {
      let J = null, bd = 1.6;
      for (const e of openEnds(R.net)) { const d = Math.hypot(e.x - aim.x, e.z - aim.z) + Math.max(0, Math.abs(e.y - aim.y) - 0.6); if (d < bd) { bd = d; J = e; } }
      const end = it.id === 'gleis_kurve' && flip ? 1 : 0;
      let piece;
      if (J) {
        piece = placeFrom(it.id, J, J.out, end, 0);
        const far = pointAt(piece, end ? 0 : pieceLen(piece));
        const hit = this.grid.raycast(far.x, far.y + 0.8, far.z, 0, -1, 0, 1.6, 0.03);
        let dh = hit ? hit.y - J.y : 0;
        if (Math.abs(dh) > RAIL.maxSlope) why = 'tooSteep';
        dh = Math.max(-RAIL.maxSlope, Math.min(RAIL.maxSlope, dh));
        if (Math.abs(dh) < 0.04) dh = 0;
        piece = placeFrom(it.id, J, J.out, end, Math.round(dh * 100) / 100);
      } else {
        const yaw = Math.round((camYaw + this.rot) / (Math.PI / 4)) * (Math.PI / 4);
        piece = { t: it.id, x: aim.x, y: aim.y, z: aim.z, yaw, h: 0 };
      }
      if (!why) why = this.groundUnder(piece);
      const L = pieceLen(piece), mid = pointAt(piece, L / 2), fin = pointAt(piece, L);
      const reach = Math.hypot(mid.x - px, mid.z - pz) < REACH && Math.abs(mid.y - py) < REACH_UP;
      const own = this.canBuild(piece.x, piece.z) && this.canBuild(fin.x, fin.z);
      const dup = this.game.s.placed.some((q) => isTrack(q.t) && Math.hypot(q.x - piece.x, q.z - piece.z) < 0.3 && Math.abs(q.y - piece.y) < 0.5 && Math.cos(q.yaw - piece.yaw) > 0.9);
      if (!why) why = count <= 0 ? this.noWhy : !own ? 'buildArea' : !reach ? 'tooFar' : dup ? 'occupied' : railObstacle(piece, this.game.s.placed) ? 'railWay' : '';
      else if (count <= 0) why = this.noWhy;
      target = { item: it.id, x: piece.x, y: piece.y, z: piece.z, yaw: piece.yaw, h: piece.h };
    } else {
      const n = nearest(R.net, aim.x, aim.y, aim.z, 1.5);
      if (!n) { why = count <= 0 ? this.noWhy : 'noTrack'; target = { item: it.id, x: aim.x, y: aim.y, z: aim.z, yaw: camYaw, h: 0 }; }
      else {
        const pc = R.net.pcs[n.k]; let sv = n.s;
        if (!pc.link[0]) sv = Math.max(sv, 0.9); if (!pc.link[1]) sv = Math.min(sv, pc.len - 0.9); // not over the buffer
        const P = pointAt(pc.p, sv);
        let yaw = P.yaw; if (Math.cos(camYaw - yaw) < 0) yaw += Math.PI; if (flip) yaw += Math.PI;
        const busy = R.vehicles().some((v) => Math.hypot(v.x - P.x, v.z - P.z) < gapOf(v, it.id === 'lore_gross' ? { big: 1 } : { t: it.id }) && Math.abs(v.y - P.y) < 1);
        const reach = Math.hypot(P.x - px, P.z - pz) < REACH && Math.abs(P.y - py) < REACH_UP;
        why = count <= 0 ? this.noWhy : busy ? 'occupied' : !reach ? 'tooFar' : '';
        target = { item: it.id, x: P.x, y: P.y, z: P.z, yaw, h: 0 };
      }
    }
    this.valid = !why; this.reason = why;
    if (!this.ghost || this.ghostType !== it.id || Math.abs(this.ghostH - target.h) > 0.005) {
      this.clearGhost();
      this.ghost = buildPlaceable(this.scene, it.id, { ghostMat: this.ghostOk, h: target.h });
      this.ghostType = it.id; this.ghostH = target.h;
    }
    this.ghost.setEnabled(true);
    this.ghost.position.set(target.x, target.y + (isVehicle(it.id) ? 0.05 : 0), target.z); this.ghost.rotation.y = target.yaw;
    const gm = this.valid ? this.ghostOk : this.ghostBad;
    this.paintGhost(this.ghost, gm);
    this.target = target;
  }
  // hide objects far away from the player (underground they are never visible from afar anyway)
  cull(px, py, pz) {
    if (this.track) this.track.cull(px, py, pz);
    for (const o of this.objs) {
      const far = o.p && o.p.t === 'windrad' ? 260 : o.p && isSrad(o.p.t) ? 400 : 110;
      const top = o.p && o.p.t === 'tbm' && o.p.oy !== undefined ? o.p.oy : o.node.position.y; // the boring machine: seen at its start frame too
      const vis = Math.hypot(o.node.position.x - px, Math.min(Math.abs(o.node.position.y - py), Math.abs(top - py)), o.node.position.z - pz) < far;
      if (o.node.isEnabled() !== vis) o.node.setEnabled(vis);
    }
  }
  // wind turbine rotors turn with the wind
  syncPower(dt, wind) {
    for (const o of this.objs) { const r = o.node.metadata && o.node.metadata.rotor; if (r) r.rotation.z += dt * wind * 4.5; const ch = o.node.metadata && o.node.metadata.charge; if (ch && o.p) ch(chargeOf(o.p)); }
  }
  // carts and locos follow their logical position; cart shows its load
  syncRail(dt = 1 / 45) {
    if (this.scene && this.rails && this.eye) { this.switches = this.switches || makeSwitchViews(this.scene); this.switches.update(this.rails.net, dt, this.eye.x, this.eye.y, this.eye.z); }
    if (this.scene) { this.track = this.track || makeTrackLayer(this.scene, () => this.onTrackChange && this.onTrackChange()); this.track.sync(this.game.s.placed, (p) => this.stands(p), this.rails && this.rails.net); }
    for (const o of this.objs) {
      const p = o.p; if (!p || !isVehicle(p.t)) continue;
      o.node.position.set(p.x, p.y + 0.05, p.z); o.node.rotation.y = p.yaw;
      const q = this.rails && this.rails.pos && this.rails.pos.get(p), pc = q && this.rails.net.pcs[q.k]; // nose up / down on a slope
      o.node.rotation.x = pc ? -Math.atan((pc.p.h || 0) / pc.len * q.dir) : 0;
      // solid body along the cart (you can no longer walk through it)
      if (!o.collider) { o.collider = { seg: [0, 0, 0, 0], r: 0.5, maxY: 0, minY: 0, prop: true }; this.col.push(o.collider); }
      const hl = p.big ? 0.8 : p.t === 'lok' ? 0.75 : 0.55, hx = Math.sin(p.yaw) * hl, hz = Math.cos(p.yaw) * hl;
      o.collider.seg = [p.x - hx, p.z - hz, p.x + hx, p.z + hz]; o.collider.maxY = p.y + vehicleTop(p.t, p.big); o.collider.minY = p.y - 1.6;
      o.collider.off = !!(this.pushing && this.pushing.has(p));
      const md = o.node.metadata;
      if (md && md.kipp && md.kipp.busy) md.kipp.step(Math.min(dt, 0.05), p.load, o.node);
      if (md && md.load) md.load(p.load, capOfCart(p));
      if (md && md.roll) { // wheels turn by the distance driven along the vehicle's heading
        const q = o.last || (o.last = [p.x, p.z]), d = (p.x - q[0]) * Math.sin(p.yaw) + (p.z - q[1]) * Math.cos(p.yaw);
        q[0] = p.x; q[1] = p.z; if (Math.abs(d) < 1) md.roll(d);
      }
    }
  }
  // animate material on belts (flow map from Logistics: node → kg/s); matFor(material id) → render material in that colour
  // which belt piece hands over to which (0.5.220), straight on or through a merger / splitter / sorter
  linkBelts() {
    const belts = this.objs.concat(this.dis || []).filter((o) => o.rocks && o.p), key = (this.dis || []).length + ':' + this.objs.length + ':' + this.objs.reduce((a, o) => a + (o.p ? o.p.x * 3 + o.p.z * 7 + (o.p.yaw || 0) : 0), 0).toFixed(2);
    if (key === this.beltKey || !this.logi) return;
    this.beltKey = key;
    const nodes = this.logi.nodes(), byP = new Map(belts.map((o) => [o.p, o])), PASS = ['zusammen', 'teiler', 'sortierer2', 'sortierer3'];
    for (const o of belts) { o.flow || (o.flow = newFlow()); o.ups = []; }
    for (const from of belts) {
      const walk = (p, direct, depth) => {
        for (const k of direct ? ['out'] : ['out', 'R', 'L']) {
          const t = this.logi.targetOf(p, nodes, k), q = t && t.node;
          if (!q) continue;
          const to = byP.get(q);
          if (to) { if (to !== from) to.ups.push({ st: from.flow, direct }); }
          else if (depth < 3 && PASS.includes(q.t)) walk(q, false, depth + 1);
        }
      };
      walk(from.p, true, 0);
    }
  }
  // how far (metres below the belt surface) the lumps fall at the free end of a belt before they disappear into what is there
  dropDepth(o) {
    const p = o.p, out = ports(p).out, top = out.y + 0.5, tg = this.logi && this.logi.targetOf(p, this.logi.nodes());
    if (tg && !tg.node) return 0.9;                                                   // lift platform
    if (tg) return { trichter: 0.55, lager: 0.7, abwurf: 1.25, zusammen: 0.35, becherwerk: 0.35, lore: Math.max(0.12, top - tg.node.y - 0.9) }[tg.node.t] ?? 0.08; // machines: straight into their mouth
    const g = this.groundY(out.x, out.z, out.y), r = g === null ? this.grid.raycast(out.x, out.y + 0.3, out.z, 0, -1, 0, 9, 0.05) : { y: g }, y = r ? r.y : out.y - 9;
    const h = heapNear(this.game.s, out.x, y, out.z, p.load), H = h ? (h.pal ? PAL.h + heapKg(h) / PAL.cap * 0.45 : shapeOf(h).h * 0.6) : 0;
    return Math.max(0.1, top - y - H);
  }
  animateBelts(dt, flow, matFor) {
    if (!this.dis) this.syncDischarge();
    this.linkBelts();
    const ribs = this.ribs || (this.ribs = new BeltRibs(this.scene));
    ribs.begin(); const cleats = this.cleats || (this.cleats = new BeltRibs(this.scene, 900, true)); cleats.begin(); this.beltFrame = (this.beltFrame || 0) + 1; let slot = 0;
    const cam = this.scene && this.scene.activeCamera, e = cam && cam.globalPosition;
    for (const o of this.objs) { // shaft bucket belts
      const p = o.p; if (!p.shaft || !p.sole) continue;
      if (flow && flow.get(p) > 0) o.shaftRun = 1; else o.shaftRun = Math.max(0, (o.shaftRun || 0) - dt);
      if (o.shaftRun > 0 && this.shaftLayer) this.shaftLayer.run(p.shaft, dt);
    }
    for (const o of this.dis.length ? this.objs.concat(this.dis) : this.objs) {
      if (o.buckets) { const p = o.p; let main = null, best = 0; for (const k in p.load || {}) if (p.load[k] > best) { best = p.load[k]; main = k; } 
        // 0.5.233: it often hands on what it gets within one moment and then holds nothing when we look – the buckets still show what they carry
        const runs = !!flow && flow.get(p) > 0, now = best > 0.5 ? main : (runs && this.logi && this.logi.passed && this.logi.passed.get(p)) || null;
        if (now) { o.bMat = now; o.bHold = 1.5; } else o.bHold = Math.max(0, (o.bHold || 0) - dt);
        o.bRun = runs ? 1 : Math.max(0, (o.bRun || 0) - dt);
        o.buckets.step(dt, o.bRun > 0, o.bHold > 0 && matFor ? matFor(o.bMat) : null, e); continue; }
      if (o.mover) { // merger, splitter …: bursts pass within a moment, so what is shown stays a little (no blinking lid)
        const p = o.p, h = o.held || (o.held = { mix: {}, mat: null, t: 0, kg: 0, run: 0 }); let kg = 0; for (const k in p.load || {}) kg += p.load[k];
        h.t = kg > 0.5 ? FLOW.hold : Math.max(0, h.t - dt); if (kg > 0.5) h.kg = kg; h.run = flow && flow.get(p) > 0 ? FLOW.hold : Math.max(0, h.run - dt);
        const main = colourOf(h, p.load || {}, Math.min(0.1, dt));
        o.mover.step(dt, h.run > 0, h.t > 0 && main && matFor ? matFor(main) : null, h.t > 0 ? h.kg / Math.max(1, capOf(p)) : 0, p, e); continue;
      }
      if (!o.rocks) continue;
      const p = o.p; let rk = o.rocks.mesh; // (what moves on an excavator's belt is booked with the machine)
      if (p.srad) { const M = p.srad, on = !!flow && flow.get(M) > 0; o.disT = on ? 0.4 : Math.max(0, (o.disT || 0) - dt); let n = 0; for (const k in M.load) n += M.load[k]; p.load = {}; if (n > 0.01) for (const k in M.load) p.load[k] = M.load[k] / n * capOf(p) * 0.45; else if (o.disT > 0 && o.disL) p.load = o.disL; if (n > 0.01) o.disL = p.load; }
      let kg = 0; for (const k in (p && p.load) || {}) kg += p.load[k];
      // a belt that hands everything on within one moment holds nothing when we look: it still shows what just passed (0.5.231)
      let seenLoad = p.load || {}; if (kg <= 0.001 && flow && flow.get(p) > 0 && this.logi && this.logi.passed) { const m = this.logi.passed.get(p); if (m) { kg = Math.max(0.1, capOf(p) * 0.01); seenLoad = { [m]: kg }; } }
      // what is seen follows the logic calmly: stretches that travel along the line (bandfluss.js)
      const st = o.flow || (o.flow = newFlow()), W = o.rocks.len, s0 = o.rocks.s0, stopped = p.st === 'noPower' || p.st === 'lowPower' || !!(this.logi && this.logi.motors && this.logi.motors.part(p) <= 0);
      flowStep(st, Math.min(0.1, dt), W, kg / Math.max(1, capOf(p)), p.srad ? o.disT > 0 : !!(flow && flow.get(p) > 0) || !!(this.logi && this.logi.rolling && this.logi.rolling.has(p)), stopped, o.ups, p.srad ? o.disT > 0 : this.logi && this.logi.fed ? this.logi.fed.has(p) : undefined);
      // the colour stays while the tail runs out; straight behind another belt it takes that one's colour
      const before = o.ups && o.ups.length === 1 && o.ups[0].direct ? o.ups[0].st : null;
      let colour = colourOf(st, seenLoad, Math.min(0.1, dt));
      if (before && before.segs.length && before.mat) { colour = st.mat = before.mat; st.mix = { ...before.mix }; }
      else if (!Object.keys(st.mix).length) { const up = o.ups && o.ups.find((u) => u.st.segs.length && Object.keys(u.st.mix).length); if (up) st.mix = { ...up.st.mix }; }
      if (colour && matFor) o.mat = matFor(colour);
      // metal bars ride one behind the other instead of a heap with lumps (0.5.292), gems as crystals (0.5.294, unless the load is mixed)
      const bars = isBar(colour), kind = bars ? 'bar' : isCrystal(colour) && shareOf(st.mix, colour) > 0.6 ? (colour === 'diamant' ? colour : 'quarz') : '';
      if (colour && o.newRocks && kind !== (o.kind || '')) { const K = o.kinds || (o.kinds = { '': o.rocks }); o.kind = kind; o.asBars = bars; rk.isVisible = false; o.rocks = K[kind] || (K[kind] = o.newRocks(kind)); rk = o.rocks.mesh; o.rkRun = null; if (o.mat) rk.material = o.mat; }
      const has = st.segs.length > 0, mat = o.mat || null; o.idle = has ? 0 : Math.min(9, (o.idle ?? 9) + dt); const runs = !stopped && st.still <= FLOW.jam && o.idle < 1.2; // an empty belt stands still (0.5.313)
      // far away or out of the picture it is drawn anew less often (0.5.260); the logic above still runs every frame
      const dist = e ? Math.max(0, Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) - (p.len || 2) / 2) : 0, inView = !e || inPicture(this.scene.frustumPlanes, p.x, p.y, p.z, (p.len || 2) / 2 + 2);
      const pace = beltPace(dist, inView), due = pace === 1 || (this.beltFrame + slot++) % pace === 0 || o.was !== has || o.wasRun !== runs || o.wasMat !== colour || o.wasRk !== rk;
      if (due) { o.was = has; o.wasRun = runs; o.wasMat = colour; o.wasRk = rk; }
      // the belt itself runs too, loaded or empty, at the speed of the material
      if (o.path && o.node.isEnabled() && !(e && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) > RIB.near + (p.len || 2) / 2)) {
        if (runs) o.run = (o.run + Math.min(0.1, dt) * FLOW.speed / RIB.spacing) % 1;
        if (inView) (p.steil ? cleats : ribs).keep(o, o.path, o.run, o.world || (o.world = o.tilt.computeWorldMatrix(true).m.slice()), due);
      }
      o.bed.isVisible = has && !o.asBars; if (o.bed.bow) o.bed.bow.mesh.isVisible = has && !o.asBars;
      // the lumps only near you: further away the heap alone is enough
      const near = !e || !(Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) > 34 + (p.len || 2) / 2);
      // lumps falling off the end finish their fall when the belt has just run empty
      o.tail = has ? 1 : Math.max(0, (o.tail || 0) - (runs ? dt : 0));
      const falling = o.rocks.falls && o.tail > 0;
      rk.isVisible = (has || falling) && near;
      o.late = near && runs ? (o.late || 0) + dt : 0; // time the lumps still have to catch up
      if (!has && !(falling && near)) continue;
      if (!due) continue;
      if (o.rocks.falls && (o.dropT = (o.dropT ?? 0) - dt) <= 0) { o.dropT = 0.5; o.drop = this.dropDepth(o); }
      const sc = has ? layer(st) : o.rkSc || 0.5;
      o.bed.scaling.y = sc * BED_FLAT; if (o.bed.bow) o.bed.bow.set(sc * BED_FLAT); if (mat && (o.bedOf !== mat || rk.material !== mat)) { const low = matFor && isGem(colour) ? matFor(under(colour)) : mat; o.bedOf = mat; o.bed.material = low; rk.material = mat; if (o.bed.bow) o.bed.bow.mesh.material = low; }
      const whole = st.segs.some((g) => g.a <= -FLOW.ramp && g.b >= W + FLOW.ramp); // covered from end to end: nothing to work out along the belt
      const mark = whole ? 'w' : st.segs.map((g) => Math.round(g.a * 50) + '_' + Math.round(g.b * 50)).join() + ':' + Math.round(sc * 50);
      o.bed.cover(mark, (z) => weight(st, z - s0));
      const thin = e ? rockThin(Math.max(0, Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) - (p.len || 2) / 2)) : 1;
      if (near && (runs || o.rkRun !== runs || Math.abs((o.rkSc || 0) - sc) > 0.03 || o.rkThin !== thin || o.rkMark !== mark || o.rkDom !== colour)) { o.rkRun = runs; o.rkSc = sc; o.rkThin = thin; o.rkMark = mark; o.rkDom = colour; o.rocks.step(runs ? o.late * FLOW.speed : 0, sc, thin, whole ? null : (u) => weight(st, u), colour ? { dom: colour, shares: mixShares(st.mix) } : null, runs ? o.drop : -9); o.late = 0; /* (a belt that stops leaves nothing hanging in the air) */ }
    }
    ribs.end(); cleats.end();
  }
  // bucket-wheel excavator: the whole field is shown in front of the player (turns in 90° steps, slides back inside the property)
  updateSrad(it, count, camYaw, px, pz) {
    const S = SRAD[it.id], W = this.game.world, HP = Math.PI / 2, yaw = Math.round(camYaw / HP) * HP + Math.round(this.rot / HP) * HP;
    const loop = fieldLoop(it.id, 32), f = { t: it.id, ox: 0, oz: 0, yaw }, pts = loop.map(([v, z]) => toWorld(f, v, z)), xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]);
    const hx = Math.max(...xs), hz = Math.max(...zs), fx = Math.round(Math.sin(camYaw)), fz = Math.abs(Math.sin(camYaw)) > 0.707 ? 0 : Math.sign(Math.cos(camYaw)), dx = fz ? 0 : fx || 1;
    f.ox = px + dx * (hx + 1.5); f.oz = pz + fz * (hz + 1.5);
    const P = W.property; if (P) { const cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v))); f.ox = cl(f.ox, P.x0 + hx + 0.1, P.x1 - hx - 0.1); f.oz = cl(f.oz, P.z0 + hz + 0.1, P.z1 - hz - 0.1); }
    const old = oldPit(this.game.s, it.id, f.ox, f.oz, 8); if (old) { f.ox = old.ox; f.oz = old.oz; f.yaw = old.yaw; }
    const key = [it.id, f.ox.toFixed(1), f.oz.toFixed(1), f.yaw.toFixed(2), this.game.s.placed.length, this.game.s.digs.length].join();
    if (this.srKey !== key || performance.now() - (this.srT || 0) > 3000) { this.srKey = key; this.srT = performance.now(); this.srChk = old ? { ok: true, reason: '', oy: old.oy, ry: old.ry } : fieldCheck(f, W, this.game.s.placed); }
    const c = this.srChk; this.valid = c.ok && count >= 1; this.reason = count < 1 ? this.noWhy : c.reason;
    if (!this.ghost || this.ghostType !== it.id) { this.clearGhost(); this.ghost = buildPlaceable(this.scene, it.id, { ghostMat: this.ghostOk }); this.ghostType = it.id; }
    this.ghost.setEnabled(true); this.ghost.position.set(f.ox, old ? old.ry : c.oy, f.oz); this.ghost.rotation.y = f.yaw; this.paintGhost(this.ghost, this.valid ? this.ghostOk : this.ghostBad);
    this.target = { item: it.id, x: f.ox, y: c.oy, z: f.oz, yaw: f.yaw, h: 0 }; void S;
  }
  // machines follow their timetable; the body is solid (unless it rolls over the spot you stand on – then it lets you out)
  syncSrad(dt, cam, matOf, pl) {
    this.syncAirCables();
    for (const o of this.objs) {
      if (!o.p || !isSrad(o.p.t)) continue;
      const p = o.p, S = SRAD[p.t]; o.node.metadata.sync(dt, cam, matOf);
      if (p.two && !o.two) { o.two = true; const T = toWorld(p, S.beltV - 0.6, S.zT + OUT2), u = sradOut(p, 1), c2 = { seg: [T[0], T[1], u.x, u.z], r: 0.45, maxY: p.ry + 1, minY: p.ry - 1, prop: true }; o.colliders.push(c2); this.col.push(c2); this.refreshBelts(p); }
      if (o.pitLay !== p.lay) { o.pitLay = p.lay; pitColliders(p).forEach((q, i) => Object.assign(o.pit[i], q)); } // (the pit conveyor sinks with every slice)
      const l = S.tl / 2 - S.half * 0.6, sx = Math.sin(p.yaw) * l, sz = Math.cos(p.yaw) * l, c = o.collider; c.seg = [p.x - sx, p.z - sz, p.x + sx, p.z + sz]; c.maxY = p.y + 4; c.minY = p.y - 1.9;
      if (pl) { const vx = 2 * sx, vz = 2 * sz, t = Math.max(0, Math.min(1, ((pl.x - c.seg[0]) * vx + (pl.z - c.seg[1]) * vz) / (vx * vx + vz * vz))), d = Math.hypot(pl.x - c.seg[0] - vx * t, pl.z - c.seg[1] - vz * t); c.off = d < c.r + 0.31 && (c.off || d < c.r + 0.2); }
    }
  }
  // excavator you can operate from here: next to the machine or at the switch box on the rim
  nearSrad(px, py, pz) {
    return this.game.s.placed.findIndex((p) => { if (!isSrad(p.t)) return false; const u = sradOut(p); return (Math.hypot(u.x - px, u.z - pz) < 3.2 && Math.abs(u.y - py) < 2.5) || (Math.hypot(p.x - px, p.z - pz) < SRAD[p.t].half + 2.4 && Math.abs(p.y - py) < 2.5); });
  }
  // the tunnel excavator crawls along its tunnel: the logic moves on by half a metre at a time, what you see glides (0.5.298, fraese.js)
  syncBagger(dt) {
    for (const o of this.objs) {
      if (!o.p || o.p.t !== 'bagger') continue;
      const p = o.p, M = o.node.metadata && o.node.metadata.tb, run = !!(p.on && p.state === 'run'), u = p.u || 0;
      const moved = o.tu === undefined ? 0 : u - o.tu, was = o.lag || 0; o.tu = u;
      o.lag = o.lag === undefined ? lagOf(p) : Math.max(0, glide(was, lagOf(p), moved, dt));
      o.node.position.set(p.x, p.y, p.z); o.node.rotation.y = p.yaw; if (M) o.node.rotation.x = -Math.atan(p.slope || 0);
      // solid body that moves along with the machine
      const next = baggerColliders(p, o.lag);
      if (!o.colliders) { o.colliders = next; this.col.push(...next); } else o.colliders.forEach((c, i) => Object.assign(c, next[i]));
      if (!M) continue;
      o.runK = (o.runK || 0) + ((run ? 1 : 0) - (o.runK || 0)) * Math.min(1, dt / (run ? 0.5 : 0.35)); if (o.runK < 0.01 && !run) o.runK = 0;
      // the floor under the tracks (round tunnel, open ground), felt twice a second
      if ((o.feel = (o.feel || 0) - dt) <= 0) { o.feel = 0.5; const W = this.game && this.game.world, sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), sl = p.slope || 0; if (W && W.floorY) o.want = standOn([-1, 1].flatMap((a) => [-0.6, 0.1, 0.8].map((b) => { const f = b - o.lag, y0 = p.y + sl * f, y = W.floorY(p.x + cs * a * TB.trackX + sn * f, y0 + 1.1, p.z - sn * a * TB.trackX + cs * f); return y === null || y === undefined ? null : y - y0; }))); if (o.stand === undefined) o.stand = o.want || 0;
        // which rock the head cuts (null: air, e.g. through a tunnel that is already there), how dark it is here
        if (W && W.solidAt && W.materialAt) { const f = BAGGER.reach + 0.5, y0 = p.y + sl * f + BAGGER.R, X = p.x + sn * f, Z = p.z + cs * f; o.rock = [[0, 0.75], [0, 0], [0, -0.75], [0.75, 0], [-0.75, 0]].some(([a, h]) => W.solidAt(X + cs * a + sn * 1.2, y0 + h + sl * 1.2, Z - sn * a + cs * 1.2)) ? W.materialAt(X, y0, Z) : null; o.dark0 = W.depthAt ? W.depthAt(p.x, p.y + 1.5, p.z) : 0; } }
      const st0 = o.stand || 0; o.stand = st0 + ((o.want || 0) - st0) * Math.min(1, dt * 2); if (Math.abs(o.stand - (o.want || 0)) < 0.002) o.stand = o.want || 0;
      if (M.lights) { o.blink = ((o.blink || 0) + dt) % 1; o.dark = darkAt(o.dark0 || 0, this.night || 0); M.lights(signalOf(p), lampsOn(p), o.blink < 0.5); M.mat = o.rock || null;
        const near = this.eye ? Math.hypot(this.eye.x - p.x, this.eye.y - p.y, this.eye.z - p.z) < 40 : true; M.near = near; M.show(near); if (!o.filled) { o.filled = true; const ld = p.load || {}, k = Object.keys(ld).sort((a, b) => ld[b] - ld[a])[0]; if (u > 0 && (k || o.rock)) M.fill(k || o.rock); } }
      const e = this.eye, far = e ? Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) > 70 : false, drove = Math.max(0, moved + was - o.lag);
      if (far ? (o.skip = (o.skip || 0) + 1) % 20 : false) { o.owe = (o.owe || 0) + drove; continue; }
      if (o.runK > 0 || drove > 1e-6 || !o.shown || Math.abs((o.shownLag || 0) - o.lag) > 1e-6 || o.stand !== st0) { if (!(M.rest && !run && u === 0 && !o.runK)) { M.rest = false; M.step(dt, drove + (o.owe || 0), o.runK, o.lag, o.stand, p.slope || 0); } o.owe = 0; o.shown = true; o.shownLag = o.lag; }
    }
  }
  // follow the boring machines down their holes, spin the cutter head while running
  // lift, lamps, railing of all shafts; railing, cage and gates are solid
  syncSigns(dt, px, py, pz) { if (this.scene) { this.signs = this.signs || makeSigns(this.scene); this.signs.sync(dt, this.game.s.placed, px, py, pz); } }
  syncShafts(px, py, pz) {
    const list = this.game.s.shafts || [];
    if (this.scene) { this.shaftLayer = this.shaftLayer || makeShaftLayer(this.scene); this.shaftLayer.sync(list, px, py, pz); }
    if (!this.railed) this.railed = new Map();
    for (const id of [...this.railed.keys()]) if (!list.some((q) => q.id === id)) { // (a machine picked up before it drilled leaves no shaft)
      for (const c of [...this.railed.get(id), ...this.rails0.get(id)]) { const i = this.col.indexOf(c); if (i >= 0) this.col.splice(i, 1); }
      this.railed.delete(id); this.rails0.delete(id);
    }
    for (const sh of list) { // gates and cage move: the colliders are updated in place
      const next = liftSegs(sh), have = this.railed.get(sh.id);
      if (!have) { const fence = railSegs(sh); this.railed.set(sh.id, next); (this.rails0 = this.rails0 || new Map()).set(sh.id, fence); this.col.push(...fence, ...next); continue; }
      if (have.length === next.length) have.forEach((c, i) => Object.assign(c, next[i]));
      else { for (const c of have) this.col.splice(this.col.indexOf(c), 1); this.railed.set(sh.id, next); this.col.push(...next); }
    }
  }
  // the boring machine you can operate from here: at its start frame or next to it down below
  nearTbm(x, y, z) {
    return this.game.s.placed.findIndex((p) => p.t === 'tbm' && Math.hypot(p.x - x, p.z - z) < 4.6 && (Math.abs((p.oy ?? p.y) - y) < 2 || Math.abs(p.y - y) < 7));
  }
  syncTbm(dt) {
    for (const o of this.objs) {
      if (!o.p || o.p.t !== 'tbm') continue;
      o.node.position.y = o.p.y;
      if (o.collider) { o.collider.minY = o.p.y - 0.5; o.collider.maxY = o.p.y + 5.4; }
      if (o.node.metadata && o.node.metadata.nickel) o.node.metadata.nickel(o.p.ni !== undefined);
      if (o.node.metadata && o.node.metadata.top) setTbm(o.node, ((o.p.oy ?? o.p.y) - o.p.y) / SCHACHT.S, o.p.on && o.p.state === 'run' ? dt : 0);
      if (o.p.on && o.p.state === 'run' && o.node.metadata && o.node.metadata.head) o.node.metadata.head.rotation.y += dt * 2.5;
    }
  }
  // the belt next to you (distance to the belt line, not its middle – belts can be long)
  nearBelt(px, py, pz, r = 1.4) {
    const s = this.game.s.placed;
    let best = -1, bd = r;
    for (let i = 0; i < s.length; i++) {
      const p = s[i]; if (p.t !== 'band') continue;
      const ux = Math.sin(p.yaw), uz = Math.cos(p.yaw), hl = (p.len || 2) / 2;
      const t = Math.max(-hl, Math.min(hl, (px - p.x) * ux + (pz - p.z) * uz));
      const d = Math.hypot(p.x + ux * t - px, p.z + uz * t - pz), by = p.y + (p.h || 0) * t / (2 * hl);
      if (d < bd && py > by - 1.8 && py < by + 1.2) { bd = d; best = i; }
    }
    return best;
  }
  nearPlaced(types, px, py, pz, r = 2.2) {
    const s = this.game.s.placed;
    let best = -1, bd = r;
    for (let i = 0; i < s.length; i++) { const p = s[i]; if (!types.includes(p.t)) continue; const d = Math.hypot(p.x - px, p.z - pz); if (d < bd && Math.abs(p.y - py) < 1.8) { bd = d; best = i; } }
    return best;
  }

  // ---- power cables: sagging cable between linked generators/junctions (rebuilt when the picture changes) ----
  updateCables() {
    const s = this.game.s, live = this.game.powerNodes ? this.game.powerNodes() : new Set(), grid = this.grid;
    const nodes = s.placed.filter((p) => NODE_TYPES.has(p.t)).map((p) => ({ t: p.t, x: p.x, y: p.y, z: p.z, m: p.m, on: live.has(p), h: p.t === 'verteiler' ? (p.m ? 1.0 : 0.45) : p.t === 'strommast' ? 1.0 : CABLE_H[p.t] || 0.6 }));
    const users = s.placed.filter((p) => (DEMAND[p.t] || (p.t === 'eimerzug' && p.el)) && p.t !== 'lok');
    const machines = users.map((p) => {
      // same point the power rule looks at (game.js, logistics.js, srad.js)
      if (p.t === 'tbm') { const c = Math.cos(p.yaw), sn = Math.sin(p.yaw); return { t: 'tbm', x: p.x - 2.05 * SCHACHT.S * c, y: p.oy ?? p.y, z: p.z + 2.05 * SCHACHT.S * sn, h: 0.9 * SCHACHT.S }; } // power goes in at the winch
      if (p.el && p.t === 'eimerzug') { const [x, z] = kranFoot(p); return { t: p.t, x, y: p.y, z, h: 0.5 }; }
      if (!isSrad(p.t)) return { t: p.t, x: p.ox ?? p.x, y: p.t === 'becherwerk' ? bechPowerY(p, grid.heightAt(p.x, p.z)) : p.oy ?? p.y, z: p.oz ?? p.z, h: 0.5 };
      // excavator: tall mast at the field edge, on the side away from the belt
      const u = toLocal(p, sradOut(p).x, sradOut(p).z), side = u[0] > 0 ? -1 : 1, [x, z] = toWorld(p, side * (fieldHalf(p.t)[0] + 1.6), 0), o = sradOut(p);
      return { t: p.t, x: o.x, y: o.y, z: o.z, air: { x, z, H: AIR[p.t] + 1.5 } };
    });
    // the belt motors: one cable to every line (0.5.313)
    if (this.logi && this.logi.motors) for (const l of this.logi.motors.lines) if (l.feed) machines.push({ t: 'band', x: l.feed.x, y: l.feed.y - (l.feed.lg || 0), z: l.feed.z, h: 0.5 });
    const sig = JSON.stringify([nodes.map((n) => [n.x, n.y, n.z, n.on]), machines.map((m) => [m.x, m.y, m.z])]);
    // redo it when the picture changes or the ground under a cable or pole has been dug away
    if (sig === this._cableSig && !(this._cableFeet || []).some((p) => !grid.solid(p.x, p.y - 0.15, p.z))) return;
    this._cableSig = sig;
    const env = { surface: (x, z) => grid.heightAt(x, z), ground: (x, z, ref) => { const h = grid.raycast(x, ref + 1.4, z, 0, -1, 0, 9, 0.06); return h ? h.y : null; } };
    const fields = s.placed.filter((p) => isSrad(p.t)).map((p) => { const [v, l] = fieldHalf(p.t); return { toL: (x, z) => toLocal(p, x, z), toW: (a, b) => toWorld(p, a, b), v, l }; })
      .concat(s.placed.filter((p) => p.t === 'windrad').map((p) => ({ toL: (x, z) => [x - p.x, z - p.z], toW: (a, b) => [p.x + a, p.z + b], v: 0.5, l: 0.5 })));
    const plan = planCables(nodes, machines, env, fields);
    for (const c of this.airCables || []) c.cable.dispose();
    this.airCables = plan.air.map((a) => ({ p: users[a.i], at: a.at, cable: makeAirCable(this.scene, a.on) }));
    this.syncAirCables();
    // what lies on the ground may not be dug away (the excavator's own cable is left out)
    this.game.cableRuns = plan.runs; this.game.cablePoles = plan.poles;
    this._cableFeet = [...plan.poles, ...plan.runs.flatMap((r) => r.pts.filter((_, i) => i % 3 === 1))].filter((p) => grid.solid(p.x, p.y - 0.15, p.z));
    if (this.cables) this.cables.dispose();
    this.cables = drawCables(this.scene, plan);
    // poles (also the junction poles above ground) stand in the way
    for (const c of this.poleCols || []) { const i = this.col.indexOf(c); if (i >= 0) this.col.splice(i, 1); }
    this.poleCols = plan.poles.map((p) => ({ seg: [p.x, p.z, p.x, p.z], r: 0.17, maxY: p.y + 4.3, minY: p.y - 0.2, prop: true }));
    this.col.push(...this.poleCols);
  }
  syncAirCables() {
    // the cable ends exactly at the tip of the mast on the machine (also when it leans on the ramp)
    for (const c of this.airCables || []) { const o = this.objs.find((q) => q.p === c.p); if (o && o.node.metadata.tip) c.cable.set(c.at, o.node.metadata.tip()); }
  }
  generatorNear(px, py, pz) {
    const s = this.game.s.placed;
    for (let i = 0; i < s.length; i++) if (['generator', 'windrad', 'solar', 'akku', 'bleispeicher', 'geothermie', 'verteiler', 'strommast'].includes(s[i].t) && Math.hypot(s[i].x - px, s[i].z - pz) < (s[i].t === 'geothermie' ? 3 : s[i].t === 'bleispeicher' ? 2.3 : 1.9) && Math.abs(s[i].y - py) < 1.5) return i;
    return -1;
  }

  // ---- lifts ----
  // Free shaft depth below a lift footprint (negative, relative to the shaft top), limited by the cable length.
  scanBottom(x, top, z, yaw, spec = this.game.liftSpec ? this.game.liftSpec() : { max: LIFT.maxDepth }, rad = 0.4) {
    // probe a circle of r = 0.4 m (the platform may touch the wall a little; works for round shafts)
    const pts = [[x, z]];
    for (let a = 0; a < 8; a++) pts.push([x + Math.cos(a * Math.PI / 4) * rad, z + Math.sin(a * Math.PI / 4) * rad]);
    let free = 0;
    this._tooDeep = false;
    for (let d = 0.1; d <= spec.max + 0.15; d += 0.1) {
      const y = top - d;
      if (pts.some(([px, pz]) => this.grid.solid(px, y - 0.04, pz))) break;
      if (d > spec.max) { this._tooDeep = true; break; } // shaft goes on, cable ends here
      free = d;
    }
    return -free;
  }
  lifts() { return this.objs.filter((o) => o.lift); }

  // ---- bucket hoists (hand-cranked) ----
  eimerzugs() { return this.objs.filter((o) => o.eimer); }
  // bucket elevator: the shaft above the foot must be free (1 × 1 m) up to the top
  // ---- hopper: snapping, moving ----
  // Where would a hopper stand if you aimed at `aim`? Snaps (nearest wins):
  //  1) outlet onto a free belt start / elevator foot / machine input   2) mouth under a free belt end / elevator head
  //  3) beside a belt, outlet onto its centre line at any point (the stand grows to the belt's height, up to 8 m)
  // → { x, y, z, yaw, lg, dock } (y = hopper outlet height) or null
  hopperSnap(aim, yaw, skip) {
    if (!this.logi || !aim) return null;
    const nodes = this.logi.nodes().filter((q) => q.yaw !== undefined && q !== skip), fed = new Set();
    for (const q of nodes) { const tg = this.logi.targetOf(q, nodes); if (tg && tg.node) fed.add(tg.node); }
    const groundAt = (x, y, z) => { const r = this.grid.raycast(x, y + 1.0, z, 0, -1, 0, 16, 0.03); return r ? r.y : null; };
    const make = (x, y, z, yw, d, dock) => {
      const gy = groundAt(x, y, z); if (gy === null) return null;
      let lg = Math.max(0, y - gy); if (lg < 0.12) lg = 0; if (lg > BELT_MAX_LEG) return null;
      return { x, y, z, yaw: yw, lg: Math.round(lg * 100) / 100, d, dock };
    };
    const high = !skip || skip.top, dock = high ? TOP_DOCK : HOPPER_DOCK, drop = high ? HOPPER_TOP : 0.5; // (an older hopper that is moved keeps its low mouth)
    let best = null;
    const take = (c) => { if (c && (!best || c.d < best.d)) best = c; };
    for (const q of nodes) {
      if (q.t === 'trichter') continue;
      const P = ports(q), dx = Math.sin(q.yaw), dz = Math.cos(q.yaw);
      if (P.in && !P.in.r && !fed.has(q) && q.t !== 'generator' && q.t !== 'lore') {
        const x = P.in.x - dx * 0.9, z = P.in.z - dz * 0.9, d = Math.hypot(aim.x - x, aim.z - z);
        if (d < 1.8) take(make(x, P.in.y, z, q.yaw, d, q.t));
      }
      if (P.out && !this.logi.targetOf(q, nodes)) {
        const x = P.out.x + dx * dock, z = P.out.z + dz * dock, d = Math.hypot(aim.x - x, aim.z - z), c = d < 1.8 ? make(x, P.out.y - drop, z, q.yaw, d, q.t) : null;
        if (c && !(high && this.grid.solid(x, c.y + 0.25, z))) take(c); // (a belt end lying on the ground is too low to fill it from above)
      }
    }
    if (best) return best;
    for (const q of nodes) {
      if (q.t !== 'band') continue;
      const P = ports(q), A = P.in, E = P.out, vx = E.x - A.x, vz = E.z - A.z, l2 = vx * vx + vz * vz;
      if (l2 < 0.5 || Math.abs(E.y - A.y) > 0.7 * Math.sqrt(l2)) continue;
      const t = Math.max(0.02, Math.min(0.98, ((aim.x - A.x) * vx + (aim.z - A.z) * vz) / l2));
      const cx = A.x + vx * t, cz = A.z + vz * t, cy = A.y + (E.y - A.y) * t, perp = Math.hypot(aim.x - cx, aim.z - cz);
      if (perp > 2.6) continue;
      let ux = cx - aim.x, uz = cz - aim.z; const ul = Math.hypot(ux, uz);
      if (ul < 0.3) { const bl = Math.sqrt(l2); ux = vz / bl; uz = -vx / bl; } else { ux /= ul; uz /= ul; }
      take(make(cx - ux * 1.15, cy, cz - uz * 1.15, Math.atan2(ux, uz), perp, 'band'));
    }
    return best;
  }
  // silo: its outlet goes exactly over the middle of a track or belt close by (they run through between its posts)
  siloSnap(aim) {
    let best = null;
    for (const q of this.game.s.placed) { if ((q.t !== 'gleis' && q.t !== 'band') || q.steil || Math.abs(q.y - aim.y) > 0.8) continue;
      const hl = (q.len || 2) / 2, dx = Math.sin(q.yaw), dz = Math.cos(q.yaw), t = Math.max(-hl, Math.min(hl, (aim.x - q.x) * dx + (aim.z - q.z) * dz)), x = q.x + dx * t, z = q.z + dz * t, d = Math.hypot(aim.x - x, aim.z - z);
      if (d < 0.9 && (!best || d < best.d)) best = { x, z, yaw: q.yaw, d }; }
    return best;
  }
  startMove(index) {
    const p = this.game.s.placed[index]; if (!canMove(p) || !this.active) return false;
    this.cancelMove(); this.moving = { index, p };
    const o = this.objs[index]; if (o && o.node) o.node.setEnabled(false);
    this.clearGhost(); this.hidePool(); return true;
  }
  cancelMove() {
    if (!this.moving) return;
    const o = this.objs[this.moving.index]; if (o && o.node) o.node.setEnabled(true);
    this.moving = null; this.clearGhost(); this.snapDock = null;
  }
  // every other machine (0.5.307): the same preview and rules as for a new one, only that it does not stand in its own way
  updateMoveAny(aim, camYaw, px, py, pz) {
    const M = this.moving, p = M.p, s = this.game.s, all = s.placed, along = onPoleOf(all, p), sel = this.selId, n = s.items[p.t];
    s.placed = all.filter((q) => q !== p && !along.includes(q)); s.items[p.t] = 1; this.selId = p.t; this.moving = null;
    s.placed.moving = true; try { this.preview(aim, camYaw, px, py, pz); } finally { s.placed = all; if (n === undefined) delete s.items[p.t]; else s.items[p.t] = n; this.selId = sel; this.moving = M; }
    const T = this.target; if (!T) return; T.move = true;
    if (T.m) { this.valid = false; this.reason = 'occupied'; } // (a junction on the ground stays one)
    else if (this.valid && tooFarFull(p, T.x, T.y, T.z)) { this.valid = false; this.reason = 'moveFar'; if (this.ghost) this.paintGhost(this.ghost, this.ghostBad); }
  }
  updateMove(aim, camYaw, px, py, pz) {
    const M = this.moving, p = M.p;
    let yaw = camYaw + this.rot, lg = 0, A = aim;
    const sn = this.hopperSnap(aim, yaw, p);
    if (sn) { A = { ...aim, x: sn.x, y: sn.y + 0.02, z: sn.z, n: [0, 1, 0] }; yaw = sn.yaw; lg = sn.lg; }
    else { const bt = this.railSide(aim, yaw, p, px, pz); if (bt) { A = bt.aim; yaw = bt.yaw; lg = bt.lg; } this.overRail = !!(bt && bt.lg); }
    this.snapDock = sn ? sn.dock : null;
    const rails = onRails({ t: 'trichter', x: A.x, y: A.y, z: A.z, yaw, lg }, this.game.s.placed);
    const floor = A.n[1] > 0.55, reach = Math.hypot(A.x - px, A.z - pz) < REACH && Math.abs(A.y - py) < REACH_UP, own = this.canBuild(A.x, A.z);
    const free = this.game.s.placed.every((q) => q === p || Math.hypot(q.x - A.x, q.z - A.z) > 0.45 || Math.abs(q.y - A.y) > 1);
    const stand = !lg || this.grid.solid(A.x, A.y - 0.02 - lg - 0.12, A.z), clash = this.clashOf({ t: 'trichter', top: p.top, x: A.x, y: A.y, z: A.z, yaw, lg }, { skip: p });
    this.valid = !clash && floor && reach && own && free && stand && !rails;
    this.reason = !own ? 'buildArea' : !floor ? 'notFloor' : !stand ? 'noStand' : !reach ? 'tooFar' : rails ? 'onRails' : clash ? clash : !free ? 'occupied' : '';
    if (!this.ghost || this.ghostType !== 'trichter' || Math.abs(this.ghostH - lg) > 0.05) {
      this.clearGhost();
      this.ghost = buildPlaceable(this.scene, 'trichter', { ghostMat: this.ghostOk, lg, low: !p.top });
      this.ghostType = 'trichter'; this.ghostH = lg;
    }
    this.ghost.setEnabled(true); this.ghost.position.set(A.x, A.y - 0.02, A.z); this.ghost.rotation.y = yaw;
    const gm = this.valid ? this.ghostOk : this.ghostBad;
    this.paintGhost(this.ghost, gm);
    this.target = { move: true, item: 'trichter', x: A.x, y: A.y - 0.02, z: A.z, yaw, lg, ...(!sn && this.overRail ? { rl: 1 } : {}) };
  }
  // click while moving: set the hopper down (it keeps its load) and rebuild its model
  moveClick() {
    const M = this.moving, T = this.target; if (!M || !T || !T.move) return { ok: false, reason: 'invalid' };
    if (!this.valid) return { ok: false, reason: this.reason || 'invalid' };
    const was = { ...M.p }, r = this.game.dispatch({ type: 'moveObj', index: M.index, x: T.x, y: T.y, z: T.z, yaw: T.yaw, lg: T.lg, rl: T.rl });
    if (!r.ok) return r;
    const o = this.objs[M.index]; if (o) this.despawn(o);
    this.objs[M.index] = this.spawn(M.p); this.refreshBelts(was); this.refreshBelts(M.p);
    for (const q of onPoleOf(this.game.s.placed, M.p)) { const i = this.game.s.placed.indexOf(q); if (this.objs[i]) { this.despawn(this.objs[i]); this.objs[i] = this.spawn(q); } }
    this.moving = null; this.clearGhost(); this.snapDock = null;
    return { ok: true };
  }
  // bucket elevator, 2nd step: the foot is set, the aimed height is where the head goes (shaft wall, a side tunnel, or the surface)
  updateBecherTop(it, count, aim) {
    const F = this.bechFoot;
    let len = Math.round((aim.y - F.y) * 10) / 10;
    // foot standing beside a silo: the elevator turns to it and gets just the height to fill it from above
    const sl = this.game.s.placed.find((q) => q.t === 'lager' && q.top && Math.abs(q.y - F.y) < 1.5 && Math.hypot(q.x - F.x, q.z - F.z) > 1.5 && Math.hypot(q.x - F.x, q.z - F.z) < 2.4 && Math.hypot(q.x - aim.x, q.z - aim.z) < 2.2);
    if (sl) { len = Math.max(3, Math.round((ports(sl).in.y + 0.1 - F.y) * 10) / 10); F.yaw = Math.atan2(sl.x - F.x, sl.z - F.z); }
    const fail = len < 3 ? 'bechMin' : len > BECHER_MAX ? 'bechMax' : !this.bechColumnFree(F.x, F.y, F.z, F.yaw, len) ? 'bechBlocked' : '';
    const shown = Math.max(3, Math.min(BECHER_MAX, len)), clash = this.clashOf({ t: 'becherwerk', x: F.x, y: F.y, z: F.z, yaw: F.yaw, len: shown });
    this.valid = !fail && !clash && count >= len - 0.051 && this.canBuild(F.x, F.z);
    this.reason = fail || (count < len - 0.051 ? 'money' : !this.canBuild(F.x, F.z) ? 'buildArea' : clash);
    if (!this.ghost || this.ghostType !== it.id || Math.abs(this.ghostH - shown) > 0.05) {
      this.clearGhost();
      this.ghost = buildPlaceable(this.scene, it.id, { ghostMat: this.ghostOk, h: shown, len: shown });
      this.ghostType = it.id; this.ghostH = shown;
    }
    this.ghost.setEnabled(true); this.ghost.position.set(F.x, F.y, F.z); this.ghost.rotation.y = F.yaw;
    const gm = this.valid ? this.ghostOk : this.ghostBad;
    this.paintGhost(this.ghost, gm);
    this.bechLen = len;
    this.target = { item: it.id, x: F.x, y: F.y, z: F.z, yaw: F.yaw, h: 0, len };
  }
  // left click with the bucket elevator: 1st click = foot, 2nd click = head height → place
  bechClick() {
    const T = this.target; if (!T || !this.valid) return null;
    if (!this.bechFoot) { this.bechFoot = { x: T.x, y: T.y, z: T.z, yaw: T.yaw }; return 'start'; }
    return 'place';
  }
  bechColumnFree(x, y, z, yaw, len) {
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    for (let d = 0.4; d <= len - 0.2; d += 0.4) for (const [lx, lz] of [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) if (this.grid.solid(x + lx * c + lz * sn, y + d, z - lx * sn + lz * c)) return false;
    return true;
  }
  // the four feet of the frame stand on solid ground (they reach 0.35 m below the placement height)
  eimerLegsOk(x, y, z, yaw, el = false) {
    return (el ? KRAN.b : KRAN.a).legs.every(([lx, lz]) => { const [wx, wz] = kranAt(x, z, yaw, lx, lz); return this.grid.solid(wx, y - 0.3, wz); });
  }
  // the hoist the player can work: next to the frame at the top, or next to the bucket down in the shaft
  eimerAt(px, py, pz) {
    let best = null, bd = 1e9;
    for (const o of this.eimerzugs()) {
      const p = o.eimer.p, d = Math.hypot(px - p.x, pz - p.z), by = p.y + (p.by || 0);
      const f = kranFoot(p), top = (d < 2.6 || Math.hypot(px - f[0], pz - f[1]) < 2.2) && Math.abs(py - p.y) < 1.8, low = d < 2.3 && Math.abs(py - by) < 1.7;
      if (!top && !low) continue;
      const dd = (top ? Math.min(d, Math.hypot(px - f[0], pz - f[1])) : d + 0.3);
      if (dd < bd) { bd = dd; best = { o, atTop: top && (p.by || 0) > -0.3, p }; }
    }
    // the player may have dug since the last look: keep "can it go down?" current
    if (best && !(performance.now() - best.o.eimer.seenT < 500)) { const E = best.o.eimer, p = best.p; E.seenT = performance.now(); E.bottom = this.scanBottom(p.x, p.y, p.z, p.yaw, { max: EIMER.maxDepth }, 0.3); E.tooDeep = this._tooDeep; }
    return best;
  }
  // mine fans turn while they have power
  tickFans(dt) { for (const o of this.objs) if (o.p && o.p.t === 'luefter' && o.p.pw && o.node.metadata && o.node.metadata.rotor) o.node.metadata.rotor.rotation.z += dt * 14; }
  // dir +1 = crank up, -1 = lower, 0 = rest; stamina is paid by the caller. Returns the hoist that moved (or null)
  tickEimer(dt, active, dir, stamina) {
    for (const o of this.eimerzugs()) {
      const E = o.eimer, p = E.p; let by = p.by || 0;
      const load = Object.values(p.load || {}).reduce((a, b) => a + b, 0);
      // electric crane: runs by itself once started (E up, Q down), as long as it has power
      let drive = o === active ? dir : 0;
      if (p.el) {
        drive = E.auto; E.noPower = false;
        if (drive) { const [fx, fz] = kranFoot(p); if (this.game.powerUse && !this.game.powerUse(p, fx, p.y, fz, DEMAND.elkran)) { E.noPower = true; drive = 0; } }
      }
      if (drive !== 0) {
        const dir = drive;
        E.scanT -= dt;
        if (E.scanT <= 0 || E.lastDir !== dir) { E.bottom = this.scanBottom(p.x, p.y, p.z, p.yaw, { max: EIMER.maxDepth }, 0.3); E.tooDeep = this._tooDeep; E.scanT = 0.5; }
        E.lastDir = dir;
        const spd = dir > 0 ? (p.el ? 1.7 : 0.95 * (1 - 0.45 * Math.min(1, load / kranCap(p))) * (stamina > 0.5 ? 1 : 0.4)) : -2.2;
        const nb = Math.max(E.bottom, Math.min(0, by + spd * dt));
        if (Math.abs(nb - by) > 1e-5) { by = nb; p.by = Math.round(by * 1000) / 1000; E.moved = dir; E.moving = true; } else { E.moving = false; E.auto = 0; }
      } else E.moving = false;
      setEimerGeometry(o.node, by, load / kranCap(p), by * 4);
    }
  }
  // 0 … 1: how much the lamps of a lit excavator fill the pit where you stand (full within 10 m, gone at 24 m)
  lampFill(px, py, pz, night = 0) {
    let f = 0; for (const o of this.objs) if (o.p && o.p.t === 'bagger' && lampsOn(o.p)) { const d = Math.hypot(o.p.x - px, o.p.y - py, o.p.z - pz); f = Math.max(f, 0.85 * darkAt(o.dark0 || 0, night) * Math.max(0, Math.min(1, (13 - d) / 8))); }
    for (const o of this.objs) { if (!o.p || !isSrad(o.p.t)) continue; const p = o.p, dark = sradDark(p, night); if (dark < 0.05) continue; const [x, z] = toWorld(p, SRAD[p.t].beltV, SRAD[p.t].zT);
      const d = Math.min(Math.hypot(p.x - px, p.y - py, p.z - pz), Math.hypot(x - px, p.y - py, z - pz)); f = Math.max(f, dark * Math.max(0, Math.min(1, (24 - d) / 14))); }
    return f;
  }
  // light points of placed mine lamps (a little in front of the surface)
  lampPoints(night = 0) {
    const ex = []; for (const o of this.objs) if (o.p && isSrad(o.p.t) && o.node.metadata) { const dark = sradDark(o.p, night); if (dark > 0.08) ex.push(...o.node.metadata.glows(dark, night)); }
    this.night = night; for (const o of this.objs) if (o.p && o.p.t === 'bagger' && lampsOn(o.p)) { const dark = darkAt(o.dark0 || 0, night); if (dark > 0.08) ex.push(...lightsOf(o.p, o.lag || 0, dark)); }
    for (const sh of this.game.s.shafts || []) if (this.eye && Math.hypot(sh.x - this.eye.x, sh.z - this.eye.z) < 20 && this.eye.y < sh.top - 0.5) ex.push(...lampsOf(sh, this.eye.y));
    return ex.concat(this.game.s.placed.filter((p) => p.t === 'grubenlampe').map((p) => { const n = decodeNormal(p.h); return { x: p.x + n[0] * 0.25, y: p.y + n[1] * 0.25, z: p.z + n[2] * 0.25 }; }));
  }
  // the lift whose platform the player is standing on
  liftAt(px, py, pz) {
    for (const o of this.lifts()) {
      const p = o.lift.p, dx = px - p.x, dz = pz - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < LIFT.half + 0.05 && Math.abs(lz) < LIFT.half + 0.05 && Math.abs(py - (p.y + o.lift.y)) < 0.4) return o;
    }
    return null;
  }
  // start/stop: dir +1 up to the top, -1 down to the bottom, 0 stop
  rideLift(o, dir) {
    const L = o.lift;
    if (dir === 0) { L.target = null; return; }
    L.bottom = this.scanBottom(L.p.x, L.p.y, L.p.z, L.p.yaw); L.tooDeep = this._tooDeep;
    L.target = dir > 0 ? 0 : L.bottom;
  }
  // send the platform to a height (relative to the top), e.g. when called from a side tunnel
  callLift(o, rel) {
    const L = o.lift;
    L.bottom = this.scanBottom(L.p.x, L.p.y, L.p.z, L.p.yaw); L.tooDeep = this._tooDeep;
    L.target = Math.max(L.bottom, Math.min(0, rel));
  }
  // a lift whose shaft the player stands next to (top rim or side tunnel), but not on the platform
  liftNear(px, py, pz) {
    for (const o of this.lifts()) {
      const L = o.lift, p = L.p;
      const d = Math.hypot(px - p.x, pz - p.z);
      if (d < 0.6 || d > 1.9) continue;
      const rel = py - p.y;
      if (rel > 0.6 || rel < L.bottom - 0.6) continue;
      if (Math.abs(rel - L.y) < 0.35 && L.target === null) continue; // already here
      return { o, rel };
    }
    return null;
  }
  // move platforms; carries the player standing on one. Returns platform floors for the controller.
  tickLifts(dt, ctrl) {
    const floors = [];
    this.liftMoving = false;
    for (const o of this.lifts()) {
      const L = o.lift, p = L.p;
      if (L.target !== null) {
        const onIt = this.liftAt(ctrl.x, ctrl.y, ctrl.z) === o;
        const spd = (this.game.liftSpec ? this.game.liftSpec().speed : LIFT.speed) * (this.game.liftElectric && this.game.liftElectric() && L.epow !== false ? 1.5 : 1);
        // ease in/out over the last metre so starts and stops are not abrupt
        const left = Math.abs(L.target - L.y);
        const step = Math.sign(L.target - L.y) * Math.min(left, spd * dt * Math.max(0.25, Math.min(1, left / 1.2)));
        const before = p.y + L.y;
        L.y += step;
        if (onIt) { ctrl.y += step; if (step > 0) ctrl.vy = Math.max(ctrl.vy, 0); }
        // parked buckets / wheelbarrows on the platform ride along
        for (const c of this.game.s.conts) {
          if (c.where !== 'world' || c.y === null || Math.abs(c.y - before) > 0.35) continue;
          const dx = c.x - p.x, dz = c.z - p.z, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw);
          if (Math.abs(dx * cs - dz * sn) <= LIFT.half + 0.1 && Math.abs(dx * sn + dz * cs) <= LIFT.half + 0.1) c.y = Math.round((c.y + step) * 1000) / 1000;
        }
        this.liftMoving = true; this.movingSpeed = spd;
        if (onIt && L.dual) L.dual = false; // somebody rides along: no swapping
        if (Math.abs(L.target - L.y) < 1e-4) {
          L.y = L.target; L.target = null;
          if (L.dual && L.fedAt !== undefined && Math.abs(L.y - L.fedAt) < 0.05) {
            // the two cages passed each other: the loaded one is at the top now, the empty one waits below
            const a = p.load || {}; p.load = p.load2 || {}; p.load2 = a; L.y = 0; L.dual = false; L.lastFeed2 = 0;
          }
          this.game.emit({ type: 'liftArrived', top: L.y > -0.05 });
        }
        p.py = Math.round(L.y * 1000) / 1000;
      }
      const dual = this.game.liftDual && this.game.liftDual() && L.fedAt !== undefined && L.fedAt < -0.05;
      // second cage mirrors the first: at the bottom while the first is at the top
      const y2 = dual ? (L.dual ? L.fedAt - L.y : L.fedAt) : null;
      if (o.node && (L.target !== null || o.y2 !== y2)) { setLiftGeometry(o.node, L.y, L.bottom, y2); o.y2 = y2; }
      floors.push({ x: p.x, z: p.z, yaw: p.yaw, half: LIFT.half + 0.05, y: p.y + L.y });
    }
    floors.push(...siloFloors(this.game.s.placed, ctrl.x, ctrl.y, ctrl.z));
    return floors;
  }

  // Does an object stand on solid ground? (belts, lifts, TBM and vehicles are not checked – see checkSupport)
  supported(p) {
    if (isTrack(p.t) && p.st) { const q = this.stands(p); return q.length > 0 || q.ground > 0; }
    if (isTrack(p.t)) {
      // a track needs ground under its middle and at least one end
      const L = pieceLen(p), pts = [0.15, L / 2, L - 0.15].map((sv) => pointAt(p, sv));
      const ok = pts.map((P) => this.grid.solid(P.x, P.y - 0.15, P.z) || this.grid.solid(P.x, P.y - 0.3, P.z));
      return ok[1] && (ok[0] || ok[2]);
    }
    if (p.t === 'eimerzug') return this.eimerLegsOk(p.x, p.y, p.z, p.yaw, !!p.el);
    if (p.t === 'grubenlampe') { const n = decodeNormal(p.h); return this.grid.solid(p.x - n[0] * 0.15, p.y - n[1] * 0.15, p.z - n[2] * 0.15); }
    const sd = p.t === 'trichter' ? (p.lg || 0) : 0; // a raised hopper stands on its legs
    return this.grid.solid(p.x, p.y - sd - 0.12, p.z) || this.grid.solid(p.x + 0.15, p.y - sd - 0.12, p.z) || this.grid.solid(p.x - 0.15, p.y - sd - 0.12, p.z);
  }
  static checked(t) { return t !== 'band' && t !== 'aufzug' && t !== 'tbm' && t !== 'bagger' && !isSrad(t) && !isVehicle(t); }
  // ground right under the first `n` metres of a belt (only where the belt lies close to the ground)
  static beltGround(b, n) {
    const L = b.len || 2, c = Math.cos(b.yaw), sn = Math.sin(b.yaw), out = [];
    for (let k = 0.3; k <= Math.min(L, n); k += 0.5) for (const w of [-0.4, 0, 0.4]) { const u = k - L / 2, y = b.y + (b.h || 0) * k / L; for (const d of [0.3, 1, 1.8]) out.push({ x: b.x + sn * u + c * w, y: y - d, z: b.z + c * u - sn * w }); }
    return out;
  }
  // Built things never vanish by themselves: a dig that would take the ground from under one is refused.
  // Returns the type of the first object that would lose its footing, or null.
  undermines(x, y, z, R, amount, skip = null) { // skip(p): these do not count (the tunnel excavator itself and what it lays)
    if (!this.grid.previewDig) return null;
    const near = this.game.s.placed.filter((p) => Builder.checked(p.t) && !p.st && Math.hypot(p.x - x, p.z - z) < R + 6 && Math.abs(p.y - y) < R + 4 && this.supported(p));
    // 0.5.229: under a track nothing may be dug away, anywhere along the piece (not only under its three support points)
    // 0.5.331: the layer it lies on stays, not only the one below it (its edge could be scraped off), out to the ends of the sleepers
    const held = (q) => this.grid.solid(q.x, q.y - (q.low ? 0.3 : 0.12), q.z);
    const beds = [];
    for (const p of this.game.s.placed) {
      if (!isTrack(p.t) || p.st || Math.hypot(p.x - x, p.z - z) > R + 7) continue;
      for (const q of trackBed(p)) if (Math.hypot(q.x - x, q.z - z) < R + 0.3 && q.y - y < R + 0.5 && y - q.y < R + 0.3 && (held(q) || (q.low = true, held(q)))) beds.push({ q, t: p.t });
    }
    // 0.5.266: the parts of the excavators at the surface keep their ground, and so does the first piece of a belt right behind an outlet
    const guard = (pts, t) => { for (const q of pts) if (Math.hypot(q.x - x, q.y - y, q.z - z) < R + 0.4 && this.grid.solid(q.x, q.y, q.z)) beds.push({ q, t, firm: true }); };
    for (const p of this.game.s.placed) if (isSrad(p.t) && Math.hypot(p.ox - x, p.oz - z) < 40 + R) {
      guard(rimPoints(p), p.t);
      for (const side of p.two ? [0, 1] : [0]) { const u = sradOut(p, side), b = this.game.s.placed.find((k) => { if (k.t !== 'band') return false; const w = ports(k).in; return Math.hypot(w.x - u.x, w.z - u.z) < 0.6 && Math.abs(w.y - u.y) < 0.6; }); if (b) guard(Builder.beltGround(b, 4), p.t); }
    }
    for (const sh of this.game.s.shafts || []) if (Math.hypot(sh.x - x, sh.z - z) < R + 7) guard(rimPointsOf(sh), 'tbm');
    // 0.5.270: every machine keeps the ground under its whole footprint
    for (const p of this.game.s.placed) if (!(skip && skip(p))) for (const q of guardPoints(p, x, y, z, R)) if (this.grid.solid(q.x, q.y, q.z)) beds.push({ q, t: p.el ? 'elektrokran' : p.t, firm: true });
    // 0.5.332: a stand under a belt can grow to BELT_STAND, below that the ground stays
    const feet = [];
    for (const p of this.game.s.placed) if (p.t === 'band' && p.y + Math.abs(p.h || 0) / 2 - (y - R) > BELT_STAND - 1 && y - R < p.y && Math.hypot(p.x - x, p.z - z) < R + (p.len || 2) / 2 + 1) {
      const sn = Math.sin(p.yaw || 0), cs = Math.cos(p.yaw || 0); for (const l of this.beltLegs(p, null)) { const fx = p.x + sn * l.s, fz = p.z + cs * l.s; if (Math.hypot(fx - x, fz - z) < R + 0.1 && l.top - (y - R) > BELT_STAND) feet.push([fx, l.top, fz]); } }
    for (const p of this.game.s.placed) if (p.st && isTrack(p.t) && Math.hypot(p.x - x, p.z - z) < R + pieceLen(p) + 1) for (const q of this.stands(p)) if (Math.hypot(q.x - x, q.z - z) < R + 0.6 && q.top - (y - R) > BELT_STAND) feet.push([q.x, q.top, q.z]);
    if (!near.length && !beds.length && !feet.length) return null;
    return this.grid.previewDig(x, y, z, R, amount, () => { const q = near.find((p) => !this.supported(p)); if (q) return q.t; const b = beds.find((e) => (e.firm ? !this.grid.solid(e.q.x, e.q.y, e.q.z) : !held(e.q))); if (b) return b.t; return feet.some(([a, h, c]) => !this.grid.raycast(a, h - 0.02, c, 0, -1, 0, BELT_STAND + 0.6, 0.03)) ? 'stand' : null; });
  }
  // After digging: belts are never removed – their trestle reaches down to the new ground (at most BELT_MAX_LEG).
  // 0.5.101: nothing else is removed either. Built things never vanish by themselves (rails at a pit edge,
  // over a TBM hole, old saves): they stay where they are, the player removes them by hand (refund as always).
  // spots: only near these places [{ x, z, r }]
  checkSupport(game, spots = null) {
    this.standsAgain(spots);
    for (let i = game.s.placed.length - 1; i >= 0; i--) {
      const p = game.s.placed[i];
      if (p.t !== 'band' && p.t !== 'trichter' || (spots && !spots.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < q.r + (p.len || 2) / 2 + 2))) continue;
      if (p.t === 'band') this.fitTrestle(p, i);
      else if (p.t === 'trichter') this.fitHopper(p, i);
    }
  }
  // hopper: its legs always reach the ground below it (a hopper hanging at a belt end gets a stand with braces; old saves too)
  fitHopper(p, i) {
    const hit = this.grid.raycast(p.x, p.y + 0.3, p.z, 0, -1, 0, BELT_STAND + 0.6, 0.03);
    if (!hit) return; // nothing within reach: leave it as it is (never removed)
    const gap = Math.max(0, p.y - hit.y), lg = gap < 0.12 ? 0 : Math.min(BELT_STAND, gap);
    if (Math.abs(lg - (p.lg || 0)) < 0.1) return;
    p.lg = Math.round(lg * 100) / 100; if (!p.lg) delete p.lg;
    if (this.objs && this.objs[i] && this.scene) { this.despawn(this.objs[i]); this.objs[i] = this.spawn(p); }
  }
  // belt: lg = distance from the belt centre down to the ground (used for walking underneath); the legs themselves
  // stand wherever there is ground (beltLegs) – the belt is rebuilt when any of them changes
  fitTrestle(p, i) {
    const hit = p.steil ? null : this.grid.raycast(p.x, p.y + 0.35, p.z, 0, -1, 0, BELT_STAND + 0.4, 0.03);
    const gap = p.steil ? 0 : hit ? Math.max(0, p.y - hit.y) : BELT_STAND;
    const lg = gap < 0.12 ? 0 : Math.min(BELT_STAND, gap);
    const o = this.objs && this.objs[i];
    const sig = this.beltLegs(p, o && o.J).map((l) => l.s + ':' + l.len).join(',');
    if (Math.abs(lg - (p.lg || 0)) < 0.1 && (!o || o.legSig === sig)) return;
    p.lg = Math.round(lg * 100) / 100;
    if (o && this.scene) { this.despawn(o); this.objs[i] = this.spawn(p); }
  }
  // support points along a belt (0.5.229: about every 3 m, one per short piece – before it was two per piece) with the leg length down to the ground there;
  // no leg where the ground is more than BELT_STAND below. A leg steps aside for tracks, other belts and machines underneath.
  // [{ s along the belt, len, top (height it holds the belt at) }]; info.miss = places without any ground
  beltLegs(p, J, info = null) {
    if (!this.grid || !this.grid.raycast) return [];
    const L = p.len || 2, h = p.h || 0, a = -L / 2 + ((J && J.cIn) || 0), b = L / 2 - ((J && J.cOut) || 0), n = Math.max(1, Math.round((b - a) / 3)), dx = Math.sin(p.yaw || 0), dz = Math.cos(p.yaw || 0), out = [];
    const all = this.game ? this.game.s.placed : [], near = all.filter((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < L / 2 + 8), belts = near.filter((q) => q.t === 'band'), rail = near.filter((q) => isTrack(q.t));
    const solid = near.filter((q) => q.t !== 'band' && !isTrack(q.t) && !isVehicle(q.t) && !isSrad(q.t) && q.t !== 'grubenlampe').flatMap(footprint);
    const real = Math.hypot(L, h), ca = L / real, shift = p.steil ? 0.16 * h / real : 0; // (the underside of a steep belt lies further out)
    const at = (sv) => {
      const x = p.x + dx * sv, z = p.z + dz * sv, top = p.y + 0.5 + h * sv / L - (p.steil ? 0.16 / ca + 0.04 * Math.abs(h) / L : 0.17), hit = this.grid.raycast(x, top - 0.02, z, 0, -1, 0, BELT_STAND + 0.6, 0.03);
      if (!hit) return null;
      const taken = inTrack(rail, x, hit.y, z) || beltAt(belts, x, z, hit.y, top - 0.3) || [-0.37, 0.37].some((w) => solid.some((f) => f.y1 > hit.y + 0.1 && f.y0 < top - 0.3 && depthAt(f, x + dz * w, z - dx * w) < 0.08));
      return { s: Math.round(sv * 100) / 100, len: Math.round(Math.max(0.02, top - hit.y) * 20) / 20, top, taken };
    };
    for (let i = 0; i < n; i++) {
      const mid = a + (b - a) * (p.steil && n === 1 ? 0.7 : (i + 0.5) / n) + shift; let l = at(mid);
      if (!l && info) info.miss = (info.miss || 0) + 1;
      if (l && l.taken) { l = null; for (const o of [0.5, -0.5, 1, -1, 1.4, -1.4]) if (mid + o > a + 0.2 && mid + o < b - 0.2) { const q = at(mid + o); if (q && !q.taken) { l = q; break; } } }
      if (l) out.push({ s: l.s, len: l.len, top: l.top });
    }
    return out;
  }
  // what hangs in the air around the player (from old saves): looked up once a second
  floating(px, py, pz) {
    const now = performance.now(); if (this.floatT && now - this.floatT < 1000) return this.floats; this.floatT = now; if (!this.game || !this.game.s) return (this.floats = []);
    const own = new Set(['aufzug', 'eimerzug', 'becherwerk', 'strommast', 'baustrahler']);
    return (this.floats = this.game.s.placed.filter((p) => { if (p.fixed || p.m || own.has(p.t) || Math.hypot(p.x - px, p.z - pz) > 24 || Math.abs(p.y - py) > 14) return false;
      if (p.t === 'band') { const i = {}; return !this.beltLegs(p, null, i).length && i.miss > 0; }
      return Builder.checked(p.t) && !this.supported(p); }));
  }

  // Keep only the two closest work lights switched on (light limit per material).
  updateLights(px, pz, night = 0) {
    const lamps = this.objs.filter((o) => o.light);
    // big excavators switch their work lights on at night and, since 0.5.234, down in their pit; site lamps close to you go first
    const big = this.objs.some((o) => o.p && isSrad(o.p.t)) ? this.objs.filter((o) => o.p && isSrad(o.p.t) && sradDark(o.p, night) > 0.02 && o.node.metadata && Math.hypot(o.p.x - px, o.p.z - pz) < 70).sort((a, b) => Math.hypot(a.p.x - px, a.p.z - pz) - Math.hypot(b.p.x - px, b.p.z - pz))[0] : null;
    const own = big ? big.node.metadata.lights() : [], near = big ? lamps.filter((o) => Math.hypot(o.node.position.x - px, o.node.position.z - pz) < 25).length : 0;
    lamps.sort((a, b) => Math.hypot(a.node.position.x - px, a.node.position.z - pz) - Math.hypot(b.node.position.x - px, b.node.position.z - pz));
    this.workLights.forEach((L, i) => {
      const o = lamps[i], m = big && i >= Math.min(near, 2) ? own[i - Math.min(near, 2)] : null;
      L.range = m ? 40 : 26;
      if (m) { L.position.copyFrom(m.pos); L.direction.copyFrom(m.dir); L.intensity = 320 * sradDark(big.p, night); }
      else if (o) { L.position.copyFrom(o.light.pos); L.direction.copyFrom(o.light.dir); L.intensity = 60; }
      else L.intensity = 0;
    });
  }
}
