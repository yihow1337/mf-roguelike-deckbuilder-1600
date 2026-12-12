// Who is waiting in a room: the group a given depth and room type puts in front of you.
//
// Groups get wider in the shallows (three small things) and heavier further down (one or two large
// things), so the same card can be a sweep early and a finisher late.

import { elitesForDepth, enemyById, FINAL_BOSS, MID_BOSSES, poolForDepth } from '../content/enemies.js';

/** How many creatures a normal fight holds at this depth. */
function groupSize(rng, depth) {
  if (depth <= 2) return rng.weighted([1, 2], [0.62, 0.38]);
  if (depth <= 7) return rng.weighted([1, 2, 3], [0.44, 0.44, 0.12]);
  if (depth <= 12) return rng.weighted([1, 2, 3], [0.4, 0.44, 0.16]);
  return rng.weighted([1, 2], [0.55, 0.45]);
}

/** The creatures for one room, as bestiary entries. */
export function pickEncounter(rng, depth, type) {
  if (type === 'boss') {
    return [enemyById(depth >= 16 ? FINAL_BOSS : rng.pick(MID_BOSSES))];
  }
  if (type === 'elite') {
    const elite = rng.pick(elitesForDepth(depth).length > 0 ? elitesForDepth(depth) : elitesForDepth(5));
    const escort = depth >= 10 && rng.chance(0.4) ? [rng.pick(poolForDepth(depth))] : [];
    return [elite, ...escort];
  }
  const pool = poolForDepth(depth);
  const size = groupSize(rng, depth);
  const group = [];
  for (let i = 0; i < size; i += 1) group.push(rng.pick(pool));
  return group;
}

/** A one-line description of a room's threat, shown on the map when a node is highlighted. */
export function describeEncounter(encounter) {
  const counted = new Map();
  for (const e of encounter) counted.set(e.name, (counted.get(e.name) ?? 0) + 1);
  return [...counted].map(([name, n]) => (n > 1 ? `${n}x ${name}` : name)).join(' + ');
}

/** Gold a cleared room pays, before relics. */
export function goldFor(rng, depth, type) {
  if (type === 'boss') return rng.int(95, 125);
  if (type === 'elite') return rng.int(55, 75);
  return rng.int(14, 26) + depth;
}
