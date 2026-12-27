// What the GW-34 Riptide is fitted with, as plain numbers: the rows other aircraft have in the shared tables. Null: none yet.
//   gear     as a row of SETS in gear.js (`node tools/geartest.node.mjs gw34` prints the `fold` to write here)
//   cockpit  as a row of SPECS in cockpits.js
//   hook     as a row of HOOKS in hook.js        tank   as a row of TANKS in tanks.js (null: carries none)
//   plan     where it is to be torn when hit: as a row of PLAN in tools/hurtspots.mjs
//   hurt     as a row of HURT_SPOTS in hurt-spots.js (`node tools/hurtspots.mjs gw34` prints it)
export default {
  // short thick main legs under the knuckles of the bent wing, folding in to the deep belly; a tall two-wheeled nose leg
  gear: { sit: 2.24, nose: { z: -4.9, r: 0.26, w: 0.17, wheels: 2, tube: 0.085 }, main: { x: 2.2, from: 1.9, z: 1.35, r: 0.38, w: 0.27, tube: 0.1 }, seg: 24,
    fold: { nose: [0.4, 0, 0, 88], main: [0.26, 285, -12, 108] } },
  // a deck aircraft of the middle years: a round scope and one screen among big dials, stout frames, a centre stick
  cockpit: { age: 'older', tint: [0.082, 0.098, 0.104], pz: 0.75, over: 0.055, lip: 16.5, sill: 0.12, stick: 'centre', scope: true,
    screens: { radar: [-0.082, 0.082, 0.02, 0.184], status: [0.12, 0.25, 0.02, 0.15] },
    dials: [['speed', -0.265, 0.062, 0.046], ['attitude', -0.152, 0.066, 0.05], ['height', -0.265, 0.17, 0.045], ['compass', -0.152, 0.178, 0.042], ['g', 0.305, 0.05, 0.032], ['power', 0.29, 0.19, 0.034]],
    glass: [14.5, -8, 11, 0.02] },
  hook: { z: 4.95, len: 1.8 },
  tank: { x: 2.86, at: 0.36, long: 4.2 },
  plan: { wing1: [1, 0.35, 0.4], hole: [-0.7, 2.8], panel: [0.55, 0.6], edge: ['flapOutL', 0.5], wing2: [-1, 0.9, 0.5], door: [-0.6, 3.4], petal: [0, 60], tip: ['tailL', 0.72] },
  hurt: [
    {at: [2.695, -0.449, 0.556], n: [-0.133, 0.991, -0.018], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.7, 0.421, 2.8], n: [-0.771, 0.636, 0.024], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.55, 0.626, 0.6], n: [0.699, 0.715, 0.004], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-2.735, -0.549, 3.031], n: [0.186, 0.979, 0.086], r: 0.5, stage: 2, kind: 'bite', on: 'flapOutL'},
    {at: [0.306, 0.53, 7.46], n: [0.71, 0.639, 0.295], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0, 0, 7.58]},
    {at: [-1.186, 1.015, 7.087], n: [0.684, 0.726, 0.071], r: 0.5, stage: 3, kind: 'bite', on: 'tailL'},
    {at: [-5.28, -0.012, 2.105], n: [0.18, 0.984, 0.015], r: 0.56, stage: 3, kind: 'through', on: 'outerL'},          // (by hand: the tool does not know that the outer wing is a piece of its own)
    {at: [-0.6, -1.148, 3.4], n: [-0.605, -0.779, 0.164], r: 0.46, stage: 3, kind: 'door'},
  ],};
