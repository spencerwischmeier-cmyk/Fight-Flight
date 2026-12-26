// One aircraft, one module: the LB-09 Sundew, the smallest of all: a carrier-borne microfighter. Won with the medal 'graduate' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/lb09.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-lb09.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'lb09', name: 'LB-09 Sundew', short: 'Sundew', kind: 'Microfighter', price: Infinity, prize: 'graduate', serial: 'LB 09-006',
  about: 'The smallest jet there is. Rolls like a leaf, breaks like one.',
  fly: { top: 0.88, thrust: 1, turn: 1.15, roll: 1.45, mass: 0.68, stall: 0.74, grip: 0.84 }, armour: 0.7, missiles: 28,
  special: 0.6, gun: 0.9, engines: 1, era: 'modern',
  spec: standIn.spec,
};
