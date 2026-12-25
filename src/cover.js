// They use the sky (round 12): a cloud to hide in, and the sun to come out of. C is the fight (Combat).
import { game } from './game.js';

// The nearest thick cloud a chased jet could make for without turning right round: into e.gx, e.gz (which go along when the world
// wraps) and e.hideY. False when there is none within three kilometres. Two dozen looks at the cloud's shape, a few microseconds,
// and only while somebody is close behind it.
export function nearCloud(C, e) {
  const W = C.world, way = Math.atan2(e.fwd.z, e.fwd.x);
  let bs = 1e9;
  for (let i = 0; i < 24; i++) {
    const a = (Math.random() - 0.5) * 2.7, d = 700 + Math.random() * 2200, y = e.pos.y + (Math.random() - 0.4) * 1400, x = e.pos.x + Math.cos(way + a) * d, z = e.pos.z + Math.sin(way + a) * d;
    const s = d + Math.abs(a) * 500 + Math.abs(y - e.pos.y) * 0.8;
    if (s >= bs || W.cloudAt(x, y, z) < 0.3 || W.cloudAt(x + Math.cos(way + a) * 180, y, z + Math.sin(way + a) * 180) < 0.15) continue;          // (thick, and not only a rag of it)
    if (C.ground && C.ground(x, z) + 400 > y) continue;
    bs = s; e.gx = x; e.gz = z; e.hideY = y;
  }
  return bs < 1e9;
}

// Is there a sun to come out of? By the name of the sky (at night, in storm, mist and under a lid of cloud there is none);
// C.sunny says so outright (for the tests). The height it stands at is the light's own.
const SUNNY = ['dawn', 'noon', 'dusk', 'rainbow'];
export function sunOf(C) {
  const s = C.world.shared?.uSunDir?.value;
  if (!s || s.y < 0.04 || s.y > 0.94 || !(C.sunny ?? SUNNY.includes(game.scenery?.sky))) return null;
  return s;
}
