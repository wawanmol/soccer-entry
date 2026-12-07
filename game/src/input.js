// Sawah Strikers — keyboard + mouse input.
// One job: turn raw DOM events into one clean state object the game reads.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0, moveY: 0,          // -1..1 movement intent
    sprint: false,
    passPressed: false,          // edge-triggered, consumed by the game loop
    shootPressed: false,         // edge-triggered, consumed by the game loop
    shootAimY: null,             // mouse click y mapped to a goal-mouth target
    clickX: 0, clickY: 0,        // last click position (canvas coords)
    clicked: false,              // edge-triggered click
    anyKeyPressed: false,        // edge-triggered, for title / full-time screens
    muted: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };

  function updateMove() {
    const left = keys.has('left') ? 1 : 0, right = keys.has('right') ? 1 : 0;
    const up = keys.has('up') ? 1 : 0, down = keys.has('down') ? 1 : 0;
    state.moveX = right - left;
    state.moveY = down - up;
    if (state.moveX !== 0 && state.moveY !== 0) {
      state.moveX *= Math.SQRT1_2; state.moveY *= Math.SQRT1_2;
    }
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    state.anyKeyPressed = true;
    const dir = KEYMAP[e.code];
    if (dir) { keys.add(dir); updateMove(); return; }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { keys.add(e.code); updateMove(); return; }
    if (e.code === 'Space' || e.code === 'KeyJ') state.passPressed = true;
    if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'KeyL') state.shootPressed = true;
    if (e.code === 'KeyM') state.muted = !state.muted;
    if (e.code === 'Enter' || e.code === 'KeyR') state.anyKeyPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) { keys.delete(dir); updateMove(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { keys.delete(e.code); updateMove(); }
  });
  window.addEventListener('blur', () => { keys.clear(); updateMove(); });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
    state.clickX = (e.clientX - rect.left) * sx;
    state.clickY = (e.clientY - rect.top) * sy;
    state.clicked = true;
    state.anyKeyPressed = true;
    // A click during play is a shot: the click height picks the goal-mouth target.
    state.shootPressed = true;
    state.shootAimY = state.clickY;
  });

  // The game loop calls this after reading the edges so a press fires exactly once.
  state.consumeEdges = () => {
    state.passPressed = false;
    state.shootPressed = false;
    state.shootAimY = null;
    state.clicked = false;
    state.anyKeyPressed = false;
  };

  return state;
}
