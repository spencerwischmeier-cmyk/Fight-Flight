// One aircraft, one module: the CJ-3 Pennant, a swept-wing jet from an earlier age (its air intake is in the nose): cheap, simple, honest handling.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/cj3.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-dl9.js';

export default {
  id: 'cj3', name: 'CJ-3 Pennant', short: 'Pennant', kind: 'Early swept-wing jet', price: 3000, serial: 'CJ 3-077',
  about: 'A swept-wing jet from an earlier age. Cheap, simple, honest. Guns first.',
  fly: { top: 0.85, thrust: 0.82, turn: 1.02, roll: 1.0, mass: 0.9, stall: 0.9, grip: 0.95 }, armour: 0.9, missiles: 36,
  special: 0.7, gun: 1.2, engines: 1,
  spec: standIn.spec,
};
