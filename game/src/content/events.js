// Events: the rooms where the dive asks you a question instead of hitting you.
//
// Each choice is one function over the run, and returns the line printed back to the diver, so an
// event never needs to know how the run stores a deck or a purse.

function event(id, def) {
  return { id, ...def };
}

export const EVENTS = [
  event('sunken_reliquary', {
    title: 'Sunken Reliquary',
    art: 'reliquary',
    flavor: 'A brass case rests in the silt, its seams weeping light. Something inside is still ticking.',
    choices: [
      {
        label: 'Pry it open',
        detail: 'Gain a relic. Lose 8 HP.',
        apply: (run, rng) => {
          run.damage(8);
          const got = run.grantRelic(rng);
          return got ? `The lid bites your hands. You carry away the ${got.name}.` : 'The case is empty but for silt.';
        },
      },
      {
        label: 'Leave it sealed',
        detail: 'Heal 8 HP.',
        apply: (run) => {
          run.heal(8);
          return 'You breathe out, let it tick, and swim on lighter than you came.';
        },
      },
    ],
  }),
  event('weeping_statue', {
    title: 'The Weeping Statue',
    art: 'statue',
    flavor: 'A glass figure kneels in the current, and salt runs from its eyes in two steady threads.',
    choices: [
      {
        label: 'Kneel and pray',
        detail: 'Temper a card. Add a Silt curse.',
        apply: (run, rng) => {
          const tempered = run.upgradeRandom(rng);
          run.addCard('silt');
          return tempered
            ? `${tempered} is tempered to a finer edge, and silt settles in your deck.`
            : 'Nothing of yours can take an edge; silt settles in your deck instead.';
        },
      },
      {
        label: 'Take its tears',
        detail: 'Gain 45 gold.',
        apply: (run) => {
          run.gainGold(45);
          return 'The salt hardens into coin in your palm. The statue keeps weeping.';
        },
      },
    ],
  }),
  event('pressure_vent', {
    title: 'Pressure Vent',
    art: 'vent',
    flavor: 'A seam in the floor breathes hot black water. Coins glitter in its throat.',
    choices: [
      {
        label: 'Dive the vent',
        detail: 'Lose 11 HP. Gain 75 gold.',
        apply: (run) => {
          run.damage(11);
          run.gainGold(75);
          return 'The heat peels your ward. You come up scalded and rich.';
        },
      },
      {
        label: 'Climb around it',
        detail: 'Heal 5 HP.',
        apply: (run) => {
          run.heal(5);
          return 'You take the long way along the rim and let the vent keep its coins.';
        },
      },
    ],
  }),
  event('glass_choir', {
    title: 'The Glass Choir',
    art: 'choir',
    flavor: 'Nine throats of hollow glass hum one note under the floor. The note is waiting for a second.',
    choices: [
      {
        label: 'Sing the second note',
        detail: 'Add Hollow Chant to your deck.',
        apply: (run) => {
          run.addCard('hollow_chant');
          return 'The choir takes your voice and gives it back as a weapon: Hollow Chant.';
        },
      },
      {
        label: 'Stop your ears',
        detail: 'Remove a Shard Strike from your deck.',
        apply: (run) => {
          const gone = run.removeCardById('shard_strike');
          return gone ? 'You leave a shard behind to keep the note company.' : 'You have no shard left to give.';
        },
      },
    ],
  }),
  event('barnacle_broker', {
    title: 'The Barnacle Broker',
    art: 'broker',
    flavor: 'A diver crusted shut by his own shell rattles a slate at you. The prices are scratched and firm.',
    choices: [
      {
        label: 'Pay 55 gold',
        detail: 'Gain a rare card.',
        enabled: (run) => run.gold >= 55,
        apply: (run, rng) => {
          run.spendGold(55);
          const got = run.addRandomCard(rng, 'rare');
          return `The shell grinds open and ${got} changes hands.`;
        },
      },
      {
        label: 'Walk away',
        detail: 'Gain 25 gold from his spill.',
        apply: (run) => {
          run.gainGold(25);
          return 'He shrugs, and a quarter of his spill is already in your hand.';
        },
      },
    ],
  }),
  event('drowned_cartographer', {
    title: 'The Drowned Cartographer',
    art: 'cartographer',
    flavor: 'She has been charting this depth for a long time, and she has never once had to redraw it.',
    choices: [
      {
        label: 'Study her charts',
        detail: 'Heal 14 HP.',
        apply: (run) => {
          run.heal(14);
          return 'You learn where the current rests, and rest in it yourself.';
        },
      },
      {
        label: 'Trade her a card',
        detail: 'Remove a random card. Gain 40 gold.',
        apply: (run, rng) => {
          const gone = run.removeRandomCard(rng);
          run.gainGold(40);
          return gone ? `She pins ${gone} to her wall and pays you in old coin.` : 'She finds nothing worth pinning.';
        },
      },
    ],
  }),
];

export function eventById(id) {
  return EVENTS.find((e) => e.id === id) ?? EVENTS[0];
}
