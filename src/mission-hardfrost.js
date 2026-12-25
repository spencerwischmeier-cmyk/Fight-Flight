// "Hard Frost", the fourth of the extras: off the deck of the Morrow in the dark before dawn, low up the Long Sound at Hoarfell
// (src/north.js), the two domes of the station at Farwatch, a pair of aces waiting over the glacier, and home to the ship as it gets light.
// It is a low run (src/mission-low.js) with walls, as Needle's Eye is. The ship is `game.carrier`, the station the fight's
// (`combat.spawnStation`, src/hideout-station.js; it speaks for itself from the second part on), the pair the fight's (`combat.spawnPair`): each has a stand-in here, so the mission
// can be flown without any of them. Below the data are the few sums of it. No page in it: it runs in Node.
import { SOUND } from './north.js';

const way = (from, to, step, name, near = 420) => { const out = []; for (let i = from; i <= to; i += step) out.push({ x: Math.round(SOUND[i][0]), z: Math.round(SOUND[i][1]), name, near }); return out; };
const FARWATCH = { x: 857, z: 353 }, PADS = [[841, 501], [1022, 389]];          // metres from the middle of the island; its two domes
const HOME = { x: -9000, y: 120, z: 7500, name: 'Morrow', ship: true };         // (`ship`: the mark goes with her)

export const HARDFROST = {
  id: 'hard-frost', name: 'Hard Frost', place: 'Hoarfell', sky: 'night', kind: 'low run', extra: true,
  blurb: 'Last, the station in the ice that told them all where to look.',
  checkpoints: true,
  brief: ['m14Brief1', 'm14Brief2'],
  expect: 'From a ship, in the dark. Low between the walls of the Long Sound their radar cannot see you, and the station sleeps: the first pass is free. Two aces wait behind it.',
  suits: { by: 'turn', text: 'One that turns well does best: two aces who work together are at the end of it.' },
  lives: 5, par: 330, ranks: { S: 11200, A: 9000, B: 5500, easy: { S: 9500, A: 8300, B: 6200 }, hard: { S: 10800, A: 8800, B: 4200 } },       // (one more life than the air fights, for the station's guns)
  worth: { dome: 900, radar: 900, power: 300, mast: 250, fuel: 300, gun: 250, missile: 300 },
  goal: { island: 'Hoarfell', reach: 2600 },
  // the ship, metres from the goal; `heading` the way her bow points, toward the mouth of the Sound
  ship: { x: HOME.x, z: HOME.z, toward: { x: -3635, z: 2997 }, speed: 6 },
  from: 'carrier', home: 'carrier',
  start: { at: { x: -8300, y: 190, z: 6910, toward: { x: -3635, z: 2997 } } },       // (just off her bow)
  low: { chase: { n: 1, kind: 'fighter', distance: 6000, height: 1300, hold: 9, bearings: [160, -160], most: 1 } },
  gorge: true,          // shot down in there, he is put back over the water, pointing along it
  calls: { seen: 'm14Seen', high: 'm14High', win: 'm14Win' },
  phases: [
    {
      goal: 'Up the Long Sound', plan: 'Low up the Long Sound, under their radar',
      objective: { type: 'reach', within: 1900 }, mood: 'north',
      to: { ...FARWATCH, y: 90, name: 'Farwatch' },
      via: [{ x: -5000, z: 4120, name: 'The Sound', near: 700 }, ...way(16, 76, 12, 'The Sound')],
      groups: [
        { station: { calm: true, guns: 2, launchers: 1, radio: false }, soft: 0.45, guns: 0.6, sites: [
          { kind: 'radar', x: PADS[0][0], z: PADS[0][1], exact: true, post: 'farwatch' }, { kind: 'radar', x: PADS[1][0], z: PADS[1][1], exact: true, post: 'farwatch' },
          { kind: 'gun', x: 748, z: 458, exact: true, post: 'farwatch' }, { kind: 'gun', x: 986, z: 276, exact: true, post: 'farwatch' },
          { kind: 'missile', x: 773, z: 507, exact: true, post: 'farwatch' }, { kind: 'fuel', x: 894, z: 478, exact: true, post: 'farwatch' },
        ] },
        // (two on patrol along the first half of the Sound, up and down; and a fat one with one beside it further in)
        { n: 2, helis: { n: 2, high: 85, hold: 9, path: [24, 32, 40, 48, 40, 32] }, kind: 'heli', at: 6, toast: 'Helicopters over the ice', say: 'm14Helis' },
        { n: 2, helis: { n: 1, lifters: 1, high: 95, hold: 9, path: [70, 64, 58, 64] }, kind: 'heli', at: 24 },
      ],
      start: { toast: 'Stay low and follow the marks', say: 'm14Go' },
      tips: [{ at: 16, toast: 'Helicopters: the gun is quickest' }],
      done: { toast: 'Farwatch: over the next headland', say: 'm14Station' }, rest: 0,
    },
    {
      goal: 'Bring down the domes', plan: 'Bring down both domes at Farwatch',
      objective: { type: 'targets', kind: 'radar', or: 'dome' },
      to: { ...FARWATCH, y: 90, name: 'Farwatch' },
      at: { x: -631, y: 150, z: 1416, toward: { x: -191, z: 828 } },
      tips: [{ at: 5, toast: 'The two domes: missiles or rockets' }, { at: 30, toast: 'Come at them along the water' }],
      done: { toast: 'Both down. Out over the glacier', say: 'm14Out' }, rest: 3,
    },
    {
      goal: 'Beat Flint and Tinder', plan: 'Out over the glacier, where a pair of aces waits', mood: 'boss',
      objective: { type: 'pair' },
      to: { x: 1330, y: 1100, z: -2700, name: 'The glacier' },
      at: { x: 1500, y: 900, z: -700, toward: { x: 1330, z: -2700 } },
      groups: [{ n: 2, pair: true, kind: 'ace', at: 2, from: { x: 900, z: -9000 }, height: 2600, hold: 9, toast: 'Two aces, over the ice', say: 'm14Pair' }],
      tips: [{ at: 16, toast: 'One shows himself: watch your side' }, { at: 34, toast: 'Turn into the one from the side' }],
      done: { }, rest: 4,
    },
    {
      goal: 'Home to the Morrow', plan: 'Home to the ship',
      objective: { type: 'reach', within: 6000, least: 16 }, mood: 'home',
      to: HOME,
      at: { x: -1000, y: 1300, z: -1200, toward: HOME },
      turn: ['dawn', 45],
      start: { toast: 'All clear. Home to the ship', say: 'm14Quiet' },
      tips: [{ at: 14, toast: 'It is getting light', say: 'm14Home' }],
    },
  ],
};

// The two of them. Flint shows himself, Tinder comes in from the side; `alone`: what each becomes without the other (src/pairs.js).
export const PAIR = {
  first: { name: 'Flint', tag: 'FLINT', aircraft: 'sf26', paint: '#2c343c', trick: 'over', skill: 3, armour: 190, alone: 'cold', voice: 'flint' },
  second: { name: 'Tinder', tag: 'TINDER', aircraft: 'vg31', paint: '#b4532a', trick: 'cut', skill: 3, armour: 190, alone: 'fury', voice: 'tinder' },
};
// What they say, by the fight's news of them: 'pair:hunt', 'pair:swap', 'pair:alone' (who it is about, by the name each was given).
export function pairLine(news, name, side) {
  const tinder = name === 'Tinder';
  if (news === 'hunt') return tinder ? (side === 'left' ? 'e14Left' : 'e14Right') : 'e14Turn';
  if (news === 'swap') return tinder ? 'e14Mine' : 'e14Yours';          // (the one he has turned on says so)
  return tinder ? 'e14Fury' : 'e14Cold';          // (alone: who is left)
}
// The points of the Sound a helicopter flies between, as the fight wants them: { x, z } in the world, from the goal
export const beat = (list, ox, oz) => list.map(i => ({ x: ox + SOUND[i][0], z: oz + SOUND[i][1] }));
