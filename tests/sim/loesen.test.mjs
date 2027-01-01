// 0.5.206: Lösen und Aufnehmen getrennt – ab Härte 3 lockert ein Schlag nur, das Material fällt als Haufen nach unten
import { check, done, bareState as newState } from './_helpers.mjs';
import { Game } from '../../src/game/game.js';
import { TOOLS, LOOSE, looseFactor, toolScoops } from '../../src/data/catalog.js';
import { heapKg } from '../../src/game/haufen.js';
const toolLoosens = (t) => t.hard >= LOOSE.from;   // Werkzeuge, die hartes Gestein lösen

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
let mat = 'feldstein', ground = -1, last = null;
const mk = (tool, extra = {}) => {
  const s = newState(1); s.tools.push(tool); s.tool = tool; s.stamina = 100;
  const w = { insideProperty: () => true, materialAt: () => mat, dig: (x, y, z, R, A) => { last = { R, A }; return true; }, depthAt: () => 5, floorY: () => ground, ...extra };
  const g = new Game(s, w);
  g.powerUse = () => ({});                                   // Strom ist da
  return { s, g };
};
const hit = (g, s, x = 10, y = 0, z = 0, px = 8, pz = 0) => { g.digCooldown = 0; s.stamina = 100; return g.dispatch({ type: 'dig', x, y, z, px, py: ground, pz }); };

const pail = (s) => { s.conts.push({ uid: 7, id: 'eimer_gross', where: 'hand', load: {} }); s.held = 7; };

// --- Rollen der Werkzeuge ---
const T = (id) => TOOLS.find((t) => t.id === id);
check(['haende', 'loeffel', 'kinderschaufel', 'gartenschaufel', 'schaufel', 'spaten'].every((i) => toolScoops(T(i)) && !toolLoosens(T(i))), 'Hände, Löffel, Schaufeln und Spaten nehmen auf und lösen nicht');
check(['spitzhacke', 'spitzhacke_plus', 'presslufthammer', 'bohrmaschine', 'bohrer_profi', 'bohrer_industrie', 'thermobohrer'].every((i) => !toolScoops(T(i)) && toolLoosens(T(i))), 'Spitzhacken, Presslufthammer und Bohrer lösen und nehmen nicht auf');

// --- weicher Boden: wie bisher direkt in den Behälter ---
{ mat = 'erde'; const { s, g } = mk('schaufel'); const r = hit(g, s);
  check(r.ok && !r.loose && !sum(s.carry) && s.heaps.length === 1 && Math.abs(heapKg(s.heaps[0]) - r.kg) < 1e-6, 'Erde ohne Behälter: alles liegt als Haufen neben dir'); }
{ mat = 'lehm'; const { s, g } = mk('schaufel'); pail(s); const r = hit(g, s); check(r.ok && sum(s.conts[0].load) > 0 && s.heaps.length === 0, 'Lehm (Härte 2): auch direkt'); }
{ mat = 'sand'; const { s, g } = mk('spitzhacke'); pail(s); const r = hit(g, s); check(r.ok && sum(s.conts[0].load) > 0 && s.heaps.length === 0, 'Sand mit der Spitzhacke: weiter direkt (Härte unter 3)'); }

// --- harter Fels: lösen ---
{ mat = 'feldstein'; const { s, g } = mk('spitzhacke'); const r = hit(g, s);
  check(r.ok && r.loose && sum(s.carry) === 0, 'Feldstein mit der Spitzhacke: nichts landet in den Händen');
  check(s.heaps.length === 1 && Math.abs(heapKg(s.heaps[0]) - r.kg) < 1e-6 && s.heaps[0].load.feldstein === r.kg, 'stattdessen liegt ein Haufen mit genau dieser Menge da (' + r.kg + ' kg)');
  check(s.heaps[0].y === ground, 'der Haufen liegt auf dem Boden (y ' + ground + ')');
  check(Math.hypot(s.heaps[0].x - 8, s.heaps[0].z) > 2 && s.heaps[0].x <= 8.1, 'er liegt neben oder hinter dem Spieler, nicht vor der Wand (x ' + s.heaps[0].x + ', z ' + s.heaps[0].z + ')');
  check(Math.abs(r.kg - T('spitzhacke').kg * LOOSE.base) < 0.05, 'Spitzhacke an ihrer Grenze (Härte 3 auf 3): ' + r.kg + ' kg, doppelt so viel wie früher mit Laden (' + (T('spitzhacke').kg * 0.5) + ')');
  check(s.stats.dugKg === r.kg && s.stats.hits === 1 && s.digs.length === 1, 'Lösen zählt als Graben: gegrabene kg, Schläge, Loch');
  const r2 = hit(g, s, 10, 0, 0, 8.4, 0); check(s.heaps.length === 1 && Math.abs(heapKg(s.heaps[0]) - r.kg - r2.kg) < 1e-6, 'weitere Schläge am selben Ort wachsen zu einem Haufen');
}
{ const { s, g } = mk('spitzhacke');   // der Eimer ist voll oder gar nicht da – Lösen geht trotzdem
  s.conts.push({ uid: 3, id: 'eimer_klein', where: 'hand', load: { erde: 5 } }); s.held = 3;
  const r = hit(g, s); check(r.ok && r.loose && sum(s.conts[0].load) === 5, 'voller Eimer in der Hand stört das Lösen nicht, der Eimer bleibt unberührt'); }
{ const { s, g } = mk('spitzhacke'); s.conts.push({ uid: 4, id: 'schubkarre', where: 'hand', load: {} }); s.held = 4;
  const r = hit(g, s); check(!r.ok && r.reason === 'barrowHands', 'mit der Schubkarre in den Händen geht auch das Lösen nicht'); }
{ const { s, g } = mk('schaufel'); const r = hit(g, s); check(!r.ok && r.reason === 'tooHard' && s.heaps.length === 0, 'Schaufel (Härte 2) schafft Feldstein weiter nicht'); }

// --- Aufnehmen: nur mit Aufnehm-Werkzeugen ---
{ mat = 'feldstein'; const { s, g } = mk('spitzhacke'); hit(g, s); const id = s.heaps[0].id, kg0 = heapKg(s.heaps[0]);
  g.digCooldown = 0; const r = g.dispatch({ type: 'dig', heap: id, x: 9, y: -1, z: 0, px: 8, py: -1, pz: 0 });
  check(!r.ok && r.reason === 'notScoop' && Math.abs(heapKg(s.heaps[0]) - kg0) < 1e-6, 'Spitzhacke kann den Haufen nicht aufnehmen (Hinweis „notScoop“)');
  pail(s); g.dispatch({ type: 'equip', id: 'haende' }); s.tools.push('schaufel'); g.dispatch({ type: 'equip', id: 'schaufel' });
  g.digCooldown = 0; s.stamina = 100; const r2 = g.dispatch({ type: 'dig', heap: id, x: 9, y: -1, z: 0, px: 8, py: -1, pz: 0 });
  check(r2.ok && Math.abs(sum(s.conts[0].load) - r2.kg) < 1e-6, 'Schaufel nimmt ihn auf (' + r2.kg + ' kg in den Eimer)');
  g.digCooldown = 0; s.tools.push('haende'); g.dispatch({ type: 'equip', id: 'haende' });
  check(s.tool === 'haende', 'Hände sind immer da'); }
{ mat = 'feldstein'; const { s, g } = mk('haende'); s.tools.push('spitzhacke'); s.heaps.push({ id: 1, x: 0, y: ground, z: 0, load: { feldstein: 50 } }); s.nextHeap = 2; pail(s);
  g.digCooldown = 0; s.stamina = 100; const r = g.dispatch({ type: 'dig', heap: 1, x: 0, y: -1, z: 0 }); check(r.ok && r.kg > 0, 'bloße Hände nehmen Haufen auf'); }

// --- Abtrag hängt von Werkzeug- und Materialhärte ab ---
{
  check(looseFactor(3, 3) === LOOSE.base, 'Faktor bei gleicher Härte = Basis');
  check(looseFactor(6, 3) > looseFactor(4, 3) && looseFactor(4, 3) > looseFactor(3, 3), 'je härter das Werkzeug gegenüber dem Material, desto mehr Abtrag');
  check(looseFactor(11, 3) <= LOOSE.cap + 1e-9, 'aber höchstens Faktor ' + LOOSE.cap);
  check(looseFactor(6, 5) < looseFactor(6, 3), 'der Presslufthammer trägt in weicherer Ecke mehr ab als in härterer');
  mat = 'sandstein'; const a = mk('presslufthammer'); const ra = hit(a.g, a.s); const Aa = last.A;
  mat = 'kalkstein'; const b = mk('presslufthammer'); const rb = hit(b.g, b.s); const Ab = last.A;
  check(ra.kg > rb.kg, 'Presslufthammer: Sandstein (Härte 4) ' + ra.kg + ' kg > Kalkstein (Härte 5) ' + rb.kg + ' kg');
  check(Aa >= Ab, 'und das Loch ist in weicherem Fels mindestens so groß (' + Aa.toFixed(2) + ' ≥ ' + Ab.toFixed(2) + ')');
  mat = 'kalkstein'; const k = mk('bohrer_profi'); const rk = hit(k.g, k.s);
  mat = 'granit'; const c = mk('bohrer_profi'); const rc = hit(c.g, c.s); check(rc.ok && rk.ok && rc.kg > 0 && rc.kg < rk.kg, 'Profi-Bohrer: Granit (Härte 8) ' + rc.kg + ' kg < Kalkstein (Härte 5) ' + rk.kg + ' kg');
  mat = 'granit'; const d = mk('spitzhacke'); const rd = hit(d.g, d.s); check(!rd.ok && rd.reason === 'tooHard', 'Granit mit der Spitzhacke: weiter zu hart');
}

// --- Strom: ohne Strom kein Lösen mit dem Presslufthammer ---
{ mat = 'feldstein'; const { s, g } = mk('presslufthammer'); g.powerUse = () => null; g.power.fail = 'noPower';
  const r = hit(g, s); check(!r.ok && s.heaps.length === 0, 'Presslufthammer ohne Strom: nichts passiert'); }

// --- kein Boden gefunden / Start im Fels: Haufen liegt nicht in der Luft ---
{ mat = 'feldstein'; const { s, g } = mk('spitzhacke', { floorY: () => null }); const r = hit(g, s);
  check(r.ok && s.heaps.length === 1 && s.heaps[0].y < 0 && s.heaps[0].y > -3, 'ohne gefundenen Boden: Haufen liegt tief im frischen Loch, nicht darüber (y ' + s.heaps[0].y + ')'); }
{ mat = 'feldstein'; let n = 0; const { s, g } = mk('spitzhacke', { floorY: (x) => (x > 9.3 ? null : -1) }); hit(g, s, 10, 0, 0, 8, 0);
  check(s.heaps.length === 1 && s.heaps[0].y === -1, 'liegt der Wunschort im Fels, wird der Ort davor oder der Schlagpunkt genommen'); }

// --- Aufnehmen ist leichter als Graben: größere Schaufel, weniger Ausdauer, schneller ---
{ mat = 'feldstein'; const { s, g } = mk('schaufel'); s.conts.push({ uid: 9, id: 'schubkarre', where: 'world', x: 0, y: -1, z: 0, load: {} });
  s.heaps.push({ id: 1, x: 0, y: -1, z: 0, load: { feldstein: 500 } }); s.nextHeap = 2; pail(s);
  g.digCooldown = 0; s.stamina = 100;
  const r = g.dispatch({ type: 'dig', heap: 1, x: 0, y: -1, z: 0, px: 0, py: -1, pz: 0 });
  const sh = T('schaufel');
  check(r.ok && Math.abs(r.kg - Math.min(sh.kg * LOOSE.scoopKg, 100)) < 0.01, 'Schaufel nimmt ' + LOOSE.scoopKg + '× ihre Grabmenge auf (' + r.kg + ' kg, in die Schubkarre daneben)');
  check(Math.abs(s.stamina - (100 - sh.stamina * LOOSE.scoopStamina)) < 1e-6, 'und braucht nur ' + LOOSE.scoopStamina * 100 + ' % der Ausdauer');
  check(Math.abs(g.digCooldown - g.digInterval(sh) * LOOSE.scoopInterval) < 1e-6, 'und ist schneller (Abklingzeit ' + g.digCooldown.toFixed(2) + ' s statt ' + g.digInterval(sh).toFixed(2) + ' s)');
}
done();
