// Name plates: the hit point bar under a creature, the small shield that shows its Block, and the
// row of status chips that says what is stuck to it.
//
// Both sides of the fight use these, so Vulnerable looks the same on you as it does on a boss.

import { drawGlyph } from './icons.js';
import { bar, COLORS, display, panel, text, widthOf } from './theme.js';
import { visibleStatuses } from '../rules/statuses.js';

const CHIP_H = 21;

/** One row of status chips, centred on cx. Returns the boxes so they can be hovered. */
export function drawStatusChips(ctx, holder, cx, y, options = {}) {
  const { max = 7, font = display(12, 600) } = options;
  const chips = visibleStatuses(holder).slice(0, max);
  if (chips.length === 0) return [];
  const widths = chips.map((chip) => widthOf(ctx, `${chip.def.short} ${chip.n}`, font) + 16);
  const total = widths.reduce((sum, w) => sum + w + 5, -5);
  let x = cx - total / 2;
  const boxes = [];
  chips.forEach((chip, i) => {
    panel(ctx, x, y, widths[i], CHIP_H, {
      radius: 5,
      fill: 'rgba(6,14,24,0.92)',
      stroke: chip.def.color,
      lineWidth: 1.5,
    });
    text(ctx, `${chip.def.short} ${chip.n}`, x + widths[i] / 2, y + CHIP_H / 2 + 1, {
      font, color: chip.def.color, align: 'center', baseline: 'middle',
    });
    boxes.push({ x, y, w: widths[i], h: CHIP_H, chip });
    x += widths[i] + 5;
  });
  return boxes;
}

/** The little shield that shows standing Block next to a bar. */
export function drawBlockPip(ctx, cx, cy, block, radius = 15) {
  if (block <= 0) return;
  ctx.save();
  ctx.shadowColor = 'rgba(143,212,255,0.8)';
  ctx.shadowBlur = 14;
  drawGlyph(ctx, 'shield', cx, cy, radius * 2.3, '#8fd4ff');
  ctx.restore();
  text(ctx, String(block), cx, cy + 1, {
    font: display(radius * 1.2, 700), color: '#06243a', align: 'center', baseline: 'middle',
  });
}

/**
 * A creature's plate: tier tag, name, hit points and statuses, stacked downward from `top`.
 * Returns the y it finished at, so a caller can keep stacking.
 */
export function drawEnemyPlate(ctx, enemy, cx, top) {
  const wide = enemy.tier === 'boss' ? 232 : enemy.tier === 'elite' ? 184 : 152;
  let y = top;
  if (enemy.tier !== 'normal') {
    const tag = enemy.tier === 'boss' ? 'BOSS' : 'ELITE';
    const color = enemy.tier === 'boss' ? '#ff3b5c' : COLORS.rose;
    const w = widthOf(ctx, tag, display(12, 700)) + 20;
    panel(ctx, cx - w / 2, y, w, 19, { radius: 4, fill: 'rgba(40,6,16,0.9)', stroke: color, lineWidth: 1.5 });
    text(ctx, tag, cx, y + 10, { font: display(12, 700), color, align: 'center', baseline: 'middle', letterSpacing: 1.6 });
    y += 23;
  }
  text(ctx, enemy.name.toUpperCase(), cx, y + 9, {
    font: display(enemy.tier === 'boss' ? 20 : 16, 600),
    color: enemy.alive ? COLORS.ink : COLORS.inkFaint,
    align: 'center',
    baseline: 'middle',
    letterSpacing: 0.8,
    shadow: 'rgba(0,0,0,0.8)',
    shadowBlur: 6,
  });
  y += 21;
  bar(ctx, cx - wide / 2, y, wide, 16, enemy.hp / enemy.maxHp, {
    fill: '#a3202f', fillTop: '#ff5f52', track: '#140a0e', stroke: '#48202a', radius: 4,
  });
  text(ctx, `${enemy.hp} / ${enemy.maxHp}`, cx, y + 8.5, {
    font: display(13, 600), color: '#ffe8e4', align: 'center', baseline: 'middle', shadow: 'rgba(0,0,0,0.9)', shadowBlur: 4,
  });
  if (enemy.block > 0) drawBlockPip(ctx, cx - wide / 2 - 16, y + 8, enemy.block, 15);
  y += 24;
  drawStatusChips(ctx, enemy, cx, y);
  return y + CHIP_H + 4;
}

/** The diver's plate: her name, her hit points, her statuses. */
export function drawPlayerPlate(ctx, player, cx, top, options = {}) {
  const { name = 'THE GLASSBINDER', wide = 196 } = options;
  text(ctx, name, cx, top + 9, {
    font: display(17, 600), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 1.2,
    shadow: 'rgba(0,0,0,0.8)', shadowBlur: 6,
  });
  const y = top + 22;
  bar(ctx, cx - wide / 2, y, wide, 18, player.hp / player.maxHp, {
    fill: '#1f7a4c', fillTop: '#53d98c', track: '#0a1a14', stroke: '#235c45', radius: 4,
  });
  text(ctx, `${player.hp} / ${player.maxHp} HP`, cx, y + 9.5, {
    font: display(14, 600), color: '#e8fff2', align: 'center', baseline: 'middle', shadow: 'rgba(0,0,0,0.9)', shadowBlur: 4,
  });
  drawStatusChips(ctx, player, cx, y + 26);
  return y + 26 + CHIP_H;
}
