// Hitboxen der platzierten Geräte (0.5.194).
// Gemessen am echten Modell (Ausrichtung 0°, Maße in Modell-Koordinaten x/z relativ zum Aufstellpunkt, h = Höhe):
//   box:    [x0, x1, z0, z1, h]  -> gedrehtes Rechteck (dreht mit der Aufstell-Richtung p.yaw)
//   circle: { r, h }             -> runde Grundfläche (Turm, Mast, Säule)
// Alle Hitboxen haben eine Höhe: unterhalb (Tunnel) und oberhalb (Gerüst, Plattform) ist der Weg frei.
// Niedrige Geräte reichen mindestens bis MIN_TOP, damit man nicht auf sie hinaufspringt (kein Bodenhalt auf Hitboxen).
import { TOWER } from '../render/maschinen2.js';
export const MIN_TOP = 1.7;
export const FOOT_BELOW = 0.3;   // so weit unter dem Aufstellpunkt beginnt die Hitbox (Hang, Fundament)
const IN = 0.04;                  // Rechtecke etwas enger als das Modell (Kanten, Rohre ragen sonst unnötig heraus)
const R = (x0, x1, z0, z1, h) => ({ box: [x0 + IN, x1 - IN, z0 + IN, z1 - IN], h });
export const HIT = {
  trichter:   R(-0.83, 0.87, -0.83, 1.00, 1.49),
  sieb:       R(-0.68, 1.06, -0.90, 0.91, 1.21),
  brecher:    R(-0.60, 0.60, -0.96, 1.05, 1.96),
  zusammen:   R(-0.92, 0.84, -0.84, 1.03, 0.74),
  teiler:     R(-0.65, 1.03, -0.96, 1.03, 1.34),
  sortierer2: R(-0.54, 1.02, -0.86, 0.86, 1.62),
  sortierer3: R(-1.02, 1.02, -0.86, 0.86, 1.62),
  pumpe:      R(-0.60, 0.81, -0.28, 0.52, 1.58),
  luefter:    R(-0.50, 0.52, -0.41, 0.40, 1.25),
  ofen1:      R(-0.98, 0.77, -1.24, 1.28, 2.85),
  ofen2:      R(-1.06, 0.85, -1.24, 1.28, 3.65),
  ofen3:      R(-1.33, 1.16, -1.33, 1.28, 4.90),
  generator:  R(-0.60, 0.59, -0.41, 0.43, 1.37),
  akku:       R(-0.52, 0.51, -0.33, 0.32, 1.70),
  solar:      R(-0.96, 0.96, -0.53, 0.54, 1.38),
  geothermie: R(-2.80, 2.43, -1.15, 1.15, 2.55),
  baustrahler: R(-0.34, 0.34, -0.20, 0.40, 1.70),
  lager:      { r: 1.5, h: TOWER.rim - 0.15 },     // Silo: oben steht man auf dem Gitter (über dieser Höhe frei)
  verteiler:  { r: 0.18, h: 1.34 },
  strommast:  { r: 0.17, h: 4.37 },
  windrad:    { r: 0.5, h: 10 },                   // Turm; die Rotorblätter hängen hoch darüber
  stuetze:    { r: 0.12, h: 2.2 },                 // ein mittiger Pfosten mit Kappe oben
};
// Hitbox für ein platziertes Gerät p (oder null)
export function deviceHit(p, y0 = p.y) {
  const d = HIT[p.t]; if (!d) return null;
  const top = Math.max(d.h, MIN_TOP), minY = y0 - FOOT_BELOW, maxY = y0 + (d.r !== undefined && d.h > MIN_TOP ? d.h : top);
  if (d.box) { const yaw = p.yaw || 0; return { obb: true, x: p.x, z: p.z, c: Math.cos(yaw), s: Math.sin(yaw), x0: d.box[0], x1: d.box[1], z0: d.box[2], z1: d.box[3], minY, maxY, prop: true }; }
  return { x: p.x, z: p.z, r: d.r, minY, maxY, prop: true };
}
