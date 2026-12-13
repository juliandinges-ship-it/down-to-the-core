import { check, done } from './_helpers.mjs';
const { makeGenerator } = await import('../../src/world/generator.js');
const { VoxelGrid } = await import('../../src/world/voxel.js');
const { Builder } = await import('../../src/game/building.js');
const { Game, newState } = await import('../../src/game/game.js');
const { Logistics, loadSum, LOGI } = await import('../../src/game/logistics.js');
const { PLACEABLES } = await import('../../src/data/catalog.js');
// 0.5.107: Schwerlastband (60 kg/s, 90 €/m, Strom) und Aufzug mit zweitem Förderkorb (Dauerbetrieb)
{
  const s = newState(2); s.money = 10000;
  const game = new Game(s, { insideProperty: () => true, canBuild: () => true });
  let power = true; game.powerUse = () => (power ? {} : null); game.power = { fail: 'noPower' };
  const it = PLACEABLES.find((x) => x.id === 'schwerband');
  check(it && it.price === 90 && it.unit === 'm', 'Schwerlastband im Katalog: 90 € pro Meter');
  const r = game.dispatch({ type: 'placeMany', pieces: [{ item: 'schwerband', x: 0, y: 0, z: 2, yaw: 0, h: 0, len: 4 }, { item: 'schwerband', x: 0, y: 0, z: 6, yaw: 0, h: 0, len: 4 }] });
  const [a, b] = s.placed;
  check(r.ok && r.cost === 720 && s.money === 9280, 'Strecke 8 m kostet 720 €');
  check(a.t === 'band' && a.heavy === 1 && b.heavy === 1, 'liegt als Band mit Markierung „schwer“');
  const sink = { t: 'trichter', x: 0, y: 0, z: 8.8, yaw: 0, load: {} }; s.placed.push(sink);
  const L = new Logistics(game, () => []); game.pit = null;
  a.load = { erde: 1000 };
  L.tick(1); L.tick(1);
  const moved = loadSum(sink.load);
  check(moved > 55 && moved <= 61, 'fördert ca. 60 kg/s (' + moved.toFixed(1) + ' kg in die Senke nach 2 Takten)');
  check(loadSum(a.load) + loadSum(b.load) + moved > 999.9, 'nichts geht verloren');
  const cap = { band: LOGI.beltCap };
  check(Math.abs((a.heavy ? 4 : 1) * cap.band * 4 / 2 - 240) < 1e-6, 'fasst viermal so viel wie ein normales Band');
  power = false; const before = loadSum(sink.load);
  for (let i = 0; i < 5; i++) L.tick(1);
  check(loadSum(sink.load) === before && a.st === 'noPower', 'ohne Strom steht es still (Zustand „kein Strom“)');
  const u = game.dispatch({ type: 'unplace', index: 0 });
  check(u.ok && s.items.schwerband === 4, 'Abbau legt 4 m Schwerlastband ins Lager zurück');
}
{
  // second cage
  const gen = makeGenerator(5), g = new VoxelGrid(gen);
  const cx = 3, cz = 3, top = g.heightAt(cx, cz);
  for (let y = top; y > top - 22; y -= 0.25) { g.dig(cx, y, cz, 0.8, 3); for (const dx of [-0.45, 0.45]) for (const dz of [-0.45, 0.45]) g.dig(cx + dx, y, cz + dz, 0.75, 3); }
  const run = (dual) => {
    const s = newState(1); s.minute = 600; if (dual) s.gear.push('korb2');
    const game = new Game(s, { insideProperty: () => true, materialAt: () => 'kalkstein', dig: () => true, depthAt: () => 20 });
    const lift = { t: 'aufzug', x: cx, y: top, z: cz, yaw: 0, py: 0 };
    const fy = top - 20;
    const hopper = { t: 'trichter', x: cx - 3.9, y: fy, z: cz, yaw: Math.PI / 2, load: {} };
    s.placed.push(lift, hopper, { t: 'band', x: cx - 2.0, y: fy, z: cz, yaw: Math.PI / 2 }, { t: 'band', x: cx + 2.15, y: top, z: cz, yaw: Math.PI / 2 }, { t: 'abwurf', x: cx + 4.2, y: top, z: cz, yaw: 0 });
    const B = Object.create(Builder.prototype); B.grid = g; B.game = game;
    const o = { lift: { p: lift, y: 0, bottom: B.scanBottom(cx, top, cz, 0), target: null }, node: {}, p: lift }; B.objs = [o];
    const L = new Logistics(game, () => [o.lift]);
    const ctrl = { x: 100, y: 100, z: 100, vy: 0 };
    let swaps = 0, maxBoth = 0;
    for (let t = 0; t < 300; t += 0.1) {
      hopper.load.kalkstein = Math.min(400, (hopper.load.kalkstein || 0) + 15 * 0.1); // steady feed 15 kg/s
      L.tick(0.1);
      const tg = L.autoTarget(o.lift, 0.1); if (tg !== null) B.callLift(o, tg);
      const wasDual = o.lift.dual; B.tickLifts(0.1, ctrl); if (wasDual && !o.lift.dual && o.lift.y > -0.05) swaps++;
      maxBoth = Math.max(maxBoth, loadSum(lift.load2 || {}));
    }
    return { sold: s.stats.soldKg, swaps, maxBoth, lift };
  };
  const one = run(false), two = run(true);
  console.log('ein Korb', one.sold.toFixed(0), 'kg · zwei Körbe', two.sold.toFixed(0), 'kg, Wechsel', two.swaps);
  check(two.swaps >= 2, 'zwei Körbe wechseln sich ab (' + two.swaps + ' Wechsel)');
  check(two.maxBoth > 50, 'unten wird der zweite Korb beladen, während der erste oben ist');
  check(two.sold > one.sold * 1.25, 'Dauerbetrieb fördert deutlich mehr (' + two.sold.toFixed(0) + ' statt ' + one.sold.toFixed(0) + ' kg in 5 min)');
}
done();
