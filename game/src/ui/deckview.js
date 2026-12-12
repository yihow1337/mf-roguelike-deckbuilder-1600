// The deck list, and the card picker it doubles as.
//
// Pressing D anywhere shows every card you own. A rest site or a trader can open the same grid in
// pick mode, where only the cards that may be tempered or scoured can be clicked.

import { drawScrim } from './background.js';
import { COLORS, display, panel, text } from './theme.js';
import { CARD_H, CARD_W, drawCard } from './cardview.js';
import { canUpgrade } from '../content/cards.js';

const SCALE = 0.62;
const COLUMNS = 8;

/** Grid positions for a deck list, sorted so a deck reads as a deck. */
export function deckLayout(cards, options = {}) {
  const { top = 180 } = options;
  const sorted = cards.slice().sort((a, b) => {
    const order = { attack: 0, skill: 1, power: 2, curse: 3 };
    return order[a.def.type] - order[b.def.type] || a.def.name.localeCompare(b.def.name);
  });
  const stepX = CARD_W * SCALE + 14;
  const stepY = CARD_H * SCALE + 16;
  return sorted.map((card, i) => {
    const column = i % COLUMNS;
    const row = Math.floor(i / COLUMNS);
    const rowCount = Math.min(COLUMNS, sorted.length - row * COLUMNS);
    const cx = 640 - ((rowCount - 1) * stepX) / 2 + column * stepX;
    const cy = top + row * stepY;
    return {
      card,
      index: i,
      cx,
      cy,
      scale: SCALE,
      rot: 0,
      box: { x: cx - (CARD_W * SCALE) / 2, y: cy - (CARD_H * SCALE) / 2, w: CARD_W * SCALE, h: CARD_H * SCALE },
    };
  });
}

/**
 * Draw the deck overlay. `mode` is null for a plain list, or 'temper'/'remove' to pick a card.
 * Returns the card boxes and the close button.
 */
export function drawDeckView(ctx, state) {
  const { run, mode = null, hovered = -1 } = state;
  drawScrim(ctx, 0.88);
  const heading = mode === 'temper' ? 'CHOOSE A CARD TO TEMPER' : mode === 'remove' ? 'CHOOSE A CARD TO SCOUR' : 'YOUR DECK';
  text(ctx, heading, 640, 72, {
    font: display(34, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 5,
    shadow: 'rgba(79,214,255,0.35)', shadowBlur: 20,
  });
  const summary = run.deckSummary();
  text(ctx, `${run.deck.length} CARDS  -  ${summary.attack ?? 0} ATTACK  -  ${summary.skill ?? 0} SKILL  -  ${summary.power ?? 0} POWER  -  ${summary.upgraded} TEMPERED`, 640, 104, {
    font: display(14, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2,
  });

  const placements = deckLayout(run.deck, { top: 184 });
  for (const place of placements) {
    const pickable = mode === null
      ? true
      : mode === 'temper' ? canUpgrade(place.card) : place.card.def.rarity !== 'starter' || run.deck.length > 5;
    const lifted = place.index === hovered && pickable && mode !== null;
    drawCard(ctx, place.card, {
      cx: place.cx, cy: place.cy - (lifted ? 10 : 0), scale: place.scale * (lifted ? 1.08 : 1), rot: 0,
    }, { dim: mode !== null && !pickable, hovered: lifted });
    place.pickable = pickable;
  }

  const close = { x: 540, y: 664, w: 200, h: 42 };
  panel(ctx, close.x, close.y, close.w, close.h, {
    radius: 10, fill: 'rgba(10,20,32,0.95)', stroke: COLORS.inkDim, lineWidth: 1.6,
  });
  text(ctx, mode === null ? 'CLOSE  [D]' : 'CANCEL  [ESC]', close.x + close.w / 2, close.y + close.h / 2, {
    font: display(16, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 2,
  });
  return { cards: placements, close };
}
