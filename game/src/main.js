// ROOTBOUND HOLLOW — bootstrap and game loop. Builds the state, applies a
// ?shot= scene when one is asked for, wires input, and renders every frame.

import { VIEW_H, VIEW_W, freshState } from './state.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { tick, restartGame } from './sim.js';
import { applyShot } from './shots.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');
let state = freshState(seed);
applyShot(state, params);
window.__rootbound = state;

let last = performance.now();
let elapsed = 0;

let detach = attachInput(canvas, state, restart);

function restart() {
  detach();
  state = restartGame(seed);
  state.screen = 'play'; // instant restart: straight into a fresh game
  window.__rootbound = state;
  detach = attachInput(canvas, state, restart);
  sfx.click();
}
canvas.addEventListener('pointerdown', unlockAudio, { once: true });

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;
  tick(state, dt);
  for (const f of state.flashes) f.t += dt;
  state.flashes = state.flashes.filter((f) => f.t < 1.2);
  for (const fx of state.waterFx) fx.t += dt;
  state.waterFx = state.waterFx.filter((fx) => fx.t < 0.5);
  render(ctx, state, elapsed);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
