// Prints the options for the model viewer that go with src/aircraft/flow-show.js:
//   modelshot.mjs <worktree> src/aircraft/flow-show.js:whole shots/x.png "$(node tools/flowviews.mjs front)"
//   ... front | rear | join | under [id,id,...] [look] [compare spec]   (rear: the stick pulled back and over)
const NINE = ['sf26', 'vg31', 'bw52', 'tb12', 'dl9', 'st44', 'fs17', 'aj8', 'cj3'];
const LONG = { sf26: 20, vg31: 20, bw52: 14, tb12: 12, dl9: 17, st44: 21, fs17: 19, aj8: 18, cj3: 17 };
const [, , what = 'front', list = '', look = 'clay', compare = ''] = process.argv, ids = list && list !== 'all' ? list.split(',') : NINE, views = [];
ids.forEach((id, i) => {
  const z = -60 * i, k = (LONG[id] ?? 18) / 18;
  const v = (n, from, at, fov) => views.push({ name: `${id} ${n}`, from: [from[0] * k, from[1] * k, from[2] * k + z], at: [at[0] * k, at[1] * k, at[2] * k + z], fov });
  if (what === 'front') v('front quarter', [-13, 6, -19], [0, -0.2, -0.6], 34);
  else if (what === 'rear') v('stick back and right', [-12, 7, 19], [0, 0, 1.2], 34);
  else if (what === 'join') v('wing root', [-9, 5, -8], [-1.2, 0, 0], 30);
  else v('intake', [-7, -2.4, -13], [-0.6, -0.4, -2.2], 17);
});
const input = what === 'rear' ? { pitch: 1, roll: 1, thrust: 1 } : {};
const o = { views, args: [ids, input], w: ids.length > 4 ? 520 : 760, h: ids.length > 4 ? 340 : 500, cols: ids.length > 4 ? 3 : 2, sky: 'noon', look };
if (compare) { o.compare = compare; o.cols = Math.min(6, ids.length); }
console.log(JSON.stringify(o));
