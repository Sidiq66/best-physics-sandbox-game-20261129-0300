// TUMBLEWORKS — the screenshot scenes behind ?shot=build|collapse|toolbar|result.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, so the frame is what a short session of the game really looks like
// and the same scene always stages the same way.

import { FIELD, GROUND_Y, STEP } from './config.js';
import { detonate } from './physics.js';
import { makeBeam, makeBox } from './parts.js';
import { buildDemoTower, buildHalfTower, buildStarTower, countParts, stepGame } from './world.js';

/**
 * Stage the named scene on `game` and return what the renderer needs beyond
 * the world: the screen to draw and a placement ghost to preview (or null).
 */
export function stageShot(name, game) {
  if (name === 'collapse') {
    buildDemoTower(game, 6, 7);
    game.screen = 'play';
    // Blow the base out from under the tower, then let it fall for 0.5 seconds.
    detonate(game.world, FIELD.width / 2, GROUND_Y - 30, 190, 30);
    for (let i = 0; i < 30; i += 1) stepGame(game, STEP);
    return { screen: 'play', ghost: null, tool: 'bomb' };
  }
  if (name === 'toolbar') {
    makeBox(game.world, FIELD.width / 2 - 60, GROUND_Y - 28, 56);
    makeBox(game.world, FIELD.width / 2 + 60, GROUND_Y - 28, 56);
    makeBeam(game.world, FIELD.width / 2 - 60, GROUND_Y - 56, FIELD.width / 2 + 60, GROUND_Y - 56);
    game.screen = 'play';
    game.partsUsed = countParts(game);
    // A beam being dragged into place: the ghost preview the player sees.
    return {
      screen: 'play',
      ghost: { x1: FIELD.width / 2 - 60, y1: GROUND_Y - 112, x2: FIELD.width / 2 + 120, y2: GROUND_Y - 190 },
      tool: 'beam',
    };
  }
  if (name === 'result') {
    buildStarTower(game, 11);
    game.screen = 'won';
    for (let i = 0; i < 30; i += 1) stepGame(game, STEP);
    return { screen: 'won', ghost: null, tool: 'beam' };
  }
  // Default: the cover — a half-built tower with balls and a wheel in motion.
  buildHalfTower(game, 3);
  game.screen = 'play';
  for (let i = 0; i < 240; i += 1) stepGame(game, STEP);
  // The build message's timer ran out during the staging steps: show it again.
  game.message = 'Build a tower tall enough to touch the star!';
  game.messageTimer = 600;
  return { screen: 'play', ghost: null, tool: 'beam' };
}
