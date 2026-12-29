// One aircraft, one module: the OR-66 Outrigger: Two hulls, and between them one very large bomb. The second of act 2 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/or66.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-or66.js, what it alone can do is `trait` here and src/traits/or66.js.
import standIn from './airframe-qm88.js';

export default {
  id: 'or66', name: 'OR-66 Outrigger', short: 'Outrigger', kind: 'Ship breaker', price: Infinity, prize: 'clear-lights-out', serial: 'OR 66-079',
  act: 2, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Two hulls, and between them one very large bomb.',
  won: 'The Outrigger is yours, Ember One. Please be sure before you let go.',
  trait: { word: 'KEEL', how: 'press', say: 'One bomb the size of a lorry. It breaks a ship in two' },
  fly: { top: 0.98, thrust: 1.06, turn: 0.88, roll: 0.82, mass: 1.2, stall: 1.04, grip: 1.06 }, armour: 1.3, missiles: 60,
  special: 1.2, gun: 1, engines: 2, era: 'modern',
  spec: standIn.spec,
};
