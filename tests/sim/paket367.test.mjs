// 0.5.367: volle Behälter melden sich, Steine hören nicht auf, Hanne rät zu Gleis und Lore, Warnung vor zu langsamen Bändern
import { check, done, bareState } from './_helpers.mjs';
import { Game, newState } from '../../src/game/game.js';
import { dropStones, STONES } from '../../src/game/steine.js';
import { dueCall } from '../../src/game/anruf.js';
import { beltShort } from '../../src/game/hinweise.js';
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const mk = () => { const s = bareState(1), g = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', depthAt: () => 1, dig: () => true, floorY: () => 0 }); s.tools.push('schaufel'); s.tool = 'schaufel'; return { s, g, dig: (o = {}) => { g.digCooldown = 0; s.stamina = 100; return g.dispatch({ type: 'dig', x: 1, y: -0.2, z: 0, px: 0, py: 0, pz: 0, ...o }); } }; };
const barrow = (kg) => ({ uid: 5, id: 'schubkarre', where: 'world', x: 1.5, y: 0, z: 0, yaw: 0, load: kg ? { erde: kg } : {} });
{ const { s, g, dig } = mk(); s.conts = [barrow(100)]; check(dig().reason === 'full' && !s.heaps.length && g.digTarget(0, 0, 0).full, 'volle Schubkarre daneben: „Voll!“, nichts fällt daneben'); s.heaps.push({ id: 1, x: 1, y: 0, z: 0, load: { erde: 50 } }); s.nextHeap = 2; check(dig({ heap: 1 }).reason === 'full', 'auch beim Aufschaufeln');
  s.conts.push({ uid: 6, id: 'eimer_gross', where: 'world', x: -1, y: 0, z: 0, yaw: 0, load: {} }); check(dig().ok && sum(s.conts[1].load) > 0, 'ein zweiter Behälter mit Platz wird genommen'); s.conts = [barrow(100)]; s.conts[0].x = 9; s.heaps = []; check(dig().ok && s.heaps.length === 1, 'weit weg von ihr fällt die Erde wie bisher auf einen Haufen'); }
for (const [t, cap] of [['trichter', 500], ['lore', 500]]) { const { s, dig } = mk(); s.placed.push({ t, x: 1, y: 0, z: 0, yaw: 0, load: { erde: cap } }); const r = dig(); check(r.reason === 'full' && !s.heaps.length, `${t} voll: auch „Voll!“`); }
{ const { s, dig } = mk(); s.conts = [barrow(95)]; const a = dig(), b = dig(); check(a.ok && Math.abs(sum(s.conts[0].load) - 100) < 1e-6 && b.reason === 'full', 'der Rest passt noch hinein, dann ist Schluss'); }
{ const { s, g, dig } = mk(); s.conts = [{ uid: 8, id: 'kohlesack', where: 'world', x: 1, y: 0, z: 0, yaw: 0, load: { kohle: 25 } }]; check(dig().ok && s.heaps.length === 1, 'ein Kohlesack daneben zählt nicht als Behälter'); void g; }
{ const s = { stones: [] }; for (let i = 0; i < 400; i++) dropStones(s, [0.5], { x: i, y: 0, z: 0, R: 1, px: i, pz: 1 }, () => 0); check(s.stones.length === STONES.max && s.stones.at(-1).x > 397 && s.stones[0].x > 100, 'höchstens 250 Steine, neue kommen weiter dazu, die entferntesten verschwinden'); }
{ const s = newState(1); s.calls = { start: 1, liste: 1 }; s.stats.soldKg = 600; check(!dueCall(s), 'ohne Schubkarre kein Anruf zur Lore'); s.conts.push(barrow(0)); check(dueCall(s).id === 'gleis', 'mit Schubkarre und 500 kg verkauft ruft Hanne wegen der Lore an'); s.placed.push({ t: 'lore' }); check(dueCall(s).id === 'lore', 'wer schon eine hat, bekommt den Rat nicht'); }
{ const s = newState(1), g = new Game(s, {}); check(/45 kg\/s.*15 kg\/s.*Schneller Gurt/.test(beltShort(g, 'srad_a', true)) && /Hochleistung/.test(beltShort(g, 'srad_b', true)) && beltShort(g, 'bagger', true) && beltShort(g, 'srad_a', false).includes('fast belt') && beltShort(g, 'trichter', true) === '', 'Warnung nennt Mengen und das passende Upgrade'); s.gear.push('band2', 'band3'); check(!beltShort(g, 'srad_a', true) && !beltShort(g, 'tbm', true) && beltShort(g, 'srad_b', true), 'mit passendem Band keine Warnung'); }
done();
