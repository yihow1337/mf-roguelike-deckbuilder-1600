// The bestiary. Every enemy is a name, a pool of hit points, a sprite to draw and a short list of
// moves it cycles through, so its intent is always something you could have planned for.
//
// A move is data, not code: the combat engine reads dmg/hits/block/heal/self/player off it and
// resolves them, and ui/intents.js turns the same fields into the banner above the enemy's head.
// `pattern` is the order it works through (repeating); `plan` overrides that where a creature
// should react, and `onHalf` is the phase change a boss goes through at half health.

/** The kind of banner a move shows: it decides the icon and the colour. */
export function intentKind(move) {
  if (move.ultimate) return 'ultimate';
  if (move.dmg && move.block) return 'blockattack';
  if (move.dmg) return (move.hits ?? 1) > 1 ? 'multi' : 'attack';
  if (move.block) return 'block';
  if (move.player) return 'debuff';
  if (move.heal) return 'heal';
  if (move.self) return 'buff';
  return 'wait';
}

function enemy(id, def) {
  return { id, tier: 'normal', ...def };
}

export const ENEMIES = [
  enemy('brinewisp', {
    name: 'Brinewisp', art: 'wisp', hp: [19, 23], depth: [1, 6],
    moves: {
      lash: { label: 'Lash', dmg: 7 },
      spit: { label: 'Brine Spit', dmg: 4, player: { weak: 1 } },
      shimmer: { label: 'Shimmer', block: 6 },
    },
    pattern: ['lash', 'spit', 'shimmer'],
  }),
  enemy('shardcrab', {
    name: 'Shardcrab', art: 'crab', hp: [27, 31], depth: [1, 7],
    moves: {
      pincer: { label: 'Pincer', dmg: 9 },
      carapace: { label: 'Carapace', dmg: 4, block: 8 },
      snap: { label: 'Double Snap', dmg: 5, hits: 2 },
    },
    pattern: ['pincer', 'carapace', 'snap'],
  }),
  enemy('gullet_shoal', {
    name: 'Gullet Shoal', art: 'shoal', hp: [15, 18], depth: [1, 7],
    moves: {
      nibble: { label: 'Nibble', dmg: 3, hits: 3 },
      swarm: { label: 'Swarm', dmg: 2, hits: 5 },
      scatter: { label: 'Scatter', block: 4, self: { strength: 1 } },
    },
    pattern: ['nibble', 'swarm', 'scatter'],
  }),
  enemy('lantern_moth', {
    name: 'Lantern Moth', art: 'moth', hp: [21, 25], depth: [2, 8],
    moves: {
      dust: { label: 'Dulling Dust', player: { weak: 2 } },
      glare: { label: 'Glare', dmg: 6, player: { vulnerable: 1 } },
      flutter: { label: 'Flutter', block: 5, heal: 4 },
    },
    pattern: ['dust', 'glare', 'flutter'],
  }),
  enemy('glass_hound', {
    name: 'Glass Hound', art: 'hound', hp: [23, 27], depth: [3, 9],
    moves: {
      rend: { label: 'Rend', dmg: 8 },
      howl: { label: 'Howl', self: { strength: 2 } },
      lunge: { label: 'Lunge', dmg: 11 },
    },
    pattern: ['rend', 'howl', 'lunge', 'rend'],
  }),
  enemy('silt_wraith', {
    name: 'Silt Wraith', art: 'wraith', hp: [34, 39], depth: [6, 15],
    moves: {
      drain: { label: 'Drain', dmg: 10, heal: 6 },
      choke: { label: 'Choke', player: { weak: 1 }, dmg: 5 },
      veil: { label: 'Veil', block: 10 },
    },
    pattern: ['choke', 'drain', 'veil', 'drain'],
  }),
  enemy('hollow_chorister', {
    name: 'Hollow Chorister', art: 'chorister', hp: [42, 48], depth: [7, 15],
    moves: {
      dirge: { label: 'Dirge', player: { vulnerable: 2, weak: 1 } },
      chord: { label: 'Broken Chord', dmg: 13 },
      resonate: { label: 'Resonate', self: { strength: 3 }, block: 6 },
    },
    pattern: ['dirge', 'chord', 'resonate', 'chord'],
  }),
  enemy('kelpjaw', {
    name: 'Kelpjaw', art: 'jaw', hp: [50, 56], depth: [8, 15],
    moves: {
      chomp: { label: 'Chomp', dmg: 16 },
      writhe: { label: 'Writhe', dmg: 6, hits: 2 },
      feed: { label: 'Feed', heal: 10, block: 8 },
    },
    pattern: ['writhe', 'chomp', 'feed'],
  }),
  enemy('mirrorling', {
    name: 'Mirrorling', art: 'mirror', hp: [30, 35], depth: [5, 13],
    moves: {
      shatter: { label: 'Shatter', dmg: 12 },
      splinter: { label: 'Splinter', dmg: 5, self: { barbs: 3 } },
      silver: { label: 'Silvering', block: 12, self: { fortified: 3 } },
    },
    pattern: ['splinter', 'shatter', 'silver'],
  }),
  enemy('orrery_sentinel', {
    name: 'Orrery Sentinel', art: 'sentinel', hp: [46, 52], depth: [9, 15],
    moves: {
      beam: { label: 'Sight Beam', dmg: 18 },
      realign: { label: 'Realign', block: 12, self: { strength: 2 } },
      sweep: { label: 'Arc Sweep', dmg: 7, hits: 2 },
    },
    pattern: ['sweep', 'realign', 'beam'],
  }),

  // ------------------------------------------------------------------- elites
  enemy('tidewarden', {
    name: 'Tidewarden', tier: 'elite', art: 'warden', hp: [74, 80], depth: [4, 11],
    moves: {
      crush: { label: 'Tidal Crush', dmg: 20 },
      barrier: { label: 'Barrier', block: 16, self: { strength: 2 } },
      surge: { label: 'Surge', dmg: 9, hits: 2 },
      command: { label: 'Command', player: { vulnerable: 2 }, block: 8 },
    },
    pattern: ['surge', 'command', 'crush', 'barrier'],
  }),
  enemy('lens_colossus', {
    name: 'Lens Colossus', tier: 'elite', art: 'colossus', hp: [88, 94], depth: [9, 15],
    moves: {
      refract: { label: 'Refract Beam', dmg: 24 },
      harden: { label: 'Harden', block: 20, self: { fortified: 4 } },
      prism: { label: 'Prism Split', dmg: 6, hits: 3, player: { weak: 1 } },
    },
    pattern: ['prism', 'harden', 'refract'],
  }),

  // ------------------------------------------------------------------- bosses
  enemy('drowned_bell', {
    name: 'The Drowned Bell', tier: 'boss', art: 'bell', hp: [158, 158], depth: [8, 8],
    title: 'Warden of the Eighth Fathom',
    moves: {
      toll: { label: 'Toll', dmg: 14, player: { vulnerable: 2 } },
      reverb: { label: 'Reverb', dmg: 8, hits: 2 },
      silence: { label: 'Silence', block: 14, player: { weak: 2 } },
      knell: { label: 'Knell', dmg: 26, ultimate: true },
    },
    pattern: ['reverb', 'toll', 'silence', 'knell'],
    onHalf: { label: 'THE BELL CRACKS', self: { strength: 3 } },
  }),
  enemy('nine_fathoms', {
    name: 'Warden of Nine Fathoms', tier: 'boss', art: 'fathoms', hp: [168, 168], depth: [8, 8],
    title: 'Keeper of the Drowned Gate',
    moves: {
      tideclap: { label: 'Tideclap', dmg: 17 },
      grasp: { label: 'Nine Hands', dmg: 5, hits: 3 },
      fathom: { label: 'Fathom Shield', block: 18, self: { strength: 2 } },
      maelstrom: { label: 'Maelstrom', dmg: 24, player: { weak: 2 }, ultimate: true },
    },
    pattern: ['grasp', 'fathom', 'tideclap', 'maelstrom'],
    onHalf: { label: 'THE GATE OPENS', self: { strength: 2, barbs: 4 } },
  }),
  enemy('hollow_orrery', {
    name: 'The Hollow Orrery', tier: 'boss', art: 'orrery', hp: [242, 242], depth: [16, 16],
    title: 'Engine at the Bottom of the Sea',
    moves: {
      grind: { label: 'Gear Grind', dmg: 18 },
      eclipse: { label: 'Eclipse', dmg: 10, hits: 2, player: { weak: 2 } },
      recalibrate: { label: 'Recalibrate', block: 24, self: { strength: 3 } },
      supernova: { label: 'Supernova', dmg: 34, ultimate: true },
    },
    pattern: ['grind', 'eclipse', 'recalibrate', 'supernova'],
    onHalf: { label: 'THE ORRERY WAKES', self: { strength: 4, fortified: 5 } },
    flipsTide: true,
  }),
];

const BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));

export function enemyById(id) {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`unknown enemy: ${id}`);
  return found;
}

/** The normal creatures that belong at this depth. */
export function poolForDepth(depth) {
  return ENEMIES.filter((e) => e.tier === 'normal' && depth >= e.depth[0] && depth <= e.depth[1]);
}

export function elitesForDepth(depth) {
  return ENEMIES.filter((e) => e.tier === 'elite' && depth >= e.depth[0] && depth <= e.depth[1]);
}

export const MID_BOSSES = ['drowned_bell', 'nine_fathoms'];
export const FINAL_BOSS = 'hollow_orrery';
