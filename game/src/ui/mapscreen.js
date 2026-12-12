// The chart: sixteen depths left to right, three lanes, every edge you may swim, both bosses
// marked, and the room you are standing in lit.
//
// The map is the promise a roguelike makes about where the run ends, so it is drawn as a route
// rather than a grid: edges first, then nodes, then the legend that names every marker.

import { drawWater } from './background.js';
import { drawHud, HUD_H } from './hud.js';
import { drawGlyph } from './icons.js';
import { bloom, body, clamp, COLORS, diamond, display, panel, text } from './theme.js';
import { ROOMS } from '../run/mapgen.js';
import { describeEncounter } from '../run/encounters.js';
import { relicById } from '../content/relics.js';

const LEFT = 104;
const RIGHT = 1196;
const MID_Y = 276;
const LANE = 102;

export function nodePosition(node, depths) {
  const step = (RIGHT - LEFT) / (depths - 1);
  return { x: LEFT + step * (node.depth - 1), y: MID_Y + (node.lane - 1) * LANE };
}

function nodeRadius(node) {
  return node.type === 'boss' ? 30 : 22;
}

/** One edge, as a flat S-curve. */
function drawEdge(ctx, from, to, options) {
  const { color = 'rgba(96,140,174,0.35)', width = 2, dash = null } = options;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(from.x + 14, from.y);
  const midX = (from.x + to.x) / 2;
  ctx.bezierCurveTo(midX, from.y, midX, to.y, to.x - 14, to.y);
  ctx.stroke();
  ctx.restore();
}

/** The six markers, named, so the chart explains itself. */
function drawLegend(ctx, x, y) {
  const entries = Object.values(ROOMS);
  panel(ctx, x, y, 436, 54, { radius: 8, fill: 'rgba(5,13,22,0.86)', stroke: COLORS.edge, lineWidth: 1.5 });
  text(ctx, 'CHART KEY', x + 14, y + 16, {
    font: display(12, 700), color: COLORS.inkFaint, align: 'left', baseline: 'middle', letterSpacing: 1.8,
  });
  entries.forEach((room, i) => {
    const cx = x + 22 + (i % 6) * 70;
    const cy = y + 36;
    diamond(ctx, cx, cy, 9, 9);
    ctx.fillStyle = room.color;
    ctx.fill();
    drawGlyph(ctx, room.glyph, cx, cy, 11, '#07121d');
    text(ctx, room.name.toUpperCase(), cx + 13, cy, {
      font: display(10.5, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', letterSpacing: 0.6,
    });
  });
}

/** What is in the room under the cursor. */
function drawRoomCard(ctx, node, x, y) {
  const room = ROOMS[node.type] ?? ROOMS.combat;
  panel(ctx, x, y, 420, 96, { radius: 10, fill: 'rgba(6,16,26,0.92)', stroke: room.color, lineWidth: 2, glow: `${room.color}44` });
  diamond(ctx, x + 36, y + 40, 20, 20);
  ctx.fillStyle = room.color;
  ctx.fill();
  drawGlyph(ctx, room.glyph, x + 36, y + 40, 22, '#06121d');
  text(ctx, room.name.toUpperCase(), x + 70, y + 26, {
    font: display(20, 700), color: COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 1.6,
  });
  text(ctx, `DEPTH ${node.depth}`, x + 70, y + 48, {
    font: display(13, 600), color: room.color, align: 'left', baseline: 'middle', letterSpacing: 1.4,
  });
  const detail = node.encounter
    ? describeEncounter(node.encounter)
    : node.type === 'rest'
      ? 'Mend your wounds, or temper a card.'
      : node.type === 'shop'
        ? 'A trader with cards, relics and a scouring kit.'
        : 'Your charts say nothing of this room.';
  text(ctx, detail, x + 70, y + 72, {
    font: body(15, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', maxWidth: 336,
  });
  text(ctx, 'ENTER', x + 388, y + 26, {
    font: display(12, 700), color: COLORS.gold, align: 'right', baseline: 'middle', letterSpacing: 1.6,
  });
}

/**
 * Draw the chart. `state` carries the run, the node under the pointer and the keyboard cursor;
 * the return value lists every node's hit box.
 */
export function drawMap(ctx, state) {
  const { run, time, hoverId = null, cursor = 0 } = state;
  drawWater(ctx, time, { depth: run.depth, floor: null, top: 0 });
  ctx.fillStyle = 'rgba(3,9,16,0.45)';
  ctx.fillRect(0, 0, 1280, 720);

  const depths = run.map.byDepth.length;
  const available = run.available();
  const availableIds = available.map((n) => n.id);
  const cursorNode = available[clamp(cursor, 0, available.length - 1)] ?? null;
  const focusId = hoverId !== null && availableIds.includes(hoverId) ? hoverId : cursorNode ? cursorNode.id : hoverId;

  text(ctx, 'THE SUNKEN ORRERY', 640, HUD_H + 36, {
    font: display(34, 700), color: COLORS.ink, align: 'center', baseline: 'middle', letterSpacing: 7,
    shadow: 'rgba(79,214,255,0.4)', shadowBlur: 20,
  });
  text(ctx, 'CHOOSE YOUR NEXT ROOM  -  EVERY PATH ENDS AT THE HOLLOW ORRERY, SIXTEEN DEPTHS DOWN', 640, HUD_H + 64, {
    font: display(13, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 2,
  });

  // Edges.
  for (const node of run.map.nodes) {
    const from = nodePosition(node, depths);
    for (const id of node.next) {
      const target = run.map.nodes.find((n) => n.id === id);
      const to = nodePosition(target, depths);
      const walked = node.cleared && target.visited;
      const open = node.id === run.nodeId && availableIds.includes(target.id);
      drawEdge(ctx, from, to, {
        color: walked ? 'rgba(255,207,92,0.85)' : open ? 'rgba(83,217,140,0.9)' : 'rgba(118,166,202,0.42)',
        width: walked || open ? 3.4 : 2.4,
        dash: open ? [7, 5] : null,
      });
    }
  }

  // Nodes.
  const boxes = [];
  for (const node of run.map.nodes) {
    const pos = nodePosition(node, depths);
    const room = ROOMS[node.type] ?? ROOMS.combat;
    const radius = nodeRadius(node);
    const isHere = node.id === run.nodeId;
    const isOpen = availableIds.includes(node.id);
    const isFocus = node.id === focusId;
    const done = node.cleared;
    if (isOpen || isHere || node.type === 'boss') {
      bloom(ctx, pos.x, pos.y, radius * 2.6, `${room.color}`, isOpen || isHere ? 0.35 : 0.22);
    }
    ctx.save();
    if (isFocus) {
      ctx.shadowColor = room.color;
      ctx.shadowBlur = 22;
    }
    diamond(ctx, pos.x, pos.y, radius + (isFocus ? 3 : 0), radius + (isFocus ? 3 : 0));
    ctx.fillStyle = done ? room.color : isOpen || isHere ? 'rgba(14,32,50,0.98)' : 'rgba(9,20,32,0.92)';
    ctx.fill();
    ctx.strokeStyle = done || isOpen || isHere ? room.color : 'rgba(96,140,174,0.5)';
    ctx.lineWidth = isOpen || isHere ? 3 : 1.6;
    ctx.stroke();
    ctx.restore();
    drawGlyph(ctx, room.glyph, pos.x, pos.y, radius * 1.15, done ? '#06121d' : isOpen || isHere ? room.color : 'rgba(120,160,190,0.6)');
    if (isHere) {
      ctx.save();
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2.5;
      diamond(ctx, pos.x, pos.y, radius + 9, radius + 9);
      ctx.stroke();
      ctx.restore();
      text(ctx, 'YOU', pos.x, pos.y + radius + 22, {
        font: display(12, 700), color: COLORS.gold, align: 'center', baseline: 'middle', letterSpacing: 1.6,
      });
    } else if (isOpen) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.4;
      ctx.strokeStyle = '#53d98c';
      ctx.lineWidth = 2;
      diamond(ctx, pos.x, pos.y, radius + 8, radius + 8);
      ctx.stroke();
      ctx.restore();
    }
    if (node.type === 'boss') {
      const name = node.depth >= depths ? 'THE HOLLOW ORRERY' : 'FIRST BOSS';
      text(ctx, name, pos.x, pos.y - radius - 20, {
        font: display(13, 700), color: COLORS.violet, align: 'center', baseline: 'middle', letterSpacing: 1.6,
      });
    }
    boxes.push({ node, box: { x: pos.x - radius - 8, y: pos.y - radius - 8, w: (radius + 8) * 2, h: (radius + 8) * 2 } });
  }

  // Depth ruler.
  for (let depth = 1; depth <= depths; depth += 1) {
    const x = LEFT + ((RIGHT - LEFT) / (depths - 1)) * (depth - 1);
    text(ctx, String(depth), x, 452, {
      font: display(12, 600), color: depth === run.depth ? COLORS.gold : 'rgba(146,173,198,0.5)', align: 'center', baseline: 'middle',
    });
  }
  text(ctx, 'DEPTH', LEFT - 48, 452, {
    font: display(12, 700), color: COLORS.inkFaint, align: 'center', baseline: 'middle', letterSpacing: 1.4,
  });

  drawLegend(ctx, 44, 494);
  const focusNode = run.map.nodes.find((n) => n.id === focusId);
  if (focusNode) drawRoomCard(ctx, focusNode, 520, 486);

  // Deck and relic summary, so the map doubles as the run sheet.
  const summary = run.deckSummary();
  panel(ctx, 44, 566, 436, 118, { radius: 8, fill: 'rgba(5,13,22,0.86)', stroke: COLORS.edge, lineWidth: 1.5 });
  text(ctx, 'YOUR DECK', 62, 590, {
    font: display(15, 700), color: COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 2,
  });
  text(ctx, `${run.deck.length} CARDS`, 456, 590, {
    font: display(15, 700), color: COLORS.gold, align: 'right', baseline: 'middle', letterSpacing: 1.4,
  });
  const rows = [
    `${summary.attack ?? 0} attacks`,
    `${summary.skill ?? 0} skills`,
    `${summary.power ?? 0} powers`,
    `${summary.upgraded} tempered`,
  ];
  rows.forEach((row, i) => {
    text(ctx, row.toUpperCase(), 62 + (i % 2) * 200, 616 + Math.floor(i / 2) * 22, {
      font: body(15, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', letterSpacing: 0.8,
    });
  });
  text(ctx, 'D  DECK LIST     ARROWS  CHOOSE ROOM     ENTER  DIVE', 62, 668, {
    font: display(12, 600), color: COLORS.inkFaint, align: 'left', baseline: 'middle', letterSpacing: 1.4,
  });

  // Relics carried, so the chart doubles as the run sheet.
  panel(ctx, 972, 486, 264, 198, { radius: 8, fill: 'rgba(5,13,22,0.86)', stroke: COLORS.edge, lineWidth: 1.5 });
  text(ctx, 'RELICS', 990, 510, {
    font: display(15, 700), color: COLORS.ink, align: 'left', baseline: 'middle', letterSpacing: 2,
  });
  text(ctx, String(run.relics.length), 1218, 510, {
    font: display(15, 700), color: COLORS.gold, align: 'right', baseline: 'middle',
  });
  if (run.relics.length === 0) {
    text(ctx, 'NONE YET', 990, 540, {
      font: body(15, 600), color: COLORS.inkFaint, align: 'left', baseline: 'middle', letterSpacing: 1,
    });
  }
  run.relics.slice(0, 6).forEach((id, i) => {
    const relic = relicById(id);
    const y = 540 + i * 24;
    drawGlyph(ctx, relic.glyph, 1000, y, 18, relic.color);
    text(ctx, relic.name.toUpperCase(), 1016, y, {
      font: display(12.5, 600), color: COLORS.inkDim, align: 'left', baseline: 'middle', letterSpacing: 0.8, maxWidth: 206,
    });
  });

  drawHud(ctx, run, { label: `SEED ${run.seed}` });
  return { nodes: boxes, focus: focusNode };
}
