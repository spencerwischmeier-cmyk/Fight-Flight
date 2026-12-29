// One aircraft, one module: the SQ-64 Squall: Look at them one after the other, then let go. The third of act 7 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/sq64.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-sq64.js, what it alone can do is `trait` here and src/traits/sq64.js.
import standIn from './airframe-bw52.js';

export default {
  id: 'sq64', name: 'SQ-64 Squall', short: 'Squall', kind: 'Arsenal', price: Infinity, prize: 'act-7-third', serial: 'SQ 64-041',
  act: 7, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Look at them one after the other, then let go.',
  won: 'The Squall\'s yours. Twelve doors, Ember One. Count them shut.',
  trait: { word: 'SALVO', how: 'hold', say: 'Look at them one after the other, let go: twelve doors open' },
  fly: { top: 0.95, thrust: 0.96, turn: 0.86, roll: 0.8, mass: 1.2, stall: 0.86, grip: 1.08 }, armour: 1.2, missiles: 84,
  special: 1.2, gun: 0.8, engines: 2, era: 'modern',
  spec: standIn.spec,
};
