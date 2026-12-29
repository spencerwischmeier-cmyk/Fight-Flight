// TH-92 Thornback, THORNS: by itself. Six thorns on its back fly out and strike the missiles that come, his and those after a friend close by. One grows back after a while; not every one strikes.
import * as THREE from 'three';
import { PLAYER_TARGET } from '../combat.js';
import { clamp, flock, Plates, UP } from './kit.js';
// (n: how many; grows: s for one; meets: how near a missile must be, m; sure: how many of ten strike, as a share; friend: how near him a friend must be to be covered, m)
export const numbers = { tip: 'Thorns hit the missiles for you', n: 6, grows: 15, meets: 620, sure: 0.85, friend: 800, easy: { grows: 11, sure: 0.97 }, hard: { grows: 20, sure: 0.76 } };
const N = 6, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
const SPOTS = [[0.7, 0.8, -1], [-0.7, 0.8, -1], [0.8, 0.8, 0.6], [-0.8, 0.8, 0.6], [0.8, 0.75, 2.2], [-0.8, 0.75, 2.2]];
export default T => {
  let mesh = null, have = N, struck = 0, next = 0; const out = Array.from({ length: N }, () => ({ up: false, pos: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0), own: new THREE.Vector3(), speed: 0, t: 0, m: null, sure: true, flash: 0 }));
  function shape() { const C = [0.06, 0.06, 0.068], B = [0.42, 0.4, 0.36]; return new Plates().body([[-0.85, 0.01, B], [-0.35, 0.09, B], [0.45, 0.13, C], [0.6, 0.06, C]], 6).both([0, 0.1, 0.1], [0, 0.34, 0.6], [0, 0.34, 0.7], [0, 0.1, 0.5], C).both([0.1, 0, 0.1], [0.34, 0, 0.6], [0.34, 0, 0.7], [0.1, 0, 0.5], C).both([-0.1, 0, 0.1], [-0.34, 0, 0.6], [-0.34, 0, 0.7], [-0.1, 0, 0.5], C).geometry(); }
  function send(m) {
    const s = out.find(x => !x.up); if (!s || have < 1) return; const L = T.places(SPOTS), i = Math.floor(have - 1e-6) % L.length; have -= 1; T.at(L[Math.max(0, i)], s.pos); s.dir.copy(T.f.up).addScaledVector(T.f.forward, 0.25).normalize(); s.speed = 45; s.own.copy(T.P.vel); s.t = 0; s.m = m; s.sure = Math.random() < T.num('sure', 0.85); s.up = true; m.thorn = true;
    T.play('motorLight', { gain: 0.8, rate: 1.7 }); T.C._spawn('flash', s.pos, T.P.vel.x, T.P.vel.y, T.P.vel.z, 0.06, 0.8, 2.4); T.game.haptics?.pulse?.(0.3, 0.15, 70); T.pose(1 - Math.floor(have) / N);
  }
  const mine = m => m.target === PLAYER_TARGET || (m.target?.friend && !m.target.ghost && m.target.pos.distanceTo(T.P.pos) < T.num('friend', 800));
  return {
    get fill() { return have / N; }, get note() { return String(Math.floor(have + 1e-6)); }, get state() { return have >= 1 ? 'ready' : 'back'; },
    build() { mesh = flock(T, shape(), N); }, gone() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } },
    begin() { have = N; struck = 0; for (const s of out) s.up = false; T.pose(0); T.warm('motorLight', 'boomFar', 'strikeNear'); }, end() { have = N; for (const s of out) s.up = false; if (mesh) { mesh.count = 0; mesh.visible = false; } T.pose(0); },
    launched(m) { if (m) m.thorn = false; },
    shift(v) { for (const s of out) s.pos.add(v); },
    tick(dt) {
      const C = T.C, was = Math.floor(have + 1e-6); have = Math.min(T.num('n', N), have + dt / T.num('grows', 15)); if (Math.floor(have + 1e-6) > was) { T.pose(1 - Math.floor(have + 1e-6) / N); T.play('bayDoor', { gain: 0.3, rate: 1.6 }); }
      if ((next -= dt) <= 0 && !T.P.dead && T.able) for (const m of C.missiles) if (m.alive && !m.mine && !m.thorn && m.age > 0.35 && mine(m) && m.pos.distanceTo(T.P.pos) < T.num('meets', 620)) { send(m); next = 0.12; break; }
      for (const s of out) {
        if (!s.up) continue; s.t += dt; const m = s.m, live = m?.alive && !m.mine; if (!live && s.m) { s.m = null; s.t = Math.max(s.t, 1.6); } if (s.t > 0.16) s.speed += (980 - s.speed) * Math.min(1, dt * 7);          // (up from its back first, beside him, and then off)
        s.pos.addScaledVector(s.own, dt); s.own.multiplyScalar(Math.max(0, 1 - dt * (s.t < 0.2 ? 0 : 7)));
        if (live) { _a.subVectors(m.pos, s.pos); const d = _a.length(), lead = d / Math.max(s.speed + m.speed * 0.6, 200); _a.addScaledVector(m.dir, m.speed * lead).normalize(); if (s.t > 0.2) C._steer(s.dir, _a, 9 * dt);
          if (d < Math.max(24, (s.speed + m.speed) * dt * 0.75)) { if (s.sure) { C.explode(m.pos, 0.42, 0.4); C._end(m); struck++; C.emit('evaded'); T.said('Thorn got a missile', 'good'); T.play('boomFar', { pos: s.pos, gain: 0.9, ref: 700, rate: 1.3 }); s.up = false; continue; } s.m = null; s.t = 1.6; } }
        s.pos.addScaledVector(s.dir, s.speed * dt); if (s.t > 2.6 || s.pos.y < 2) s.up = false;
      }
    },
    glow(S, cam) {
      if (!mesh) return; let n = 0; for (const s of out) { if (!s.up) continue; _x.crossVectors(s.dir, UP); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_x, s.dir); mesh.setMatrixAt(n++, _m.compose(s.pos, _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _a.copy(s.dir).negate())), _one)); const d = s.pos.distanceTo(cam); S.add(_a.copy(s.pos).addScaledVector(s.dir, -1), Math.max(0.3, d * 0.0018), 16, 10, 5, 0, 0, 0); const l = 2.6; S.add(_b.copy(s.pos).addScaledVector(s.dir, -3.4), 0.22, 9, 6, 3.6, 0, 0, 0); S.streak(-s.dir.x * l, -s.dir.y * l, -s.dir.z * l); }
      mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true;
    },
    get struck() { return struck; },
  };
};
