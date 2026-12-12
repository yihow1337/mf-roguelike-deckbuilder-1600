// What a cleared room offers: three cards to choose between, a trader's stock, a rest site's two
// uses of an hour.
//
// Rarity drifts with depth, so the shallows hand out commons and the bottom hands out rares, and
// every price a trader quotes goes through the same discount so a relic can change the economy.

import { makeCard, rewardPool } from '../content/cards.js';
import { availableRelics } from '../content/relics.js';

const PRICE = { common: 52, uncommon: 78, rare: 124 };
const RELIC_PRICE = 155;

/** The rarity of one offered card, pushed toward rare as the dive deepens. */
function rollRarity(rng, depth) {
  const common = Math.max(18, 62 - depth * 2.4);
  const uncommon = 30;
  const rare = 8 + depth * 1.1;
  return rng.weighted(['common', 'uncommon', 'rare'], [common, uncommon, rare]);
}

/** Three distinct cards to pick from after a fight (four after an elite or boss). */
export function cardReward(rng, depth, count = 3) {
  const pool = rewardPool();
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard < 200) {
    guard += 1;
    const rarity = rollRarity(rng, depth);
    const options = pool.filter((c) => c.rarity === rarity && !chosen.some((picked) => picked.id === c.id));
    if (options.length === 0) continue;
    const def = rng.pick(options);
    chosen.push(makeCard(def.id, depth >= 11 && rng.chance(0.18)));
  }
  return chosen;
}

function priced(amount, run) {
  const discount = run.relicSum('shopDiscount');
  return Math.max(10, Math.round(amount * (1 - discount)));
}

/** A trader's slate: five cards, two relics and two services. */
export function shopStock(rng, run) {
  const pool = rewardPool();
  const cards = [];
  let guard = 0;
  while (cards.length < 5 && guard < 200) {
    guard += 1;
    const rarity = rollRarity(rng, run.depth);
    const options = pool.filter((c) => c.rarity === rarity && !cards.some((entry) => entry.card.id === c.id));
    if (options.length === 0) continue;
    const def = rng.pick(options);
    cards.push({ card: makeCard(def.id), price: priced(PRICE[def.rarity] + rng.int(-6, 10), run) });
  }
  const offered = rng.sample(availableRelics(run.relics), 2)
    .map((relic) => ({ relic, price: priced(RELIC_PRICE + rng.int(-15, 25), run) }));
  return {
    cards,
    relics: offered,
    services: [
      { id: 'remove', label: 'Scour a card from your deck', price: priced(72, run) },
      { id: 'temper', label: 'Temper a card (+)', price: priced(94, run) },
    ],
    bought: [],
  };
}

/** What an hour at a rest site can buy. */
export function restOptions(run) {
  const heal = Math.round(run.maxHp * 0.3) + run.relicSum('restBonus');
  return [
    { id: 'mend', label: 'Mend', detail: `Heal ${heal} HP.`, amount: heal },
    { id: 'temper', label: 'Temper', detail: 'Improve one card in your deck for the rest of the run.' },
    { id: 'study', label: 'Study the charts', detail: 'Trade your notes for 45 gold.', amount: 45 },
  ];
}

/** The relic an elite or a boss leaves behind. */
export function relicReward(rng, run, tier) {
  return run.grantRelic(rng, tier === 'boss' ? 'boss' : null);
}
