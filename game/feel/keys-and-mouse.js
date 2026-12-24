// Keyboard and mouse, turned into wishes: which way to go, how fast, and what the hands should do.

const MOVES = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

export function listen(element) {
  const held = new Set();
  const pressed = [];
  const look = { dx: 0, dy: 0, wheel: 0 };
  addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.push(event.code);
    if (/^(Arrow|Space|Tab)/.test(event.code)) event.preventDefault();
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => held.clear());
  let dragging = false;
  element.addEventListener('mousedown', () => {
    dragging = true;
    if (document.pointerLockElement !== element) element.requestPointerLock?.()?.catch?.(() => {});
  });
  addEventListener('mouseup', () => (dragging = false));
  addEventListener('mousemove', (event) => {
    if (document.pointerLockElement !== element && !dragging) return;
    look.dx += event.movementX;
    look.dy += event.movementY;
  });
  element.addEventListener('wheel', (event) => {
    look.wheel += Math.sign(event.deltaY);
    event.preventDefault();
  }, { passive: false });

  return {
    held: (code) => held.has(code),
    /** Everything that happened since the last look, once. */
    take() {
      const seen = { pressed: pressed.splice(0), dx: look.dx, dy: look.dy, wheel: look.wheel };
      look.dx = look.dy = look.wheel = 0;
      return seen;
    },
    /** The direction asked for, turned to match the camera. */
    wish(looking) {
      let [side, on] = [0, 0];
      for (const [code, [dx, dy]] of Object.entries(MOVES)) {
        if (!held.has(code)) continue;
        side += dx;
        on += dy;
      }
      const size = Math.hypot(side, on);
      if (size === 0) return { x: 0, z: 0 };
      return { x: (looking.x * on - looking.z * side) / size, z: (looking.z * on + looking.x * side) / size };
    },
  };
}
