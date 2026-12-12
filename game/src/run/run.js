// A run: your diver, your purse, your deck, your relics and where you stand on the map.
//
// Everything that outlives a single fight lives here, and every verb an event or a reward needs
// (heal, damage, addCard, grantRelic...) is a method on it, so content files never reach into the
// deck themselves.

import { Rng } from '../rng.js';
import { makeCard, rewardPool, STARTER_DECK, canUpgrade, nameOf } from '../content/cards.js';
import { availableRelics, relicById } from '../content/relics.js';
import { generateMap, nodeById } from './mapgen.js';
import { goldFor } from './encounters.js';

export const START_HP = 80;
export const START_GOLD = 65;

export class Run {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = new Rng(seed);
    this.player = { hp: START_HP, maxHp: START_HP, block: 0, statuses: {} };
    this.gold = START_GOLD;
    this.relics = [];
    this.deck = STARTER_DECK.map((id) => makeCard(id));
    this.map = generateMap(this.rng);
    this.nodeId = null;
    this.depth = 0;
    this.eventsSeen = [];
    this.outcome = null;
    this.stats = {
      roomsCleared: 0, fights: 0, elites: 0, bosses: 0,
      damageDealt: 0, damageTaken: 0, cardsPlayed: 0, goldEarned: 0, turns: 0,
    };
  }

  get hp() {
    return this.player.hp;
  }

  get maxHp() {
    return this.player.maxHp;
  }

  set maxHp(value) {
    this.player.maxHp = value;
  }

  set hp(value) {
    this.player.hp = Math.max(0, Math.min(this.player.maxHp, value));
  }

  // ---------------------------------------------------------------- the diver
  heal(amount) {
    const healed = Math.min(amount, this.player.maxHp - this.player.hp);
    this.player.hp += healed;
    return healed;
  }

  damage(amount) {
    this.player.hp = Math.max(0, this.player.hp - amount);
    if (this.player.hp === 0) this.outcome = 'dead';
    return amount;
  }

  gainGold(amount) {
    this.gold += amount;
    this.stats.goldEarned += amount;
  }

  spendGold(amount) {
    this.gold = Math.max(0, this.gold - amount);
  }

  // ---------------------------------------------------------------- the deck
  addCard(id, upgraded = false) {
    const card = makeCard(id, upgraded);
    this.deck.push(card);
    return card;
  }

  /** A random card of a rarity, added to the deck; returns its printed name. */
  addRandomCard(rng, rarity = null) {
    const pool = rewardPool().filter((c) => rarity === null || c.rarity === rarity);
    const def = rng.pick(pool);
    return nameOf(this.addCard(def.id));
  }

  removeCard(card) {
    const at = this.deck.indexOf(card);
    if (at === -1) return false;
    this.deck.splice(at, 1);
    return true;
  }

  removeCardById(id) {
    const found = this.deck.find((c) => c.id === id);
    return found ? this.removeCard(found) : false;
  }

  removeRandomCard(rng) {
    if (this.deck.length <= 4) return null;
    const card = rng.pick(this.deck);
    const name = nameOf(card);
    this.removeCard(card);
    return name;
  }

  /** Temper one card that can still take an edge; returns its name. */
  upgradeRandom(rng) {
    const options = this.deck.filter(canUpgrade);
    if (options.length === 0) return null;
    const card = rng.pick(options);
    card.upgraded = true;
    return nameOf(card);
  }

  upgradeCard(card) {
    if (!canUpgrade(card)) return false;
    card.upgraded = true;
    return true;
  }

  /** How many of each kind of card the deck holds, for the end screen and the map panel. */
  deckSummary() {
    const counts = { attack: 0, skill: 0, power: 0, curse: 0, upgraded: 0 };
    for (const card of this.deck) {
      counts[card.def.type] = (counts[card.def.type] ?? 0) + 1;
      if (card.upgraded) counts.upgraded += 1;
    }
    return counts;
  }

  // ---------------------------------------------------------------- relics
  hasRelic(id) {
    return this.relics.includes(id);
  }

  grantRelic(rng, rarity = null) {
    const pool = availableRelics(this.relics, rarity);
    if (pool.length === 0) return null;
    const relic = rng.pick(pool);
    this.takeRelic(relic.id);
    return relic;
  }

  takeRelic(id) {
    if (this.relics.includes(id)) return null;
    this.relics.push(id);
    const relic = relicById(id);
    if (typeof relic.onPickUp === 'function') relic.onPickUp(this);
    return relic;
  }

  relicSum(field) {
    let total = 0;
    for (const id of this.relics) total += relicById(id)[field] ?? 0;
    return total;
  }

  // ---------------------------------------------------------------- the map
  get node() {
    return this.nodeId === null ? null : nodeById(this.map, this.nodeId);
  }

  /** The rooms you may dive into next. */
  available() {
    if (this.nodeId === null) return this.map.byDepth[0];
    const here = this.node;
    if (!here.cleared) return [here];
    return here.next.map((id) => nodeById(this.map, id));
  }

  canEnter(node) {
    return this.available().some((n) => n.id === node.id);
  }

  enter(node) {
    if (!this.canEnter(node)) return false;
    this.nodeId = node.id;
    this.depth = node.depth;
    node.visited = true;
    return true;
  }

  /** The room is done: pay it out, tick the relics that care, and see whether the dive is over. */
  clearRoom() {
    const node = this.node;
    if (!node || node.cleared) return 0;
    node.cleared = true;
    this.stats.roomsCleared += 1;
    let gold = 0;
    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      this.stats.fights += 1;
      if (node.type === 'elite') this.stats.elites += 1;
      if (node.type === 'boss') this.stats.bosses += 1;
      gold = goldFor(this.rng, node.depth, node.type);
      if (node.type !== 'combat') gold += this.relicSum('eliteGold');
      this.gainGold(gold);
    }
    for (const id of this.relics) {
      const relic = relicById(id);
      if (typeof relic.onRoomCleared === 'function') relic.onRoomCleared(this);
    }
    if (node.type === 'boss' && node.depth >= this.map.depth) this.outcome = 'victory';
    return gold;
  }

  /** Fold a finished fight's numbers into the run's record. */
  absorb(combatStats) {
    this.stats.damageDealt += combatStats.damageDealt;
    this.stats.damageTaken += combatStats.damageTaken;
    this.stats.cardsPlayed += combatStats.cardsPlayed;
    this.stats.turns += combatStats.turns;
  }

  /** A fresh event this run has not shown yet. */
  nextEventId(rng, events) {
    const unseen = events.filter((e) => !this.eventsSeen.includes(e.id));
    const chosen = rng.pick(unseen.length > 0 ? unseen : events);
    this.eventsSeen.push(chosen.id);
    return chosen.id;
  }
}
