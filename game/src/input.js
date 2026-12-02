// Starlight Salvage — keyboard and mouse input. Movement answers in the
// same frame: keys set a direction vector, the mouse steers toward the
// cursor, Space / click dashes, P pauses, R restarts, M mutes.
export function createInput(canvas) {
  const keys = new Set();
  let mouseX = null;
  let mouseY = null;
  let mouseDown = false;
  const pressed = new Set();

  function keyName(event) {
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    const name = keyName(event);
    if (!event.repeat) pressed.add(name);
    keys.add(name);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => { keys.clear(); mouseDown = false; });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
    mouseY = ((event.clientY - rect.top) / rect.height) * 600;
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    pressed.add('click');
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 960;
    mouseY = ((event.clientY - rect.top) / rect.height) * 600;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('arrowleft') || keys.has('a')) x -= 1;
      if (keys.has('arrowright') || keys.has('d')) x += 1;
      if (keys.has('arrowup') || keys.has('w')) y -= 1;
      if (keys.has('arrowdown') || keys.has('s')) y += 1;
      return { x, y };
    },
    mouseTarget() {
      if (mouseX === null) return null;
      return { x: mouseX, y: mouseY };
    },
    mouseSteering() { return mouseDown; },
    wasPressed(name) { return pressed.has(name); },
    consumePresses() { pressed.clear(); },
    dashPressed() { return pressed.has(' ') || pressed.has('click'); },
  };
}
