// What the OR-66 Outrigger is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// Four legs: a wheel in a fork under each hull's prow, folding forward, and a fat one behind the middle of each, folding back along the trunk. The bomb hangs clear between them.
const gear = { sit: 1.72, seg: 20, every: 0.85, nose: { x: 2.35, z: -4.9, r: 0.25, w: 0.17, fork: true, tube: 0.07 }, main: { x: 2.36, z: 1.5, r: 0.41, w: 0.29, fork: true, tube: 0.085 },
  fold: { nose: [0.26, 0, 0, 88], main: [0.54, 0, 0, 88] } };
// One sheet of glass as wide as the letterbox itself, the horizon in the middle of it and widest, the radar on the left; a low lip, so that he sees both prows.
const cockpit = { age: 'glass', tint: [0.058, 0.066, 0.07], pz: 0.78, over: 0.03, lip: 14, sill: 0.1, stick: 'side', oneScreen: true,
  screens: { radar: [-0.33, -0.13, 0.02, 0.205], attitude: [-0.13, 0.13, 0.02, 0.205], status: [0.13, 0.33, 0.02, 0.205] }, dials: [['compass', 0, 0.305, 0.027]], glass: [13.5, -8, 11, 0.008] };
// A hook under each hull: one wire, two claws.
const hook = { x: 2.35, z: 3.75, len: 1.75 };
// Storm grey over a pale belly, the arch in bare metal, the prows a dark band: a ship breaker's coat, scrubbed by salt.
const coat = { about: 'Storm grey over foam, the arch left bare. Salt does the rest.', swatch: ['#5f6a72', '#98a1a5', '#c39a35'], base: '#646f77', under: '#a3abad', surround: '#24282c',
  light: 'rgba(255,255,255,0.075)', dark: 'rgba(0,0,0,0.09)', darker: 'rgba(0,0,0,0.24)', rough: 1.2, metal: 0.35, shine: 0.85, other: [0.5, 0.1], dirt: { salt: 0.22 },
  inks: ['205,211,213', '52,60,66', 0.76], touch: '195,154,53',
  layers: [{ kind: 'patches', col: '#515c65', big: 3.6, long: 1.9, cut: 0.52, soft: 0.09, seed: 41, a: 0.7 }, { kind: 'fade', col: '#8f9ba1', a: 0.36, seed: 11 }, { kind: 'panels', m: 0.8, cols: ['#6e7a82', '#59646c'], n: 8, seed: 7, a: 0.65, on: 'top fin bottom' }, { kind: 'lead', m: 0.9, col: '#8c9498', w: 0.09 }] };
export default { gear, cockpit, hook, coat, metal: [0.75, 0.5], tank: null, plan: null, hurt: null };
