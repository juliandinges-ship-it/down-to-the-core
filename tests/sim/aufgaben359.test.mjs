// 0.5.359: acht neue Aufgaben, alle für den Betrieb (Silo, Sieb, Räumband, Sauger, Sortieranlage, Tunnelbagger, Lüfter, erster Auftrag)
import { check, done } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { Logistics } from '../../src/game/logistics.js';
import { addHeap } from '../../src/game/haufen.js';
import { START, TASKS, GOALS, PLACEABLES, TOOLS } from '../../src/data/catalog.js';
import { worked } from '../../src/game/betrieb.js';
const mk = (o = {}) => { const s = newState(1), g = new Game(s, { insideProperty: () => true, solid: () => false, floorY: () => 0, heightAt: () => 0, materialAt: () => 'erde', dig: () => true, depthAt: () => 5, undermines: () => null, removedFrac: () => 1, ...o }); s.goalDone = START.map((q) => q.id); g.powerUse = () => ({}); return { s, g, L: new Logistics(g, () => []) }; }, near = (a, b, e) => Math.abs(a - b) <= e, G = (id) => GOALS.find((q) => q.id === id);
const N = [['order1', 100, 2], ['silo', 300, 2, 'lager'], ['sift', 1000, 4, 'sieb'], ['clear', 4000, 4, 'raeumer'], ['vacuum', 4000, 4, 'sauger'], ['sort', 8000, 5, 'sortierer2'], ['tunnel', 15000, 5, 'bagger'], ['fan', 1500, 4, 'luefter']];
check(N.every(([id, r, p]) => G(id).reward === r && G(id).p === p && TASKS.some((w) => w.goals.includes(G(id)))), 'alle acht stehen in der Liste, 30 Punkte'); check(N.every(([, r, , d]) => !d || r < [...PLACEABLES, ...TOOLS].find((q) => q.id === d).price), 'keine bringt mehr, als das Gerät kostet');
check(G('order1').check({ stats: { orders: 1 } }) && !G('order1').check({ stats: {} }), 'erster Auftrag');
const line = (t, load, sec = 60) => { const { s, L } = mk(); s.placed.push({ t, x: 0, y: 0, z: 0, yaw: 0, load }, { t: 'band', x: 0, y: 0, z: 3, yaw: 0, len: 4, load: {} }); for (let i = 0; i < sec * 10; i++) L.tick(0.1); return s; };
{ const s = line('lager', { erde: 300 }); check(near(worked(s, 'silo'), 300, 1), `Silo: ${Math.round(worked(s, 'silo'))} von 300 kg`); }
{ const s = line('sieb', { erde: 40, kohle: 10 }); check(near(worked(s, 'sift'), 50, 0.1), `Sieb: auch das Aussortierte zählt (${Math.round(worked(s, 'sift'))} kg)`); }
{ const s = line('sortierer2', { kohle: 30 }); check(near(worked(s, 'sort'), 30, 0.1), 'Sortieranlage'); }
{ const { s, g } = mk(); addHeap(s, 1, 0, 0, { erde: 60 }); g.raeumerTick(0.1); check(!worked(s, 'clear'), 'ohne Räumband nichts'); s.placed.push({ t: 'raeumer', x: 0, y: 0, z: 0, yaw: 0, load: {} }); for (let i = 0; i < 300; i++) { g.raeumerTick(0.1); s.placed[0].load = {}; } check(near(worked(s, 'clear'), 60, 0.1), 'Räumband holt 60 kg vom Haufen'); }
for (const [tool, want] of [['sauger', true], ['schaufel', false]]) { const { s, g } = mk(); s.tools.push(tool); s.tool = tool; addHeap(s, 1, 0, 0, { erde: 60 }); const r = g.dispatch({ type: 'dig', heap: s.heaps[0].id, x: 1, y: 0, z: 0 }); check(r.ok && (worked(s, 'vacuum') > 0) === want, tool + (want ? ' zählt' : ' zählt nicht')); }
{ const { s, g } = mk(); s.money = 1e5; s.placed.push({ t: 'bagger', id: 5, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, yaw: 0, u: 0, len: 6, slope: 0, band: false, on: true, acc: 0, nb: 0, load: {} }); for (let i = 0; i < 6000 && s.placed[0].on; i++) { g.baggerTick(0.1); s.placed[0].load = {}; } check(s.placed[0].u > 0 && near(worked(s, 'tunnel'), s.placed[0].u, 0.01), `Tunnelbagger: ${worked(s, 'tunnel').toFixed(1)} m`); }
{ let D = 100; const { s, g } = mk({ depthAt: () => D }); s.placed.push({ t: 'luefter', x: 0, y: 0, z: 0 }); const run = () => { for (let i = 0; i < 600; i++) g.hazardTick(0.1, 0, 0, 0, 0); }; run(); check(!worked(s, 'fan'), 'Lüfter in 100 m zählt nicht'); D = 450; run(); check(near(worked(s, 'fan'), 1, 0.01), 'in 450 m zählt er'); g.powerUse = () => null; run(); check(near(worked(s, 'fan'), 1, 0.01), 'ohne Strom nicht'); }
done();
