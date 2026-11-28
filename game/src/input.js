// TUMBLEWORKS — mouse and keyboard: the toolbar, drag-to-place building,
// grabbing parts, erasing, and the shortcut keys. Placement is capped by the
// parts budget, and a part that would overlap the toolbar is refused.

import { FIELD, GROUND_Y, TOOL_DEFS } from './config.js';
import { buildDemoTower, clearWorld, countParts, BUDGET } from './world.js';
import { makeAnchor, makeBall, makeBalloon, makeBeam, makeBomb, makeBox, makeRope, makeWheel, partAt, removePart } from './parts.js';
import { toolbarHit } from './render.js';

export function createInput() {
  return {
    tool: 'beam',
    mouse: { x: 0, y: 0, down: false },
    dragStart: null,
    dragPoint: null,
    ghost: null,
  };
}

export function selectTool(input, toolId) {
  if (TOOL_DEFS.some((t) => t.id === toolId)) {
    input.tool = toolId;
    input.dragStart = null;
    input.ghost = null;
  }
}

function overBudget(game) {
  return countParts(game) >= BUDGET;
}

function placeAt(game, tool, x1, y1, x2, y2) {
  const world = game.world;
  const dx = x2 - x1;
  const dy = y2 - y1;
  switch (tool) {
    case 'beam': {
      if (Math.hypot(dx, dy) < 24) return false;
      makeBeam(world, x1, y1, x2, y2);
      break;
    }
    case 'box': {
      const size = Math.max(34, Math.min(110, Math.hypot(dx, dy)));
      makeBox(world, (x1 + x2) / 2, (y1 + y2) / 2, size);
      break;
    }
    case 'rope': {
      if (Math.hypot(dx, dy) < 30) return false;
      makeRope(world, x1, y1, x2, y2);
      break;
    }
    case 'ball':
      makeBall(world, x1, y1);
      break;
    case 'wheel':
      makeWheel(world, x1, y1);
      break;
    case 'balloon':
      makeBalloon(world, x1, y1);
      break;
    case 'anchor':
      makeAnchor(world, x1, y1);
      break;
    case 'bomb':
      makeBomb(world, x1, y1);
      break;
    default:
      return false;
  }
  game.partsUsed = countParts(game);
  return true;
}

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (FIELD.width / rect.width),
    y: (event.clientY - rect.top) * (FIELD.height / rect.height),
  };
}

/** Wire the canvas and the keyboard up. `onSound(name)` plays a UI sound. */
export function bindInput(canvas, game, input, onSound) {
  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(canvas, event);
    input.mouse = { ...pos, down: true };
    if (game.screen === 'title') {
      game.screen = 'play';
      return;
    }
    const toolIndex = toolbarHit(pos.x, pos.y);
    if (toolIndex >= 0) {
      selectTool(input, TOOL_DEFS[toolIndex].id);
      onSound('click');
      return;
    }
    if (pos.y < 84 || pos.y > GROUND_Y - 4) return; // keep the toolbar and the dirt clear
    if (input.tool === 'grab') {
      const part = partAt(game.world, pos.x, pos.y, 30);
      if (part) input.dragPoint = part.points[0];
      return;
    }
    if (input.tool === 'erase') {
      const part = partAt(game.world, pos.x, pos.y, 30);
      if (part) {
        removePart(game.world, part);
        game.partsUsed = countParts(game);
        onSound('erase');
      }
      return;
    }
    input.dragStart = pos;
    if (['ball', 'wheel', 'balloon', 'anchor', 'bomb'].includes(input.tool)) {
      if (overBudget(game)) return;
      placeAt(game, input.tool, pos.x, pos.y, pos.x, pos.y);
      onSound('place');
      input.dragStart = null;
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(canvas, event);
    input.mouse = { ...input.mouse, ...pos };
    if (input.dragPoint) {
      input.dragPoint.x = pos.x;
      input.dragPoint.y = pos.y;
      input.dragPoint.px = pos.x;
      input.dragPoint.py = pos.y;
      return;
    }
    if (input.dragStart && ['beam', 'box', 'rope'].includes(input.tool)) {
      input.ghost = { x1: input.dragStart.x, y1: input.dragStart.y, x2: pos.x, y2: pos.y };
    }
  });

  const endDrag = () => {
    if (input.dragPoint) {
      input.dragPoint = null;
      input.mouse.down = false;
      return;
    }
    if (input.dragStart && ['beam', 'box', 'rope'].includes(input.tool)) {
      if (!overBudget(game)) {
        placeAt(game, input.tool, input.dragStart.x, input.dragStart.y, input.mouse.x, input.mouse.y);
        onSound('place');
      }
    }
    input.dragStart = null;
    input.ghost = null;
    input.mouse.down = false;
  };
  canvas.addEventListener('mouseup', endDrag);
  canvas.addEventListener('mouseleave', () => {
    input.dragPoint = null;
    input.dragStart = null;
    input.ghost = null;
    input.mouse.down = false;
  });

  window.addEventListener('keydown', (event) => {
    const tool = TOOL_DEFS.find((t) => t.key === event.key);
    if (tool) {
      selectTool(input, tool.id);
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      game.world.paused = !game.world.paused;
    } else if (event.key === 'c' || event.key === 'C') {
      clearWorld(game);
    } else if (event.key === 'd' || event.key === 'D') {
      buildDemoTower(game);
      game.screen = 'play';
    } else if (event.key === 'r' || event.key === 'R') {
      clearWorld(game);
      game.screen = 'play';
    }
  });
}
