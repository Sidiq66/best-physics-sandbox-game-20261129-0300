// TUMBLEWORKS — the physics core: Verlet points, distance sticks, collisions.
// Everything in the sandbox is a point with a previous position (Verlet
// integration) and sticks that hold pairs of points at a rest length. A stick
// that is stretched past its breaking strain snaps, which is how towers fall.

import { AIR_DRAG, CONSTRAINT_PASSES, FIELD, GRAVITY, GROUND_Y } from './config.js';

let nextPointId = 1;
let nextStickId = 1;

export class Point {
  constructor(x, y, radius, material, fixed = false) {
    this.id = nextPointId;
    nextPointId += 1;
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.r = radius;
    this.material = material;
    this.fixed = fixed;
    this.invMass = fixed ? 0 : 1 / Math.max(0.2, material.density * radius * radius / 100);
    this.lift = 0; // extra vertical acceleration (balloons pull up)
  }
}

export class Stick {
  constructor(a, b, kind, breakStrain = 0.22) {
    this.id = nextStickId;
    nextStickId += 1;
    this.a = a;
    this.b = b;
    this.rest = Math.hypot(b.x - a.x, b.y - a.y);
    this.kind = kind; // 'beam' | 'brace' | 'rope' | 'spoke' | 'rim'
    this.breakStrain = breakStrain;
    this.strain = 0;
    this.broken = false;
  }
}

/** Create a fresh, empty physics world. */
export function createPhysics() {
  return {
    points: [],
    sticks: [],
    particles: [],
    time: 0,
    paused: false,
    gravityScale: 1,
  };
}

export function addPoint(world, point) {
  world.points.push(point);
  return point;
}

export function addStick(world, stick) {
  world.sticks.push(stick);
  return stick;
}

/** Remove a point and every stick that touches it. */
export function removePoint(world, point) {
  world.points = world.points.filter((p) => p !== point);
  world.sticks = world.sticks.filter((s) => s.a !== point && s.b !== point);
}

export function removeStick(world, stick) {
  world.sticks = world.sticks.filter((s) => s !== stick);
}

function integrate(world, dt) {
  const g = GRAVITY * world.gravityScale;
  for (const p of world.points) {
    if (p.fixed) continue;
    const vx = (p.x - p.px) * AIR_DRAG;
    const vy = (p.y - p.py) * AIR_DRAG;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + (g + p.lift) * dt * dt * 3600;
  }
}

function satisfySticks(world) {
  for (let pass = 0; pass < CONSTRAINT_PASSES; pass += 1) {
    for (const s of world.sticks) {
      if (s.broken) continue;
      const dx = s.b.x - s.a.x;
      const dy = s.b.y - s.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - s.rest) / dist;
      const totalInv = s.a.invMass + s.b.invMass;
      if (totalInv === 0) continue;
      const pullA = (s.a.invMass / totalInv) * diff;
      const pullB = (s.b.invMass / totalInv) * diff;
      s.a.x += dx * pullA;
      s.a.y += dy * pullA;
      s.b.x -= dx * pullB;
      s.b.y -= dy * pullB;
    }
  }
  // Measure strain once, after the passes, and snap over-stretched sticks.
  for (const s of world.sticks) {
    if (s.broken) continue;
    const dist = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
    s.strain = Math.abs(dist - s.rest) / s.rest;
    if (s.strain > s.breakStrain) {
      s.broken = true;
      spawnSplinters(world, (s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, s.kind);
    }
  }
  world.sticks = world.sticks.filter((s) => !s.broken);
}

function collidePoints(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    // Walls and floor.
    if (a.x < a.r) a.x = a.r;
    if (a.x > FIELD.width - a.r) a.x = FIELD.width - a.r;
    if (a.y > GROUND_Y - a.r) {
      a.y = GROUND_Y - a.r;
      // A little bounce-killing friction on the ground.
      a.px = a.x - (a.x - a.px) * 0.6;
    }
    if (a.y < a.r) a.y = a.r;
    for (let j = i + 1; j < pts.length; j += 1) {
      const b = pts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.r + b.r;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const overlap = (minDist - dist) / dist;
      const totalInv = a.invMass + b.invMass;
      if (totalInv === 0) continue;
      const pushA = (a.invMass / totalInv) * overlap;
      const pushB = (b.invMass / totalInv) * overlap;
      a.x -= dx * pushA;
      a.y -= dy * pushA;
      b.x += dx * pushB;
      b.y += dy * pushB;
    }
  }
  // Points resting on sticks (balls on beams, crates on planks).
  for (const p of world.points) {
    if (p.fixed) continue;
    for (const s of world.sticks) {
      if (s.kind === 'rope') continue;
      const ax = s.a.x;
      const ay = s.a.y;
      const bx = s.b.x;
      const by = s.b.y;
      const abx = bx - ax;
      const aby = by - ay;
      const lenSq = abx * abx + aby * aby;
      if (lenSq === 0) continue;
      let t = ((p.x - ax) * abx + (p.y - ay) * aby) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + abx * t;
      const cy = ay + aby * t;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist >= p.r || dist === 0) continue;
      const push = (p.r - dist) / dist;
      p.x += dx * push;
      p.y += dy * push;
    }
  }
}

/** A burst of debris where a stick snapped. */
export function spawnSplinters(world, x, y, kind) {
  const color = kind === 'rope' ? '#c9a86a' : '#b07a3e';
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 30 + Math.random() * 20,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

/** An explosion: radial impulse to every point inside the blast radius. */
export function detonate(world, x, y, radius, power) {
  for (const p of world.points) {
    if (p.fixed) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius || dist === 0) continue;
    const force = power * (1 - dist / radius);
    p.x += (dx / dist) * force;
    p.y += (dy / dist) * force - force * 0.4;
  }
  for (let i = 0; i < 26; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 7;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 24 + Math.random() * 26,
      color: i % 3 === 0 ? '#ffcf5c' : i % 3 === 1 ? '#ff8a3c' : '#8a8a8a',
      size: 3 + Math.random() * 4,
    });
  }
}

/** Advance the world one fixed step. Returns true when a stick snapped this step. */
export function stepPhysics(world, dt) {
  if (world.paused) return false;
  const before = world.sticks.length;
  integrate(world, dt);
  satisfySticks(world);
  collidePoints(world);
  for (const part of world.particles) {
    part.x += part.vx;
    part.y += part.vy;
    part.vy += 0.12;
    part.life -= 1;
  }
  world.particles = world.particles.filter((part) => part.life > 0);
  world.time += dt;
  return world.sticks.length < before;
}
