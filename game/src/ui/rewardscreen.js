// What a cleared room pays: the gold, the relic an elite or a boss leaves, and three or four cards
// to choose one of. Choosing is the deckbuilding, so the cards are drawn full size.

import { drawWater } from './background.js';
import { drawHud, HUD_H } from './hud.js';
import { drawGlyph } from './icons.js';
import { drawCard, rowLayout } from './cardview.js';
import { body, COLORS, display, panel, text, wrap } from './theme.js';

/** The relic plate, when the room left one. */
function drawRelicPrize(ctx, relic, cx, y) {
  const w = 470;
  panel(ctx, cx - w / 2, y, w, 76, {
    radius: 10, fill: 'rgba(8,18,30,0.92)', stroke: relic.color, lineWidth: 2, glow: `${relic.color}55`, glowBlur: 20,
  });
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx - w / 2 + 44, y + 38, 24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4,12,20,0.95)';
  ctx.fill();
  ctx.strokeStyle = relic.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  drawGlyph(ctx, relic.glyph, cx - w / 2 + 44, y + 38, 30, relic.color);
  text(ctx, 'RELIC FOUND', cx - w / 2 + 82, y + 22, {
    font: display(12, 700), color: relic.color, align: 'left', baseline: 'middle', letterSpacing: 2,
  });
  text(ctx, relic.name.toUpperCase(), cx - w / 2 + 82, y + 42, {
    font: display(21, 700), color: COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 1,
  });
  text(ctx, relic.text, cx - w / 2 + 82, y + 62, {
    font: body(14, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', maxWidth: w - 100,
  });
}

/**
 * Draw the reward room. `state.reward` holds the offered cards, the gold paid and any relic.
 * Returns the card boxes and the skip button.
 */
export function drawReward(ctx, state) {
  const { run, reward, time, hovered = -1 } = state;
  drawWater(ctx, time, { depth: run.depth, floor: 620, top: 0 });
  ctx.fillStyle = 'rgba(3,9,16,0.6)';
  ctx.fillRect(0, 0, 1280, 720);

  const title = reward.title ?? 'SPOILS OF THE DEPTH';
  text(ctx, title, 640, HUD_H + 44, {
    font: display(38, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 6,
    shadow: 'rgba(255,207,92,0.35)', shadowBlur: 22,
  });
  text(ctx, `DEPTH ${run.depth} CLEARED  -  TAKE ONE CARD`, 640, HUD_H + 76, {
    font: display(14, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });

  if (reward.gold > 0) {
    panel(ctx, 640 - 86, HUD_H + 96, 172, 42, {
      radius: 21, fill: 'rgba(40,30,6,0.9)', stroke: COLORS.gold, lineWidth: 2, glow: 'rgba(255,207,92,0.4)',
    });
    drawGlyph(ctx, 'coin', 640 - 54, HUD_H + 117, 24, COLORS.gold);
    text(ctx, `+${reward.gold} GOLD`, 640 - 34, HUD_H + 118, {
      font: display(20, 700), color: COLORS.gold, align: 'left', baseline: 'middle', letterSpacing: 1.4,
    });
  }

  let cardsY = 420;
  if (reward.relic) {
    drawRelicPrize(ctx, reward.relic, 640, HUD_H + 152);
    cardsY = 448;
  }

  const placements = rowLayout(reward.cards, { centerX: 640, y: cardsY + 40, gap: 26, scale: 1.14 });
  placements.forEach((place) => {
    const lifted = place.index === hovered;
    drawCard(ctx, place.card, {
      cx: place.cx, cy: place.cy - (lifted ? 18 : 0), scale: place.scale * (lifted ? 1.05 : 1), rot: 0,
    }, { hovered: lifted, keyLabel: place.index + 1 });
  });

  const skip = { x: 1026, y: 640, w: 210, h: 48 };
  panel(ctx, skip.x, skip.y, skip.w, skip.h, {
    radius: 10, fill: 'rgba(10,20,32,0.92)', stroke: COLORS.inkFaint, lineWidth: 1.5,
  });
  text(ctx, 'SKIP  [ESC]', skip.x + skip.w / 2, skip.y + skip.h / 2, {
    font: display(17, 700), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2,
  });

  text(ctx, '1-4 OR CLICK TO TAKE A CARD', 44, 664, {
    font: display(13, 600), color: COLORS.inkFaint, align: 'left', baseline: 'middle', letterSpacing: 1.6,
  });
  if (reward.note) {
    const lines = wrap(ctx, reward.note, 700, body(17, 600));
    lines.forEach((line, i) => {
      text(ctx, line, 640, 634 + i * 22, { font: body(17, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle' });
    });
  }

  drawHud(ctx, run, { label: `SEED ${run.seed}` });
  return { cards: placements, skip };
}
