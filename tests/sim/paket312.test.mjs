// 0.5.312: Werkzeuge mehrfach, Augen nie in der Erde, ruhige Auswahl zwischen zwei Dingen
import { check, done, bareState as newState } from './_helpers.mjs';
const stub = globalThis.BABYLON;
globalThis.BABYLON = new Proxy({}, { get: (t, k) => (k === 'Vector3' ? class { constructor(x, y, z) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; } } : k === 'UniversalCamera' ? class { constructor() { this.position = new BABYLON.Vector3(0, 0, 0); this.rotation = { set() {} }; } } : stub[k]) });
const { Game, normalizeState } = await import('../../src/game/game.js'), { TOOLS, resaleTool, toolUpPrice } = await import('../../src/data/catalog.js'), { slotView } = await import('../../src/game/inventar.js');
const { VoxelGrid } = await import('../../src/world/voxel.js'), { makeGenerator } = await import('../../src/world/generator.js'), { Controller } = await import('../../src/player/controller.js'), { ShoulderCamera } = await import('../../src/player/camera.js'), { Builder } = await import('../../src/game/building.js');

// ---- Werkzeuge mehrfach ----
const world = { insideProperty: () => true }, mk = () => { const s = newState(1), g = new Game(s, world); s.minute = 600; s.money = 1e6; return { s, D: (type, o = {}) => g.dispatch({ type, ...o }) }; };
const ids = (s) => s.slots.map((q, i) => (q ? slotView(s, i).id : '-')).join(' '), n = (s, id) => s.tools.filter((q) => q === id).length, places = (s, id) => s.slots.filter((q) => q && q.t === id).length + s.chest.filter((q) => q === id).length + s.lying.filter((q) => q.id === id).length;
{ const { s, D } = mk(); D('buyTool', { id: 'spaten' }); const r = D('buyTool', { id: 'spaten' }); D('buyTool', { id: 'spaten' });
  check(r.ok && r.chest && r.twin && ids(s) === 'spaten - - - -' && s.chest.join() === 'spaten,spaten' && s.money === 1e6 - 450, 'drei Spaten: einer dabei, zwei in der Kiste, dreimal bezahlt');
  check(D('packTool', { id: 'spaten' }).reason === 'twin', 'zwei gleiche gleichzeitig tragen geht nicht');
  D('dropTool', { x: 1, y: 0, z: 1 }); check(D('packTool', { id: 'spaten' }).ok && s.chest.length === 1 && s.lying.length === 1 && s.tool === 'spaten', 'einen ablegen, den nächsten einpacken');
  D('dropTool', { x: 9, y: 0, z: 9 }); check(s.lying.length === 2 && places(s, 'spaten') === 3, 'zwei liegen an verschiedenen Stellen');
  const o = normalizeState(JSON.parse(JSON.stringify(s))); check(n(o, 'spaten') === 3 && o.lying.length === 2 && o.chest.length === 1 && places(o, 'spaten') === 3, 'Speichern und Laden: nichts geht verloren, nichts kommt dazu');
  D('takeTool', { id: 'spaten', k: 1 }); check(s.lying.length === 1 && s.lying[0].x === 1 && s.tool === 'spaten', 'es wird der aufgehoben, vor dem man steht'); check(D('takeTool', { id: 'spaten', k: 0 }).reason === 'twin' && s.lying.length === 1, 'der zweite bleibt liegen');
  check(D('packTool', { id: 'spaten', lying: true }).ok && !s.lying.length && s.chest.length === 2, 'am Laden zurückholen legt ihn in die Kiste');
  D('buyToolUp', { id: 'spaten' }); const T = TOOLS.find((t) => t.id === 'spaten'), m = s.money; D('sellTool', { id: 'spaten' }); check(s.money - m === 75 && ids(s) === 'spaten - - - -' && s.chest.length === 1 && s.toolUp.spaten === 1, 'Rückgabe nimmt erst den aus der Kiste, ohne Ausbau');
  D('sellTool', { id: 'spaten' }); const last = resaleTool(s, T), m2 = s.money; D('sellTool', { id: 'spaten' }); check(Math.abs(s.money - m2 - last) < 0.01 && Math.abs(last - (150 + toolUpPrice(T, 0)) / 2) < 0.02 && !s.tools.includes('spaten') && ids(s) === '- - - - -' && !s.toolUp.spaten, 'der letzte zahlt den Ausbau mit zurück'); }
{ let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, { s, D } = mk(), L = ['spaten', 'schaufel', 'spitzhacke', 'loeffel']; let bad = 0;
  for (let i = 0; i < 4000; i++) { const id = L[Math.floor(rnd() * 4)], a = ['buyTool', 'dropTool', 'takeTool', 'storeTool', 'packTool', 'sellTool', 'slot', 'swapSlots'][Math.floor(rnd() * 8)]; if (a === 'buyTool' && s.tools.length > 25) continue;
    D(a, { id, x: i, y: 0, z: 0, k: Math.floor(rnd() * 3), i: a === 'packTool' && rnd() < 0.5 ? undefined : Math.floor(rnd() * 5), a: Math.floor(rnd() * 5), b: Math.floor(rnd() * 5), lying: rnd() < 0.5 });
    for (const q of L) if (places(s, q) !== n(s, q) || s.slots.filter((v) => v && v.t === q).length > 1) bad++; if (s.tool !== 'haende' && !s.slots.some((v) => v && v.t === s.tool)) bad++; }
  check(!bad, '4000 zufällige Käufe, Ablagen, Rückgaben: jedes Stück ist genau einmal da ' + bad); }

// ---- Augen nie in der Erde: laufen, springen, ducken, graben in engen Löchern ----
{ let inEarth = 0, frames = 0, deep = 0, digs = 0, way = 0;
  for (let run = 0; run < 10; run++) {
    let seed = run * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = new VoxelGrid(makeGenerator(7)), C = new Controller(g, []), K = new ShoulderCamera({}, g, []);
    C.setPos(2, g.heightAt(2, 2) + 0.05, 2); let yaw = 0, pitch = 0.8, mv = 0, cr = false, dig = false, t = 0, ph = 0;
    for (let i = 0; i < 30 * 180; i++) { const dt = 1 / 30;
      if (t-- <= 0) { t = 20 + rnd() * 90; yaw += (rnd() - 0.5) * 5; pitch = rnd() < 0.6 ? 0.5 + rnd() * 0.95 : rnd() * 2 - 1.2; mv = rnd() < 0.7 ? 1 : 0; cr = rnd() < 0.25; dig = rnd() < 0.7; }
      if (cr) C.crouch = true; else if (C.crouch && C.canStand()) C.crouch = false;
      const sp = C.crouch ? 1.6 : rnd() < 0.3 ? 4 : 1.6, x0 = C.x, z0 = C.z; ph += dt * 8; K.eyeTarget = C.crouch ? 1.05 : 1.62; K.bob = C.grounded ? -Math.abs(Math.cos(ph)) * 0.035 * mv : 0;
      C.update(dt, { mx: Math.sin(yaw) * mv, mz: Math.cos(yaw) * mv, jump: rnd() < 0.02 && !C.crouch }, sp); way += Math.hypot(C.x - x0, C.z - z0);
      K.yaw = yaw; K.pitch = pitch; K.update(dt, C.x, C.y, C.z); const p = K.cam.position; frames++; if (g.sample(p.x, p.y, p.z) > 0) inEarth++; deep = Math.min(deep, C.y - g.gen.height(C.x, C.z));
      if (dig && i % 12 === 0) { const f = K.fwd, h = g.raycast(p.x, p.y, p.z, f.x, f.y, f.z, 2.7, 0.05); if (h && h.t > 0) { digs++; g.dig(h.x + f.x * 0.1, h.y + f.y * 0.1, h.z + f.z * 0.1, 1.2, 1.7); } } } }
  check(inEarth === 0 && frames === 54000, `Auge in der Erde: ${inEarth} von ${frames} Bildern (vor 0.5.312 rund 6 %)`); check(digs > 1000 && deep < -3 && way > 500, `dabei wurde wirklich gegraben und gelaufen (${digs} Schläge, ${(-deep).toFixed(1)} m tief, ${way.toFixed(0)} m Weg)`); }
{ // freies Feld: die Kamera sitzt, wo sie immer saß
  const g = new VoxelGrid(makeGenerator(7)), K = new ShoulderCamera({}, g, []), y = g.heightAt(2, 2); for (let i = 0; i < 60; i++) K.update(1 / 30, 2, y, 2); const p = K.cam.position; check(Math.abs(p.y - y - 1.62) < 0.001 && Math.abs(p.z - 2.12) < 0.001, 'auf freiem Feld unverändert'); }

// ---- Auswahl zwischen zwei Dingen ----
{ const band = { t: 'band', x: 0, y: 0, z: 0, yaw: 0, len: 2 }, sieb = { t: 'sieb', x: 2, y: 0, z: 0, yaw: 0 }, B = Object.create(Builder.prototype); B.game = { s: { placed: [band, sieb] } }; B.hoverIndex = -1;
  const run = (aimAt, sec) => { let flips = 0, last = B.hoverIndex; for (let i = 0; i < sec * 30; i++) { B.hoverOnly(aimAt(i), 0, 0, -1.5, 1 / 30); if (B.hoverIndex !== last) { flips++; last = B.hoverIndex; } } return flips; };
  run(() => ({ x: 0.3, y: 0, z: 0 }), 0.5); check(B.hoverIndex === 0, 'Band anvisiert');
  check(run((i) => ({ x: i % 6 < 3 ? 0.66 : 0.98, y: 0, z: 0 }), 3) === 0 && B.hoverIndex === 0, 'an der Grenze zittern: Anzeige bleibt ruhig');
  check(run(() => ({ x: 0, y: 0, z: 9 }), 1) === 1 && B.hoverIndex === -1, 'wirklich weggesehen: nach kurzer Zeit weg'); run(() => ({ x: 1.9, y: 0, z: 0 }), 0.5); check(B.hoverIndex === 1, 'das andere Gerät wird erkannt');
  B.game.s.placed.splice(1, 1); B.hoverOnly({ x: 1.9, y: 0, z: 0 }, 0, 0, -1.5, 1 / 30); check(B.hoverIndex === -1, 'abgebaut: nichts bleibt hängen'); }
done();
