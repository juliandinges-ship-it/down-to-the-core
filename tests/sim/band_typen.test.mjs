// 0.5.199: Förderband und Schwerlastband verbinden sich nicht direkt (nur über einen Trichter)
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, ports, beltMismatch } = await import('../../src/game/logistics.js');
const make = (placed) => { const s = newState(1); s.minute = 600; s.money = 0; const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, depthAt: () => 0 }); s.placed.push(...placed); return { s, L: new Logistics(game, () => []) }; };
const yaw = Math.PI / 2;
const belt = (x, heavy, load) => ({ t: 'band', x, y: 0, z: 0, yaw, len: 2, h: 0, ...(heavy ? { heavy: 1 } : {}), load: load || {} });
check(beltMismatch(belt(0, 0), belt(2, 1)) && beltMismatch(belt(0, 1), belt(2, 0)), 'normal ↔ schwer = Unterschied');
check(!beltMismatch(belt(0, 0), belt(2, 0)) && !beltMismatch(belt(0, 1), belt(2, 1)), 'gleicher Typ passt');
const tgt = (w, i) => w.L.targetOf(w.s.placed[i], w.L.nodes());
let w = make([belt(0, 0), belt(2, 0)]); check(tgt(w, 0) && tgt(w, 0).node === w.s.placed[1], 'normal → normal verbunden');
w = make([belt(0, 1), belt(2, 1)]); check(tgt(w, 0) && tgt(w, 0).node === w.s.placed[1], 'schwer → schwer verbunden');
w = make([belt(0, 0), belt(2, 1)]); check(!tgt(w, 0), 'normal → schwer NICHT verbunden');
w = make([belt(0, 1), belt(2, 0)]); check(!tgt(w, 0), 'schwer → normal NICHT verbunden');
check(w.L.mixedNear(w.s.placed[0], w.L.nodes()), 'Hinweis „Typen passen nicht“ erkannt');
w = make([belt(0, 0), belt(4, 0)]); check(!w.L.mixedNear(w.s.placed[0], w.L.nodes()), 'kein Hinweis ohne Nachbarn');
// über einen Trichter geht es: Band → Trichter → Schwerband
w = make([belt(0, 0, { erde: 50 }), { t: 'trichter', x: 1.9, y: 0, z: 0, yaw, load: {} }, belt(3.8, 1)]);
const P = ports(w.s.placed[1]);
check(tgt(w, 0) && tgt(w, 0).node === w.s.placed[1], 'normales Band füttert den Trichter');
check(tgt(w, 1) && tgt(w, 1).node === w.s.placed[2], 'Trichter füttert das Schwerband');
done();
