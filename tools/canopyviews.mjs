// Prints the options for the model viewer that go with src/aircraft/canopy-show.js:
//   modelshot.mjs <worktree> src/aircraft/canopy-show.js:nose shots/x.png "$(node tools/canopyviews.mjs nose)"
//   ... nose [id,id,...] [sky]      four close views of each aircraft's canopy: side, above, front quarter, behind
//   ... tails [id,id,...] [thrust]  two of its pipes: from behind, and from behind to one side
const NINE = ['sf26', 'vg31', 'bw52', 'tb12', 'dl9', 'st44', 'fs17', 'aj8', 'cj3'];
const [, , what = 'nose', list = '', extra = ''] = process.argv, ids = list ? list.split(',') : NINE, views = [];
ids.forEach((id, i) => {
  const z = -40 * i, v = (n, from, at, fov) => views.push({ name: `${id} ${n}`, from: [from[0], from[1], from[2] + z], at: [at[0], at[1], at[2] + z], fov });
  if (what === 'nose') {
    v('side', [-15, 1.2, 0], [0, -0.15, 0.1], 13.5); v('above', [0.01, 15, 0.2], [0, 0, 0.1], 13.5);
    v('front quarter', [-7, 3, -10], [0, -0.1, 0], 15); v('behind', [6, 3.5, 10], [0, -0.1, 0.3], 15);
  } else { v('from behind', [0.5, 0.4, 7], [0, 0, 0], 17); v('quarter', [4, 1.6, 5], [0, 0, -0.4], 20); }
});
const o = { views, args: [ids, what === 'nose' ? {} : { thrust: +(extra || 0) }], w: what === 'nose' ? 480 : 440, h: 290, cols: 4, sky: what === 'nose' && extra ? extra : 'noon' };
console.log(JSON.stringify(o));
