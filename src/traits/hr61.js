// HR-61 Haar, FADE: for eight seconds nobody can see it: locks are gone, missiles lose it, the foes circle where they last saw it, and the air only shivers round it. Shooting gives it away.
import * as THREE from 'three';
import { PLAYER_TARGET } from '../combat.js';
import { clamp, Shell } from './kit.js';
// (reach: whoever is nearer than that has lost sight of him, m)
export const numbers = { tip: 'They can\u2019t see you. Don\u2019t shoot', lasts: 8, back: 25, reach: 9000, easy: { lasts: 10, back: 18 }, hard: { lasts: 6.5, back: 32 } };
const _a = new THREE.Vector3();
export default T => {
  const last = { friend: true, ghost: true, alive: false, home: false, dead: false, ship: false, site: false, fort: false, ace: null, pos: new THREE.Vector3(), vel: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), quat: new THREE.Quaternion(), right: new THREE.Vector3(1, 0, 0), speed: 90, size: 1, hp: 1e9, maxHp: 1e9, hitT: 0, flared: 0, dist: 0, name: 'Nobody', slot: 9, order: null, target: null, kills: 0, wound: 0, k: { spoof: 0, flareAt: 0, flareEvery: 9 } }, taken = new Set(); let k = 0, shell = null;
  const back = () => { last.alive = false; for (const e of taken) if (e.prey === last) { e.prey = null; e.preyT = 0; e.cooldown = Math.max(e.cooldown, 2); } taken.clear(); };
  return {
    get unseen() { return T.on; }, get hides() { return k > 0.55; },          // (hides: his own aircraft is not drawn; its edges are, as light)
    build() { shell = new Shell(T, [0.62, 0.86, 1.05], 0.02, 0.5); }, gone() { shell?.gone(); shell = null; },
    get drain() { return 0.22 * k; },
    begin() { back(); k = 0; shell?.off(); shell?.dress(); T.pose(0); T.warm('cloudIn', 'breath'); }, end() { back(); k = 0; shell?.off(); T.pose(0); },
    press() {
      const C = T.C; last.alive = true; last.pos.copy(T.P.pos); last.vel.copy(T.P.vel).multiplyScalar(0.3); if (C.threat) C.overshot(C.threat.by); let n = 0; for (const m of C.missiles) if (m.alive && !m.mine && m.target === PLAYER_TARGET) { m.target = null; m.how = ''; m.life = Math.min(m.life, 3); n++; C.emit('evaded'); }
      for (const e of C.enemies) if (e.alive && !e.ship && !e.fort && !e.ace && !e.truce && e.pos.distanceTo(T.P.pos) < T.num('reach', 9000)) { e.prey = last; e.preyT = 2; taken.add(e); }
      T.said(n ? 'They lost you. So did the missile' : 'They lost you', 'good'); T.pose(1); T.play('cloudIn', { gain: 1, rate: 0.6, dry: true }); T.play('breath', { gain: 0.8, dry: true }); if (T.game.sound?.ctx) T.game.sound._fade?.('cockpit', 0.3);
    },
    launched(m) { if (T.on && m?.mine && !m.by) { T.said('They see you'); T.finish(); } },
    stop() { back(); T.pose(0); T.play('cloudIn', { gain: 0.6, rate: 1.3, dry: true }); },
    shift(v) { last.pos.add(v); },
    tick(dt, on) { k += clamp((on ? 1 : 0) - k, -dt * 2.5, dt * 2.5); if (k > 0) T.ring(T.f.pos, 7.5 + 0.5 * Math.sin(T.now * 3.1), 0.5 * k); if (!on) return; last.pos.addScaledVector(last.vel, dt); for (const e of taken) if (!e.alive) taken.delete(e); else { e.prey = last; e.preyT = 2; e.cooldown = Math.max(e.cooldown, 1.2); } if (T.C.firing) { T.said('They see you'); T.finish(); } },
    glow(S, cam, now) { const out = T.game.rig?.mode === 'nose' || T.game.rig?.mode === 'cockpit'; shell?.put(T.f.pos, T.f.quat, out || k <= 0.02 ? 0 : k * (0.8 + 0.2 * Math.sin(now * 5.3) * Math.sin(now * 2.1))); },
    hud(hud) { if (k < 0.02) return; const g = hud.g; g.save(); g.globalAlpha = 0.55 * k; g.setLineDash?.([2, 7]); g.lineWidth = 2; g.strokeStyle = '#cfe0ea'; g.beginPath(); g.ellipse?.(hud.w / 2, hud.h / 2, hud.h * 0.42, hud.h * 0.3, 0, 0, 7); g.stroke(); g.restore(); },
    get taken() { return taken.size; },
  };
};
