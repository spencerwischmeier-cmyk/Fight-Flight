// BR-83 Bradawl, BOLT: held, the gun that is its spine charges; let go, and one bolt goes straight through everything in line. Let go too early and nothing is lost but the time.
import * as THREE from 'three';
import { clamp, along, landOn, blow, ray } from './kit.js';
import { rockBurst, sparks } from '../hits.js';
import { waterColumn } from '../hits-surface.js';
// (charge: s it must be held; reach and wide: how far it goes and how near the line it still strikes, m; hit: what it takes off; big: at most this from a part of a great ship; help: how far off the nose, in degrees, it still bends to the one he has chosen)
export const numbers = { tip: 'Hold to charge, let go to fire', whole: 1, charge: 1.2, lasts: 7, back: 12, reach: 4200, wide: 9, hit: 300, big: 130, help: 1.5, easy: { back: 9, help: 2.6, wide: 13 }, hard: { back: 16, help: 0.9, wide: 6 } };
const _a = new THREE.Vector3(), _d = new THREE.Vector3(), list = [];
export default T => {
  let held = 0, full = false, shot = -1, hum = null; const from = new THREE.Vector3(), to = new THREE.Vector3(), dir = new THREE.Vector3();
  const muzzle = out => T.at(T.places([[0, 0, -T.size.length / 2 - 0.3]])[0], out);
  const quiet = () => { try { hum?.gain?.gain?.setTargetAtTime?.(0, T.game.sound?.ctx?.currentTime ?? 0, 0.04); hum?.src?.stop?.((T.game.sound?.ctx?.currentTime ?? 0) + 0.2); } catch (e) { /* over already */ } hum = null; };
  function aim(out) {          // straight ahead, or on to the one he has chosen if that is all but on the nose. (light: nothing to lead)
    out.copy(T.f.forward); const t = T.C.target; if (t?.alive && !t.truce) { _a.subVectors(t.pos, from).normalize(); if (_a.dot(out) > Math.cos(T.num('help', 1.5) / 57.3)) out.copy(_a); } return out;
  }
  function fire() {
    const C = T.C, P = T.P; muzzle(from); aim(dir); const reach = landOn(C, from, dir, T.num('reach', 4200)); along(C, from, dir, reach, T.num('wide', 9), list); let n = 0;
    for (const e of list) { const u = e.spScore; _a.copy(from).addScaledVector(dir, u); C.ends.struck.copy(_a); C.ends.struckAt = C.now; sparks(C, _a, e.vel ?? null, 9, 60); C._spawn('flash', _a, 0, 0, 0, 0.08, 4, 12); if (blow(C, e, e.fort ? Math.min(T.num('big', 130), T.num('hit', 300)) : T.num('hit', 300), 'beam', e.ace ? 0.34 : 1)) n++; }
    to.copy(from).addScaledVector(dir, reach); if (reach < T.num('reach', 4200)) { if (C.ground && C.ground(to.x, to.z) > 1) rockBurst(C, to, dir, 1.1); else waterColumn(C, to, 1.2); }
    shot = 0; T.f.speed = Math.max(90, T.f.speed - 40); T.spend(1); T.jolt(1, 260); T.game.rig?.punch?.(-0.8); C._spawn('flash', from, P.vel.x, P.vel.y, P.vel.z, 0.09, 3, 9); C._spawn('glare', from, P.vel.x, P.vel.y, P.vel.z, 0.2, 14, 26); T.play('keeperGun', { gain: 0.7, rate: 1.35, dry: true }); T.play('strikeNear', { gain: 0.5, rate: 1.6, dry: true }); if (n > 1) T.said(`${n} with one bolt`, 'good'); C.emit('bolt', n);
  }
  return {
    get note() { return T.on ? (full ? 'Let go' : 'Charging') : undefined; },
    begin() { held = 0; full = false; shot = -1; quiet(); T.pose(0); T.warm('keeperGun', 'strikeNear', 'beamStart', 'bossCharge'); }, end() { quiet(); shot = -1; held = 0; T.pose(0); },
    press() { held = 0; full = false; hum = T.play('bossCharge', { gain: 0.5, rate: 1.6, dry: true }); },
    stop(why) { quiet(); T.pose(0); if ((why === 'let go' || why === 'time') && held >= T.num('charge', 1.2)) fire(); held = 0; full = false; },
    shift(v) { from.add(v); to.add(v); },
    tick(dt, on) { if (shot >= 0 && (shot += dt) > 0.5) shot = -1; if (shot >= 0) T.ring(_a.copy(T.f.pos).addScaledVector(T.f.forward, 14 + 160 * shot), 2 + 46 * shot, 0.8 * (1 - 2 * shot)); if (!on) return; held += dt / T.slow; const k = clamp(held / T.num('charge', 1.2), 0, 1); T.pose(k); if (!full && k >= 1) { full = true; T.play('markGoal', { gain: 0.8, dry: true }); T.game.haptics?.pulse?.(0.5, 0.5, 90); } else if (Math.random() < dt * 14) T.game.haptics?.pulse?.(0.1 + 0.25 * k, 0.05, 50); },
    glow(S, cam, now) {
      if (T.on) { const k = clamp(held / T.num('charge', 1.2), 0, 1), j = 0.8 + 0.2 * Math.sin(now * 60); muzzle(_a); S.add(_a, 0.25 + 0.5 * k, 4 * k * j, 9 * k * j, 18 * k * j, 0, 0, 0); const L = T.places(null); if (L) for (let i = 1; i < L.length; i++) if (i / L.length <= k) S.add(T.at(L[i], _d), 0.22, 3 * j, 7 * j, 13 * j, 0, 0, 0); }
      if (shot >= 0) { const t = shot / 0.5, k = (1 - t) * (1 - t); ray(S, from, to, 0.22 + 0.5 * t, 10 * k, 17 * k, 30 * k, 14); if (t < 0.25) ray(S, from, to, 0.1, 40 * k, 44 * k, 50 * k, 14); }
    },
    hud(hud, camera) {
      if (!T.on) return; const k = clamp(held / T.num('charge', 1.2), 0, 1), g = hud.g; muzzle(from); const p = hud._project(_a.copy(from).addScaledVector(aim(_d), 2500), camera); if (!p.front) return; const r = 26 - 17 * k; g.save(); g.lineWidth = k >= 1 ? 2.6 : 1.6; g.strokeStyle = k >= 1 ? '#bfe4ff' : 'rgba(191,228,255,.75)'; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(p.x + a * r, p.y + b * r); g.lineTo(p.x + a * (r + 7), p.y + b * (r + 7)); } g.stroke(); g.restore();
    },
  };
};
