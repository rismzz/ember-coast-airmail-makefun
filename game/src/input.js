// Keyboard + mouse steering. Held keys become smooth pitch/roll axes;
// one-shot keys (gear, camera, pause…) are queued as actions for main.js.
export function createInput(canvas) {
  const keys = new Set();
  const actions = [];
  const mouse = { down: false, x: 0, y: 0, dx: 0, dy: 0 };

  const ACTION_KEYS = {
    KeyG: 'gear', KeyC: 'camera', KeyP: 'pause', KeyM: 'mute',
    KeyR: 'restart', Escape: 'menu', Space: 'drop', Enter: 'confirm',
    Digit1: 'mission1', Digit2: 'mission2', Digit3: 'mission3', Digit4: 'mission4',
  };

  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat && ACTION_KEYS[e.code]) actions.push(ACTION_KEYS[e.code]);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY;
    actions.push({ type: 'click', x: e.clientX, y: e.clientY });
  });
  addEventListener('pointermove', (e) => {
    if (!mouse.down) return;
    mouse.dx = clampAxis((e.clientX - mouse.x) / 150);
    mouse.dy = clampAxis((e.clientY - mouse.y) / 140);
  });
  addEventListener('pointerup', () => { mouse.down = false; mouse.dx = 0; mouse.dy = 0; });
  canvas.addEventListener('wheel', (e) => {
    actions.push(e.deltaY < 0 ? 'throttleStepUp' : 'throttleStepDown');
  }, { passive: true });

  function clampAxis(v) { return Math.max(-1, Math.min(1, v)); }
  const held = (...codes) => codes.some((c) => keys.has(c));

  return {
    axes() {
      // Flight-stick convention: pull (Down/S) climbs, push (Up/W) descends.
      let pitch = 0, roll = 0;
      if (held('ArrowDown', 'KeyS')) pitch += 1;
      if (held('ArrowUp', 'KeyW')) pitch -= 1;
      if (held('ArrowLeft', 'KeyA')) roll -= 1;
      if (held('ArrowRight', 'KeyD')) roll += 1;
      if (mouse.down) { pitch += mouse.dy; roll += mouse.dx; }
      return {
        pitch: clampAxis(pitch), roll: clampAxis(roll),
        throttleUp: held('ShiftLeft', 'ShiftRight', 'Equal'),
        throttleDown: held('ControlLeft', 'ControlRight', 'Minus'),
        brake: held('KeyB'),
      };
    },
    takeActions() { return actions.splice(0, actions.length); },
  };
}
