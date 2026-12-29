// TS-19 Turnstone, TURN BACK: pressed as a missile comes close, the leaf of its body throws the missile back at whoever sent it. The window is short (`lasts`); too early, and it is spent for nothing.
import * as THREE from 'three';
import { PLAYER_TARGET, MSL } from '../combat.js';
import { clamp, ray } from './kit.js';
const NEAR = 95, _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
// (lasts: how long the window stands open; damage: what one does to whoever gets it back; kept: how much of the way back is given for one that was caught)
export const numbers = { tip: 'Missile close? Turn it around', lasts: 0.75, back: 9, damage: 150, kept: 0.6, easy: { lasts: 1.15, back: 7 }, hard: { lasts: 0.55, back: 11 } };
export default T => {
  const from = new Map(); let shine = 0, slow = 0, flash = 0, n = 0, turned = 0; const spot = new THREE.Vector3();
  // the edge of the leaf, where it lights up: from the nose out along each side through the shape's own places (the nose, then pairs, right first), or an oval as large as the aircraft
  const lines = []; let of = null;
  const edge = () => { const l = T.places(null); if (l) { if (of !== l) { of = l; lines.length = 0; for (const s of [1, 2]) for (let i = s, was = 0; i < l.length; was = i, i += 2) lines.push([l[was], l[i]]); } return lines; } const w = T.size.span / 2, h = T.size.length / 2; return round ??= Array.from({ length: 12 }, (_, i) => { const a = (i + 0.5) / 12 * Math.PI * 2; return [Math.sin(a) * w * 0.86, 0.1, -Math.cos(a) * h * 0.86]; }).map((p, i, L) => [p, L[(i + 1) % L.length]]); }; let round = null;
  const coming = () => { let m = null, d = 1e9; for (const x of T.C.missiles) if (x.alive && !x.mine && x.target === PLAYER_TARGET) { const q = x.pos.distanceTo(T.P.pos); if (q < d) { d = q; m = x; } } return m; };
  function whose(m) {          // who sent it: remembered as it left; if he is gone, whoever is nearest to the way it came
    const e = from.get(m); if (e?.alive) return e; let best = null, least = 1e9;
    for (const x of T.C.enemies) { if (!x.alive || x.truce) continue; const d = _a.subVectors(x.pos, T.P.pos).length(); if (d > 9000) continue; const s = d * (1.6 + _a.dot(m.dir) / Math.max(d, 1)); if (s < least) { least = s; best = x; } }
    return best;
  }
  function home(m) {
    const e = whose(m), C = T.C; n++; turned++; spot.copy(m.pos); flash = 0.3;
    m.mine = true; m.quiet = false; m.by = null; m.target = e; m.spoof = true; m.armAt = -1; m.age = 0.5; m.prev = 1e9; m.fuse = MSL.fuse * 1.2; m.dmg = T.num('damage', 150); m.max = MSL.speed; m.turn = 5; m.seek = -1; m.life = 7; m.how = '';
    if (e) m.dir.subVectors(e.pos, m.pos).normalize(); else m.dir.negate(); m.speed = 520; m.litAt = C.now;
    C.clearAt = Math.max(C.clearAt ?? 0, C.now + 0.2); C.ribbons.close(m.ribbon); m.ribbon = C._smoke(m, true);
    C._spawn('glare', spot, 0, 0, 0, 0.18, 26, 44); C._spawn('flash', spot, T.P.vel.x, T.P.vel.y, T.P.vel.z, 0.07, 4, 12);
    T.play('nearMiss', { gain: 1, dry: true }); T.play('beamStart', { gain: 0.8, rate: 1.5, dry: true }); T.jolt(0.9, 150); T.game.rig?.punch?.(0.5);
    if (slow <= 0) slow = 0.55; T.emit('evaded');
  }
  return {
    get slow() { return slow > 0 ? 0.3 + 0.7 * clamp(1 - slow / 0.3, 0, 1) : 1; }, get slowing() { return slow > 0; },
    begin() { from.clear(); shine = slow = flash = 0; turned = 0; T.warm('nearMiss', 'beamStart', 'cloudIn'); },
    end() { from.clear(); shine = slow = flash = 0; },
    launched(m) { if (!m || m.mine) return; let best = null, d = 400 * 400; for (const e of T.C.enemies) if (e.alive) { const q = e.pos.distanceToSquared(m.pos); if (q < d) { d = q; best = e; } } if (best) from.set(m, best); else from.delete(m); },
    press() { if (!coming()) { T.said('No missile to send back'); return false; } n = 0; shine = 1; T.play('switch', { gain: 0.8, rate: 1.6 }); },
    stop(why) { if (n) { T.gain(T.num('kept', 0.6)); T.said(n > 1 ? `${n} sent back` : 'Sent back', 'good'); } else if (why === 'time') T.said('Too early'); },
    tick(dt, on) {
      const real = dt / this.slow; if (slow > 0) slow = Math.max(0, slow - real); if (flash > 0) flash -= real; shine = on ? 1 : Math.max(0, shine - real * 4);
      T.pose(on ? 1 : 0);
      if (on) for (const m of T.C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET && m.pos.distanceToSquared(T.P.pos) < NEAR * NEAR) home(m);
    },
    glow(S, cam, now) {
      if (shine > 0) { const k = shine * (0.75 + 0.25 * Math.sin(now * 70)); for (const [p, q] of edge()) ray(S, T.at(p, _c), T.at(q, _d), 0.07, 1.5 * k, 4.2 * k, 6.4 * k, 3); S.add(_a.copy(T.f.pos), 8, 0.05 * k, 0.16 * k, 0.26 * k, 0, 0, 0); }          // (a thread of light along the edge, no string of lamps)
      if (flash > 0) { const t = 1 - flash / 0.3; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.4; _b.copy(T.f.right).multiplyScalar(Math.cos(a)).addScaledVector(T.f.up, Math.sin(a)); ray(S, _a.copy(spot).addScaledVector(_b, 3 + 26 * t), _b.multiplyScalar(6 + 44 * t).add(spot), 0.16, 9 * (1 - t), 14 * (1 - t), 18 * (1 - t), 1); } }
    },
    hud(hud) { if (!T.on) return; const g = hud.g, r = 30 + 60 * clamp(T.left / Math.max(T.lasts, 0.05), 0, 1); g.save(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(190,236,255,.9)'; g.beginPath(); g.arc(hud.w / 2, hud.h / 2, r, 0, 7); g.stroke(); g.restore(); },
    get turned() { return turned; },
  };
};
