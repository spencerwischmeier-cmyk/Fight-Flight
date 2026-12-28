// Evensong as he meets it: the first minute, the omen, the film of the Long Night's coming, the hand-over and the first half minute of the fight. LIST=./northfilm.mjs node tools/missionact2test.chrome.mjs 844 390 shots
export { LOOKS } from './northshots.mjs';
const at = (secs, name) => [{ pass: secs }, { pic: name, k: 2 }];
export const SHOTS = [
  { begin: ['evensong', null] }, { until: ['!G.takeoff.on && G.missions.run?.phase === 0 && J', 40, 'it begins'] }, { cam: null }, { pilot: true }, ...at(3, 'M1-3s'), ...at(12, 'M2-15s'), ...at(20, 'M3-35s'),
  { begin: ['evensong', 2, { spared: 6 }] }, { until: ['G.missions.run?.phase === 2', 8, 'the omen'] }, { cam: null }, { pilot: true }, ...at(9, 'N1-omen'), ...at(11, 'N2-omen'), { until: ['J?.night', 20, 'she comes'] }, ...at(0.8, 'N3-film'), ...at(2, 'N4-film'), ...at(2, 'N5-film'), ...at(2, 'N6-film'), ...at(2, 'N7-film'), ...at(2, 'N8-hand'), ...at(3, 'N9-fight'), ...at(12, 'Na-fight'), ...at(12, 'Nb-fight'),
];
