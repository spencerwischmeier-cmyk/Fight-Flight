// The kill camera (Settings, "Kill camera", off unless it is turned on): now and then, as a missile of the player's is
// about to hit something worth it, the picture cuts to the missile's own eye for the last moment of its flight, and back.
// The jet flies itself level meanwhile. Never twice in a minute; never with a missile coming in, an enemy aiming from
// behind or close by, or the ground near; and it is over at once if any of that changes.
//
// KillCam is the judging and the camera (plain Node: tools/killcamtest.node.mjs); makeKillCam() joins it to the game.
import * as THREE from 'three';
import { on } from './game.js';

export const KC = { every: 60, lead: 1.2, least: 0.7, after: 0.45, near: 1800, behind: 3500, low: 500 };
const WORTH = { ace: true, heavy: true, jammer: true, gunship: true };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class KillCam {
  constructor({ flight, combat, onCut = null, onEnd = null }) {
    this.flight = flight; this.combat = combat; this.onCut = onCut; this.onEnd = onEnd;
    this.wanted = false; this.on = false; this.last = -1e9; this.t = 0; this.m = null; this.e = null; this.hit = 0;
    this.hands = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: true, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };      // what the jet is told meanwhile: wings level, straight on
    this.eye = new THREE.Vector3(); this.dir = new THREE.Vector3(0, 0, -1); this.at = new THREE.Vector3();
  }
  // is it safe to look away?
  safe() {
    const C = this.combat, f = this.flight, P = C.player;
    if (P.dead || P.damage >= 80 || C.threat || C.inbound > 0 || f.stalled || f.agl < KC.low || (f.forward.y < -0.1 && f.agl + f.forward.y * f.speed * 4 < KC.low)) return false;
    for (let i = 0; i < C.enemies.length; i++) {
      const e = C.enemies[i];
      if (!e.alive || e.ship || e === this.e) continue;
      _a.subVectors(e.pos, f.pos);
      const d = _a.length();
      if (d < KC.near || (d < KC.behind && _a.dot(f.forward) < 0)) return false;
    }
    if (C.fortress?.busy && C.fortress.dist < 3000) return false;
    // (nor with a hillside ahead)
    if (C.ground) for (let s = 1; s <= 3; s++) if (C.ground(f.pos.x + f.forward.x * f.speed * s, f.pos.z + f.forward.z * f.speed * s) > f.pos.y + f.forward.y * f.speed * s - 150) return false;
    return true;
  }
  // worth it: an ace, a big one, a ship, or the last jet in the sky, and one good hit from the end
  worth(e) {
    const C = this.combat;
    if (e.site || e.fort || e.friend || e.hp > this.m.dmg) return false;
    return !!WORTH[e.kind] || e.ship || (C.alive === 1 && !C.fortress?.busy);
  }
  tick(dt) {
    const C = this.combat;
    if (this.on) return this._run(dt);
    if (!this.wanted || C.now - this.last < KC.every) return;
    for (let i = 0; i < C.missiles.length; i++) {
      const m = C.missiles[i], e = m.target;
      if (!m.alive || !m.mine || m.by || m.bomb || !m.lit || !e || e.isPlayer || !e.alive || m.age < 0.5) continue;
      _b.subVectors(e.pos, m.pos);
      const d = _b.length(), close = m.speed * m.dir.dot(_b) / d - e.vel.dot(_b) / d, secs = d / Math.max(close, 1);
      if (close < 200 || secs > KC.lead || secs < KC.least || m.dir.dot(_b) / d < 0.9) continue;          // (well lined up, closing, and the right moment away)
      this.m = m; this.e = e;
      if (e.jammed || !this.worth(e) || !this.safe() || (C.inCloud?.(e.pos) ?? false)) { this.e = this.m = null; continue; }
      this.on = true; this.t = 0; this.hit = 0; this.last = C.now;
      this._see(); this.onCut?.();
      return;
    }
  }
  _run(dt) {
    this.t += dt;
    if (this.flight.shift.lengthSq() > 0) this.eye.add(this.flight.shift);
    if (this.hit) { this.hit += dt; if (this.hit > KC.after) return this.end('hit'); }
    // (the missile's place in the pool may have been taken by another by now: it is ours only while it is after the same jet)
    else if (!this.m.alive || !this.m.mine || (this.m.target !== this.e && this.e.alive)) { if (this.e.alive) return this.end('miss'); this.hit = dt; }
    else if (!this.e.alive) this.hit = dt;
    if (this.t > KC.lead + 1.2) return this.end('time');
    if (!this.safe()) return this.end('danger');
    this._see(dt);
  }
  _see(dt = 0) {
    if (!this.hit) { this.eye.copy(this.m.pos).addScaledVector(this.m.dir, 2.4); this.eye.y += 0.5; this.dir.copy(this.m.dir); }
    else this.eye.addScaledVector(this.dir, 40 * dt);          // (it is gone: the picture drifts on into the smoke)
    this.at.copy(this.e.pos);
  }
  end(why) { if (!this.on) return; this.on = false; this.m = this.e = null; this.onEnd?.(why); }
  look(camera, aspect) {
    _a.copy(this.eye).addScaledVector(this.dir, 100);
    _b.subVectors(this.at, this.eye);
    if (_b.dot(this.dir) > 1) _a.lerp(_b.normalize().multiplyScalar(100).add(this.eye), 0.7);
    camera.position.copy(this.eye); camera.up.set(0, 1, 0); camera.lookAt(_a);
    camera.fov = aspect < 1 ? 70 : 52; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
}

// `o`: { game, flight, combat, rig, world }. main.js hands the jet `hands` in place of the player's while it is `on`, and leaves the display off.
export function makeKillCam({ game, flight, combat, rig, world }) {
  let view = null;
  const K = new KillCam({
    flight, combat,
    onCut: () => { view = rig.mode; rig.mode = 'chase'; world.reset = true; document.body.classList.add('killcam'); },
    onEnd: () => {
      if (view && rig.mode === 'chase') rig.mode = view;          // (unless the player has just chosen another view)
      view = null; rig.started = false; world.reset = true; document.body.classList.remove('killcam');
    },
  });
  const set = v => { K.wanted = v; game.store.set('killcam', v ? '1' : '0'); for (const b of document.querySelectorAll('[data-killcam]')) b.setAttribute('aria-pressed', String((b.dataset.killcam === '1') === v)); };
  for (const b of document.querySelectorAll('[data-killcam]')) b.addEventListener('click', () => { set(b.dataset.killcam === '1'); game.sound?.click?.(); });
  K.wanted = game.store.get('killcam', '0') === '1'; set(K.wanted);
  on('tick', dt => { if (game.mode !== 'proving') K.tick(dt); });
  on('hit', () => K.end('danger'));
  on('begin', () => { K.end('begin'); K.last = -1e9; });
  on('end', () => K.end('end'));
  on('camera', camera => { if (K.on) K.look(camera, world.width / world.height); });
  return K;
}
