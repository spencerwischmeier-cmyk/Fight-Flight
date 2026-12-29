// One aircraft, one module: the EB-70 Eyebright: Nothing hides from it: not in cloud, not under the trees. The first of act 4 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/eb70.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-eb70.js, what it alone can do is `trait` here and src/traits/eb70.js.
import standIn from './airframe-nf12.js';

export default {
  id: 'eb70', name: 'EB-70 Eyebright', short: 'Eyebright', kind: 'Seeker', price: Infinity, prize: 'clear-cutgrass', serial: 'EB 70-084',
  act: 4, place: 'first',
  about: 'Nothing hides from it: not in cloud, not under the trees.',
  won: 'The Eyebright\'s yours. If it\'s out there, you\'ll be the first to know.',
  trait: { word: 'SEE', how: 'self', say: 'It sees through clouds, smoke, trees and rock' },
  fly: { top: 0.96, thrust: 1, turn: 1.04, roll: 0.94, mass: 1, stall: 0.92, grip: 1.02 }, armour: 0.95, missiles: 52,
  special: 1.1, gun: 1, engines: 2, era: 'modern', eyes: 1.35,
  spec: standIn.spec,
};
