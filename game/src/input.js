// Keyboard-first controls with optional mouse steering while the pointer is held.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    pitch: 0,
    roll: 0,
    throttleDelta: 0,
    mouseSteer: false,
    mouseX: 0,
    mouseY: 0,
    takePressed(name) {
      if (!pressed.has(name)) return false;
      pressed.delete(name);
      return true;
    },
    refresh() {
      let pitch = 0;
      let roll = 0;
      if (keys.has("ArrowUp")) pitch += 1;
      if (keys.has("ArrowDown")) pitch -= 1;
      if (keys.has("ArrowLeft")) roll -= 1;
      if (keys.has("ArrowRight")) roll += 1;
      if (input.mouseSteer) {
        roll = clamp(input.mouseX * 1.4, -1, 1);
        pitch = clamp(-input.mouseY * 1.2, -1, 1);
      }
      input.pitch = pitch;
      input.roll = roll;
      input.throttleDelta = (keys.has("KeyW") ? 1 : 0) + (keys.has("KeyS") ? -1 : 0);
    },
  };

  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointerdown", (event) => {
    input.mouseSteer = true;
    updateMouse(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (input.mouseSteer) updateMouse(event);
  });
  canvas.addEventListener("pointerup", () => {
    input.mouseSteer = false;
  });
  canvas.addEventListener("pointercancel", () => {
    input.mouseSteer = false;
  });

  function updateMouse(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  }

  return input;
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
