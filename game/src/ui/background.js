// The water every screen sits in: a depth gradient, slow light shafts from the surface, drifting
// motes of silt and a sea floor. Drawn from the depth number, so the deeper you go the darker and
// redder the water gets.

import { clamp, vertical } from './theme.js';

/** How the water looks at a given depth: it loses its blue as the run goes down. */
function waterTone(depth) {
  const t = clamp(depth / 16, 0, 1);
  return {
    top: `rgb(${Math.round(10 + t * 32)}, ${Math.round(46 - t * 22)}, ${Math.round(72 - t * 26)})`,
    mid: `rgb(${Math.round(6 + t * 20)}, ${Math.round(22 - t * 10)}, ${Math.round(40 - t * 16)})`,
    deep: '#03070d',
    shaft: t > 0.6 ? 'rgba(255,170,120,0.05)' : 'rgba(150,220,255,0.07)',
  };
}

/** Full-screen water. `floor` is the y the sea bed sits at, or null for open water. */
export function drawWater(ctx, time, options = {}) {
  const { width = 1280, height = 720, depth = 1, floor = null, top = 0 } = options;
  const tone = waterTone(depth);
  ctx.fillStyle = vertical(ctx, top, height, [[0, tone.top], [0.55, tone.mid], [1, tone.deep]]);
  ctx.fillRect(0, top, width, height - top);

  // Light shafts.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 277 + time * 7) % (width + 400)) - 200;
    const w = 90 + i * 26;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + w, top);
    ctx.lineTo(x + w * 2.4 + 80, height);
    ctx.lineTo(x + w * 1.1 - 40, height);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, top, 0, height);
    grad.addColorStop(0, tone.shaft);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.restore();

  // Silt: a fixed lattice of motes drifting upward, so it never needs stored state.
  ctx.save();
  for (let i = 0; i < 70; i += 1) {
    const seedX = (i * 2654435761) % 1000 / 1000;
    const seedY = (i * 40503) % 997 / 997;
    const x = seedX * width;
    const y = top + ((seedY * (height - top) - time * (8 + seedX * 14)) % (height - top) + (height - top)) % (height - top);
    ctx.globalAlpha = 0.08 + seedY * 0.2;
    ctx.fillStyle = '#cfeaff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  if (floor !== null) {
    const grad = ctx.createLinearGradient(0, floor - 40, 0, floor + 70);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(6,16,24,0.75)');
    grad.addColorStop(1, 'rgba(2,8,14,0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, floor - 40, width, 110);
    ctx.strokeStyle = 'rgba(120,180,220,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floor);
    for (let x = 0; x <= width; x += 64) {
      ctx.lineTo(x, floor + Math.sin(x * 0.01 + 1.3) * 5);
    }
    ctx.stroke();
  }
}

/** A dark scrim, for the screens that sit over a frozen battle. */
export function drawScrim(ctx, alpha = 0.72, options = {}) {
  const { width = 1280, height = 720 } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#030810';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
