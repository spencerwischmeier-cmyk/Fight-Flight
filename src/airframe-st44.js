// One aircraft, one module: the ST-44 Bulwark, a big twin-engine striker: two crew one behind the other under one
// long canopy, a low wing, and twin fins standing as end plates on the tips of a wide tailplane (src/aircraft/st44.js
// builds it; `spec` below is the older stand-in the shared paint sheet was laid out from).
// Everything that is this jet's own is here: its name and price, its character in numbers (see airframes.js for
// what each means), and `spec`, the measurements its shape is built from (airframe-shape.js says what each part is,
// and the limits of the shared paint sheet). It is listed once, in AIRFRAMES in airframes.js. Plain data: no 3D
// library in here, so the record and the tests read it in plain Node.
const DEG = Math.PI / 180;

export default {
  id: 'st44', name: 'ST-44 Bulwark', short: 'Bulwark', kind: 'Heavy striker', price: 8500, serial: 'ST 44-031',
  about: 'Two seats. Fast in a straight line and tough. Turns wide.',
  fly: { top: 1.1, thrust: 0.95, turn: 0.86, roll: 0.8, mass: 1.25, stall: 1.1, grip: 1.1 }, armour: 1.3, missiles: 84,
  special: 1.25, gun: 1, engines: 2, era: 'classic',
  spec: {
    tailZ: 9.0,
    keys: [
      [-3.2, 1.66, 0.70, -0.94, 0.02, 2.2, 1.10],
      [-1.6, 2.26, 0.76, -1.02, 0.04, 2.9, 1.20],
      [0.5, 2.58, 0.78, -1.06, 0.05, 3.2, 1.25],
      [3.0, 2.64, 0.74, -1.04, 0.05, 3.2, 1.25],
      [5.5, 2.6, 0.66, -0.96, 0.05, 3.0, 1.25],
      [7.6, 2.46, 0.54, -0.82, 0.04, 2.8, 1.25],
      [9.0, 2.26, 0.42, -0.64, 0.03, 2.8, 1.25],
    ],
    humps: [
      { h: 0.26, w: 0.55, x: 0, z0: -4.6, z1: -2.7, end: [-1.0, 2.6] },
      { h: 0.42, w: 0.7, x: 1.5, z0: 0.2, z1: 4.2 },
    ],
    wing: { y0: 0.06, tilt: -1 * DEG, thick: [0.04, 0.026],
      st: [[1.7, -2.4, 4.7], [2.4, -1.9, 4.6], [3.4, -1.18, 4.45], [4.4, -0.47, 4.3], [5.4, 0.25, 3.9], [6.4, 0.96, 3.5], [7.0, 1.39, 3.26], [7.15, 1.75, 3.05]] },
    stab: { y: 0.03, pivot: [2.3, 0.03, 8.7], pitch: 1, roll: 1,
      st: [[2.3, 6.3, 9.9], [3.4, 7.17, 9.9], [4.5, 8.03, 9.9], [5.6, 8.9, 9.9]] },
    fins: [{ x: 1.55, y: 0.6, cant: 5 * DEG, st: [[-0.25, 4.4, 8.6], [0, 4.4, 8.6], [1.0, 5.27, 8.73], [2.0, 6.13, 8.87], [2.7, 6.74, 8.96], [3.0, 7.0, 9.0]] }],
    intakes: [{ x: 1.3, y: -0.52, hw: 0.55, hh: 0.4, lean: 0.04, rake: [0.8, 0.5], z0: -3.4, z1: -0.5 }],
    booms: [{ x: 2.3, y: 0.03, r: [0.36, 0.2], z: [7.0, 7.8, 8.8, 9.6, 10.05] }],
    pipes: { xs: [1.5, -1.5], y: 0.02, z: 8.7, r: 0.72 },
    wingtip: [7.05, 0.14, 2.5],
    paint: {
      WING: [[2.4, -1.9], [7.15, 1.5], [7.15, 3.2], [4.4, 4.3], [2.4, 4.6]], wingIn: [[1.6, -2.7], [1.6, 4.4]],
      STAB: [[2.3, 6.3], [5.6, 8.9], [5.6, 9.9], [2.3, 9.9]], stabHinge: [[2.3, 8.3], [5.65, 9.5]],
      TAIL: [[4.4, 0], [7.0, 3.0], [9.0, 3.0], [8.6, 0]], tailIn: [[3.7, -0.4], [8.8, -0.4]],
      soot: [[1.5, 9.0], [-1.5, 9.0]], mark: { x: 5.3, z: 2.1, tx: 5.3, tz: 2.2 },
      finMark: { x: 7.1, y: 1.3, sx: 7.0, sy: 0.62, rx: 7.9, ry: 2.25 },
    },
  },
};
