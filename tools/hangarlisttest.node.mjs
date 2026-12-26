// The showroom's rows of buttons under a controller, in plain Node: the game's own menu navigation (src/padnav.js) walked over the
// looks, the parts and the Record tab's groups as they are laid out on a phone on its side and held upright.
// (The strip of aircraft on the Jets tab, round 15, is walked by the real hangar in tools/hangarbuytest.node.mjs.)
// usage: node tools/hangarlisttest.node.mjs      (the same thing on the real page: tools/hangarpadtest.chrome.mjs)
import { nearest, inRows } from '../src/padnav.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const UP = [0, -1], DOWN = [0, 1], LEFT = [-1, 0], RIGHT = [1, 0];

// ---- round 6: the showroom's fixed looks and the Record tab's "By aircraft", under the same rule
{
  // everything the ring can get to from one button, by any presses of the D-pad
  const reach = (b, from) => { const seen = new Set([from]), todo = [from]; while (todo.length) { const id = todo.pop(), at = b.findIndex(q => q.id === id); for (const [dx, dy] of [UP, DOWN, LEFT, RIGHT]) { const i = nearest(b, at, dx, dy); if (i >= 0 && !seen.has(b[i].id)) { seen.add(b[i].id); todo.push(b[i].id); } } } return seen; };
  const step = (b, from, way) => { const i = nearest(b, b.findIndex(q => q.id === from), way[0], way[1]); return i < 0 ? from : b[i].id; };
  const block = b => i => b[i].id !== 'look', rowWay = dy => (b, from) => { const f = b.findIndex(q => q.id === from), i = inRows(b, f, dy, block(b)); return i < 0 ? from : b[i].id; }, down = rowWay(1), up = rowWay(-1);
  const names = ['nose', 'cockpit', 'tail', 'above', 'wheels', 'move'];      // (round 7: a fifth look, and "Move" at the end of the row)
  for (const [name, W, H, look] of [['a phone on its side (844 x 390)', 844, 390, { x: 16, y: 330 }], ['a small phone on its side (667 x 375)', 667, 375, { x: 16, y: 315 }], ['a phone held upright (390 x 844)', 390, 844, { x: 184, y: 14 }]]) {
    // looking closer the panel is out of the page: the way back, and the row of looks bottom right (index.html
    // #hg-looks: 50 px or more each, 4 px apart; centred along the bottom on a phone held upright)
    const tall = H > W, total = names.length * 56 + (names.length - 1) * 4, x0 = tall ? (W - total) / 2 : W - 16 - total;
    const b = [{ id: 'look', x: look.x, y: look.y, w: 190, h: 44 }, ...names.map((n, i) => ({ id: n, x: x0 + i * 60, y: H - 16 - 44, w: 56, h: 44 }))];
    check(`${name}, looking closer: the row of six is on the page and clear of the way back`, x0 >= 0 && (tall || x0 > look.x + 190), `row from ${x0}`);
    const first = step(b, 'look', tall ? DOWN : RIGHT);
    check(`${name}, looking closer: one press from the way back is on the row, and all six can be reached`, names.includes(first) && names.every(n => reach(b, 'look').has(n)), `first ${first}; ${[...reach(b, 'look')].join()}`);
    check(`${name}, looking closer: every look leads back to the way back`, names.every(n => reach(b, n).has('look')));
    const along = names.slice(0, -1).map(n => step(b, n, RIGHT));
    check(`${name}, looking closer: right goes along the looks in their order, to "Move" at the end`, along.join() === 'cockpit,tail,above,wheels,move', along.join());
    // (round 13: "Parts" brings out a second row over the looks, up to nine buttons as wide as their words, ending where the looks end; held upright it wraps to two rows)
    const wide = [['hood', 66], ['gear', 52], ['bay', 50], ['flap', 62], ['brake', 63], ['sweep', 64], ['stick', 60], ['burner', 72], ['rails', 78]], rows = [[]];
    const long = r => r.reduce((a, w) => a + w[1] + 4, -4), room = W - 32, foot = tall ? 2 : 1;
    for (const w of wide) { if (long([...rows.at(-1), w]) > room) rows.push([]); rows.at(-1).push(w); }
    rows.forEach((r, k) => { let x = tall ? (W - long(r)) / 2 : W - 16 - long(r); for (const [id, w] of r) { b.push({ id, x, y: H - 16 - 44 - (rows.length - k) * (44 + (k === rows.length - 1 ? 6 : 5)), w, h: 44 }); x += w + 4; } });
    const works = wide.map(w => w[0]), all = [...names, ...works];
    check(`${name}, the parts row out: ${foot === rows.length ? foot : rows.length} row(s), all on the page`, rows.length === foot && b.every(q => q.x >= 0 && q.x + q.w <= W), JSON.stringify(rows.map(long)));
    check(`${name}, the parts row out: up from "Parts" is on it, every button can be reached from the way back, and leads there`, works.includes(step(b, 'move', UP)) && all.every(n => reach(b, 'look').has(n) && reach(b, n).has('look')), `${step(b, 'move', UP)}; ${[...reach(b, 'look')].join()}`);
    const run = rows.at(-1).map(w => w[0]);
    check(`${name}, the parts row out: right goes along it in order, and down from every one of them is a look (the block is data-rows)`, run.slice(0, -1).every((n, i) => step(b, n, RIGHT) === run[i + 1]) && run.every(n => names.includes(down(b, n))) && works.every(n => down(b, n) !== n) && names.every(n => works.includes(up(b, n))), run.map(n => down(b, n)).join());
  }
  // (the Record tab, its groups and its foot are walked on the real markup by hangarbuytest.node.mjs)
}
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
