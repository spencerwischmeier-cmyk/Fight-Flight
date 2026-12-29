// One aircraft, one module: the BR-83 Bradawl: Its whole spine is a gun. The third of act 3 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/br83.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-br83.js, what it alone can do is `trait` here and src/traits/br83.js.
import standIn from './airframe-vg31.js';

export default {
  id: 'br83', name: 'BR-83 Bradawl', short: 'Bradawl', kind: 'Long-range gun', price: Infinity, prize: 'clear-old-patience', serial: 'BR 83-047',
  act: 3, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Its whole spine is a gun.',
  won: 'The Bradawl is yours. Line them up, Ember One. It only needs one hole.',
  trait: { word: 'BOLT', how: 'hold', say: 'Hold to charge, let go: one bolt, straight through everything in line' },
  fly: { top: 1.08, thrust: 1.05, turn: 0.9, roll: 0.92, mass: 1.1, stall: 1.1, grip: 1.04 }, armour: 1, missiles: 48,
  special: 0.9, gun: 1.2, engines: 2, era: 'modern',
  spec: standIn.spec,
};
