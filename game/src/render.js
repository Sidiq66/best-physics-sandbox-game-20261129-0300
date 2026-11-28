// TUMBLEWORKS — everything the player sees: the sky and ground, the parts
// with their materials, stress tinting on strained sticks, particles, the
// build toolbar, the HUD and the title / win screens.

import { FIELD, GROUND_Y, MATERIALS, TOOL_DEFS } from './config.js';
import { STAR } from './world.js';

const TOOLBAR_Y = 8;
const TOOLBAR_H = 56;

export function toolbarRect(index) {
  return { x: 12 + index * 92, y: TOOLBAR_Y, w: 84, h: TOOLBAR_H };
}

export function toolbarHit(x, y) {
  for (let i = 0; i < TOOL_DEFS.length; i += 1) {
    const r = toolbarRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(0.55, '#bfe6f7');
  sky.addColorStop(1, '#fdf3d0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(1120, 90, 62, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds — kept clear of the HUD (left) and the goal star (centre).
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const [cx, cy, s] of [[310, 115, 1], [880, 70, 0.7], [1080, 185, 0.85]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 28 * s, cy + 4, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx - 28 * s, cy + 5, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#9dc98a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, GROUND_Y - 110, 640, GROUND_Y - 20);
  ctx.quadraticCurveTo(960, GROUND_Y - 90, 1280, GROUND_Y - 10);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Ground.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, GROUND_Y, FIELD.width, FIELD.height - GROUND_Y);
  ctx.fillStyle = '#5fae5f';
  ctx.fillRect(0, GROUND_Y, FIELD.width, 14);
  ctx.fillStyle = '#4c8f4c';
  for (let x = 8; x < FIELD.width; x += 46) {
    ctx.fillRect(x, GROUND_Y - 4, 4, 10);
  }
}

function drawStar(ctx, reached, time) {
  const pulse = reached ? 1 + Math.sin(time / 8) * 0.12 : 1;
  const r = STAR.radius * pulse;
  ctx.save();
  ctx.translate(STAR.x, STAR.y);
  ctx.rotate(Math.sin(time / 60) * 0.08);
  ctx.fillStyle = reached ? '#ffd94d' : '#fff3b0';
  ctx.strokeStyle = '#e0a800';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#5a4632';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', STAR.x, STAR.y + r + 18);
}

function stickColor(stick) {
  const mat = MATERIALS[stick.kind === 'rope' ? 'rope' : 'wood'];
  if (stick.kind === 'brace') return '#a06a2e';
  if (stick.kind === 'spoke' || stick.kind === 'rim') return MATERIALS.steel.color;
  if (stick.strain > 0.12) return '#d23c2e'; // straining: flashes red before it snaps
  if (stick.strain > 0.07) return '#e08a2e';
  return mat.color;
}

function drawParts(ctx, world) {
  // Sticks first (behind the points).
  for (const s of world.sticks) {
    ctx.strokeStyle = stickColor(s);
    ctx.lineWidth = s.kind === 'rope' ? 3 : s.kind === 'beam' ? 9 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.stroke();
    if (s.kind === 'beam') {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y - 2);
      ctx.lineTo(s.b.x, s.b.y - 2);
      ctx.stroke();
    }
  }
  // Points: balls, wheels, balloons, anchors, bombs.
  for (const part of world.parts || []) {
    if (part.type === 'ball') {
      const p = part.points[0];
      ctx.fillStyle = MATERIALS.rubber.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MATERIALS.rubber.light;
      ctx.beginPath();
      ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (part.type === 'wheel') {
      const hub = part.points[0];
      ctx.fillStyle = MATERIALS.steel.dark;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, part.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MATERIALS.steel.light;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, part.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#333';
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (part.type === 'balloon') {
      const p = part.points[0];
      ctx.fillStyle = MATERIALS.balloon.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r * 0.9, p.r * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = MATERIALS.balloon.light;
      ctx.beginPath();
      ctx.ellipse(p.x - 5, p.y - 7, 5, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5a28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + p.r);
      ctx.lineTo(p.x + 4, p.y + p.r + 22);
      ctx.stroke();
    } else if (part.type === 'anchor') {
      const p = part.points[0];
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = '#8a6d00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8a6d00';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (part.type === 'bomb') {
      const p = part.points[0];
      const blink = part.fuse < 20 && Math.floor(part.fuse / 4) % 2 === 0;
      ctx.fillStyle = blink ? '#ff3b30' : '#222';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 12);
      ctx.quadraticCurveTo(p.x + 8, p.y - 22, p.x + 14, p.y - 18);
      ctx.stroke();
      ctx.fillStyle = '#ffcf5c';
      ctx.beginPath();
      ctx.arc(p.x + 14, p.y - 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Particles (splinters, explosion sparks).
  for (const part of world.particles) {
    ctx.globalAlpha = Math.max(0, part.life / 50);
    ctx.fillStyle = part.color;
    ctx.fillRect(part.x - part.size / 2, part.y - part.size / 2, part.size, part.size);
  }
  ctx.globalAlpha = 1;
}

function drawToolbar(ctx, selectedTool, partsUsed) {
  ctx.fillStyle = 'rgba(20, 28, 40, 0.82)';
  roundRect(ctx, 6, TOOLBAR_Y - 2, 12 + TOOL_DEFS.length * 92 + 130, TOOLBAR_H + 8, 10);
  ctx.fill();
  TOOL_DEFS.forEach((tool, i) => {
    const r = toolbarRect(i);
    const selected = tool.id === selectedTool;
    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#8a6d00' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    ctx.fillStyle = selected ? '#3a2f00' : '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.label, r.x + r.w / 2, r.y + 24);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = selected ? '#5a4a00' : 'rgba(255,255,255,0.65)';
    ctx.fillText(`[${tool.key}]`, r.x + r.w / 2, r.y + 42);
  });
  // Budget meter on the right of the toolbar.
  const bx = 12 + TOOL_DEFS.length * 92 + 18;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Parts ${partsUsed}/${40}`, bx, TOOLBAR_Y + 22);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, bx, TOOLBAR_Y + 30, 110, 10, 5);
  ctx.fill();
  ctx.fillStyle = partsUsed > 32 ? '#ff6b5e' : '#7ddc7d';
  roundRect(ctx, bx, TOOLBAR_Y + 30, Math.min(110, (110 * partsUsed) / 40), 10, 5);
  ctx.fill();
}

function drawHud(ctx, game) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(20, 28, 40, 0.75)';
  roundRect(ctx, 12, 84, 250, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Height  ${game.maxHeightM.toFixed(1)} m`, 26, 108);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = game.starReached ? '#ffd94d' : '#dfe9f2';
  ctx.fillText(game.starReached ? '★ Star reached!' : 'Goal: touch the star', 26, 132);
  if (game.messageTimer > 0) {
    ctx.fillStyle = 'rgba(20, 28, 40, 0.75)';
    const w = ctx.measureText(game.message).width + 32;
    roundRect(ctx, FIELD.width / 2 - w / 2, FIELD.height - 52, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, FIELD.width / 2, FIELD.height - 30);
  }
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(15, 25, 40, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('TUMBLEWORKS', FIELD.width / 2, 250);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Build it. Break it. Reach the star.', FIELD.width / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '17px sans-serif';
  ctx.fillText('Pick a tool, drag to build, and stack a tower tall enough to touch the star.', FIELD.width / 2, 350);
  ctx.fillText('Bombs blow things up. Anchors hold things still. Gravity does the rest.', FIELD.width / 2, 378);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Click anywhere to play  •  Space pauses  •  C clears', FIELD.width / 2, 440);
}

function drawWon(ctx, game) {
  ctx.fillStyle = 'rgba(15, 25, 40, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 60px sans-serif';
  ctx.fillText('★ STAR REACHED! ★', FIELD.width / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '24px sans-serif';
  ctx.fillText(`Your tower reached ${game.maxHeightM.toFixed(1)} m with ${game.partsUsed} parts.`, FIELD.width / 2, 350);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press R to build again, or keep playing in the sandbox.', FIELD.width / 2, 390);
}

/** Draw one frame of the game. `ghost` is the in-progress placement preview. */
export function render(ctx, game, selectedTool, ghost) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawSky(ctx);
  drawStar(ctx, game.starReached, game.world.time * 60);
  drawParts(ctx, game.world);
  if (ghost) {
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.9)';
    ctx.beginPath();
    ctx.arc(ghost.x2, ghost.y2, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  drawToolbar(ctx, selectedTool, game.partsUsed);
  drawHud(ctx, game);
  if (game.screen === 'title') drawTitle(ctx);
  if (game.screen === 'won') drawWon(ctx, game);
  ctx.restore();
}
