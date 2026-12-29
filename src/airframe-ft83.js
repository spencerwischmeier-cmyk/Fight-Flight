// One aircraft, one module: the FT-83 Fetch: They will chase the wrong one. The second of act 3 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/ft83.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-ft83.js, what it alone can do is `trait` here and src/traits/ft83.js.
import standIn from './airframe-st44.js';

export default {
  id: 'ft83', name: 'FT-83 Fetch', short: 'Fetch', kind: 'Trickster', price: Infinity, prize: 'clear-the-organ', serial: 'FT 83-010',
  act: 3, place: 'second',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'They will chase the wrong one.',
  won: 'The Fetch is all yours. I\'ve got two of you on my screen. I trust one of them.',
  trait: { word: 'GHOST', how: 'press', say: 'A ghost of your jet breaks away, and they chase it' },
  fly: { top: 1.12, thrust: 1.1, turn: 0.94, roll: 0.96, mass: 1.06, stall: 1.08, grip: 1.02 }, armour: 0.92, missiles: 52,
  special: 0.95, gun: 1, engines: 3, era: 'modern',
  spec: standIn.spec,
};
