// LV-94 Levanter, CLAP: three seconds of rocket, and as it lights a clap of thunder: every missile near him loses him, and the small ones tumble.
import * as THREE from 'three';
import { PLAYER_TARGET } from '../combat.js';
import { clamp, Tumble, blow } from './kit.js';
// (shed: how near a missile must be to lose him, m; throws: how near a small aircraft to tumble; secs: for how long; push: m/s gained a second; hurt: what a drone takes from it)
export const numbers = { tip: 'Thunder: missiles lose you', lasts: 3, back: 16, shed: 450, throws: 260, secs: 2.2, push: 85, hurt: 45, easy: { back: 12, shed: 650, throws: 340 }, hard: { back: 22, shed: 340, throws: 210, secs: 1.6 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
export default T => {
  let tumble = null, wave = -1, lit = 0; const from = new THREE.Vector3(), way = new THREE.Vector3(0, 0, -1), u = new THREE.Vector3(), v = new THREE.Vector3();
  function clap() {
    const C = T.C, P = T.P; let shed = 0, thrown = 0; from.copy(P.pos); way.copy(T.f.forward); u.copy(T.f.right); v.copy(T.f.up); wave = 0;
    for (const m of C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET && m.pos.distanceTo(P.pos) < T.num('shed', 450)) { m.target = null; m.how = ''; m.dir.addScaledVector(_a.subVectors(m.pos, P.pos).normalize(), 0.6).normalize(); m.max = 420; m.life = Math.min(m.life, 1.6); shed++; C.emit('evaded'); }
    for (const e of C.enemies) if (e.alive && !e.ship && !e.fort && e.pos.distanceTo(P.pos) < T.num('throws', 260)) { if (e.kind === 'drone') blow(C, e, T.num('hurt', 45)); if (tumble.add(e, T.num('secs', 2.2))) thrown++; }
    if (C.threat && _a.subVectors(C.threat.by.pos, P.pos).length() < 1200) C.overshot(C.threat.by);
    if (shed) T.said(shed > 1 ? `${shed} missiles lost you` : 'The missile lost you', 'good'); else if (thrown) T.said(thrown > 1 ? `${thrown} knocked around` : 'Knocked around', 'good');
    T.play('sonicBoom', { gain: 1, dry: true }); T.play('burnerLight', { gain: 1, rate: 0.8 }); T.play('strikeNear', { gain: 0.5, rate: 1.3 }); T.jolt(1, 380); T.game.rig?.punch?.(1);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, c = Math.cos(a), s = Math.sin(a); _a.copy(u).multiplyScalar(c).addScaledVector(v, s); const p = C._spawn('wake', _b.copy(from).addScaledVector(_a, 9), _a.x * 85 + P.vel.x * 0.55, _a.y * 85 + P.vel.y * 0.55, _a.z * 85 + P.vel.z * 0.55, 1.1, 4, 17); if (p) { p.rx = u.x * -s * 5 + v.x * c * 5; p.ry = u.y * -s * 5 + v.y * c * 5; p.rz = u.z * -s * 5 + v.z * c * 5; } }          // (the ring of mist the shock leaves in damp air)
  }
  return {
    begin() { tumble ??= new Tumble(T.C); tumble.clear(); wave = -1; lit = 0; T.pose(0); T.warm('sonicBoom', 'burnerLight', 'strikeNear', 'burnerOff'); }, end() { tumble?.clear(); wave = -1; lit = 0; T.pose(0); },
    press() { clap(); T.lend({ top: 1.22, thrust: 1.9 }); T.pose(1); }, stop(why) { T.lend(null); T.pose(0); if (why === 'time') T.play('burnerOff', { gain: 0.9 }); },
    shift(d) { from.add(d); },
    tick(dt, on) { tumble.tick(dt); lit += clamp((on ? 1 : 0) - lit, -dt * 3, dt * 9); if (wave >= 0 && (wave += dt) > 0.9) wave = -1; if (wave >= 0) { const t = wave / 0.9; T.ring(_a.copy(T.f.pos).addScaledVector(T.f.forward, 10 + 260 * t), 3 + 105 * t, (1 - t) * (1 - t)); } if (on) { const f = T.f, most = 700 * (f.tune?.top ?? 1); f.speed = Math.min(Math.max(f.speed, Math.min(most, 610)), f.speed + T.num('push', 85) * dt); if (Math.random() < dt * 8) T.game.haptics?.pulse?.(0.35, 0.2, 90); } },
    glow(S, cam, now) {
      if (wave >= 0) { const t = wave / 0.9, r = 5 + 120 * Math.pow(t, 0.8), k = (1 - t) * (1 - t); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, c = Math.cos(a), s = Math.sin(a); _a.copy(T.f.pos).addScaledVector(way, 12 + 420 * t).addScaledVector(u, c * r).addScaledVector(v, s * r); S.add(_a, 0.4 + 1.8 * t, 1.7 * k, 1.9 * k, 2.2 * k, 0.12 * k, i * 0.37, 0, 0); const l = r * 0.21; S.streak((-s * u.x + c * v.x) * l, (-s * u.y + c * v.y) * l, (-s * u.z + c * v.z) * l); } }
      if (lit > 0.02) { const L = T.places(null) ?? [[0, 0, T.size.length / 2 + 0.2]], w = 0.9 + 0.12 * Math.sin(now * 83); for (const p of L) { T.at(p, _a); for (let j = 0; j < 4; j++) { _b.copy(_a).addScaledVector(T.f.forward, -(1.2 + j * 3.1) * lit); const q = 1 - j * 0.22; S.add(_b, (0.95 - 0.13 * j) * w * lit, 30 * q * lit, 19 * q * q * lit, 13 * q * q * q * lit, 0, 0, 0); _c.copy(T.f.forward).multiplyScalar(-2.4 * lit); S.streak(_c.x, _c.y, _c.z); } } }
    },
  };
};
