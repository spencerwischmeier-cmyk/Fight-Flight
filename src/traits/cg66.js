// CG-66 Changeling, TURN: the enemy in his sight changes sides: for a while he fights the others and they shoot at him; then he goes home. Not an ace, nor a great ship, nor the biggest: those are only confused for a few seconds.
import * as THREE from 'three';
import { clamp, Tumble } from './kit.js';
import { goHome } from '../wounded.js';
// (secs: how long he fights for you; reach: how far off he may be, m; sight: how far off the nose, degrees; hit: what a round of his takes off)
export const numbers = { tip: 'Turn the enemy in your sight', lasts: 15, back: 30, reach: 3500, sight: 24, hit: 7, easy: { lasts: 19, back: 24 }, hard: { lasts: 12, back: 38, hit: 5.5 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export default T => {
  let e = null, gunT = 0, mslT = 0, puzzled = null, lit = 0; const hunters = new Set();
  const mate = o => o.alive && !o.ship && !o.fort && !o.truce && o !== e;
  const nextFoe = () => { let b = null, d = 9000 * 9000; for (const o of T.C.enemies) if (mate(o) && o.mood !== 'home') { const q = o.pos.distanceToSquared(e.pos); if (q < d) { d = q; b = o; } } return b; };
  function free(why) { for (const o of hunters) if (o.prey === e) { o.prey = null; o.preyT = 0; } hunters.clear(); if (!e) return; const x = e; e = null; x.truce = false; x.prey = null; x.preyT = 0; if (!x.alive) return; if (why === 'end') return; x.cooldown = Math.max(x.cooldown, 8); if (x.k.burner && !x.route && x.mood !== 'home') { goHome(T.C, x); T.said(`${x.k.name} heads home`); } }
  return {
    begin() { e = null; hunters.clear(); lit = 0; puzzled ??= new Tumble(T.C); puzzled.clear(); T.pose(0); T.warm('tableScan', 'markFriend', 'cloudIn'); }, end() { free('end'); puzzled?.clear(); lit = 0; T.pose(0); },
    press() {
      const C = T.C, t = C.target; if (!t?.alive || t.truce) { T.said('Nobody in your sight'); return false; } _a.subVectors(t.pos, T.P.pos); const d = _a.length(); if (d > T.num('reach', 3500) || _a.dot(T.f.forward) / Math.max(d, 1) < Math.cos(T.num('sight', 24) / 57.3)) { T.said(d > T.num('reach', 3500) ? 'Too far away' : 'Get him in your sight'); return false; }
      lit = 1; T.pose(1); T.play('tableScan', { gain: 1, dry: true }); T.jolt(0.4, 120);
      if (t.ship || t.site || t.fort || t.ace || (t.size || 1) > 1.9 || t.kind === 'ace') { t.cooldown = Math.max(t.cooldown ?? 0, 5); if (C.threat?.by === t) C.overshot?.(t); C.threat = C.threat?.by === t ? null : C.threat; T.said('He\u2019s just confused', 'info'); T.left = Math.min(T.left, 3); return; }
      e = t; e.truce = true; e.state = 'attack'; e.cooldown = 99; gunT = 0.6; mslT = 2.5; if (C.threat?.by === e) C.overshot(e); e.state = 'attack'; e.mood = ''; e.role = ''; C.target = null; C.lock = 0; C.locked = false; C.picked = false; T.play('markFriend', { gain: 1, dry: true }); T.said(`${e.k.name} is on your side`, 'good');
    },
    stop(why) { T.pose(0); free(why); },
    tick(dt, on) {
      puzzled.tick(dt); if (lit > 0) lit -= dt * 1.4; if (!e) return; if (!e.alive) { e = null; for (const o of hunters) { o.prey = null; } hunters.clear(); T.said('He went down for you'); T.finish(); return; } if (!on) return;
      const C = T.C, foe = mate(e.prey ?? {}) ? e.prey : nextFoe(); e.cooldown = 99; e.prey = foe; e.preyT = 2; if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; }
      if (!foe) { if (T.left > 1.5) T.left -= dt * 4; return; }          // (nobody left to fight: he goes sooner)
      let n = 0; for (const o of C.enemies) if (mate(o) && !o.ace && n < 2 && o.pos.distanceTo(e.pos) < 4000) { n++; if (o.prey !== e && Math.random() < dt * 0.8) { hunters.add(o); o.prey = e; } if (o.prey === e) o.preyT = 2; }
      _a.subVectors(foe.pos, e.pos); const d = _a.length(), c = _a.dot(e.fwd) / Math.max(d, 1); gunT -= dt; mslT -= dt;
      if (d < 850 && c > 0.994 && gunT <= 0) { gunT = 0.1; _b.copy(_a).addScaledVector(foe.vel, d / 1050).addScaledVector(e.vel, -d / 1050).normalize().multiplyScalar(1050).add(e.vel); const r = C.tracers.fire(_a.copy(e.pos).addScaledVector(e.fwd, 8), _b); if (r) { r.dmg = T.num('hit', 7); r.dim = Math.random() < 0.6; } }
      if (mslT <= 0 && d > 600 && d < 3600 && c > 0.93) { mslT = 5.5; const m = C._offRail(C._launch(_a.copy(e.pos).addScaledVector(e.fwd, 2), e.fwd, e.speed + 40, foe, true, true, null), 0.18); if (m) { m.dmg = 50; m.quiet = true; } }
    },
    glow(S) { if (lit > 0) { const t = e ? e.pos : null; if (t) for (let i = 0; i < 3; i++) { _a.copy(T.P.pos).lerp(t, (1 - lit) * 0.7 + i * 0.12); S.add(_a, 1.2, 1.5 * lit, 5 * lit, 3.4 * lit, 0, 0, 0); } } },
    hud(hud, camera) { if (!e?.alive) return; const p = hud._project(e.pos, camera); if (!p.on) return; const g = hud.g; g.save(); g.lineWidth = 2; g.strokeStyle = g.fillStyle = '#8ce2be'; g.beginPath(); g.arc(p.x, p.y, 16, 0, 7); g.stroke(); g.font = '600 11px "Saira", system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(`YOURS ${Math.ceil(T.left)}`, p.x + 21, p.y + 4); g.restore(); },
    get turned() { return e; },
  };
};
