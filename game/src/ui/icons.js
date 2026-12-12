// Every glyph in the game, drawn with paths: room markers on the map, the icon in an intent
// banner, a relic's sigil, the little pile and purse marks in the hud.
//
// One entry point, drawGlyph(ctx, name, cx, cy, size, color), so a screen never has to know how a
// skull is built. Nothing here loads an image: the game ships no art files at all.

const TAU = Math.PI * 2;

function stroke(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function sword(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, s * 0.6);
  ctx.lineTo(s * 0.5, -s * 0.6);
  stroke(ctx, color, s * 0.26);
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.12);
  ctx.lineTo(-s * 0.62, s * 0.62);
  stroke(ctx, color, s * 0.42);
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, -s * 0.05);
  ctx.lineTo(s * 0.05, s * 0.5);
  stroke(ctx, color, s * 0.16);
}

function shield(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.72);
  ctx.lineTo(s * 0.62, -s * 0.42);
  ctx.lineTo(s * 0.52, s * 0.3);
  ctx.lineTo(0, s * 0.74);
  ctx.lineTo(-s * 0.52, s * 0.3);
  ctx.lineTo(-s * 0.62, -s * 0.42);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function skull(ctx, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.12, s * 0.58, s * 0.6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, s * 0.34);
  ctx.lineTo(s * 0.3, s * 0.34);
  ctx.lineTo(s * 0.2, s * 0.74);
  ctx.lineTo(-s * 0.2, s * 0.74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(4,10,18,0.92)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.24, -s * 0.16, s * 0.17, s * 0.21, 0, 0, TAU);
  ctx.ellipse(s * 0.24, -s * 0.16, s * 0.17, s * 0.21, 0, 0, TAU);
  ctx.fill();
  ctx.fillRect(-s * 0.07, s * 0.1, s * 0.14, s * 0.22);
}

function flame(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.8);
  ctx.bezierCurveTo(s * 0.62, -s * 0.2, s * 0.44, s * 0.74, 0, s * 0.78);
  ctx.bezierCurveTo(-s * 0.46, s * 0.74, -s * 0.6, -s * 0.18, 0, -s * 0.8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.2);
  ctx.bezierCurveTo(s * 0.3, s * 0.1, s * 0.2, s * 0.6, 0, s * 0.62);
  ctx.bezierCurveTo(-s * 0.2, s * 0.6, -s * 0.3, s * 0.1, 0, -s * 0.2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
}

function coin(ctx, s, color) {
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.68, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.68, 0, TAU);
  stroke(ctx, 'rgba(0,0,0,0.35)', s * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.34);
  ctx.lineTo(s * 0.3, 0);
  ctx.lineTo(0, s * 0.34);
  ctx.lineTo(-s * 0.3, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(40,22,0,0.55)';
  ctx.fill();
}

function crown(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.68, s * 0.5);
  ctx.lineTo(-s * 0.68, -s * 0.44);
  ctx.lineTo(-s * 0.28, -s * 0.04);
  ctx.lineTo(0, -s * 0.66);
  ctx.lineTo(s * 0.28, -s * 0.04);
  ctx.lineTo(s * 0.68, -s * 0.44);
  ctx.lineTo(s * 0.68, s * 0.5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function question(ctx, s, color) {
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.round(s * 1.7)}px "Oswald", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.06);
}

function arrows(ctx, s, color, up) {
  // dir points toward the head of the arrow: up means the head is at the top of the box.
  const dir = up ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(0, dir * s * 0.7);
  ctx.lineTo(0, -dir * s * 0.6);
  stroke(ctx, color, s * 0.24);
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -dir * s * 0.16);
  ctx.lineTo(0, -dir * s * 0.7);
  ctx.lineTo(s * 0.42, -dir * s * 0.16);
  stroke(ctx, color, s * 0.24);
}

function heart(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.68);
  ctx.bezierCurveTo(-s * 1.0, -s * 0.06, -s * 0.44, -s * 0.84, 0, -s * 0.26);
  ctx.bezierCurveTo(s * 0.44, -s * 0.84, s * 1.0, -s * 0.06, 0, s * 0.68);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function burst(ctx, s, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? s * 0.78 : s * 0.32;
    const a = (i / 10) * TAU - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function gear(ctx, s, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i += 1) {
    ctx.save();
    ctx.rotate((i / 8) * TAU);
    ctx.fillRect(-s * 0.13, -s * 0.78, s * 0.26, s * 0.34);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.5, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.19, 0, TAU);
  ctx.fillStyle = 'rgba(6,14,24,0.95)';
  ctx.fill();
}

function drop(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.78);
  ctx.bezierCurveTo(s * 0.62, -s * 0.06, s * 0.5, s * 0.74, 0, s * 0.76);
  ctx.bezierCurveTo(-s * 0.5, s * 0.74, -s * 0.62, -s * 0.06, 0, -s * 0.78);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function wave(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, s * 0.2);
  ctx.quadraticCurveTo(-s * 0.4, -s * 0.5, 0, s * 0.2);
  ctx.quadraticCurveTo(s * 0.4, s * 0.9, s * 0.8, s * 0.2);
  stroke(ctx, color, s * 0.2);
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.35);
  ctx.quadraticCurveTo(-s * 0.4, -s * 1.05, 0, -s * 0.35);
  ctx.quadraticCurveTo(s * 0.4, s * 0.35, s * 0.8, -s * 0.35);
  stroke(ctx, color, s * 0.16);
}

function cards(ctx, s, color) {
  ctx.save();
  ctx.rotate(-0.22);
  ctx.fillStyle = 'rgba(10,22,36,0.95)';
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.12;
  ctx.fillRect(-s * 0.52, -s * 0.72, s * 1.0, s * 1.44);
  ctx.strokeRect(-s * 0.52, -s * 0.72, s * 1.0, s * 1.44);
  ctx.restore();
  ctx.fillStyle = 'rgba(14,30,48,0.98)';
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.12;
  ctx.fillRect(-s * 0.42, -s * 0.66, s * 0.96, s * 1.4);
  ctx.strokeRect(-s * 0.42, -s * 0.66, s * 0.96, s * 1.4);
}

function key(ctx, s, color) {
  ctx.beginPath();
  ctx.arc(0, -s * 0.38, s * 0.3, 0, TAU);
  stroke(ctx, color, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.08);
  ctx.lineTo(0, s * 0.74);
  stroke(ctx, color, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.34);
  ctx.lineTo(s * 0.34, s * 0.34);
  ctx.moveTo(0, s * 0.6);
  ctx.lineTo(s * 0.26, s * 0.6);
  stroke(ctx, color, s * 0.14);
}

function lantern(ctx, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-s * 0.36, -s * 0.4);
  ctx.lineTo(s * 0.36, -s * 0.4);
  ctx.lineTo(s * 0.5, s * 0.56);
  ctx.lineTo(-s * 0.5, s * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.52, s * 0.26, Math.PI, TAU);
  stroke(ctx, color, s * 0.13);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(-s * 0.16, -s * 0.2, s * 0.32, s * 0.5);
}

function fang(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.66);
  ctx.lineTo(s * 0.42, -s * 0.66);
  ctx.lineTo(0, s * 0.78);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, -s * 0.5);
  ctx.lineTo(s * 0.04, -s * 0.5);
  ctx.lineTo(-s * 0.04, s * 0.3);
  ctx.closePath();
  ctx.fill();
}

function book(ctx, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(-s * 0.62, -s * 0.56, s * 0.56, s * 1.12);
  ctx.fillRect(s * 0.06, -s * 0.56, s * 0.56, s * 1.12);
  ctx.fillStyle = 'rgba(6,14,24,0.9)';
  ctx.fillRect(-s * 0.06, -s * 0.6, s * 0.12, s * 1.2);
}

function hourglass(ctx, s, color) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.46, -s * 0.66);
  ctx.lineTo(s * 0.46, -s * 0.66);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.moveTo(-s * 0.46, s * 0.66);
  ctx.lineTo(s * 0.46, s * 0.66);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function compass(ctx, s, color) {
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.7, 0, TAU);
  stroke(ctx, color, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.52);
  ctx.lineTo(s * 0.2, 0);
  ctx.lineTo(0, s * 0.52);
  ctx.lineTo(-s * 0.2, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function shell(ctx, s, color) {
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(0, s * 0.5, s * (0.2 + i * 0.13), Math.PI * 1.05, Math.PI * 1.95);
    stroke(ctx, color, s * 0.11);
  }
}

function orb(ctx, s, color) {
  const grad = ctx.createRadialGradient(-s * 0.2, -s * 0.24, 0, 0, 0, s * 0.8);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, 'rgba(6,14,24,0.9)');
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.72, 0, TAU);
  ctx.fillStyle = grad;
  ctx.fill();
}

function ribs(ctx, s, color) {
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * s * 0.34, -s * 0.66);
    ctx.quadraticCurveTo(i * s * 0.7, 0, i * s * 0.34, s * 0.66);
    stroke(ctx, color, s * 0.14);
  }
}

function valve(ctx, s, color) {
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.3, 0, TAU);
  stroke(ctx, color, s * 0.16);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i / 4) * TAU);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.3);
    ctx.lineTo(0, -s * 0.74);
    stroke(ctx, color, s * 0.16);
    ctx.restore();
  }
}

function sigil(ctx, s, color) {
  ctx.beginPath();
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TAU - Math.PI / 2;
    const x = Math.cos(a) * s * 0.66;
    const y = Math.sin(a) * s * 0.66;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  stroke(ctx, color, s * 0.14);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.24, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

function rosary(ctx, s, color) {
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52, s * 0.15, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

const GLYPHS = {
  sword, shield, skull, flame, coin, crown, question, heart, burst, gear, drop, wave, cards, key,
  lantern, fang, book, hourglass, compass, shell, orb, ribs, valve, sigil, rosary,
  up: (ctx, s, color) => arrows(ctx, s, color, true),
  down: (ctx, s, color) => arrows(ctx, s, color, false),
  ledger: book,
  gill: ribs,
  tooth: fang,
  core: orb,
  shard: (ctx, s, color) => {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.78);
    ctx.lineTo(s * 0.44, s * 0.1);
    ctx.lineTo(0, s * 0.78);
    ctx.lineTo(-s * 0.44, s * 0.1);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.78);
    ctx.lineTo(0, s * 0.78);
    stroke(ctx, 'rgba(255,255,255,0.4)', s * 0.08);
  },
  swords: (ctx, s, color) => {
    ctx.save();
    ctx.translate(-s * 0.16, 0);
    ctx.scale(0.86, 0.86);
    sword(ctx, s, color);
    ctx.restore();
    ctx.save();
    ctx.translate(s * 0.22, 0);
    ctx.scale(-0.86, 0.86);
    sword(ctx, s, color);
    ctx.restore();
  },
  guard: (ctx, s, color) => {
    shield(ctx, s * 0.92, color);
    ctx.save();
    ctx.scale(0.6, 0.6);
    sword(ctx, s, 'rgba(8,18,30,0.85)');
    ctx.restore();
  },
};

/** Draw a glyph centred on (cx, cy), sized so it fits a box of about `size` pixels. */
export function drawGlyph(ctx, name, cx, cy, size, color = '#eaf6ff') {
  const fn = GLYPHS[name] ?? GLYPHS.question;
  ctx.save();
  ctx.translate(cx, cy);
  fn(ctx, size / 2, color);
  ctx.restore();
}

export function hasGlyph(name) {
  return Object.prototype.hasOwnProperty.call(GLYPHS, name);
}

/** The glyph and colour for one kind of enemy intent. */
export const INTENT_LOOK = {
  attack: { glyph: 'sword', color: '#ff6f5e', label: 'ATTACK' },
  multi: { glyph: 'swords', color: '#ff8a72', label: 'ATTACK' },
  blockattack: { glyph: 'guard', color: '#ffb44f', label: 'ATTACK' },
  block: { glyph: 'shield', color: '#8fd4ff', label: 'DEFEND' },
  buff: { glyph: 'up', color: '#ffcf5c', label: 'EMPOWER' },
  debuff: { glyph: 'down', color: '#b07cff', label: 'CURSE' },
  heal: { glyph: 'heart', color: '#6ee7a8', label: 'MEND' },
  ultimate: { glyph: 'burst', color: '#ff3b5c', label: 'LETHAL' },
  wait: { glyph: 'question', color: '#92adc6', label: 'WAIT' },
};
