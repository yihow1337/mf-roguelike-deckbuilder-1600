// Keyboard and mouse, translated into the game's own verbs.
//
// Every screen is fully playable both ways: the mouse uses the hit regions the renderer returned
// last frame, the keyboard uses number keys to pick, arrows to move a selection, Tab to switch
// target and Space to end the turn. Nothing in here knows a rule of the game.

import { SCREEN } from './game.js';

function hit(point, box) {
  return box && point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

/** Where a mouse event lands in the canvas's own 1280x720 space. */
function pointerOf(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

/** Recompute what the pointer is over, for the hover states the renderers draw. */
function updateHover(game, point) {
  game.pointer = point;
  game.hovered = -1;
  game.hoveredKey = null;
  const regions = game.regions ?? {};
  if (regions.deckView) {
    const found = (regions.deckView.cards ?? []).find((place) => hit(point, place.box));
    game.hovered = found ? found.index : -1;
    return found !== undefined && found !== null;
  }
  if (game.screen === SCREEN.BATTLE) {
    const card = regions.cardAt ? regions.cardAt(point) : null;
    game.hovered = card ? card.index : -1;
    const enemy = (regions.enemies ?? []).find((place) => place.enemy.alive && hit(point, place.box));
    return Boolean(card || enemy || hit(point, regions.endTurn));
  }
  if (game.screen === SCREEN.MAP) {
    const found = (regions.nodes ?? []).find((entry) => hit(point, entry.box));
    game.hoveredId = found ? found.node.id : null;
    if (found) {
      const options = game.run.available();
      const at = options.findIndex((n) => n.id === found.node.id);
      if (at !== -1) game.cursor = at;
    }
    return Boolean(found);
  }
  if (game.screen === SCREEN.REWARD) {
    const found = (regions.cards ?? []).find((place) => hit(point, place.box));
    game.hovered = found ? found.index : -1;
    return Boolean(found || hit(point, regions.skip));
  }
  if (game.screen === SCREEN.SHOP) {
    const card = (regions.cards ?? []).find((place) => hit(point, place.box));
    if (card) game.hoveredKey = card.key;
    const relic = (regions.relics ?? []).find((entry) => hit(point, entry.box));
    if (relic) game.hoveredKey = relic.key;
    const service = (regions.services ?? []).find((entry) => hit(point, entry.box));
    if (service) game.hoveredKey = service.key;
    return Boolean(card || relic || service || hit(point, regions.leave));
  }
  if (game.screen === SCREEN.ROOM) {
    const found = (regions.choices ?? []).find((entry) => hit(point, entry));
    game.hovered = found ? found.index : -1;
    return Boolean(found);
  }
  if (game.screen === SCREEN.DEAD || game.screen === SCREEN.VICTORY) return hit(point, regions.again);
  return game.screen === SCREEN.TITLE;
}

/** A click, routed to whatever is under it. */
function click(game, point) {
  const regions = game.regions ?? {};
  if (regions.deckView) {
    const view = regions.deckView;
    if (hit(point, view.close)) {
      game.cancelOverlay();
      return;
    }
    const found = (view.cards ?? []).find((place) => hit(point, place.box));
    if (found && game.picker && found.pickable) game.pickCard(found.card);
    return;
  }
  switch (game.screen) {
    case SCREEN.TITLE:
      game.newRun(game.seed);
      return;
    case SCREEN.BATTLE: {
      if (game.busyLeft > 0) return;
      if (hit(point, regions.endTurn)) {
        game.endTurn();
        return;
      }
      const card = regions.cardAt ? regions.cardAt(point) : null;
      if (card) {
        game.selectCard(card.index);
        return;
      }
      const enemy = (regions.enemies ?? []).find((place) => place.enemy.alive && hit(point, place.box));
      if (enemy) {
        game.clickEnemy(enemy.enemy);
        return;
      }
      game.selected = -1;
      return;
    }
    case SCREEN.MAP: {
      const found = (regions.nodes ?? []).find((entry) => hit(point, entry.box));
      if (found && game.run.canEnter(found.node)) game.enterNode(found.node);
      return;
    }
    case SCREEN.REWARD: {
      if (hit(point, regions.skip)) {
        game.skipReward();
        return;
      }
      const found = (regions.cards ?? []).find((place) => hit(point, place.box));
      if (found) game.takeCard(found.index);
      return;
    }
    case SCREEN.SHOP: {
      if (hit(point, regions.leave)) {
        game.leaveShop();
        return;
      }
      const card = (regions.cards ?? []).find((place) => hit(point, place.box));
      if (card) {
        game.buy(card.key);
        return;
      }
      const relic = (regions.relics ?? []).find((entry) => hit(point, entry.box));
      if (relic) {
        game.buy(relic.key);
        return;
      }
      const service = (regions.services ?? []).find((entry) => hit(point, entry.box));
      if (service) game.buy(service.key);
      return;
    }
    case SCREEN.ROOM: {
      if (game.room && game.room.result) {
        game.continueRoom();
        return;
      }
      const found = (regions.choices ?? []).find((entry) => hit(point, entry));
      if (found) game.choose(found.index);
      return;
    }
    case SCREEN.DEAD:
    case SCREEN.VICTORY:
      game.newRun(game.seed + 1);
      return;
    default:
  }
}

/** A key, routed by screen. Returns true when the key was used. */
function key(game, event) {
  const code = event.key;
  const digit = Number(code);
  if (code === 'd' || code === 'D') {
    if (game.picker) game.cancelOverlay();
    else game.toggleDeck();
    return true;
  }
  if (game.overlay === 'deck') {
    if (code === 'Escape' || code === 'Enter') {
      game.cancelOverlay();
      return true;
    }
    return false;
  }
  switch (game.screen) {
    case SCREEN.TITLE:
      if (code === 'Enter' || code === ' ') {
        game.newRun(game.seed);
        return true;
      }
      return false;
    case SCREEN.BATTLE:
      if (game.busyLeft > 0) return false;
      if (Number.isInteger(digit) && digit >= 1 && digit <= 9) {
        game.selectCard(digit - 1);
        return true;
      }
      if (code === 'ArrowLeft') {
        game.moveSelection(-1);
        return true;
      }
      if (code === 'ArrowRight') {
        game.moveSelection(1);
        return true;
      }
      if (code === 'Tab' || code === 'ArrowUp' || code === 'ArrowDown') {
        game.cycleTarget(code === 'ArrowUp' ? -1 : 1);
        return true;
      }
      if (code === 'Enter') {
        game.playSelected();
        return true;
      }
      if (code === ' ') {
        if (game.selected >= 0) game.playSelected();
        else game.endTurn();
        return true;
      }
      if (code === 'e' || code === 'E') {
        game.endTurn();
        return true;
      }
      if (code === 'Escape') {
        game.selected = -1;
        return true;
      }
      return false;
    case SCREEN.MAP:
      if (code === 'ArrowUp' || code === 'ArrowLeft') {
        game.moveCursor(-1);
        return true;
      }
      if (code === 'ArrowDown' || code === 'ArrowRight') {
        game.moveCursor(1);
        return true;
      }
      if (code === 'Enter' || code === ' ') {
        game.diveCursor();
        return true;
      }
      return false;
    case SCREEN.REWARD:
      if (Number.isInteger(digit) && digit >= 1 && digit <= 4) {
        game.takeCard(digit - 1);
        return true;
      }
      if (code === 'Escape' || code === 's' || code === 'S') {
        game.skipReward();
        return true;
      }
      return false;
    case SCREEN.SHOP:
      if (Number.isInteger(digit) && digit >= 1 && digit <= 5) {
        game.buy(`card:${digit - 1}`);
        return true;
      }
      if (digit === 6 || digit === 7) {
        const service = game.shop.services[digit - 6];
        if (service) game.buy(`service:${service.id}`);
        return true;
      }
      if (code === 'r' || code === 'R') {
        game.buy('relic:0');
        return true;
      }
      if (code === 'Escape' || code === 'Enter') {
        game.leaveShop();
        return true;
      }
      return false;
    case SCREEN.ROOM:
      if (game.room && game.room.result) {
        if (code === 'Enter' || code === ' ' || code === 'Escape') {
          game.continueRoom();
          return true;
        }
        return false;
      }
      if (Number.isInteger(digit) && digit >= 1 && digit <= 3) {
        game.choose(digit - 1);
        return true;
      }
      return false;
    case SCREEN.DEAD:
    case SCREEN.VICTORY:
      if (code === 'r' || code === 'R' || code === 'Enter' || code === ' ') {
        game.newRun(game.seed + 1);
        return true;
      }
      return false;
    default:
      return false;
  }
}

/** Wire a canvas and a game together. */
export function attachInput(canvas, game) {
  canvas.addEventListener('mousemove', (event) => {
    const point = pointerOf(canvas, event);
    const over = updateHover(game, point);
    canvas.classList.toggle('pointing', Boolean(over));
  });
  canvas.addEventListener('mouseleave', () => {
    game.pointer = { x: -1, y: -1 };
    game.hovered = -1;
    game.hoveredKey = null;
    game.hoveredId = null;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    const point = pointerOf(canvas, event);
    updateHover(game, point);
    if (event.button === 2) {
      game.selected = -1;
      return;
    }
    click(game, point);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey) return;
    if (key(game, event)) event.preventDefault();
  });
}
