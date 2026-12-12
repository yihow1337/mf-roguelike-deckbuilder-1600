// The look of Tideglass in one place: its palette, its type scale and the small drawing
// primitives (panels, bars, glows, wrapped text) every other ui/ module is built from.

export const COLORS = {
  abyssTop: '#0b2135',
  abyssMid: '#07121f',
  abyssDeep: '#03080f',
  panel: '#0d1c2d',
  panelLit: '#13293f',
  panelDark: '#081320',
  edge: '#1f4463',
  edgeLit: '#2f6b93',
  ink: '#eaf6ff',
  inkDim: '#92adc6',
  inkFaint: '#5d748c',
  teal: '#35e0d0',
  azure: '#52a9ff',
  gold: '#ffcf5c',
  amber: '#ff9f45',
  coral: '#ff6f5e',
  rose: '#ff5d84',
  violet: '#b07cff',
  lime: '#8ee35a',
  blood: '#c9344a',
  shield: '#8fd4ff',
  tideHigh: '#4fd6ff',
  tideLow: '#ffb44f',
};

/** Card schools: three readable colour families so a hand reads at a glance. */
export const SCHOOLS = {
  tide: { name: 'Tide', ink: '#ff8a72', deep: '#3a1414', mid: '#6d2420', rim: '#ff6f5e' },
  glass: { name: 'Glass', ink: '#7fe8f5', deep: '#07262e', mid: '#0f4551', rim: '#43d9e8' },
  orrery: { name: 'Orrery', ink: '#cdaaff', deep: '#1c1033', mid: '#3a2163', rim: '#b07cff' },
};

const DISPLAY = '"Oswald", "Arial Narrow", "Helvetica Neue", sans-serif';
const BODY = '"Rajdhani", "Arial Narrow", system-ui, sans-serif';

/** Condensed display type, for headings, numbers and anything that must survive a thumbnail. */
export function display(size, weight = 700) {
  return `${weight} ${size}px ${DISPLAY}`;
}

/** Body type, for card rules text and log lines. */
export function body(size, weight = 600) {
  return `${weight} ${size}px ${BODY}`;
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOut(t) {
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** A vertical gradient from a list of [stop, colour] pairs. */
export function vertical(ctx, top, bottom, stops) {
  const grad = ctx.createLinearGradient(0, top, 0, bottom);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  return grad;
}

/** The standard framed panel: dark glass with a lit rim and an optional outer glow. */
export function panel(ctx, x, y, w, h, options = {}) {
  const {
    radius = 10,
    fill = null,
    stroke = COLORS.edge,
    lineWidth = 2,
    glow = null,
    glowBlur = 22,
    alpha = 1,
  } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = glowBlur;
  }
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill ?? vertical(ctx, y, y + h, [[0, COLORS.panelLit], [1, COLORS.panelDark]]);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    roundRectPath(ctx, x + lineWidth / 2, y + lineWidth / 2, w - lineWidth, h - lineWidth, radius);
    ctx.stroke();
  }
  ctx.restore();
}

/** One line of text, with the options the rest of the ui keeps asking for. */
export function text(ctx, str, x, y, options = {}) {
  const {
    font = body(16),
    color = COLORS.ink,
    align = 'left',
    baseline = 'alphabetic',
    shadow = null,
    shadowBlur = 8,
    letterSpacing = null,
    alpha = 1,
    maxWidth = null,
  } = options;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (letterSpacing !== null && 'letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing}px`;
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = shadowBlur;
  }
  ctx.fillStyle = color;
  if (maxWidth) ctx.fillText(str, x, y, maxWidth);
  else ctx.fillText(str, x, y);
  ctx.restore();
}

/** Measure with a font without leaving it set on the context. */
export function widthOf(ctx, str, font) {
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

/** Greedy word wrap, used by card rules text, events and tooltips. */
export function wrap(ctx, str, maxWidth, font) {
  ctx.save();
  ctx.font = font;
  const lines = [];
  for (const paragraph of String(str).split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(next).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  ctx.restore();
  return lines;
}

/** A value bar (hit points, experience of the dive, a shop price meter). */
export function bar(ctx, x, y, w, h, fraction, options = {}) {
  const {
    fill = COLORS.blood,
    fillTop = null,
    track = '#0a1522',
    stroke = '#24496a',
    radius = h / 2,
    ghost = null,
    ghostFill = 'rgba(255,255,255,0.16)',
  } = options;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = track;
  ctx.fill();
  if (ghost !== null && ghost > 0) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = ghostFill;
    ctx.fillRect(x, y, w * clamp(ghost, 0, 1), h);
    ctx.restore();
  }
  const filled = w * clamp(fraction, 0, 1);
  if (filled > 1) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.fillStyle = fillTop ? vertical(ctx, y, y + h, [[0, fillTop], [1, fill]]) : fill;
    ctx.fillRect(x, y, filled, h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x, y, filled, Math.max(1, h * 0.35));
    ctx.restore();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, radius);
    ctx.stroke();
  }
}

/** A diamond, the shape every map node and status chip is cut from. */
export function diamond(ctx, cx, cy, rx, ry = rx) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
}

/** A soft radial bloom, used behind bosses, the energy orb and reward cards. */
export function bloom(ctx, cx, cy, radius, color, strength = 0.5) {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A pill label: small caps on a tinted plate, the game's workhorse tag. */
export function pill(ctx, label, x, y, options = {}) {
  const {
    font = display(14, 600),
    color = COLORS.ink,
    fill = 'rgba(12,28,44,0.9)',
    stroke = COLORS.edge,
    padX = 9,
    height = 22,
    align = 'left',
    letterSpacing = 1.2,
  } = options;
  const w = widthOf(ctx, label, font) + padX * 2 + letterSpacing * label.length;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  panel(ctx, left, y, w, height, { radius: height / 2, fill, stroke, lineWidth: 1.5 });
  text(ctx, label, left + padX, y + height / 2 + 1, { font, color, baseline: 'middle', letterSpacing });
  return { x: left, y, w, h: height };
}

export function inside(point, box) {
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}
