// One aircraft, one module: the QT-90 Quoit: Light runs round its ring, faster and faster. The third of act 8 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/qt90.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-qt90.js, what it alone can do is `trait` here and src/traits/qt90.js.
import standIn from './airframe-sj50.js';

export default {
  id: 'qt90', name: 'QT-90 Quoit', short: 'Quoit', kind: 'Beam weapon', price: Infinity, prize: 'act-8-third', serial: 'QT 90-062',
  act: 8, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Light runs round its ring, faster and faster.',
  won: 'The Quoit is yours. Do not look into it, Ember One. I did.',
  trait: { word: 'BEAM', how: 'hold', say: 'Hold: light runs around its ring. Let go, and it burns right through' },
  fly: { top: 1.1, thrust: 1.1, turn: 1, roll: 0.94, mass: 1.06, stall: 1.02, grip: 1.04 }, armour: 1.05, missiles: 56,
  special: 1, gun: 0.95, engines: 2, era: 'modern',
  spec: standIn.spec,
};
