// One aircraft, one module: the BK-61 Bodkin: It jumps aside, and the missile goes past. The first of act 7 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/bk61.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-bk61.js, what it alone can do is `trait` here and src/traits/bk61.js.
import standIn from './airframe-tb12.js';

export default {
  id: 'bk61', name: 'BK-61 Bodkin', short: 'Bodkin', kind: 'Dodger', price: Infinity, prize: 'act-7-first', serial: 'BK 61-057',
  act: 7, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'It jumps aside, and the missile goes past.',
  won: 'The Bodkin is yours. Small streets, Ember One. It fits.',
  trait: { word: 'SIDESTEP', how: 'press', say: 'It jumps aside, and the missile goes right past' },
  fly: { top: 1.03, thrust: 1.06, turn: 1.1, roll: 1.16, mass: 0.9, stall: 0.96, grip: 0.98 }, armour: 0.8, missiles: 48,
  special: 0.85, gun: 1.05, engines: 1, era: 'modern',
  spec: standIn.spec,
};
