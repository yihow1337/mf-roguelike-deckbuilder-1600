// Relics: the things you carry out of elites, bosses and shops.
//
// A relic is a name, a glyph for the hud, one line of text, and whichever hooks it needs. The
// combat engine calls onCombatStart/onTurnStart/onTideFlip/onCardPlayed on every carried relic,
// and reads the flat numbers (energy, draw, dmgHigh, soak) where a hook would be overkill.

function relic(id, def) {
  return { id, rarity: 'common', ...def };
}

export const RELICS = [
  relic('tideglass_shard', {
    name: 'Tideglass Shard', glyph: 'shard', color: '#43d9e8',
    text: 'At the start of each combat, gain 5 Block.',
    onCombatStart: (c) => c.gainBlock(5),
  }),
  relic('brass_astrolabe', {
    name: 'Brass Astrolabe', glyph: 'gear', color: '#ffcf5c',
    text: 'Gain 1 extra Energy on the first turn of combat.',
    onTurnStart: (c) => {
      if (c.turn === 1) c.gainEnergy(1);
    },
  }),
  relic('salt_lantern', {
    name: 'Salt Lantern', glyph: 'lantern', rarity: 'boss', color: '#ffb44f',
    text: 'Draw 1 extra card each turn.',
    draw: 1,
  }),
  relic('hollow_key', {
    name: 'Hollow Key', glyph: 'key', color: '#92adc6',
    text: 'Elites and bosses drop 30 extra gold.',
    eliteGold: 30,
  }),
  relic('barnacle_heart', {
    name: 'Barnacle Heart', glyph: 'heart', color: '#ff5d84',
    text: 'Raises your maximum HP by 10 when found.',
    onPickUp: (run) => {
      run.maxHp += 10;
      run.hp += 10;
    },
  }),
  relic('coral_fang', {
    name: 'Coral Fang', glyph: 'fang', color: '#ff6f5e',
    text: 'At High Tide, your attacks deal 2 more damage.',
    dmgHigh: 2,
  }),
  relic('deep_ledger', {
    name: 'Deep Ledger', glyph: 'ledger', color: '#8ee35a',
    text: 'Shop prices are a quarter lower.',
    shopDiscount: 0.25,
  }),
  relic('pressure_valve', {
    name: 'Pressure Valve', glyph: 'valve', color: '#4fd6ff',
    text: 'Whenever the Tide flips, gain 3 Block.',
    onTideFlip: (c) => c.gainBlock(3),
  }),
  relic('nine_fathom_sigil', {
    name: 'Nine-Fathom Sigil', glyph: 'sigil', rarity: 'boss', color: '#b07cff',
    text: 'At the start of each combat, apply 1 Vulnerable to all enemies.',
    onCombatStart: (c) => c.debuffAll('vulnerable', 1),
  }),
  relic('glass_rosary', {
    name: 'Glass Rosary', glyph: 'rosary', color: '#6ee7a8',
    text: 'Heal 6 HP after every room you clear.',
    onRoomCleared: (run) => run.heal(6),
  }),
  relic('cracked_hourglass', {
    name: 'Cracked Hourglass', glyph: 'hourglass', color: '#ffcf5c',
    text: 'At the start of each combat, draw 2 extra cards.',
    onCombatStart: (c) => c.draw(2),
  }),
  relic('void_compass', {
    name: 'Void Compass', glyph: 'compass', color: '#52a9ff',
    text: 'Rest sites restore 12 more HP.',
    restBonus: 12,
  }),
  relic('iron_gill', {
    name: 'Iron Gill', glyph: 'gill', color: '#92adc6',
    text: 'Attacks against you deal 2 less damage (never below 1).',
    soak: 2,
  }),
  relic('echo_shell', {
    name: 'Echo Shell', glyph: 'shell', color: '#35e0d0',
    text: 'The first card you play each turn draws 1 card.',
    onCardPlayed: (c, instance, played) => {
      if (played === 1) c.draw(1);
    },
  }),
  relic('leviathan_tooth', {
    name: 'Leviathan Tooth', glyph: 'tooth', rarity: 'boss', color: '#ff9f45',
    text: 'At the start of each combat, gain 2 Resolve.',
    onCombatStart: (c) => c.buffSelf('strength', 2),
  }),
  relic('orrery_core', {
    name: 'Orrery Core', glyph: 'core', rarity: 'boss', color: '#cdaaff',
    text: 'Gain 1 Energy each turn, but draw 1 fewer card.',
    energy: 1,
    draw: -1,
  }),
];

const BY_ID = new Map(RELICS.map((r) => [r.id, r]));

export function relicById(id) {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`unknown relic: ${id}`);
  return found;
}

/** Relics that can still be found, given what is already carried. */
export function availableRelics(held, rarity = null) {
  return RELICS.filter((r) => !held.includes(r.id) && (rarity === null ? r.rarity !== 'boss' : r.rarity === rarity));
}
