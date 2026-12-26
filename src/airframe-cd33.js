// One aircraft, one module: the CD-33 Larkspur, a light fighter with big foreplanes. Won with the medal 'fifty-kills' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/cd33.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-cd33.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'cd33', name: 'CD-33 Larkspur', short: 'Larkspur', kind: 'Canard fighter', price: Infinity, prize: 'fifty-kills', serial: 'CD 33-208',
  about: 'Its nose goes where you look, before the rest follows.',
  fly: { top: 0.96, thrust: 1.06, turn: 1.22, roll: 1.2, mass: 0.86, stall: 0.78, grip: 0.92 }, armour: 0.84, missiles: 52,
  special: 0.9, gun: 1, engines: 1, era: 'modern',
  spec: standIn.spec,
};
