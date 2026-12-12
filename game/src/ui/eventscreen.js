// The rooms that ask a question instead of attacking: events and rest sites.
//
// Both are the same shape -- a title, some flavour, two or three choices with what each one costs
// you -- so they share one renderer, and the outcome is printed back in the same plate.

import { drawWater } from './background.js';
import { drawHud, HUD_H } from './hud.js';
import { drawGlyph } from './icons.js';
import { body, COLORS, display, panel, text, wrap } from './theme.js';

const EVENT_GLYPH = {
  reliquary: 'gear', statue: 'drop', vent: 'flame', choir: 'wave', broker: 'coin', cartographer: 'compass',
  rest: 'flame',
};

/** A wide choice button. Returns its box. */
function drawChoice(ctx, choice, x, y, w, options = {}) {
  const { hovered = false, index = 0, enabled = true } = options;
  const h = 74;
  panel(ctx, x, y, w, h, {
    radius: 10,
    fill: !enabled ? 'rgba(10,18,28,0.8)' : hovered ? 'rgba(16,52,44,0.96)' : 'rgba(9,24,36,0.94)',
    stroke: !enabled ? COLORS.inkFaint : hovered ? '#53d98c' : COLORS.edgeLit,
    lineWidth: 2,
    glow: hovered && enabled ? 'rgba(83,217,140,0.45)' : null,
  });
  panel(ctx, x + 14, y + 20, 34, 34, {
    radius: 8, fill: 'rgba(4,12,20,0.9)', stroke: enabled ? COLORS.gold : COLORS.inkFaint, lineWidth: 1.5,
  });
  text(ctx, String(index + 1), x + 31, y + 38, {
    font: display(18, 700), color: enabled ? COLORS.gold : COLORS.inkFaint, align: 'center', baseline: 'middle',
  });
  text(ctx, choice.label.toUpperCase(), x + 62, y + 28, {
    font: display(20, 700), color: enabled ? COLORS.ink : COLORS.inkFaint, align: 'left', baseline: 'middle', letterSpacing: 1.2,
  });
  text(ctx, enabled ? choice.detail : `${choice.detail}  (not enough gold)`, x + 62, y + 52, {
    font: body(15, 600), color: enabled ? COLORS.inkDim : COLORS.inkFaint, align: 'left', baseline: 'middle', maxWidth: w - 80,
  });
  return { x, y, w, h };
}

/**
 * Draw a choice room. `room` is { title, flavor, art, choices, result }: with a result set, the
 * choices are replaced by the outcome and a continue key.
 */
export function drawChoiceRoom(ctx, state) {
  const { run, room, time, hovered = -1 } = state;
  drawWater(ctx, time, { depth: run.depth, floor: 660, top: 0 });
  ctx.fillStyle = 'rgba(3,9,16,0.66)';
  ctx.fillRect(0, 0, 1280, 720);

  const glyph = EVENT_GLYPH[room.art] ?? 'question';
  ctx.save();
  ctx.globalAlpha = 0.1;
  drawGlyph(ctx, glyph, 640, 400, 520, COLORS.azure);
  ctx.restore();

  text(ctx, room.title.toUpperCase(), 640, HUD_H + 52, {
    font: display(40, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 5,
    shadow: 'rgba(82,169,255,0.4)', shadowBlur: 24,
  });
  text(ctx, `DEPTH ${run.depth}`, 640, HUD_H + 84, {
    font: display(14, 600), color: COLORS.azure, align: 'center', baseline: 'middle', letterSpacing: 3,
  });

  const flavorFont = body(19, 600);
  const lines = wrap(ctx, room.flavor, 820, flavorFont);
  lines.forEach((line, i) => {
    text(ctx, line, 640, 220 + i * 28, {
      font: flavorFont, color: '#cfe2f2', align: 'center', baseline: 'middle',
    });
  });

  const boxes = [];
  if (room.result) {
    const resultLines = wrap(ctx, room.result, 760, body(19, 600));
    panel(ctx, 300, 356, 680, 70 + resultLines.length * 26, {
      radius: 10, fill: 'rgba(8,20,32,0.95)', stroke: COLORS.gold, lineWidth: 2, glow: 'rgba(255,207,92,0.3)',
    });
    resultLines.forEach((line, i) => {
      text(ctx, line, 640, 392 + i * 26, { font: body(19, 600), color: COLORS.ink, align: 'center', baseline: 'middle' });
    });
    text(ctx, 'ENTER  -  BACK TO THE CHART', 640, 392 + resultLines.length * 26 + 22, {
      font: display(15, 700), color: COLORS.gold, align: 'center', baseline: 'middle', letterSpacing: 2.4,
    });
  } else {
    room.choices.forEach((choice, i) => {
      const enabled = typeof choice.enabled === 'function' ? choice.enabled(run) : true;
      boxes.push({
        index: i,
        enabled,
        ...drawChoice(ctx, choice, 340, 338 + i * 88, 600, { hovered: hovered === i, index: i, enabled }),
      });
    });
  }

  drawHud(ctx, run, { label: `SEED ${run.seed}` });
  return { choices: boxes };
}

/** A rest site, as a choice room. */
export function restRoom(options) {
  return {
    title: 'Tideglass Rest',
    art: 'rest',
    flavor: 'A pocket of trapped air under a shelf of glass. The water hums. You have an hour before the depth notices you.',
    choices: options.map((option) => ({ label: option.label, detail: option.detail, id: option.id })),
    result: null,
  };
}
