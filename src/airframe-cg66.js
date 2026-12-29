// One aircraft, one module: the CG-66 Changeling: Whose side are they on? Yours, for a while. The second of act 7 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/cg66.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-cg66.js, what it alone can do is `trait` here and src/traits/cg66.js.
import standIn from './airframe-cd33.js';

export default {
  id: 'cg66', name: 'CG-66 Changeling', short: 'Changeling', kind: 'Turncoat', price: Infinity, prize: 'act-7-second', serial: 'CG 66-094',
  act: 7, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Whose side are they on? Yours, for a while.',
  won: 'The Changeling\'s yours. I wouldn\'t trust it either.',
  trait: { word: 'TURN', how: 'press', say: 'The enemy in your sight changes sides' },
  fly: { top: 1.02, thrust: 1.02, turn: 1.1, roll: 0.94, mass: 0.98, stall: 1, grip: 1 }, armour: 0.9, missiles: 52,
  special: 1, gun: 0.9, engines: 2, era: 'modern',
  spec: standIn.spec,
};
