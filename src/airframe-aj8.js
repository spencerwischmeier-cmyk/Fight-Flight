// One aircraft, one module: the AJ-8 Ironbark, a straight-wing attack jet: slow, the toughest, the best against ships and ground targets.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/aj8.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-st44.js';

export default {
  id: 'aj8', name: 'AJ-8 Ironbark', short: 'Ironbark', kind: 'Straight-wing attack jet', price: 8000, serial: 'AJ 8-142',
  about: 'Straight wings, big gun, thick armour. Slow, and made for ships and ground targets.',
  fly: { top: 0.78, thrust: 0.85, turn: 0.95, roll: 0.85, mass: 1.25, stall: 0.78, grip: 1.1 }, armour: 1.5, missiles: 72,
  special: 1.4, gun: 1.6, engines: 2,
  spec: standIn.spec,
};
