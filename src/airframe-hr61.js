// One aircraft, one module: the HR-61 Haar: For eight seconds there is nobody there. The first of act 8 (docs/AIRCRAFT.md, "The twenty-four").
// Its name and its character in numbers (airframes.js says what each number means). Plain data, no 3D library. Its shape is src/aircraft/hr61.js, its wheels, seat, hook, tanks
// and scars are src/aircraft/fit-hr61.js, what it alone can do is `trait` here and src/traits/hr61.js.
import standIn from './airframe-sv21.js';

export default {
  id: 'hr61', name: 'HR-61 Haar', short: 'Haar', kind: 'Ambusher', price: Infinity, prize: 'act-8-first', serial: 'HR 61-078',
  act: 8, place: 'first',
  soon: true,      // (not to be seen in the live game yet: take this line out when it is handsome and flies)
  about: 'For eight seconds there is nobody there.',
  won: 'The Haar is yours. Wave, so that I know where you are.',
  trait: { word: 'FADE', how: 'press', say: 'For eight seconds nobody can see you. Shooting gives you away' },
  fly: { top: 1.05, thrust: 1.02, turn: 1.04, roll: 1, mass: 0.96, stall: 0.96, grip: 1 }, armour: 0.82, missiles: 48,
  special: 1, gun: 1.05, engines: 2, era: 'modern', quiet: 1.2,
  spec: standIn.spec,
};
