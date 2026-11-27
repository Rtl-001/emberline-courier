import { createAudio } from "./audio.js";
import { createFlight, presetForShot, restartFlight, stepFlight } from "./flight.js";
import { createInput } from "./input.js";
import { drawScene } from "./render.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const state = createFlight();
const input = createInput(canvas);
const audio = createAudio();
const ui = { paused: false, help: false, muted: false };

const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) presetForShot(state, shot);

let lastTime = performance.now();
let lastRingsHit = state.ringsHit;
let lastMode = state.mode;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  input.refresh();
  if (input.takePressed("KeyP")) ui.paused = !ui.paused;
  if (input.takePressed("KeyH")) ui.help = !ui.help;
  if (input.takePressed("KeyR")) {
    restartFlight(state);
    ui.paused = false;
    ui.help = false;
    lastRingsHit = 0;
    lastMode = state.mode;
  }
  if (input.takePressed("KeyM")) ui.muted = audio.toggleMute();
  if (input.takePressed("Space")) audio.unlock();

  if (!ui.paused && !ui.help) stepFlight(state, input, dt);
  if (state.ringsHit > lastRingsHit) audio.chime();
  if (state.mode !== lastMode && state.mode !== "flying") audio.thud();
  lastRingsHit = state.ringsHit;
  lastMode = state.mode;
  audio.setEngine(state.throttle, state.speed);

  drawScene(ctx, state, ui);
  requestAnimationFrame(frame);
}

canvas.addEventListener("pointerdown", () => audio.unlock());
window.addEventListener("keydown", () => audio.unlock(), { once: true });
drawScene(ctx, state, ui);
requestAnimationFrame(frame);
