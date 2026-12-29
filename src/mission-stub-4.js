// A mission of the fourth act that is not made yet: whole enough to begin, to be flown and to be won (go to the place; look about for eight seconds), so that whatever stands round it can be built and tried.
// It goes when the last of the ten is there. No page in it.
import { DELTA, Reed, me } from './mission-delta.js';
import { Unseen } from './unseen.js';

export function stub(id, name, pack, { island, place, sky, kind, blurb }) {
  const [gx, gz] = DELTA[island], from = [4200 - gx, 19500 - gz], far = Math.hypot(...from) > 12000 ? [from[0] * 0.55, from[1] * 0.55] : from, other = { 42: 's', 45: 's', 46: 's', 47: 'x', 48: 'i', 49: 'd', 50: 'h' }[pack] ?? 'v';
  return {
    id, name, place, sky, kind, act: 4, area: 'delta', blurb, medal: { name, text: `Clear the mission ${name}.` }, checkpoints: true, stub: true,
    brief: [`a${pack}Brief1`, `${other}${pack}Brief2`], expect: 'This mission isn\'t made yet: fly to the place and look about.', suits: { by: 'turn', text: 'Any of them.' },
    lives: 4, par: 200, ranks: { S: 9000, A: 7000, B: 4000, easy: { S: 8000, A: 6000, B: 3500 }, hard: { S: 10000, A: 8000, B: 5000 } }, bar: 'Seen', barOnly: true, goal: { island, reach: 3000 }, start: { at: { x: far[0], y: 900, z: far[1], toward: { x: 0, z: 0 } } }, calls: { win: `a${pack}Win` },
    phases: [{ goal: 'Find the place', plan: `Find ${place}`, objective: { type: 'job' }, done: { toast: 'There it is' }, rest: 1 }, { goal: 'Look about', plan: 'Look about', objective: { type: 'job' }, at: { x: far[0] * 0.4, y: 900, z: far[1] * 0.4, toward: { x: 0, z: 0 } } }],
    plan: () => ({ centre: [far[0] / 2, far[1] / 2], span: 1.6 * Math.hypot(...far), aims: [place, place], lines: [[{ t: 0, side: 'goal', ring: { at: [0, 0], r: 1500, name: place }, look: { at: [0, 0], d: 1.5, yaw: -20 } }], [{ t: 0.05, ...me([far, [0, 0]], 900) }]] }),
  };
}
export class Stub extends Reed {
  constructor(...a) { super(...a); this.eyes = new Unseen(this, { eyes: [{ x: 0, z: 0, name: 'Look-out' }] }); }
  step(dt, n) { this.eyes.update(dt); const f = this.facts, d = this.far(this.here(0, 0)); if (n === 0) { f.far = Math.max(0, d - 1500); f.complete = d < 1500; } else { f.left = Math.max(0, 8 - this.pt); f.complete = this.pt > 8; } }
  points(put) { const p = this.here(0, 0); put(p.x, this.land(p.x, p.z) + 40, p.z, this.m.place); }
}
