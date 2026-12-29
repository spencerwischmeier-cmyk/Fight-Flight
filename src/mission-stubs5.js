// The ten missions of the fifth act before their own files stand: each begins at its place, has two short parts and ends (CLIMB, round 36). Whoever builds one changes the one line of it in src/mission-act5.js to his own
// file; this one goes when the last has done so. `stub: true`: the stand-in pilots only fly to the mark (tools/act5test.node.mjs).
import { Crag, at, p2, me } from './mission-peaks.js';

const stub = (n, id, name, place, island, sky, hour, kind, blurb, medal, from, toward) => {
  const D = at(island), k = n + 10, a = D(...from), b = D(...toward);
  return {
    id, name, place, sky, hour, kind, act: 5, area: 'peaks', stub: true, blurb, medal: { name, text: medal }, checkpoints: true, brief: [`a${k}Brief1`, `a${k}Brief2`],
    expect: 'Not built yet: fly to the mark, twice.', suits: { by: 'turn', text: 'Any aircraft will do.' }, lives: 3, par: 60, ranks: { S: 3000, A: 2000, B: 1000, easy: { S: 2400, A: 1600, B: 800 }, hard: { S: 3700, A: 2500, B: 1200 } },
    goal: { island, reach: 5200 }, start: { at: { ...a, y: from[2], toward: b } }, calls: {},
    phases: [
      { goal: 'Fly to the mark', plan: 'Fly to the mark', objective: { type: 'job' }, start: { toast: 'Fly to the mark' }, done: { toast: 'Good' }, rest: 1 },
      { goal: 'Hold on', plan: 'Fly on for ten seconds', objective: { type: 'job' }, at: { ...a, y: from[2], toward: b }, start: { toast: 'Ten seconds more' } },
    ],
    plan: () => ({ centre: [0, 0], span: 14000, aims: ['0.0', '1.0'], lines: [[{ t: 0, side: 'goal', ring: { at: [0, 0], r: 900, name: place }, look: { at: [0, 0], d: 1.6, yaw: -20, pitch: 38 } }], [{ t: 0, ...me([p2(a), p2(b)], from[2]) }]] }),
  };
};
export const WEATHER = stub(41, 'above-the-weather', 'Above the Weather', 'The Door', 'The Door', 'firstlight', 'First light', 'dogfight', 'Peaks out of a sea of cloud, and something coming up through it.', 'Clear the way down through the cloud.', [-3200, 17500, 2500], [1400, 8000]);
export const TIMETABLE = stub(42, 'the-timetable', 'The Timetable', 'The Stair', 'Underledge', 'clear', 'Noon', 'strike', 'Three trains of ammunition, to the second. The fourth has people in it.', 'Stop three trains between two tunnels.', [900, 12000, 1500], [900, 4200]);
export const THINAIR = stub(43, 'thin-air', 'Thin Air', 'The Elder', 'The Elder', 'thin', 'High noon', 'duel', 'Five white aircraft, and whoever is lower has lost.', 'Beat Rime above three thousand metres.', [6000, -6500, 3300], [0, -12500]);
export const BORE = stub(44, 'the-bore', 'The Bore', 'The Great Bore', 'The Great Bore', 'sleet', 'Sleet', 'strike', 'In after the goods train, and out at the other end of the mountain.', 'Fly through the Great Bore.', [600, 3000, 1500], [-900, -3000]);
export const STEPS = stub(45, 'three-steps', 'Three Steps', 'The Ladder', 'Overwater', 'lakemist', 'Dawn, mist', 'defence', 'Three dams, three men with a switch, and four villages below.', 'Keep the three dams whole.', [8000, 13500, 1500], [9600, 4600]);
export const FLOOD = stub(46, 'the-flood', 'The Flood', 'The Ladder', 'Third Step', 'cloudburst', 'Dusk, rain', 'rescue', 'The Third Step goes. Be faster than the water.', 'Bring the villages out before the water.', [9600, -5200, 2100], [8900, -200]);
export const BELLS = stub(47, 'nine-bells', 'Nine Bells', 'Nine Bells', 'Nine Bells', 'lantern', 'Night, snow', 'night raid', 'Four hundred lanterns in the snow, and wings without a sound.', 'Bring four hundred people over Lantern Saddle.', [-11500, 3500, 2300], [-9800, -2400]);
export const ROPEWAY = stub(48, 'the-ropeway', 'The Ropeway', 'Ironside', 'Ironside', 'haze', 'Noon, haze', 'strike', 'Shells for the great gun, in buckets as big as houses.', 'Bring down the ropeway over the ridge.', [-11800, 9500, 1900], [-10800, 3200]);
export const LASTTRAIN = stub(49, 'last-train-down', 'The Last Train Down', 'High Halt', 'High Halt', 'blizzard', 'Night, snowstorm', 'escort', 'Six hundred people, one locomotive, and something waking up behind it.', 'Bring the last train over the Harp.', [4600, -16500, 2900], [3000, -12200]);
export const KEEPER = stub(50, 'the-stairkeeper', 'The Stairkeeper', 'The Stair', 'The Harp', 'redsnow', 'Dusk, after the storm', 'last battle', 'A fortress on four rails comes down the mountain, on time.', 'Stop the Stairkeeper above the towns.', [900, 4800, 1900], [-900, -3000]);

export class Stub extends Crag {
  step(dt, n) {
    const f = this.facts, p = this.here(...this.aim()); void dt;
    if (n === 0) { f.total = 1; f.complete = this.far(p) < 1500 || this.pt > 90; f.done = +f.complete; } else { f.left = Math.max(0, Math.ceil(10 - this.pt)); f.complete = this.pt >= 10; }
  }
  aim() { const t = this.m.start.at.toward; return [t.x, t.z]; }
  points(put) { const p = this.here(...this.aim()); put(p.x, this.m.start.at.y - 200, p.z, 'The mark'); }
  rows() { return [['Flown', 'Yes', 1000]]; }
}
