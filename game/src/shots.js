// Deterministic screenshot modes: ?shot=play|map|reward|end|start&seed=1.
//
// Each mode stages one honest frame of the real game -- the same Run, Combat and ui/ code the game
// plays with, no mock-ups -- and freezes it, so a capture of the same URL is always the same
// image. The staging only chooses which state to be in: which rooms were cleared, what is in hand,
// what the creatures mean to do next.

import { SCREEN } from './game.js';
import { Combat } from './rules/combat.js';
import { enemyById } from './content/enemies.js';
import { makeCard } from './content/cards.js';
import { relicById } from './content/relics.js';
import { addStacks } from './rules/statuses.js';
import { anchorOf, enemyLayout } from './ui/battlescreen.js';

export const SHOT_MODES = ['start', 'play', 'map', 'reward', 'end'];

/** The frozen clock a shot renders at: always the same, so the art never jitters between runs. */
export const SHOT_TIME = 4.2;

/** Walk a deterministic path down to `depth`, clearing every room on the way. */
function walkTo(run, depth) {
  let node = run.map.byDepth[0][0];
  run.enter(node);
  while (node.depth < depth) {
    run.clearRoom();
    const next = run.map.nodes.find((n) => n.id === node.next[0]);
    if (!next) break;
    run.enter(next);
    node = next;
  }
  run.depth = node.depth;
  return node;
}

function carry(run, ids) {
  for (const id of ids) run.takeRelic(id);
}

function stock(run, entries) {
  for (const [id, upgraded] of entries) run.addCard(id, upgraded);
}

/** The deck a mid-run diver would plausibly be holding. */
const MID_DECK = [
  ['undertow', true], ['crestfall', false], ['fathom_hammer', false], ['riptide_lash', false],
  ['fathom_bulwark', false], ['refract', true], ['moon_gear', false], ['hollow_mirror', false],
  ['caustic_veil', false], ['tempered_resolve', false],
];

/** The cover: a fight at depth nine, three creatures with intents, six cards in hand. */
function stagePlay(game) {
  const run = game.run;
  walkTo(run, 9);
  run.player.hp = 48;
  run.gold = 186;
  carry(run, ['tideglass_shard', 'coral_fang', 'salt_lantern', 'brass_astrolabe']);
  stock(run, MID_DECK);

  const encounter = [enemyById('glass_hound'), enemyById('hollow_chorister'), enemyById('shardcrab')];
  const combat = new Combat(run, encounter, run.rng, game.fx);
  combat.start();
  combat.turn = 4;
  combat.tide = 'high';
  combat.energy = 2;
  combat.player.block = 12;
  addStacks(combat.player, 'strength', 2);
  addStacks(combat.player, 'barbs', 3);

  const [hound, chorister, crab] = combat.enemies;
  hound.maxHp = 25;
  hound.hp = 14;
  hound.patternIndex = 2;
  addStacks(hound, 'vulnerable', 2);
  chorister.maxHp = 45;
  chorister.hp = 36;
  chorister.patternIndex = 0;
  addStacks(chorister, 'strength', 3);
  addStacks(chorister, 'weak', 1);
  crab.maxHp = 29;
  crab.hp = 22;
  crab.block = 8;
  crab.patternIndex = 2;
  addStacks(crab, 'corrode', 4);
  for (const enemy of combat.enemies) combat.planIntent(enemy);

  combat.piles.hand = [
    makeCard('undertow', true), makeCard('crestfall'), makeCard('fathom_hammer'),
    makeCard('hollow_mirror'), makeCard('moon_gear'), makeCard('glass_cleave'),
  ];
  combat.piles.drawPile = ['shard_strike', 'brine_ward', 'refract', 'riptide_lash', 'scryglass',
    'fathom_bulwark', 'caustic_veil', 'shard_strike', 'tempered_resolve', 'settle', 'brine_ward']
    .map((id) => makeCard(id));
  combat.piles.discardPile = ['shard_strike', 'brine_ward', 'undertow', 'refract', 'settle'].map((id) => makeCard(id));
  combat.log = [
    'Turn 4: the tide is high.',
    'You play Crestfall.',
    'Glass Hound takes 9.',
  ];

  game.combat = combat;
  game.screen = SCREEN.BATTLE;
  game.selected = 1;
  game.targetIndex = 0;
  game.hovered = 1;

  // A Crestfall landing: two hits on the hound, one soaked by the crab's carapace, block raised.
  game.fx.hit(hound, 9, 0);
  game.fx.hit(hound, 9, 0.07);
  game.fx.blocked(crab, 8, 0.03);
  game.fx.gainBlock(combat.player, 9);
}

/** The chart, nine depths in, with the road behind lit and three rooms open ahead. */
function stageMap(game) {
  const run = game.run;
  walkTo(run, 9);
  run.player.hp = 51;
  run.gold = 214;
  carry(run, ['tideglass_shard', 'coral_fang', 'glass_rosary', 'hollow_key', 'brass_astrolabe']);
  stock(run, MID_DECK);
  run.stats.roomsCleared = 6;
  run.node.cleared = true;
  game.screen = SCREEN.MAP;
  game.cursor = 0;
}

/** The reward room after an elite: gold, a relic and four cards to pick one of. */
function stageReward(game) {
  const run = game.run;
  walkTo(run, 10);
  run.player.hp = 44;
  run.gold = 268;
  carry(run, ['tideglass_shard', 'coral_fang', 'iron_gill', 'hollow_key']);
  stock(run, MID_DECK);
  game.reward = {
    cards: [makeCard('echo_lens'), makeCard('fathom_hammer', true), makeCard('caustic_veil'), makeCard('crestfall')],
    gold: 72,
    relic: relicById('salt_lantern'),
    title: 'ELITE SHATTERED',
    note: 'The Lens Colossus leaves its lantern behind.',
  };
  game.screen = SCREEN.REWARD;
  game.hovered = 0;
}

/** The end of a winning run: the record it leaves behind. */
function stageEnd(game) {
  const run = game.run;
  walkTo(run, 16);
  run.clearRoom();
  run.player.hp = 29;
  run.gold = 48;
  carry(run, ['tideglass_shard', 'coral_fang', 'salt_lantern', 'leviathan_tooth', 'nine_fathom_sigil']);
  stock(run, [...MID_DECK, ['echo_lens', false], ['glassfall', true], ['deluge', false], ['anchorstone', true]]);
  run.stats = {
    roomsCleared: 16, fights: 11, elites: 2, bosses: 2,
    damageDealt: 1874, damageTaken: 603, cardsPlayed: 217, goldEarned: 742, turns: 71,
  };
  run.outcome = 'victory';
  game.screen = SCREEN.VICTORY;
}

const STAGES = { play: stagePlay, map: stageMap, reward: stageReward, end: stageEnd };

/**
 * Put the game into a screenshot state. Returns the number of fixed-step frames the caller should
 * simulate before capturing, so effects in flight (damage numbers, motes) land in the same place
 * every time.
 */
export function applyShot(game, mode) {
  game.newRun(game.seed);
  game.time = SHOT_TIME;
  if (mode === 'start') {
    game.screen = SCREEN.TITLE;
    return 0;
  }
  const stage = STAGES[mode];
  if (!stage) return 0;
  stage(game);
  return mode === 'play' ? 18 : 0;
}

/** Step the effects layer by a fixed slice, as a shot's warm-up does. */
export function stepShot(game, steps, step = 1 / 60) {
  for (let i = 0; i < steps; i += 1) {
    const anchor = game.combat
      ? (target) => anchorOf(target, enemyLayout(game.combat))
      : () => ({ x: 640, y: 360 });
    game.fx.update(step, anchor);
  }
}

/** The mode named by the page's query string, or null for a normal game. */
export function shotFromQuery(search) {
  const mode = new URLSearchParams(search).get('shot');
  return mode && SHOT_MODES.includes(mode) ? mode : null;
}
