// One aircraft, one module: the VT-70 Wolfsbane, a prototype whose jet pipes steer it: the prize for sinking the
// Nightwharf (the medal `clear-nightwharf`, src/medals.js). It is not for sale.
// Its name and its character in numbers (airframes.js says what each number means; fly.mass, fly.stall, fly.grip are in
// docs/FEEL.md, fly.vector in docs/AIRCRAFT.md). Plain data, no 3D library, so the record and the tests read it in plain Node.
// Its shape is src/aircraft/vt70.js (docs/AIRCRAFT.md says who would choose it, and why).
//   prize   the id of the medal that gives it
//   price   Infinity: nothing can afford it, so no part of the game that has not heard of prizes can sell it
import standIn from './airframe-dl9.js';

export default {
  id: 'vt70', name: 'VT-70 Wolfsbane', short: 'Wolfsbane', kind: 'Vectored-thrust prototype', price: Infinity, prize: 'clear-nightwharf', serial: 'VT 70-001',
  about: 'Its jets steer it: slow it down and it turns on a coin.',
  fly: { top: 0.97, thrust: 0.96, turn: 1.08, roll: 1.05, mass: 0.92, stall: 0.62, grip: 0.55, vector: 1 }, armour: 0.78, missiles: 38,
  special: 0.75, gun: 1.15, engines: 2, era: 'modern',
  spec: standIn.spec,
};
