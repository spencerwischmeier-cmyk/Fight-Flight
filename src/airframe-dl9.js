// One aircraft, one module: the DL-9 Quickthorn, a small single-engine cranked delta: no foreplanes and no tailplane,
// a fin standing on each wingtip, and its one engine breathing through a scoop on its back (src/aircraft/dl9.js
// builds it; `spec` below is the older stand-in the shared paint sheet was laid out from).
// Everything that is this jet's own is here: its name and price, its character in numbers (see airframes.js for
// what each means), and `spec`, the measurements its shape is built from (airframe-shape.js says what each part is,
// and the limits of the shared paint sheet). It is listed once, in AIRFRAMES in airframes.js. Plain data: no 3D
// library in here, so the record and the tests read it in plain Node.
const DEG = Math.PI / 180;

export default {
  id: 'dl9', name: 'DL-9 Quickthorn', short: 'Quickthorn', kind: 'Light delta', price: 6000, serial: 'DL 9-204',
  about: 'Small tip-finned delta. Quick off the mark, turns sharp.',
  fly: { top: 0.96, thrust: 1.1, turn: 1.16, roll: 1.25, mass: 0.85, stall: 0.95, grip: 0.95 }, armour: 0.8, missiles: 44,
  special: 0.8, gun: 1, engines: 1, era: 'modern',
  spec: {
    tailZ: 8.6,
    keys: [
      [-3.2, 1.24, 0.66, -0.90, -0.02, 2.0, 0.95],
      [-1.6, 1.32, 0.70, -1.06, -0.02, 2.1, 0.85],
      [0.5, 1.36, 0.72, -1.36, -0.02, 2.1, 0.80],
      [3.0, 1.30, 0.70, -1.20, -0.02, 2.1, 0.75],
      [5.5, 1.12, 0.66, -0.90, -0.02, 2.0, 0.70],
      [7.4, 0.90, 0.62, -0.70, -0.02, 2.0, 0.60],
      [8.6, 0.72, 0.60, -0.62, -0.02, 2.0, 0.55],
    ],
    humps: [{ h: 0.24, w: 0.55, x: 0, z0: -4.6, z1: -2.7, end: [3.0, 7.6] }],
    wing: { y0: -0.05, tilt: 1.5 * DEG, thick: [0.034, 0.02],
      st: [[0.8, -1.95, 7.66], [1.2, -1.2, 7.6], [2.2, 0.63, 7.47], [3.2, 2.46, 7.33], [4.2, 4.29, 7.18], [5.0, 5.75, 7.05], [5.3, 6.3, 7.0], [5.42, 6.6, 6.92]] },
    stab: { y: 0.16, pivot: [1.1, 0.16, -2.55], pitch: -0.8, roll: 0,
      st: [[1.0, -3.5, -1.9], [1.6, -3.0, -1.84], [2.2, -2.56, -1.79], [2.75, -2.15, -1.75]] },
    fins: [{ mid: true, x: 0, y: 0.5, cant: 0, st: [[-0.25, 3.6, 8.3], [0, 3.6, 8.3], [1.0, 4.83, 8.37], [2.0, 6.07, 8.43], [2.7, 6.93, 8.48], [3.0, 7.3, 8.5]] }],
    intakes: [{ x: 0, y: -1.08, hw: 0.6, hh: 0.26, lean: 0, rake: [0, 0.9], z0: -3.5, z1: 0.4, end: 0.8, one: true }],
    booms: [],
    pipes: { xs: [0], y: -0.01, z: 8.3, r: 0.63 },
    wingtip: [5.3, -0.16, 6.7],
    paint: {
      WING: [[1.2, -1.2], [5.3, 6.3], [5.3, 7.0], [3.2, 7.33], [1.2, 7.6]], wingIn: [[0.8, -2.0], [0.8, 7.4]],
      STAB: [[1.0, -3.5], [2.75, -2.15], [2.75, -1.75], [1.0, -1.9]], stabHinge: [[1.0, -2.6], [2.8, -1.95]],
      TAIL: [[3.6, 0], [7.3, 3.0], [8.5, 3.0], [8.3, 0]], tailIn: [[3.0, -0.4], [8.4, -0.4]],
      soot: [[0, 8.6]], mark: { x: 3.5, z: 5.75, tx: 3.5, tz: 5.85 },
      finMark: { x: 6.95, y: 1.3, sx: 6.85, sy: 0.62, rx: 7.65, ry: 2.2 },
    },
  },
};
