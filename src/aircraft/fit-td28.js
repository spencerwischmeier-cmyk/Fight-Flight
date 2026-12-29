// What the TD-28 Thistledown is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is).
export default {
  // a light fork under the seat; the mains out of the trunks' lower corners, beside the weapon bay, clear of the seeds' keels
  gear: { sit: 1.7, seg: 26, every: 0.75, nose: { z: -5.0, r: 0.25, w: 0.16, fork: true }, main: { x: 1.5, from: 1.12, z: 1.55, r: 0.34, w: 0.22 }, fold: { nose: [0.4, 0, 0, 88], main: [0.54, 195, 0, 88] } },
  // the leader's seat: the picture of all three in the middle and tallest, a narrow screen either side of it for each seed
  cockpit: { age: 'glass', tint: [0.082, 0.08, 0.075], pz: 0.76, over: 0.035, lip: 14, sill: 0.095, stick: 'side',
    screens: { attitude: [-0.292, -0.142, 0.03, 0.19], radar: [-0.105, 0.105, 0.012, 0.222], status: [0.142, 0.292, 0.03, 0.19] },
    dials: [['compass', 0, 0.3, 0.03]], glass: [13.6, -7.5, 11.2, 0.008] },
  want: [['radar', 'attitude', 'status'], 1, true],          // (what cockpitstest expects to find in it)
  hook: { z: 4.55, len: 1.6 },
  tank: null,          // (nothing hangs where the seeds swing out)
  plan: null, hurt: null,
  finless: true,          // (its fins stand on the seeds and go with the wings: tools/acewrecktest)
  metal: [0.8, 0.12],
  // warm grey ceramic on the mother; the seeds in bare graphite with the seam and their fins' tops in coral, so that one sees at once what can leave
  coat: { about: 'Warm ceramic grey, and two seeds in graphite with a coral seam.', swatch: ['#a39f97', '#3b3e42', '#c0563f'], base: '#a39f97', under: '#aeaba3', fin: '#3a3d41', surround: '#25272a', tone: 'soft', line: 'rgba(44,42,40,0.55)', rough: 1.12, metal: 0.24, shine: 0.92, other: [0.5, 0.12],
    inks: ['52,50,48', '66,64,62', 0.78], touch: false,
    shapes: [{ on: 'top bottom', col: '#3b3e42', pts: [[4.33, -1.2], [7.4, -1.2], [7.4, 5.9], [4.18, 5.9], [4.18, 4.8], [4.33, 4.8]] }, { on: 'top bottom', col: '#3b3e42', pts: [[4.18, -1.2], [4.34, -1.2], [4.34, 1.72], [4.18, 1.72]] }, { on: 'top bottom', col: '#b8543f', pts: [[4.215, 1.7], [4.335, 1.7], [4.335, 4.8], [4.215, 4.8]] }],
    layers: [{ kind: 'fade', col: '#bdb8ac', a: 0.26, seed: 28, on: 'top' }, { kind: 'panels', m: 0.9, cols: ['#ada99f', '#97938b', '#a8a49d'], n: 10, seed: 41, a: 0.6 }, { kind: 'tips', m: 0.6, col: '#b8543f', w: 0.24, on: 'fin' }, { kind: 'nose', m: 0.5, col: '#8b8780', to: 0.8, on: 'top bottom' }] },
};
