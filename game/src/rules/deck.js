// The four piles of a fight: draw, hand, discard and exhaust.
//
// Nothing here knows what a card does; it only moves cards between piles and reshuffles the
// discard back in when the draw pile runs dry, which is the one moment a deckbuilder has to be
// honest about.

export const HAND_LIMIT = 10;

export class Piles {
  constructor(cards, rng) {
    this.rng = rng;
    this.drawPile = rng.shuffled(cards);
    this.hand = [];
    this.discardPile = [];
    this.exhaustPile = [];
    this.reshuffles = 0;
  }

  get counts() {
    return {
      draw: this.drawPile.length,
      hand: this.hand.length,
      discard: this.discardPile.length,
      exhaust: this.exhaustPile.length,
    };
  }

  /** Draw up to `count` cards; returns what was actually drawn (the hand limit and an empty deck both bite). */
  take(count) {
    const taken = [];
    for (let i = 0; i < count; i += 1) {
      if (this.hand.length >= HAND_LIMIT) break;
      if (this.drawPile.length === 0) this.reshuffle();
      if (this.drawPile.length === 0) break;
      const card = this.drawPile.pop();
      this.hand.push(card);
      taken.push(card);
    }
    return taken;
  }

  /** Turn the discard pile back into a shuffled draw pile. */
  reshuffle() {
    if (this.discardPile.length === 0) return false;
    this.drawPile = this.rng.shuffled(this.discardPile);
    this.discardPile = [];
    this.reshuffles += 1;
    return true;
  }

  remove(card) {
    const at = this.hand.indexOf(card);
    if (at !== -1) this.hand.splice(at, 1);
    return at;
  }

  discard(card) {
    this.remove(card);
    this.discardPile.push(card);
  }

  exhaust(card) {
    this.remove(card);
    this.exhaustPile.push(card);
  }

  /** End of turn: everything still in hand goes to the discard pile. */
  discardHand() {
    const dropped = this.hand.slice();
    for (const card of dropped) this.discardPile.push(card);
    this.hand = [];
    return dropped;
  }

  /** Pull `count` cards back out of the discard pile (Salvage). */
  salvage(count) {
    const returned = [];
    for (let i = 0; i < count; i += 1) {
      if (this.discardPile.length === 0 || this.hand.length >= HAND_LIMIT) break;
      const index = Math.floor(this.rng.float() * this.discardPile.length);
      const [card] = this.discardPile.splice(index, 1);
      this.hand.push(card);
      returned.push(card);
    }
    return returned;
  }

  addToHand(card) {
    if (this.hand.length >= HAND_LIMIT) {
      this.discardPile.push(card);
      return false;
    }
    this.hand.push(card);
    return true;
  }
}
