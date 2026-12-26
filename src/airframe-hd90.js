// One aircraft, one module: the HD-90 Stormglass, a dart that rides its own shock wave: the fastest of all. Won with the medal 'rival-all' (src/medals.js), never bought.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md). Plain data, no 3D library, so the record and the tests read it in plain Node. Its shape is src/aircraft/hd90.js,
// its wheels, seat, hook, tanks and scars are src/aircraft/fit-hd90.js (docs/AIRCRAFT.md, "The second ten").
import standIn from './airframe-dl9.js';

export default {
  id: 'hd90', name: 'HD-90 Stormglass', short: 'Stormglass', kind: 'Hypersonic dart', price: Infinity, prize: 'rival-all', serial: 'HD 90-001',
  about: 'Nothing else is this fast. Think about your turns early.',
  fly: { top: 1.34, thrust: 1.2, turn: 0.76, roll: 0.8, mass: 1.12, stall: 1.3, grip: 1.12 }, armour: 0.8, missiles: 40,
  special: 0.9, gun: 0.9, engines: 2, era: 'modern',
  spec: standIn.spec,
};
