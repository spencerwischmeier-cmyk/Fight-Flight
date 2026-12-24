// One aircraft, one module: the FS-17 Switchback, a forward-swept fighter: the tightest turner.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/fs17.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-dl9.js';

export default {
  id: 'fs17', name: 'FS-17 Switchback', short: 'Switchback', kind: 'Forward-swept fighter', price: 12000, serial: 'FS 17-311',
  about: 'Forward-swept wings. Turns tightest of all, and pays for it in speed.',
  fly: { top: 0.98, thrust: 1.05, turn: 1.28, roll: 1.15, mass: 0.92, stall: 0.85, grip: 0.85 }, armour: 0.85, missiles: 48,
  special: 0.9, gun: 1, engines: 2,
  spec: standIn.spec,
};
