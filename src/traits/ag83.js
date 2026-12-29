// AG-83 Auger, DRILL: let go in a dive, the bomb goes where the nose points, goes in, and then it goes off. The steeper the dive and the higher it was let go, the more it does.
import * as THREE from 'three';
import { clamp, smooth, blow, farFrom, strike } from './kit.js';
import { waterColumn } from '../hits-surface.js';
// (steep: degrees under the horizon it must point at least; leans: how near the place his nose points at, m, one must stand for the bomb to go for it; least, hit: what the flattest and the best does; full, wide: metres; waits: s in the ground; most: the share of a great ship's part)
export const numbers = { tip: 'Dive at it, then let the drill go', lasts: 0, back: 16, store: 2, steep: 16, leans: 160, least: 170, hit: 760, full: 34, wide: 105, waits: 0.55, most: 0.4, easy: { back: 12, steep: 11, leans: 220, wide: 125 }, hard: { back: 21, leans: 120, hit: 640, steep: 20 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export default T => {
  const ring = { on: false, x: 0, y: 0, z: 0, d: 0, k: 0 }, deep = Array.from({ length: 3 }, () => ({ t: -1, pos: new THREE.Vector3(), land: 0, k: 0, target: null })); let hoop = 0, blast = -1, big = 0; const at0 = new THREE.Vector3();
  const W = { id: 'drill', name: 'Drill', shape: 'long', speed: 560, turn: 2.4, life: 14, fuse: 16, damage: 0, splash: 0, splashHit: 0, lands };
  function aim() {          // where the nose meets the ground (or a ship), and how good a drop it would be
    const C = T.C, P = T.P, f = P.fwd, down = Math.asin(clamp(-f.y, -1, 1)) * 57.3; ring.on = false; if (down < T.num('steep', 16) * 0.6) return; const G = (x, z) => Math.max(0, C.ground?.(x, z) ?? 0); let u = 60; for (; u < 5200; u += 60) if (P.pos.y + f.y * u < G(P.pos.x + f.x * u, P.pos.z + f.z * u)) break; if (u >= 5200) return;
    _a.copy(P.pos).addScaledVector(f, u - 20); let best = null, least = T.num('leans', 160); for (const e of C.enemies) { if (!e.alive || !e.ship || (e.fort && e.pos.y > P.pos.y)) continue; const d = farFrom(C, e, _a); if (d < least) { least = d; best = e; } }
    ring.who = best; if (best) _a.copy(best.pos); ring.x = _a.x; ring.z = _a.z; ring.y = best?.fort ? best.pos.y : G(_a.x, _a.z); ring.d = u; ring.k = smooth(T.num('steep', 16), 58, down) * 0.65 + 0.35 * smooth(300, 2200, P.pos.y - ring.y); ring.on = down >= T.num('steep', 16);
  }
  function lands(C, b, target, land) { const s = deep.find(x => x.t < 0) ?? deep[0]; s.t = T.num('waits', 0.55); s.pos.copy(b.pos); s.land = land; s.k = b.drill ?? 0; s.target = target; if (land <= 0) waterColumn(C, b.pos, 1.3); else for (let i = 0; i < 5; i++) C._spawn('clod', b.pos, Math.random() * 30 - 15, 25 + Math.random() * 30, Math.random() * 30 - 15, 1, 0.8, 0.8); T.play('rockHit', { pos: b.pos, gain: 1, ref: 900 }); }
  function off(s) {
    const C = T.C, p = s.pos, d = T.num('least', 170) + (T.num('hit', 760) - T.num('least', 170)) * s.k, k = 1.7 + 1.5 * s.k; s.t = -1; blast = 0; big = s.k; at0.copy(p); const air = p.y - s.land > 60; if (air) C.explode(p, k); else { C.groundBlast(p, k, s.land <= 0); C._fingers?.(p, k * 1.1, 7, true); C.scars?.add(p, s.land, s.land > 0 ? 26 + 18 * s.k : 34, s.land > 0 ? 0.6 : 0, s.land > 0 ? 70 : 16); C.scars?.ring?.(p, s.land, 150 + 130 * s.k); }
    T.play('bossBlast', { pos: p, gain: 0.9, ref: 1500 }); const near = clamp(1 - p.distanceTo(T.P.pos) / 2600, 0.1, 1); T.game.rig?.knock?.(0.04 * near); T.game.haptics?.pulse?.(near, near * 0.7, 360);
    let n = strike(C, p, T.num('wide', 105), d, { full: T.num('full', 34), how: 'missile', only: e => !e.fort }); for (const e of C.enemies) if (e.alive && e.fort && (e === s.target || e.pos.distanceTo(p) < 60) && blow(C, e, d, 'missile', T.num('most', 0.4))) n++; C.emit('bomb', p, s.target ?? null); if (!n) { T.said('Miss'); C.emit('miss'); } else if (s.k > 0.75) T.said('Deep', 'good');
  }
  return {
    begin() { for (const s of deep) s.t = -1; ring.on = false; T.full = T.store; hoop = 0; T.pose(0); T.warm('bombDrop', 'rockHit', 'bossBlast', 'tankDrop'); }, end() { for (const s of deep) s.t = -1; ring.on = false; for (const m of T.C.missiles) if (m.alive && m.bomb === W) { m.alive = false; T.C.ribbons.close(m.ribbon); } T.pose(0); },
    press() {
      aim(); if (!ring.on) { T.said('Dive at it first'); return false; } const C = T.C, f = T.f; T.at(T.places([[0, -1.1, 0.5]])[0], _b); const b = C._offRail(C._launch(_b, f.forward, T.P.speed + 40, null, true, true, null), 0.3); if (!b) return false; b.quiet = false; b.bomb = W; b.max = W.speed; b.life = W.life; b.dmg = 0; b.shape = 'long'; b.target = ring.who; b.aimAt.set(ring.x, ring.y, ring.z); b.drill = ring.k; T.play('tankDrop', { gain: 0.9, rate: 1.2 }); T.play('bombDrop', { gain: 1, delay: 0.2, rate: 1.2 }); T.jolt(0.5, 120);
    },
    shift(v) { for (const s of deep) s.pos.add(v); },
    tick(dt) { if (blast >= 0) { blast += dt; const t = blast / 1; if (t >= 1) blast = -1; else T.ring(at0, 10 + (180 + 170 * big) * t, (1 - t) * (1 - t) * 0.7); } for (const s of deep) if (s.t >= 0 && (s.t -= dt) <= 0) off(s); for (const m of T.C.missiles) if (m.alive && m.bomb === W && m.target?.alive && m.target.fort && m.pos.distanceTo(m.target.pos) < 40) { const t = m.target; T.C._end(m); lands(T.C, m, t, Math.max(0, T.C.ground?.(m.pos.x, m.pos.z) ?? 0)); } if (!T.P.dead) aim(); else ring.on = false; const h = smooth(28, 45, Math.asin(clamp(-T.P.fwd.y, -1, 1)) * 57.3); hoop += clamp(h - hoop, -dt * 2, dt * 2); if (hoop > 0.02 && !T.P.dead) T.f.brake = Math.max(T.f.brake, 0.5 * hoop); T.pose(T.full < 1 ? 1 : 0); },          // (steeply down its ring opens by itself, as a dive brake: the drives on `brake`. `trait`: the drill it carries is gone, until the next one hangs there)
    hud(hud, camera) {
      if (!ring.on || T.full < 1) return; const g = hud.g, R = T.num('full', 34) * 1.3; let n = 0; g.save(); g.lineWidth = 2.2; g.strokeStyle = ring.who ? '#ffb45e' : 'rgba(140,226,190,.9)'; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.2832, p = hud._project(_a.set(ring.x + Math.cos(a) * R, ring.y + 2, ring.z + Math.sin(a) * R), camera); if (!p.front) { n = 0; continue; } if (n++) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); } g.stroke();
      const p = hud._project(_a.set(ring.x, ring.y + 2, ring.z), camera); if (p.on) { g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 17, -Math.PI / 2, -Math.PI / 2 + 6.2832 * clamp(0.08 + 0.92 * ring.k, 0, 1)); g.stroke(); } g.restore();          // (the arc: how deep it would go)
    },
    get ring() { return ring; }, get deep() { return deep; },
  };
};
