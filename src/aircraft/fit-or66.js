// What the OR-66 Outrigger is fitted with, as plain numbers: the rows other aircraft have in the shared tables (see fit-hd90.js for what each is). Null: none yet.
// Four legs: a wheel in a fork under each hull's prow, folding forward, and a fat one behind the middle of each, folding back along the trunk. The bomb hangs clear between them.
const gear = { sit: 1.72, nose: { x: 2.35, z: -4.9, r: 0.25, w: 0.17, fork: true, tube: 0.07 }, main: { x: 2.36, z: 1.55, r: 0.37, w: 0.25, fork: true, tube: 0.085 },
  fold: { nose: [0.4, 0, 0, 88], main: [0.54, 0, 0, 88] } };
// One sheet of glass as wide as the letterbox itself, the horizon in the middle of it and widest, the radar on the left; a low lip, so that he sees both prows.
const cockpit = { age: 'glass', tint: [0.058, 0.066, 0.07], pz: 0.78, over: 0.03, lip: 14, sill: 0.1, stick: 'side', oneScreen: true,
  screens: { radar: [-0.33, -0.13, 0.02, 0.205], attitude: [-0.13, 0.13, 0.02, 0.205], status: [0.13, 0.33, 0.02, 0.205] }, dials: [['compass', 0, 0.305, 0.027]], glass: [13.5, -8, 11, 0.008] };
export default { gear, cockpit, hook: null, tank: null, plan: null, hurt: null };
