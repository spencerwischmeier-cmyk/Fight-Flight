// One aircraft, one module: the TS-19 Turnstone: It sends their missiles home. Wait for the last moment. The first of act 1 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/ts19.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-ts19.js, what it alone can do is `trait` here and src/traits/ts19.js.
import standIn from './airframe-vt70.js';

export default {
  id: 'ts19', name: 'TS-19 Turnstone', short: 'Turnstone', kind: 'Duellist', price: Infinity, prize: 'clear-wasp-season', serial: 'TS 19-021',
  act: 1, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'It sends their missiles home. Wait for the last moment.',
  won: 'The Turnstone\'s yours, Ember One. Whatever they throw at you, throw it right back.',
  trait: { word: 'TURN BACK', how: 'press', say: 'Press as a missile comes close: it turns round and goes home' },
  fly: { top: 1.04, thrust: 1.05, turn: 1.05, roll: 1.02, mass: 0.98, stall: 1, grip: 1.02 }, armour: 0.95, missiles: 56,
  special: 1, gun: 1, engines: 2, era: 'modern',
  spec: standIn.spec,
};
