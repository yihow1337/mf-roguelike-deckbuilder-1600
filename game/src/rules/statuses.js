// Status effects: what a chip under a combatant means, how it is coloured, and when it fades.
//
// `kind` decides where a chip is drawn and in which colour; `decay` decides what the turn's end
// does to it: 'turn' loses one stack, 'poison' loses one stack after it bites, 'none' lasts the
// whole fight and 'use' is spent by whatever reads it.

export const STATUSES = {
  vulnerable: {
    id: 'vulnerable', name: 'Vulnerable', short: 'VULN', kind: 'debuff', decay: 'turn', color: '#ff5d84',
    describe: (n) => `Takes 50% more attack damage. ${n} turn${n === 1 ? '' : 's'} left.`,
  },
  weak: {
    id: 'weak', name: 'Weak', short: 'WEAK', kind: 'debuff', decay: 'turn', color: '#b07cff',
    describe: (n) => `Deals 25% less attack damage. ${n} turn${n === 1 ? '' : 's'} left.`,
  },
  corrode: {
    id: 'corrode', name: 'Corrode', short: 'CORR', kind: 'debuff', decay: 'poison', color: '#8ee35a',
    describe: (n) => `Loses ${n} HP at the end of its turn, then one stack fades.`,
  },
  strength: {
    id: 'strength', name: 'Resolve', short: 'RES', kind: 'buff', decay: 'none', color: '#ff9f45',
    describe: (n) => `Attacks deal ${n} more damage.`,
  },
  barbs: {
    id: 'barbs', name: 'Barbs', short: 'BARB', kind: 'buff', decay: 'none', color: '#35e0d0',
    describe: (n) => `Attackers take ${n} damage when they strike you.`,
  },
  mend: {
    id: 'mend', name: 'Mend', short: 'MEND', kind: 'buff', decay: 'turn', color: '#6ee7a8',
    describe: (n) => `Heals ${n} HP at the end of your turn, then fades by 1.`,
  },
  anchored: {
    id: 'anchored', name: 'Anchored', short: 'ANCH', kind: 'buff', decay: 'use', color: '#8fd4ff',
    describe: () => 'Your Block is kept through your next turn.',
  },
  prismGuard: {
    id: 'prismGuard', name: 'Prism Guard', short: 'GUARD', kind: 'power', decay: 'none', color: '#43d9e8',
    describe: (n) => `Gain ${n} Block at the start of your turn.`,
  },
  clockHeart: {
    id: 'clockHeart', name: 'Clockwork Heart', short: 'DRAW', kind: 'power', decay: 'none', color: '#ffcf5c',
    describe: (n) => `Draw ${n} extra card${n === 1 ? '' : 's'} each turn.`,
  },
  gearbrace: {
    id: 'gearbrace', name: 'Gearbrace', short: 'NRG', kind: 'power', decay: 'none', color: '#ffcf5c',
    describe: (n) => `Gain ${n} extra Energy each turn.`,
  },
  moonGear: {
    id: 'moonGear', name: 'Moon Gear', short: 'MOON', kind: 'power', decay: 'none', color: '#4fd6ff',
    describe: (n) => `Gain ${n} Block whenever the Tide flips.`,
  },
  sunGear: {
    id: 'sunGear', name: 'Sun Gear', short: 'SUN', kind: 'power', decay: 'none', color: '#ffb44f',
    describe: (n) => `Deal ${n} damage to all enemies whenever the Tide flips.`,
  },
  echoLens: {
    id: 'echoLens', name: 'Echo Lens', short: 'ECHO', kind: 'power', decay: 'none', color: '#cdaaff',
    describe: () => 'The first Attack you play each turn hits twice.',
  },
  chant: {
    id: 'chant', name: 'Hollow Chant', short: 'CHANT', kind: 'power', decay: 'none', color: '#b07cff',
    describe: (n) => `Deal ${n} damage to all enemies at the end of your turn.`,
  },
  fortified: {
    id: 'fortified', name: 'Fortified', short: 'FORT', kind: 'buff', decay: 'none', color: '#ffcf5c',
    describe: (n) => `Gains ${n} Block at the start of its turn.`,
  },
};

export function statusOf(id) {
  return STATUSES[id] ?? { id, name: id, short: id.slice(0, 4).toUpperCase(), kind: 'buff', decay: 'turn', color: '#92adc6', describe: () => '' };
}

/** A fresh, empty status table. */
export function emptyStatuses() {
  return {};
}

export function stacks(holder, id) {
  return holder.statuses[id] ?? 0;
}

export function addStacks(holder, id, amount) {
  if (amount === 0) return;
  holder.statuses[id] = Math.max(0, (holder.statuses[id] ?? 0) + amount);
  if (holder.statuses[id] === 0) delete holder.statuses[id];
}

export function clearStatus(holder, id) {
  delete holder.statuses[id];
}

/** The chips to draw for a combatant, debuffs first so a threat reads first. */
export function visibleStatuses(holder) {
  const order = { debuff: 0, buff: 1, power: 2 };
  return Object.entries(holder.statuses)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => ({ def: statusOf(id), n }))
    .sort((a, b) => order[a.def.kind] - order[b.def.kind] || a.def.name.localeCompare(b.def.name));
}

/** Turn-end bookkeeping shared by both sides: poison bites, timers tick. */
export function decayStatuses(holder) {
  for (const id of Object.keys(holder.statuses)) {
    const def = statusOf(id);
    if (def.decay === 'turn' || def.decay === 'poison') addStacks(holder, id, -1);
  }
}

/** How much attack damage `amount` becomes, from the attacker's and the target's statuses. */
export function modifyDamage(amount, attacker, target) {
  let dealt = amount + stacks(attacker, 'strength');
  if (stacks(attacker, 'weak') > 0) dealt = Math.floor(dealt * 0.75);
  if (stacks(target, 'vulnerable') > 0) dealt = Math.floor(dealt * 1.5);
  return Math.max(0, dealt);
}
