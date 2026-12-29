// One aircraft, one module: the LV-94 Levanter: It runs ahead of its own thunder. The third of act 2 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/lv94.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-lv94.js, what it alone can do is `trait` here and src/traits/lv94.js.
import standIn from './airframe-hd90.js';

export default {
  id: 'lv94', name: 'LV-94 Levanter', short: 'Levanter', kind: 'Interceptor', price: Infinity, prize: 'clear-evensong', serial: 'LV 94-026',
  act: 2, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'It runs ahead of its own thunder.',
  won: 'The Levanter is yours. Give the windows some warning.',
  trait: { word: 'CLAP', how: 'press', say: 'A rocket, and thunder behind it: missiles lose you, small ones tumble' },
  fly: { top: 1.22, thrust: 1.24, turn: 0.86, roll: 0.9, mass: 1.08, stall: 1.18, grip: 1.08 }, armour: 1, missiles: 56,
  special: 0.9, gun: 0.95, engines: 2, era: 'modern',
  spec: standIn.spec,
};
