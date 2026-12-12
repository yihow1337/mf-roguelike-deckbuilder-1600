// The three screens that bracket a run: the title, the drowning and the victory.
//
// Both endings show the same record -- how deep you got, what you killed, what you carried and
// what your deck had become -- because that record is the run, and a roguelike should hand it back
// to you before it asks for another.

import { drawWater } from './background.js';
import { drawGlyph } from './icons.js';
import { drawCard, rowLayout } from './cardview.js';
import { bloom, body, COLORS, display, panel, text } from './theme.js';
import { relicById } from '../content/relics.js';
import { makeCard } from '../content/cards.js';

/** One statistic, in a framed tile. */
function statTile(ctx, label, value, x, y, w, color) {
  panel(ctx, x, y, w, 72, { radius: 9, fill: 'rgba(7,17,28,0.92)', stroke: COLORS.edge, lineWidth: 1.6 });
  text(ctx, String(value), x + w / 2, y + 28, {
    font: display(30, 700), color, align: 'center', baseline: 'middle',
  });
  text(ctx, label.toUpperCase(), x + w / 2, y + 55, {
    font: display(12, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 1.6,
  });
}

/** The title screen, with a fan of real cards under the logo. */
export function drawTitle(ctx, state) {
  const { time, seed } = state;
  drawWater(ctx, time, { depth: 2, floor: 600, top: 0 });
  ctx.fillStyle = 'rgba(3,9,16,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  bloom(ctx, 640, 180, 420, 'rgba(79,214,255,0.3)', 0.9);

  text(ctx, 'TIDEGLASS', 640, 150, {
    font: display(96, 700), color: '#eafcff', align: 'center', baseline: 'middle', letterSpacing: 18,
    shadow: 'rgba(79,214,255,0.65)', shadowBlur: 40,
  });
  text(ctx, 'DEPTHS OF THE SUNKEN ORRERY', 640, 212, {
    font: display(22, 600), color: COLORS.tideHigh, align: 'center', baseline: 'middle', letterSpacing: 9,
  });
  text(ctx, 'A ROGUELIKE DECKBUILDER  -  BUILD A DECK, READ EVERY INTENT, DIVE SIXTEEN DEPTHS', 640, 246, {
    font: display(14, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });

  const rules = [
    'THE TIDE FLIPS EVERY TURN: HIGH TIDE SHARPENS ATTACKS, LOW TIDE THICKENS BLOCK.',
    'HALF THE CARDS CHANGE WITH IT, SO THE ORDER YOU PLAY A HAND IN IS THE PUZZLE.',
    'EVERY CREATURE SHOWS EXACTLY WHAT IT WILL DO NEXT. PLAN AGAINST IT.',
    'SIXTEEN DEPTHS, TWO BOSSES, ONE CHART. DEATH ENDS THE RUN.',
  ];
  panel(ctx, 300, 282, 680, 118, { radius: 10, fill: 'rgba(5,14,24,0.88)', stroke: COLORS.edge, lineWidth: 1.6 });
  rules.forEach((line, i) => {
    text(ctx, line, 640, 306 + i * 24, {
      font: body(14.5, 600), color: i < 2 ? '#bfe6ff' : COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 0.6,
    });
  });

  const demo = ['undertow', 'fathom_bulwark', 'crestfall', 'moon_gear', 'hollow_mirror'].map((id, i) => makeCard(id, i === 2));
  const fan = rowLayout(demo, { centerX: 640, y: 540, gap: 22, scale: 0.92 });
  fan.forEach((place, i) => {
    const offset = i - (fan.length - 1) / 2;
    drawCard(ctx, place.card, {
      cx: place.cx,
      cy: place.cy + Math.abs(offset) ** 2 * 7,
      scale: place.scale,
      rot: offset * 0.07,
    }, {});
  });

  const pulse = 0.55 + Math.sin(time * 3) * 0.45;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER TO DIVE', 640, 426, {
    font: display(30, 700), color: COLORS.gold, align: 'center', baseline: 'middle', letterSpacing: 6,
    shadow: 'rgba(255,207,92,0.6)', shadowBlur: 24,
  });
  ctx.restore();
  text(ctx, 'MOUSE: CLICK A CARD, THEN A CREATURE     KEYS: 1-9 PLAY, TAB TARGET, SPACE END TURN, M MAP, D DECK', 640, 692, {
    font: display(13, 600), color: COLORS.inkFaint, align: 'center', baseline: 'middle', letterSpacing: 1.6,
  });
  text(ctx, `SEED ${seed}`, 1248, 32, {
    font: display(13, 600), color: COLORS.inkFaint, align: 'right', baseline: 'middle', letterSpacing: 1.4,
  });
  return {};
}

/** The end of a run, won or lost. */
export function drawEnd(ctx, state) {
  const { run, time, victory } = state;
  drawWater(ctx, time, { depth: victory ? 16 : run.depth, floor: 640, top: 0 });
  ctx.fillStyle = victory ? 'rgba(8,4,18,0.62)' : 'rgba(2,6,12,0.74)';
  ctx.fillRect(0, 0, 1280, 720);
  bloom(ctx, 640, 170, 460, victory ? 'rgba(255,207,92,0.35)' : 'rgba(201,52,74,0.3)', 0.9);

  text(ctx, victory ? 'THE ORRERY STOPS' : 'THE WATER CLOSES', 640, 118, {
    font: display(68, 700),
    color: victory ? '#fff3cf' : '#ffd9de',
    align: 'center',
    baseline: 'middle',
    letterSpacing: 10,
    shadow: victory ? 'rgba(255,207,92,0.7)' : 'rgba(201,52,74,0.7)',
    shadowBlur: 34,
  });
  text(ctx, victory
    ? 'SIXTEEN DEPTHS DOWN, THE ENGINE AT THE BOTTOM OF THE SEA IS QUIET'
    : `THE DIVE ENDED AT DEPTH ${run.depth} OF ${run.map.byDepth.length}`, 640, 162, {
    font: display(16, 600), color: victory ? COLORS.gold : COLORS.rose, align: 'center', baseline: 'middle', letterSpacing: 3,
  });

  const stats = [
    ['depth reached', `${run.depth}/${run.map.byDepth.length}`, COLORS.tideHigh],
    ['rooms cleared', run.stats.roomsCleared, COLORS.ink],
    ['fights won', run.stats.fights, COLORS.coral],
    ['bosses felled', run.stats.bosses, COLORS.violet],
    ['damage dealt', run.stats.damageDealt, COLORS.amber],
    ['cards played', run.stats.cardsPlayed, COLORS.azure],
    ['gold earned', run.stats.goldEarned, COLORS.gold],
  ];
  const tileW = 158;
  const gap = 14;
  const totalW = stats.length * tileW + (stats.length - 1) * gap;
  stats.forEach(([label, value, color], i) => {
    statTile(ctx, label, value, 640 - totalW / 2 + i * (tileW + gap), 198, tileW, color);
  });

  // Relics carried.
  text(ctx, 'RELICS CARRIED', 640, 300, {
    font: display(14, 700), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });
  if (run.relics.length === 0) {
    text(ctx, 'NONE', 640, 328, { font: display(16, 600), color: COLORS.inkFaint, align: 'center', baseline: 'middle', letterSpacing: 2 });
  } else {
    const step = 150;
    const total = run.relics.length * step - 20;
    run.relics.forEach((id, i) => {
      const relic = relicById(id);
      const x = 640 - total / 2 + i * step;
      drawGlyph(ctx, relic.glyph, x + 16, 330, 26, relic.color);
      text(ctx, relic.name.toUpperCase(), x + 34, 330, {
        font: display(12, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', letterSpacing: 0.8, maxWidth: 100,
      });
    });
  }

  // The deck it ended as.
  const summary = run.deckSummary();
  text(ctx, `THE DECK YOU DIED WITH  -  ${run.deck.length} CARDS, ${summary.upgraded} TEMPERED`.replace('DIED WITH', victory ? 'WON WITH' : 'DIED WITH'), 640, 372, {
    font: display(14, 700), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2.4,
  });
  // Show what the run built, not the four strikes it started with: rarest and tempered first,
  // one of each card, left to right.
  const rank = { rare: 0, uncommon: 1, common: 2, starter: 3, curse: 4 };
  const seen = new Set();
  const shown = run.deck
    .slice()
    .sort((a, b) => (b.upgraded ? 1 : 0) - (a.upgraded ? 1 : 0)
      || rank[a.def.rarity] - rank[b.def.rarity]
      || a.def.name.localeCompare(b.def.name))
    .filter((card) => {
      const key = `${card.id}:${card.upgraded}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
  const fan = rowLayout(shown, { centerX: 640, y: 492, gap: 14, scale: 0.78 });
  fan.forEach((place) => drawCard(ctx, place.card, place, {}));

  const again = { x: 500, y: 620, w: 280, h: 58 };
  panel(ctx, again.x, again.y, again.w, again.h, {
    radius: 10,
    fill: victory ? 'rgba(44,34,8,0.95)' : 'rgba(34,10,16,0.95)',
    stroke: victory ? COLORS.gold : COLORS.rose,
    lineWidth: 2,
    glow: victory ? 'rgba(255,207,92,0.45)' : 'rgba(255,93,132,0.4)',
  });
  const pulse = 0.7 + Math.sin(time * 3) * 0.3;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'DIVE AGAIN  [R]', again.x + again.w / 2, again.y + again.h / 2, {
    font: display(24, 700), color: victory ? COLORS.gold : '#ffd9de', align: 'center', baseline: 'middle', letterSpacing: 3,
  });
  ctx.restore();
  text(ctx, `SEED ${run.seed}  -  TIDEGLASS`, 1248, 692, {
    font: display(13, 600), color: COLORS.inkFaint, align: 'right', baseline: 'middle', letterSpacing: 1.4,
  });
  return { again };
}
