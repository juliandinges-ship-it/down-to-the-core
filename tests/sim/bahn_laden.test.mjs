// 0.5.250: Zug füllt alle Loren, kommt zum Ladepunkt zurück, Band wartet auf den Zug
import { check, done } from './_helpers.mjs';
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, loadSum } = await import('../../src/game/logistics.js');
const { Rails, RAIL, capOfCart } = await import('../../src/game/rails.js');
const { LOGI } = await import('../../src/game/logistics.js');
// gerades Gleis entlang x von 0 bis len; Silo oder Band bei x = P; Annahme am Ende
const world = (o) => {
  const s = newState(1); s.minute = 600; const game = new Game(s, { insideProperty: () => true, materialAt: () => 'erde', dig: () => true, floorY: (x, y) => 0 });
  let on = true; game.powerUse = (v, x) => (o.power ? (on = o.power(x)) && {} : {}); void on;
  for (let x = 0; x < o.len; x += 4) s.placed.push({ t: 'gleis', x, y: 0, z: 0, yaw: Math.PI / 2, h: 0, len: Math.min(4, o.len - x) });
  const cg = o.big ? RAIL.gap + 2 * RAIL.bigGap : RAIL.gap, lg = RAIL.gap + RAIL.lokGap + (o.big ? RAIL.bigGap : 0), carts = [], sd = o.mirror ? -1 : 1;
  for (let i = 0; i < o.n; i++) carts.push({ t: 'lore', ...(o.big ? { big: 1 } : {}), x: o.at + i * cg, y: 0, z: 0, yaw: Math.PI / 2 * (i % 2 ? sd : 1), id: 10 + i, cp: [], load: {} });
  const lok = { t: 'lok', x: o.at + (o.n - 1) * cg + lg, y: 0, z: 0, yaw: Math.PI / 2 * sd, id: 1, cp: [] };
  const all = [...carts, lok]; all.forEach((v, i) => { if (i) { v.cp.push(all[i - 1].id); all[i - 1].cp.push(v.id); } });
  let src; if (o.band) { src = { t: 'band', x: o.P, y: 0, z: -3, yaw: 0, len: 6, h: 0, load: {} }; } else src = { t: 'lager', top: 1, x: o.P, y: 0, z: 0, yaw: 0, load: { lehm: 3000 } };
  s.placed.push(src, ...all);
  const L = new Logistics(game, () => []), pit = { load: {}, got: 0 };
  const R = new Rails(game, () => (o.noPit ? [] : [{ x: o.len, y: 0, z: 1, r: 3, load: pit.load, cap: 5000 }]), (near) => L.feeders(near));
  const run = (t, f) => { for (let i = 0; i < t * 20; i++) { if (o.band) { if (!o.dry) src.load.lehm = Math.min(30, (src.load.lehm || 0) + 0.75); } else if (!o.dry) src.load.lehm = 3000; const was = lok.st; R.tick(0.05); L.tick(0.05); pit.got += loadSum(pit.load); for (const m in pit.load) delete pit.load[m]; if (f) f(was); } };
  return { s, game, L, R, carts, lok, src, pit, run };
};
const trip = (o, t = 240) => { const w = world(o); w.R.sync(); w.R.toggleLoco(w.lok); const full = [], back = []; w.run(t, (was) => { if (was !== 'go' && w.lok.st === 'go') full.push(w.carts.map((c) => Math.round(loadSum(c.load)))); if (was === 'back' && w.lok.st === 'wait') back.push(Math.min(...w.carts.map((c) => Math.abs(c.x - o.P)))); }); return { ...w, full, back, rate: w.pit.got / t }; };

const one = trip({ len: 44, P: 12, at: 12, n: 1 }), three = trip({ len: 44, P: 12, at: 12, n: 3 });
check(three.full.length >= 2 && three.full.every((f) => f.every((k) => k >= 490)), 'drei Loren unter dem Silo werden alle voll: ' + JSON.stringify(three.full.slice(0, 3)));
check(one.back.length > 1 && one.back.every((d) => d < 0.2) && three.back.every((d) => d < 0.2), 'der Zug hält genau am Ladepunkt, nicht am Gleisende (Abstand ' + three.back.map((d) => d.toFixed(2)) + ')');
check(three.rate > one.rate * 1.6, `drei Loren fördern mehr als eine: ${three.rate.toFixed(1)} statt ${one.rate.toFixed(1)} kg/s`);
check(!three.lok.short, 'genug Gleis hinter dem Ladepunkt: kein Hinweis');
for (const [name, o] of [['Lok andersherum', { mirror: 1 }], ['zwei große Loren', { big: 1, n: 2 }], ['Zug wartet weit hinter dem Silo', { at: 2, P: 24, len: 52 }], ['Zug steht schon zu weit vorn', { at: 14 }]]) {
  const w = trip({ len: 44, P: 12, at: 12, n: 3, ...o }, 400); check(w.full.length >= 2 && w.full.slice(1).every((f) => f.every((k, i) => k >= capOfCart(w.carts[i]) * 0.98)), `${name}: alle voll ${JSON.stringify(w.full.slice(0, 3))}`); }
// Gleis endet am Ladepunkt: füllt, was erreichbar ist, fährt trotzdem und sagt, wie viel Gleis fehlt
{ const w = trip({ len: 36, P: 2, at: 2, n: 3 }); check(w.full.length >= 2 && w.full[0][0] >= 490 && w.lok.short >= 2 && w.lok.short <= 5, `kurzes Gleis: ${JSON.stringify(w.full[0])}, Hinweis ${w.lok.short} m`); }
// Silo leer: fährt nach 10 s mit dem, was da ist; ganz leer: bleibt stehen
{ const w = world({ len: 44, P: 12, at: 12, n: 3, dry: 1 }); w.src.load = { lehm: 700 }; w.R.sync(); w.R.toggleLoco(w.lok); w.run(150); check(w.pit.got > 699 && w.lok.st === 'wait', `Silo wird leer: ${w.pit.got.toFixed(0)} kg geliefert, danach wartet die Lok`); }
// Strom nur am alten Platz der Lok (vorn): reicht irgendwo während des Halts
{ const w = trip({ len: 44, P: 12, at: 12, n: 3, power: (x) => x > 16 }); check(w.full.length >= 2, 'Strom an einer Stelle des Halts genügt'); const z = trip({ len: 44, P: 12, at: 12, n: 3, power: () => false }); check(z.full.length === 0 && z.lok.st === 'noPower', 'ganz ohne Strom fährt sie nicht los'); }
// Band über dem Gleis
{ const w = trip({ len: 44, P: 12, at: 12, n: 2, band: 1 }, 300); check(w.full.length >= 1 && w.full.every((f) => f.every((k) => k >= 490)) && !(w.s.heaps || []).length, `Band belädt beide Loren ${JSON.stringify(w.full.slice(0, 2))}, nichts fällt aufs Gleis`);
  const e = world({ len: 44, P: 12, at: 30, n: 1, band: 1 }); e.R.sync(); e.run(40); check(!(e.s.heaps || []).length && loadSum(e.src.load) > 25, 'kein Zug da: das Band staut und wartet');
  e.s.placed = e.s.placed.filter((p) => p.t !== 'lore' && p.t !== 'lok'); e.run(20); check((e.s.heaps || []).length === 1, 'ohne eine einzige Lore wird wie bisher abgekippt'); }
// von Hand beladen, ohne Silo: wie bisher
{ const w = world({ len: 44, P: 12, at: 1, n: 2 }); w.s.placed.splice(w.s.placed.indexOf(w.src), 1); w.R.sync(); w.R.toggleLoco(w.lok); w.carts[0].load = { erde: 200 }; w.run(100); check(Math.abs(w.pit.got - 200) < 0.1 && w.lok.st === 'wait' && w.carts[0].x < 1.6, 'von Hand beladen: fährt nach 10 s und kommt ans Gleisende zurück'); }
// Silo versetzt: neuer Ladepunkt
{ const w = trip({ len: 44, P: 12, at: 12, n: 2 }, 60); w.src.x = 20; const n = w.pit.got; w.run(200); check(w.pit.got > n + 1500 && Math.abs(w.lok.lp[0] - 20) < 0.1, 'Silo versetzt: der Zug findet den neuen Ladepunkt'); }
// Kurve: Ladepunkt in der Kurve; Spielstand mitten in der Fahrt gespeichert und geladen; Rechenzeit in einer großen Anlage
{ const { placeFrom, openEnds, buildNet } = await import('../../src/game/rails.js');
  const w = world({ len: 12, P: 100, at: 2, n: 3 }); const T = w.s.placed; const add = (t) => { const e = openEnds(buildNet(T)).sort((a, b) => (b.x + Math.abs(b.z)) - (a.x + Math.abs(a.z)))[0]; T.push(placeFrom(t, e, e.out, 0, 0)); return e; };
  add('gleis_kurve'); const c = T.at(-1), { pointAt, pieceLen } = await import('../../src/game/rails.js'), P = pointAt(c, pieceLen(c) / 2); for (let i = 0; i < 12; i++) add('gleis'); const end = openEnds(buildNet(T)).sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0];
  w.src.x = P.x; w.src.z = P.z; const pit = {}; let got = 0; w.R.targets = () => [{ x: end.x, y: 0, z: end.z, r: 3, load: pit, cap: 5000 }]; w.R.sync(); w.R.toggleLoco(w.lok);
  let R = w.R; const full = []; const go = (n) => { for (let i = 0; i < n * 20; i++) { w.src.load.lehm = 3000; const was = w.lok.st; R.tick(0.05); w.L.tick(0.05); for (const m in pit) { got += pit[m]; delete pit[m]; } if (was !== 'go' && w.lok.st === 'go') full.push(w.carts.map((q) => Math.round(loadSum(q.load)))); } };
  go(200); check(full.length >= 2 && full.every((f) => f.every((k) => k >= 485)), 'Ladepunkt in einer Kurve: alle voll ' + JSON.stringify(full.slice(0, 2)));
  while (w.lok.st !== 'back') go(0.05); R = new Rails(w.game, w.R.targets, w.R.feeders); w.s.placed.forEach((p) => { if (p.t === 'lok') Object.assign(p, JSON.parse(JSON.stringify(p))); }); const n = full.length; go(150); check(full.length > n && full.at(-1).every((k) => k >= 485), 'während der Rückfahrt gespeichert und geladen: läuft weiter');
}
{ const w = world({ len: 120, P: 12, at: 12, n: 3 }); for (let i = 0; i < 200; i++) w.s.placed.push({ t: 'band', x: 200 + i * 2, y: 0, z: 40, yaw: Math.PI / 2, len: 2, h: 0, load: {} }); w.R.sync(); w.R.toggleLoco(w.lok); w.run(5); const t0 = performance.now(); let mx = 0; for (let i = 0; i < 600; i++) { const a = performance.now(); w.R.tick(1 / 45); mx = Math.max(mx, performance.now() - a); } const ms = (performance.now() - t0) / 600; check(ms < 0.6, `Rechenzeit je Bild ${ms.toFixed(3)} ms (höchstens ${mx.toFixed(1)} ms)`); }
done();
