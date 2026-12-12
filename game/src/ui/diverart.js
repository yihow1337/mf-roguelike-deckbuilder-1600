// The Glassbinder: brass helmet, kelp cloak, a shard of tideglass for a blade, and a ward bubble
// that thickens with every point of Block you hold.

import { bloom, clamp, COLORS, display, text, vertical } from './theme.js';

const TAU = Math.PI * 2;

/** The ward: a glass bubble whose brightness is how much Block is standing. */
function drawWard(ctx, cx, cy, radius, block, time) {
  if (block <= 0) return;
  const strength = clamp(block / 30, 0.18, 1);
  ctx.save();
  ctx.globalAlpha = 0.2 + strength * 0.3;
  ctx.strokeStyle = COLORS.shield;
  ctx.lineWidth = 2 + strength * 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + Math.sin(time * 2) * 2, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 0.12 + strength * 0.2;
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.5, cx, cy, radius);
  grad.addColorStop(0, 'rgba(143,212,255,0)');
  grad.addColorStop(1, 'rgba(143,212,255,0.9)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * TAU + time * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.5 * strength;
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(a);
    ctx.fillStyle = COLORS.shield;
    ctx.fillRect(-3, -7, 6, 14);
    ctx.restore();
  }
}

/** The diver, standing at (cx, cy) with cy at the feet. `size` is roughly her height. */
export function drawDiver(ctx, cx, cy, size, time, state = {}) {
  const { block = 0, attacking = 0, hurt = 0 } = state;
  const s = size / 2;
  const sway = Math.sin(time * 1.1) * s * 0.02;
  const lunge = attacking > 0 ? Math.sin(attacking * Math.PI) * s * 0.28 : 0;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.06, s * 0.42, s * 0.09, 0, 0, TAU);
  ctx.fillStyle = 'rgba(2,8,14,0.55)';
  ctx.fill();
  ctx.translate(cx + lunge, cy + sway - s * 0.02 + (hurt > 0 ? Math.sin(hurt * 40) * 5 : 0));

  // Kelp cloak.
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, -s * 1.0);
  ctx.quadraticCurveTo(-s * 0.72, -s * 0.5, -s * 0.46, s * 0.02);
  ctx.quadraticCurveTo(-s * 0.1, -s * 0.1, -s * 0.1, -s * 1.0);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s, 0, [[0, '#1d5a52'], [1, '#07251f']]);
  ctx.fill();

  // Legs.
  ctx.fillStyle = '#17364c';
  ctx.fillRect(-s * 0.26, -s * 0.52, s * 0.2, s * 0.56);
  ctx.fillRect(s * 0.06, -s * 0.52, s * 0.2, s * 0.56);
  ctx.fillStyle = '#0d2335';
  ctx.fillRect(-s * 0.3, -s * 0.06, s * 0.28, s * 0.1);
  ctx.fillRect(s * 0.04, -s * 0.06, s * 0.28, s * 0.1);

  // Body and belt.
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, -s * 1.02);
  ctx.lineTo(s * 0.34, -s * 1.02);
  ctx.lineTo(s * 0.28, -s * 0.46);
  ctx.lineTo(-s * 0.28, -s * 0.46);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s * 1.05, -s * 0.45, [[0, '#2f6f8e'], [1, '#143349']]);
  ctx.fill();
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(-s * 0.3, -s * 0.62, s * 0.6, s * 0.1);

  // Shoulder plates.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * s * 0.36, -s * 0.96, s * 0.18, s * 0.12, side * 0.3, 0, TAU);
    ctx.fillStyle = '#d8b25c';
    ctx.fill();
  }

  // Blade arm: a shard of tideglass.
  ctx.save();
  ctx.translate(s * 0.4, -s * 0.84);
  ctx.rotate(-0.5 + lunge * 0.004);
  ctx.fillStyle = '#9fd9ee';
  ctx.beginPath();
  ctx.moveTo(-s * 0.05, 0);
  ctx.lineTo(s * 0.05, 0);
  ctx.lineTo(s * 0.03, -s * 0.82);
  ctx.lineTo(-s * 0.09, -s * 0.74);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eafaff';
  ctx.lineWidth = s * 0.02;
  ctx.stroke();
  ctx.restore();

  // Helmet.
  ctx.beginPath();
  ctx.arc(0, -s * 1.2, s * 0.3, 0, TAU);
  ctx.fillStyle = vertical(ctx, -s * 1.5, -s * 0.9, [[0, '#f0d79a'], [0.5, '#c9a24a'], [1, '#6d5323']]);
  ctx.fill();
  ctx.strokeStyle = '#4a3714';
  ctx.lineWidth = s * 0.03;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -s * 1.2, s * 0.17, 0, TAU);
  const port = ctx.createRadialGradient(-s * 0.05, -s * 1.26, 0, 0, -s * 1.2, s * 0.18);
  port.addColorStop(0, '#eafcff');
  port.addColorStop(0.5, '#4fd6ff');
  port.addColorStop(1, '#0b3b63');
  ctx.fillStyle = port;
  ctx.fill();
  ctx.strokeStyle = '#f0d79a';
  ctx.lineWidth = s * 0.025;
  ctx.stroke();
  bloom(ctx, 0, -s * 1.2, s * 0.5, 'rgba(79,214,255,0.55)', 0.7);
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(0, -s * 1.2, s * (0.34 + i * 0.03), -0.6, 0.6);
    ctx.strokeStyle = 'rgba(240,215,154,0.5)';
    ctx.lineWidth = s * 0.02;
    ctx.stroke();
  }

  // Air hose.
  ctx.beginPath();
  ctx.moveTo(-s * 0.26, -s * 1.3);
  ctx.quadraticCurveTo(-s * 0.7, -s * 1.1 + Math.sin(time) * s * 0.06, -s * 0.62, -s * 0.5);
  ctx.strokeStyle = '#2a5d6e';
  ctx.lineWidth = s * 0.07;
  ctx.stroke();
  ctx.restore();

  drawWard(ctx, cx, cy - s * 0.7, s * 0.92, block, time);
}

/** The block badge: a shield plate with the number of Block standing. */
export function drawBlockBadge(ctx, cx, cy, block) {
  if (block <= 0) return;
  ctx.save();
  ctx.shadowColor = 'rgba(143,212,255,0.7)';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx + 24, cy - 14);
  ctx.lineTo(cx + 21, cy + 12);
  ctx.lineTo(cx, cy + 27);
  ctx.lineTo(cx - 21, cy + 12);
  ctx.lineTo(cx - 24, cy - 14);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, cy - 26, cy + 27, [[0, '#bfe6ff'], [1, '#2b7fb5']]);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#eaf6ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(block), cx, cy + 1, {
    font: display(24, 700), color: '#07243c', align: 'center', baseline: 'middle',
  });
}
