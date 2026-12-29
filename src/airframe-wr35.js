// One aircraft, one module: the WR-35 Windrow: Fly along the road. It does the rest. The first of act 3 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/wr35.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-wr35.js, what it alone can do is `trait` here and src/traits/wr35.js.
import standIn from './airframe-pa60.js';

export default {
  id: 'wr35', name: 'WR-35 Windrow', short: 'Windrow', kind: 'Ground attacker', price: Infinity, prize: 'clear-dust-devil', serial: 'WR 35-063',
  act: 3, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Fly along the road. It does the rest.',
  won: 'The Windrow is yours. One pass along the road, Ember One, and look back.',
  trait: { word: 'SOW', how: 'hold', say: 'Hold it along a road and lay a row of fire' },
  fly: { top: 0.94, thrust: 0.98, turn: 0.98, roll: 0.94, mass: 1.06, stall: 0.86, grip: 1 }, armour: 1.25, missiles: 52,
  special: 1.25, gun: 1.05, engines: 2, era: 'modern',
  spec: standIn.spec,
};
