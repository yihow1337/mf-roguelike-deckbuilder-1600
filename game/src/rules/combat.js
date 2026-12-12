// The fight itself: turns, the Tide, energy, what a card does when it lands, and what the
// creatures do back.
//
// Combat owns no pixels. It mutates its own state and reports what happened twice: as a line in
// `log` (which the battle screen prints) and as a call into `fx` (which the battle screen animates
// as a damage number, a shake or a banner). That split is why the same engine runs the game, the
// screenshot modes and a headless test.

import { Piles } from './deck.js';
import { addStacks, clearStatus, decayStatuses, modifyDamage, stacks } from './statuses.js';
import { costOf, isPlayable, nameOf, valuesOf } from '../content/cards.js';
import { intentKind } from '../content/enemies.js';
import { relicById } from '../content/relics.js';

const NO_FX = {
  hit() {}, heal() {}, blocked() {}, gainBlock() {}, shake() {}, banner() {}, tide() {}, death() {}, card() {},
};

export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;

/** One creature in the fight, built from its bestiary entry. */
function spawn(def, rng, index, total) {
  const hp = rng.int(def.hp[0], def.hp[1]);
  return {
    def,
    name: def.name,
    art: def.art,
    tier: def.tier,
    hp,
    maxHp: hp,
    block: 0,
    statuses: {},
    index,
    total,
    patternIndex: 0,
    move: null,
    alive: true,
    phased: false,
    flash: 0,
    jolt: 0,
    deathAt: 0,
  };
}

export class Combat {
  constructor(run, encounter, rng, fx = NO_FX) {
    this.run = run;
    this.rng = rng;
    this.fx = fx;
    this.player = run.player;
    this.player.block = 0;
    this.player.statuses = {};
    this.piles = new Piles(run.deck.slice(), rng);
    this.energyMax = BASE_ENERGY + this.relicSum('energy');
    this.energy = this.energyMax;
    this.drawPerTurn = BASE_DRAW + this.relicSum('draw');
    this.turn = 0;
    this.tide = 'high';
    this.enemies = encounter.map((def, i) => spawn(def, rng, i, encounter.length));
    this.over = null;
    this.log = [];
    this.playedThisTurn = 0;
    this.attacksThisTurn = 0;
    this.doubleHits = false;
    this.cardSource = 'hook';
    this.stats = { damageDealt: 0, damageTaken: 0, cardsPlayed: 0, turns: 0 };
    this.banner = null;
  }

  // ---------------------------------------------------------------- relics
  relics() {
    return this.run.relics.map(relicById);
  }

  relicSum(field) {
    let total = 0;
    for (const r of this.relics()) total += r[field] ?? 0;
    return total;
  }

  hasRelic(id) {
    return this.run.relics.includes(id);
  }

  fireRelics(hook, ...args) {
    for (const r of this.relics()) if (typeof r[hook] === 'function') r[hook](this, ...args);
  }

  // ---------------------------------------------------------------- state readers
  isHigh() {
    return this.tide === 'high';
  }

  isLow() {
    return this.tide === 'low';
  }

  living() {
    return this.enemies.filter((e) => e.alive);
  }

  stacksOn(holder, id) {
    return holder ? stacks(holder, id) : 0;
  }

  randomEnemy() {
    const alive = this.living();
    return alive.length === 0 ? null : alive[Math.floor(this.rng.float() * alive.length)];
  }

  /** The largest single attack aimed at you this turn, which Hollow Mirror turns into Block. */
  biggestIncoming() {
    let worst = 0;
    for (const e of this.living()) {
      const incoming = this.intentDamage(e);
      if (incoming.total > worst) worst = incoming.total;
    }
    return worst;
  }

  say(line) {
    this.log.push(line);
    if (this.log.length > 40) this.log.shift();
  }

  // ---------------------------------------------------------------- turn flow
  start() {
    this.say('You slip into the dark water.');
    this.fireRelics('onCombatStart');
    this.beginTurn();
  }

  beginTurn() {
    if (this.over) return;
    this.turn += 1;
    this.stats.turns = this.turn;
    if (this.turn > 1) this.flipTide('the turn');
    if (stacks(this.player, 'anchored') > 0) clearStatus(this.player, 'anchored');
    else this.player.block = 0;
    this.energy = this.energyMax + stacks(this.player, 'gearbrace');
    this.playedThisTurn = 0;
    this.attacksThisTurn = 0;
    const guard = stacks(this.player, 'prismGuard');
    if (guard > 0) this.gainBlock(guard, 'hook');
    this.fireRelics('onTurnStart');
    this.draw(this.drawPerTurn + stacks(this.player, 'clockHeart'));
    for (const e of this.living()) this.planIntent(e);
    this.say(`Turn ${this.turn}: the tide is ${this.tide}.`);
  }

  /** The player's turn ends: chants and curses resolve, then every creature acts. */
  endTurn() {
    if (this.over) return;
    const chant = stacks(this.player, 'chant');
    if (chant > 0) {
      this.say(`Hollow Chant rings out for ${chant}.`);
      this.dealDamageAll(chant, 'hook');
    }
    for (const card of this.piles.hand) {
      if (card.id === 'silt') {
        this.damagePlayer(1, null, { pierce: true, label: 'Silt' });
      }
    }
    const mend = stacks(this.player, 'mend');
    if (mend > 0) this.healPlayer(mend);
    this.tickPoison(this.player);
    decayStatuses(this.player);
    this.piles.discardHand();
    if (this.checkOver()) return;
    this.enemyPhase();
    if (this.checkOver()) return;
    this.beginTurn();
  }

  enemyPhase() {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const fort = stacks(e, 'fortified');
      if (fort > 0) {
        e.block += fort;
        this.fx.gainBlock(e, fort);
      }
      this.act(e);
      if (this.over) return;
      this.tickPoison(e);
      decayStatuses(e);
    }
  }

  /** Decide what a creature will do next, and show it. */
  planIntent(e) {
    const def = e.def;
    const id = typeof def.plan === 'function'
      ? def.plan(e, this)
      : def.pattern[e.patternIndex % def.pattern.length];
    e.move = { id, ...def.moves[id] };
    e.move.kind = intentKind(e.move);
  }

  /** What the banner should say: damage after Resolve, Weak and your Vulnerable. */
  intentDamage(e) {
    if (!e.move || !e.move.dmg) return { each: 0, hits: 0, total: 0 };
    const each = modifyDamage(e.move.dmg, e, this.player);
    const hits = e.move.hits ?? 1;
    return { each, hits, total: each * hits };
  }

  act(e) {
    if (!e.move) this.planIntent(e);
    const move = e.move;
    if (move.block) {
      e.block += move.block;
      this.fx.gainBlock(e, move.block);
    }
    if (move.dmg) {
      const hits = move.hits ?? 1;
      for (let i = 0; i < hits; i += 1) {
        if (!e.alive || this.over) break;
        this.damagePlayer(modifyDamage(move.dmg, e, this.player), e, { label: move.label, delay: i * 0.16 });
      }
    }
    if (move.player) {
      for (const [id, n] of Object.entries(move.player)) {
        addStacks(this.player, id, n);
        this.fx.banner(`${move.label}: ${id} +${n}`, 'bad');
      }
    }
    if (move.self) for (const [id, n] of Object.entries(move.self)) addStacks(e, id, n);
    if (move.heal) {
      e.hp = Math.min(e.maxHp, e.hp + move.heal);
      this.fx.heal(e, move.heal);
    }
    this.say(`${e.name} uses ${move.label}.`);
    e.patternIndex += 1;
    if (e.def.flipsTide && e.tier === 'boss' && e.phased) this.flipTide(e.name);
    this.planIntent(e);
  }

  tickPoison(holder) {
    const n = stacks(holder, 'corrode');
    if (n <= 0) return;
    if (holder === this.player) this.damagePlayer(n, null, { pierce: true, label: 'Corrode' });
    else this.hurt(holder, n, { pierce: true, label: 'Corrode' });
  }

  // ---------------------------------------------------------------- the Tide
  flipTide(cause = 'the turn') {
    this.tide = this.tide === 'high' ? 'low' : 'high';
    this.fx.tide(this.tide, cause);
    const moon = stacks(this.player, 'moonGear');
    if (moon > 0) this.gainBlock(moon, 'hook');
    const sun = stacks(this.player, 'sunGear');
    if (sun > 0) this.dealDamageAll(sun, 'hook');
    this.fireRelics('onTideFlip');
  }

  // ---------------------------------------------------------------- playing a card
  canPlay(card) {
    if (this.over) return false;
    if (!isPlayable(card)) return false;
    return costOf(card) <= this.energy;
  }

  /** Play one card from hand at an optional enemy. Returns true when it was spent. */
  playCard(card, target = null) {
    if (!this.canPlay(card)) return false;
    const def = card.def;
    const v = valuesOf(card);
    const aim = def.target === 'enemy' ? (target && target.alive ? target : this.randomEnemy()) : null;
    if (def.target === 'enemy' && !aim) return false;
    this.energy -= costOf(card);
    this.piles.remove(card);
    this.playedThisTurn += 1;
    this.stats.cardsPlayed += 1;
    this.fx.card(card, aim);
    this.cardSource = 'card';
    this.doubleHits = def.type === 'attack' && this.attacksThisTurn === 0 && stacks(this.player, 'echoLens') > 0;
    if (this.doubleHits) this.fx.banner('ECHO LENS', 'good');
    if (def.type === 'attack') this.attacksThisTurn += 1;
    this.say(`You play ${nameOf(card)}.`);
    def.play(this, v, aim);
    this.doubleHits = false;
    this.cardSource = 'hook';
    if (def.exhaust) this.piles.exhaust(card);
    else this.piles.discardPile.push(card);
    this.fireRelics('onCardPlayed', card, this.playedThisTurn);
    this.checkOver();
    return true;
  }

  // ---------------------------------------------------------------- effects cards call
  dealDamage(target, amount, options = {}) {
    if (!target || !target.alive) return;
    const times = (options.times ?? 1) * (this.doubleHits ? 2 : 1);
    for (let i = 0; i < times; i += 1) {
      if (!target.alive) break;
      let dmg = modifyDamage(amount, this.player, target);
      if (this.cardSource === 'card') {
        if (this.isHigh()) dmg += 2;
        dmg += this.relicSum('dmgHigh') * (this.isHigh() ? 1 : 0);
      }
      this.hurt(target, dmg, { delay: i * 0.12 });
      const barbs = stacks(target, 'barbs');
      if (barbs > 0) this.damagePlayer(barbs, target, { label: 'Barbs' });
    }
  }

  dealDamageAll(amount, source = null) {
    const previous = this.cardSource;
    if (source) this.cardSource = source;
    for (const e of this.living().slice()) this.dealDamage(e, amount);
    this.cardSource = previous;
  }

  /** Damage already modified: apply it to an enemy's block, then its hit points. */
  hurt(target, amount, options = {}) {
    if (!target || !target.alive || amount <= 0) return;
    let left = amount;
    if (!options.pierce && target.block > 0) {
      const soaked = Math.min(target.block, left);
      target.block -= soaked;
      left -= soaked;
      if (soaked > 0) this.fx.blocked(target, soaked, options.delay ?? 0);
    }
    if (left > 0) {
      target.hp -= left;
      this.stats.damageDealt += left;
      this.fx.hit(target, left, options.delay ?? 0);
      this.fx.shake(2 + Math.min(8, left / 4));
    }
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      this.fx.death(target);
      this.say(`${target.name} shatters.`);
    }
    this.checkOver();
  }

  damagePlayer(amount, source, options = {}) {
    let dmg = amount;
    if (source && !options.pierce) dmg = Math.max(1, dmg - this.relicSum('soak'));
    let left = dmg;
    if (!options.pierce && this.player.block > 0) {
      const soaked = Math.min(this.player.block, left);
      this.player.block -= soaked;
      left -= soaked;
      if (soaked > 0) this.fx.blocked(this.player, soaked, options.delay ?? 0);
    }
    if (left > 0) {
      this.player.hp = Math.max(0, this.player.hp - left);
      this.stats.damageTaken += left;
      this.fx.hit(this.player, left, options.delay ?? 0);
      this.fx.shake(4 + Math.min(10, left / 2));
    }
    const barbs = stacks(this.player, 'barbs');
    if (source && barbs > 0 && !options.pierce) this.hurt(source, barbs, { pierce: true, label: 'Barbs' });
    this.checkOver();
  }

  gainBlock(amount, source = 'card') {
    let gained = amount;
    if (source === 'card' && this.isLow()) gained += 2;
    if (gained <= 0) return;
    this.player.block += gained;
    this.fx.gainBlock(this.player, gained);
  }

  healPlayer(amount) {
    const healed = Math.min(amount, this.player.maxHp - this.player.hp);
    if (healed <= 0) return;
    this.player.hp += healed;
    this.fx.heal(this.player, healed);
  }

  loseHp(amount) {
    this.damagePlayer(amount, null, { pierce: true, label: 'cost' });
  }

  buffSelf(id, n) {
    addStacks(this.player, id, n);
    this.fx.banner(`${id} +${n}`, 'good');
  }

  debuff(target, id, n) {
    if (!target || !target.alive) return;
    addStacks(target, id, n);
  }

  debuffAll(id, n) {
    for (const e of this.living()) addStacks(e, id, n);
  }

  draw(count) {
    const taken = this.piles.take(count);
    for (const card of taken) {
      if (card.id === 'cracked_lens') this.energy = Math.max(0, this.energy - 1);
    }
    return taken;
  }

  gainEnergy(n) {
    this.energy += n;
  }

  salvage(count) {
    return this.piles.salvage(count);
  }

  // ---------------------------------------------------------------- ending
  checkOver() {
    if (this.over) return true;
    if (this.player.hp <= 0) {
      this.over = 'lost';
      this.say('The water closes over you.');
      return true;
    }
    for (const e of this.enemies) {
      if (e.alive && e.tier === 'boss' && !e.phased && e.hp <= e.maxHp / 2 && e.def.onHalf) {
        e.phased = true;
        for (const [id, n] of Object.entries(e.def.onHalf.self ?? {})) addStacks(e, id, n);
        this.banner = e.def.onHalf.label;
        this.fx.banner(e.def.onHalf.label, 'boss');
        this.say(`${e.name}: ${e.def.onHalf.label}.`);
      }
    }
    if (this.living().length === 0) {
      this.over = 'won';
      this.say('The depth is quiet again.');
      return true;
    }
    return false;
  }
}
