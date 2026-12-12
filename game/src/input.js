// Keyboard and mouse input. Keys report a direction or an action; clicks
// report canvas coordinates (the canvas is a fixed 1280x800 stage scaled by
// CSS, so clicks are un-scaled back into stage space here).
const KEY_DIRECTIONS = {
  ArrowUp: { dx: 0, dy: -1 }, KeyW: { dx: 0, dy: -1 },
  ArrowRight: { dx: 1, dy: 0 }, KeyD: { dx: 1, dy: 0 },
  ArrowDown: { dx: 0, dy: 1 }, KeyS: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 }, KeyA: { dx: -1, dy: 0 },
};

export function attachInput(canvas, handlers) {
  const held = new Set();
  window.addEventListener("keydown", (event) => {
    const dir = KEY_DIRECTIONS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.has(event.code)) handlers.onDirection(dir);
      held.add(event.code);
      return;
    }
    if (event.code === "Enter" || event.code === "Space") {
      event.preventDefault();
      handlers.onConfirm();
    } else if (event.code === "KeyP" || event.code === "Escape") handlers.onPause();
    else if (event.code === "KeyR") handlers.onRestart();
    else if (event.code === "KeyM") handlers.onMute();
  });
  window.addEventListener("keyup", (event) => held.delete(event.code));
  window.addEventListener("blur", () => held.clear());

  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener("pointerdown", (event) => {
    canvas.focus();
    const point = toStage(event);
    handlers.onClick(point.x, point.y);
  });
  return { heldDirections: () => [...held].map((code) => KEY_DIRECTIONS[code]) };
}
