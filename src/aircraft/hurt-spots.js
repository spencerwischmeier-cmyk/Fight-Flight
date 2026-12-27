// Where the player's own aircraft is torn when it has been hit: the same places every time, for each shape. Made by
// tools/hurtspots.mjs (change the plan there and run it again). src/aircraft/hurt.js cuts the holes, LOOK's soot goes round them.
//   at, n   the place on the skin and the way the skin faces there, in the aircraft's own metres with nothing turned
//   r       how wide the hole is, from its middle; stage 1 to 3: how badly hit the aircraft is when it comes
//   kind    through, hole, panel, bite, petal, tip, door (see hurt.js); on: the moving piece it is on (none: the fixed skin)
export const HURT_SPOTS = {
  fs17: [
    {at: [3.11, 0.108, 2.253], n: [0.022, 1, 0.009], r: 0.3, stage: 1, kind: 'through'},
    {at: [-0.6, 0.792, 3.2], n: [0.083, 0.995, -0.064], r: 0.26, stage: 1, kind: 'hole'},
    {at: [0.45, 0.725, 0.6], n: [0.43, 0.902, 0.041], r: 0.42, stage: 2, kind: 'panel'},
    {at: [-4.733, 0.031, 2.776], n: [-0.055, 0.997, 0.049], r: 0.5, stage: 2, kind: 'bite', on: 'flaperonL'},
    {at: [1.009, 0.465, 8.98], n: [0.71, 0.656, 0.257], r: 0.3, stage: 2, kind: 'petal', on: 'nozzles', pipe: [0.74, 0, 9.1]},
    {at: [-0.016, 3.39, 8.2], n: [-0.999, 0.042, 0.02], r: 0.45, stage: 3, kind: 'tip', long: 1.72},
    {at: [-3.016, 0.11, 2.242], n: [-0.022, 1, 0.009], r: 0.56, stage: 3, kind: 'through'},
    {at: [-0.7, -0.76, 6], n: [-0.186, -0.98, 0.072], r: 0.46, stage: 3, kind: 'door'},
  ],
};
