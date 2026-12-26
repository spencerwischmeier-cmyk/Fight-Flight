// One aircraft, one module: the NF-12 Lantern, an early twin-jet night fighter with a radar nose. Won with the medal 'clear-midnight-hold' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/nf12.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-nf12.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'nf12', name: 'NF-12 Lantern', short: 'Lantern', kind: 'Early night fighter', price: Infinity, prize: 'clear-midnight-hold', serial: 'NF 12-440',
  about: 'A radar nose and four cannon from the first years of jets.',
  fly: { top: 0.84, thrust: 0.8, turn: 1, roll: 0.84, mass: 1.02, stall: 0.82, grip: 1.08 }, armour: 1, missiles: 44,
  special: 0.9, gun: 1.4, engines: 2, era: 'early', eyes: 1.4,
  spec: standIn.spec,
};
