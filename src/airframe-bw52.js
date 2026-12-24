// One aircraft, one module: the BW-52 Broadleaf, a flying-wing striker with no tail: carries the most, turns wide.
// Its name, its price and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall
// and fly.grip are in docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/bw52.js (docs/AIRCRAFT.md); `spec` below is only a stand-in for code that still builds
// a shape from measurements, and goes when nothing needs it.
import standIn from './airframe-st44.js';

export default {
  id: 'bw52', name: 'BW-52 Broadleaf', short: 'Broadleaf', kind: 'Flying-wing striker', price: 12000, serial: 'BW 52-006',
  about: 'A flying wing. Carries the most, turns the widest.',
  fly: { top: 0.92, thrust: 0.9, turn: 0.8, roll: 0.78, mass: 1.28, stall: 0.95, grip: 1.2 }, armour: 1.15, missiles: 96,
  special: 1.65, gun: 0.9, engines: 2, era: 'modern',      // (1.65, not 1.5: in whole salvos that is 28 / 10 / 60 rounds, clear of the Ironbark's 24 / 8 / 48)
  spec: standIn.spec,
};
