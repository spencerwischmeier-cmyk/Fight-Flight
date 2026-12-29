// One aircraft, one module: the LF-66 Windlass: It stops in the air, and turns on the spot. The first of act 6 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/lf66.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-lf66.js, what it alone can do is `trait` here and src/traits/lf66.js.
import standIn from './airframe-vt70.js';

export default {
  id: 'lf66', name: 'LF-66 Windlass', short: 'Windlass', kind: 'Gun platform', price: Infinity, prize: 'act-6-first', serial: 'LF 66-036',
  act: 6, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'It stops in the air, and turns on the spot.',
  won: 'The Windlass is all yours. Don\'t stand still for long, Ember One.',
  trait: { word: 'STAND', how: 'hold', say: 'Hold: it stops in the air and turns on the spot' },
  fly: { top: 0.95, thrust: 0.98, turn: 1, roll: 0.92, mass: 1.08, stall: 0.7, grip: 0.94 }, armour: 1.28, missiles: 52,
  special: 1.1, gun: 1.2, engines: 2, era: 'modern',
  spec: standIn.spec,
};
