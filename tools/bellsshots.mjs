// The pictures of missions 47 and 50, as steps: played on the real page by tools/bellsreal.chrome.mjs (the form: tools/sandsshots.mjs, which has the words `begin`, `until`, `pass`, `pic`, `cam`, `js`, `pilot`).
import { ROUND } from './sandsshots.mjs';
const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 60, 'it begins'], air = 'J?.gliders.some(g => g.on && g.state === "air")', G0 = 'J.gliders.find(g => g.on && g.state === "air")';
const off = (o, x, y, z, up = 0, fov = 45) => `[[${o}.x + ${x}, ${o}.y + ${y}, ${o}.z + ${z}], [${o}.x, ${o}.y + ${up}, ${o}.z], ${fov}]`;
export const SHOTS = [
  // Nine Bells: the line and the monastery; a glider and its shadow; from his seat; the posts and his lamp; the tugs; the ninth bell
  { begin: ['nine-bells', null] }, { until: flying }, { pilot: true }, { pass: 4 }, { pic: '47-first', k: 20 }, { pass: 8 }, { pic: '47-line', k: 20 }, { cam: '[[32768 - 9350, 1830, 32768 - 1650], [32768 - 9800, 1890, 32768 - 2400], 50]' }, { pic: '47-monastery', k: 20 }, { cam: '(() => { const a = J.on(J.L.s - 820), b = J.on(J.L.s - 300); return [[a.x, a.y + 90, a.z + 190], [b.x, b.y + 10, b.z], 55]; })()' }, { pic: '47-walkers', k: 20 }, { cam: null },
  { until: [air, 60, 'a glider'] }, { pass: 5 }, { js: 'window.__g = J.gliders.find(g => g.on && g.state === "air")' }, { cam: off('__g.pos', 90, 60, 150, -30, 55) }, { pic: '47-glider', k: 20 }, { cam: off('__g.pos', 40, 14, 46, 0, 42) }, { pic: '47-close', k: 6 }, { cam: null }, { until: ['J?.gliders.some(g => g.on && g.state === "air" && !g.r.hid && g.pos.distanceTo(G.flight.pos) < 700)', 60, 'one before him'] }, { pic: '47-his', k: 8 }, { pilot: false },
  { begin: ['nine-bells', 2] }, { until: flying }, { pilot: true }, { until: ['J?.lit > 1', 60, 'two posts'] }, { pic: '47-lamp', k: 6 }, { js: 'window.__g = { pos: J.posts[1] }' }, { cam: off('__g.pos', 60, 26, 80, 10, 48) }, { pic: '47-post', k: 20 }, { cam: null }, { pilot: false },
  { begin: ['nine-bells', 3] }, { until: flying }, { pilot: true }, { until: ['J?.tugs[0] && J.tugs[0].e.pos.distanceTo(G.flight.pos) < 3500', 60, 'the tug'] }, { pic: '47-tug', k: 8 }, { js: 'window.__g = J.tugs[0].e' }, { cam: off('__g.pos', 130, 60, 210, -10, 55) }, { pic: '47-tow', k: 10 }, { cam: null }, { pilot: false },
  { begin: ['nine-bells', 4] }, { until: flying }, { pass: 4 }, { pic: '47-ninth', k: 30 },
  // each whole, as he sees it, a picture every fifteen seconds
  { begin: ['nine-bells', null] }, { until: flying }, { pilot: true }, ...Array.from({ length: 26 }, (_, i) => [{ pass: i ? 14 : 3 }, { pic: `w47-${String(i + 1).padStart(2, '0')}`, k: 6 }]).flat(), { pilot: false },
  { begin: ['the-stairkeeper', null] }, { until: flying }, { pilot: true }, ...Array.from({ length: 30 }, (_, i) => [{ pass: i ? 13 : 3 }, { pic: `w50-${String(i + 1).padStart(2, '0')}`, k: 6 }]).flat(), { pilot: false },
];
export const SKIES = { 'nine-bells': 'lantern', 'the-stairkeeper': 'redsnow', 'above-the-weather': 'firstlight', 'the-timetable': 'clear', 'thin-air': 'thin', 'the-bore': 'sleet', 'three-steps': 'lakemist', 'the-flood': 'cloudburst', 'the-ropeway': 'haze', 'last-train-down': 'blizzard' };
// by what the names of their pictures begin with: ONLY=47 (its seven moments), w47 (whole)
export function chosen(only) {
  if (!only) only = '47'; const want = only.split(','), out = []; let part = []; const flush = () => { if (part.some(x => x.pic && want.some(w => x.pic.startsWith(w)))) out.push(...part); part = []; };
  for (const x of SHOTS) { if (x.begin) flush(); part.push(x); } flush(); return out;
}
void ROUND;
