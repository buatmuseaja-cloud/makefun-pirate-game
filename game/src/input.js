// Saltwind — a pirate game. Keyboard and mouse input, one object.
// Keys: Left/Right or A/D helm, Up/Down or W/S sail, Space fire, R restart,
// Enter start, P pause, M toggle the cannon arc. Click the sea to sail to it.
export function createInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    fire: false, firePressed: false,
    restart: false, start: false, pause: false, arcToggle: false,
    click: null, // {x, y} in canvas pixels, consumed by the game
  };
  const keys = {};
  const down = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys[e.key] = true;
    sync();
    if (e.key === ' ') input.firePressed = true;
    if (e.key === 'r' || e.key === 'R') input.restart = true;
    if (e.key === 'Enter') input.start = true;
    if (e.key === 'p' || e.key === 'P') input.pause = true;
    if (e.key === 'm' || e.key === 'M') input.arcToggle = true;
  };
  const up = (e) => {
    keys[e.key] = false;
    sync();
  };
  function sync() {
    input.left = !!(keys.ArrowLeft || keys.a || keys.A);
    input.right = !!(keys.ArrowRight || keys.d || keys.D);
    input.up = !!(keys.ArrowUp || keys.w || keys.W);
    input.down = !!(keys.ArrowDown || keys.s || keys.S);
    input.fire = !!keys[' '];
  }
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  });
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  // Edge-triggered flags are consumed once per frame by the game.
  input.consumeEdges = function consumeEdges() {
    const edges = {
      firePressed: input.firePressed,
      restart: input.restart,
      start: input.start,
      pause: input.pause,
      arcToggle: input.arcToggle,
      click: input.click,
    };
    input.firePressed = false;
    input.restart = false;
    input.start = false;
    input.pause = false;
    input.arcToggle = false;
    input.click = null;
    return edges;
  };
  return input;
}
