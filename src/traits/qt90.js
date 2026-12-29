// QT-90 Quoit, BEAM: held, light runs round its ring, faster and faster; let go, and for a second it burns straight ahead through everything in line. No lock, no rounds: it must be aimed.
import * as THREE from 'three';
import { clamp, along, landOn, blow, ray } from './kit.js';
// (charge: s to fill; burns: s; a second: what it takes off everything in it in a second; big: from a part of a great ship so much of that; reach, wide: m)
export const numbers = { whole: 1, lasts: 9, back: 18, charge: 2.4, burns: 1.1, second: 420, big: 0.6, reach: 3200, wide: 11, easy: { back: 14, wide: 15 }, hard: { back: 24, second: 360, wide: 8 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), list = [], RING = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.sin(a) * 5, 0.1, 1 - Math.cos(a) * 5]; });
export default T => {
  let held = 0, full = false, burn = 0, step = 0, turn = 0, far = 0, hum = 0; const from = new THREE.Vector3(), dir = new THREE.Vector3();
  const ring = () => { const L = T.places(null); return L && L.length > 5 ? L.slice(1) : RING; }, mouth = out => T.at((T.places(null) ?? [[0, -0.2, -T.size.length / 2]])[0], out);
  return {
    get note() { return burn > 0 ? 'Burns' : T.on ? (full ? 'Let go' : 'Charging') : undefined; },
    begin() { held = burn = turn = 0; full = false; T.pose(0); T.warm('beamStart', 'bossCharge', 'masterAlarm', 'keeperTrain'); }, end() { held = burn = 0; full = false; T.pose(0); },
    press() { held = 0; full = false; hum = 0; }, stop(why) { if ((why === 'let go' || why === 'time') && held >= T.num('charge', 2.4)) { burn = T.num('burns', 1.1); step = 0; T.spend(1); T.play('beamStart', { gain: 1, dry: true }); T.play('bossTear', { gain: 0.5, rate: 1.5, dry: true }); T.jolt(1, 400); T.game.rig?.punch?.(-0.5); } else T.pose(0); held = 0; full = false; },
    shift(v) { from.add(v); },
    tick(dt, on) {
      const c = clamp(held / T.num('charge', 2.4), 0, 1); turn = (turn + dt * (0.15 + 2.6 * c * c + (burn > 0 ? 3 : 0))) % 1; if (on) { held += dt / T.slow; T.pose(c); if (!full && c >= 1) { full = true; T.play('markGoal', { gain: 0.9, dry: true }); } if ((hum -= dt) <= 0) { hum = 0.34 - 0.2 * c; T.play('switch', { gain: 0.25 + 0.3 * c, rate: 0.8 + 1.1 * c, dry: true }); T.game.haptics?.pulse?.(0.1 + 0.35 * c, 0.1, 40); } }
      if (burn <= 0) return; burn -= dt; if (burn <= 0) { T.pose(0); return; } mouth(from); dir.copy(T.f.forward); far = landOn(T.C, from, dir, T.num('reach', 3200)); if ((step -= dt) > 0) return; step += 0.1; T.game.haptics?.pulse?.(0.8, 0.8, 90);
      for (const e of along(T.C, from, dir, far, T.num('wide', 11), list)) { _a.copy(from).addScaledVector(dir, e.spScore); T.C.ends.struck.copy(_a); T.C.ends.struckAt = T.C.now; blow(T.C, e, T.num('second', 420) * 0.1 * (e.fort ? T.num('big', 0.6) : 1), 'beam', 0.08); } if (far < T.num('reach', 3200) - 60) { _b.copy(from).addScaledVector(dir, far); T.C.scars?.add(_b, Math.max(0, T.C.ground?.(_b.x, _b.z) ?? 0), 7, 0.5, 14); T.C._spawn('glare', _b, 0, 0, 0, 0.15, 16, 30); }
    },
    glow(S, cam, now) {
      const c = burn > 0 ? 1 : T.on ? clamp(held / T.num('charge', 2.4), 0, 1) : 0; if (c > 0.02) { const L = ring(), N = L.length; for (let i = 0; i < N; i++) { const at = ((i / N - turn) % 1 + 1) % 1, k = c * (0.12 + Math.pow(1 - at, 5) + Math.pow(1 - ((at + 0.5) % 1), 5)); if (k < 0.05) continue; ray(S, T.at(L[i], _a), T.at(L[(i + 1) % N], _b), 0.09, 9 * k, 6.5 * k, 15 * k, 1); } mouth(_a); S.add(_a, 0.4 + 0.9 * c, 5 * c, 4 * c, 9 * c, 0, 0, 0); }
      if (burn > 0) { const k = Math.min(1, burn * 5) * (0.85 + 0.15 * Math.sin(now * 97)); mouth(from); _b.copy(from).addScaledVector(dir, far); ray(S, from, _b, 1.5, 5 * k, 3.4 * k, 11 * k, 16); ray(S, from, _b, 0.5, 26 * k, 22 * k, 40 * k, 16); }
    },
    hud(hud, camera) { if (!T.on) return; const c = clamp(held / T.num('charge', 2.4), 0, 1), g = hud.g; mouth(_a); const p = hud._project(_a.addScaledVector(T.f.forward, 2000), camera); if (!p.front) return; g.save(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(210,190,255,.35)'; g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.stroke(); g.strokeStyle = full ? '#f0e6ff' : '#c9b2ff'; g.beginPath(); g.arc(p.x, p.y, 20, -Math.PI / 2, -Math.PI / 2 + 6.2832 * c); g.stroke(); g.restore(); },
    get burning() { return burn > 0; },
  };
};
