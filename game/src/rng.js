// One seeded stream of numbers for a whole run, so a seed replays the same dive and the
// screenshot modes are deterministic.

/** mulberry32: a small, fast, well-distributed 32-bit generator. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed = 1) {
    this.seed = seed >>> 0;
    this.next = mulberry32(this.seed);
  }

  /** A float in [0, 1). */
  float() {
    return this.next();
  }

  /** An integer in [low, high] inclusive. */
  int(low, high) {
    return low + Math.floor(this.next() * (high - low + 1));
  }

  /** True with the given probability. */
  chance(probability) {
    return this.next() < probability;
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  /** `count` distinct members of `list`, in list order when it runs short. */
  sample(list, count) {
    const pool = this.shuffled(list);
    return pool.slice(0, Math.min(count, pool.length));
  }

  /** A weighted pick: `weights` are parallel to `list`. */
  weighted(list, weights) {
    let total = 0;
    for (const w of weights) total += w;
    let roll = this.next() * total;
    for (let i = 0; i < list.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  /** A new array, Fisher-Yates shuffled. */
  shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      const swap = out[i];
      out[i] = out[j];
      out[j] = swap;
    }
    return out;
  }

  /** Shuffle in place (the draw pile does this a lot). */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      const swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }
}

/** A seed from the page's ?seed= parameter, else a random one. */
export function seedFromQuery(search, fallback) {
  const raw = new URLSearchParams(search).get('seed');
  if (raw !== null && raw !== '' && Number.isFinite(Number(raw))) return Number(raw) >>> 0;
  return fallback;
}
