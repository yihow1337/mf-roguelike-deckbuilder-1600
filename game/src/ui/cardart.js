// The picture on a card, painted in code.
//
// Each school has its own illustration: TIDE is a swell under a slash of light, GLASS is a fan of
// shards, ORRERY is a set of rings around a lit core. The card's id is hashed into a few numbers
// (phase, count, tilt), so Fathom Hammer and Saltspray never look alike, and every card looks the
// same way every time it is drawn.

import { drawGlyph } from './icons.js';
import { roundRectPath, SCHOOLS, vertical } from './theme.js';

/** A stable 32-bit hash of a card id: the seed for one card's illustration. */
export function hashOf(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Pull `count` numbers in [0,1) out of a hash, deterministically. */
function spread(hash, count) {
  const out = [];
  let state = hash;
  for (let i = 0; i < count; i += 1) {
    state = Math.imul(state ^ (state >>> 13), 2246822519) >>> 0;
    out.push(((state >>> 8) & 0xffff) / 0x10000);
  }
  return out;
}

const TYPE_GLYPH = { attack: 'sword', skill: 'shield', power: 'gear', curse: 'skull' };

function tideArt(ctx, box, r, school) {
  const { x, y, w, h } = box;
  ctx.fillStyle = vertical(ctx, y, y + h, [[0, '#5d1a18'], [0.55, '#8d2b22'], [1, '#2a0f10']]);
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 4; i += 1) {
    const base = y + h * (0.42 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(x, base);
    for (let step = 0; step <= 6; step += 1) {
      const px = x + (w * step) / 6;
      const py = base + Math.sin(step * 1.1 + r[i] * 6 + i) * (7 - i * 1.2);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = ['rgba(255,142,110,0.5)', 'rgba(214,80,64,0.55)', 'rgba(150,40,34,0.7)', 'rgba(70,16,18,0.85)'][i];
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = '#ffd9c8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + w * (0.1 + r[4] * 0.2), y + h * 0.86);
  ctx.lineTo(x + w * (0.72 + r[5] * 0.2), y + h * 0.08);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,220,200,0.9)';
  ctx.beginPath();
  ctx.arc(x + w * 0.78, y + h * 0.26, 9 + r[2] * 4, 0, Math.PI * 2);
  ctx.fill();
  void school;
}

function glassArt(ctx, box, r, school) {
  const { x, y, w, h } = box;
  ctx.fillStyle = vertical(ctx, y, y + h, [[0, '#0b3b47'], [1, '#04161e']]);
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h * 0.96;
  const blades = 5 + Math.floor(r[0] * 3);
  for (let i = 0; i < blades; i += 1) {
    const t = (i + 0.5) / blades;
    const tilt = (t - 0.5) * 2.1 + (r[1] - 0.5) * 0.4;
    const length = h * (0.68 + r[(i % 4) + 2] * 0.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.moveTo(-6 - i * 0.6, 0);
    ctx.lineTo(0, -length);
    ctx.lineTo(7 + i * 0.5, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120,230,245,0.55)' : 'rgba(44,140,170,0.6)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,245,255,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(210,250,255,0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy - h * 0.12, 7, 0, Math.PI * 2);
  ctx.fill();
  void school;
}

function orreryArt(ctx, box, r, school) {
  const { x, y, w, h } = box;
  ctx.fillStyle = vertical(ctx, y, y + h, [[0, '#2a1750'], [1, '#0d0820']]);
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  for (let i = 0; i < 3; i += 1) {
    const rx = w * (0.2 + i * 0.14);
    const ry = h * (0.14 + i * 0.1);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((r[i] - 0.5) * 1.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ['rgba(205,170,255,0.8)', 'rgba(150,110,230,0.7)', 'rgba(110,80,190,0.6)'][i];
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const a = r[i + 3] * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rx, Math.sin(a) * ry, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#e7dbff';
    ctx.fill();
    ctx.restore();
  }
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20);
  grad.addColorStop(0, '#fff4d2');
  grad.addColorStop(0.5, 'rgba(255,207,92,0.65)');
  grad.addColorStop(1, 'rgba(255,207,92,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  void school;
}

const PAINTERS = { tide: tideArt, glass: glassArt, orrery: orreryArt };

/**
 * Paint one card's illustration inside `box`, clipped to a rounded rectangle, with the card's
 * type glyph stamped over it so an attack still reads as an attack at thumbnail size.
 */
export function drawCardArt(ctx, instance, box) {
  const school = SCHOOLS[instance.def.school] ?? SCHOOLS.glass;
  const r = spread(hashOf(instance.id), 8);
  ctx.save();
  roundRectPath(ctx, box.x, box.y, box.w, box.h, 6);
  ctx.clip();
  (PAINTERS[instance.def.school] ?? glassArt)(ctx, box, r, school);
  ctx.save();
  ctx.globalAlpha = 0.9;
  drawGlyph(ctx, TYPE_GLYPH[instance.def.type] ?? 'shard', box.x + box.w / 2, box.y + box.h / 2, box.h * 0.72, 'rgba(8,14,22,0.55)');
  drawGlyph(ctx, TYPE_GLYPH[instance.def.type] ?? 'shard', box.x + box.w / 2, box.y + box.h / 2 - 2, box.h * 0.66, school.ink);
  ctx.restore();
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
