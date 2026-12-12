// The trader: five cards with prices, two relics, and two services (scour a card out of your deck,
// or temper one). Anything you cannot afford is dimmed and its price turns red, so the economy is
// readable without a tooltip.

import { drawWater } from './background.js';
import { drawHud, HUD_H } from './hud.js';
import { drawGlyph } from './icons.js';
import { drawCard, rowLayout } from './cardview.js';
import { body, COLORS, display, panel, text } from './theme.js';

function priceTag(ctx, cx, y, price, affordable) {
  const w = 92;
  panel(ctx, cx - w / 2, y, w, 30, {
    radius: 15,
    fill: affordable ? 'rgba(36,28,6,0.95)' : 'rgba(34,10,16,0.95)',
    stroke: affordable ? COLORS.gold : COLORS.rose,
    lineWidth: 1.6,
  });
  drawGlyph(ctx, 'coin', cx - 26, y + 15, 17, affordable ? COLORS.gold : COLORS.rose);
  text(ctx, String(price), cx + 6, y + 16, {
    font: display(18, 700), color: affordable ? COLORS.gold : COLORS.rose, align: 'center', baseline: 'middle',
  });
}

/** Draw the trader. Returns the boxes for cards, relics, services and the exit. */
export function drawShop(ctx, state) {
  const { run, shop, time, hovered = null } = state;
  drawWater(ctx, time, { depth: run.depth, floor: 648, top: 0 });
  ctx.fillStyle = 'rgba(3,9,16,0.62)';
  ctx.fillRect(0, 0, 1280, 720);

  text(ctx, 'THE BARNACLE TRADER', 640, HUD_H + 40, {
    font: display(36, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 6,
    shadow: 'rgba(255,207,92,0.3)', shadowBlur: 20,
  });
  text(ctx, 'HE HAS BEEN DOWN HERE LONGER THAN THE ORRERY HAS', 640, HUD_H + 68, {
    font: display(13, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2.2,
  });

  const cards = rowLayout(shop.cards.map((entry) => entry.card), { centerX: 500, y: 300, gap: 16, scale: 0.9 });
  cards.forEach((place, i) => {
    const entry = shop.cards[i];
    const sold = shop.bought.includes(`card:${i}`);
    const affordable = run.gold >= entry.price && !sold;
    const lifted = hovered === `card:${i}` && affordable;
    drawCard(ctx, place.card, {
      cx: place.cx, cy: place.cy - (lifted ? 14 : 0), scale: place.scale * (lifted ? 1.05 : 1), rot: 0,
    }, { dim: sold || !affordable, keyLabel: i + 1 });
    if (sold) {
      text(ctx, 'SOLD', place.cx, place.cy, {
        font: display(24, 700), color: COLORS.rose, align: 'center', baseline: 'middle', letterSpacing: 3,
      });
    } else {
      priceTag(ctx, place.cx, place.cy + 108, entry.price, run.gold >= entry.price);
    }
    place.key = `card:${i}`;
    place.price = entry.price;
    place.sold = sold;
  });

  // Relics.
  const relicBoxes = [];
  shop.relics.forEach((entry, i) => {
    const x = 900;
    const y = 196 + i * 110;
    const sold = shop.bought.includes(`relic:${i}`);
    const affordable = run.gold >= entry.price && !sold;
    panel(ctx, x, y, 344, 92, {
      radius: 10,
      fill: 'rgba(8,18,30,0.94)',
      stroke: sold ? COLORS.inkFaint : entry.relic.color,
      lineWidth: 2,
      alpha: sold ? 0.5 : 1,
      glow: hovered === `relic:${i}` && affordable ? `${entry.relic.color}66` : null,
    });
    drawGlyph(ctx, entry.relic.glyph, x + 40, y + 36, 32, sold ? COLORS.inkFaint : entry.relic.color);
    text(ctx, entry.relic.name.toUpperCase(), x + 72, y + 24, {
      font: display(18, 700), color: sold ? COLORS.inkFaint : COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 1,
    });
    text(ctx, entry.relic.text, x + 72, y + 48, {
      font: body(13.5, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', maxWidth: 256,
    });
    if (sold) {
      text(ctx, 'SOLD', x + 300, y + 74, { font: display(16, 700), color: COLORS.rose, align: 'right', baseline: 'middle' });
    } else {
      priceTag(ctx, x + 288, y + 58, entry.price, run.gold >= entry.price);
    }
    relicBoxes.push({ key: `relic:${i}`, box: { x, y, w: 344, h: 92 }, entry, sold });
  });

  // Services.
  const serviceBoxes = [];
  shop.services.forEach((service, i) => {
    const x = 900;
    const y = 420 + i * 70;
    const used = shop.bought.includes(`service:${service.id}`);
    const affordable = run.gold >= service.price && !used;
    panel(ctx, x, y, 344, 58, {
      radius: 10,
      fill: used ? 'rgba(10,20,32,0.8)' : 'rgba(12,30,26,0.94)',
      stroke: used ? COLORS.inkFaint : affordable ? '#53d98c' : COLORS.rose,
      lineWidth: 1.8,
    });
    text(ctx, service.label.toUpperCase(), x + 18, y + 20, {
      font: display(15, 700), color: used ? COLORS.inkFaint : COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 1.2,
    });
    text(ctx, used ? 'ALREADY DONE' : `${service.price} GOLD`, x + 18, y + 42, {
      font: display(13, 600), color: used ? COLORS.inkFaint : affordable ? COLORS.gold : COLORS.rose, align: 'left', baseline: 'middle', letterSpacing: 1.4,
    });
    text(ctx, String(i + 6), x + 316, y + 29, {
      font: display(17, 700), color: COLORS.inkFaint, align: 'center', baseline: 'middle',
    });
    serviceBoxes.push({ key: `service:${service.id}`, box: { x, y, w: 344, h: 58 }, service, used });
  });

  const leave = { x: 900, y: 576, w: 344, h: 52 };
  panel(ctx, leave.x, leave.y, leave.w, leave.h, {
    radius: 10, fill: 'rgba(10,20,32,0.92)', stroke: COLORS.inkDim, lineWidth: 1.8,
  });
  text(ctx, 'BACK TO THE CHART  [ESC]', leave.x + leave.w / 2, leave.y + leave.h / 2, {
    font: display(17, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 1.8,
  });

  text(ctx, '1-5 BUY A CARD     6-7 SERVICES     ESC LEAVE', 44, 664, {
    font: display(13, 600), color: COLORS.inkFaint, align: 'left', baseline: 'middle', letterSpacing: 1.6,
  });

  drawHud(ctx, run, { label: `SEED ${run.seed}` });
  return { cards, relics: relicBoxes, services: serviceBoxes, leave };
}
