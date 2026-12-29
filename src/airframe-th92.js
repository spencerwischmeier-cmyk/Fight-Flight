// One aircraft, one module: the TH-92 Thornback: It stays where the fight is thickest. The third of act 4 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/th92.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-th92.js, what it alone can do is `trait` here and src/traits/th92.js.
import standIn from './airframe-bw52.js';

export default {
  id: 'th92', name: 'TH-92 Thornback', short: 'Thornback', kind: 'Escort', price: Infinity, prize: 'clear-the-ferryman', serial: 'TH 92-068',
  act: 4, place: 'third',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'It stays where the fight is thickest.',
  won: 'The Thornback\'s yours. Stick close to whoever needs it.',
  trait: { word: 'THORNS', how: 'self', say: 'Its thorns fly out and strike the missiles that come' },
  fly: { top: 0.97, thrust: 0.98, turn: 0.95, roll: 0.88, mass: 1.12, stall: 0.92, grip: 1.06 }, armour: 1.35, missiles: 60,
  special: 1.1, gun: 0.8, engines: 2, era: 'modern',
  spec: standIn.spec,
};
