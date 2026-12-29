// One aircraft, one module: the JK-17 Jackknife: Shut to run, open to turn. The second of act 6 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/jk17.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-jk17.js, what it alone can do is `trait` here and src/traits/jk17.js.
import standIn from './airframe-fs17.js';

export default {
  id: 'jk17', name: 'JK-17 Jackknife', short: 'Jackknife', kind: 'Runner', price: Infinity, prize: 'act-6-second', serial: 'JK 17-073',
  act: 6, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Shut to run, open to turn.',
  won: 'The Jackknife\'s yours. Watch your fingers.',
  trait: { word: 'SHUT', how: 'hold', say: 'Hold: the wings snap down and it runs. Let go: it turns tighter than any' },
  fly: { top: 1.1, thrust: 1.12, turn: 1.08, roll: 1.04, mass: 1, stall: 1, grip: 0.96 }, armour: 0.92, missiles: 52,
  special: 0.9, gun: 1.05, engines: 2, era: 'modern',
  spec: standIn.spec,
};
