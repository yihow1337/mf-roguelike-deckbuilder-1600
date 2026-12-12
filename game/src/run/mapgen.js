// The dive: sixteen depths of rooms, branching lanes, two bosses, one way out.
//
// generateMap() returns the whole road before the run starts, so the map screen can show you what
// is ahead of you and the run can never quietly change it. Depth 8 and depth 16 narrow to a single
// node, so every path goes through both bosses and the run always ends.

import { pickEncounter } from './encounters.js';

export const MAP_DEPTH = 16;
export const LANES = 3;

/** Room types, with the glyph and colour the map and the hud both use. */
export const ROOMS = {
  combat: { id: 'combat', name: 'Combat', glyph: 'sword', color: '#ff6f5e' },
  elite: { id: 'elite', name: 'Elite', glyph: 'crown', color: '#ff5d84' },
  rest: { id: 'rest', name: 'Rest Site', glyph: 'flame', color: '#6ee7a8' },
  shop: { id: 'shop', name: 'Trader', glyph: 'coin', color: '#ffcf5c' },
  event: { id: 'event', name: 'Unknown', glyph: 'question', color: '#52a9ff' },
  boss: { id: 'boss', name: 'Boss', glyph: 'skull', color: '#b07cff' },
};

function roomTypeFor(rng, depth) {
  if (depth === 1 || depth === 2) return 'combat';
  if (depth === 7 || depth === 15) return 'rest';
  if (depth === 8 || depth === MAP_DEPTH) return 'boss';
  const canElite = (depth >= 4 && depth <= 6) || (depth >= 10 && depth <= 14);
  const types = ['combat', 'event', 'shop'];
  const weights = [0.56, 0.26, 0.18];
  if (canElite) {
    types.push('elite');
    weights.push(depth >= 10 ? 0.3 : 0.22);
  }
  return rng.weighted(types, weights);
}

/** Which lanes hold a node at this depth. */
function lanesFor(rng, depth) {
  if (depth === 1 || depth === 8 || depth === MAP_DEPTH) return [1];
  const count = rng.weighted([2, 3], [0.45, 0.55]);
  if (count === 3) return [0, 1, 2];
  return rng.pick([[0, 1], [1, 2], [0, 2]]);
}

/**
 * The whole dive. Nodes carry their room type, their encounter and their edges; the ui reads
 * `depth` and `lane` for position and never needs to know how any of it was chosen.
 */
export function generateMap(rng) {
  const nodes = [];
  const byDepth = [];
  let nextId = 0;
  for (let depth = 1; depth <= MAP_DEPTH; depth += 1) {
    const row = [];
    for (const lane of lanesFor(rng, depth)) {
      const type = roomTypeFor(rng, depth);
      const node = {
        id: nextId++,
        depth,
        lane,
        type,
        next: [],
        prev: [],
        visited: false,
        cleared: false,
        encounter: type === 'combat' || type === 'elite' || type === 'boss' ? pickEncounter(rng, depth, type) : null,
        eventId: null,
      };
      row.push(node);
      nodes.push(node);
    }
    byDepth.push(row);
  }

  // A shop must exist on both sides of the first boss, so gold always has somewhere to go.
  ensureType(rng, byDepth, 'shop', 3, 6);
  ensureType(rng, byDepth, 'shop', 10, 14);
  ensureType(rng, byDepth, 'elite', 4, 6);
  ensureType(rng, byDepth, 'elite', 10, 14);
  // A rest stop within reach of the shallows and another past the first boss: without them a run
  // can be dead on arrival at depth 8 through no fault of its deck.
  ensureType(rng, byDepth, 'rest', 4, 5);
  ensureType(rng, byDepth, 'rest', 11, 12);

  // Edges: forward, never more than one lane sideways, and nothing is unreachable.
  for (let depth = 0; depth < byDepth.length - 1; depth += 1) {
    const here = byDepth[depth];
    const ahead = byDepth[depth + 1];
    for (const node of here) {
      const near = ahead.filter((n) => Math.abs(n.lane - node.lane) <= 1);
      const reach = near.length > 0 ? near : [closest(ahead, node.lane)];
      const links = rng.chance(0.4) && reach.length > 1 ? rng.sample(reach, 2) : [rng.pick(reach)];
      for (const target of links) link(node, target);
    }
    for (const target of ahead) {
      if (target.prev.length === 0) link(closest(here, target.lane), target);
    }
  }

  for (const node of nodes) {
    if (node.type === 'elite' || node.type === 'boss' || node.type === 'combat') {
      if (!node.encounter) node.encounter = pickEncounter(rng, node.depth, node.type);
    }
  }
  return { nodes, byDepth, depth: MAP_DEPTH };
}

function link(from, to) {
  if (!from.next.includes(to.id)) from.next.push(to.id);
  if (!to.prev.includes(from.id)) to.prev.push(from.id);
}

function closest(row, lane) {
  return row.reduce((best, n) => (Math.abs(n.lane - lane) < Math.abs(best.lane - lane) ? n : best), row[0]);
}

/** Make sure one room of `type` appears between two depths, converting a combat room if need be. */
function ensureType(rng, byDepth, type, lowDepth, highDepth) {
  for (let depth = lowDepth; depth <= highDepth; depth += 1) {
    for (const node of byDepth[depth - 1] ?? []) if (node.type === type) return;
  }
  const window = [];
  for (let depth = lowDepth; depth <= highDepth; depth += 1) {
    for (const node of byDepth[depth - 1] ?? []) if (node.type === 'combat' || node.type === 'event') window.push(node);
  }
  if (window.length === 0) return;
  const chosen = rng.pick(window);
  chosen.type = type;
  chosen.encounter = type === 'elite' ? pickEncounter(rng, chosen.depth, 'elite') : null;
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id) ?? null;
}
