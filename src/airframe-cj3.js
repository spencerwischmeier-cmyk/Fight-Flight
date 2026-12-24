// One aircraft, one module: the CJ-3 Pennant, a swept-wing jet from an earlier age (its air intake is in the nose): cheap, simple, honest handling.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/cj3.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-dl9.js';

export default {
  id: 'cj3', name: 'CJ-3 Pennant', short: 'Pennant', kind: 'Early swept-wing jet', price: 2500, serial: 'CJ 3-077',
  about: 'From an earlier age: cheap, simple, honest. A good gun.',
  fly: { top: 0.85, thrust: 0.82, turn: 1.02, roll: 1.0, mass: 0.9, stall: 0.9, grip: 0.95 }, armour: 0.9, missiles: 36,
  special: 0.7, gun: 1.25, engines: 1, era: 'early',      // (gun 1.25: a fighter falls to 8 rounds, not the first jet's 10)
  spec: standIn.spec,
};
