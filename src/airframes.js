// The jets there are to fly: each one's name, price and character in numbers. One table, pure data, no page and
// no 3D in here (tools/progresstest.node.mjs reads it in plain Node). The shapes are in airframe-shape.js.
//
//   fly       what the airframe multiplies in the flying (src/flight.js, beside the upgrade multipliers; upgrades
//             still apply on top): top speed, thrust, turn (pitch and turn rate) and roll
//   armour    how much the jet can take, against the first jet's 1: every hit's damage is divided by it
//   missiles  standard missiles carried before any upgrade (the missiles upgrade adds its 10 a level on top)
// The first jet's numbers are all exactly 1 (and 60 missiles), so it flies and fights as it always has.
export const FIRST_JET = 'sf26';

export const AIRFRAMES = [
  {
    id: 'sf26', name: 'SF-26 Ashwing', short: 'Ashwing', kind: 'All-rounder', price: 0, serial: 'SF 26-117',
    about: 'The jet you know. Quick enough, tight enough, and it forgives a hit or two.',
    fly: { top: 1, thrust: 1, turn: 1, roll: 1 }, armour: 1, missiles: 60,
  },
  {
    id: 'dl9', name: 'DL-9 Quickthorn', short: 'Quickthorn', kind: 'Light delta', price: 6000, serial: 'DL 9-204',
    about: 'Small single-engine delta. Turns hardest, but carries less and takes fewer hits.',
    fly: { top: 0.96, thrust: 1.1, turn: 1.16, roll: 1.25 }, armour: 0.8, missiles: 44,
  },
  {
    id: 'st44', name: 'ST-44 Bulwark', short: 'Bulwark', kind: 'Heavy striker', price: 9000, serial: 'ST 44-031',
    about: 'Big twin-engine striker. Fastest and toughest, carries the most, but turns wide.',
    fly: { top: 1.1, thrust: 0.95, turn: 0.86, roll: 0.8 }, armour: 1.3, missiles: 84,
  },
];

export const airframeById = id => AIRFRAMES.find(a => a.id === id) ?? null;
export const JET_IDS = AIRFRAMES.map(a => a.id);

// The six numbers as bars for the hangar: [label, 0 to 100]. Half way is the first jet.
const bar = x => Math.round(Math.min(1, Math.max(0.06, (x - 0.6) / 0.8)) * 100);
export function bars(a) {
  return [
    ['Speed', bar(a.fly.top * a.fly.top)], ['Thrust', bar(a.fly.thrust)], ['Turn', bar(a.fly.turn)],
    ['Roll', bar(a.fly.roll)], ['Armour', bar(a.armour)], ['Missiles', bar(a.missiles / 60)],
  ];
}

// What the fight needs to know about the jet being flown: this is published as game.progress.airframe.
export const fighting = a => ({ id: a.id, name: a.name, armour: a.armour, missiles: a.missiles });
