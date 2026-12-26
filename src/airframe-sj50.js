// One aircraft, one module: the SJ-50 Slipjib, a record-breaking fighter: long nose, cranked arrow wing, two engines close together. Won with the medal 'proving-gold' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/sj50.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-sj50.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'sj50', name: 'SJ-50 Slipjib', short: 'Slipjib', kind: 'Record-breaking fighter', price: Infinity, prize: 'proving-gold', serial: 'SJ 50-009',
  about: 'Built to break records. The faster it goes, the steadier it flies.',
  fly: { top: 1.12, thrust: 1.02, turn: 0.98, roll: 0.92, mass: 0.9, stall: 0.64, grip: 1.14 }, armour: 0.82, missiles: 48,
  special: 0.85, gun: 1, engines: 2, era: 'modern',
  spec: standIn.spec,
};
