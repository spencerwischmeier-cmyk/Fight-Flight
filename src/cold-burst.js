// Bursts on the walls of Halcyon's towers (act 7, TOWERS: 62 and 67): no fireball and no black smoke ever stands on a house there. What bursts within reach of a target of the mission's own on a wall is a white flash, a shower of sparks, glittering glass and a pale
// puff that is gone in a second. `combat.cold` is asked by explode and groundBlast (and `cold.near` by steelHit); it draws the burst itself and says true. coldBursts(job): on; it gives back what turns it off.
const rnd = k => (Math.random() * 2 - 1) * k, NEAR = 75;
export function coldBursts(job) {
  const C = job.C, near = pos => { for (const q of job.own) { const p = q.e.pos; if (Math.abs(p.x - pos.x) < NEAR && Math.abs(p.z - pos.z) < NEAR && Math.abs(p.y - pos.y) < NEAR) return true; } return false; };
  const cold = pos => {
    if (!near(pos)) return false;
    C._spawn?.('flash', pos, 0, 0, 0, 0.10, 5, 15); for (let i = 0; i < 16; i++) C._spawn?.('spark', pos, rnd(46), 14 + rnd(34), rnd(46), 0.9 + 0.7 * Math.random(), 1.0, 0.2); for (let i = 0; i < 10; i++) C._spawn?.('glint', pos, rnd(26), 6 + rnd(16), rnd(26), 1.8 + Math.random(), 0.8, 0.4);
    C._spawn?.('foam', pos, rnd(3), 5, rnd(3), 1.1, 6, 17); return true;
  };
  cold.near = near; C.cold = cold; return () => { if (C.cold === cold) C.cold = null; };
}
