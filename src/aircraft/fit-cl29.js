// What the CL-29 Celandine is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
export default {
  // a light fork under the seat, ahead of the two mouths; the mains out of the body's lower corners, splayed
  gear: { sit: 1.46, nose: { z: -4.1, r: 0.21, w: 0.13, fork: true, tube: 0.05 }, main: { x: 1.18, from: 0.62, z: 1.95, r: 0.26, w: 0.16, tube: 0.058 }, fold: { nose: [0.26, 0, 0, 88], main: [0.54, 345, 0, 88] } },
  // for a pilot who aims: the sight picture big in the middle, two small screens low beside it, hardly any coaming, a wide clear glass
  cockpit: { age: 'glass', tint: [0.062, 0.07, 0.082], pz: 0.72, over: 0.024, lip: 14, sill: 0.07, stick: 'side',
    screens: { attitude: [-0.092, 0.092, 0.024, 0.206], radar: [-0.225, -0.115, 0.024, 0.134], status: [0.115, 0.225, 0.024, 0.134] },
    dials: [['g', -0.17, 0.178, 0.028], ['compass', 0.17, 0.178, 0.028]], glass: [13.2, -7, 11, 0.007] },
  want: [['radar', 'attitude', 'status'], 2, true],          // (what cockpitstest expects to find in it)
  hook: { z: 1.95, len: 1.3 }, tank: null,
  plan: { wing1: [1, 0.27, 0.5], hole: [-0.5, 1.1], panel: [0.5, 0.2], edge: ['aileronL', 0.5], wing2: [-1, 0.55, 0.4], door: [-0.3, 2.4], petal: [0, 60], tip: ['tipL', 0.5] },
  hurt: [
    {at: [2.517, 0.291, -0.303], n: [-0.011, 0.999, 0.037], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.5, 0.585, 1.1], n: [-0.392, 0.92, 0.007], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.5, 0.593, 0.2], n: [0.377, 0.926, 0.008], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.2, 0.337, 0.966], n: [0, 1, 0.022], r: 0.5, stage: 2, kind: 'bite', on: 'aileronL'},
    {at: [0.229, 0.477, 4.36], n: [0.505, 0.83, 0.237], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0.08, 4.48]},
    {at: [-2.268, 0.774, 8.97], n: [0.751, 0.632, 0.193], r: 0.5, stage: 3, kind: 'bite', on: 'tipL'},
    {at: [-4.091, 0.345, 0.521], n: [0.133, 0.99, 0.049], r: 0.26, stage: 3, kind: 'through'},
    {at: [-0.3, -0.491, 2.4], n: [-0.217, -0.975, 0.035], r: 0.46, stage: 3, kind: 'door'},
  ],
};
