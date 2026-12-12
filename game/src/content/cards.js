// Every card in Tideglass, as data plus one small play() each.
//
// A card is read by the combat engine (rules/combat.js) and drawn by ui/cardview.js. Its numbers
// live in `v` so an upgrade is just an override in `up`, and its rules text is generated from the
// same numbers, so a card can never print a number it does not deal.
//
// Three schools colour the hand: TIDE strikes, GLASS guards, ORRERY bends the run's clockwork.
// Many cards carry a tide clause, marked ^ (high tide) or v (low tide) in their text: the Tide
// flips every turn, so the same hand wants to be played in a different order each turn.

const UP = '+';

/** Build one card definition; `v` holds the numbers its text and play() share. */
function card(id, def) {
  return { id, rarity: 'common', target: 'none', exhaust: false, v: {}, up: {}, ...def };
}

export const CARDS = [
  // ---------------------------------------------------------------- TIDE: attacks
  card('shard_strike', {
    name: 'Shard Strike', school: 'tide', type: 'attack', cost: 1, rarity: 'starter', target: 'enemy',
    v: { dmg: 6 }, up: { dmg: 9 },
    text: (v) => `Deal ${v.dmg} damage.`,
    play: (c, v, t) => c.dealDamage(t, v.dmg),
  }),
  card('undertow', {
    name: 'Undertow', school: 'tide', type: 'attack', cost: 1, rarity: 'starter', target: 'enemy',
    v: { dmg: 8, low: 13 }, up: { dmg: 11, low: 17 },
    text: (v) => `Deal ${v.dmg} damage.\nv Low tide: ${v.low} instead.`,
    play: (c, v, t) => c.dealDamage(t, c.isLow() ? v.low : v.dmg),
  }),
  card('crestfall', {
    name: 'Crestfall', school: 'tide', type: 'attack', cost: 1, rarity: 'uncommon', target: 'enemy',
    v: { dmg: 5 }, up: { dmg: 7 },
    text: (v) => `Deal ${v.dmg} damage twice.\n^ High tide: a third time.`,
    play: (c, v, t) => c.dealDamage(t, v.dmg, { times: c.isHigh() ? 3 : 2 }),
  }),
  card('riptide_lash', {
    name: 'Riptide Lash', school: 'tide', type: 'attack', cost: 1, target: 'enemy',
    v: { dmg: 7, vuln: 1 }, up: { dmg: 9, vuln: 2 },
    text: (v) => `Deal ${v.dmg} damage.\nApply ${v.vuln} Vulnerable.`,
    play: (c, v, t) => {
      c.dealDamage(t, v.dmg);
      c.debuff(t, 'vulnerable', v.vuln);
    },
  }),
  card('saltspray', {
    name: 'Saltspray', school: 'tide', type: 'attack', cost: 1, target: 'all',
    v: { dmg: 4 }, up: { dmg: 7 },
    text: (v) => `Deal ${v.dmg} damage to ALL enemies.`,
    play: (c, v) => c.dealDamageAll(v.dmg),
  }),
  card('fathom_hammer', {
    name: 'Fathom Hammer', school: 'tide', type: 'attack', cost: 2, target: 'enemy',
    v: { dmg: 16, bonus: 6 }, up: { dmg: 21, bonus: 6 },
    text: (v) => `Deal ${v.dmg} damage.\n^ High tide: +${v.bonus} damage.`,
    play: (c, v, t) => c.dealDamage(t, c.isHigh() ? v.dmg + v.bonus : v.dmg),
  }),
  card('glass_cleave', {
    name: 'Glass Cleave', school: 'tide', type: 'attack', cost: 2, rarity: 'uncommon', target: 'all',
    v: { dmg: 9, weak: 1 }, up: { dmg: 13, weak: 2 },
    text: (v) => `Deal ${v.dmg} damage to ALL enemies.\nApply ${v.weak} Weak to all.`,
    play: (c, v) => {
      c.dealDamageAll(v.dmg);
      c.debuffAll('weak', v.weak);
    },
  }),
  card('pressure_spike', {
    name: 'Pressure Spike', school: 'tide', type: 'attack', cost: 0, rarity: 'uncommon', target: 'enemy',
    v: { dmg: 5, high: 8 }, up: { dmg: 7, high: 11 },
    text: (v) => `Deal ${v.dmg} damage.\n^ High tide: ${v.high} instead.`,
    play: (c, v, t) => c.dealDamage(t, c.isHigh() ? v.high : v.dmg),
  }),
  card('tidebreaker', {
    name: 'Tidebreaker', school: 'tide', type: 'attack', cost: 2, rarity: 'uncommon', target: 'enemy',
    v: { dmg: 12 }, up: { dmg: 17 },
    text: (v) => `Deal ${v.dmg} damage.\nFlip the Tide.`,
    play: (c, v, t) => {
      c.dealDamage(t, v.dmg);
      c.flipTide('Tidebreaker');
    },
  }),
  card('abyssal_maw', {
    name: 'Abyssal Maw', school: 'tide', type: 'attack', cost: 3, rarity: 'rare', target: 'enemy',
    v: { dmg: 28, cost: 4 }, up: { dmg: 36, cost: 4 },
    text: (v) => `Deal ${v.dmg} damage.\nLose ${v.cost} HP.`,
    play: (c, v, t) => {
      c.dealDamage(t, v.dmg);
      c.loseHp(v.cost);
    },
  }),
  card('coral_barb', {
    name: 'Coral Barb', school: 'tide', type: 'attack', cost: 1, target: 'enemy',
    v: { dmg: 6, block: 4 }, up: { dmg: 8, block: 6 },
    text: (v) => `Deal ${v.dmg} damage.\nGain ${v.block} Block.`,
    play: (c, v, t) => {
      c.dealDamage(t, v.dmg);
      c.gainBlock(v.block);
    },
  }),
  card('deluge', {
    name: 'Deluge', school: 'tide', type: 'attack', cost: 2, rarity: 'uncommon', target: 'all',
    v: { dmg: 6 }, up: { dmg: 8 },
    text: (v) => `Deal ${v.dmg} damage to ALL enemies twice.`,
    play: (c, v) => {
      c.dealDamageAll(v.dmg);
      c.dealDamageAll(v.dmg);
    },
  }),
  card('kraken_grip', {
    name: 'Kraken Grip', school: 'tide', type: 'attack', cost: 1, rarity: 'uncommon', target: 'enemy',
    v: { dmg: 9 }, up: { dmg: 13 },
    text: (v) => `Deal ${v.dmg} damage.\nIf the target is Vulnerable, draw 1.`,
    play: (c, v, t) => {
      const wasVulnerable = c.stacksOn(t, 'vulnerable') > 0;
      c.dealDamage(t, v.dmg);
      if (wasVulnerable) c.draw(1);
    },
  }),
  card('splinter_volley', {
    name: 'Splinter Volley', school: 'tide', type: 'attack', cost: 1, rarity: 'uncommon', target: 'none',
    v: { dmg: 3, hits: 4 }, up: { dmg: 3, hits: 6 },
    text: (v) => `Deal ${v.dmg} damage ${v.hits} times\nto random enemies.`,
    play: (c, v) => {
      for (let i = 0; i < v.hits; i += 1) c.dealDamage(c.randomEnemy(), v.dmg);
    },
  }),
  card('hoarfrost_edge', {
    name: 'Hoarfrost Edge', school: 'tide', type: 'attack', cost: 1, target: 'enemy',
    v: { dmg: 7, weak: 2 }, up: { dmg: 10, weak: 3 },
    text: (v) => `Deal ${v.dmg} damage.\nApply ${v.weak} Weak.`,
    play: (c, v, t) => {
      c.dealDamage(t, v.dmg);
      c.debuff(t, 'weak', v.weak);
    },
  }),
  card('final_fathom', {
    name: 'Final Fathom', school: 'tide', type: 'attack', cost: 3, rarity: 'rare', target: 'all', exhaust: true,
    v: { dmg: 10, low: 16 }, up: { dmg: 14, low: 22 },
    text: (v) => `Deal ${v.dmg} to ALL enemies.\nv Low tide: ${v.low} instead. Exhaust.`,
    play: (c, v) => c.dealDamageAll(c.isLow() ? v.low : v.dmg),
  }),
  card('glassfall', {
    name: 'Glassfall', school: 'tide', type: 'attack', cost: 2, rarity: 'rare', target: 'enemy',
    v: { mult: 1 }, up: { mult: 1.5 },
    text: (v) => (v.mult > 1
      ? `Deal damage equal to ${v.mult}x your Block.`
      : 'Deal damage equal to your Block.'),
    play: (c, v, t) => c.dealDamage(t, Math.floor(c.player.block * v.mult)),
  }),

  // ---------------------------------------------------------------- GLASS: guards
  card('brine_ward', {
    name: 'Brine Ward', school: 'glass', type: 'skill', cost: 1, rarity: 'starter',
    v: { block: 5 }, up: { block: 8 },
    text: (v) => `Gain ${v.block} Block.`,
    play: (c, v) => c.gainBlock(v.block),
  }),
  card('mirror_scale', {
    name: 'Mirror Scale', school: 'glass', type: 'skill', cost: 1, rarity: 'uncommon',
    v: { block: 5, barbs: 3 }, up: { block: 7, barbs: 4 },
    text: (v) => `Gain ${v.block} Block.\nGain ${v.barbs} Barbs.`,
    play: (c, v) => {
      c.gainBlock(v.block);
      c.buffSelf('barbs', v.barbs);
    },
  }),
  card('fathom_bulwark', {
    name: 'Fathom Bulwark', school: 'glass', type: 'skill', cost: 2,
    v: { block: 14, bonus: 5 }, up: { block: 19, bonus: 5 },
    text: (v) => `Gain ${v.block} Block.\nv Low tide: +${v.bonus} Block.`,
    play: (c, v) => c.gainBlock(c.isLow() ? v.block + v.bonus : v.block),
  }),
  card('refract', {
    name: 'Refract', school: 'glass', type: 'skill', cost: 1,
    v: { block: 4 }, up: { block: 7 },
    text: (v) => `Gain ${v.block} Block.\nDraw 1.`,
    play: (c, v) => {
      c.gainBlock(v.block);
      c.draw(1);
    },
  }),
  card('tide_shelter', {
    name: 'Tide Shelter', school: 'glass', type: 'skill', cost: 1,
    v: { block: 6 }, up: { block: 9 },
    text: (v) => `Gain ${v.block} Block.\nv Low tide: gain it twice.`,
    play: (c, v) => c.gainBlock(c.isLow() ? v.block * 2 : v.block),
  }),
  card('prism_guard', {
    name: 'Prism Guard', school: 'glass', type: 'power', cost: 1, rarity: 'rare',
    v: { block: 3 }, up: { block: 4 },
    text: (v) => `At the start of your turn,\ngain ${v.block} Block.`,
    play: (c, v) => c.buffSelf('prismGuard', v.block),
  }),
  card('settle', {
    name: 'Settle', school: 'glass', type: 'skill', cost: 0,
    v: { block: 4 }, up: { block: 6 },
    text: (v) => `Gain ${v.block} Block.`,
    play: (c, v) => c.gainBlock(v.block),
  }),
  card('anchorstone', {
    name: 'Anchorstone', school: 'glass', type: 'skill', cost: 1, rarity: 'uncommon',
    v: { block: 9 }, up: { block: 13 },
    text: (v) => `Gain ${v.block} Block.\nKeep your Block next turn.`,
    play: (c, v) => {
      c.gainBlock(v.block);
      c.buffSelf('anchored', 1);
    },
  }),
  card('caustic_veil', {
    name: 'Caustic Veil', school: 'glass', type: 'skill', cost: 1, rarity: 'uncommon', target: 'all',
    v: { corrode: 4 }, up: { corrode: 6 },
    text: (v) => `Apply ${v.corrode} Corrode\nto ALL enemies.`,
    play: (c, v) => c.debuffAll('corrode', v.corrode),
  }),
  card('mending_glass', {
    name: 'Mending Glass', school: 'glass', type: 'skill', cost: 1, rarity: 'uncommon',
    v: { heal: 6, block: 6 }, up: { heal: 9, block: 9 },
    text: (v) => `Heal ${v.heal} HP.\nGain ${v.block} Block.`,
    play: (c, v) => {
      c.healPlayer(v.heal);
      c.gainBlock(v.block);
    },
  }),
  card('deepward', {
    name: 'Deepward', school: 'glass', type: 'skill', cost: 2, rarity: 'uncommon', target: 'all',
    v: { block: 8, weak: 2 }, up: { block: 11, weak: 3 },
    text: (v) => `Gain ${v.block} Block.\nApply ${v.weak} Weak to ALL enemies.`,
    play: (c, v) => {
      c.gainBlock(v.block);
      c.debuffAll('weak', v.weak);
    },
  }),
  card('hollow_mirror', {
    name: 'Hollow Mirror', school: 'glass', type: 'skill', cost: 1, rarity: 'rare',
    v: { bonus: 0 }, up: { bonus: 5 },
    text: (v) => `Gain Block equal to the\nbiggest incoming attack${v.bonus > 0 ? ` +${v.bonus}` : ''}.`,
    play: (c, v) => c.gainBlock(c.biggestIncoming() + v.bonus),
  }),
  card('sift', {
    name: 'Sift', school: 'glass', type: 'skill', cost: 0, exhaust: true,
    v: { draw: 1 }, up: { draw: 2 },
    text: (v) => `Draw ${v.draw}.\nExhaust.`,
    play: (c, v) => c.draw(v.draw),
  }),
  card('silt_shroud', {
    name: 'Silt Shroud', school: 'glass', type: 'skill', cost: 2, rarity: 'uncommon',
    v: { block: 10, mend: 3 }, up: { block: 14, mend: 4 },
    text: (v) => `Gain ${v.block} Block.\nGain ${v.mend} Mend.`,
    play: (c, v) => {
      c.gainBlock(v.block);
      c.buffSelf('mend', v.mend);
    },
  }),
  card('last_light', {
    name: 'Last Light', school: 'glass', type: 'skill', cost: 2, rarity: 'uncommon', exhaust: true,
    v: { heal: 10, block: 10 }, up: { heal: 15, block: 15 },
    text: (v) => `Heal ${v.heal} HP. Gain ${v.block} Block.\nExhaust.`,
    play: (c, v) => {
      c.healPlayer(v.heal);
      c.gainBlock(v.block);
    },
  }),

  // ---------------------------------------------------------------- ORRERY: clockwork
  card('scryglass', {
    name: 'Scryglass', school: 'orrery', type: 'skill', cost: 1, rarity: 'starter',
    v: { draw: 2 }, up: { draw: 3 },
    text: (v) => `Draw ${v.draw} cards.`,
    play: (c, v) => c.draw(v.draw),
  }),
  card('tempered_resolve', {
    name: 'Tempered Resolve', school: 'orrery', type: 'power', cost: 1, rarity: 'uncommon',
    v: { strength: 2 }, up: { strength: 3 },
    text: (v) => `Gain ${v.strength} Resolve.\n(+${v.strength} damage per attack)`,
    play: (c, v) => c.buffSelf('strength', v.strength),
  }),
  card('clockwork_heart', {
    name: 'Clockwork Heart', school: 'orrery', type: 'power', cost: 2, rarity: 'rare',
    v: { draw: 1, cost: 2 }, up: { draw: 1, cost: 1 },
    text: () => 'Draw 1 extra card\nat the start of your turn.',
    play: (c, v) => c.buffSelf('clockHeart', v.draw),
  }),
  card('moon_gear', {
    name: 'Moon Gear', school: 'orrery', type: 'power', cost: 1, rarity: 'uncommon',
    v: { block: 3 }, up: { block: 5 },
    text: (v) => `Whenever the Tide flips,\ngain ${v.block} Block.`,
    play: (c, v) => c.buffSelf('moonGear', v.block),
  }),
  card('sun_gear', {
    name: 'Sun Gear', school: 'orrery', type: 'power', cost: 1, rarity: 'uncommon',
    v: { dmg: 3 }, up: { dmg: 5 },
    text: (v) => `Whenever the Tide flips,\ndeal ${v.dmg} damage to ALL enemies.`,
    play: (c, v) => c.buffSelf('sunGear', v.dmg),
  }),
  card('siphon_pressure', {
    name: 'Siphon Pressure', school: 'orrery', type: 'skill', cost: 0, rarity: 'rare', exhaust: true,
    v: { energy: 2 }, up: { energy: 2, draw: 1 },
    text: (v) => `Gain ${v.energy} Energy.${v.draw ? ' Draw 1.' : ''}\nExhaust.`,
    play: (c, v) => {
      c.gainEnergy(v.energy);
      if (v.draw) c.draw(v.draw);
    },
  }),
  card('orrery_shift', {
    name: 'Orrery Shift', school: 'orrery', type: 'skill', cost: 0,
    v: { draw: 1 }, up: { draw: 2 },
    text: (v) => `Flip the Tide.\nDraw ${v.draw}.`,
    play: (c, v) => {
      c.flipTide('Orrery Shift');
      c.draw(v.draw);
    },
  }),
  card('astral_calculus', {
    name: 'Astral Calculus', school: 'orrery', type: 'skill', cost: 2, rarity: 'rare',
    v: { draw: 3, energy: 1 }, up: { draw: 4, energy: 1 },
    text: (v) => `Draw ${v.draw} cards.\nGain ${v.energy} Energy.`,
    play: (c, v) => {
      c.draw(v.draw);
      c.gainEnergy(v.energy);
    },
  }),
  card('echo_lens', {
    name: 'Echo Lens', school: 'orrery', type: 'power', cost: 2, rarity: 'rare',
    v: { cost: 2 }, up: { cost: 1 },
    text: () => 'The first Attack you play\neach turn hits twice.',
    play: (c) => c.buffSelf('echoLens', 1),
  }),
  card('fracture_lens', {
    name: 'Fracture Lens', school: 'orrery', type: 'skill', cost: 1, rarity: 'uncommon', target: 'all',
    v: { vuln: 2 }, up: { vuln: 3 },
    text: (v) => `Apply ${v.vuln} Vulnerable\nto ALL enemies.`,
    play: (c, v) => c.debuffAll('vulnerable', v.vuln),
  }),
  card('gearbrace', {
    name: 'Gearbrace', school: 'orrery', type: 'power', cost: 3, rarity: 'rare',
    v: { energy: 1, cost: 3 }, up: { energy: 1, cost: 2 },
    text: (v) => `Gain ${v.energy} Energy\nat the start of each turn.`,
    play: (c, v) => c.buffSelf('gearbrace', v.energy),
  }),
  card('verdigris_vial', {
    name: 'Verdigris Vial', school: 'orrery', type: 'skill', cost: 1, target: 'enemy',
    v: { corrode: 6 }, up: { corrode: 9 },
    text: (v) => `Apply ${v.corrode} Corrode.\n(damage each turn, then fades)`,
    play: (c, v, t) => c.debuff(t, 'corrode', v.corrode),
  }),
  card('salvage', {
    name: 'Salvage', school: 'orrery', type: 'skill', cost: 1, rarity: 'uncommon',
    v: { count: 1 }, up: { count: 2 },
    text: (v) => `Return ${v.count} card${v.count > 1 ? 's' : ''} from your\ndiscard pile to your hand.`,
    play: (c, v) => c.salvage(v.count),
  }),
  card('depth_sense', {
    name: 'Depth Sense', school: 'orrery', type: 'skill', cost: 1,
    v: { draw: 1 }, up: { draw: 2 },
    text: (v) => `Gain 1 Energy.\nDraw ${v.draw}.`,
    play: (c, v) => {
      c.gainEnergy(1);
      c.draw(v.draw);
    },
  }),
  card('hollow_chant', {
    name: 'Hollow Chant', school: 'orrery', type: 'power', cost: 2, rarity: 'rare',
    v: { dmg: 5 }, up: { dmg: 8 },
    text: (v) => `At the end of your turn,\ndeal ${v.dmg} damage to ALL enemies.`,
    play: (c, v) => c.buffSelf('chant', v.dmg),
  }),
  card('leviathan_call', {
    name: 'Leviathan Call', school: 'orrery', type: 'skill', cost: 2, rarity: 'rare', exhaust: true,
    v: { strength: 1, barbs: 3, block: 2 }, up: { strength: 2, barbs: 4, block: 3 },
    text: (v) => `Gain ${v.strength} Resolve, ${v.barbs} Barbs\nand ${v.block} Prism Guard. Exhaust.`,
    play: (c, v) => {
      c.buffSelf('strength', v.strength);
      c.buffSelf('barbs', v.barbs);
      c.buffSelf('prismGuard', v.block);
    },
  }),

  // ---------------------------------------------------------------- what the depths put in your deck
  card('silt', {
    name: 'Silt', school: 'glass', type: 'curse', cost: -1, rarity: 'curse',
    v: {},
    text: () => 'Unplayable.\nAt the end of your turn, lose 1 HP.',
    play: () => {},
  }),
  card('cracked_lens', {
    name: 'Cracked Lens', school: 'orrery', type: 'curse', cost: -1, rarity: 'curse',
    v: {},
    text: () => 'Unplayable.\nWhile held, draw 1 fewer card.',
    play: () => {},
  }),
];

const BY_ID = new Map(CARDS.map((c) => [c.id, c]));

export function cardById(id) {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`unknown card: ${id}`);
  return found;
}

/** The deck every dive begins with: ten cards, two of them with a tide clause. */
export const STARTER_DECK = [
  'shard_strike', 'shard_strike', 'shard_strike', 'shard_strike',
  'brine_ward', 'brine_ward', 'brine_ward', 'brine_ward',
  'undertow', 'scryglass',
];

/** An instance of a card in a deck: the definition plus whether it has been tempered. */
let nextUid = 1;
export function makeCard(id, upgraded = false) {
  const def = cardById(id);
  return { uid: nextUid++, id, def, upgraded };
}

/** The numbers a card plays with, after any upgrade. */
export function valuesOf(instance) {
  return instance.upgraded ? { ...instance.def.v, ...instance.def.up } : { ...instance.def.v };
}

export function costOf(instance) {
  const v = valuesOf(instance);
  return v.cost !== undefined ? v.cost : instance.def.cost;
}

export function nameOf(instance) {
  return instance.upgraded ? `${instance.def.name}${UP}` : instance.def.name;
}

export function textOf(instance) {
  return instance.def.text(valuesOf(instance));
}

export function isPlayable(instance) {
  return instance.def.type !== 'curse';
}

/** Can this card still be improved? Curses and already-tempered cards cannot. */
export function canUpgrade(instance) {
  return isPlayable(instance) && !instance.upgraded;
}

/** The pool a reward or shop draws from: everything but starters and curses. */
export function rewardPool() {
  return CARDS.filter((c) => c.rarity === 'common' || c.rarity === 'uncommon' || c.rarity === 'rare');
}
