// What must be seen in the second act, each at 200 m, 1 km and 4 km: the ice front that breaks, the snow that comes down the wall, the pack ice, the boats' lamps, the village.
// Taken by: LIST=./northseen.mjs PICK=under-the-ice,the-cornice node tools/missionact2test.chrome.mjs 600 280 shots (the form: tools/missionshots.mjs)
export { LOOKS } from './northshots.mjs';
const on = { until: ['!G.takeoff.on && G.missions.run?.phase === 0 && J', 40, 'it begins'] }, still = { js: 'C.player.invuln = 999' };
// from `dx, up, dz` off a place
const off = (o, dx, up, dz, h = 40, fov = 52) => ({ cam: `(() => { const p = ${o}, x = p.x + ${dx}, z = p.z + ${dz}; return [[x, Math.max(${up}, G.scenery.heightAt(x, z) + 14), z], [p.x, ${h}, p.z], ${fov}]; })()` });
const I = 'J.slabs[1].at', L = 'J.lips[1].foot', B = 'J.lead.pos', T = 'J.lips[3].foot';
export const SHOTS = [
  { begin: ['under-the-ice', 1, { took: 0 }] }, { until: ['J?.stood && J.view', 20, 'the slabs stand'] },
  off(I, -60, 45, 240, 55), { pic: 'i1-200', k: 4 }, off(I, -500, 120, 900, 60), { pic: 'i2-1km', k: 3 }, off(I, -2300, 420, 3100, 60, 40), { pic: 'i3-4km', k: 3 },
  off(I, -500, 120, 900, 60), { js: 'C._hitEnemy(J.slabs[1].e, 1e5)' }, { pass: 0.7 }, { pic: 'i4-goes', k: 2 }, { pass: 1.3 }, { pic: 'i5-water', k: 2 }, { pass: 2.2 }, { pic: 'i6-wave', k: 2 }, off(I, -60, 45, 380, 50), { js: 'C._hitEnemy(J.slabs[0].e, 1e5)' }, { pass: 2 }, { pic: 'i7-200', k: 2 }, { pass: 6 }, { pic: 'i8-after', k: 2 },
  { begin: ['the-cornice', null] }, on, { until: ['J.view', 20, 'the wall is dressed'] }, { js: 'const f = G.flight, g = G.missions.goal; f.pos.set(g.x - 6400, 700, g.z - 2300); f.heading = 1.57; C.player.pos.copy(f.pos); C.player.invuln = 999; G.world.reset = true' }, { pass: 0.5 },
  off(L, -900, 260, 420, 420, 60), { pic: 'c1-1km', k: 4 }, off(L, -3600, 700, 1300, 420, 40), { pic: 'c2-4km', k: 3 }, off(T, -190, 60, 160, 40), { pic: 'c3-thole', k: 3 }, off(T, -900, 160, 700, 60), { pic: 'c4-thole1k', k: 3 },
  off(L, -900, 260, 420, 420, 60), { js: 'C._hitEnemy(J.lips[1].e, 1e5)' }, { pass: 1.5 }, { pic: 'c5-slide', k: 2 }, { pass: 2 }, { pic: 'c6-slide', k: 2 }, { pass: 2.5 }, { pic: 'c7-down', k: 2 }, { pass: 5 }, { pic: 'c8-after', k: 2 },
  { begin: ['icebreaker', null] }, on, { until: ['J.view && J.lead', 20, 'the pack ice lies'] }, still, off(B, 150, 60, -170, 10), { pic: 'p1-200', k: 4 }, off(B, 700, 240, -800, 0), { pic: 'p2-1km', k: 3 }, off(B, 2600, 500, -3000, 0, 45), { pic: 'p3-4km', k: 3 }, off(B, -2500, 160, -700, 0, 55), { pic: 'p4-lane', k: 3 },
  { begin: ['candle-bay', null] }, on, { pass: 2 }, still, off('J.boats[1].f.pos', -130, 40, 150, 4), { pic: 'b1-200', k: 4 }, off('J.boats[1].f.pos', -700, 160, 700, 4), { pic: 'b2-1km', k: 3 }, off('J.boats[1].f.pos', -2800, 500, 2300, 4, 45), { pic: 'b3-4km', k: 3 },
];
