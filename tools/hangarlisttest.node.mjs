// The list of aircraft under a controller, in plain Node: the game's own menu navigation (`nearest` in
// src/padnav.js) walked over the Jets tab as it is laid out on a phone on its side and held upright. Rows that
// are scrolled out of the list still have a place on the page (under the buttons below, or over the tabs above),
// so this checks that the D-pad still goes down the list one row at a time, that the row it lands on is brought
// into view, and that the buttons under the list can be reached and left again.
// usage: node tools/hangarlisttest.node.mjs      (the same thing on the real page: tools/hangarpadtest.chrome.mjs)
import { nearest, inRows } from '../src/padnav.js';
import { SHOP } from '../src/airframes.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const UP = [0, -1], DOWN = [0, 1], LEFT = [-1, 0], RIGHT = [1, 0];

// The Jets tab as the page lays it out (index.html, zone: hangar): the sheet's inside box, the tabs across the top,
// the list down the left of the body, two buttons under it, Back at the bottom. `owned` says which buttons show.
// Round 5: "Look closer" stands out in the picture (`look`: bottom left on a phone on its side, top right on one held
// upright), and an owned aircraft has "Proving flight" under the list, beside "Fly this one".
function tab({ x, y, w, h, gap, listW, owned, look }) {
  const names = ['jets', 'paint', 'upgrades', 'loadout', 'record'], tw = w / names.length;
  const body = { top: y + 44 + gap, bottom: y + h - 44 - gap };
  const row2 = { y: body.bottom - 44, h: 44 }, view = { top: body.top, bottom: row2.y - gap };      // the list's window
  const rows = SHOP.map((a, i) => ({ id: a.id, y0: i * 48 }));                                        // 44 px and a 4 px gap
  const max = Math.max(0, rows.length * 48 - 4 - (view.bottom - view.top));
  const page = { scroll: 0, focus: 'tab:jets' };
  const boxes = () => [
    ...names.map((n, i) => ({ id: `tab:${n}`, x: x + i * tw, y, w: tw, h: 44 })),
    ...rows.map(r => ({ id: r.id, x, y: view.top + r.y0 - page.scroll, w: listW - 8, h: 44 })),
    ...(owned ? [{ id: 'prove', x, y: row2.y, w: w / 2 - 4, h: 44 }, { id: 'fly', x: x + w / 2 + 4, y: row2.y, w: w / 2 - 4, h: 44 }] : [{ id: 'try', x, y: row2.y, w: 88, h: 44 }, { id: 'buy', x: x + 96, y: row2.y, w: w - 96, h: 44 }]),
    // (round 12: "Take off" beside Back, with the aircraft flown on show)
    { id: 'back', x, y: y + h - 44, w: owned ? w / 2 - 4 : w, h: 44 }, ...(owned ? [{ id: 'off', x: x + w / 2 + 4, y: y + h - 44, w: w / 2 - 4, h: 44 }] : []),
    ...(look ? [{ id: 'look', ...look, w: 128, h: 44 }] : []),
  ];
  // one press of the D-pad: the ring moves as the game moves it, and a row is brought into view as the page does
  // it (scrollIntoView to the nearest edge, then padnav's own reveal, which keeps 10 px clear)
  page.press = way => {
    const b = boxes(), i = nearest(b, b.findIndex(q => q.id === page.focus), way[0], way[1]);
    if (i < 0) return page.focus;
    page.focus = b[i].id;
    const r = rows.find(q => q.id === page.focus);
    if (r) {
      let top = view.top + r.y0 - page.scroll;
      if (top < view.top) page.scroll -= view.top - top; else if (top + 44 > view.bottom) page.scroll += top + 44 - view.bottom;
      top = view.top + r.y0 - page.scroll;
      if (top < view.top + 10) page.scroll -= view.top + 10 - top; else if (top + 44 > view.bottom - 10) page.scroll += top + 44 - (view.bottom - 10);
      page.scroll = Math.min(max, Math.max(0, page.scroll));
    }
    return page.focus;
  };
  page.inView = () => { const r = rows.find(q => q.id === page.focus); if (!r) return true; const top = view.top + r.y0 - page.scroll; return top >= view.top - 0.5 && top + 44 <= view.bottom + 0.5; };
  page.seen = (view.bottom - view.top) / 48;
  return page;
}

const ids = SHOP.map(a => a.id);
for (const [name, box] of [['a phone on its side (844 x 390)', { x: 510, y: 24, w: 306, h: 340, gap: 8, listW: 96, look: { x: 16, y: 330 } }], ['a small phone on its side (667 x 375)', { x: 356, y: 24, w: 283, h: 325, gap: 8, listW: 96, look: { x: 16, y: 315 } }],
  ['a phone held upright (390 x 844)', { x: 28, y: 420, w: 334, h: 396, gap: 10, listW: 112, look: { x: 246, y: 14 } }]]) {
  for (const owned of [false, true]) {
    const p = tab({ ...box, owned }), under = owned ? 'prove' : 'try', what = `${name}, ${owned ? 'an owned aircraft' : 'one not owned'} on show`;
    const down = [], seenAll = [];
    for (let i = 0; i < ids.length; i++) { down.push(p.press(DOWN)); seenAll.push(p.inView()); }
    check(`${what}: down from the tabs goes through the nine rows in order, each brought into view`, down.join() === ids.join() && seenAll.every(Boolean), `${down.join()} (${p.seen.toFixed(1)} rows in view)`);
    check(`${what}: down from the last row reaches the button under the list`, p.press(DOWN) === under, p.focus);
    if (!owned) check(`${what}: right goes to Buy, left comes back to Try it`, p.press(RIGHT) === 'buy' && p.press(LEFT) === 'try');
    else check(`${what}: right goes to "Fly this one", left comes back to the proving flight`, p.press(RIGHT) === 'fly' && p.press(LEFT) === 'prove');
    check(`${what}: down again is Back, and up returns to the button`, p.press(DOWN) === 'back' && [under, 'buy', 'fly'].includes(p.press(UP)), p.focus);
    if (p.focus === 'buy' || p.focus === 'fly') p.press(LEFT);
    const first = p.press(UP);
    check(`${what}: up from the button lands on a row of the list, in view`, ids.includes(first) && p.inView(), first);
    const up = [first];
    for (let i = 0; i < 12 && p.focus !== ids[0]; i++) { up.push(p.press(UP)); if (!p.inView()) up.push('OUT OF VIEW'); }
    const want = ids.slice(0, ids.indexOf(first) + 1).reverse();
    check(`${what}: up goes back through the rows one at a time to the first`, up.join() === want.join(), up.join());
    check(`${what}: up from the first row is the tabs`, p.press(UP).startsWith('tab:'), p.focus);
    // from the middle of the list the buttons can be reached without walking to the bottom
    p.press(DOWN); p.press(DOWN); p.press(DOWN);
    const side = p.press(RIGHT);
    check(`${what}: right from a row leaves the list for a button or a tab`, !ids.includes(side), side);
    // "Look closer" can be reached, and left again, and never gets between the rows of the list
    const q = tab({ ...box, owned });
    q.press(DOWN);
    if (box.look.y > box.y + box.h / 2) {          // bottom left, beside the panel: along from Back, or from a row
      for (let i = 0; i < 12 && q.focus !== 'back'; i++) q.press(DOWN);
      check(`${what}: left from Back is "Look closer", and right from it comes back into the panel`, q.focus === 'back' && q.press(LEFT) === 'look' && q.press(RIGHT) !== 'look' && q.focus !== 'look', q.focus);
    } else {                                       // top right, over the panel: up from the tabs
      q.press(UP);
      const from = q.focus;
      check(`${what}: up from the tabs is "Look closer", and down from it comes back to the tabs`, from.startsWith('tab:') && q.press(UP) === 'look' && q.press(DOWN).startsWith('tab:'), `${from} ${q.focus}`);
    }
  }
}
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
