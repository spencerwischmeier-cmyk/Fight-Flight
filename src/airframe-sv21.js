// One aircraft, one module: the SV-21 Foxglove, a quiet striker that breathes through its back. Won with the medal 'clear-hard-frost' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/sv21.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-sv21.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'sv21', name: 'SV-21 Foxglove', short: 'Foxglove', kind: 'Quiet striker', price: Infinity, prize: 'clear-hard-frost', serial: 'SV 21-073',
  about: 'Hard to see, so their missiles take longer to find you.',
  fly: { top: 0.94, thrust: 0.95, turn: 1.05, roll: 1, mass: 0.96, stall: 0.92, grip: 0.98 }, armour: 0.86, missiles: 44,
  special: 1.15, gun: 1, engines: 1, era: 'modern', quiet: 1.4,
  spec: standIn.spec,
};
