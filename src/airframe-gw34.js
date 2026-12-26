// One aircraft, one module: the GW-34 Riptide, a carrier fighter with bent wings. Won with the medal 'first-trap' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/gw34.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-gw34.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'gw34', name: 'GW-34 Riptide', short: 'Riptide', kind: 'Carrier fighter', price: Infinity, prize: 'first-trap', serial: 'GW 34-117',
  about: 'Built for the deck: strong legs, bent wings, calm when slow.',
  fly: { top: 0.95, thrust: 1.03, turn: 1.02, roll: 1, mass: 1.04, stall: 0.68, grip: 1 }, armour: 1.14, missiles: 60,
  special: 1.05, gun: 1.05, engines: 1, era: 'classic', course: 'slalom',
  spec: standIn.spec,
};
