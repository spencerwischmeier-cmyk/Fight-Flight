// One aircraft, one module: the PR-87 Parhelion: A rocket throws it to the top of the sky. The third of act 5 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/pr87.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-pr87.js, what it alone can do is `trait` here and src/traits/pr87.js.
import standIn from './airframe-sj50.js';

export default {
  id: 'pr87', name: 'PR-87 Parhelion', short: 'Parhelion', kind: 'High interceptor', price: Infinity, prize: 'clear-the-stairkeeper', serial: 'PR 87-089',
  act: 5, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'A rocket throws it to the top of the sky.',
  won: 'The Parhelion\'s yours. From up there, Ember One, they\'re all below you.',
  trait: { word: 'LEAP', how: 'press', say: 'A rocket throws you to the top of the sky, and from there you lock on to all of them' },
  fly: { top: 1.18, thrust: 1.18, turn: 0.96, roll: 0.94, mass: 1.02, stall: 1.06, grip: 1.06 }, armour: 0.95, missiles: 64,
  special: 0.9, gun: 1, engines: 2, era: 'modern', eyes: 1.2,
  spec: standIn.spec,
};
