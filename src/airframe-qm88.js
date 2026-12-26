// One aircraft, one module: the QM-88 Palisade, a four-engined heavy fighter. Won with the medal 'campaign' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/qm88.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-qm88.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'qm88', name: 'QM-88 Palisade', short: 'Palisade', kind: 'Four-engined heavy', price: Infinity, prize: 'campaign', serial: 'QM 88-004',
  about: 'Four engines and a wall of missiles. Slow to turn, hard to stop.',
  fly: { top: 0.98, thrust: 1.02, turn: 0.78, roll: 0.7, mass: 1.4, stall: 1.02, grip: 1.12 }, armour: 1.42, missiles: 92,
  special: 1.5, gun: 1.2, engines: 4, era: 'modern',
  spec: standIn.spec,
};
