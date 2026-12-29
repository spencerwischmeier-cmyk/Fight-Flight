// The ten hours of the second act, two pictures of each: what he sees where the mission is won. LIST=./northlights.mjs [PICK=..] node tools/missionact2test.chrome.mjs 600 280 shots
export { LOOKS } from './northshots.mjs';
const on = { until: ['!G.takeoff.on && G.missions.run?.phase === 0 && J', 40, 'it begins'] };
// he is put there (metres from the goal, height, heading: 0 north, 90 west), the eye stands forty metres behind and over him
const at = (x, y, z, deg) => ({ js: `const f = G.flight, g = G.missions.goal; f.pos.set(g.x + ${x}, ${y}, g.z + ${z}); f.heading = ${deg} * Math.PI / 180; f.levelOut?.(); C.player.pos.copy(f.pos); C.player.invuln = 999; G.world.reset = true` });
const see = (x, y, z, X, Y, Z, fov = 58) => ({ cam: `[[J.goal.x + ${x}, ${y}, J.goal.z + ${z}], [J.goal.x + ${X}, ${Y}, J.goal.z + ${Z}], ${fov}]` });
export const SHOTS = [
  { begin: ['long-swell', null] }, on, { pass: 1 }, see(-9500, 320, 2500, -4000, 200, -800), { pic: 'L11a', k: 4 }, { cam: null }, { pic: 'L11b', k: 3 },
  { begin: ['small-light', null] }, on, at(-600, 330, 3300, 0), { pass: 0.5 }, { cam: null }, { pic: 'L12', k: 4 },
  { begin: ['white-silence', null] }, on, at(-4200, 1050, -3200, -70), { pass: 0.6 }, see(-3900, 1000, -3100, 0, 700, -1900), { pic: 'L13a', k: 4 }, { cam: null }, { pic: 'L13b', k: 3 },
  { begin: ['following-sea', 3, { leg: 6, kept: 100, all: 100, noticed: 0 }] }, { until: ['J?.courier', 8, 'the courier'] }, see(-6500, 400, 4800, -1500, 200, 1700), { pic: 'L14', k: 4 },
  { begin: ['icebreaker', null] }, on, { until: ['J.view && J.lead', 20, 'the ice lies'] }, { cam: `[[J.lead.pos.x + 260, 120, J.lead.pos.z - 700], [J.lead.pos.x - 100, 60, J.lead.pos.z], 56]` }, { pic: 'L15a', k: 4 }, { cam: `[[J.lead.pos.x + 1300, 420, J.lead.pos.z - 3400], [J.lead.pos.x - 300, 60, J.lead.pos.z], 50]` }, { pic: 'L15b', k: 3 },
  { begin: ['candle-bay', null] }, on, { pass: 1 }, { cam: `[[J.boats[1].f.pos.x - 250, 60, J.boats[1].f.pos.z + 260], [J.goal.x, 60, J.goal.z], 52]` }, { pic: 'L16a', k: 4 }, see(-5200, 420, 3900, -900, 80, 200), { pic: 'L16b', k: 3 },
  { begin: ['lights-out', null] }, on, { until: ['J.moored', 10, 'the hulls lie there'] }, { pass: 1 }, see(700, 260, 1100, -1700, 150, 100), { pic: 'L17a', k: 5 }, see(2600, 220, 2600, -1500, 200, 100), { pic: 'L17b', k: 3 },
  { begin: ['under-the-ice', 1, { took: 0 }] }, { until: ['J?.stood && J.view', 20, 'the slabs stand'] }, see(1500, 90, -500, 2200, 90, -1550), { pic: 'L18a', k: 4 }, see(-300, 260, 900, 2000, 160, -1400), { pic: 'L18b', k: 3 }, { js: 'C._hitEnemy(J.slabs[1].e, 1e5)' }, see(1800, 60, -760, 2160, 60, -1530), { pass: 2.6 }, { pic: 'L18c-falls', k: 2 }, { pass: 2.2 }, { pic: 'L18d-wave', k: 2 },
  { begin: ['the-cornice', null] }, on, { until: ['J.view', 20, 'the wall is dressed'] }, at(-6400, 700, -2300, -90), { pass: 0.5 }, see(-4300, 330, -1750, -2700, 520, -2300, 62), { pic: 'L19a', k: 4 }, { js: 'C._hitEnemy(J.lips[1].e, 1e5)' }, { pass: 3.6 }, { pic: 'L19b', k: 2 }, { pass: 4.5 }, { pic: 'L19c', k: 2 },
  { begin: ['evensong', null] }, on, { pass: 1 }, see(-1200, 900, 900, -6000, 900, 5400), { pic: 'L20a', k: 4 }, see(-4000, 700, 3000, 0, 500, 0), { pic: 'L20b', k: 3 },
];
