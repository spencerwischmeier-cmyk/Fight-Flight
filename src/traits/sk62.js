// SK-62 Spindrift, SKI: by itself. Low over water a ski comes out and it rides on the sea: nothing can lock on to it there, and what is on its way loses it in the spray.
import * as THREE from 'three';
import { PLAYER_TARGET } from '../combat.js';
import { clamp } from './kit.js';
// (down: under how many metres over water it comes out, if he pushes on down; under 27 it does anyway; up: over how many it goes in; ride: the height it then rides at; loses: s until a missile on its way has lost it)
export const numbers = { down: 47, up: 66, ride: 6.5, loses: 0.8, easy: { down: 56, up: 76, loses: 0.5 }, hard: { down: 44, loses: 1.3 } };
const _a = new THREE.Vector3();
export default T => {
  let on = false, k = 0, t = 0, puff = 0, voice = 0, foam = [];
  const water = () => { const f = T.f, C = T.C; return f.wet?.(f.pos.x, f.pos.z) || (C.ground?.(f.pos.x, f.pos.z) ?? 0) <= 0.4; }, high = () => T.f.pos.y - Math.max(0, T.f.wet?.(T.f.pos.x, T.f.pos.z) ? T.C.ground?.(T.f.pos.x, T.f.pos.z) ?? 0 : 0);
  function set(v) { if (on === v) return; on = v; t = 0; T.f.ski = v ? T.num('ride', 6.5) : 0; T.pose(v ? 1 : 0); T.play(v ? 'splashBig' : 'gearUp', { gain: v ? 0.35 : 0.5, rate: v ? 1.7 : 1.5 }); if (v) { T.play('gearDown', { gain: 0.5, rate: 1.7 }); T.jolt(0.45, 140); const h = T.C.threat; if (h) T.C.overshot(h.by); } T.emit('trait', T.row.id, v ? 'on' : 'off', 'ski'); }
  return {
    get unseen() { return on; }, get fill() { return k; }, get state() { return on ? 'on' : 'ready'; }, get note() { return on ? 'Unseen' : 'Get down to the water'; },
    begin() { on = false; k = 0; T.f.ski = 0; T.pose(0); T.warm('splashBig', 'gearUp', 'gearDown', 'skim'); }, end() { on = false; k = 0; T.f.ski = 0; T.pose(0); },
    tick(dt) {
      const f = T.f, h = T.P.dead || !T.able ? 1e9 : high(), was = on; if (!on && (h < 27 || (h < T.num('down', 47) && (f.stickY ?? 0) < -0.12)) && f.speed > 90 && water()) set(true); else if (on && (h > T.num('up', 66) || !water() || f.speed < 80)) set(false);
      k += clamp((on ? 1 : 0) - k, -dt * 2, dt * 3); if (!on) return; t += dt; if (!was) return; if (h > T.num('ride', 6.5) + 1.5 && (f.stickY ?? 0) < 0.12) f.pos.y -= Math.min(15, (h - T.num('ride', 6.5)) * 1.6) * dt;          // (it settles on the sea by itself, and rides there, until he pulls)
     
      if (t > T.num('loses', 0.8)) for (const m of T.C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET) { m.target = null; m.how = ''; m.life = Math.min(m.life, 2.5); T.C.emit('evaded'); T.said('It lost you in the spray', 'good'); }
      // what the ski throws up: two low fans to the sides, and a beat in the hands
      if ((puff -= dt) <= 0 && h < 16) {
        puff = 0.028; const y = Math.max(1.4, f.pos.y - h + 0.8); for (const s of [1, -1]) { T.at([s * 0.6, -1.6, 2.5], _a); _a.y = y; const v = 15 + Math.random() * 15; T.C._spawn('foam', _a, f.right.x * s * v + f.forward.x * f.speed * 0.86, 8 + Math.random() * 8, f.right.z * s * v + f.forward.z * f.speed * 0.86, 0.85, 0.7, 4.6); }
        T.at([0, -1.6, 5], _a); _a.y = y; T.C._spawn('foam', _a, f.forward.x * f.speed * 0.6, 3, f.forward.z * f.speed * 0.6, 1.1, 1, 5.5); if (Math.random() < 0.2) T.game.haptics?.pulse?.(0.2, 0.35, 60);          // (two fans to the sides, and the white line behind)
      }
      if ((voice -= dt) <= 0) { voice = 1.7; T.play('skim', { gain: 0.4, rate: 0.9 + 0.15 * Math.random() }); }
    },
    get riding() { return on; },
  };
};
