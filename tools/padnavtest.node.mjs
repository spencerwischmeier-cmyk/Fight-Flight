// Checks how the controller's ring picks the next button (src/padnav.js), on boxes laid out like the real menus.
// Plain Node, no browser: node tools/padnavtest.node.mjs
import { nearest, straight } from '../src/padnav.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const RIGHT = [1, 0], LEFT = [-1, 0], UP = [0, -1], DOWN = [0, 1];
const box = (x, y, w, h) => ({ x, y, w, h });
// go from the named box in a direction, and say the name of the box the ring lands on (or null)
const go = (boxes, from, way) => { const names = Object.keys(boxes), i = nearest(Object.values(boxes), names.indexOf(from), way[0], way[1]); return i < 0 ? null : names[i]; };

// the title screen's buttons in one line, as on a phone on its side
const title = { campaign: box(150, 320, 120, 44), fly: box(282, 320, 168, 44), hangar: box(462, 320, 100, 44), install: box(574, 320, 130, 44) };
check('title: right of Fly is Hangar', go(title, 'fly', RIGHT) === 'hangar');
check('title: left of Fly is Campaign', go(title, 'fly', LEFT) === 'campaign');
check('title: nothing left of Campaign, nothing right of Install', go(title, 'campaign', LEFT) === null && go(title, 'install', RIGHT) === null);
check('title: nothing above or below a single line', go(title, 'fly', UP) === null && go(title, 'fly', DOWN) === null);
check('title: a step skips nothing', go(title, 'campaign', RIGHT) === 'fly' && go(title, 'install', LEFT) === 'hangar');

// the same four wrapped onto two lines, as on a phone held upright
const wrapped = { campaign: box(40, 600, 120, 50), fly: box(172, 600, 168, 50), hangar: box(70, 662, 100, 50), install: box(182, 662, 130, 50) };
check('upright: down from Campaign is Hangar, down from Fly is Install', go(wrapped, 'campaign', DOWN) === 'hangar' && go(wrapped, 'fly', DOWN) === 'install');
check('upright: up from Install is Fly', go(wrapped, 'install', UP) === 'fly');
check('upright: right of Fly is nothing (Install is below, not beside)', go(wrapped, 'fly', RIGHT) === null);

// the pause menu on its side: two columns of switches (each switch pushed to the right of its column), big buttons below
const pause = {
  best: box(180, 60, 100, 44), smooth: box(280, 60, 90, 44),
  standard: box(215, 110, 85, 44), expert: box(300, 110, 70, 44),
  enemyOn: box(270, 160, 50, 44), enemyOff: box(320, 160, 50, 44),
  musicOff: box(590, 60, 50, 44), quiet: box(640, 60, 65, 44), loud: box(705, 60, 60, 44),
  fxOn: box(665, 110, 50, 44), fxOff: box(715, 110, 50, 44),
  voiceOn: box(665, 160, 50, 44), voiceOff: box(715, 160, 50, 44),
  restart: box(50, 230, 230, 44), quit: box(290, 230, 230, 44), resume: box(530, 230, 235, 44),
};
check('pause: down the left column stays in the column', go(pause, 'best', DOWN) === 'standard' && go(pause, 'standard', DOWN) === 'enemyOn');
check('pause: along a switch', go(pause, 'best', RIGHT) === 'smooth' && go(pause, 'quiet', LEFT) === 'musicOff' && go(pause, 'quiet', RIGHT) === 'loud');
check('pause: across to the other column, same row', go(pause, 'smooth', RIGHT) === 'musicOff' && go(pause, 'musicOff', LEFT) === 'smooth' && go(pause, 'expert', RIGHT) === 'fxOn');
check('pause: down from the last switch reaches the big buttons', go(pause, 'voiceOff', DOWN) === 'resume' && go(pause, 'enemyOn', DOWN) === 'quit');
check('pause: up from Resume goes into the switches above it', go(pause, 'resume', UP) === 'voiceOn' || go(pause, 'resume', UP) === 'voiceOff', String(go(pause, 'resume', UP)));
check('pause: left of Resume is Main menu, then Restart', go(pause, 'resume', LEFT) === 'quit' && go(pause, 'quit', LEFT) === 'restart');
check('pause: nothing below the big buttons, nothing above the top row', go(pause, 'resume', DOWN) === null && go(pause, 'best', UP) === null && go(pause, 'loud', UP) === null);

// every button can be reached from every other (no dead corners), in each layout
for (const [name, boxes] of [['title', title], ['upright', wrapped], ['pause', pause]]) {
  const list = Object.values(boxes), seen = new Set([0]), todo = [0];
  while (todo.length) {
    const i = todo.pop();
    for (const [dx, dy] of [RIGHT, LEFT, UP, DOWN]) { const j = nearest(list, i, dx, dy); if (j >= 0 && !seen.has(j)) { seen.add(j); todo.push(j); } }
  }
  check(`${name}: the ring can reach every button`, seen.size === list.length, `${seen.size} of ${list.length}`);
}

// the main menu on its side: the ways in one column, the small buttons at the foot of the other side. Nothing stands straight above those, nor below Hangar: there the page's own word counts
for (const [w, col, y] of [[844, 312, 330], [667, 270, 316]]) {
  const menu = { first: box(16, 70, col, 62), campaign: box(16, 136, col, 50), rivals: box(16, 190, col, 50), fly: box(16, 244, col, 50), hangar: box(16, y - 6, col, 50), pilot: box(w - 330, y, 66, 44), help: box(w - 260, y, 100, 44), settings: box(w - 156, y, 82, 44) };
  const list = Object.values(menu), at = k => Object.keys(menu).indexOf(k), sure = (k, way) => straight(list, at(k), nearest(list, at(k), way[0], way[1]));
  check(`main menu ${w}: up from the small buttons and down from Hangar are the page's to name`, !sure('pilot', UP) && !sure('settings', UP) && !sure('hangar', DOWN));
  check(`main menu ${w}: down the column and back up it goes straight`, sure('fly', DOWN) && sure('hangar', UP) && sure('campaign', DOWN) && go(menu, 'fly', DOWN) === 'hangar');
  check(`main menu ${w}: right of Hangar is the first small button, left of that Hangar again`, go(menu, 'hangar', RIGHT) === 'pilot' && go(menu, 'pilot', LEFT) === 'hangar');
}

// odd cases must not throw or pick the box it started on
check('one button alone: nowhere to go', nearest([box(0, 0, 50, 50)], 0, 1, 0) === -1);
check('no such starting box: -1', nearest([box(0, 0, 50, 50)], 3, 1, 0) === -1 && nearest([], 0, 0, 1) === -1);
check('two boxes on the same spot: stays put', nearest([box(0, 0, 50, 50), box(0, 0, 50, 50)], 0, 1, 0) === -1);

console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
