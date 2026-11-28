// TUMBLEWORKS — game state on top of the physics world: the goal star,
// the height score, the parts budget, and the scripted scenes the demo
// button and the screenshot staging use to build towers for you.

import { FIELD, GROUND_Y, STEP, seededRandom } from './config.js';
import { createPhysics, stepPhysics, detonate } from './physics.js';
import { makeBall, makeBalloon, makeBeam, makeBox, makeBomb, makeRope, makeWheel, removePart } from './parts.js';

export const STAR = { x: FIELD.width / 2, y: 96, radius: 42 };
export const BUDGET = 40;

export function createGame() {
  const world = createPhysics();
  world.parts = [];
  return {
    world,
    screen: 'title', // 'title' | 'play' | 'won'
    partsUsed: 0,
    maxHeightM: 0,
    starReached: false,
    starTimer: 0,
    bombs: [],
    message: '',
    messageTimer: 0,
    shake: 0,
  };
}

/** Parts that count as structure for the height score and the star check. */
const STRUCTURAL = new Set(['beam', 'box', 'wheel', 'anchor']);

/** Height in metres of the highest structural point (ground is 0 m, 20 px = 1 m).
 * Balls, balloons and ropes do not count: a dropped ball is not a tower. */
export function currentHeightM(game) {
  let top = GROUND_Y;
  for (const part of game.world.parts || []) {
    if (!STRUCTURAL.has(part.type)) continue;
    for (const p of part.points) {
      if (!p.fixed) top = Math.min(top, p.y);
    }
  }
  return Math.max(0, (GROUND_Y - top) / 20);
}

function say(game, message) {
  game.message = message;
  game.messageTimer = 180;
}

export function countParts(game) {
  return (game.world.parts || []).length;
}

/** Build one storey of a tower: two crates with a beam roof. Returns its top y. */
function towerStorey(world, cx, baseY, width, rng) {
  const jitter = () => (rng() - 0.5) * 6;
  makeBox(world, cx - width / 2 + jitter(), baseY - 28, 56);
  makeBox(world, cx + width / 2 + jitter(), baseY - 28, 56);
  makeBeam(world, cx - width / 2, baseY - 56, cx + width / 2, baseY - 56);
  return baseY - 56;
}

/** A tall, slightly wobbly tower of crates and beams, for demos and collapse shots. */
export function buildDemoTower(game, storeys = 6, seed = 7) {
  const rng = seededRandom(seed);
  let y = GROUND_Y;
  for (let i = 0; i < storeys; i += 1) {
    y = towerStorey(game.world, FIELD.width / 2 + (rng() - 0.5) * 10, y, 150 - i * 8, rng);
  }
  makeBall(game.world, FIELD.width / 2 - 120, GROUND_Y - 200, 15);
  makeWheel(game.world, FIELD.width / 2 + 150, GROUND_Y - 120, 28);
  makeBalloon(game.world, FIELD.width / 2 + 210, GROUND_Y - 260);
  say(game, `Demo tower: ${storeys} storeys. Knock it down!`);
}

/** A half-built tower with balls rolling in, for the cover shot. */
export function buildHalfTower(game, seed = 3) {
  const rng = seededRandom(seed);
  let y = GROUND_Y;
  for (let i = 0; i < 3; i += 1) {
    y = towerStorey(game.world, FIELD.width / 2, y, 160 - i * 10, rng);
  }
  makeBeam(game.world, FIELD.width / 2 - 90, y - 10, FIELD.width / 2 + 40, y - 70);
  makeBall(game.world, FIELD.width / 2 - 200, GROUND_Y - 320, 16);
  makeBall(game.world, FIELD.width / 2 + 190, GROUND_Y - 260, 14);
  makeWheel(game.world, FIELD.width / 2 + 260, GROUND_Y - 90, 30);
  makeRope(game.world, FIELD.width / 2 - 260, 420, FIELD.width / 2 - 200, 540);
  say(game, 'Build a tower tall enough to touch the star!');
}

/** A tower that already touches the star, for the result shot. */
export function buildStarTower(game, seed = 11) {
  const rng = seededRandom(seed);
  let y = GROUND_Y;
  while (y > STAR.y + 30) {
    y = towerStorey(game.world, FIELD.width / 2, y, 170, rng);
  }
  makeBalloon(game.world, FIELD.width / 2 - 200, GROUND_Y - 300);
  makeBalloon(game.world, FIELD.width / 2 + 200, GROUND_Y - 300);
  game.starReached = true;
  say(game, 'STAR REACHED!');
}

/** Step the game forward: physics, fuses, the star check, the score. */
export function stepGame(game, dt = STEP) {
  const world = game.world;
  const snapped = stepPhysics(world, dt);
  if (snapped) game.shake = 6;
  if (game.shake > 0) game.shake -= 1;
  if (game.messageTimer > 0) game.messageTimer -= 1;

  // Bomb fuses tick down, then blow.
  for (const part of [...(world.parts || [])]) {
    if (part.type !== 'bomb') continue;
    part.fuse -= 1;
    if (part.fuse <= 0) {
      const p = part.points[0];
      detonate(world, p.x, p.y, 170, 26);
      removePart(world, part);
      game.shake = 14;
    }
  }

  // The star: any structural point inside it wins the round. Balls and
  // balloons do not count — a balloon drifting up is not a tower.
  if (!game.starReached) {
    for (const part of world.parts || []) {
      if (!STRUCTURAL.has(part.type)) continue;
      for (const p of part.points) {
        if (p.fixed) continue;
        if (Math.hypot(p.x - STAR.x, p.y - STAR.y) < STAR.radius) {
          game.starReached = true;
          game.starTimer = 240;
          game.screen = 'won';
          say(game, 'STAR REACHED!');
          break;
        }
      }
      if (game.starReached) break;
    }
  } else if (game.starTimer > 0) {
    game.starTimer -= 1;
  }

  const height = currentHeightM(game);
  if (height > game.maxHeightM) game.maxHeightM = height;
  game.partsUsed = countParts(game);
}

export function clearWorld(game) {
  const fresh = createGame();
  game.world = fresh.world;
  game.partsUsed = 0;
  game.maxHeightM = 0;
  game.starReached = false;
  game.starTimer = 0;
  game.screen = 'play';
  say(game, 'Sandbox cleared — build something new!');
}

export { makeBomb };
