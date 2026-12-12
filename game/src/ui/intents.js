// The intent banner: what a creature will do to you next turn, big enough to read before you
// commit a card.
//
// The number shown is the damage that will actually land -- the move's base damage after its own
// Resolve and Weak and after your Vulnerable -- so planning against it is exact. A multi-hit shows
// "9 x2", a defend shows the Block it will raise, a curse names the status it will apply.

import { drawGlyph, INTENT_LOOK } from './icons.js';
import { COLORS, display, panel, text, widthOf } from './theme.js';
import { statusOf } from '../rules/statuses.js';

/** The headline on an intent banner: the number, and the small print under it. */
function intentReadout(combat, enemy) {
  const move = enemy.move;
  if (!move) return { big: '?', small: 'UNKNOWN', look: INTENT_LOOK.wait };
  const look = INTENT_LOOK[move.kind] ?? INTENT_LOOK.wait;
  if (move.dmg) {
    const { each, hits } = combat.intentDamage(enemy);
    return { big: hits > 1 ? `${each} x${hits}` : `${each}`, small: move.block ? `ATTACK + BLOCK ${move.block}` : look.label, look };
  }
  if (move.block) return { big: `${move.block}`, small: move.self ? 'DEFEND + EMPOWER' : 'DEFEND', look };
  if (move.player) {
    const parts = Object.entries(move.player).map(([id, n]) => `${statusOf(id).short} ${n}`);
    return { big: parts.join(' '), small: 'CURSE', look, textOnly: true };
  }
  if (move.heal) return { big: `+${move.heal}`, small: 'MEND', look };
  if (move.self) {
    const parts = Object.entries(move.self).map(([id, n]) => `${statusOf(id).short} +${n}`);
    return { big: parts.join(' '), small: 'EMPOWER', look, textOnly: true };
  }
  return { big: '-', small: look.label, look };
}

/**
 * Draw one creature's intent, centred at (cx, cy) with (cx, cy) the banner's middle. Returns its
 * box so the battle screen can hover it for a fuller explanation.
 */
export function drawIntent(ctx, combat, enemy, cx, cy, options = {}) {
  const { dim = false } = options;
  if (!enemy.alive) return null;
  const read = intentReadout(combat, enemy);
  const bigFont = display(read.textOnly ? 19 : 29, 700);
  const bigWidth = widthOf(ctx, read.big, bigFont);
  const w = Math.max(132, 60 + bigWidth + 22);
  const h = 48;
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;
  panel(ctx, x, y, w, h, {
    radius: 9,
    fill: 'rgba(7,16,26,0.92)',
    stroke: read.look.color,
    lineWidth: 2,
    glow: `${read.look.color}66`,
    glowBlur: 18,
  });
  drawGlyph(ctx, read.look.glyph, x + 27, y + h / 2 - 3, 30, read.look.color);
  text(ctx, read.big, x + 50, y + 18, {
    font: bigFont, color: COLORS.ink, align: 'left', baseline: 'middle', shadow: 'rgba(0,0,0,0.8)', shadowBlur: 6,
  });
  text(ctx, read.small, x + 50, y + 36, {
    font: display(11, 600), color: read.look.color, align: 'left', baseline: 'middle', letterSpacing: 1.4,
  });
  if (enemy.move && enemy.move.label) {
    text(ctx, enemy.move.label.toUpperCase(), cx, y + h + 11, {
      font: display(12, 500), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 1.2,
    });
  }
  ctx.restore();
  return { x, y, w, h: h + 18 };
}

/** The long form, for the hover tooltip: the move's name and everything it does. */
export function describeIntent(combat, enemy) {
  const move = enemy.move;
  if (!move) return 'Deciding...';
  const parts = [];
  if (move.dmg) {
    const { each, hits } = combat.intentDamage(enemy);
    parts.push(hits > 1 ? `deals ${each} damage ${hits} times` : `deals ${each} damage`);
  }
  if (move.block) parts.push(`raises ${move.block} Block`);
  if (move.heal) parts.push(`heals ${move.heal} HP`);
  for (const [id, n] of Object.entries(move.player ?? {})) parts.push(`applies ${n} ${statusOf(id).name} to you`);
  for (const [id, n] of Object.entries(move.self ?? {})) parts.push(`gains ${n} ${statusOf(id).name}`);
  return `${move.label}: ${parts.join(', ')}.`;
}
