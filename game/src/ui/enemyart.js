// The bestiary, drawn with paths: one function per creature, dispatched by its `art` key.
//
// Every creature is built in a box centred on (cx, cy) and scaled from one `size` number, so the
// same drawing serves a small shoal fish and a boss filling half the screen. drawEnemy() adds the
// shared parts: a shadow on the floor, a slow bob, the white flash of a hit and the shiver of a
// creature that has just been struck.

import { bloom, clamp, vertical } from './theme.js';

const TAU = Math.PI * 2;

function eye(ctx, x, y, r, color = '#ffe9a8', pupil = '#120a04') {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.08, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.42, r * 0.8, 0, 0, TAU);
  ctx.fillStyle = pupil;
  ctx.fill();
}

function teeth(ctx, x0, x1, y, count, height, color = '#f3f7ff') {
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const w = (x1 - x0) / count;
    ctx.moveTo(x0 + i * w, y);
    ctx.lineTo(x0 + i * w + w / 2, y + height);
    ctx.lineTo(x0 + (i + 1) * w, y);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

function tendrils(ctx, cx, cy, count, length, spread, t, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const x = cx + (i - (count - 1) / 2) * spread;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.quadraticCurveTo(
      x + Math.sin(t * 1.6 + i) * length * 0.3,
      cy + length * 0.5,
      x + Math.sin(t * 1.3 + i * 1.7) * length * 0.45,
      cy + length,
    );
    ctx.stroke();
  }
}

function shell(ctx, cx, cy, w, h, top, bottom) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, w, h, 0, Math.PI, TAU);
  ctx.fillStyle = vertical(ctx, cy - h, cy, [[0, top], [1, bottom]]);
  ctx.fill();
}

// ---------------------------------------------------------------- the creatures

function wisp(ctx, s, t) {
  bloom(ctx, 0, -s * 0.25, s * 0.95, 'rgba(53,224,208,0.5)', 0.6);
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.3, s * 0.46, s * 0.4, 0, Math.PI, TAU);
  ctx.fillStyle = vertical(ctx, -s * 0.7, -s * 0.3, [[0, '#9ffff2'], [1, '#1d8b85']]);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.46, -s * 0.3);
  for (let i = 0; i <= 6; i += 1) {
    ctx.lineTo(-s * 0.46 + (s * 0.92 * i) / 6, -s * 0.3 + Math.sin(i * 1.4 + t * 2) * s * 0.05);
  }
  ctx.lineTo(s * 0.46, -s * 0.3);
  ctx.closePath();
  ctx.fillStyle = 'rgba(159,255,242,0.6)';
  ctx.fill();
  tendrils(ctx, 0, -s * 0.3, 5, s * 0.6, s * 0.17, t, 'rgba(120,235,220,0.75)', s * 0.045);
  eye(ctx, -s * 0.14, -s * 0.44, s * 0.07, '#042a2a', '#9ffff2');
  eye(ctx, s * 0.14, -s * 0.44, s * 0.07, '#042a2a', '#9ffff2');
}

function crab(ctx, s, t) {
  ctx.fillStyle = '#2c4b63';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.translate(side * s * (0.3 + i * 0.16), -s * 0.08);
      ctx.rotate(side * (0.4 + i * 0.2));
      ctx.fillRect(0, 0, s * 0.08, s * 0.34);
      ctx.restore();
    }
  }
  shell(ctx, 0, 0, s * 0.62, s * 0.5, '#7ec8e3', '#1b4f6b');
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.62, s * 0.5, 0, Math.PI, TAU);
  ctx.strokeStyle = '#bfe9f8';
  ctx.lineWidth = s * 0.035;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * s * 0.6, -s * 0.2 + Math.sin(t * 2 + side) * s * 0.03);
    ctx.rotate(side * -0.5);
    ctx.fillStyle = '#58a8c8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.26, -s * 0.1);
    ctx.lineTo(s * 0.3, s * 0.06);
    ctx.lineTo(0, s * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9fd9ee';
    ctx.beginPath();
    ctx.moveTo(s * 0.08, -s * 0.02);
    ctx.lineTo(s * 0.3, -s * 0.12);
    ctx.lineTo(s * 0.26, s * 0.0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  eye(ctx, -s * 0.16, -s * 0.3, s * 0.08);
  eye(ctx, s * 0.16, -s * 0.3, s * 0.08);
}

function shoal(ctx, s, t) {
  const fish = [[-0.34, -0.5, 0.9], [0.2, -0.66, 0.8], [0.38, -0.22, 1], [-0.18, -0.1, 0.85], [0.02, -0.42, 1.1]];
  fish.forEach(([fx, fy, fs], i) => {
    const x = fx * s + Math.sin(t * 2.2 + i) * s * 0.05;
    const y = fy * s + Math.cos(t * 1.8 + i * 1.3) * s * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(fs, fs);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.2, s * 0.11, 0, 0, TAU);
    ctx.fillStyle = i % 2 === 0 ? '#ffd79a' : '#e3a96b';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.17, 0);
    ctx.lineTo(s * 0.3, -s * 0.1);
    ctx.lineTo(s * 0.3, s * 0.1);
    ctx.closePath();
    ctx.fillStyle = '#b9763c';
    ctx.fill();
    teeth(ctx, -s * 0.2, -s * 0.08, s * 0.02, 3, s * 0.05, '#fff');
    eye(ctx, -s * 0.11, -s * 0.03, s * 0.035, '#1a0d04', '#ffd79a');
    ctx.restore();
  });
}

function moth(ctx, s, t) {
  const flap = Math.sin(t * 3) * 0.2;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0, -s * 0.34);
    ctx.rotate(side * (0.5 + flap));
    ctx.beginPath();
    ctx.ellipse(side * s * 0.32, 0, s * 0.34, s * 0.2, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,196,120,0.8)';
    ctx.fill();
    ctx.strokeStyle = '#7a4a1c';
    ctx.lineWidth = s * 0.02;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(side * s * 0.4, 0, s * 0.1, s * 0.07, 0, 0, TAU);
    ctx.fillStyle = '#4a2a0c';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.28, s * 0.12, s * 0.34, 0, 0, TAU);
  ctx.fillStyle = vertical(ctx, -s * 0.62, s * 0.06, [[0, '#6b4420'], [1, '#ffd98a']]);
  ctx.fill();
  bloom(ctx, 0, -s * 0.08, s * 0.4, 'rgba(255,217,138,0.75)', 0.8);
  eye(ctx, -s * 0.06, -s * 0.56, s * 0.055, '#fff1c8', '#2a1402');
  eye(ctx, s * 0.06, -s * 0.56, s * 0.055, '#fff1c8', '#2a1402');
  ctx.strokeStyle = '#8a5a26';
  ctx.lineWidth = s * 0.022;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.04, -s * 0.6);
    ctx.quadraticCurveTo(side * s * 0.2, -s * 0.78, side * s * 0.1, -s * 0.9);
    ctx.stroke();
  }
}

function hound(ctx, s, t) {
  ctx.fillStyle = 'rgba(120,220,235,0.85)';
  ctx.strokeStyle = '#d9f6ff';
  ctx.lineWidth = s * 0.02;
  const legs = [[-0.3, 1], [-0.12, -1], [0.18, 1], [0.34, -1]];
  for (const [lx, phase] of legs) {
    ctx.save();
    ctx.translate(lx * s, s * 0.08);
    ctx.rotate(Math.sin(t * 2.4 + phase) * 0.12);
    ctx.beginPath();
    ctx.moveTo(-s * 0.05, 0);
    ctx.lineTo(s * 0.05, 0);
    ctx.lineTo(s * 0.02, s * 0.34);
    ctx.lineTo(-s * 0.06, s * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.1);
  ctx.lineTo(-s * 0.1, -s * 0.34);
  ctx.lineTo(s * 0.36, -s * 0.26);
  ctx.lineTo(s * 0.44, s * 0.06);
  ctx.lineTo(-s * 0.34, s * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.32, -s * 0.3);
  ctx.lineTo(s * 0.72, -s * 0.36);
  ctx.lineTo(s * 0.78, -s * 0.06);
  ctx.lineTo(s * 0.36, -s * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  teeth(ctx, s * 0.44, s * 0.76, -s * 0.06, 5, s * 0.1, '#ffffff');
  eye(ctx, s * 0.52, -s * 0.24, s * 0.06, '#ff6f5e', '#2a0608');
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.1);
  ctx.lineTo(-s * 0.66, -s * 0.34 + Math.sin(t * 2) * s * 0.04);
  ctx.lineTo(-s * 0.4, -s * 0.02);
  ctx.closePath();
  ctx.fill();
}

function wraith(ctx, s, t) {
  bloom(ctx, 0, -s * 0.4, s * 0.8, 'rgba(142,227,90,0.3)', 0.6);
  ctx.beginPath();
  ctx.moveTo(-s * 0.4, s * 0.16);
  ctx.quadraticCurveTo(-s * 0.46, -s * 0.5, 0, -s * 0.92);
  ctx.quadraticCurveTo(s * 0.46, -s * 0.5, s * 0.4, s * 0.16);
  ctx.quadraticCurveTo(0, s * 0.3, -s * 0.4, s * 0.16);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s * 0.9, s * 0.2, [[0, '#4a5f45'], [0.6, '#2a3a2e'], [1, 'rgba(18,28,22,0.2)']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(142,227,90,0.5)';
  ctx.lineWidth = s * 0.02;
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.3 + i * s * 0.3, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.2 + i * s * 0.3 + Math.sin(t * 1.4 + i) * s * 0.1, s * 0.2, -s * 0.34 + i * s * 0.3, s * 0.44);
    ctx.stroke();
  }
  eye(ctx, -s * 0.12, -s * 0.6, s * 0.075, '#d9ff9f', '#0c1a08');
  eye(ctx, s * 0.12, -s * 0.6, s * 0.075, '#d9ff9f', '#0c1a08');
}

function chorister(ctx, s, t) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.44, s * 0.2);
  ctx.lineTo(-s * 0.22, -s * 0.44);
  ctx.lineTo(s * 0.22, -s * 0.44);
  ctx.lineTo(s * 0.44, s * 0.2);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s * 0.5, s * 0.2, [[0, '#4a3a6b'], [1, '#1a1430']]);
  ctx.fill();
  ctx.strokeStyle = '#b07cff';
  ctx.lineWidth = s * 0.025;
  ctx.stroke();
  // Sleeves, so the robe is not one flat wedge.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * s * 0.2, -s * 0.36);
    ctx.quadraticCurveTo(side * s * 0.6, -s * 0.1 + Math.sin(t * 1.4 + side) * s * 0.04, side * s * 0.46, s * 0.2);
    ctx.lineTo(side * s * 0.24, s * 0.14);
    ctx.closePath();
    ctx.fillStyle = '#3a2d5e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(176,124,255,0.7)';
    ctx.lineWidth = s * 0.02;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.4);
  ctx.quadraticCurveTo(0, -s * 1.02, s * 0.3, -s * 0.4);
  ctx.quadraticCurveTo(0, -s * 0.26, -s * 0.3, -s * 0.4);
  ctx.closePath();
  ctx.fillStyle = '#6a56a8';
  ctx.fill();
  ctx.strokeStyle = '#d6c2ff';
  ctx.lineWidth = s * 0.025;
  ctx.stroke();
  const mouth = 0.16 + Math.abs(Math.sin(t * 1.5)) * 0.1;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.52, s * 0.12, s * mouth, 0, 0, TAU);
  ctx.fillStyle = '#0a0614';
  ctx.fill();
  bloom(ctx, 0, -s * 0.52, s * 0.3, 'rgba(176,124,255,0.6)', 0.8);
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
    eye(ctx, Math.cos(a) * s * 0.3, -s * 0.3 + Math.sin(a) * s * 0.3, s * 0.045, '#e9d9ff', '#2a1048');
  }
}

function jaw(ctx, s, t) {
  const gape = 0.1 + Math.abs(Math.sin(t * 1.1)) * 0.12;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5 + i * s * 0.2, s * 0.2);
    ctx.quadraticCurveTo(-s * 0.6 + i * s * 0.22 + Math.sin(t + i) * s * 0.1, -s * 0.3, -s * 0.7 + i * s * 0.24, -s * 0.8);
    ctx.strokeStyle = 'rgba(70,120,60,0.7)';
    ctx.lineWidth = s * 0.05;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.56, s * 0.44, 0, 0, TAU);
  ctx.fillStyle = vertical(ctx, -s * 0.5, s * 0.5, [[0, '#3c6b4a'], [1, '#12241c']]);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, s * 0.02, s * 0.42, s * gape * 2.4, 0, 0, TAU);
  ctx.fillStyle = '#1b0a0c';
  ctx.fill();
  teeth(ctx, -s * 0.4, s * 0.4, -s * gape * 2.1, 8, s * 0.16, '#f6ffe9');
  ctx.save();
  ctx.scale(1, -1);
  teeth(ctx, -s * 0.4, s * 0.4, -s * gape * 2.1 - s * 0.04, 8, s * 0.16, '#dff0cf');
  ctx.restore();
  eye(ctx, -s * 0.3, -s * 0.3, s * 0.08, '#ffe08a', '#1a1002');
  eye(ctx, s * 0.3, -s * 0.3, s * 0.08, '#ffe08a', '#1a1002');
}

function mirror(ctx, s, t) {
  ctx.save();
  ctx.rotate(Math.sin(t * 0.9) * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.lineTo(s * 0.46, -s * 0.2);
  ctx.lineTo(s * 0.3, s * 0.52);
  ctx.lineTo(-s * 0.3, s * 0.52);
  ctx.lineTo(-s * 0.46, -s * 0.2);
  ctx.closePath();
  const grad = ctx.createLinearGradient(-s * 0.4, -s * 0.8, s * 0.4, s * 0.5);
  grad.addColorStop(0, '#dff6ff');
  grad.addColorStop(0.45, '#7fb6d6');
  grad.addColorStop(0.55, '#e8fbff');
  grad.addColorStop(1, '#3b6a86');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = s * 0.03;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, -s * 0.9);
  ctx.lineTo(s * 0.1, s * 0.52);
  ctx.strokeStyle = 'rgba(10,30,45,0.5)';
  ctx.lineWidth = s * 0.05;
  ctx.stroke();
  eye(ctx, -s * 0.16, -s * 0.3, s * 0.07, '#0b2030', '#dff6ff');
  eye(ctx, s * 0.18, -s * 0.28, s * 0.07, '#0b2030', '#dff6ff');
  ctx.restore();
}

function sentinel(ctx, s, t) {
  bloom(ctx, 0, -s * 0.2, s * 0.9, 'rgba(82,169,255,0.4)', 0.7);
  ctx.strokeStyle = '#8fd4ff';
  ctx.lineWidth = s * 0.035;
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(0, -s * 0.2);
    ctx.rotate(t * (0.3 + i * 0.2) + i);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * (0.52 - i * 0.1), s * (0.2 + i * 0.08), 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, -s * 0.2, s * 0.24, 0, TAU);
  ctx.fillStyle = vertical(ctx, -s * 0.45, s * 0.05, [[0, '#30567a'], [1, '#0d1f30']]);
  ctx.fill();
  ctx.strokeStyle = '#cfe9ff';
  ctx.lineWidth = s * 0.025;
  ctx.stroke();
  eye(ctx, 0, -s * 0.2, s * 0.13, '#ffd9a0', '#1a0a02');
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.06);
  ctx.lineTo(s * 0.18, s * 0.06);
  ctx.lineTo(s * 0.1, s * 0.5);
  ctx.lineTo(-s * 0.1, s * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#1d3a52';
  ctx.fill();
}

function warden(ctx, s, t) {
  bloom(ctx, 0, -s * 0.3, s * 1.0, 'rgba(79,214,255,0.3)', 0.7);
  ctx.fillStyle = '#17405c';
  ctx.beginPath();
  ctx.moveTo(-s * 0.46, s * 0.56);
  ctx.lineTo(-s * 0.36, -s * 0.3);
  ctx.lineTo(s * 0.36, -s * 0.3);
  ctx.lineTo(s * 0.46, s * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b6f96';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * s * 0.42, -s * 0.24);
    ctx.rotate(side * (0.2 + Math.sin(t * 1.3) * 0.06));
    ctx.fillRect(-s * 0.1, 0, s * 0.2, s * 0.6);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, -s * 0.3);
  ctx.quadraticCurveTo(0, -s * 0.62, s * 0.5, -s * 0.3);
  ctx.quadraticCurveTo(0, -s * 0.16, -s * 0.5, -s * 0.3);
  ctx.closePath();
  ctx.fillStyle = '#4fd6ff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -s * 0.52, s * 0.2, 0, TAU);
  ctx.fillStyle = '#0e2d42';
  ctx.fill();
  ctx.strokeStyle = '#9fe9ff';
  ctx.lineWidth = s * 0.03;
  ctx.stroke();
  eye(ctx, -s * 0.07, -s * 0.54, s * 0.055, '#ffd9a0', '#120a02');
  eye(ctx, s * 0.07, -s * 0.54, s * 0.055, '#ffd9a0', '#120a02');
  ctx.save();
  ctx.translate(s * 0.62, -s * 0.1);
  ctx.rotate(0.12 + Math.sin(t * 1.1) * 0.04);
  ctx.strokeStyle = '#cfe9ff';
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.8);
  ctx.lineTo(0, s * 0.7);
  ctx.stroke();
  for (const prong of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(prong * s * 0.14, -s * 0.6);
    ctx.lineTo(prong * s * 0.14, -s * 1.0);
    ctx.stroke();
  }
  ctx.restore();
}

function colossus(ctx, s, t) {
  bloom(ctx, 0, -s * 0.34, s * 1.1, 'rgba(255,159,69,0.3)', 0.8);
  ctx.fillStyle = '#243a52';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * s * 0.3, s * 0.22);
    ctx.rotate(side * 0.1);
    ctx.fillRect(-s * 0.09, 0, s * 0.18, s * 0.56);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.56, s * 0.22);
  ctx.lineTo(-s * 0.44, -s * 0.3);
  ctx.lineTo(s * 0.44, -s * 0.3);
  ctx.lineTo(s * 0.56, s * 0.22);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s * 0.3, s * 0.22, [[0, '#3b5f80'], [1, '#13273a']]);
  ctx.fill();
  ctx.save();
  ctx.translate(0, -s * 0.52);
  ctx.rotate(Math.sin(t * 0.8) * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.42, 0, TAU);
  const lens = ctx.createRadialGradient(-s * 0.1, -s * 0.12, 0, 0, 0, s * 0.42);
  lens.addColorStop(0, '#fff6e0');
  lens.addColorStop(0.5, 'rgba(255,159,69,0.8)');
  lens.addColorStop(1, 'rgba(60,24,6,0.95)');
  ctx.fillStyle = lens;
  ctx.fill();
  ctx.strokeStyle = '#cfe9ff';
  ctx.lineWidth = s * 0.05;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.14, 0, TAU);
  ctx.fillStyle = '#2a0f04';
  ctx.fill();
  ctx.restore();
}

function bell(ctx, s, t) {
  bloom(ctx, 0, -s * 0.2, s * 1.1, 'rgba(176,124,255,0.35)', 0.8);
  ctx.strokeStyle = '#6c7f94';
  ctx.lineWidth = s * 0.04;
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.1);
  ctx.lineTo(0, -s * 0.78);
  ctx.stroke();
  const sway = Math.sin(t * 0.9) * 0.05;
  ctx.save();
  ctx.rotate(sway);
  ctx.beginPath();
  ctx.moveTo(-s * 0.62, s * 0.4);
  ctx.quadraticCurveTo(-s * 0.52, -s * 0.62, 0, -s * 0.78);
  ctx.quadraticCurveTo(s * 0.52, -s * 0.62, s * 0.62, s * 0.4);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s * 0.8, s * 0.4, [[0, '#7b6a9c'], [0.5, '#4a3f6b'], [1, '#241c3a']]);
  ctx.fill();
  ctx.strokeStyle = '#cdaaff';
  ctx.lineWidth = s * 0.035;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.1, -s * 0.7);
  ctx.lineTo(-s * 0.05, -s * 0.3);
  ctx.lineTo(s * 0.16, -s * 0.1);
  ctx.lineTo(-s * 0.02, s * 0.3);
  ctx.strokeStyle = '#1a0f2a';
  ctx.lineWidth = s * 0.06;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, s * 0.4, s * 0.62, s * 0.12, 0, 0, TAU);
  ctx.fillStyle = '#1b1430';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, s * 0.42, s * 0.14, 0, TAU);
  ctx.fillStyle = '#b07cff';
  ctx.fill();
  eye(ctx, -s * 0.2, -s * 0.34, s * 0.085, '#ffe9a8', '#180c2c');
  eye(ctx, s * 0.2, -s * 0.34, s * 0.085, '#ffe9a8', '#180c2c');
  ctx.restore();
}

function fathoms(ctx, s, t) {
  bloom(ctx, 0, -s * 0.3, s * 1.2, 'rgba(53,224,208,0.3)', 0.8);
  for (let i = 0; i < 9; i += 1) {
    const a = -Math.PI * 0.92 + (i / 8) * Math.PI * 0.84;
    ctx.save();
    ctx.translate(Math.cos(a) * s * 0.7, -s * 0.2 + Math.sin(a) * s * 0.6);
    ctx.rotate(a + Math.PI / 2 + Math.sin(t * 1.2 + i) * 0.1);
    ctx.fillStyle = 'rgba(70,150,150,0.85)';
    ctx.fillRect(-s * 0.035, 0, s * 0.07, s * 0.34);
    ctx.beginPath();
    ctx.arc(0, s * 0.34, s * 0.06, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, s * 0.56);
  ctx.lineTo(-s * 0.34, -s * 0.5);
  ctx.quadraticCurveTo(0, -s * 0.86, s * 0.34, -s * 0.5);
  ctx.lineTo(s * 0.42, s * 0.56);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, -s * 0.8, s * 0.56, [[0, '#1f5f5c'], [1, '#07201f']]);
  ctx.fill();
  ctx.strokeStyle = '#35e0d0';
  ctx.lineWidth = s * 0.035;
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    eye(ctx, (i - 1) * s * 0.2, -s * 0.42, s * 0.07, '#d9fff8', '#04201c');
  }
  teeth(ctx, -s * 0.26, s * 0.26, -s * 0.16, 6, s * 0.14, '#d9fff8');
}

function orrery(ctx, s, t) {
  bloom(ctx, 0, -s * 0.1, s * 1.4, 'rgba(255,207,92,0.3)', 0.9);
  ctx.strokeStyle = '#cdaaff';
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(0, -s * 0.1);
    ctx.rotate(t * (0.18 + i * 0.12) + i * 0.8);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * (0.9 - i * 0.14), s * (0.34 + i * 0.1), 0, 0, TAU);
    ctx.lineWidth = s * 0.028;
    ctx.strokeStyle = ['#cdaaff', '#8fd4ff', '#ffcf5c', '#35e0d0'][i];
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * (0.9 - i * 0.14), 0, s * 0.055, 0, TAU);
    ctx.fillStyle = ['#cdaaff', '#8fd4ff', '#ffcf5c', '#35e0d0'][i];
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 10; i += 1) {
    ctx.save();
    ctx.translate(0, -s * 0.1);
    ctx.rotate((i / 10) * TAU + t * 0.4);
    ctx.fillStyle = '#5c4a7a';
    ctx.fillRect(-s * 0.05, -s * 0.52, s * 0.1, s * 0.16);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, -s * 0.1, s * 0.36, 0, TAU);
  ctx.fillStyle = vertical(ctx, -s * 0.5, s * 0.3, [[0, '#3b2f5c'], [1, '#140e24']]);
  ctx.fill();
  ctx.strokeStyle = '#ffcf5c';
  ctx.lineWidth = s * 0.04;
  ctx.stroke();
  const core = ctx.createRadialGradient(0, -s * 0.1, 0, 0, -s * 0.1, s * 0.28);
  core.addColorStop(0, '#fffbe8');
  core.addColorStop(0.45, 'rgba(255,207,92,0.9)');
  core.addColorStop(1, 'rgba(255,111,94,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, -s * 0.1, s * 0.28, 0, TAU);
  ctx.fill();
  eye(ctx, 0, -s * 0.1, s * 0.1, '#1a0f2a', '#ffcf5c');
}

const ART = { wisp, crab, shoal, moth, hound, wraith, chorister, jaw, mirror, sentinel, warden, colossus, bell, fathoms, orrery };

/** How tall a creature of each tier is drawn. */
export const TIER_SIZE = { normal: 208, elite: 262, boss: 344 };

/**
 * Draw one creature: floor shadow, bob, hit flash and shiver included. `enemy.flash` and
 * `enemy.jolt` are set by the effects layer and decay here, so a hit is felt wherever it is drawn.
 */
export function drawEnemy(ctx, enemy, cx, cy, time, dt = 0) {
  const size = (TIER_SIZE[enemy.tier] ?? 128) * (enemy.alive ? 1 : 0.9);
  const bob = Math.sin(time * 1.3 + enemy.index * 1.7) * size * 0.022;
  const jolt = enemy.jolt > 0 ? Math.sin(enemy.jolt * 42) * enemy.jolt * 9 : 0;
  ctx.save();
  ctx.globalAlpha = enemy.alive ? 1 : clamp(0.4 - dt, 0, 1);
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.1, size * 0.4, size * 0.08, 0, 0, TAU);
  ctx.fillStyle = 'rgba(2,8,14,0.5)';
  ctx.fill();
  ctx.translate(cx + jolt, cy + bob);
  const painter = ART[enemy.art] ?? wisp;
  painter(ctx, size / 2, time);
  if (enemy.flash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = enemy.flash * 0.6;
    const painterFlash = ART[enemy.art] ?? wisp;
    ctx.save();
    ctx.filter = 'none';
    painterFlash(ctx, size / 2, time);
    ctx.restore();
  }
  ctx.restore();
  if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt * 3.4);
  if (enemy.jolt > 0) enemy.jolt = Math.max(0, enemy.jolt - dt * 3.8);
}

export function enemyArtNames() {
  return Object.keys(ART);
}
