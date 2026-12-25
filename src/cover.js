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

// Rock ahead (round 13: the cold north has walls, and icebergs that stand between two looks at the ground). Eight places along the way it is going,
// the next six seconds, four at a time: e.climb is how steeply it has to go up to clear them all by `clear` metres (metres up for each along; below 0: how steeply it
// may still go down, over the sea as well), and when that is steeper than it can climb, e.aside is how hard to turn as well, to the side where the
// ground is lower (positive is the right). A crest that slips between two of the places is not forgotten at once. e.landOn: the highest of them.
const LOOK = [0.5, 0.9, 1.4, 2, 2.7, 3.6, 4.6, 5.9];
export function rockCheck(G, e, clear) {
  const pos = e.pos, vel = e.vel, flat = Math.max(60, Math.sqrt(vel.x * vel.x + vel.z * vel.z)); let need = -9, high = 0, top = 0;
  e.look = 1 - e.look;
  for (let i = e.look; i < 8; i += 2) {
    const t = LOOK[i], h = G(pos.x + vel.x * t, pos.z + vel.z * t), s = ((h > 0 ? h + clear : 60) - pos.y) / (flat * t);
    if (h > top) top = h;
    if (s > need) { need = s; high = h > 0 ? t : 0; }
  }
  e.climb = Math.max(Math.min(need, 1.6), Math.min(e.climb, 0.8) - 0.04); e.landOn = Math.max(top, e.landOn * 0.8 - 5); e.aside = 0;
  if (need < 0.62 || high === 0) return;
  // too steep, or nearly: which side is lower, two looks to each
  const d = Math.max(high, 1.3), cx = vel.x * 0.75, cz = vel.z * 0.75, sx = -vel.z * 0.75, sz = vel.x * 0.75;          // (45 degrees to its right: along + side)
  const right = Math.max(G(pos.x + (cx + sx) * d, pos.z + (cz + sz) * d), G(pos.x + (cx + sx) * d * 2, pos.z + (cz + sz) * d * 2)), left = Math.max(G(pos.x + (cx - sx) * d, pos.z + (cz - sz) * d), G(pos.x + (cx - sx) * d * 2, pos.z + (cz - sz) * d * 2));
  e.aside = (right < left ? 1 : -1) * Math.min(1.4, need);
}
// The same with no land about: only the sea, and that is not looked for.
export function seaCheck(e) { const v = e.vel, y = e.pos.y; e.aside = 0; e.climb = y < 1200 ? (60 - y) / (5.9 * Math.max(60, Math.sqrt(v.x * v.x + v.z * v.z))) : -9; }
