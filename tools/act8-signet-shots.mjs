// The steps by which SIGNET's two missions are looked at (tools/act8real.chrome.mjs, SHOTS=./act8-signet-shots.mjs): c78, c79 chosen moments; w78, w79 the whole of it, a picture every STEP seconds.
import { SKIES, flying, whole } from './act8shots.mjs';
export { SKIES };
const E = globalThis.process?.env ?? {}; void E;
const SHOTS = {
  w78: whole('wake-up-call'), w79: whole('everybody'),
  c78: [{ begin: ['wake-up-call'] }, { until: flying }, { pilot: true }, { pass: 1.5 }, { pic: 'a-start', k: 8 }, { until: ['J.d < 700', 60, 'the first tower is near'] }, { pic: 'b-near', k: 6 }, { until: ['J.next > 0', 60, 'the first rings'] }, { pass: 0.15 }, { pic: 'c-rings', k: 6 }, { pass: 1.6 }, { pic: 'd-after', k: 6 },
    { js: 'const p = J.world(6100, -4600, 90).clone(); window.__q = p;' }, { cam: '[[G.scenery.charter ? J.world(5200, -3500, 330).x : 0, 330, J.world(5200, -3500, 0).z], [J.world(6300, -4700, 0).x, 40, J.world(6300, -4700, 0).z], 50]' }, { pic: 'e-wave', k: 6 }, { pass: 6 }, { pic: 'f-awake', k: 6 }, { pass: 13 }, { pic: 'g-down', k: 6 }, { cam: null },
    { until: ['J.phase === 1 && J.pt > 14', 90, 'part two'] }, { pic: 'h-lights', k: 8 }, { cam: '[[C.player.pos.x + 260, C.player.pos.y + 160, C.player.pos.z + 420], [C.player.pos.x, C.player.pos.y + 40, C.player.pos.z], 62]' }, { pic: 'i-beams', k: 6 }, { cam: null }, { until: ['J.next >= 6 && J.margaret >= 1', 160, 'Big Margaret swings'] }, { pass: 0.4 }, { pic: 'j-margaret', k: 6 },
    { until: ['J.end > 4.4', 100, 'they all ring'] }, { rest: 800 }, { pic: 'k-film', k: 10 }, { until: ['J.end > 12', 30, 'the first gold'] }, { rest: 700 }, { pic: 'l-gold', k: 10 }, { until: ['G.missions.run.over', 30, 'won'] }, { rest: 500 }, { pic: 'm-won', k: 6 }],
};
export const chosen = only => (only ? only.split(',') : ['c78']).flatMap(k => SHOTS[k] ?? []);
