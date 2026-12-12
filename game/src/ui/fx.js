// Feel: the damage numbers that land, the glass motes that fly off a hit, the screen shake, the
// banner that drops when the Tide turns or a boss wakes up.
//
// The combat engine calls into this object (hit, blocked, heal, shake, banner, tide) without
// knowing where anything is on screen; each effect remembers *who* it happened to, and the battle
// screen hands over an anchor function at draw time to say where that creature currently stands.

import { body, clamp, COLORS, display, easeOut, text } from './theme.js';
import { Rng } from '../rng.js';

const GRAVITY = 420;

export class Fx {
  constructor(seed = 7) {
    // Its own seeded stream, so a screenshot mode renders the same sparks every time.
    this.rng = new Rng(seed);
    this.time = 0;
    this.numbers = [];
    this.motes = [];
    this.banners = [];
    this.rings = [];
    this.shakeLeft = 0;
    this.shakeAmount = 0;
    this.tideFlash = 0;
    this.lastCard = null;
  }

  reset() {
    this.numbers.length = 0;
    this.motes.length = 0;
    this.banners.length = 0;
    this.rings.length = 0;
    this.shakeLeft = 0;
    this.shakeAmount = 0;
  }

  // ---------------------------------------------------------------- the combat interface
  hit(target, amount, delay = 0) {
    this.numbers.push({ target, amount, kind: 'damage', at: this.time + delay, life: 1.05, spawned: false });
  }

  blocked(target, amount, delay = 0) {
    this.numbers.push({ target, amount, kind: 'blocked', at: this.time + delay, life: 0.85, spawned: false });
  }

  gainBlock(target, amount) {
    this.numbers.push({ target, amount, kind: 'block', at: this.time, life: 0.9, spawned: false });
  }

  heal(target, amount) {
    this.numbers.push({ target, amount, kind: 'heal', at: this.time, life: 1.0, spawned: false });
  }

  death(target) {
    this.rings.push({ target, at: this.time, life: 0.7, color: COLORS.rose });
    this.shake(9);
  }

  shake(amount) {
    this.shakeAmount = Math.max(this.shakeAmount, amount);
    this.shakeLeft = Math.max(this.shakeLeft, 0.26);
  }

  banner(label, tone = 'good') {
    this.banners.push({ label, tone, at: this.time, life: tone === 'boss' ? 2.2 : 1.3 });
  }

  tide(tide, cause) {
    this.tideFlash = 1;
    this.banners.push({ label: tide === 'high' ? 'HIGH TIDE' : 'LOW TIDE', tone: tide, life: 1.1, at: this.time, cause });
  }

  card(card, target) {
    this.lastCard = { card, target, at: this.time };
  }

  // ---------------------------------------------------------------- simulation
  update(dt, anchorFor) {
    this.time += dt;
    this.tideFlash = Math.max(0, this.tideFlash - dt * 1.6);
    if (this.shakeLeft > 0) {
      this.shakeLeft -= dt;
      if (this.shakeLeft <= 0) this.shakeAmount = 0;
    }
    for (const number of this.numbers) {
      if (!number.spawned && this.time >= number.at) {
        number.spawned = true;
        const at = anchorFor(number.target);
        number.x = at.x + (this.rng.float() - 0.5) * 26;
        number.y = at.y;
        if (number.kind === 'damage') {
          this.emitMotes(at.x, at.y, Math.min(16, 4 + number.amount / 2), COLORS.coral);
          if (number.target.flash !== undefined) number.target.flash = 1;
          if (number.target.jolt !== undefined) number.target.jolt = 1;
        }
        if (number.kind === 'blocked') this.emitMotes(at.x, at.y, 6, COLORS.shield);
      }
    }
    this.numbers = this.numbers.filter((n) => this.time - n.at < n.life + 0.4);
    this.rings = this.rings.filter((r) => this.time - r.at < r.life);
    this.banners = this.banners.filter((b) => this.time - b.at < b.life);
    for (const mote of this.motes) {
      mote.vy += GRAVITY * dt;
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.spin += mote.dspin * dt;
      mote.left -= dt;
    }
    this.motes = this.motes.filter((m) => m.left > 0);
  }

  emitMotes(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const a = this.rng.float() * Math.PI * 2;
      const speed = 70 + this.rng.float() * 230;
      this.motes.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 110,
        size: 2 + this.rng.float() * 4,
        spin: this.rng.float() * 6,
        dspin: (this.rng.float() - 0.5) * 12,
        left: 0.45 + this.rng.float() * 0.5,
        color,
      });
    }
  }

  /** How far the view is displaced this frame. */
  offset() {
    if (this.shakeLeft <= 0) return { x: 0, y: 0 };
    const power = this.shakeAmount * (this.shakeLeft / 0.26);
    return {
      x: (this.rng.float() - 0.5) * power,
      y: (this.rng.float() - 0.5) * power * 0.6,
    };
  }

  // ---------------------------------------------------------------- drawing
  drawMotes(ctx) {
    for (const mote of this.motes) {
      ctx.save();
      ctx.globalAlpha = clamp(mote.left * 2, 0, 1);
      ctx.translate(mote.x, mote.y);
      ctx.rotate(mote.spin);
      ctx.fillStyle = mote.color;
      ctx.fillRect(-mote.size / 2, -mote.size / 2, mote.size, mote.size * 1.6);
      ctx.restore();
    }
  }

  drawRings(ctx, anchorFor) {
    for (const ring of this.rings) {
      const t = (this.time - ring.at) / ring.life;
      const at = anchorFor(ring.target);
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 6 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(at.x, at.y, 20 + easeOut(t) * 95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Damage, block and heal numbers: big, outlined, rising, fading. */
  drawNumbers(ctx) {
    for (const number of this.numbers) {
      if (!number.spawned) continue;
      const t = clamp((this.time - number.at) / number.life, 0, 1);
      const rise = easeOut(t) * 52;
      const pop = t < 0.18 ? 1.5 - (t / 0.18) * 0.5 : 1;
      const look = {
        damage: { color: '#fff1ea', edge: COLORS.coral, size: 36 },
        blocked: { color: COLORS.shield, edge: '#0a2437', size: 26 },
        block: { color: '#d8f2ff', edge: '#1d6a9c', size: 26 },
        heal: { color: '#ccffe4', edge: '#1b7a52', size: 26 },
      }[number.kind];
      const label = number.kind === 'block' ? `+${number.amount}` : number.kind === 'heal' ? `+${number.amount}` : `${number.amount}`;
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, (t - 0.62) / 0.38);
      ctx.translate(number.x, number.y - rise);
      ctx.scale(pop, pop);
      ctx.font = display(look.size, 700);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(3,8,14,0.9)';
      ctx.strokeText(label, 0, 0);
      ctx.shadowColor = look.edge;
      ctx.shadowBlur = 16;
      ctx.fillStyle = look.color;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
  }

  /** Centre-screen banners: the tide turning, a power landing, a boss changing phase. */
  drawBanners(ctx, width, y = 206) {
    let row = 0;
    for (const banner of this.banners) {
      const t = (this.time - banner.at) / banner.life;
      const tone = {
        good: { color: COLORS.gold, edge: 'rgba(255,207,92,0.5)' },
        bad: { color: COLORS.rose, edge: 'rgba(255,93,132,0.5)' },
        boss: { color: '#ff3b5c', edge: 'rgba(255,59,92,0.6)' },
        high: { color: COLORS.tideHigh, edge: 'rgba(79,214,255,0.5)' },
        low: { color: COLORS.tideLow, edge: 'rgba(255,180,79,0.5)' },
      }[banner.tone] ?? { color: COLORS.ink, edge: 'rgba(255,255,255,0.4)' };
      const slide = (1 - easeOut(clamp(t * 4, 0, 1))) * 26;
      ctx.save();
      ctx.globalAlpha = clamp(1 - Math.max(0, (t - 0.55) / 0.45), 0, 1);
      const big = banner.tone === 'boss';
      text(ctx, banner.label.toUpperCase(), width / 2, y + row * 34 - slide, {
        font: display(big ? 42 : 28, 700),
        color: tone.color,
        align: 'center',
        baseline: 'middle',
        shadow: tone.edge,
        shadowBlur: 24,
        letterSpacing: big ? 6 : 3,
      });
      if (banner.cause) {
        text(ctx, banner.cause, width / 2, y + row * 34 + 20 - slide, {
          font: body(14, 600), color: COLORS.inkDim, align: 'center', baseline: 'middle', letterSpacing: 1,
        });
      }
      ctx.restore();
      row += 1;
    }
  }
}
