// Chosen looks at 74 and 77 for tools/act8real.chrome.mjs: SHOTS=./act8-skies-shots.mjs ONLY=tall,small,barn,flak,lane TAG=s node tools/act8real.chrome.mjs
import { ACT_EIGHT } from '../src/mission-act8.js';
export const SKIES = Object.fromEntries(ACT_EIGHT.map(m => [m.id, m.sky]));
const flying = ['!G.takeoff.on && G.missions.run?.phase >= 0', 40, 'it begins'], go = (id, part = null, job = null) => [{ begin: [id, part, job] }, { until: flying }, { pilot: true }];
const SHOTS = {
  tall: [{ size: [390, 844] }, ...go('hold-your-fire'), { pass: 26 }, { pic: 'tall-lane', k: 8 }, ...go('hold-your-fire', 1), { pass: 34 }, { pic: 'tall-guns', k: 8 }, ...go('tornado-watch', 1), { pass: 20 }, { pic: 'tall-tornado', k: 90 }, { pass: 8 }, { pic: 'tall-tornado2', k: 8 }],
  small: [{ size: [667, 375] }, ...go('hold-your-fire'), { pass: 40 }, { pic: 'small-lane', k: 8 }, ...go('hold-your-fire', 2), { pass: 22 }, { pic: 'small-guard', k: 8 }, { size: [844, 390] }],
  strip: [...[[844, 390], [667, 375], [390, 844]].flatMap((z, i) => [{ size: z }, ...go('front-door', 1), { pass: 9 }, { pic: `strip${i}a`, k: 8 }, { pass: 8 }, { pic: `strip${i}b`, k: 8 }]), { size: [844, 390] }],
  barn: [...go('tornado-watch', 2), { pass: 9 }, { pic: 'burners1', k: 8 }, { pass: 6 }, { pic: 'burners2', k: 8 }, { cam: '(() => { const M = J.M, b = J.world(-6300, 16600, 60); M.x = -6300 + 700; M.z = 16600 - 500; return [[b.x + 90, 95, b.z + 260], [b.x + 60, 150, b.z - 200], 62]; })()' }, { pass: 0.5 }, { pic: 'barn-stands', k: 8 }, { js: 'J.M.x = -6300 + 60; J.M.z = 16600 - 40;' }, { cam: '(() => { const b = J.world(-6300, 16600, 60); return [[b.x + 90, 95, b.z + 420], [b.x, 190, b.z - 60], 62]; })()' }, { pass: 1.2 }, { pic: 'barn-goes', k: 6 }, { pass: 1.6 }, { pic: 'barn-gone', k: 6 }],
  flak: [...go('hold-your-fire', 1), ...[22, 5, 6, 7].flatMap((t, i) => [{ pass: t }, { pic: `bombers${i}`, k: 8 }]), ...go('hold-your-fire', 2), ...[9, 6, 6, 6].flatMap((t, i) => [{ pass: t }, { pic: `guard${i}`, k: 8 }])],
  lane: [...go('hold-your-fire'), ...[24, 6, 7, 6, 7, 8].flatMap((t, i) => [{ pass: t }, { pic: `lane${i}`, k: 8 }])],
};
export const chosen = only => (only ?? 'barn').split(',').flatMap(k => SHOTS[k] ?? []);
