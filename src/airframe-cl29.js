// One aircraft, one module: the CL-29 Celandine: Small, quick, and it gives you time to aim. The second of act 1 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/cl29.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-cl29.js, what it alone can do is `trait` here and src/traits/cl29.js.
import standIn from './airframe-cd33.js';

export default {
  id: 'cl29', name: 'CL-29 Celandine', short: 'Celandine', kind: 'Light fighter', price: Infinity, prize: 'clear-long-shadows', serial: 'CL 29-058',
  act: 1, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Small, quick, and it gives you time to aim.',
  won: 'The Celandine\'s yours. Take your time, Ember One. Nobody else is going to have any.',
  trait: { word: 'FOCUS', how: 'press', say: 'Press, and the world goes slow. You do not' },
  fly: { top: 0.98, thrust: 1.04, turn: 1.1, roll: 1.14, mass: 0.88, stall: 0.94, grip: 0.98 }, armour: 0.82, missiles: 44,
  special: 0.8, gun: 1.1, engines: 1, era: 'modern',
  spec: standIn.spec,
};
