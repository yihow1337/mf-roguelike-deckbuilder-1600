// The run bar across the top of every screen: hit points, gold, how deep you are, the relics you
// carry, and a strip of the whole route so even a battle screenshot shows the map of rooms the run
// ends at.

import { drawGlyph } from './icons.js';
import { bar, COLORS, diamond, display, panel, text, widthOf } from './theme.js';
import { ROOMS } from '../run/mapgen.js';
import { relicById } from '../content/relics.js';

export const HUD_H = 64;

/** The sixteen-room route, one diamond a depth, the boss rooms marked. */
function drawRouteStrip(ctx, run, x, y, width) {
  const depths = run.map.byDepth.length;
  const step = width / depths;
  text(ctx, 'ROUTE', x - 6, y, {
    font: display(11, 600), color: COLORS.inkFaint, align: 'right', baseline: 'middle', letterSpacing: 1.4,
  });
  for (let i = 0; i < depths; i += 1) {
    const depth = i + 1;
    const cx = x + step * i + step / 2;
    const row = run.map.byDepth[i];
    const chosen = row.find((n) => n.visited) ?? row[0];
    const look = ROOMS[chosen.type] ?? ROOMS.combat;
    const here = depth === run.depth;
    const done = depth < run.depth || (here && chosen.cleared);
    const radius = chosen.type === 'boss' ? 9 : here ? 8.5 : 6;
    ctx.save();
    if (here) {
      ctx.shadowColor = look.color;
      ctx.shadowBlur = 14;
    }
    diamond(ctx, cx, y, radius, radius);
    ctx.fillStyle = done ? look.color : here ? look.color : 'rgba(12,28,44,0.95)';
    ctx.fill();
    ctx.strokeStyle = done || here ? '#eaf6ff' : look.color;
    ctx.lineWidth = here ? 2 : 1.2;
    ctx.globalAlpha = done || here ? 1 : 0.55;
    ctx.stroke();
    ctx.restore();
    if (chosen.type === 'boss') drawGlyph(ctx, 'skull', cx, y, 11, done ? '#1b0a14' : look.color);
    if (here) {
      text(ctx, String(depth), cx, y + 17, {
        font: display(12, 700), color: COLORS.ink, align: 'center', baseline: 'middle',
      });
    }
  }
}

/** The relics you carry, right-aligned. Returns their boxes for hover tooltips. */
function drawRelics(ctx, run, right, cy) {
  const boxes = [];
  const ids = run.relics.slice(-9);
  let x = right - ids.length * 34 + 34;
  for (const id of ids) {
    const relic = relicById(id);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x - 17, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,18,30,0.95)';
    ctx.fill();
    ctx.strokeStyle = relic.color;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    drawGlyph(ctx, relic.glyph, x - 17, cy, 19, relic.color);
    boxes.push({ x: x - 32, y: cy - 15, w: 30, h: 30, relic });
    x += 34;
  }
  return boxes;
}

/**
 * Draw the run bar. Returns the hover targets on it (relics), so a screen can show a tooltip
 * without knowing the layout.
 */
export function drawHud(ctx, run, options = {}) {
  const { width = 1280, label = null } = options;
  panel(ctx, -4, -4, width + 8, HUD_H + 4, {
    radius: 0,
    fill: ctx.createLinearGradient(0, 0, 0, HUD_H),
    stroke: COLORS.edge,
    lineWidth: 2,
  });
  const grad = ctx.createLinearGradient(0, 0, 0, HUD_H);
  grad.addColorStop(0, '#0e2235');
  grad.addColorStop(1, '#071320');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, HUD_H);
  ctx.strokeStyle = COLORS.edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HUD_H - 1);
  ctx.lineTo(width, HUD_H - 1);
  ctx.stroke();

  const cy = HUD_H / 2;

  // Hit points.
  drawGlyph(ctx, 'heart', 26, cy, 22, COLORS.rose);
  bar(ctx, 44, cy - 10, 156, 20, run.hp / run.maxHp, {
    fill: '#a3202f', fillTop: '#ff5f52', track: '#140a0e', stroke: '#48202a', radius: 4,
  });
  text(ctx, `${run.hp} / ${run.maxHp}`, 122, cy + 1, {
    font: display(15, 600), color: '#ffeae6', align: 'center', baseline: 'middle', shadow: 'rgba(0,0,0,0.9)', shadowBlur: 4,
  });

  // Gold.
  drawGlyph(ctx, 'coin', 226, cy, 22, COLORS.gold);
  text(ctx, String(run.gold), 242, cy + 1, {
    font: display(20, 700), color: COLORS.gold, align: 'left', baseline: 'middle',
  });

  // Depth.
  const depthLabel = `DEPTH ${Math.max(1, run.depth)} / ${run.map.byDepth.length}`;
  text(ctx, depthLabel, 320, cy + 1, {
    font: display(19, 700), color: COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 1.2,
  });

  drawRouteStrip(ctx, run, 520, cy, 340);

  const relicBoxes = drawRelics(ctx, run, width - 16, cy);

  if (label) {
    const w = widthOf(ctx, label, display(13, 600)) + 20;
    text(ctx, label, width - 16 - relicBoxes.length * 34 - w, cy + 1, {
      font: display(13, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', letterSpacing: 1.4,
    });
  }
  return { relics: relicBoxes };
}
