// Keyboard + mouse with pointer lock. Bindings are data so they can be remapped later.
export const DEFAULT_BINDINGS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', jump: 'Space', crouch: 'KeyC',
  interact: 'KeyE', inventory: 'Tab', fps: 'F3',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.pressed = new Set();
    this.mouseDown = false; this.dx = 0; this.dy = 0; this.wheel = 0;
    this.bind = { ...DEFAULT_BINDINGS };
    this.locked = false; this.onLockChange = null; this.blockGame = false;
    addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code === 'KeyF' && this.locked || /^F[3-9]$/.test(e.code)) e.preventDefault();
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
  hitAction(action) { return this.pressed.has(this.bind[action]); }
  endFrame() { this.mouseHit = false; this.rightHit = false; this.pressed.clear(); this.dx = 0; this.dy = 0; this.wheel = 0; }
}
