// Keyboard + mouse with pointer lock. Every action has a binding that can be changed in the menu.
export const DEFAULT_BINDINGS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', jump: 'Space', crouch: 'KeyC',
  interact: 'KeyE', action2: 'KeyQ', container: 'KeyG', lamp: 'KeyF', rotate: 'KeyR', pickup: 'KeyX',
  inventory: 'Tab', map: 'KeyM', geologist: 'KeyV', move: 'KeyT', handbook: 'KeyH', view: 'KeyP', bag: 'KeyI', undo: 'KeyY', fps: 'F3',
};
// order + groups for the settings menu (fps stays on F3)
export const BINDING_ORDER = ['forward', 'back', 'left', 'right', 'sprint', 'jump', 'crouch', 'interact', 'action2', 'container', 'lamp', 'rotate', 'pickup', 'undo', 'move', 'bag', 'inventory', 'map', 'geologist', 'handbook', 'view'];
// controller bindings (0.5.118): action -> button index of the standard layout; Back (8) and Start (9) stay fixed (chord key / pause)
export const PAD_DEFAULT = { jump: 0, crouch: 1, interact: 2, container: 3, toolPrev: 4, toolNext: 5, action2: 6, primary: 7, sprint: 10, map: 11, lamp: 12, pickup: 13, build: 14, rotate: 15 };
export const PAD_ORDER = ['primary', 'action2', 'jump', 'crouch', 'interact', 'container', 'toolPrev', 'toolNext', 'sprint', 'map', 'lamp', 'pickup', 'build', 'rotate'];
export const PAD_BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '⮝', '⮟', '⮜', '⮞'];
const PAD_STORE = 'dttc_padkeys';
// button names shown in hints while a controller is in use (Xbox names; PlayStation: ✕ ○ □ △)
export const PAD_FIXED = { forward: 'L-Stick', back: 'L-Stick', left: 'L-Stick', right: 'L-Stick', inventory: 'Back' };
const KEYS_STORE = 'dttc_keys';
// readable name of a key code: KeyE → E, ShiftLeft → Shift, Digit1 → 1 …
export function keyLabel(code, lang = 'de') {
  if (!code) return '–';
  if (lang === 'de' && (code === 'KeyY' || code === 'KeyZ')) return code === 'KeyY' ? 'Z' : 'Y'; // codes name the place of a key on a US keyboard, there Y and Z are the other way round
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return 'Num ' + code.slice(6);
  const de = { Space: 'Leertaste', ShiftLeft: 'Shift', ShiftRight: 'Shift rechts', ControlLeft: 'Strg', ControlRight: 'Strg rechts', AltLeft: 'Alt', Tab: 'Tab', Enter: 'Enter', Backspace: 'Rücktaste', CapsLock: 'Feststell', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '^', Minus: 'ß', Equal: '´', BracketLeft: 'Ü', BracketRight: '+', Semicolon: 'Ö', Quote: 'Ä', Backslash: '#', Comma: ',', Period: '.', Slash: '-', IntlBackslash: '<' };
  const en = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', CapsLock: 'Caps Lock', Backspace: 'Backspace' };
  return (lang === 'en' && en[code]) || de[code] || code;
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.pressed = new Set();
    this._md = false; this.padPrimary = false; this.dx = 0; this.dy = 0; this.wheel = 0;
    this.bind = { ...DEFAULT_BINDINGS };
    try { Object.assign(this.bind, JSON.parse(localStorage.getItem(KEYS_STORE) || '{}')); } catch (e) { /* defaults */ }
    delete this.bind.build; // (0.5.350: there is no key for building any more, the tablet does it; on the controller the button opens the app)
    this.capture = null; // set by the settings menu while waiting for a key
    this.plocked = false; this.padMode = false; this.onLockChange = null;
    this.padDown = new Set(); this.padHit = new Set(); this.lastPadT = 0; this.lastKbT = 0; this.padSprint = false;
    this.padBind = { ...PAD_DEFAULT }; this.settings = null; this.padCapture = null;
    try { Object.assign(this.padBind, JSON.parse(localStorage.getItem(PAD_STORE) || '{}')); } catch (e) { /* defaults */ }
    this.uiNav = null; this.onPad = null; this._pp = {}; this._pt = 0;
    addEventListener('keydown', (e) => {
      if (e.__pad) return; // synthetic key from the controller (only for the menus)
      this.lastKbT = performance.now();
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); const cb = this.capture; this.capture = null; cb(e.code); return; }
      if (e.code === 'Tab' || e.code === 'Space' || (this.locked && Object.values(this.bind).includes(e.code)) || /^F[3-9]$/.test(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });
    canvas.addEventListener('mousedown', (e) => { this.lastKbT = performance.now(); if (e.button === 0) { this.mouseDown = true; this.mouseHit = true; } if (e.button === 2) this.rightHit = true; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseDown = false; });
    addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener('wheel', (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.plocked = document.pointerLockElement === canvas;
      if (this.plocked && this.want === false) { document.exitPointerLock(); return; } // the browser grants it late: a menu is open by now (0.5.313)
      if (!this.plocked) { this._md = false; this.keys.clear(); }
      if (this.plocked || !this.padMode) this.onLockChange && this.onLockChange(this.locked);
    });
    addEventListener('gamepadconnected', (e) => { this.onPad && this.onPad(e.gamepad.id, true); });
    addEventListener('gamepaddisconnected', () => { this.onPad && this.onPad('', false); if (this.padMode) this.unlock(); });
    const loop = (t) => { try { this.poll(t); } catch (e) { /* ignore */ } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  get locked() { return this.plocked || this.padMode; }
  get mouseDown() { return this._md || this.padPrimary; }
  set mouseDown(v) { this._md = v; }
  // true when the controller was used more recently than keyboard/mouse
  padRecent() { return this.lastPadT > this.lastKbT && performance.now() - this.lastPadT < 8000; }
  // Controller (Gamepad API, "standard" layout: Xbox, PlayStation, Switch Pro …). Playing: sticks + buttons are turned into actions; menus: D-pad/stick move the focus.
  poll(t) {
    const gps = (navigator.getGamepads && navigator.getGamepads()) || [];
    let gp = null; for (const g of gps) if (g && g.connected) { gp = g; break; }
    if (!gp) { this.padDown.clear(); this.padPrimary = false; return; }
    const dt = Math.min(0.05, Math.max(0, ((t || 0) - (this._pt || t || 0)) / 1000)); this._pt = t;
    const v = (i) => (gp.buttons[i] ? gp.buttons[i].value : 0), b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed) || v(i) > 0.4;
    const pp = this._pp, edge = (i) => { const on = b(i), was = !!pp[i]; pp[i] = on; return on && !was; };
    const D = Math.min(0.5, Math.max(0.05, (this.settings && this.settings.padDead) || 0.18)), dz = (x) => (Math.abs(x) < D ? 0 : Math.sign(x) * (Math.abs(x) - D) / (1 - D));
    const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
    const edges = {}; for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) edges[i] = edge(i);
    // 'controller in use' only for real input: a button, or a stick pushed far (a slightly drifting stick must not switch keyboard players to controller mode)
    if (Object.values(edges).some(Boolean) || [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15].some(b) || Math.hypot(gp.axes[0] || 0, gp.axes[1] || 0) > 0.55 || Math.hypot(gp.axes[2] || 0, gp.axes[3] || 0) > 0.55) this.lastPadT = performance.now();
    if (this.padCapture) { // settings: waiting for the button to bind
      for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) if (edges[i]) { const cb = this.padCapture; this.padCapture = null; cb(i === 8 || i === 9 ? null : i); break; }
      return;
    }
    if (!this.padMode) {
      // menus / click-to-play: drive the interface
      this.padDown.clear(); this.padPrimary = false; this.padSprint = false;
      if (!this.uiNav) return;
      const dir = (edges[12] ? 'up' : edges[13] ? 'down' : edges[14] ? 'left' : edges[15] ? 'right' : null);
      this._navT = (this._navT || 0) - dt; let sd = null;
      if (Math.abs(lx) > 0.5 || Math.abs(ly) > 0.5) { sd = Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 'right' : 'left') : (ly > 0 ? 'down' : 'up'); } else this._navT = 0;
      let d = dir; if (!d && sd && this._navT <= 0) { d = sd; this._navT = this._navFirst ? 0.14 : 0.35; this._navFirst = true; } if (!sd) this._navFirst = false;
      if (d) this.uiNav(d);
      if (edges[0]) this.uiNav('ok'); if (edges[1]) this.uiNav('back'); if (edges[9]) this.uiNav('start');
      if (edges[4]) this.uiNav('lb'); if (edges[5]) this.uiNav('rb');
      return;
    }
    // --- playing ---
    const PS = (this.settings && this.settings.padSens) || 1;
    this.padMoveF = -ly; this.padMoveR = lx; // analog walk
    this.dx += rx * Math.abs(rx) * 1250 * PS * dt; this.dy += ry * Math.abs(ry) * 1250 * PS * dt;
    const bind = this.padBind, chord = b(8);
    const hold = (act, on) => { if (on) this.padDown.add(act); else this.padDown.delete(act); };
    const hit = (act) => this.padHit.add(act);
    const CH = { 12: 'geologist', 13: 'handbook', 14: 'move', 15: 'view' }; // Back + D-pad
    const live = (act) => { const i = bind[act]; return i !== undefined && !(chord && i >= 12); }; // a D-pad button used as a chord does not trigger its normal action
    const bt = (act) => live(act) && b(bind[act]), ed = (act) => live(act) && edges[bind[act]];
    hold('jump', bt('jump')); if (ed('jump')) hit('jump');
    hold('crouch', bt('crouch')); hold('interact', bt('interact')); if (ed('interact')) hit('interact');
    hold('action2', bt('action2')); if (ed('action2')) { this.rightHit = true; hit('action2'); }
    this.padPrimary = bt('primary'); if (ed('primary')) this.mouseHit = true;
    if (ed('container')) hit('container');
    if (ed('toolPrev')) this.wheel -= 1; if (ed('toolNext')) this.wheel += 1;
    if (ed('sprint')) this.padSprint = !this.padSprint; if (!lx && !ly) this.padSprint = false; hold('sprint', this.padSprint);
    for (const act of ['map', 'lamp', 'pickup', 'build', 'rotate']) if (ed(act)) hit(act);
    if (chord) for (const i of [12, 13, 14, 15]) if (edges[i]) { hit(CH[i]); this._chorded = true; }
    if (edges[8]) this._backT = performance.now(); // Back alone (without a D-pad chord) = overview
    if (!chord && pp.backWas && !this._chorded && performance.now() - (this._backT || 0) < 600) hit('inventory');
    if (!chord) this._chorded = false; pp.backWas = chord;
    if (edges[9]) this.unlock(); // Start = pause menu
  }
  lock() {
    this.want = true;
    if (this.padRecent()) { this.padMode = true; this.padDown.clear(); this.onLockChange && this.onLockChange(true); return; }
    try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
  unlock() {
    this.want = false;
    if (this.padMode) { this.padMode = false; this.padDown.clear(); this.padPrimary = false; this.padSprint = false; if (!this.plocked) this.onLockChange && this.onLockChange(false); }
    if (document.pointerLockElement) document.exitPointerLock();
  }
  down(action) { return this.keys.has(this.bind[action]) || this.padDown.has(action) || (action === 'sprint' && this.keys.has('ShiftRight')); }
  hit(code) { return this.pressed.has(code); }
  key(action) { if (this.padRecent()) { if (PAD_FIXED[action]) return PAD_FIXED[action]; if (this.padBind[action] !== undefined) return PAD_BUTTONS[this.padBind[action]]; } return keyLabel(this.bind[action], this.lang); }
  // change a binding; a key that was used elsewhere is swapped over (no double bindings)
  rebind(action, code) {
    const old = this.bind[action];
    for (const a in this.bind) if (a !== action && this.bind[a] === code) this.bind[a] = old;
    this.bind[action] = code; this.saveBindings();
  }
  // change a controller binding; a button used elsewhere is swapped over
  padRebind(action, i) {
    const old = this.padBind[action];
    for (const a in this.padBind) if (a !== action && this.padBind[a] === i) this.padBind[a] = old;
    this.padBind[action] = i; try { localStorage.setItem(PAD_STORE, JSON.stringify(this.padBind)); } catch (e) { /* ignore */ }
  }
  resetPad() { this.padBind = { ...PAD_DEFAULT }; try { localStorage.setItem(PAD_STORE, JSON.stringify(this.padBind)); } catch (e) { /* ignore */ } }
  resetBindings() { this.bind = { ...DEFAULT_BINDINGS }; this.saveBindings(); }
  saveBindings() { try { localStorage.setItem(KEYS_STORE, JSON.stringify(this.bind)); } catch (e) { /* ignore */ } }
  hitAction(action) { return this.pressed.has(this.bind[action]) || this.padHit.has(action); }
  endFrame() { this.mouseHit = false; this.rightHit = false; this.pressed.clear(); this.padHit.clear(); this.dx = 0; this.dy = 0; this.wheel = 0; }
}
