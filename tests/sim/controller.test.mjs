import { check, done } from './_helpers.mjs';
// 0.5.117: Controller (Gamepad API) – Input mit künstlichen Browser-Objekten und gefälschtem Gamepad
const handlers = {};
globalThis.addEventListener = (n, f) => { (handlers[n] = handlers[n] || []).push(f); };
globalThis.requestAnimationFrame = () => 0;
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { addEventListener() {}, pointerLockElement: null, exitPointerLock() {} };
let pads = [];
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const { Input } = await import('../../src/core/input.js');
const canvas = { addEventListener() {}, requestPointerLock() {} };
const input = new Input(canvas);
const pad = (o = {}) => ({ connected: true, axes: o.axes || [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!(o.b || []).includes(i), value: (o.v && o.v[i]) || ((o.b || []).includes(i) ? 1 : 0) })) });
const nav = []; input.uiNav = (a) => nav.push(a);
let t = 1000; const step = (o) => { pads = [pad(o)]; t += 16; input.poll(t); };
// Menü-Modus
step({}); step({ b: [13] }); step({}); step({ b: [0] }); step({}); step({ b: [1] }); step({ b: [9] }); step({});
check(nav.join() === 'down,ok,back,start', 'Menü: Steuerkreuz bewegt, A = ok, B = zurück, Start = Start');
step({ axes: [0.9, 0, 0, 0] }); check(nav.at(-1) === 'right', 'Menü: linker Stick nach rechts bewegt den Fokus');
step({});
check(input.lastPadT > 0 && input.padRecent(), 'zuletzt wurde der Controller benutzt');
// Spielmodus
input.lock(); check(input.padMode && input.locked, 'lock() geht ohne Mausklick, wenn der Controller zuletzt benutzt wurde');
step({ axes: [0, -1, 0, 0] }); check(input.padMoveF > 0.9 && Math.abs(input.padMoveR) < 0.01, 'linker Stick nach oben = vorwärts (analog)');
step({ axes: [0.1, 0.1, 0, 0] }); check(input.padMoveF === 0 && input.padMoveR === 0, 'Totzone: kleine Stickbewegung zählt nicht');
step({ axes: [0, 0, 1, 0] }); check(input.dx > 10 && input.dy === 0, 'rechter Stick dreht die Kamera'); input.endFrame();
step({ axes: [0, 0, 0, 1] }); check(input.dy > 10, 'rechter Stick nach unten blickt nach unten'); input.endFrame();
step({ b: [0] }); check(input.hitAction('jump') && input.down('jump'), 'A = springen'); input.endFrame(); step({});
step({ b: [2] }); check(input.hitAction('interact') && input.down('interact'), 'X = benutzen (E)'); input.endFrame(); step({});
step({ b: [3] }); check(input.hitAction('container'), 'Y = Behälter nehmen/abstellen'); input.endFrame(); step({});
step({ b: [1] }); check(input.down('crouch'), 'B gedrückt = ducken'); step({}); check(!input.down('crouch'), 'B loslassen = aufstehen');
step({ v: { 7: 1 } }); check(input.mouseDown && input.mouseHit, 'rechter Trigger = graben/Hauptaktion'); input.endFrame(); step({ v: { 7: 1 } }); check(input.mouseDown && !input.mouseHit, 'Trigger gehalten = weiter graben'); step({}); check(!input.mouseDown, 'Trigger los = Ende');
step({ v: { 6: 1 } }); check(input.down('action2') && input.rightHit, 'linker Trigger = zweite Aktion/abbrechen'); input.endFrame(); step({});
step({ b: [5] }); check(input.wheel === 1, 'RB = nächstes Werkzeug'); input.endFrame(); step({}); step({ b: [4] }); check(input.wheel === -1, 'LB = voriges Werkzeug'); input.endFrame(); step({});
step({ axes: [0, -1, 0, 0], b: [10] }); check(input.down('sprint'), 'L3 = Sprint an'); step({ axes: [0, -1, 0, 0] }); check(input.down('sprint'), 'Sprint bleibt, solange man läuft'); step({}); check(!input.down('sprint'), 'Stick loslassen beendet den Sprint');
step({ b: [12] }); check(input.hitAction('lamp'), 'Steuerkreuz oben = Lampe'); input.endFrame(); step({});
step({ b: [14] }); check(input.hitAction('build'), 'Steuerkreuz links = Baumodus'); input.endFrame(); step({});
step({ b: [8] }); step({ b: [8, 12] }); check(input.hitAction('geologist') && !input.hitAction('lamp'), 'Back gehalten + Steuerkreuz oben = Geologe'); input.endFrame(); step({});
step({ b: [8] }); step({}); check(input.hitAction('inventory'), 'Back kurz drücken = Übersicht'); input.endFrame();
step({ b: [9] }); check(!input.padMode && !input.locked, 'Start = Pause (Menü)');
// Tastatur hat Vorrang, wenn sie danach benutzt wurde
input.lastKbT = performance.now() + 5; check(!input.padRecent() && input.key('interact') === 'E', 'Hinweise zeigen wieder Tasten, wenn zuletzt die Tastatur benutzt wurde');
input.lastPadT = performance.now() + 10; check(input.padRecent() && input.key('interact') === 'X', 'Hinweise zeigen Controller-Tasten, wenn der Controller zuletzt benutzt wurde');
pads = []; input.poll(t + 16); check(!input.padMode, 'ohne Controller bleibt alles beim Alten');
// 0.5.118: eigene Empfindlichkeit, Totzone und Tastenbelegung
input.lastPadT = performance.now() + 10; input.lock(); step({}); input.endFrame();
input.settings = { padSens: 1, padDead: 0.18 }; step({ axes: [0, 0, 1, 0] }); const d1 = input.dx; input.endFrame(); step({}); input.endFrame();
input.settings = { padSens: 2, padDead: 0.18 }; step({ axes: [0, 0, 1, 0] }); const d2 = input.dx; input.endFrame(); step({}); input.endFrame();
check(d2 > d1 * 1.8, 'Stick-Empfindlichkeit 2 dreht etwa doppelt so schnell');
input.settings = { padSens: 1, padDead: 0.4 }; step({ axes: [0.3, 0, 0, 0] }); check(input.padMoveR === 0, 'größere Totzone: 0,3 am Stick zählt nicht');
input.settings = { padSens: 1, padDead: 0.1 }; step({ axes: [0.3, 0, 0, 0] }); check(input.padMoveR > 0.1, 'kleinere Totzone: 0,3 zählt');
input.settings = null; step({});
// Belegung ändern: Springen auf X (Taste 2) -> Benutzen und Springen tauschen
input.padRebind('jump', 2); check(input.padBind.jump === 2 && input.padBind.interact === 0, 'Belegung: Springen auf X, Benutzen tauscht auf A');
step({ b: [2] }); check(input.hitAction('jump') && !input.hitAction('interact'), 'X springt jetzt'); input.endFrame(); step({});
step({ b: [0] }); check(input.hitAction('interact') && !input.hitAction('jump'), 'A benutzt jetzt'); input.endFrame(); step({});
input.lastPadT = performance.now() + 100; check(input.key('jump') === 'X', 'Hinweis zeigt die neue Taste');
input.resetPad(); check(input.padBind.jump === 0 && input.padBind.interact === 2, 'Zurücksetzen stellt die Standardbelegung wieder her');
// Aufnahme: nächste Taste wird gebunden, Back/Start brechen ab
let got; input.padCapture = (i) => { got = i; }; step({ b: [3] }); check(got === 3 && !input.padCapture, 'Aufnahme: nächster Tastendruck wird gemeldet');
step({}); input.padCapture = (i) => { got = i; }; step({ b: [9] }); check(got === null, 'Start bricht die Aufnahme ab');
step({}); input.padCapture = (i) => { got = i; }; step({ v: { 7: 1 } }); check(got === 7, 'Trigger lassen sich auch belegen');
step({});
// D-Pad-Taste, die als Kürzel dient, löst nicht die normale Aktion aus
input.padRebind('lamp', 12); step({ b: [8] }); step({ b: [8, 12] }); check(!input.hitAction('lamp') && input.hitAction('geologist'), 'Back + Steuerkreuz bleibt Kürzel, auch wenn dort etwas anderes liegt'); input.endFrame(); step({}); step({});
input.resetPad();
// Stick-Drift darf Tastaturspieler nicht in den Controller-Modus schalten
{ const i2 = new Input(canvas); i2.lastKbT = performance.now(); let tt = 5000; for (let k = 0; k < 30; k++) { pads = [pad({ axes: [0.3, -0.25, 0.2, 0.1] })]; tt += 16; i2.poll(tt); }
  check(!i2.padRecent() && !i2.padMode, 'leichter Stick-Drift schaltet nicht auf Controller-Modus');
  pads = [pad({ axes: [0.9, 0, 0, 0] })]; i2.poll(tt + 16); check(i2.padRecent() || i2.lastPadT > i2.lastKbT, 'ein deutlicher Stickausschlag zählt als Benutzung'); }
done();
