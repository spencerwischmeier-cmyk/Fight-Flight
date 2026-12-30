// Chosen moments of 63 and 68 for tools/act7real.chrome.mjs: SHOTS=./act7-lamps-shots.mjs ONLY=beat,finale,first,offer,all TAG=s COLS=3 node tools/act7real.chrome.mjs      (steps: tools/act7-shots.mjs)
import { ACT_SEVEN } from '../src/mission-act7.js';
export const SKIES = Object.fromEntries(ACT_SEVEN.map(m => [m.id, m.sky]));
const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 40, 'it begins'], looks = (name, n, step, k = 8) => Array.from({ length: n }, (_, i) => [{ pass: step }, { pic: `${name}${i}`, k }]).flat();
// (his aircraft before the show, looking at the city, held there: what a player sees who looks where he should)
const face = (x, y, z, tx, ty, tz) => `(() => { const f = G.flight, a = J.world(${x}, ${z}, ${y}), b = J.world(${tx}, ${tz}, ${ty}); f.pos.copy(a); f.vel?.set?.(0, 0, 0); const h = Math.atan2(-(b.x - a.x), -(b.z - a.z)); f.quat.setFromAxisAngle({ x: 0, y: 1, z: 0 }, h); f.heading = h; })()`;
const SHOTS = {
  hush: [{ begin: ['candlepower'] }, { until: flying }, { pilot: false }, ...[1, 2, 3, 6].flatMap(t => [{ pass: t }, { js: "const H = C.hush, L = J.lights, q = J.map(C.player.pos); console.log('AT hush on ' + H?.on + ' k ' + H?.k + ' off ' + H?.off + ' was ' + H?.was + ' dark ' + L.dark + ' at ' + L.at(q.x, q.z) + ' same ' + (L === G.scenery.city.lights) + ' list ' + L.list.map(x => x.k).join())" }, { pic: `hush${t}`, k: 8 }])],
  beat: [{ begin: ['founders-night'] }, { until: flying }, { pilot: true }, { pass: 7 }, ...[0, 1, 2, 3, 4, 5].flatMap(i => [{ js: face(-900 + i * 200, 190 + 20 * i, 3300, -900 + i * 100, 260, 0) }, { pass: 2.2 }, { pic: `beat${i}`, k: 8 }])],
  finale: [{ begin: ['founders-night', 2] }, { until: flying }, { pilot: true }, { pass: 9 }, ...looks('fin', 9, 6)],
  end: [{ begin: ['founders-night', 2] }, { until: flying }, { pilot: true }, { pass: 8 }, { js: 'J.big && C._hitEnemy(J.big.e, 1e6, "missile")' }, { pass: 1.6 }, ...looks('end', 5, 1.3)],
  first: [{ begin: ['candlepower'] }, { until: flying }, { pilot: false }, { pass: 23 }, ...looks('first', 4, 3)],
  offer: [{ begin: ['candlepower', 2] }, { until: flying }, { pilot: true }, { pass: 5 }, ...looks('offer', 4, 4), { pass: 9 }, ...looks('one', 2, 2.5)],
  all: [{ begin: ['candlepower', 2] }, { until: flying }, { pilot: true }, { pass: 35.4 }, ...looks('all', 6, 1.1), { pass: 2 }, ...looks('rest', 5, 5)],
};
export const chosen = only => (only ? only.split(',') : ['beat']).flatMap(k => SHOTS[k] ?? []);
