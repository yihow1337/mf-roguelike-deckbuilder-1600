// The fight, drawn: the diver on the left, the creatures and their intents on the right, the Tide
// plate between them, and along the bottom the energy orb, the draw and discard piles, the hand
// and the end-turn key.
//
// drawBattle() returns every region the pointer can hit (cards, creatures, piles, buttons), so
// input.js can stay a thin translation layer and this file owns the layout alone.

import { drawWater } from './background.js';
import { drawBlockBadge, drawDiver } from './diverart.js';
import { drawEnemy, TIER_SIZE } from './enemyart.js';
import { drawHud, HUD_H } from './hud.js';
import { drawGlyph } from './icons.js';
import { drawIntent } from './intents.js';
import { drawEnemyPlate, drawPlayerPlate } from './plates.js';
import { cardAt, drawCard, layoutHand } from './cardview.js';
import { bloom, body, clamp, COLORS, diamond, display, easeOut, panel, roundRectPath, text, widthOf } from './theme.js';
import { costOf } from '../content/cards.js';

const FLOOR_Y = 420;
const PLAYER_X = 196;
const SLOTS = { 1: [848], 2: [722, 988], 3: [644, 846, 1048] };

/** Where each creature stands, and where its banner and plate go. */
export function enemyLayout(combat) {
  const alive = combat.enemies;
  const slots = SLOTS[Math.min(3, alive.length)] ?? SLOTS[3];
  return alive.map((enemy, i) => {
    const size = TIER_SIZE[enemy.tier] ?? 172;
    const cy = enemy.tier === 'boss' ? 318 : 346;
    const cx = alive.length === 1 ? slots[0] : slots[Math.min(i, slots.length - 1)];
    return {
      enemy,
      cx,
      cy,
      size,
      bannerY: cy - size * 0.52 - 40,
      plateTop: enemy.tier === 'boss' ? cy + 54 : cy + size * 0.26 + 10,
      box: { x: cx - size * 0.42, y: cy - size * 0.9, w: size * 0.84, h: size * 1.2 },
    };
  });
}

/** The energy orb: the counter the whole turn is spent out of. */
function drawEnergyOrb(ctx, combat, cx, cy) {
  const radius = 42;
  bloom(ctx, cx, cy, radius * 2.1, 'rgba(79,185,255,0.45)', 0.85);
  const grad = ctx.createRadialGradient(cx - 14, cy - 18, 2, cx, cy, radius);
  grad.addColorStop(0, '#f2fbff');
  grad.addColorStop(0.42, '#49b4ff');
  grad.addColorStop(1, '#07243f');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#bfe6ff';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, String(combat.energy), cx - 2, cy - 2, {
    font: display(40, 700), color: '#042338', align: 'center', baseline: 'middle',
  });
  text(ctx, `/ ${combat.energyMax}`, cx + 1, cy + 22, {
    font: display(15, 600), color: 'rgba(4,35,56,0.85)', align: 'center', baseline: 'middle',
  });
  text(ctx, 'ENERGY', cx, cy + radius + 18, {
    font: display(15, 700), color: COLORS.azure, align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });
}

/** A pile: a stack of cards with its count, labelled DECK or DISCARD. */
function drawPile(ctx, label, count, cx, cy, color) {
  for (let i = 2; i >= 0; i -= 1) {
    panel(ctx, cx - 23 + i * 2.5, cy - 30 + i * 2.5, 46, 60, {
      radius: 6, fill: i === 0 ? '#12293f' : '#0a1828', stroke: color, lineWidth: 1.5, alpha: 1 - i * 0.18,
    });
  }
  text(ctx, String(count), cx, cy, {
    font: display(24, 700), color: COLORS.ink, align: 'center', baseline: 'middle', shadow: 'rgba(0,0,0,0.8)', shadowBlur: 6,
  });
  text(ctx, label, cx, cy + 44, {
    font: display(14, 700), color, align: 'center', baseline: 'middle', letterSpacing: 1.8,
  });
  return { x: cx - 26, y: cy - 34, w: 52, h: 68 };
}

/** The Tide plate: which way the tide stands, and what it is doing for you this turn. */
function drawTidePlate(ctx, combat, cx, cy, fx) {
  const high = combat.isHigh();
  const color = high ? COLORS.tideHigh : COLORS.tideLow;
  const label = high ? 'HIGH TIDE' : 'LOW TIDE';
  const rule = high ? 'YOUR ATTACKS +2' : 'YOUR BLOCK +2';
  const w = 268;
  const pulse = fx ? Math.max(0, fx.tideFlash) : 0;
  panel(ctx, cx - w / 2, cy - 27, w, 54, {
    radius: 10,
    fill: 'rgba(6,16,26,0.9)',
    stroke: color,
    lineWidth: 2 + pulse * 2,
    glow: `${color}${pulse > 0.2 ? 'aa' : '55'}`,
    glowBlur: 18 + pulse * 26,
  });
  drawGlyph(ctx, high ? 'up' : 'down', cx - w / 2 + 28, cy, 26, color);
  text(ctx, label, cx - w / 2 + 50, cy - 9, {
    font: display(21, 700), color, align: 'left', baseline: 'middle', letterSpacing: 2.2,
  });
  text(ctx, rule, cx - w / 2 + 50, cy + 13, {
    font: display(13, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', letterSpacing: 1.4,
  });
  text(ctx, `TURN ${combat.turn}`, cx + w / 2 - 14, cy, {
    font: display(14, 700), color: COLORS.inkFaint, align: 'right', baseline: 'middle', letterSpacing: 1.2,
  });
}

/** The end-turn key. */
function drawEndTurn(ctx, cx, cy, hovered, busy) {
  const w = 186;
  const h = 58;
  const box = { x: cx - w / 2, y: cy - h / 2, w, h };
  panel(ctx, box.x, box.y, w, h, {
    radius: 10,
    fill: busy ? 'rgba(10,20,32,0.9)' : hovered ? 'rgba(42,96,66,0.95)' : 'rgba(18,54,40,0.92)',
    stroke: busy ? COLORS.inkFaint : '#53d98c',
    lineWidth: 2,
    glow: hovered && !busy ? 'rgba(83,217,140,0.6)' : null,
  });
  text(ctx, 'END TURN', cx, cy - 7, {
    font: display(21, 700), color: busy ? COLORS.inkFaint : '#d8ffe8', align: 'center', baseline: 'middle', letterSpacing: 2,
  });
  text(ctx, 'SPACE', cx, cy + 15, {
    font: display(12, 600), color: busy ? COLORS.inkFaint : '#8fdcb0', align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });
  return box;
}

/** The reticle over the creature a targeted card would hit. */
function drawTargetRing(ctx, place, time) {
  const { cx, cy, size } = place;
  const pulse = 0.5 + Math.sin(time * 6) * 0.5;
  ctx.save();
  ctx.strokeStyle = COLORS.coral;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.45 + pulse * 0.45;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.ellipse(cx, cy - size * 0.02, size * 0.44, size * 0.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The last played card, flying from the hand toward whatever it hit. */
function drawPlayedCard(ctx, fx) {
  const played = fx.lastCard;
  if (!played) return;
  const age = fx.time - played.at;
  if (age > 0.42) return;
  const t = easeOut(clamp(age / 0.42, 0, 1));
  const toX = played.target ? 862 : 600;
  const toY = played.target ? 330 : 300;
  ctx.save();
  ctx.globalAlpha = 1 - t;
  drawCard(ctx, played.card, {
    cx: 600 + (toX - 600) * t,
    cy: 600 + (toY - 600) * t,
    scale: 1 - t * 0.35,
    rot: t * 0.25,
  }, { playable: true });
  ctx.restore();
}

/** The recent lines of the fight, small, top left. */
function drawLog(ctx, combat) {
  const lines = combat.log.slice(-3);
  lines.forEach((line, i) => {
    text(ctx, line, 18, HUD_H + 22 + i * 17, {
      font: body(13.5, 600), color: i === lines.length - 1 ? COLORS.inkDim : COLORS.inkFaint, align: 'left', baseline: 'middle',
    });
  });
}

const HINTS = ['1-9 PLAY A CARD', 'TAB SWITCH TARGET', 'D DECK LIST'];

/**
 * Draw one frame of the fight. `state` carries the run, the combat, the effects layer, the current
 * selection and the pointer; the return value is the frame's hit regions.
 */
export function drawBattle(ctx, state) {
  const { run, combat, fx, time, dt = 0, selected = -1, hovered = -1, pointer = { x: -1, y: -1 }, targetIndex = 0, busy = false } = state;
  const shake = fx.offset();

  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawWater(ctx, time, { depth: run.depth, floor: FLOOR_Y, top: HUD_H });

  const places = enemyLayout(combat);
  const selectedCard = selected >= 0 ? combat.piles.hand[selected] : null;
  const needsTarget = selectedCard ? selectedCard.def.target === 'enemy' : false;
  const livingPlaces = places.filter((p) => p.enemy.alive);
  const aimed = needsTarget && livingPlaces.length > 0 ? livingPlaces[targetIndex % livingPlaces.length] : null;

  // The diver.
  drawDiver(ctx, PLAYER_X, FLOOR_Y - 24, 226, time, { block: combat.player.block });
  drawBlockBadge(ctx, PLAYER_X + 92, FLOOR_Y - 138, combat.player.block);
  drawPlayerPlate(ctx, combat.player, PLAYER_X, FLOOR_Y - 16);

  // The creatures: sprite, plate, then the intent banner over everything.
  for (const place of places) {
    drawEnemy(ctx, place.enemy, place.cx, place.cy, time, dt);
    if (place.enemy.alive) drawEnemyPlate(ctx, place.enemy, place.cx, place.plateTop);
  }
  if (aimed) drawTargetRing(ctx, aimed, time);
  for (const place of places) {
    if (!place.enemy.alive) continue;
    drawIntent(ctx, combat, place.enemy, place.cx, place.bannerY, { dim: busy });
  }

  drawTidePlate(ctx, combat, 596, HUD_H + 42, fx);
  drawLog(ctx, combat);

  // Effects over the arena.
  fx.drawRings(ctx, (target) => anchorOf(target, places));
  fx.drawMotes(ctx);
  fx.drawNumbers(ctx);
  ctx.restore();

  // The hand and its furniture sit outside the shake, so the board never feels loose.
  ctx.fillStyle = 'rgba(3,9,16,0.6)';
  ctx.fillRect(0, 478, 1280, 242);
  const divider = ctx.createLinearGradient(0, 477, 1280, 477);
  divider.addColorStop(0, 'rgba(47,107,147,0)');
  divider.addColorStop(0.5, 'rgba(47,107,147,0.8)');
  divider.addColorStop(1, 'rgba(47,107,147,0)');
  ctx.fillStyle = divider;
  ctx.fillRect(0, 476, 1280, 2);

  drawEnergyOrb(ctx, combat, 70, 548);
  const deckBox = drawPile(ctx, 'DECK', combat.piles.drawPile.length, 62, 650, COLORS.azure);
  const discardBox = drawPile(ctx, 'DISCARD', combat.piles.discardPile.length, 1218, 650, COLORS.violet);

  const placements = layoutHand(combat.piles.hand, { selected, hovered });
  for (const place of placements) {
    const card = place.card;
    drawCard(ctx, card, place, {
      playable: combat.canPlay(card),
      selected: place.index === selected,
      hovered: place.index === hovered,
      keyLabel: place.index < 9 ? place.index + 1 : null,
    });
  }
  drawPlayedCard(ctx, fx);

  const endBox = drawEndTurn(ctx, 1166, 540, pointer.x > 1072 && pointer.y > 510 && pointer.y < 570, busy);
  HINTS.forEach((line, i) => {
    text(ctx, line, 1166, 596 + i * 19, {
      font: display(12, 600), color: 'rgba(146,173,198,0.8)', align: 'center', baseline: 'middle', letterSpacing: 1.3,
    });
  });
  drawHud(ctx, run, { label: `SEED ${run.seed}` });
  fx.drawBanners(ctx, 1280, 214);

  if (combat.piles.exhaustPile.length > 0) {
    text(ctx, `EXHAUST ${combat.piles.exhaustPile.length}`, 1218, 706, {
      font: display(12, 600), color: COLORS.inkFaint, align: 'center', baseline: 'middle', letterSpacing: 1.4,
    });
  }

  return {
    cards: placements,
    enemies: places,
    endTurn: endBox,
    deck: deckBox,
    discard: discardBox,
    cardAt: (point) => cardAt(placements, point),
    aimed,
  };
}

/** Where a damage number for this combatant should float from. */
export function anchorOf(target, places) {
  if (!target) return { x: 640, y: 300 };
  const found = places.find((p) => p.enemy === target);
  if (found) return { x: found.cx, y: found.cy - found.size * 0.08 };
  return { x: PLAYER_X + 38, y: FLOOR_Y - 150 };
}

export function battleAnchor(combat) {
  const places = enemyLayout(combat);
  return (target) => anchorOf(target, places);
}

export function hintWidth(ctx) {
  return Math.max(...HINTS.map((line) => widthOf(ctx, line, display(12, 600))));
}

export { FLOOR_Y, PLAYER_X };
