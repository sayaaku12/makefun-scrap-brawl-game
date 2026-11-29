// Keyboard + mouse input. P1 uses WASD + F/G/H, P2 uses arrows + , . /
// (laptop-friendly, no numpad). Edge-triggered presses are consumed once
// per tick by the match loop; holds are read live.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', kick: 'Period', special: 'Slash',
};

export const ACT_CONFIRM = 1;
export const ACT_CANCEL = 2;
export const ACT_MODE1 = 4;
export const ACT_MODE2 = 8;
export const ACT_MODE3 = 16;
export const ACT_MUTE = 32;

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseClicked = false;

  function codeOf(e) { return e.code; }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 1280;
    mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 1280;
    mouseY = ((e.clientY - r.top) / r.height) * 720;
    mouseClicked = true;
    pressed.add('MouseClick');
  });

  function padFor(map) {
    const left = held.has(map.left);
    const right = held.has(map.right);
    const up = held.has(map.up);
    const down = held.has(map.down);
    const jab = pressed.has(map.jab);
    const kick = pressed.has(map.kick);
    const special = pressed.has(map.special);
    return { left, right, up, down, jab, kick, special };
  }

  return {
    pad1() { return padFor(P1_KEYS); },
    pad2() { return padFor(P2_KEYS); },
    // Global menu actions, edge-triggered.
    takeActions() {
      let a = 0;
      if (pressed.has('Enter') || pressed.has('Space') || pressed.has('MouseClick')) a |= ACT_CONFIRM;
      if (pressed.has('Escape')) a |= ACT_CANCEL;
      if (pressed.has('Digit1')) a |= ACT_MODE1;
      if (pressed.has('Digit2')) a |= ACT_MODE2;
      if (pressed.has('Digit3')) a |= ACT_MODE3;
      if (pressed.has('KeyM')) a |= ACT_MUTE;
      return a;
    },
    mouse() { return { x: mouseX, y: mouseY, clicked: mouseClicked }; },
    endFrame() { pressed.clear(); mouseClicked = false; },
  };
}
