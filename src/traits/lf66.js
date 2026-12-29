// LF-66 Windlass, STAND: held, the two fans in its wing open and it stops in the air and turns on the spot, its gun steadier than anybody's; let go, it is thrown on again. Standing still is dangerous: that is the price.
import * as THREE from 'three';
import { clamp } from './kit.js';
// (gun: how many times as hard it hits while it stands; turn: how much quicker the nose comes round; throw: m/s it is thrown on with)
export const numbers = { tip: 'Hold it: you\u2019ll stop in midair', lasts: 7, back: 18, gun: 1.6, turn: 1.45, throw: 70, easy: { lasts: 8.5, back: 14 }, hard: { lasts: 5.5, back: 23 } };
const _a = new THREE.Vector3(), FANS = [[2.6, 0.2, 0.6], [-2.6, 0.2, 0.6]];
export default T => {
  let k = 0, puff = 0, hum = 0;
  return {
    begin() { k = 0; T.f.stand = 0; T.pose(0); T.warm('catSteam', 'brakeOut', 'gearDown', 'burnerLight'); }, end() { k = 0; T.f.stand = 0; T.pose(0); },
    worth(e, how) { return k > 0.6 && how === 'gun' ? T.num('gun', 1.6) : 1; },
    press() { T.pose(1); T.lend({ turn: T.num('turn', 1.45), roll: 1.2, drag: 0.1, stall: 0.5 }); T.play('brakeOut', { gain: 1, rate: 0.8 }); T.play('gearDown', { gain: 0.8, rate: 1.4 }); T.game.rig?.punch?.(-0.7); T.jolt(0.6, 200); },
    stop(why) { T.pose(0); T.lend(null); if (why !== 'down' && why !== 'end') { T.f.speed = Math.max(T.f.speed, 230 + T.num('throw', 70)); T.play('burnerLight', { gain: 0.9 }); T.game.rig?.punch?.(0.9); T.jolt(0.7, 200); } },
    tick(dt, on) {
      k += clamp((on ? 1 : 0) - k, -dt * 1.7, dt * 1.4); const s = k * k * (3 - 2 * k); T.f.stand = s; if (s <= 0) return; if (on) T.f.speed += (215 - T.f.speed) * Math.min(1, dt * 2);          // (inside, the flight goes on at an easy speed: so the stick answers)
      const G = T.C.ground, land = Math.max(0, G?.(T.f.pos.x, T.f.pos.z) ?? 0); T.f.pos.y += Math.sin(T.now * 2.1) * 0.5 * s * dt; if ((puff -= dt) <= 0) { puff = 0.09; for (const p of T.places(FANS)) { T.at(p, _a); const h = _a.y - land; if (h < 90) { _a.y = land + 2.5; const a = Math.random() * 6.28, v = 26 + Math.random() * 14; T.C._spawn(land > 0 ? 'dust' : 'foam', _a, Math.cos(a) * v, 2, Math.sin(a) * v, 1.1, 1.2, 6); } } T.game.haptics?.pulse?.(0.12 * s, 0.2 * s, 70); }
      if ((hum -= dt) <= 0) { hum = 1.3; T.play('catSteam', { gain: 0.3 * s, rate: 0.7 }); }
    },
    glow(S) { if (k <= 0.05) return; for (const p of T.places(FANS)) { T.at([p[0], p[1] - 0.7, p[2]], _a); S.add(_a, 1.2, 0.25 * k, 0.4 * k, 0.5 * k, 0, 0, 0); S.streak(-T.f.up.x * 1.6 * k, -T.f.up.y * 1.6 * k, -T.f.up.z * 1.6 * k); } },
  };
};
