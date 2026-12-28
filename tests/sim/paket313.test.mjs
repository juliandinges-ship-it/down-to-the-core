// 0.5.313 Förderbänder: nach hinten verlängern, nicht durcheinander, Höhe mit dem Mausrad, Bandmotoren mit Strom
import { check, done } from './_helpers.mjs';
import { readFileSync } from 'node:fs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Game, newState } from '../../src/game/game.js';
import { Logistics, ports } from '../../src/game/logistics.js';
import { Builder } from '../../src/game/building.js';
import { beltCross, buildClash } from '../../src/game/bauregeln.js';
const IT = (id) => ({ id });
const mk = () => {
  const g = new VoxelGrid(makeGenerator(7)), s = newState(1); s.minute = 600; s.money = 1e6; const Y = 0; g.gen.height; const game = new Game(s, { insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde', depthAt: () => 0 }); game.pit = null; game.pits = null;
  const B = Object.create(Builder.prototype); Object.assign(B, { grid: g, game, objs: [], col: [], scene: null }); B.showPool = () => {}; B.hidePool = () => {}; B.thingClash = () => false; B.natureClash = () => false; const L = new Logistics(game, () => []); B.logi = L;
  const aim = (x, z) => ({ x, y: g.heightAt(x, z), z }), click = (id, x, z) => { B.selId = id; B.updateRoute(IT(id), aim(x, z), 0, x, g.heightAt(x, z), z); const r = B.routeClick(); if (r && r.many) { const q = game.dispatch({ type: 'placeMany', pieces: r.many }); if (q.ok) B.routeContinue(r); return q.ok && q.n === r.many.length ? 'gebaut' : 'fehler'; } return r || B.reason; };
  const end = () => B.cancelRoute(), belts = () => s.placed.filter((p) => p.t === 'band'), kgAt = (sec, src) => { let kg = 0; for (let t = 0; t < sec; t += 0.05) { if (src) { src.load ||= {}; src.load.erde = 25; } game.powerTick(0.05); L.tick(0.05); const last = belts().filter((b) => !L.targetOf(b, L.nodes()))[0]; void last; } for (const h of s.heaps) for (const m in h.load) kg += h.load[m]; return kg; };
  return { g, s, game, B, L, aim, click, end, belts, kgAt, Y }; };
const chain = (L, a) => { const n = L.nodes(), out = [a]; for (let t = L.targetOf(a, n); t && t.node && !out.includes(t.node); t = L.targetOf(t.node, n)) out.push(t.node); return out; };

// ---- A16: nach hinten verlängern ----
{ const T = mk(); check(T.click('band', 0, 0) === 'start' && T.click('band', 0, 6) === 'gebaut', 'erstes Band von (0,0) nach (0,6)'); T.end();
  const old = T.belts()[0], k = T.belts().length; check(T.click('band', 0.2, -0.3) === 'start' && T.B.route.S.rev, 'am Anfang angesetzt: wird nach hinten gebaut'); check(T.click('band', 0, -6) === 'gebaut', 'nach hinten gezogen');
  const neu = T.belts()[k], c = chain(T.L, neu); check(Math.cos(neu.yaw) > 0.99 && c.includes(old), 'neues Stück fördert ins alte, nicht davon weg'); check(T.B.route && T.B.route.S.rev, 'der nächste Klick baut weiter nach hinten');
  check(T.click('band', -6, -6) === 'gebaut', 'auch um die Ecke'); T.end(); const first = T.belts().at(-1); check(chain(T.L, T.belts().find((b) => ports(b).in.x < -5.5)).includes(old), 'die ganze Strecke hängt zusammen'); void first;
  const src = T.belts().find((b) => ports(b).in.x < -5.5), kg = T.kgAt(90, src); check(kg > 100, `Material vom neuen Anfang kommt am alten Ende an (${kg.toFixed(0)} kg)`); }
{ const T = mk(); T.s.placed.push({ t: 'sieb', x: 0, y: T.g.heightAt(0, 0), z: 0, yaw: 0, load: {} }); check(T.click('band', 0, -1.2) === 'start' && T.B.route.S.rev && T.click('band', 0, -7) === 'gebaut', 'auch am freien Eingang eines Siebs'); check(T.L.targetOf(T.belts().at(-1), T.L.nodes())?.node.t === 'sieb', 'das Band liefert ins Sieb'); }
{ const T = mk(); T.click('band', 0, 0); T.click('band', 0, 6); T.end(); T.click('band', 6, -6); T.click('band', 6, -2); T.end(); const a = T.belts().at(-1); T.click('band', 0, -0.2); check(T.click('band', 6, -1.7) === 'gebaut' && !T.B.route, 'nach hinten bis zum freien Ende eines anderen Bandes: verbunden, fertig'); check(chain(T.L, a).includes(T.belts()[0]), 'beide Strecken hängen zusammen'); }
{ const T = mk(); T.click('band', 0, 0); T.click('band', 0, 6); T.end(); check(T.click('band', 0, 6.3) === 'start' && !T.B.route.S.rev && T.click('band', 0, 12) === 'gebaut' && chain(T.L, T.belts()[0]).length === T.belts().length, 'vorn verlängern geht wie bisher'); }

// ---- A17 und A18: kreuzen nur mit Abstand, Höhe mit dem Mausrad ----
{ const T = mk(); T.click('band', -6, 0); T.click('band', 6, 0); T.end(); T.click('band', 0.4, -7);
  check(T.click('band', 0.4, 7) === 'beltCross', 'quer durch ein Band: gesperrt'); T.B.raise(1); check(T.B.up === 0.5 && T.click('band', 0.4, 7) === 'beltCross', 'ein halber Meter reicht nicht');
  for (let i = 0; i < 3; i++) T.B.raise(1); check(T.click('band', 0.4, -2.5) === 'gebaut' && T.click('band', 0.4, 3) === 'gebaut', 'auf 2 m Höhe darüber hinweg'); T.B.raise(-1); T.B.raise(-1); T.B.raise(-1); T.B.raise(-1); T.B.raise(-1); check(T.B.up === 0 && T.click('band', 0.4, 9) === 'gebaut', 'und wieder hinunter');
  const top = T.belts().filter((b) => Math.abs(b.x - 0.4) < 0.1), hi = Math.max(...top.map((b) => b.y - T.g.heightAt(b.x, b.z))); check(hi > 1.9 && hi < 2.3, `das Band liegt oben ${hi.toFixed(1)} m über dem Boden`); check(chain(T.L, top[0]).length === top.length, 'die Brücke ist eine zusammenhängende Strecke');
  const over = top.filter((b) => Math.abs(b.z) < 1.4); check(over.length && over.every((b) => T.B.beltLegs(b).every((l) => Math.abs(b.z + l.s) > 0.4)), 'keine Stütze steht auf dem unteren Band');
  for (let i = 0; i < 40; i++) T.B.raise(1); check(T.B.up === 8, 'höchstens 8 m'); T.end(); check(T.B.up === 0, 'nach dem Beenden wieder am Boden'); }
{ const T = mk(); T.click('band', 0, 0); for (let i = 0; i < 6; i++) T.B.raise(1); check(T.click('band', 0, 2) === 'beltSteep' && Math.abs(T.B.steepNeed - (3 / Math.tan(Math.PI / 6) - 2)) < 0.2, `zu steil: es fehlen ${T.B.steepNeed.toFixed(1)} m Strecke`); check(T.click('band', 0, 7) === 'gebaut', 'mit genug Strecke geht es'); }
{ const T = mk(); T.click('band', 0, 0); T.click('band', 0, 6); T.end(); check(T.click('band', 0, 3) !== 'start' && T.B.reason === 'beltCross', 'mitten auf einem Band kann man nicht anfangen'); T.click('band', 6, 3); check(T.click('band', 0.1, 3) === 'beltCross', 'und nicht mitten darin enden'); }
const b = (x, z, yaw, len = 4, y = 0, h = 0) => ({ t: 'band', x, y, z, yaw, len, h }), H = Math.PI / 2, hit = (p, ...q) => !!beltCross(p, q);
check(hit(b(0, 0, 0), b(0, 0, H)) && hit(b(0, 0, 0), b(0.3, 0.5, 0)) && !hit(b(0, 0, 0), b(0.62, 0.5, 0)), 'Kreuz und ineinander gesperrt, dicht nebeneinander erlaubt');
check(!hit(b(0, 0, 0), b(0, 0, H, 4, 0.7)) && hit(b(0, 0, 0), b(0, 0, H, 4, 0.4)), 'darüber ab 55 cm Abstand');
check(!hit(b(0, 0, 0), b(0, 4, 0)) && !hit(b(0, 0, 0), b(2, 2, H)) && !hit(b(0, 0, 0), b(1.41, 3.41, H / 2)), 'Verlängern und Ecken bleiben möglich'); check(hit(b(0, 0, 0), b(0.1, 0, Math.PI)), 'auf sich selbst zurück gesperrt');
check(hit(b(0, 0, H, 12), b(0, -1, 0, 2), b(0, 1, 0, 2)), 'Kreuzung genau an der Naht zweier Stücke wird erkannt');
{ const hop = { x: 0, z: 0 }; let bad = 0; for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, mkb = (v) => b(hop.x - Math.sin(v) * 2.35, hop.z - Math.cos(v) * 2.35, v, 4); if (i && hit(mkb(w), mkb(0))) bad++; } check(!bad, 'Bänder aus allen acht Richtungen zu einem Trichter ' + bad); }
check(buildClash(b(0, 0, 0), [{ ...b(0, 0, H), load: {} }]).reason === 'beltCross', 'gilt auch beim Setzen selbst');

// ---- A20: Bandmotoren ----
{ const line = (lv, power, load = true) => { const T = mk(), y = T.g.heightAt(0, 0); T.s.gear.push(...['band2', 'band3', 'band4'].slice(0, lv)); for (let i = 0; i < 10; i++) T.s.placed.push({ t: 'band', x: 0, y, z: i * 2, yaw: 0, len: 2, h: 0, load: {} });
    if (power) T.s.placed.push({ t: 'generator', x: 3, y, z: 0, yaw: 0, fuel: power === 'leer' ? 0 : 50 }, { t: 'verteiler', x: 1.2, y, z: 1, yaw: 0 });
    const a = T.belts()[0], z = T.belts().at(-1); let kg = 0, used = 0, n = 0; for (let t = 0; t < 60; t += 0.05) { if (load) a.load = { erde: 200 }; T.game.powerTick(0.05); T.L.tick(0.05); if (t > 30) { used += T.game.power.grids.reduce((q, g) => q + g.used, 0); n++; } for (const h of T.s.heaps.splice(0)) for (const m in h.load) if (t > 30) kg += h.load[m]; void z; } return { T, rate: kg / 30, kw: used / n, off: T.L.motors.lines.some((l) => !l.on), iss: T }; };
  const r0 = line(0, false), r1 = line(1, false), r2 = line(1, true), r3 = line(3, true), r4 = line(1, 'leer'), r5 = line(1, true, false);
  check(Math.abs(r0.rate - 15) < 1.5 && !r0.T.L.motors.lines.length, `ohne Bandmotor: ${r0.rate.toFixed(0)} kg/s, kein Strom nötig`); check(Math.abs(r1.rate - 15) < 1.5 && r1.off, `Motor ohne Strom: läuft normal weiter, ${r1.rate.toFixed(0)} kg/s`);
  check(Math.abs(r2.rate - 30) < 3 && Math.abs(r2.kw - 1) < 0.25, `Motor mit Strom: ${r2.rate.toFixed(0)} kg/s, ${r2.kw.toFixed(2)} kW für 20 m`); check(r3.rate > 100 && r3.kw > 2.5 && r3.kw < 4.3, `Hochleistung: ${r3.rate.toFixed(0)} kg/s, ${r3.kw.toFixed(1)} kW`);
  check(Math.abs(r4.rate - 15) < 1.5, 'Generator leer: 15 kg/s'); check(r5.kw < 0.001 && !r5.off, 'leere Bänder verbrauchen nichts');
  const { collectIssues } = await import('../../src/game/overview.js'); const iss = collectIssues(r1.T.game, r1.T.L); check(iss.filter((q) => q.kind === 'beltPower').length === 1, 'die Übersicht meldet es einmal je Strecke'); }
{ const src = readFileSync(new URL('../../src/game/building.js', import.meta.url), 'utf8'); check(/o\.idle < 1\.2/.test(src), 'leere Bänder stehen still'); }
// ---- Maus bleibt im Menü frei, auch wenn der Browser den Mausfang verspätet meldet ----
{ const src = readFileSync(new URL('../../src/core/input.js', import.meta.url), 'utf8'); check(/if \(this\.plocked && this\.want === false\) \{ document\.exitPointerLock/.test(src) && /lock\(\) \{\s+this\.want = true/.test(src) && /unlock\(\) \{\s+this\.want = false/.test(src), 'verspäteter Mausfang wird wieder gelöst'); }
done();
