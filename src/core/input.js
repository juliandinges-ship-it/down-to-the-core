// Keyboard + mouse with pointer lock. Every action has a binding that can be changed in the menu.
export const DEFAULT_BINDINGS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', jump: 'Space', crouch: 'KeyC',
  interact: 'KeyE', action2: 'KeyQ', container: 'KeyG', lamp: 'KeyF', build: 'KeyB', rotate: 'KeyR', pickup: 'KeyX',
  inventory: 'Tab', map: 'KeyM', geologist: 'KeyV', move: 'KeyT', handbook: 'KeyH', view: 'KeyP', fps: 'F3',
};
// order + groups for the settings menu (fps stays on F3)
export const BINDING_ORDER = ['forward', 'back', 'left', 'right', 'sprint', 'jump', 'crouch', 'interact', 'action2', 'container', 'lamp', 'build', 'rotate', 'pickup', 'move', 'inventory', 'map', 'geologist', 'handbook', 'view'];
const KEYS_STORE = 'dttc_keys';
// readable name of a key code: KeyE → E, ShiftLeft → Shift, Digit1 → 1 …
export function keyLabel(code, lang = 'de') {
  if (!code) return '–';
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
    this.mouseDown = false; this.dx = 0; this.dy = 0; this.wheel = 0;
    this.bind = { ...DEFAULT_BINDINGS };
    try { Object.assign(this.bind, JSON.parse(localStorage.getItem(KEYS_STORE) || '{}')); } catch (e) { /* defaults */ }
    this.capture = null; // set by the settings menu while waiting for a key
    this.locked = false; this.onLockChange = null; this.blockGame = false;
    addEventListener('keydown', (e) => {
      if (this.capture) { e.preventDefault(); e.stopImmediatePropagation(); const cb = this.capture; this.capture = null; cb(e.code); return; }
      if (e.code === 'Tab' || e.code === 'Space' || (this.locked && Object.values(this.bind).includes(e.code)) || /^F[3-9]$/.test(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });
    canvas.addEventListener('mousedown', (e) => { if (e.button === 0) { this.mouseDown = true; this.mouseHit = true; } if (e.button === 2) this.rightHit = true; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseDown = false; });
    addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener('wheel', (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) { this.mouseDown = false; this.keys.clear(); }
      this.onLockChange && this.onLockChange(this.locked);
    });
  }
  lock() { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  down(action) { return this.keys.has(this.bind[action]) || (action === 'sprint' && this.keys.has('ShiftRight')); }
  hit(code) { return this.pressed.has(code); }
  key(action) { return keyLabel(this.bind[action], this.lang); }
  // change a binding; a key that was used elsewhere is swapped over (no double bindings)
  rebind(action, code) {
    const old = this.bind[action];
    for (const a in this.bind) if (a !== action && this.bind[a] === code) this.bind[a] = old;
    this.bind[action] = code; this.saveBindings();
  }
  resetBindings() { this.bind = { ...DEFAULT_BINDINGS }; this.saveBindings(); }
  saveBindings() { try { localStorage.setItem(KEYS_STORE, JSON.stringify(this.bind)); } catch (e) { /* ignore */ } }
  hitAction(action) { return this.pressed.has(this.bind[action]); }
  endFrame() { this.mouseHit = false; this.rightHit = false; this.pressed.clear(); this.dx = 0; this.dy = 0; this.wheel = 0; }
}
