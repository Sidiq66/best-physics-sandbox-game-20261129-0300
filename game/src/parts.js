// TUMBLEWORKS — part factories. Each tool in the toolbar builds one of these
// out of physics points and sticks. A part remembers its points and sticks so
// the eraser and the bomb can take the whole part out at once.

import { MATERIALS } from './config.js';
import { Point, Stick, addPoint, addStick, removePoint } from './physics.js';

function registerPart(world, part) {
  // A welded point already lives in the world: add only the new ones.
  for (const p of part.points) {
    if (!world.points.includes(p)) addPoint(world, p);
  }
  for (const s of part.sticks) addStick(world, s);
  world.parts = world.parts || [];
  world.parts.push(part);
  return part;
}

/**
 * The nearest existing point within `radius` of (x, y), skipping every point
 * in `exclude` — used to weld a new part onto the structure it touches, so a
 * beam laid on two crates joins them instead of balancing loose on top.
 */
export function findNearbyPoint(world, x, y, radius, exclude = new Set()) {
  let best = null;
  let bestDist = Infinity;
  for (const p of world.points) {
    if (exclude.has(p)) continue;
    const dist = Math.hypot(p.x - x, p.y - y);
    if (dist < radius && dist < bestDist) {
      best = p;
      bestDist = dist;
    }
  }
  return best;
}

/** A point at (x, y), or the nearby point it welds onto when one is close. */
function pointOrWeld(world, x, y, radius, material, used) {
  const near = findNearbyPoint(world, x, y, 12, used);
  if (near) {
    used.add(near);
    return near;
  }
  const p = new Point(x, y, radius, material);
  used.add(p);
  return p;
}

export function removePart(world, part) {
  const others = (world.parts || []).filter((other) => other !== part);
  // A point welded into another part stays: only points this part alone owns
  // leave the world, and only this part's own sticks are taken out.
  const shared = new Set();
  for (const other of others) for (const p of other.points) shared.add(p);
  for (const p of part.points) {
    if (!shared.has(p)) removePoint(world, p);
  }
  world.sticks = world.sticks.filter((s) => !part.sticks.includes(s));
  world.parts = others;
}

/** A wooden beam between two points, with a little thickness for the eye. */
export function makeBeam(world, x1, y1, x2, y2, material = MATERIALS.wood) {
  const used = new Set();
  const a = pointOrWeld(world, x1, y1, 7, material, used);
  const b = pointOrWeld(world, x2, y2, 7, material, used);
  const stick = new Stick(a, b, 'beam', 0.16);
  return registerPart(world, { type: 'beam', points: [a, b], sticks: [stick], material });
}

/** A rigid crate: four corner points, four edges, two diagonal braces. */
export function makeBox(world, cx, cy, size = 56, material = MATERIALS.wood) {
  const half = size / 2;
  const used = new Set();
  const tl = pointOrWeld(world, cx - half, cy - half, 6, material, used);
  const tr = pointOrWeld(world, cx + half, cy - half, 6, material, used);
  const br = pointOrWeld(world, cx + half, cy + half, 6, material, used);
  const bl = pointOrWeld(world, cx - half, cy + half, 6, material, used);
  const pts = [tl, tr, br, bl];
  const sticks = [
    new Stick(tl, tr, 'beam', 0.12),
    new Stick(tr, br, 'beam', 0.12),
    new Stick(br, bl, 'beam', 0.12),
    new Stick(bl, tl, 'beam', 0.12),
    new Stick(tl, br, 'brace', 0.12),
    new Stick(tr, bl, 'brace', 0.12),
  ];
  return registerPart(world, { type: 'box', points: pts, sticks, material, size });
}

/** A single bouncy ball. */
export function makeBall(world, x, y, radius = 16) {
  const p = new Point(x, y, radius, MATERIALS.rubber);
  return registerPart(world, { type: 'ball', points: [p], sticks: [], material: MATERIALS.rubber, radius });
}

/** A wheel: hub plus eight rim points, spokes and a rim ring. It rolls. */
export function makeWheel(world, x, y, radius = 30) {
  const hub = new Point(x, y, 8, MATERIALS.steel);
  const rim = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    rim.push(new Point(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 5, MATERIALS.steel));
  }
  const sticks = [];
  for (let i = 0; i < 8; i += 1) {
    sticks.push(new Stick(hub, rim[i], 'spoke', 0.1));
    sticks.push(new Stick(rim[i], rim[(i + 1) % 8], 'rim', 0.1));
  }
  return registerPart(world, { type: 'wheel', points: [hub, ...rim], sticks, material: MATERIALS.steel, radius });
}

/** A rope: a chain of light points strung between two ends. */
export function makeRope(world, x1, y1, x2, y2, links = 8) {
  const used = new Set();
  const pts = [];
  for (let i = 0; i <= links; i += 1) {
    const t = i / links;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    // Only the ends weld onto what they touch; the middle links hang free.
    if (i === 0 || i === links) pts.push(pointOrWeld(world, x, y, 3, MATERIALS.rope, used));
    else pts.push(new Point(x, y, 3, MATERIALS.rope));
  }
  const sticks = [];
  for (let i = 0; i < links; i += 1) sticks.push(new Stick(pts[i], pts[i + 1], 'rope', 0.35));
  return registerPart(world, { type: 'rope', points: pts, sticks, material: MATERIALS.rope });
}

/** A balloon: a light point that pulls upward, tied to whatever it touches. */
export function makeBalloon(world, x, y) {
  const p = new Point(x, y, 18, MATERIALS.balloon);
  // Just buoyant enough to rise slowly against gravity: a balloon that
  // rockets to the ceiling would trivially touch the goal star.
  p.lift = -0.56;
  return registerPart(world, { type: 'balloon', points: [p], sticks: [], material: MATERIALS.balloon });
}

/** A fixed anchor point the player can tie beams and ropes to. */
export function makeAnchor(world, x, y) {
  const p = new Point(x, y, 8, MATERIALS.steel, true);
  return registerPart(world, { type: 'anchor', points: [p], sticks: [], material: MATERIALS.steel });
}

/** A bomb: a point that counts down, then detonates and removes itself. */
export function makeBomb(world, x, y) {
  const p = new Point(x, y, 12, MATERIALS.rubber);
  const part = registerPart(world, { type: 'bomb', points: [p], sticks: [], material: MATERIALS.rubber, fuse: 60 });
  return part;
}

/** The part (if any) whose points lie within `radius` of (x, y). */
export function partAt(world, x, y, radius = 26) {
  let best = null;
  let bestDist = Infinity;
  for (const part of world.parts || []) {
    for (const p of part.points) {
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist < radius && dist < bestDist) {
        best = part;
        bestDist = dist;
      }
    }
  }
  return best;
}
