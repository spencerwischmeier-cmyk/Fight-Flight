// "Needle's Eye", an extra mission after the campaign: up the gorge on Cleftmoor below its rim, under an arch, to the yard
// behind the waterfall, and out through the south arm with everything after him. Winning the last mission opens it.
// It is a low run (src/mission-low.js) with walls: the radars stand on the rim and look over the top of a jet that keeps down.
// Data only; the marks along the way are read off the gorge's own lines (src/gorge.js), so they stay in the middle of the water.
import { LINES } from './gorge.js';
import { LONGARMS } from './mission-longarms.js';
import { IRONWAKE } from './mission-ironwake.js';
import { HARDFROST } from './mission-hardfrost.js';
import { WHITEWATER } from './mission-white.js';

const [MAIN, FALLS, SOUTH] = LINES;
// Every so many points of a line as marks to fly by: { x, z, name, near } in metres from the middle of the island.
const way = (line, from, to, step, name) => { const out = []; for (let i = from; step > 0 ? i <= to : i >= to; i += step) out.push({ x: Math.round(line[i][0]), z: Math.round(line[i][1]), name, near: 340 }); return out; };
const at = (line, i, name) => ({ x: Math.round(line[i][0]), z: Math.round(line[i][1]), name });
const FORK = 40, TURN = 63;           // where along the main line the falls' arm and the south arm leave it

export const NEEDLE = {
  id: 'needles-eye', name: 'Needle\'s Eye', place: 'Cleftmoor', sky: 'overcast', kind: 'low run', extra: true,
  blurb: 'First, the yard that built the Nightwharf.',
  checkpoints: true,
  brief: ['m11Brief1', 'm11Brief2'],
  expect: 'Below the rim their radars look over the top of you. The guns on the ledges are awake. Ease off for the bends, and follow the marks.',
  suits: { by: 'turn', text: 'One that turns well does best here.' },
  lives: 4, par: 210, ranks: { S: 4300, A: 3500, B: 1800, easy: { S: 4700, A: 3500, B: 2700 }, hard: { S: 5000, A: 4200, B: 2300 } },
  worth: { radar: 200, gun: 200, missile: 200, fuel: 700, dock: 1400 },
  goal: { island: 'Cleftmoor', reach: 2600 },
  start: { at: { x: -10600, y: 130, z: 200, toward: { x: -4300, z: 160 } } },
  low: { chase: { n: 2, kind: 'fighter', distance: 6000, height: 1300, hold: 8, bearings: [150, -150], most: 2 } },
  gorge: true,          // shot down in there, he is put back in the middle of the water, pointing along it
  calls: { seen: 'm9Seen', high: 'm11High', win: 'm11Win' },
  phases: [
    {
      goal: 'Up the gorge', plan: 'Up the gorge, below the rim',
      objective: { type: 'reach', within: 600 },
      to: at(MAIN, FORK, 'The fork'),
      via: [{ ...at(MAIN, 0, 'The gorge'), near: 500 }, ...way(MAIN, 6, 18, 6, 'The gorge'), { ...at(MAIN, 23, 'The arch'), near: 260 }, ...way(MAIN, 29, 35, 6, 'The gorge')],
      // (what the fight puts there itself, where it can: src/hideout.js. Ours are for a fight without it, but for the one marked `with`)
      groups: [{ hideout: { after: 0, guns: 4, launchers: 2 }, soft: 0.6, sites: [
        { kind: 'gun', x: -2565, z: -263, hot: true, exact: true }, { kind: 'gun', x: -1796, z: -367, hot: true, exact: true }, { kind: 'gun', x: -1216, z: 254, hot: true, exact: true },      // on ledges, a hundred metres over the water
        { kind: 'gun', x: -434, z: -654, hot: true, exact: true }, { kind: 'gun', x: -928, z: -724, hot: true, exact: true },
        { kind: 'radar', x: -2700, z: -900, post: 'west' }, { kind: 'missile', x: -2300, z: 760, post: 'west' },       // on the rim, one post over each half of the way in
        { kind: 'radar', x: -1500, z: -1300, post: 'falls' }, { kind: 'missile', x: -200, z: -1150, post: 'falls' },
        { kind: 'fuel', x: -893, z: -1587, post: 'falls', exact: true }, { kind: 'fuel', x: -962, z: -1400, post: 'falls', exact: true },      // the yard's own fuel, on the ledges beside the falls
        { kind: 'gun', x: 1592, z: 1299, hot: true, exact: true, with: true },          // and one over the way out
      ] }],
      start: { toast: 'The gorge is ahead: go in low', say: 'm11In' },
      tips: [{ at: 8, toast: 'Follow the marks: they keep to the water' }, { at: 20, toast: 'Go under the arch, not over it' }],
      done: { toast: 'The fork: turn left for the falls', say: 'm11Falls' }, rest: 0,
    },
    {
      mood: 'boss',
      goal: 'Wreck the yard', plan: 'Wreck the yard under the waterfall',
      objective: { type: 'targets', kind: 'fuel', or: 'dock' },
      to: at(FALLS, 20, 'The falls'), via: way(FALLS, 4, 12, 4, 'The falls'),
      at: { x: -1462, y: 130, z: -86, toward: { x: -1118, z: 43 } },
      tips: [{ at: 2, toast: 'It\'s a dead end: pull up before the falls' }],
      done: { toast: 'It\'s burning. Out by the south arm', say: 'm11Out' }, rest: 0,
    },
    {
      goal: 'Get out by the south arm', plan: 'Out through the south arm',
      objective: { type: 'escape', beyond: 8200 },
      to: { x: 1440, z: 9000, name: 'Open water' },
      via: [...way(FALLS, 9, 3, -3, 'Back down'), ...way(MAIN, 45, 57, 6, 'The gorge'), { ...at(MAIN, TURN, 'South arm'), near: 420 }, ...way(SOUTH, 6, 10, 4, 'South arm'), { ...at(SOUTH, 14, 'The arch'), near: 260 }, ...way(SOUTH, 20, 38, 6, 'South arm')],
      at: { x: -774, y: 150, z: 225, toward: { x: -430, z: 424 } },
      wake: true,
      groups: [
        { n: 2, at: 1, bearing: 165, distance: 4200, height: 700, hold: 5, kind: 'fighter', say: 'e11After' },
        { n: 2, at: 9, bearing: -150, distance: 5200, height: 900, hold: 4, kind: 'fighter', route: 'gorge', toast: 'Two more behind you, down in the gorge' },
      ],
      start: { toast: 'They\'re all awake: go' },
      done: { toast: 'Clear of the island' },
    },
  ],
};
// The extras: missions that are not the campaign's (they are not counted in it), opened by the campaign's last win, in the order their story
// goes: the yard that built the Nightwharf, the boat that got away from it, the last ship, the station that guided them all. Each one's blurb says why it comes now.
export const EXTRAS = [NEEDLE, LONGARMS, IRONWAKE, HARDFROST, WHITEWATER];
