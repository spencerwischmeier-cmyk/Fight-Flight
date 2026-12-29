// One aircraft, one module: the AG-83 Auger: Dive at it, let go, and pull. Then count one. The second of act 5 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/ag83.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-ag83.js, what it alone can do is `trait` here and src/traits/ag83.js.
import standIn from './airframe-aj8.js';

export default {
  id: 'ag83', name: 'AG-83 Auger', short: 'Auger', kind: 'Dive bomber', price: Infinity, prize: 'clear-nine-bells', serial: 'AG 83-052',
  act: 5, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Dive at it, let go, and pull. Then count one.',
  won: 'The Auger is yours. If they are under a mountain, that is the mountain\u2019s bad luck.',
  trait: { word: 'DRILL', how: 'press', say: 'Dive at it, let go: the bomb goes in, and then it goes off' },
  fly: { top: 0.98, thrust: 1, turn: 0.96, roll: 0.96, mass: 1.1, stall: 0.94, grip: 1.02 }, armour: 1.35, missiles: 52,
  special: 1.2, gun: 1.05, engines: 1, era: 'modern',
  spec: standIn.spec,
};
