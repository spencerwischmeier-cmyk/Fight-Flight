// The kill camera's judgement, in plain Node with the real fight: when it cuts, when it must not, and that it lets go.
// usage: node tools/killcamtest.node.mjs
import * as THREE from 'three';
import { Flight } from '../src/flight.js';
import { Combat, PLAYER_TARGET } from '../src/combat.js';
import { KillCam, KC } from '../src/killcam.js';

let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
{ let n = 3; Math.random = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dt = 1 / 60, still = { x: 0, y: 0, yaw: 0, boost: 0, brake: 0, level: false, highG: false, gun: false };
function set(up = 3000) {
  const flight = new Flight({ pitch: 0, pos: [25600, up, 38400] });
  const jet = { far: {}, paint: { map: null, orm: null }, scene: new THREE.Scene() };
  const combat = new Combat({ jet, world: { noise: null, cloudAt: () => 0, cloudBetween: () => 0 }, flight });
  const ends = []; let cuts = 0, now = 0;
  const K = new KillCam({ flight, combat, onCut: () => cuts++, onEnd: w => ends.push(w) });
  combat.setEnabled(false); K.wanted = true;
  const camera = new THREE.PerspectiveCamera();
  const place = (kind, x, y, z, turned = false) => { const [e] = combat.spawn(1, { kind, hold: 999 }); e.pos.set(x, y, -z).applyQuaternion(flight.quat).add(flight.pos); e.fwd.copy(flight.forward).multiplyScalar(turned ? -1 : 1); e.vel.copy(e.fwd).multiplyScalar(e.speed); e.hp = 40; e.cx = e.fwd.x; e.cz = e.fwd.z; e.k = { ...e.k, spoof: 0, evade: false }; return e; };
  const shoot = e => combat._launch(flight.pos.clone().addScaledVector(flight.forward, 12), flight.forward, 400, e, true);
  const run = (secs, each) => { let on = 0, wild = 0; for (let i = 0; i < secs * 60; i++) { flight.update(dt, K.on ? K.hands : still); combat.update(dt, still, now); now += dt; K.tick(dt); each?.(i); if (K.on) { on++; K.look(camera, 2); if (![...camera.position, ...camera.quaternion].every(Number.isFinite) || camera.position.distanceTo(flight.pos) < 5) wild++; } } return { on: on / 60, wild }; };
  return { flight, combat, K, place, shoot, run, ends, get cuts() { return cuts; }, get now() { return now; } };
}
{
  const S = set(), e = S.place('ace', 0, 0, 2200); S.shoot(e);
  const r = S.run(8);
  check('an ace about to be shot down is seen from the missile', S.cuts === 1 && !e.alive, `${r.on.toFixed(2)} s, over with "${S.ends[0]}"`);
  check('for a second and a half or so, and then back', r.on > 0.8 && r.on < 2 && S.ends[0] === 'hit' && r.wild === 0);
  const f = S.place('ace', 0, 0, 2200); S.shoot(f); S.run(8);
  check('not twice in a minute', S.cuts === 1 && !f.alive);
  S.run(KC.every); const g = S.place('ace', 0, 0, 2200); S.shoot(g); S.run(8);
  check('but again after it', S.cuts === 2);
}
{ const S = set(); S.K.wanted = false; S.shoot(S.place('ace', 0, 0, 2200)); S.run(8); check('off means off', S.cuts === 0); }
{ const S = set(); S.place('fighter', 4000, 0, 9000); S.shoot(S.place('fighter', 0, 0, 2200)); S.run(6); check('not for any fighter while there are others', S.cuts === 0); }
{ const S = set(); S.shoot(S.place('fighter', 0, 0, 2200)); S.run(6); check('for the last of them, yes', S.cuts === 1); }
{ const S = set(); S.place('fighter', 0, 0, -2500); S.shoot(S.place('ace', 0, 0, 2200)); S.run(3); check('not with an enemy behind', S.cuts === 0); }
{ const S = set(); S.shoot(S.place('ace', 0, 0, 2200)); S.combat._launch(S.flight.pos.clone().addScaledVector(S.flight.forward, -6000), S.flight.forward, 500, PLAYER_TARGET, false); S.run(4); check('not with a missile coming in', S.cuts === 0); }
{ const S = set(300); S.shoot(S.place('ace', 0, 0, 2200)); S.run(4); check('not low down', S.cuts === 0); }
{
  const S = set(); S.shoot(S.place('ace', 0, 0, 2200)); let sent = false;
  S.run(5, () => { if (S.K.on && !sent) { sent = true; S.combat._launch(S.flight.pos.clone().addScaledVector(S.flight.forward, -4000), S.flight.forward, 500, PLAYER_TARGET, false); } });
  check('a missile fired meanwhile ends it at once', S.cuts === 1 && S.ends[0] === 'danger');
}
{ const S = set(); S.flight.bank = 1; S.flight._sync(); S.shoot(S.place('ace', 0, 0, 2200)); const y = S.flight.pos.y; let bank = 9; S.run(5, () => { if (S.K.on) bank = Math.abs(S.flight.bank); }); check('the jet is flown level meanwhile', bank < 0.25 && Math.abs(S.flight.pos.y - y) < 260, `${(bank * 57.3).toFixed(0)} degrees of bank left`); }
// ---- riding the missile: the control kept down after firing, whatever the setting says
{
  const go = (up, secs, { held = i => i / 60, stick = () => 0, before = () => {}, during = () => {} } = {}) => {
    const S = set(up); S.K.wanted = false; const e = S.place('fighter', 0, 0, 3600); before(S, e); S.shoot(e); S.combat.player.ammo--; let rode = 0, first = -1, gap = 0, leap = 0, close = 1e9; const was = new THREE.Vector3();
    S.run(secs, i => { during(S, i, e); if (S.K.ride(dt, held(i), stick(i))) { if (first < 0) first = i / 60; else leap = Math.max(leap, S.K.eye.distanceTo(was)); was.copy(S.K.eye); rode++; close = Math.min(close, S.K.eye.distanceTo(e.pos)); if (!S.K.hit && S.K.m.pos.distanceTo(e.pos) > 280) gap = Math.max(gap, S.K.eye.distanceTo(S.K.m.pos)); } });
    return { S, e, rode: rode / 60, first, gap, leap, close };
  };
  const a = go(3000, 8);
  check('kept down, the view goes with the missile until it strikes, and a moment longer', a.S.cuts === 1 && !a.e.alive && a.rode > 1.2 && a.S.ends[0] === 'hit' && a.first > 0.6, `from ${a.first.toFixed(2)} s for ${a.rode.toFixed(1)} s, then "${a.S.ends[0]}"`);
  check('...right behind it, and never leaping', a.gap < 14 && a.leap < 40, `${a.gap.toFixed(0)} m at most, ${a.leap.toFixed(0)} m a frame`);
  check('...and the blast is seen from outside it', a.close > 80 && a.close < 200, `${a.close.toFixed(0)} m from him at the nearest`);
  check('one ride a press', a.S.ends.length === 1);
  { // what the display says of it, and how fast time goes
    const secs = [], slow = [], words = new Set(); let real = 0, long = 0;
    const s = go(3000, 8, { during: S => { const K = S.K; if (!K.riding) return; const q = K.says(), w = K.slow; if (q.word) words.add(q.word); else secs.push(q.secs); slow.push(w); real += dt / w; long += dt; } });
    let falls = 0; for (let i = 1; i < secs.length; i++) if (secs[i] <= secs[i - 1] + 0.05) falls++;
    check('the display counts down to the strike and says what came of it', secs[0] > 1 && secs.at(-1) < 0.25 && falls > secs.length * 0.95 && [...words].join() === 'DOWN', `${secs[0].toFixed(1)} s to ${secs.at(-1).toFixed(2)}, ${[...words].join()}`);
    let leap = 0; for (let i = 1; i < slow.length; i++) leap = Math.max(leap, Math.abs(slow[i] - slow[i - 1]));
    check('the strike is seen slowly, and time comes back by itself', Math.min(...slow) < 0.4 && slow[0] === 1 && slow.at(-1) > 0.95 && leap < 0.12 && real - long < 2.2 && s.S.K.slow === 1, `down to ${Math.min(...slow).toFixed(2)}, ${(real - long).toFixed(1)} s longer, ${leap.toFixed(2)} a frame at most`);
  }
  const b = go(3000, 4, { held: i => (i < 24 ? i / 60 : 0) }); check('a press that is no more than firm shows nothing', b.S.cuts === 0);
  const c = go(3000, 4, { held: i => (i < 75 ? i / 60 : 0) }); check('let go, he is back at once', c.S.cuts === 1 && c.S.ends[0] === 'let go' && c.rode < 0.8);
  const d = go(3000, 4, { stick: i => (i > 70 ? 0.9 : 0) }); check('so he is with a push of the stick, and stays there', d.S.ends.join() === 'stick' && d.S.cuts === 1);
  const f = go(200, 4); check('not close to the ground', f.S.cuts === 0);
  const k = go(3000, 8, { during: (S, i) => { if (i === 90) for (const m of S.combat.missiles) if (m.alive) m.target = null; } }); check('one that loses him: a moment, and back', k.e.alive && k.S.ends.join() === 'hit' && k.rode < 1.9, `${k.rode.toFixed(1)} s`);
  const g = go(3000, 5, { during: (S, i) => { if (i === 60) S.combat._launch(S.flight.pos.clone().addScaledVector(S.flight.forward, -6000), S.flight.forward, 500, PLAYER_TARGET, false); } }); check('a missile coming in ends it', g.S.ends[0] === 'danger' && g.S.cuts === 1);
}
console.log(fails ? `${fails} FAILED` : 'all checks passed');
process.exit(fails ? 1 : 0);
