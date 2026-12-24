// The jets there are to fly: each one's name, price and character in numbers. One table, pure data, no page and
// no 3D in here (tools/progresstest.node.mjs reads it in plain Node). Each jet after the first is a module of its own
// (src/airframe-<id>.js: its numbers and the measurements of its shape); airframe-shape.js builds the shapes.
//
//   fly       what the airframe multiplies in the flying (src/flight.js, beside the upgrade multipliers; upgrades
//             still apply on top): top speed, thrust, turn (pitch and turn rate) and roll
//   armour    how much the jet can take, against the first jet's 1: every hit's damage is divided by it
//   missiles  standard missiles carried before any upgrade (the missiles upgrade adds its 10 a level on top)
// The first jet's numbers are all exactly 1 (and 60 missiles), so it flies and fights as it always has.
import dl9 from './airframe-dl9.js';
import st44 from './airframe-st44.js';

export const FIRST_JET = 'sf26';

// To add a jet: write its module (copy src/airframe-dl9.js), import it here and add it to this list. Nothing else
// needs to know: the record, the Jets tab, the medal for owning every jet and the shape builder all read this list.
export const AIRFRAMES = [
  {
    id: 'sf26', name: 'SF-26 Ashwing', short: 'Ashwing', kind: 'All-rounder', price: 0, serial: 'SF 26-117',
    about: 'The jet you know. Quick enough, tight enough, and it forgives a hit or two.',
    fly: { top: 1, thrust: 1, turn: 1, roll: 1 }, armour: 1, missiles: 60,      // (its shape is the one in jet-shape.js)
  },
  dl9,
  st44,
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
