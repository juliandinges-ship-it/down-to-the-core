import { check, done, bareState as newState } from './_helpers.mjs';
import { makeGenerator } from '../../src/world/generator.js';
import { VoxelGrid } from '../../src/world/voxel.js';
import { Builder } from '../../src/game/building.js';
import { Game } from '../../src/game/game.js';
import { PLACEABLES } from '../../src/data/catalog.js';
// 0.5.95: Eimerzug – Handkurbel, 200-kg-Eimer am Seil, Schacht darunter, Kippen von Hand
const gen = makeGenerator(7), g = new VoxelGrid(gen);
const s = newState(7); s.money = 1000;
let B;
const game = new Game(s, {
  insideProperty: () => true, canBuild: () => true, materialAt: () => 'erde',
  dig: (x, y, z, R, a) => !!g.dig(x, y, z, R, a),
  undermines: (x, y, z, R, a) => B.undermines(x, y, z, R, a),
});
B = Object.create(Builder.prototype);
Object.assign(B, { grid: g, game, objs: [], col: [], scene: null });
const mockNode = () => ({ metadata: { eimer: true, bucket: { position: {} }, cable: { scaling: {}, position: {} }, crank: { rotation: {} }, fill: { position: {} }, H: 2.3 } });
const ground = (x, z, from) => { const h = g.raycast(x, from + 0.5, z, 0, -1, 0, 20, 0.02); return h ? h.y : -99; };

const item = PLACEABLES.find((x) => x.id === 'eimerzug');
check(!!item && item.price <= 100, 'Eimerzug ist im Katalog und günstig (' + (item && item.price) + ' €)');
// buy and place on flat ground
let X = 10, Z = 10, Y = g.heightAt(X, Z);
for (let i = 0; i < 60 && !B.eimerLegsOk(X, Y, Z, 0); i++) { X += 3; Y = g.heightAt(X, Z); }
check(B.eimerLegsOk(X, Y, Z, 0), 'passender Platz mit festem Boden unter allen vier Füßen gefunden');
check(game.dispatch({ type: 'buyItem', id: 'eimerzug' }).ok, 'Eimerzug kaufen');
const pr = game.dispatch({ type: 'place', item: 'eimerzug', x: X, y: Y, z: Z, yaw: 0, h: 0 });
check(pr.ok && pr.p.by === 0 && pr.p.load && Object.keys(pr.p.load).length === 0, 'aufstellen: Eimer oben, leer');
const p = pr.p;
B.objs.push({ node: mockNode(), p, eimer: { p, bottom: 0, spd: 0, scanT: 0 } });
const E = B.objs[0].eimer;

// the frame is a real hoist: not floating on bare air
check(B.supported(p), 'Gerüst steht fest');
// shaft right under it: allowed (the crane stands to one side, 1.4 m and more from the centre)
const dig = (n, py) => { let ok = 0, last = null; for (let i = 0; i < n; i++) { game.digCooldown = 0; s.stamina = 999; const y = ground(X, Z, Y + 1) - 0.05; last = game.dispatch({ type: 'dig', x: X, y, z: Z, px: X, py: py ?? y + 1.3, pz: Z - 1.2 }); if (last.ok) { ok++; B.checkSupport(game); } else break; } return { ok, last }; };
s.carry = {};
const d1 = dig(14, Y + 1.5);
console.log('  Schacht unter dem Gerüst:', d1.ok, 'Grabungen,', (Y - ground(X, Z, Y)).toFixed(1), 'm tief, letzter Versuch:', d1.last && (d1.last.reason || 'ok'));
check(d1.ok >= 10 && s.placed.includes(p), 'unter dem Gerüst kann ein Schacht gegraben werden, das Gerüst bleibt');
const dugKg = Object.values(p.load).reduce((a, b) => a + b, 0);
check(dugKg > 0, 'beim Graben neben dem hängenden Eimer fällt die Erde direkt hinein (' + dugKg.toFixed(1) + ' kg)');

// lowering: Q held → goes down as far as the shaft is dug, not further
let t = 0; while (t < 30 && (p.by > E.bottom + 0.01 || t === 0)) { B.tickEimer(0.1, B.objs[0], -1, 100); t += 0.1; }
const depth = Y - ground(X, Z, Y);
check(p.by < -0.5 && p.by >= E.bottom - 1e-6 && Math.abs(-p.by - depth) < 1.2, 'Eimer lässt sich bis zum Schachtgrund ablassen (' + (-p.by).toFixed(1) + ' m von ' + depth.toFixed(1) + ' m)');
const dugBottom = dig(6, Y + p.by + 1.3);
const kgNow = Object.values(p.load).reduce((a, b) => a + b, 0);
check(kgNow > dugKg, 'unten im Schacht gegraben: noch mehr Erde im Eimer (' + kgNow.toFixed(1) + ' kg)');

// cranking: slow (< 1 m/s) and slower when loaded
const goDown = () => { let n = 0; while (p.by > E.bottom + 0.01 && n++ < 400) B.tickEimer(0.1, B.objs[0], -1, 100); };
const speedUp = (load) => { goDown(); p.load = load; const a = p.by; B.tickEimer(0.5, B.objs[0], 1, 100); return (p.by - a) / 0.5; };
const vEmpty = speedUp({}), vFull = speedUp({ erde: 200 });
check(vEmpty > 0.5 && vEmpty < 1.0, 'Kurbeln: unter 1 m/s (' + vEmpty.toFixed(2) + ' m/s leer)');
check(vFull < vEmpty && vFull > 0.3, 'voller Eimer ist schwerer zu kurbeln (' + vFull.toFixed(2) + ' < ' + vEmpty.toFixed(2) + ' m/s)');
const stay = p.by; B.tickEimer(1, null, 1, 100);
check(p.by === stay, 'ohne Bedienung bleibt der Eimer hängen');
const tired = (() => { goDown(); p.load = {}; const a = p.by; B.tickEimer(0.5, B.objs[0], 1, 0); return (p.by - a) / 0.5; })();
check(tired > 0 && tired < vEmpty * 0.6, 'erschöpft geht es nur langsam (' + tired.toFixed(2) + ' m/s)');
let guard = 0; while (p.by < 0 && guard++ < 400) B.tickEimer(0.1, B.objs[0], 1, 100);
check(p.by === 0, 'Eimer kommt oben an und fährt nicht darüber hinaus');

// at the bottom the bucket cannot be tipped (only at the top)
goDown(); p.load = { erde: 50 };
check(game.dispatch({ type: 'eimerTip', index: s.placed.indexOf(p) }).ok === false, 'unten im Schacht kann man den Eimer nicht kippen');
while (p.by < 0) B.tickEimer(0.1, B.objs[0], 1, 100);

// tipping at the top: into a hopper next to the frame
const hop = { t: 'trichter', x: X + 2.4, y: Y, z: Z, yaw: 0, load: {} }; s.placed.push(hop);
p.load = { erde: 150, kies: 30 };
const rt = game.dispatch({ type: 'eimerTip', index: s.placed.indexOf(p) });
const inHop = Object.values(hop.load).reduce((a, b) => a + b, 0), left = Object.values(p.load).reduce((a, b) => a + b, 0);
check(rt.ok && rt.into === 'trichter' && Math.abs(inHop - 180) < 0.01 && left < 0.01, 'Kippen: alles landet im Trichter neben dem Gerüst (' + inHop.toFixed(0) + ' kg)');
// no hopper in reach: nothing to tip into → refused with a clear reason, the load stays
s.placed.splice(s.placed.indexOf(hop), 1); s.carry = {};
p.load = { erde: 180 };
const rn = game.dispatch({ type: 'eimerTip', index: s.placed.indexOf(p) });
check(!rn.ok && rn.reason === 'noTarget' && Object.values(p.load).reduce((a, b) => a + b, 0) === 180, 'ohne Ziel in Reichweite wird nicht gekippt („noTarget“), die Last bleibt');
// a container standing next to the frame takes what fits, the rest stays in the bucket
const cont = { uid: 99, id: 'schubkarre', where: 'world', x: X + 1.8, y: Y, z: Z + 1.8, yaw: 0, load: {} }; s.conts.push(cont); const capC = game.capOf(cont);
const rc = game.dispatch({ type: 'eimerTip', index: s.placed.indexOf(p) });
const inC = Object.values(cont.load).reduce((a, b) => a + b, 0), rest = Object.values(p.load).reduce((a, b) => a + b, 0);
check(rc.ok && rc.into === 'container' && Math.abs(inC - Math.min(180, capC)) < 0.01 && Math.abs(inC + rest - 180) < 0.01, 'neben dem Gerüst abgestellter Behälter nimmt auf, was passt (' + inC.toFixed(0) + ' von ' + capC.toFixed(0) + ' kg), Rest bleibt (' + rest.toFixed(0) + ' kg)');
s.conts.splice(s.conts.indexOf(cont), 1);
// a mine cart standing at the frame
const cart = { t: 'lore', x: X + 2, y: Y, z: Z, yaw: 0, load: {}, cp: [], id: 1 }; s.placed.push(cart); p.load = { erde: 180 };
const rl = game.dispatch({ type: 'eimerTip', index: s.placed.indexOf(p) });
check(rl.ok && rl.into === 'lore' && Object.values(cart.load).reduce((a, b) => a + b, 0) === 180, 'eine Lore am Gerüst nimmt den ganzen Eimer');
s.placed.splice(s.placed.indexOf(cart), 1);
// pour into the bucket by hand (E)
s.carry = { erde: 40 }; p.load = { erde: 180 };
const rf = game.dispatch({ type: 'eimerFill', index: s.placed.indexOf(p) });
check(rf.ok && Math.abs(rf.kg - 20) < 0.01 && Math.abs(Object.values(p.load).reduce((a, b) => a + b, 0) - 200) < 0.01 && Math.abs(s.carry.erde - 20) < 0.01, 'Einschütten füllt höchstens bis 200 kg (Rest bleibt in den Händen)');
// removing it with a load inside is refused, empty it is fine
const ru = game.dispatch({ type: 'unplace', index: s.placed.indexOf(p) });
check(!ru.ok && ru.reason === 'notEmpty', 'mit Last im Eimer lässt sich der Eimerzug nicht abbauen');

// digging away the ground under a foot is refused – the frame never hangs in the air
const fx = X - 1.4, fz = Z + 0.45;
let refused = null; for (let i = 0; i < 40 && !refused; i++) { game.digCooldown = 0; s.stamina = 999; s.carry = {}; p.load = {}; const y = ground(fx, fz, Y + 1) - 0.05; const r = game.dispatch({ type: 'dig', x: fx, y, z: fz, px: fx + 1, py: y + 1.4, pz: fz + 1 }); if (!r.ok) refused = r; else B.checkSupport(game); }
check(refused && refused.reason === 'undermine' && refused.what === 'eimerzug' && s.placed.includes(p) && B.supported(p), 'Graben unter einem Fuß wird verweigert, das Gerüst bleibt fest stehen');

// rope length: 40 m
const g2 = new VoxelGrid(gen), top2 = g2.heightAt(-20, -20);
for (let y = top2; y > top2 - 60; y -= 0.5) g2.dig(-20, y, -20, 0.9, 3);
const bot = Object.assign(Object.create(Builder.prototype), { grid: g2, game, scene: null, _tooDeep: false }).scanBottom(-20, top2, -20, 0, { max: 40 }, 0.3);
check(bot <= -39.5 && bot >= -40.01, 'Das Seil reicht höchstens 40 m tief (' + bot.toFixed(1) + ' m)');
// electric crane: its own item, runs by itself while it has power, comes back as itself
s.money = 2000;
check(game.dispatch({ type: 'buyItem', id: 'elektrokran' }).ok, 'Elektrokran kaufen');
const ke = game.dispatch({ type: 'place', item: 'elektrokran', x: X + 8, y: Y, z: Z, yaw: 0, h: 0 }).p;
check(ke.t === 'eimerzug' && ke.el === 1, 'Elektrokran ist ein Eimerzug mit Motor');
const Ek = { p: ke, bottom: -3, spd: 0, scanT: 0, auto: 1 }; ke.by = -3;
B.objs.length = 0; B.objs.push({ node: mockNode(), p: ke, eimer: Ek }); B.scanBottom = () => -3;
let power = true; game.powerUse = () => (power ? {} : null);
B.tickEimer(0.5, null, 0, 0);
check(ke.by > -2.3, 'fährt ohne Kurbeln und ohne Ausdauer hoch (' + ke.by + ' m)');
power = false; const held = ke.by; B.tickEimer(0.5, null, 0, 0);
check(ke.by === held && Ek.noPower && Ek.auto === 1, 'ohne Strom bleibt er stehen und fährt später weiter');
power = true; for (let i = 0; i < 20; i++) B.tickEimer(0.2, null, 0, 0);
check(ke.by === 0 && Ek.auto === 0, 'oben schaltet der Motor ab');
ke.load = {}; s.carry = { erde: 500 };
const rk = game.dispatch({ type: 'eimerFill', index: s.placed.indexOf(ke) });
check(rk.ok && Math.abs(rk.kg - 400) < 0.01, 'Elektrokran fasst 400 kg (' + rk.kg + ')');
ke.load = {}; { const m = s.money; game.dispatch({ type: 'unplace', index: s.placed.indexOf(ke) });
check(s.money - m === PLACEABLES.find((x) => x.id === 'elektrokran').price, 'Abbauen zahlt den Elektrokran voll aus'); }
// placed on flat ground, then dug underneath: the hoist notices without cranking first
s.items.eimerzug = 1; const late = game.dispatch({ type: 'place', item: 'eimerzug', x: X - 9, y: Y, z: Z - 9, yaw: 0, h: 0 }).p;
B.objs.length = 0; B.objs.push({ node: mockNode(), p: late, eimer: { p: late, bottom: 0, spd: 0, scanT: 0 } });
B.scanBottom = () => -2.5;
check(B.eimerAt(late.x + 1, late.y, late.z).o.eimer.bottom === -2.5, 'neu gegrabener Schacht wird beim Herantreten erkannt');
done();
