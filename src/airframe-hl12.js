// One aircraft, one module: the HL-12 Hemlock: Quiet and patient. The first shot is the one that counts. The first of act 2 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/hl12.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-hl12.js, what it alone can do is `trait` here and src/traits/hl12.js.
import standIn from './airframe-sv21.js';

export default {
  id: 'hl12', name: 'HL-12 Hemlock', short: 'Hemlock', kind: 'Night hunter', price: Infinity, prize: 'clear-white-silence', serial: 'HL 12-042',
  act: 2, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Quiet and patient. The first shot is the one that counts.',
  won: 'The Hemlock\'s yours. They won\'t see it. I didn\'t either, and I was told where to look.',
  trait: { word: 'UNSEEN', how: 'self', say: 'Whoever has not seen you takes your first shot three times as hard' },
  fly: { top: 0.97, thrust: 0.95, turn: 0.94, roll: 0.9, mass: 1, stall: 0.96, grip: 1.05 }, armour: 0.85, missiles: 48,
  special: 1.1, gun: 1, engines: 2, era: 'modern', quiet: 1.4,
  spec: standIn.spec,
};
