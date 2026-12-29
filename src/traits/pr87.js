// PR-87 Parhelion, LEAP: a rocket under the pipe throws it up to the top of the sky; from there it sees all of them through cloud, locks on sooner and from twice as far, and what it lets go strikes a quarter harder. Then it must fill its rocket again, for a long time.
import * as THREE from 'three';
import { clamp, smooth } from './kit.js';
// (rocket: s it burns; push: m/s a second; nose: how steep, degrees; then the rest of `lasts` is the look down: far, soon, hard: how much further, sooner and harder)
export const numbers = { tip: 'Up you go: lock on to all of them', lasts: 11.5, back: 38, rocket: 3.2, push: 95, nose: 62, far: 2, soon: 2.5, hard_: 1.25, easy: { back: 30 }, hard: { back: 48, far: 1.7, soon: 1.8 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export default T => {
  let t = -1, burn = 0, sung = false; const sent = new Set(), look = () => T.on && t > T.num('rocket', 3.2);
  function nose(rate, to, dt) {          // the nose toward `to` degrees over the horizon, by no more than `rate` a second, and the way it goes with it
    const f = T.f, is = Math.asin(clamp(f.forward.y, -1, 1)), a = clamp(to / 57.3 - is, -rate * dt, rate * dt); _c.crossVectors(f.forward, UP); if (_c.lengthSq() < 1e-4 || Math.abs(a) < 1e-5) return; _c.normalize(); f._turnWorld(_c, a); f.path?.applyAxisAngle?.(_c, a); f._read?.();
  }
  return {
    get sees() { return look(); }, get reach() { return look() ? T.num('far', 2) : 1; }, get quick() { return look() ? T.num('soon', 2.5) : 1; }, get note() { return T.on ? (look() ? 'All seen' : 'Climbing') : undefined; },
    begin() { t = -1; burn = 0; sent.clear(); T.pose(0); T.warm('burnerLight', 'burnerOff', 'sonicBoom', 'tableScan'); }, end() { t = -1; burn = 0; sent.clear(); T.pose(0); },
    press() { t = 0; sung = false; T.lend({ thrust: 1.8, top: 1.1 }); T.pose(1); T.play('burnerLight', { gain: 1, rate: 0.7 }); T.play('sonicBoom', { gain: 0.6, rate: 0.8 }); T.jolt(1, 420); T.game.rig?.punch?.(1); },
    stop() { t = -1; T.lend(null); T.pose(0); },
    launched(m) { if (m?.mine && !m.by && look()) sent.add(m); else sent.delete(m); }, worth(e, how) { if (how === 'gun' || !sent.size) return 1; for (const m of sent) if (!m.alive || m.pos.distanceToSquared(e.pos) < 22500) { sent.delete(m); return T.num('hard_', 1.25); } return 1; },
    tick(dt, on) {
      const f = T.f, R = T.num('rocket', 3.2); if (!on) { burn = Math.max(0, burn - dt * 3); return; } t += dt; const up = t < R; burn += clamp((up ? 1 : 0) - burn, -dt * 2.5, dt * 6);
      if (up) { f.speed = Math.min(620, f.speed + T.num('push', 95) * dt); const top = f.pos.y > 8300; if (Math.abs(f.stickY ?? 0) < 0.75) nose(1.5, top ? 0 : T.num('nose', 62) * smooth(R, R - 0.7, t) + 4, dt); if (Math.random() < dt * 9) T.game.haptics?.pulse?.(0.4, 0.25, 90); }
      else { if (!sung) { sung = true; T.lend({ top: 1.05, turn: 1.12 }); T.play('burnerOff', { gain: 0.9 }); T.play('tableScan', { gain: 0.8, dry: true }); let n = 0; for (const e of T.C.enemies) if (e.alive && !e.fort && e.pos.distanceTo(T.P.pos) < 12000) n++; T.said(n ? `${n} below you` : 'Nobody below'); } if (t < R + 1.5 && Math.abs(f.stickY ?? 0) < 0.15) nose(0.75, -9, dt); }
    },
    glow(S, cam, now) {
      if (burn <= 0.02) return; const L = T.places([[0, -0.7, T.size.length / 2]]), p = T.at(L[0], _a), w = 1 + 0.14 * Math.sin(now * 91); const room = Math.max(0.3, Math.min(1, (p.distanceTo(cam) - 5) / 11)); for (let j = 0; j < 4; j++) { _b.copy(p).addScaledVector(T.f.forward, -(0.8 + j * 2.5) * burn * room); const q = 1 - j * 0.22; S.add(_b, (0.72 - 0.08 * j) * w * burn, 28 * q * burn, 19 * q * q * burn, 13 * q * q * burn, 0, 0, 0); S.streak(-T.f.forward.x * 1.7 * room, -T.f.forward.y * 1.7 * room, -T.f.forward.z * 1.7 * room); }          // (never as far back as the eye)
    },
    hud(hud, camera) {          // a ring of the sun round everyone he sees
      if (!look()) return; const g = hud.g, k = smooth(0, 0.5, t - T.num('rocket', 3.2)); g.save(); g.lineWidth = 1.6; g.strokeStyle = '#ffe2a6'; for (const e of T.C.enemies) { if (!e.alive || e.fort || e.pos.distanceTo(T.P.pos) > 12000) continue; const p = hud._project(e.pos, camera); if (!p.on) continue; const r = 15 + 30 * (1 - k); g.globalAlpha = 0.85 * k; g.beginPath(); g.arc(p.x, p.y, r, 0.5, 2.64); g.moveTo(p.x + Math.cos(3.64) * r, p.y + Math.sin(3.64) * r); g.arc(p.x, p.y, r, 3.64, 5.78); g.stroke(); } g.restore();
    },
    get looking() { return look(); },
  };
};
