// One aircraft, one module: the SK-62 Spindrift: Fly down to the water, and touch it. The second of act 4 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/sk62.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-sk62.js, what it alone can do is `trait` here and src/traits/sk62.js.
import standIn from './airframe-gw34.js';

export default {
  id: 'sk62', name: 'SK-62 Spindrift', short: 'Spindrift', kind: 'Sea skimmer', price: Infinity, prize: 'clear-lantern-island', serial: 'SK 62-031',
  act: 4, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Fly down to the water, and touch it.',
  won: 'The Spindrift is yours. You may get it wet, Ember One. That is the idea.',
  trait: { word: 'SKI', how: 'self', say: 'Low over water it rides on the sea, and nothing can lock on to it' },
  fly: { top: 0.99, thrust: 1.04, turn: 0.98, roll: 0.94, mass: 1.06, stall: 0.88, grip: 1.04 }, armour: 1.2, missiles: 60,
  special: 1.15, gun: 1.05, engines: 2, era: 'modern',
  spec: standIn.spec,
};
