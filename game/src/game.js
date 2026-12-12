// The state machine: which screen is up, what the room you walked into does, and every verb the
// input layer is allowed to call.
//
// Nothing here draws and nothing here reads the keyboard. render() hands the frame to the right
// ui/ module and keeps the hit regions it returns, so input.js only has to translate a click or a
// key into one of these methods.

import { Combat } from './rules/combat.js';
import { Run } from './run/run.js';
import { cardReward, restOptions, shopStock } from './run/rewards.js';
import { EVENTS, eventById } from './content/events.js';
import { makeCard } from './content/cards.js';
import { Fx } from './ui/fx.js';
import { anchorOf, drawBattle, enemyLayout } from './ui/battlescreen.js';
import { drawMap } from './ui/mapscreen.js';
import { drawReward } from './ui/rewardscreen.js';
import { drawShop } from './ui/shopscreen.js';
import { drawChoiceRoom, restRoom } from './ui/eventscreen.js';
import { drawDeckView } from './ui/deckview.js';
import { drawEnd, drawTitle } from './ui/endscreen.js';

export const SCREEN = {
  TITLE: 'title',
  MAP: 'map',
  BATTLE: 'battle',
  REWARD: 'reward',
  SHOP: 'shop',
  ROOM: 'room',
  DEAD: 'dead',
  VICTORY: 'victory',
};

export class Game {
  constructor(options = {}) {
    this.seed = options.seed ?? 1;
    this.audio = options.audio ?? null;
    this.fx = new Fx(this.seed + 7);
    this.time = 0;
    this.screen = SCREEN.TITLE;
    this.overlay = null;
    this.picker = null;
    this.run = null;
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.room = null;
    this.regions = {};
    this.selected = -1;
    this.hovered = -1;
    this.hoveredId = null;
    this.cursor = 0;
    this.targetIndex = 0;
    this.pointer = { x: -1, y: -1 };
    this.busyLeft = 0;
    if (options.start) this.newRun(this.seed);
  }

  // ---------------------------------------------------------------- run lifecycle
  newRun(seed = this.seed) {
    this.seed = seed;
    this.run = new Run(seed);
    this.fx = new Fx(seed + 7);
    this.combat = null;
    this.screen = SCREEN.MAP;
    this.overlay = null;
    this.picker = null;
    this.cursor = 0;
    this.selected = -1;
    return this.run;
  }

  toTitle() {
    this.screen = SCREEN.TITLE;
  }

  /** Walk into a room: start its fight, open its shop, ask its question. */
  enterNode(node) {
    if (!this.run.enter(node)) return false;
    this.selected = -1;
    this.targetIndex = 0;
    this.fx.reset();
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      this.combat = new Combat(this.run, node.encounter, this.run.rng, this.fx);
      this.combat.start();
      this.screen = SCREEN.BATTLE;
      this.sound(node.type === 'boss' ? 'boss' : 'fight');
    } else if (node.type === 'shop') {
      this.shop = shopStock(this.run.rng, this.run);
      this.screen = SCREEN.SHOP;
    } else if (node.type === 'rest') {
      this.room = { ...restRoom(restOptions(this.run)), kind: 'rest' };
      this.screen = SCREEN.ROOM;
    } else {
      const id = node.eventId ?? this.run.nextEventId(this.run.rng, EVENTS);
      node.eventId = id;
      const event = eventById(id);
      this.room = { ...event, kind: 'event', result: null };
      this.screen = SCREEN.ROOM;
    }
    return true;
  }

  /** The chart, once a room is done with. */
  toMap() {
    this.run.clearRoom();
    if (this.run.outcome === 'victory') {
      this.screen = SCREEN.VICTORY;
      return;
    }
    this.cursor = 0;
    this.screen = SCREEN.MAP;
  }

  // ---------------------------------------------------------------- the fight
  get hand() {
    return this.combat ? this.combat.piles.hand : [];
  }

  selectCard(index) {
    if (!this.combat || this.combat.over) return;
    if (index < 0 || index >= this.hand.length) return;
    const card = this.hand[index];
    if (this.selected === index) {
      this.playSelected();
      return;
    }
    this.selected = index;
    this.targetIndex = this.firstLivingTarget();
    this.sound('select');
    if (card.def.target !== 'enemy') this.playSelected();
  }

  moveSelection(step) {
    if (this.hand.length === 0) return;
    if (this.selected === -1) this.selected = step > 0 ? 0 : this.hand.length - 1;
    else this.selected = (this.selected + step + this.hand.length) % this.hand.length;
    this.sound('select');
  }

  firstLivingTarget() {
    const living = this.combat.enemies.filter((e) => e.alive);
    if (living.length === 0) return 0;
    return this.combat.enemies.indexOf(living[0]);
  }

  cycleTarget(step = 1) {
    const living = this.combat.enemies.filter((e) => e.alive);
    if (living.length === 0) return;
    const current = living.findIndex((e) => e === this.combat.enemies[this.targetIndex]);
    const next = ((current === -1 ? 0 : current) + step + living.length) % living.length;
    this.targetIndex = this.combat.enemies.indexOf(living[next]);
    this.sound('select');
  }

  targetEnemy() {
    const enemy = this.combat.enemies[this.targetIndex];
    if (enemy && enemy.alive) return enemy;
    const living = this.combat.enemies.filter((e) => e.alive);
    return living[0] ?? null;
  }

  /** Play the selected card at the current target. */
  playSelected(target = null) {
    if (!this.combat || this.combat.over || this.selected === -1) return false;
    const card = this.hand[this.selected];
    if (!card) return false;
    const aim = card.def.target === 'enemy' ? target ?? this.targetEnemy() : null;
    const played = this.combat.playCard(card, aim);
    if (!played) {
      this.sound('deny');
      return false;
    }
    this.sound(card.def.type === 'attack' ? 'attack' : 'skill');
    this.selected = -1;
    this.afterCombatStep();
    return true;
  }

  /** Click a creature: play the held card at it, or just aim at it. */
  clickEnemy(enemy) {
    if (!this.combat || !enemy.alive) return;
    const card = this.selected >= 0 ? this.hand[this.selected] : null;
    this.targetIndex = this.combat.enemies.indexOf(enemy);
    if (card && card.def.target === 'enemy') this.playSelected(enemy);
  }

  endTurn() {
    if (!this.combat || this.combat.over || this.busyLeft > 0) return;
    this.selected = -1;
    this.sound('endturn');
    this.combat.endTurn();
    this.busyLeft = 0.45;
    this.afterCombatStep();
  }

  /** After anything that could have ended the fight. */
  afterCombatStep() {
    if (!this.combat || !this.combat.over) return;
    if (this.combat.over === 'lost') {
      this.run.absorb(this.combat.stats);
      this.run.outcome = 'dead';
      this.screen = SCREEN.DEAD;
      this.sound('lose');
      return;
    }
    const node = this.run.node;
    this.run.absorb(this.combat.stats);
    const gold = this.run.clearRoom();
    const count = node.type === 'combat' ? 3 : 4;
    let relic = null;
    if (node.type === 'elite') relic = this.run.grantRelic(this.run.rng);
    if (node.type === 'boss') relic = this.run.grantRelic(this.run.rng, 'boss') ?? this.run.grantRelic(this.run.rng);
    if (this.run.outcome === 'victory') {
      this.screen = SCREEN.VICTORY;
      this.sound('win');
      return;
    }
    this.reward = {
      cards: cardReward(this.run.rng, this.run.depth, count),
      gold,
      relic,
      title: node.type === 'boss' ? 'BOSS FELLED' : node.type === 'elite' ? 'ELITE SHATTERED' : 'SPOILS OF THE DEPTH',
      note: node.type === 'combat' ? null : 'The depth gives up something it was keeping.',
    };
    this.screen = SCREEN.REWARD;
    this.sound('reward');
  }

  // ---------------------------------------------------------------- rewards
  takeCard(index) {
    if (this.screen !== SCREEN.REWARD) return;
    const card = this.reward.cards[index];
    if (!card) return;
    this.run.deck.push(card);
    this.sound('take');
    this.reward = null;
    this.screen = SCREEN.MAP;
    this.cursor = 0;
  }

  skipReward() {
    if (this.screen !== SCREEN.REWARD) return;
    this.reward = null;
    this.screen = SCREEN.MAP;
    this.cursor = 0;
  }

  // ---------------------------------------------------------------- the trader
  buy(key) {
    if (this.screen !== SCREEN.SHOP || this.shop.bought.includes(key)) return;
    const [kind, which] = key.split(':');
    if (kind === 'card') {
      const entry = this.shop.cards[Number(which)];
      if (!entry || this.run.gold < entry.price) {
        this.sound('deny');
        return;
      }
      this.run.spendGold(entry.price);
      this.run.deck.push(makeCard(entry.card.id, entry.card.upgraded));
      this.shop.bought.push(key);
      this.sound('take');
    } else if (kind === 'relic') {
      const entry = this.shop.relics[Number(which)];
      if (!entry || this.run.gold < entry.price) {
        this.sound('deny');
        return;
      }
      this.run.spendGold(entry.price);
      this.run.takeRelic(entry.relic.id);
      this.shop.bought.push(key);
      this.sound('take');
    } else {
      const service = this.shop.services.find((s) => s.id === which);
      if (!service || this.run.gold < service.price) {
        this.sound('deny');
        return;
      }
      this.openPicker(which === 'temper' ? 'temper' : 'remove', (card) => {
        this.run.spendGold(service.price);
        if (which === 'temper') this.run.upgradeCard(card);
        else this.run.removeCard(card);
        this.shop.bought.push(key);
        this.sound('take');
      });
    }
  }

  leaveShop() {
    if (this.screen !== SCREEN.SHOP) return;
    this.shop = null;
    this.toMap();
  }

  // ---------------------------------------------------------------- events and rest
  choose(index) {
    if (this.screen !== SCREEN.ROOM || !this.room || this.room.result) return;
    const choice = this.room.choices[index];
    if (!choice) return;
    if (typeof choice.enabled === 'function' && !choice.enabled(this.run)) {
      this.sound('deny');
      return;
    }
    if (this.room.kind === 'rest') {
      if (choice.id === 'mend') {
        const option = restOptions(this.run).find((o) => o.id === 'mend');
        const healed = this.run.heal(option.amount);
        this.room.result = `You breathe, and ${healed} points of you knit back together.`;
      } else if (choice.id === 'study') {
        this.run.gainGold(45);
        this.room.result = 'You copy what the walls remember and sell it to yourself: 45 gold.';
      } else {
        this.openPicker('temper', (card) => {
          this.run.upgradeCard(card);
          this.room.result = `${card.def.name} comes out of the fire with a finer edge.`;
        });
        return;
      }
    } else {
      this.room.result = choice.apply(this.run, this.run.rng);
    }
    this.sound('take');
    if (this.run.hp <= 0) {
      this.run.outcome = 'dead';
      this.screen = SCREEN.DEAD;
    }
  }

  continueRoom() {
    if (this.screen !== SCREEN.ROOM) return;
    if (!this.room.result) return;
    this.room = null;
    this.toMap();
  }

  // ---------------------------------------------------------------- overlays
  toggleDeck() {
    if (this.picker) return;
    this.overlay = this.overlay === 'deck' ? null : 'deck';
  }

  openPicker(mode, onPick) {
    this.picker = { mode, onPick };
    this.overlay = 'deck';
  }

  pickCard(card) {
    if (!this.picker) return;
    const { onPick } = this.picker;
    this.picker = null;
    this.overlay = null;
    onPick(card);
  }

  cancelOverlay() {
    this.picker = null;
    this.overlay = null;
  }

  // ---------------------------------------------------------------- map
  moveCursor(step) {
    const options = this.run.available();
    if (options.length === 0) return;
    this.cursor = (this.cursor + step + options.length) % options.length;
    this.sound('select');
  }

  diveCursor() {
    const options = this.run.available();
    const node = options[this.cursor % options.length];
    if (node) this.enterNode(node);
  }

  sound(name) {
    if (this.audio) this.audio.play(name);
  }

  // ---------------------------------------------------------------- frame
  update(dt) {
    this.time += dt;
    if (this.busyLeft > 0) this.busyLeft = Math.max(0, this.busyLeft - dt);
    const anchor = this.screen === SCREEN.BATTLE && this.combat
      ? (target) => anchorOf(target, enemyLayout(this.combat))
      : () => ({ x: 640, y: 360 });
    this.fx.update(dt, anchor);
  }

  render(ctx, dt = 0) {
    const shared = { run: this.run, time: this.time, dt };
    if (this.screen === SCREEN.TITLE) {
      this.regions = drawTitle(ctx, { time: this.time, seed: this.seed });
    } else if (this.screen === SCREEN.BATTLE) {
      this.regions = drawBattle(ctx, {
        ...shared,
        combat: this.combat,
        fx: this.fx,
        selected: this.selected,
        hovered: this.hovered,
        pointer: this.pointer,
        targetIndex: this.targetIndex,
        busy: this.busyLeft > 0,
      });
    } else if (this.screen === SCREEN.MAP) {
      this.regions = drawMap(ctx, { ...shared, hoverId: this.hoveredId, cursor: this.cursor });
    } else if (this.screen === SCREEN.REWARD) {
      this.regions = drawReward(ctx, { ...shared, reward: this.reward, hovered: this.hovered });
    } else if (this.screen === SCREEN.SHOP) {
      this.regions = drawShop(ctx, { ...shared, shop: this.shop, hovered: this.hoveredKey ?? null });
    } else if (this.screen === SCREEN.ROOM) {
      this.regions = drawChoiceRoom(ctx, { ...shared, room: this.room, hovered: this.hovered });
    } else if (this.screen === SCREEN.DEAD || this.screen === SCREEN.VICTORY) {
      this.regions = drawEnd(ctx, { ...shared, victory: this.screen === SCREEN.VICTORY });
    }
    if (this.overlay === 'deck') {
      this.regions = {
        ...this.regions,
        deckView: drawDeckView(ctx, { run: this.run, mode: this.picker ? this.picker.mode : null, hovered: this.hovered }),
      };
    }
    return this.regions;
  }
}
