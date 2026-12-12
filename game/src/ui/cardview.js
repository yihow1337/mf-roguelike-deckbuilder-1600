// A card, as the player sees it: frame, cost gem, name, illustration, type strip and rules text,
// plus the fan the hand is laid out in.
//
// Everything is sized from CARD_W/CARD_H so the same function draws a card in the hand, in a
// reward row, on a shop shelf and in the deck list. Tide clauses are printed with an up or down
// triangle in the tide's own colour, because the whole game turns on reading them.

import { drawCardArt } from './cardart.js';
import { body, clamp, COLORS, display, panel, roundRectPath, SCHOOLS, text, vertical, widthOf, wrap } from './theme.js';
import { costOf, nameOf, textOf, valuesOf } from '../content/cards.js';

export const CARD_W = 152;
export const CARD_H = 214;

const RARITY_COLOR = {
  starter: '#5d748c', common: '#9fb7cc', uncommon: '#52a9ff', rare: '#ffcf5c', curse: '#ff5d84',
};

const TYPE_LABEL = { attack: 'ATTACK', skill: 'SKILL', power: 'POWER', curse: 'CURSE' };

/** Shrink a name until it fits the plate. */
function nameFont(ctx, label, maxWidth) {
  for (let size = 19; size >= 12; size -= 1) {
    const font = display(size, 600);
    if (widthOf(ctx, label, font) <= maxWidth) return font;
  }
  return display(12, 600);
}

/** The energy gem in the corner: the number you pay. */
function drawCostGem(ctx, cost, x, y, radius, school) {
  const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.4, 1, x, y, radius * 1.2);
  grad.addColorStop(0, '#dff3ff');
  grad.addColorStop(0.4, '#4fb9ff');
  grad.addColorStop(1, '#0b3b63');
  ctx.save();
  ctx.shadowColor = 'rgba(79,185,255,0.8)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(232,246,255,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, cost < 0 ? '-' : String(cost), x, y + 1, {
    font: display(radius * 1.45, 700), color: '#07243c', align: 'center', baseline: 'middle',
  });
  void school;
}

/** One card face. `placement` is a centre, a scale and a tilt; everything else is derived. */
export function drawCard(ctx, instance, placement, options = {}) {
  const { cx, cy, scale = 1, rot = 0 } = placement;
  const {
    playable = true, selected = false, hovered = false, keyLabel = null, dim = false, showCount = 0,
  } = options;
  const school = SCHOOLS[instance.def.school] ?? SCHOOLS.glass;
  const rim = instance.upgraded ? COLORS.gold : school.rim;
  const w = CARD_W;
  const h = CARD_H;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);
  if (dim) ctx.globalAlpha = 0.5;

  // Drop shadow and the lit rim that marks a selected card.
  ctx.save();
  ctx.shadowColor = selected ? rim : 'rgba(2,6,12,0.85)';
  ctx.shadowBlur = selected ? 30 : 18;
  ctx.shadowOffsetY = selected ? 0 : 8;
  roundRectPath(ctx, 0, 0, w, h, 12);
  ctx.fillStyle = '#060e18';
  ctx.fill();
  ctx.restore();

  // Body.
  roundRectPath(ctx, 0, 0, w, h, 12);
  ctx.fillStyle = vertical(ctx, 0, h, [[0, school.mid], [0.42, school.deep], [1, '#050a12']]);
  ctx.fill();
  roundRectPath(ctx, 2, 2, w - 4, h - 4, 10);
  ctx.strokeStyle = rim;
  ctx.lineWidth = selected || hovered ? 3 : 2;
  ctx.stroke();
  if (instance.upgraded) {
    roundRectPath(ctx, 5, 5, w - 10, h - 10, 8);
    ctx.strokeStyle = 'rgba(255,207,92,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Name plate.
  panel(ctx, 9, 30, w - 18, 26, { radius: 5, fill: 'rgba(3,9,16,0.72)', stroke: 'rgba(255,255,255,0.08)', lineWidth: 1 });
  const label = nameOf(instance);
  text(ctx, label, w / 2, 44, {
    font: nameFont(ctx, label, w - 30), color: instance.upgraded ? COLORS.gold : COLORS.ink, align: 'center', baseline: 'middle',
  });

  drawCardArt(ctx, instance, { x: 11, y: 62, w: w - 22, h: 76 });

  // Type strip.
  text(ctx, TYPE_LABEL[instance.def.type] ?? 'CARD', w / 2, 150, {
    font: display(11, 600), color: school.ink, align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(14, 158.5);
  ctx.lineTo(w - 14, 158.5);
  ctx.stroke();

  // Rules text, with the tide clauses picked out.
  const rulesFont = body(13.5, 600);
  const lines = [];
  for (const raw of textOf(instance).split('\n')) {
    for (const line of wrap(ctx, raw, w - 26, rulesFont)) {
      lines.push({ raw: line, tide: raw.startsWith('^') ? 'high' : raw.startsWith('v ') ? 'low' : null });
    }
  }
  // The text box is 166..208: three lines fit at full size, four tighten up rather than spill.
  const shown = lines.slice(0, 4);
  const step = shown.length >= 4 ? 13 : 15;
  const tight = shown.length >= 4 ? body(12, 600) : rulesFont;
  const startY = 183 - ((shown.length - 1) * step) / 2;
  shown.forEach((line, i) => {
    const glyph = line.raw.replace(/^\^ /, '▲ ').replace(/^v /, '▼ ');
    text(ctx, glyph, w / 2, startY + i * step, {
      font: tight,
      color: line.tide === 'high' ? COLORS.tideHigh : line.tide === 'low' ? COLORS.tideLow : '#d7e7f4',
      align: 'center',
      baseline: 'middle',
    });
  });

  drawCostGem(ctx, costOf(instance), 19, 19, 16, school);

  // Rarity pip and the key that plays it.
  ctx.beginPath();
  ctx.arc(15, h - 12, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = RARITY_COLOR[instance.def.rarity] ?? '#9fb7cc';
  ctx.fill();
  if (keyLabel !== null) {
    panel(ctx, w - 36, 6, 28, 26, { radius: 6, fill: 'rgba(5,12,20,0.9)', stroke: 'rgba(146,173,198,0.6)', lineWidth: 1.5 });
    text(ctx, String(keyLabel), w - 22, 19, {
      font: display(16, 700), color: COLORS.inkDim, align: 'center', baseline: 'middle',
    });
  }
  if (showCount > 1) {
    panel(ctx, w - 40, h - 32, 32, 24, { radius: 6, fill: 'rgba(5,12,20,0.92)', stroke: rim, lineWidth: 1.5 });
    text(ctx, `x${showCount}`, w - 24, h - 19, { font: display(14, 700), color: COLORS.ink, align: 'center', baseline: 'middle' });
  }
  if (!playable) {
    roundRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = 'rgba(3,8,14,0.6)';
    ctx.fill();
    text(ctx, 'NO ENERGY', w / 2, h / 2, {
      font: display(16, 700), color: COLORS.rose, align: 'center', baseline: 'middle', letterSpacing: 1.6,
    });
  }
  ctx.restore();
}

/**
 * Where the cards in hand sit: a shallow fan, centred, overlapping more as the hand fills, with
 * the hovered or selected card lifted clear of its neighbours.
 */
export function layoutHand(hand, options = {}) {
  const { selected = -1, hovered = -1, centerX = 600, baseY = 584 } = options;
  const n = hand.length;
  // The fan never reaches the energy orb on the left or the end-turn key on the right: it packs
  // tighter instead, which is also how a full hand should feel.
  const spacing = n <= 1 ? 0 : Math.min(150, 748 / (n - 1));
  const placements = [];
  for (let i = 0; i < n; i += 1) {
    const offset = i - (n - 1) / 2;
    const lifted = i === selected || i === hovered;
    const tilt = offset * (n > 1 ? 0.034 : 0);
    placements.push({
      card: hand[i],
      index: i,
      cx: centerX + offset * spacing,
      cy: baseY + Math.abs(offset) ** 2 * 1.5 - (lifted ? 38 : 0),
      scale: lifted ? 1.07 : 1,
      rot: lifted ? tilt * 0.25 : tilt,
      box: null,
    });
  }
  for (const place of placements) {
    const w = CARD_W * place.scale;
    const h = CARD_H * place.scale;
    place.box = { x: place.cx - w / 2, y: place.cy - h / 2, w, h };
  }
  return placements;
}

/** Topmost card under the pointer: later cards are drawn over earlier ones, so search backwards. */
export function cardAt(placements, point) {
  for (let i = placements.length - 1; i >= 0; i -= 1) {
    const box = placements[i].box;
    if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) return placements[i];
  }
  return null;
}

/** A compact row of cards (rewards, shop shelves, the deck list). */
export function rowLayout(cards, options = {}) {
  const { centerX = 640, y = 360, gap = 24, scale = 1 } = options;
  const step = CARD_W * scale + gap;
  const total = cards.length * step - gap;
  return cards.map((card, i) => {
    const cx = centerX - total / 2 + step * i + (CARD_W * scale) / 2;
    return {
      card,
      index: i,
      cx,
      cy: y,
      scale,
      rot: 0,
      box: { x: cx - (CARD_W * scale) / 2, y: y - (CARD_H * scale) / 2, w: CARD_W * scale, h: CARD_H * scale },
    };
  });
}

/** A short line about a card for tooltips and lists: "Attack - 1 energy - uncommon". */
export function cardSubtitle(instance) {
  const v = valuesOf(instance);
  const cost = costOf(instance);
  const pieces = [TYPE_LABEL[instance.def.type] ?? 'CARD', cost < 0 ? 'unplayable' : `${cost} energy`, instance.def.rarity];
  if (v.hits > 1) pieces.push(`${v.hits} hits`);
  return pieces.join('  -  ');
}

export function clampScale(value) {
  return clamp(value, 0.5, 1.4);
}
