// One aircraft, one module: the MS-87 Marlinspike: One gun, a very long way. The second of act 8 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/ms87.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-ms87.js, what it alone can do is `trait` here and src/traits/ms87.js.
import standIn from './airframe-aj8.js';

export default {
  id: 'ms87', name: 'MS-87 Marlinspike', short: 'Marlinspike', kind: 'Sharpshooter', price: Infinity, prize: 'act-8-second', serial: 'MS 87-025',
  act: 8, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'One gun, a very long way.',
  won: 'The Marlinspike is yours. You will want to be a long way off.',
  trait: { word: 'SCOPE', how: 'hold', say: 'Hold: look through the gun\u2019s own eye. Let go, and it fires' },
  fly: { top: 0.98, thrust: 1, turn: 0.92, roll: 0.9, mass: 1.12, stall: 0.96, grip: 1.04 }, armour: 1.25, missiles: 48,
  special: 1, gun: 1.25, engines: 2, era: 'modern',
  spec: standIn.spec,
};
