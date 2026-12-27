// The kill camera (Settings, "Kill camera", off unless it is turned on): now and then, as a missile of the player's is
// about to hit something worth it, the picture cuts to the missile's own eye for the last moment of its flight, and back.
// The jet flies itself level meanwhile. Never twice in a minute; never with a missile coming in, an enemy aiming from
// behind or close by, or the ground near; and it is over at once if any of that changes.
//
// And whenever he asks for it (round 20): keep the missile control down after firing and the view rides behind the missile until it strikes, he
// lets go or pushes the stick. The jet flies itself level and on; it will not begin, and ends, with a missile coming in, a lock on him or the
// ground near. That is not the setting's business: nothing is shown that was not asked for.
//
// KillCam is the judging and the camera (plain Node: tools/killcamtest.node.mjs); makeKillCam() joins it to the game.
import * as THREE from 'three';
import { on, emit } from './game.js';

export const RIDE = { hold: 0.65, low: 260, push: 0.45, after: 1.15, slow: 0.32 };      // s of holding before it begins (longer than a firm press); m over the ground at the least; how far the stick ends it; s it stays with the smoke
export const KC = { every: 60, lead: 1.2, least: 0.7, after: 0.45, near: 1800, behind: 3500, low: 500 };
const WORTH = { ace: true, heavy: true, jammer: true, gunship: true, skimmer: true };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class KillCam {
  constructor({ flight, combat, onCut = null, onEnd = null }) {
    this.flight = flight; this.combat = combat; this.onCut = onCut; this.onEnd = onEnd;
    this.wanted = false; this.on = false; this.riding = false; this.spent = false; this.age = 0; this.last = -1e9; this.t = 0; this.m = null; this.e = null; this.hit = 0;
    this.hands = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: true, highG: false, gun: false, targetHold: false, lookX: 0, lookY: 0, lookActive: false, lookDX: 0, lookDY: 0 };      // what the jet is told meanwhile: wings level, straight on
    this.eye = new THREE.Vector3(); this.dir = new THREE.Vector3(0, 0, -1); this.at = new THREE.Vector3(); this.spot = new THREE.Vector3();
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
  // may he look away for as long as he asks to? (He chose to: only what would kill him says no)
  clear() {
    const C = this.combat, f = this.flight, P = C.player, F = f.forward;
    if (P.dead || C.threat || C.inbound > 0 || f.stalled || f.rocky || f.agl < RIDE.low || f.agl + F.y * f.speed * 3 < RIDE.low) return false;
    if (C.ground) for (let s = 1; s <= 3; s++) if (C.ground(f.pos.x + F.x * f.speed * s, f.pos.z + F.z * f.speed * s) > f.pos.y + F.y * f.speed * s - 120) return false;
    return true;
  }
  // `held`: seconds the missile control has been down; `stick`: how far the stick is pushed. true: it is riding
  ride(dt, held, stick) {
    const C = this.combat;
    if (!(held > 0)) { this.spent = false; if (this.riding) this.end('let go'); return false; }
    if (this.riding) {
      if (stick > RIDE.push || !this.clear()) { this.spent = true; this.end(stick > RIDE.push ? 'stick' : 'danger'); return false; }
      this.t += dt; if (this.flight.shift.lengthSq() > 0) { this.eye.add(this.flight.shift); this.spot.add(this.flight.shift); }
      if (this.hit) { this.hit += dt; if (!this.came && this.hit > 0.05) { const e = this.e; this.came = !e.alive ? (e.site ? 'DESTROYED' : e.ship ? 'SUNK' : 'DOWN') : e.hp < this.hp ? 'HIT' : 'MISSED'; this.onStrike?.(this.came); } if (this.hit > (this.came === 'MISSED' ? 0.6 : RIDE.after)) { this.spent = true; this.end('hit'); return false; } }
      else if (!this.m.alive || !this.m.mine || this.m.age < this.age || !this.m.target) { this.hit = dt; this.spot.copy(this.e.pos); }          // (gone: into him, or lost and going by him, or its place taken by another)
      this.age = this.hit ? 0 : this.m.age; this._behind(dt); return true;
    }
    if (this.on || this.spent || held < RIDE.hold || stick > RIDE.push || !this.clear()) return false;
    let m = null; for (const x of C.missiles) if (x.alive && x.mine && !x.by && !x.bomb && !x.quiet && x.lit && x.target && !x.target.isPlayer && x.age < held + 0.25 && (!m || x.age < m.age)) m = x;          // (the one this press sent)
    if (!m) return false;
    this.m = m; this.e = m.target; this.on = this.riding = true; this.t = this.hit = 0; this.hp = m.target.hp ?? 0; this.far = Math.max(1, m.target.pos.distanceTo(m.pos)); this.came = ''; this.rides = (this.rides ?? 0) + 1; this.age = m.age; this.at.copy(m.target.pos);
    this.dir.copy(m.dir); this._seat(m, 0); this.onCut?.();
    return true;
  }
  // (off its right shoulder: from straight behind there is nothing to see but the fire)
  _seat(m, near) {
    const d = this.dir, h = Math.hypot(d.x, d.z) || 1;
    this.eye.copy(m.pos).addScaledVector(d, -9.5 - near * near / 560); this.eye.x -= d.z / h * 2.9; this.eye.z += d.x / h * 2.9; this.eye.y += 1.5 + near * 0.03;
  }
  // behind the missile and a little above it, a moment late into its turns. For the last quarter of a kilometre it hangs back and lets the missile
  // run on ahead: so the blast is seen from a hundred metres and not from inside it. When it is gone the view stays and watches what it did
  _behind(dt) {
    if (!this.hit) {
      const m = this.m; this.dir.lerp(m.dir, 1 - Math.exp(-dt * 7)).normalize();
      const near = m.target?.pos ? Math.max(0, 280 - m.target.pos.distanceTo(m.pos)) : 0;
      this._seat(m, near);
      if (m.target?.pos) this.at.copy(m.target.pos); else _b.copy(m.pos).addScaledVector(m.dir, 900), this.at.lerp(_b, 1 - Math.exp(-dt * 3));
    } else { this.eye.addScaledVector(this.dir, 60 * Math.exp(-this.hit * 3) * dt); if (this.e) this.at.copy(this.spot).lerp(this.e.pos, 0.35); }          // (what is left of him flies on out of it: the view goes after that a third of the way, so that the fire stays in the picture)
  }
  // How fast time goes (main.js multiplies the frame's by it): the ride's last half second and the strike are seen slowly, down to a third, and time is itself again as the
  // smoke opens. Only here, where he is not flying; a missile that misses is not worth the wait. 1 the rest of the time
  get slow() {
    if (!this.riding) return 1;
    if (this.hit) { if (this.came === 'MISSED') return 1; const k = Math.min(1, Math.max(0, (this.hit - 0.12) / 0.6)); return RIDE.slow + (1 - RIDE.slow) * k * k * (3 - 2 * k); }
    const s = this.says(); if (!(s.dist < 700) || s.secs > 0.55) return 1;
    return RIDE.slow + (1 - RIDE.slow) * Math.min(1, Math.max(0, (s.secs - 0.12) / 0.43));
  }
  // what the display says of it (hud.ride): the same object each time
  says(tip = '') {
    const s = this._says ??= { pos: null, dist: 0, secs: 0, left: 1, name: '', word: '', since: 0, tip: '' }, m = this.m, e = this.e;
    s.pos = this.at; s.word = this.hit ? this.came : ''; s.since = this.hit; s.tip = tip; s.name = e?.ace ? e.k?.tag ?? '' : e?.ship ? (e.k?.name ?? '').toUpperCase() : e?.k?.tag || '';
    if (this.hit || !m?.target?.pos) { s.dist = s.secs = s.left = 0; return s; }
    _b.subVectors(m.target.pos, m.pos); s.dist = _b.length();
    const close = (m.speed * m.dir.dot(_b) - (m.target.vel ? m.target.vel.dot(_b) : 0)) / Math.max(s.dist, 1);
    s.secs = s.dist / Math.max(close, 60); s.left = Math.min(1, s.dist / this.far); return s;
  }
  tick(dt) {
    const C = this.combat;
    if (this.riding) return;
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
    if (this.flight.shift.lengthSq() > 0) { this.eye.add(this.flight.shift); this.spot.add(this.flight.shift); }
    if (this.hit) { this.hit += dt; if (this.hit > KC.after) return this.end('hit'); }
    // (the missile's place in the pool may have been taken by another by now: it is ours only while it is after the same jet)
    else if (!this.m.alive || !this.m.mine || (this.m.target !== this.e && this.e.alive)) { if (this.e.alive) return this.end('miss'); this.hit = dt; this.spot.copy(this.e.pos); }
    else if (!this.e.alive) { this.hit = dt; this.spot.copy(this.e.pos); }
    if (this.t > KC.lead + 1.2) return this.end('time');
    if (!this.safe()) return this.end('danger');
    this._see(dt);
  }
  _see(dt = 0) {
    if (!this.hit) { this.eye.copy(this.m.pos).addScaledVector(this.m.dir, 2.4); this.eye.y += 0.5; this.dir.copy(this.m.dir); }
    else this.eye.addScaledVector(this.dir, 40 * dt);          // (it is gone: the picture drifts on into the smoke)
    if (this.hit) this.at.copy(this.spot).lerp(this.e.pos, 0.35); else this.at.copy(this.e.pos);
  }
  end(why) { if (!this.on) return; if (this.riding) this.spent = true; this.on = this.riding = false; this.m = this.e = null; this.onEnd?.(why); }
  look(camera, aspect) {
    _a.copy(this.eye).addScaledVector(this.dir, 100);
    _b.subVectors(this.at, this.eye);
    if (_b.dot(this.dir) > 1) _a.lerp(_b.normalize().multiplyScalar(100).add(this.eye), 0.7);
    camera.position.copy(this.eye); camera.up.set(0, 1, 0); camera.lookAt(_a);
    // (the blast is felt: the view opens a little and trembles, and is still again in a third of a second)
    if (this.riding && this.came && this.came !== 'MISSED') { const k = Math.exp(-this.hit * 7) * (this.feel ?? 1), t = this.hit * 60; _b.set(Math.sin(t * 1.3), Math.sin(t * 1.7 + 1), Math.sin(t * 1.1 + 2)).multiplyScalar(0.014 * k); camera.rotation.x += _b.x; camera.rotation.y += _b.y; camera.rotation.z += _b.z; this.wide = 5 * k; } else this.wide = 0;
    camera.fov = (aspect < 1 ? 62 : 44) + this.wide; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
}

// `o`: { game, flight, combat, rig, world }. main.js hands the jet `hands` in place of the player's while it is `on`, and leaves the display off.
export function makeKillCam({ game, flight, combat, rig, world }) {
  let view = null;
  const K = new KillCam({
    flight, combat,
    onCut: () => { if (K.riding && told < 9) { told = 9; game.store.set('ride-told', '9'); } view = rig.mode; rig.mode = 'chase'; world.reset = true; document.body.classList.add('killcam'); document.body.classList.toggle('riding', K.riding); if (K.riding) { K.feel = rig.feel; emit('ride'); } },
    onEnd: () => {
      if (view && rig.mode === 'chase') rig.mode = view;          // (unless the player has just chosen another view)
      view = null; rig.started = false; world.reset = true; document.body.classList.remove('killcam', 'riding');
    },
  });
  // (one button in Settings that says how it stands and changes it)
  const b = document.getElementById('killcam-next');
  const set = v => { K.wanted = v; game.store.set('killcam', v ? '1' : '0'); if (b) { b.textContent = v ? 'On' : 'Off'; b.setAttribute('aria-pressed', String(v)); } };
  b?.addEventListener('click', () => { set(!K.wanted); game.sound?.click?.(); });
  set(game.store.get('killcam', '0') === '1');
  on('tick', dt => {
    const s = game.controls?.state;
    if (s && !game.photo?.on && game.mode !== 'school' && K.ride(dt, s.missileHold ?? 0, Math.hypot(s.x, s.y))) return;
    if (game.mode !== 'proving') K.tick(dt);
  });
  // while it rides: the motor in the hands, faint, and more of it as the end comes; then the blow
  let hum = 0;
  K.onStrike = came => emit('ride:end', came, K.e);          // (what is heard and felt of it: arsenal.js, hurt-show.js)
  on('tick', dt => { if (!K.riding || K.hit || (hum -= dt) > 0) return; const s = K.says(), k = 1 - Math.min(1, s.secs / 3); hum = 0.11; game.haptics?.pulse?.(0.05 + 0.2 * k * k, 0.12 + 0.3 * k, 130); });
  // (main.js asks for this in place of the display, whenever the display is on)
  K.show = (hud, camera, now) => { if (K.riding) hud.ride(K.says(K.rides < 4 && !K.hit ? 'Let go to come back' : ''), camera, now); };
  // (told twice, on the fourth missile of a flight, to someone who has never done it)
  let told = +(game.store.get('ride-told', '0') ?? 0) || 0, sent = 0;
  on('launch', m => {
    if (!m?.mine || m.by || m.quiet || told > 1 || game.mode === 'school' || ++sent !== 4 || !K.clear()) return;
    told++; game.store.set('ride-told', String(told)); game.toast?.(`Keep ${game.controls?.pad ? 'Circle' : typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'Missile' : 'F'} down to ride along`, 'info');
  });
  on('landing:begin', () => K.end('landing'));
  on('hit', () => K.end('danger'));
  on('begin', () => { K.end('begin'); K.last = -1e9; sent = 0; });
  on('end', () => K.end('end'));
  on('camera', camera => { if (K.on) K.look(camera, world.width / world.height); });
  return K;
}
