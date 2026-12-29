// One aircraft, one module: the EL-64 Corposant: Cloud and speed charge it. Then let it jump. The third of act 6 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/el64.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-el64.js, what it alone can do is `trait` here and src/traits/el64.js.
import standIn from './airframe-bw52.js';

export default {
  id: 'el64', name: 'EL-64 Corposant', short: 'Corposant', kind: 'Storm rider', price: Infinity, prize: 'act-6-third', serial: 'EL 64-020',
  act: 6, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Cloud and speed charge it. Then let it jump.',
  won: 'The Corposant is yours. Keep it away from my aerials.',
  trait: { word: 'DISCHARGE', how: 'press', say: 'Lightning jumps from one to the next' },
  fly: { top: 1.02, thrust: 1.02, turn: 0.98, roll: 0.96, mass: 1.04, stall: 0.98, grip: 1.02 }, armour: 1.05, missiles: 56,
  special: 1, gun: 0.95, engines: 2, era: 'modern',
  spec: standIn.spec,
};
