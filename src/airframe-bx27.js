// One aircraft, one module: the BX-27 Halyard, a fighter whose two pairs of wings meet at the tips. Won with the medal 'ten-landings' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/bx27.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-bx27.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'bx27', name: 'BX-27 Halyard', short: 'Halyard', kind: 'Box-wing fighter', price: Infinity, prize: 'ten-landings', serial: 'BX 27-031',
  about: 'Four wings joined at the tips: it turns all day and keeps its speed.',
  fly: { top: 0.94, thrust: 0.96, turn: 1.12, roll: 0.88, mass: 0.98, stall: 0.76, grip: 1.34 }, armour: 0.95, missiles: 64,
  special: 1, gun: 1, engines: 2, era: 'modern',
  spec: standIn.spec,
};
