// A mission of the eighth act that is not made yet: whole enough to begin, to be flown and to be won (go to the place; look about for eight seconds), so that whatever stands round it can be built and tried.
// It goes when the last of the ten is there. No page in it.   (after act 7's)
import { CHARTER, Charterlands, me } from './mission-charterlands.js';

export function stub(id, name, pack, { island, place = island, sky, hour, kind, blurb, from: start = [-10400, 7600], high = 900 }) {
  const [gx, gz] = CHARTER[island], from = [start[0] - gx, start[1] - gz], l = Math.hypot(...from) || 1, far = l > 9000 ? [from[0] * 9000 / l, from[1] * 9000 / l] : l < 5000 ? [from[0] * 5000 / l, from[1] * 5000 / l] : from;
  return {
    id, name, place, sky, ...(hour ? { hour } : {}), kind, act: 8, area: 'charter', blurb, medal: { name, text: `Clear the mission ${name}.` }, checkpoints: true, stub: true,
    brief: [`a${pack}Brief1`, `a${pack}Brief2`], expect: 'This mission isn\'t made yet: fly to the place and look around.', suits: { by: 'turn', text: 'Any of them.' },
    lives: 4, par: 200, ranks: { S: 9000, A: 7000, B: 4000, easy: { S: 8000, A: 6000, B: 3500 }, hard: { S: 10000, A: 8000, B: 5000 } }, goal: { island, reach: 3000 }, start: { at: { x: far[0], y: high, z: far[1], toward: { x: 0, z: 0 } } }, calls: { win: `a${pack}Win` },
    phases: [{ goal: 'Find the place', plan: `Find ${place}`, objective: { type: 'job' }, done: { toast: 'There it is' }, rest: 1 }, { goal: 'Look around', plan: 'Look around', objective: { type: 'job' }, at: { x: far[0] * 0.4, y: high, z: far[1] * 0.4, toward: { x: 0, z: 0 } } }],
    plan: () => ({ centre: [far[0] / 2, far[1] / 2], span: 1.6 * Math.hypot(...far), aims: [place, place], lines: [[{ t: 0, side: 'goal', ring: { at: [0, 0], r: 1200, name: place }, look: { at: [0, 0], d: 1.5, yaw: -20 } }], [{ t: 0.05, ...me([far, [0, 0]], 1200) }]] }),
  };
}
export class Stub extends Charterlands {
  step(dt, n) { const f = this.facts, d = this.far(this.here(0, 0)); if (n === 0) { f.far = Math.max(0, d - 1500); f.complete = d < 1500; } else { f.left = Math.max(0, 8 - this.pt); f.complete = this.pt > 8; } }
  points(put) { const p = this.here(0, 0); put(p.x, this.land(p.x, p.z) + 40, p.z, this.m.place); }
}
