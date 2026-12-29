// One aircraft, one module: the TD-28 Thistledown: Its wingtips are two aircraft of their own. Let them go. The third of act 1 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/td28.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-td28.js, what it alone can do is `trait` here and src/traits/td28.js.
import standIn from './airframe-sj50.js';

export default {
  id: 'td28', name: 'TD-28 Thistledown', short: 'Thistledown', kind: 'Flight leader', price: Infinity, prize: 'clear-nightwharf', serial: 'TD 28-095',
  act: 1, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Its wingtips are two aircraft of their own. Let them go.',
  won: 'The Thistledown\'s yours. That makes three of you. Try to get along.',
  trait: { word: 'LET GO', how: 'press', say: 'Its wingtips fly off and shoot what you shoot' },
  fly: { top: 1.06, thrust: 1.04, turn: 0.98, roll: 1, mass: 1.04, stall: 1, grip: 1.02 }, armour: 1.05, missiles: 60,
  special: 1, gun: 0.95, engines: 2, era: 'modern',
  spec: standIn.spec,
};
