// The pictures of missions 44, 48 and 49, as steps: played on the real page by tools/borereal.chrome.mjs (the form: tools/veilshots.mjs, tools/sandsshots.mjs).
import { ROUND } from './sandsshots.mjs';
import { ACT_FIVE } from '../src/mission-act5.js';
const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 40, 'it begins'];
const first = (id, no) => [{ begin: [id, null] }, { until: flying }, { pilot: true }, { pass: 1 }, { pic: `a${no}-1` }, { pass: 3.5 }, { pic: `a${no}-2` }, { pass: 5 }, { pic: `a${no}-3` }, { pilot: false }];
const whole = (id, no, n = 18, every = 16) => [{ begin: [id, null] }, { until: flying }, { pilot: true }, ...Array.from({ length: n }, (_, i) => [{ pass: every }, { pic: `w${no}-${String(i + 1).padStart(2, '0')}`, k: 24 }]).flat(), { pilot: false }];
export const SKIES = Object.fromEntries(ACT_FIVE.map(m => [m.id, m.sky]));
export const SHOTS = [
  // The Ropeway: the rope from below; a bucket over the guns; the long shell; the yard
  { begin: ['the-ropeway', null] }, { until: flying }, { pilot: true }, { pass: 2 }, { pic: '48-start' }, { until: ['J?.grips?.some(g => g.b && g.e.pos.distanceTo(G.flight.pos) < 700)', 40, 'near a bucket'] }, { pic: '48-bucket' }, { cam: ROUND('({ pos: J.bunkers[0].e.pos, fwd: { x: 0.3, z: 1 } })', 330, 130, 330, 56) }, { pic: '48-guns', k: 20 }, { cam: null }, { until: ['G.missions.run?.phase === 1', 90, 'one battery gone'] }, { pic: '48-fell', k: 30 }, { pilot: false },
  { begin: ['the-ropeway', 2] }, { until: flying }, { pilot: true }, { pass: 9 }, { cam: ROUND('({ pos: J.gripB.e.pos, fwd: { x: 1, z: -0.4 } })', 90, 14, 110, 50) }, { pic: '48-long' }, { cam: null }, { until: ['J?.long?.now', 200, 'over the yard'] }, { pic: '48-now' }, { until: ['G.missions.run?.phase === 3', 90, 'it is down'] }, { pass: 1 }, { pic: '48-end', k: 40 }, { pass: 5 }, { pic: '48-after', k: 40 }, { pilot: false },
  // The Last Train: the station; a red lamp; the train; the lower mouth; the lights; the Harp; the windows
  { begin: ['last-train-down', null] }, { until: flying }, { pilot: true }, { pass: 1 }, { pic: '49-start' }, { until: ['G.missions.run.time > 14', 30, 'it goes'] }, { cam: ROUND('({ pos: J.T.cars[3].pos, fwd: J.T.cars[3].fwd })', 70, 22, 60, 55) }, { pic: '49-train', k: 40 }, { cam: null }, { until: ['J?.lampS.some(l => l.red && l.r && l.r.e.pos.distanceTo(G.flight.pos) < 800)', 60, 'a lamp before him'] }, { pic: '49-lamp' }, { pilot: false },
  { begin: ['last-train-down', 1, { at: 1 }] }, { until: flying }, { pilot: true }, { until: ['J?.wagons && J.wagons.cars[0].pos.distanceTo(G.flight.pos) < 1300', 40, 'the lower mouth'] }, { pic: '49-mouth' }, { until: ['G.missions.run?.phase === 2', 120, 'it is out'] }, { cam: ROUND('({ pos: J.T.cars[0].pos, fwd: J.T.cars[0].fwd })', 120, 40, 260, 50) }, { pic: '49-out', k: 40 }, { cam: null }, { pilot: false },
  { begin: ['last-train-down', 3, { at: 3 }] }, { until: flying }, { pilot: true }, { pass: 11 }, { cam: ROUND('({ pos: J.T.cars[5].pos, fwd: J.T.cars[5].fwd })', 260, 60, 100, 60) }, { pic: '49-lit', k: 40 }, { cam: null }, { pic: '49-lights' }, { until: ['G.missions.run?.phase === 4 && J.fell', 200, 'the mountain'] }, { pass: 2.5 }, { pic: '49-fall', k: 60 }, { pass: 2.5 }, { pic: '49-fall2', k: 60 }, { until: ['G.missions.run?.phase === 5', 60, 'over'] }, { until: ['J.waved', 40, 'past the windows'] }, { pic: '49-wave', k: 20 }, { pilot: false },
  ...first('the-ropeway', 48), ...first('last-train-down', 49), ...first('the-bore', 44),
  ...whole('the-ropeway', 48), ...whole('last-train-down', 49, 20), ...whole('the-bore', 44, 16, 12),
];
// ONLY=48,a49,w44: the pictures whose names begin so, with everything they need
export function chosen(only = '48,49') {
  const want = only.split(','), out = []; let part = []; const flush = () => { if (part.some(x => x.pic && want.some(w => x.pic === w || x.pic.startsWith(w + '-')))) out.push(...part); part = []; };
  for (const x of SHOTS) { if (x.begin) flush(); part.push(x); } flush(); return out;
}
