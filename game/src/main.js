// TUMBLEWORKS — bootstrap and the game loop. A normal visit runs the
// interactive sandbox; a visit with ?shot=<name> stages one screenshot scene
// and draws a single frame, so the screenshots are renders of this same code.

import { FIELD, STEP } from './config.js';
import { createGame, stepGame } from './world.js';
import { bindInput, createInput, selectTool } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { playSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const game = createGame();
const input = createInput();

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

let lastSnap = false;

if (shotName) {
  // Screenshot mode: stage the scene, draw it once, and stop.
  const staged = stageShot(shotName, game);
  selectTool(input, staged.tool || 'beam');
  render(ctx, game, input.tool, staged.ghost);
  document.title = `TUMBLEWORKS shot ${shotName}`;
} else {
  bindInput(canvas, game, input, (name) => playSound(name));
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(100, now - last);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP * 1000) {
      const snapped = stepGame(game, STEP);
      if (snapped) playSound('snap');
      if (game.starReached && !lastSnap) playSound('star');
      lastSnap = game.starReached;
      accumulator -= STEP * 1000;
    }
    render(ctx, game, input.tool, input.ghost);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Screen-reader status line: the height and the goal, updated once a second.
const status = document.getElementById('status');
setInterval(() => {
  status.textContent = game.starReached
    ? `Star reached at ${game.maxHeightM.toFixed(1)} metres with ${game.partsUsed} parts.`
    : `Highest point ${game.maxHeightM.toFixed(1)} metres. ${game.partsUsed} parts used. Goal: touch the star.`;
}, 1000);
