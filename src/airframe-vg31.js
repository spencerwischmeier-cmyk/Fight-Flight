// One aircraft, one module: the VG-31 Longreach, a swing-wing interceptor: the fastest; its wings sweep back as speed builds.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/vg31.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-st44.js';

export default {
  id: 'vg31', name: 'VG-31 Longreach', short: 'Longreach', kind: 'Swing-wing interceptor', price: 10000, serial: 'VG 31-058',
  about: 'The fastest you can buy, once it gets there. Turns wide.',
  fly: { top: 1.22, thrust: 1.08, turn: 0.88, roll: 0.9, mass: 1.15, stall: 0.9, grip: 1.0 }, armour: 0.95, missiles: 56,
  special: 0.9, gun: 1, engines: 2, era: 'classic',
  spec: standIn.spec,
};
