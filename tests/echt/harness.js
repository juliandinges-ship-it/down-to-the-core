// Test-Geschirr: Bildschleife von Hand, Zeichnen nur auf Wunsch, Zeiger-Sperre nachgestellt
(function(){
  const E = BABYLON.Engine.prototype;
  E.runRenderLoop = function(cb){ window.__loopCb = cb; window.__engine = this; };
  E.stopRenderLoop = function(){ };
  E.getDeltaTime = function(){ return window.__dtms || 33.333; };
  const R = BABYLON.Scene.prototype.render;
  window.__draw = false;
  BABYLON.Scene.prototype.render = function(...a){ if (window.__draw) return R.apply(this, a); };
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', { get(){ return locked; }, configurable: true });
  HTMLCanvasElement.prototype.requestPointerLock = function(){ locked = this; document.dispatchEvent(new Event('pointerlockchange')); return Promise.resolve(); };
  document.exitPointerLock = function(){ if (!locked) return; locked = null; document.dispatchEvent(new Event('pointerlockchange')); };
  window.confirm = () => true;
  const T = window.T = {
    t: 0, toasts: [],
    frame(n = 1, ms = 33.333){ window.__dtms = ms; for (let i = 0; i < n; i++) { window.__loopCb(); T.t += Math.min(50, ms) / 1000; if (T.each) T.each(); } },
    sec(s, ms = 33.333){ T.frame(Math.round(s * 1000 / ms), ms); },
    key(code, down = true){ window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true })); },
    tap(code, hold = 1){ T.key(code, true); T.frame(hold); T.key(code, false); T.frame(1); },
    mouse(down = true, button = 0){ const c = document.getElementById('c'); if (down) c.dispatchEvent(new MouseEvent('mousedown', { button, bubbles: true })); else window.dispatchEvent(new MouseEvent('mouseup', { button, bubbles: true })); },
    click(button = 0){ T.mouse(true, button); T.frame(1); T.mouse(false, button); T.frame(1); },
    wheel(d){ window.dispatchEvent(new WheelEvent('wheel', { deltaY: d })); T.frame(1); },
    look(yaw, pitch){ const c = window.__dttc.camera; if (yaw !== undefined && yaw !== null) c.yaw = yaw; if (pitch !== undefined && pitch !== null) c.pitch = Math.max(-1.35, Math.min(1.45, pitch)); },
    lookAt(x, y, z){ const d = window.__dttc, ex = d.ctrl.x, ez = d.ctrl.z, ey = d.ctrl.y + (d.ctrl.crouch ? 1.05 : 1.62); T.look(Math.atan2(x - ex, z - ez), Math.atan2(ey - y, Math.hypot(x - ex, z - ez))); },
    // geht mit W zu einem Punkt; Sekunden, -1 wenn nicht erreicht
    walk(x, z, o = {}){ const d = window.__dttc, t0 = T.t, max = o.max || 60, near = o.near || 0.4; T.key('KeyW', true); if (o.run) T.key('ShiftLeft', true); let ok = false, best = 1e9, bt = T.t;
      while (T.t - t0 < max) { const dx = x - d.ctrl.x, dz = z - d.ctrl.z, D = Math.hypot(dx, dz); if (D < near) { ok = true; break; } if (D < best - 0.05) { best = D; bt = T.t; } else if (T.t - bt > (o.stuck || 3)) break; d.camera.yaw = Math.atan2(dx, dz); if (!d.input.locked) break; T.frame(1); }
      T.key('KeyW', false); if (o.run) T.key('ShiftLeft', false); T.frame(1); return ok ? T.t - t0 : -1; },
    prompt(){ const e = document.querySelector('#prompt'); return e && !e.classList.contains('hidden') ? e.innerText.replace(/\s+/g, ' ').trim() : ''; },
    goal(){ const e = document.querySelector('#tutorial'); return e && !e.classList.contains('hidden') ? e.innerText : ''; },
    card(){ const e = document.querySelector('#infocard'); return e && !e.classList.contains('hidden') ? e.innerText.replace(/\s+/g, ' ').trim() : ''; },
    hud(){ const g = (s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }; return { geld: g('.money'), uhr: g('.clock'), tiefe: g('.depth'), werkzeug: g('.toolcard'), ziel: T.goal(), prompt: T.prompt(), target: g('#target'), bau: g('#buildbar'), toasts: g('#toasts'), stop: g('#stopline') }; },
    pos(){ const c = window.__dttc.ctrl; return [c.x, c.y, c.z].map((v) => Math.round(v * 100) / 100); },
    shot(){ window.__draw = true; try { window.__loopCb(); window.__loopCb(); } finally { window.__draw = false; } },
  };
})();
