// One aircraft, one module: the MW-46 Moonwort: Fold the wings, and fall on them. The first of act 5 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/mw46.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-mw46.js, what it alone can do is `trait` here and src/traits/mw46.js.
import standIn from './airframe-cd33.js';

export default {
  id: 'mw46', name: 'MW-46 Moonwort', short: 'Moonwort', kind: 'Dive fighter', price: Infinity, prize: 'clear-thin-air', serial: 'MW 46-015',
  act: 5, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'Fold the wings, and fall on them.',
  won: 'The Moonwort\'s yours. Go up first, Ember One. The rest is falling.',
  trait: { word: 'STOOP', how: 'press', say: 'Fold the wings, and it falls on them like a falcon' },
  fly: { top: 1.05, thrust: 1.06, turn: 1.12, roll: 1.08, mass: 0.92, stall: 0.92, grip: 1 }, armour: 0.88, missiles: 48,
  special: 0.85, gun: 1.15, engines: 1, era: 'modern',
  spec: standIn.spec,
};
