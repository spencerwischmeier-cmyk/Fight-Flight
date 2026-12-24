// One aircraft, one module: the TB-12 Wishbone, a twin-boom light fighter: small, the quickest to roll.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/tb12.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-dl9.js';

export default {
  id: 'tb12', name: 'TB-12 Wishbone', short: 'Wishbone', kind: 'Twin-boom light fighter', price: 4500, serial: 'TB 12-230',
  about: 'Small and light. Rolls quickest of all, breaks easily.',
  fly: { top: 0.92, thrust: 0.96, turn: 1.08, roll: 1.4, mass: 0.8, stall: 0.85, grip: 0.9 }, armour: 0.75, missiles: 40,
  special: 0.75, gun: 1, engines: 1, era: 'modern',
  spec: standIn.spec,
};
