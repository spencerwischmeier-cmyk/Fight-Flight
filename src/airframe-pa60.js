// One aircraft, one module: the PA-60 Nettle, a low attacker pushed by two rings of curved blades. Won with the medal 'sub-down' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/pa60.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-pa60.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'pa60', name: 'PA-60 Nettle', short: 'Nettle', kind: 'Propfan attacker', price: Infinity, prize: 'sub-down', serial: 'PA 60-502',
  about: 'Two rings of curved blades and a great deal to drop.',
  fly: { top: 0.74, thrust: 0.92, turn: 1.1, roll: 0.94, mass: 0.96, stall: 0.6, grip: 1.12 }, armour: 1.22, missiles: 64,
  special: 1.4, gun: 1.3, engines: 1, era: 'modern', voice: 'propfan',
  spec: standIn.spec,
};
