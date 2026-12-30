// The Avenue: the main battery of the Third Fence, five miles of guns on both sides of one straight lane (act 8, SKIES; mission 77 flies it, a hundred meters over the ground). Plain numbers, runs in Node. It has the form of one of
// charter-plan.js' FENCES and stands with the others (charter-fences.js); no stretch of its own: its guns do what stretch 51's do.
import { taken } from './charter-plan.js';
export const LANE = { x: 1300, z0: 3400, z1: -4700 };          // metres from the country's middle, from south to north
export const AVENUE = (() => {
  const towers = [], pits = [], lights = [], put = (list, x, z, pad) => { for (const d of [0, 14, -14, 30, -30]) if (!taken(x, z + d, pad)) { list.push([Math.round(x), Math.round(z + d)]); return; } };
  for (let i = 0; i < 16; i++) { const z = LANE.z0 - 120 - i * 520; if (z < LANE.z1 - 200) break; put(towers, LANE.x - 98 - (i % 3) * 9, z, 30); put(towers, LANE.x + 100 + (i % 2) * 12, z - 235, 30); }
  for (let i = 0; i < 74; i++) { const z = LANE.z0 + 60 - i * 112, s = i % 2 ? 1 : -1, near = 34 + (i * 7 % 5) * 5; put(pits, LANE.x + s * near, z, 10); if (i % 3 === 0) put(pits, LANE.x - s * (74 + (i * 5 % 4) * 9), z - 40, 10); }
  for (let i = 0; i < 20; i++) put(lights, LANE.x + (i % 2 ? 1 : -1) * (62 + (i % 3) * 7), LANE.z0 - 40 - i * 410, 7);
  return { id: 51, belt: 2, x: LANE.x, z: (LANE.z0 + LANE.z1) / 2, towers, pits, lights, finders: [] };
})();
