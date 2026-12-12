// Boot: find the canvas, build the game, and either run the animation loop or render one frozen
// frame for a screenshot mode (?shot=play|map|reward|end|start&seed=1).

import { Audio } from './audio.js';
import { Game } from './game.js';
import { attachInput } from './input.js';
import { seedFromQuery } from './rng.js';
import { applyShot, shotFromQuery, stepShot } from './shots.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d', { alpha: false });
const shot = shotFromQuery(globalThis.location.search);
const seed = seedFromQuery(globalThis.location.search, (Date.now() % 100000) + 1);
const audio = new Audio();
const game = new Game({ seed, audio });

function paint(dt) {
  ctx.save();
  ctx.fillStyle = '#03070d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  game.render(ctx, dt);
}

if (shot) {
  // One deterministic frame: no clock, no animation loop, nothing random.
  const warmUp = applyShot(game, shot);
  stepShot(game, warmUp);
  await document.fonts.ready;
  paint(1 / 60);
  document.body.dataset.shot = shot;
  document.title = `TIDEGLASS - ${shot}`;
} else {
  attachInput(canvas, game);
  const unlock = () => audio.unlock();
  globalThis.addEventListener('keydown', unlock, { once: true });
  canvas.addEventListener('mousedown', unlock, { once: true });

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt);
    paint(dt);
    requestAnimationFrame(frame);
  };
  await document.fonts.ready.catch(() => {});
  requestAnimationFrame(frame);
}
