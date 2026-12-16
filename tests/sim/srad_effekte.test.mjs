// Schaufelradbagger: Klang, Staub, Nachtlicht, Erfolge (0.5.136)
import { check, done } from './_helpers.mjs';
import { sradLoud, sradVoice } from '../../src/core/srad_sound.js';
import { makeSradFx, nightOf } from '../../src/render/sradfx.js';
import { Builder } from '../../src/game/building.js';
import { ACHIEVEMENTS } from '../../src/data/achievements.js';
import { newState } from '../../src/game/game.js';
check(sradLoud(0) === 1 && sradLoud(120) === 0, 'neben dem Bagger voll laut, ab 110 m still');
let ok = true; for (let d = 0; d < 110; d++) if (sradLoud(d + 1) > sradLoud(d)) ok = false; check(ok && sradLoud(13) > 0.4 && sradLoud(13) < 0.6, 'Lautstärke fällt mit der Entfernung, bei 13 m etwa halb');
check(nightOf(1) === 0 && nightOf(0.6) === 0 && nightOf(0) === 1 && nightOf(0.35) > 0.2 && nightOf(0.35) < 0.8, 'Lampen aus am Tag, blenden in der Dämmerung ein');
// Audio-Attrappe: zählt Knoten, alle Werte müssen endlich sein
let made = 0, starts = 0, bad = 0; const param = () => { const p = { value: 0 }; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime']) p[k] = (v, t) => { if (!Number.isFinite(v) || !Number.isFinite(t)) bad++; p.value = v; }; return p; };
const node = () => { made++; return { gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), threshold: param(), ratio: param(), attack: param(), release: param(), connect() {}, start() { starts++; }, stop() {} }; };
const ac = { currentTime: 1, sampleRate: 8000, createBuffer: (c, n) => { const d = new Float32Array(n); return { getChannelData: () => d }; } };
for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'StereoPanner', 'DynamicsCompressor']) ac['create' + k] = node;
const mkPS = (name) => ({ name, emitRate: 0 }), sys = {};
const st = { run: 0, flow: 0, by: -1 }, seen = []; const o = { p: { t: 'srad_a', x: 0, y: 0, z: 0, on: false, state: 'off', lm: 'lehm' }, node: { position: { x: 0, z: 0 }, metadata: { st, night: (n) => seen.push(n), spots: () => ({ cut: 'C', drop: 'D' }), lights: () => [{ pos: 'p1', dir: 'd1' }, { pos: 'p2', dir: 'd2' }], glows: () => [{ x: 1, y: 2, z: 3 }] } } };
const builder = { objs: [] }, fx = makeSradFx({ scene: {}, builder, mkPS: (n) => (sys[n] = mkPS(n)), matColor: () => ({ r: 0.5, g: 0.4, b: 0.3 }), audio: () => ({ ctx: ac, out: {} }), quality: () => 'mittel' });
const eye = (d) => ({ x: d, y: 2, z: 0, yaw: 0 });
fx.update(0.05, eye(5), 1, true); check(made === 0 && !Object.keys(sys).length, 'ohne Schaufelradbagger wird nichts angelegt');
builder.objs.push(o); fx.update(0.05, eye(5), 1, true); check(Object.keys(sys).length === 3 && made > 10, 'mit Bagger: drei Partikelsysteme und eine Stimme'); check(sys.srDust.emitRate === 0, 'Bagger steht: kein Staub');
const m0 = made; o.p.on = true; o.p.state = 'run'; st.run = 1; st.flow = 1; fx.update(0.05, eye(5), 1, true); check(made > m0 + 4, 'beim Anlaufen hupt er');
check(sys.srDust.emitRate > 20 && sys.srCrumb.emitRate > 0 && sys.srDust.emitter === 'C' && sys.srDrop.emitter === 'D', 'beim Graben staubt es an Rad und Übergabe');
const m1 = made; for (let i = 0; i < 400; i++) fx.update(0.02, eye(5), 1, true); check(made - m1 < 400 && bad === 0, 'Dauerbetrieb: nur einzelne Steinschläge, alle Tonwerte gültig');
{ const M = Math.random; Math.random = () => 0.99; o.p.state = 'full'; fx.update(1, eye(5), 1, true); o.p.state = 'run'; for (let i = 0; i < 20; i++) fx.update(0.001, eye(5), 1, true); const a = made; o.p.state = 'full'; fx.update(0.001, eye(5), 1, true); fx.update(0.001, eye(5), 1, true); o.p.state = 'run'; fx.update(0.001, eye(5), 1, true); check(made === a, 'Band kurz voll: er hupt nicht jedes Mal'); Math.random = M; }
fx.update(0.05, eye(50), 1, true); check(sys.srCrumb.emitRate === 0 && sys.srDust.emitRate > 0, '50 m weg: Staub ja, Krümel nein'); fx.update(0.05, eye(200), 1, true); check(sys.srDust.emitRate === 0, '200 m weg: kein Staub');
fx.update(0.05, eye(5), 1, false); check(sys.srDust.emitRate === 0, 'Pause: kein neuer Staub'); fx.update(0.05, eye(5), 0, true); check(seen.at(-1) === 1, 'nachts bekommt das Modell volles Licht');
builder.objs.length = 0; fx.update(0.05, eye(5), 0, true); check(sys.srDust.emitRate === 0, 'abgebaut: Staub und Ton aus');
// Arbeitslichter
const B = Object.create(Builder.prototype), light = () => ({ position: { copyFrom(v) { this.v = v; } }, direction: { copyFrom(v) { this.v = v; } }, intensity: 0, range: 0 }); B.workLights = [light(), light()]; B.objs = [o]; B.game = { s: { placed: [] } };
B.updateLights(0, 0, 0); check(B.workLights.every((l) => l.intensity === 0), 'am Tag bleiben die Scheinwerfer aus'); B.updateLights(0, 0, 1); check(B.workLights[0].position.v === 'p1' && B.workLights[1].position.v === 'p2' && B.workLights[0].intensity > 100, 'nachts leuchten beide Scheinwerfer');
const lamp = { p: { t: 'baustrahler' }, node: { position: { x: 3, z: 0 } }, light: { pos: 'b', dir: 'x' } }; B.objs.push(lamp); B.updateLights(0, 0, 1); check(B.workLights[0].position.v === 'b' && B.workLights[1].position.v === 'p1', 'ein Baustrahler in der Nähe hat Vorrang');
lamp.node.position.x = 60; B.updateLights(0, 0, 1); check(B.workLights[0].position.v === 'p1', 'ein weit entfernter nicht'); check(B.lampPoints(0).length === 0 && B.lampPoints(1).length === 1, 'Grubenlampen des Baggers nur nachts');
// Erfolge
const s = newState(1), A = (id) => ACHIEVEMENTS.find((a) => a.id === id).check(s); check(!A('srad') && !A('srad30'), 'Erfolge am Anfang offen');
s.placed.push({ t: 'srad_a', lay: 1 }); check(A('srad') && !A('srad30'), 'eine Scheibe: „Tagebau“'); s.placed.pop(); s.srPits = [{ t: 'srad_b', lay: 14 }]; check(A('srad30'), '30 m tief zählt auch nach dem Abbauen'); done();
