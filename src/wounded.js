// A hurt jet flies hurt (round 12). hits.js shows three stages of it (a thin white trail, black smoke, fire and a wing that
// drops) and this file flies them: wider turns, less speed, a shake, a pull toward the low wing. At black smoke its pilot makes
// up his mind, once:
//   ''        he fights on, as well as the aircraft lets him
//   'home'    he breaks off and runs for home, low and smoking, and says so; a friend with nothing better to do comes at the
//             player to give him time. Left to go he is "driven off" for half his points; the player may as well finish him.
//             Only where he may leave: the waves of free flight, or spawn's `leaves: true`. A mission's enemies never do.
//   'spite'   he turns and flies straight at the player. Hurt as he is he cannot follow a hard turn, and for the last second
//             he does not even try:                                              answer: shoot first, or break across him
// combat.js calls in here; C is the fight (Combat). A named ace (duels.js) never leaves, and is hurt only half as much.
// News: 'enemy:home' (e), 'enemy:cover' (who, whom), 'enemy:spite' (e), 'driven' (e, points): he got away.
import * as THREE from 'three';
import { game, on } from './game.js';
import { stageOf } from './hits.js';
import { HIT } from './weapon-data.js';

// What each stage leaves him: share of his turn, share of his speed, and how much he shakes (radians off his line).
export const HURT = [{ turn: 1, speed: 1, shake: 0 }, { turn: 0.92, speed: 0.97, shake: 0 }, { turn: 0.76, speed: 0.88, shake: 0.03 }, { turn: 0.56, speed: 0.78, shake: 0.07 }];
// What they make up their minds to, by level (shares; the rest fight on), and how many may come to cover one who runs.
export const MIND = { easy: { home: 0.6, spite: 0, cover: 1 }, normal: { home: 0.5, spite: 0.14, cover: 1 }, hard: { home: 0.42, spite: 0.24, cover: 2 } };
export const AWAY = 6500;          // he is gone when he is this far from the player (m), or after a minute at more than half of it
export const RAM = { told: 2.7, near: 24, blind: 430, secs: 13, hit: 1 };          // a ram: how close is a hit (m), from where he flies on straight (m), how long he tries, and what it does (missile hits); told: the least seconds between his saying so and the hit, even nose to nose
const _d = new THREE.Vector3();
const out = { rate: 1, want: 300 };

// Once a step for a jet that is not a ship: how far gone it is, and the moment its pilot decides. (_fly reads e.wound no more than this file's flies() does.)
export function wounds(C, e) {
  const s = stageOf(e);
  if (s === e.wound) return;
  e.wound = s;
  if (s < 2 || e.made || !e.k.burner || e.ace || e.route) return;
  e.made = true;
  const M = MIND[C.level.id] ?? MIND.normal, r = Math.random();
  let running = 0, ramming = 0;
  for (const o of C.enemies) if (o.alive && o !== e) { if (o.mood === 'home') running++; if (o.mood === 'spite') ramming++; }
  if (r < M.spite) { if (!ramming && !C.player.dead && e.dist < 5000 && e.dist > RAM.told * (360 + C.player.speed)) spite(C, e); }
  else if (r < M.spite + M.home && e.leaves && running < 2) goHome(C, e);
}

export function goHome(C, e) {
  const P = C.player, x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z, h = Math.hypot(x, z) || 1;
  // home is the way he came from, but never past the player: whichever of the two is more away from him counts for more
  let hx = x / h * 1.2 - e.cx, hz = z / h * 1.2 - e.cz; const l = Math.hypot(hx, hz);
  if (l < 0.3) { hx = x / h; hz = z / h; } else { hx /= l; hz /= l; }
  e.mood = 'home'; e.moodT = 0; e.homeX = hx; e.homeZ = hz; e.mv = ''; e.twist = 0; e.jink = 0; e.way = ''; e.prey = null; e.state = 'attack'; e.low = 130;
  e.k = { ...e.k, tag: 'RUNNING' };          // (what the box round him says; the numbers are his kind's still)
  // (the fight had chosen him for the player, who is not even pointing at him: it chooses again, somebody who still fights)
  if (C.target === e && !C.picked && x * P.fwd.x + z * P.fwd.z < 0.7 * h) { C.target = null; C.lock = 0; C.locked = false; }
  C.emit('enemy:home', e);
  // his friends: the nearest that is whole and free comes straight at the player
  let left = (MIND[C.level.id] ?? MIND.normal).cover;
  while (left-- > 0) {
    let best = null, bd = 7000 * 7000;
    for (const o of C.enemies) {
      if (!o.alive || o === e || o.ship || !o.k.burner || o.k.brain !== 'dogfight' || o.wound > 1 || o.mood || o.route || o.guard > C.now) continue;
      const d = o.pos.distanceToSquared(P.pos); if (d < bd) { bd = d; best = o; }
    }
    if (!best) break;
    best.guard = C.now + 12; best.way = 'press'; best.wayT = 0; best.fired = false; best.prey = null; best.cooldown = Math.min(best.cooldown, C.fair.lock + 0.3);          // (the rules for every missile still hold)
    C.emit('enemy:cover', best, e);
  }
}

// Running: writes the goal, returns the speed he wants; 0 when he has got away and is out of the fight.
export function runsHome(C, e, dt, goal) {
  const G = C.ground, t = e.moodT += dt;
  if (e.dist > (e.k.away ?? AWAY) || (t > 60 && e.dist > AWAY / 2)) { drivenOff(C, e); return 0; }
  const wave = Math.sin(t * 0.9 + e.orbit) * (e.dist < 1800 ? 900 : 260), x = e.homeX, z = e.homeZ;          // (followed close, he swings from side to side as well as he can)
  goal.set(e.pos.x + x * 2600 - z * wave, 0, e.pos.z + z * 2600 + x * wave);
  const land = G ? Math.max(0, G(e.pos.x, e.pos.z), G(e.pos.x + e.vel.x * 4, e.pos.z + e.vel.z * 4)) : 0;
  goal.y = e.pos.y + Math.max(-900, Math.min(500, (land + 190 - e.pos.y) * 1.5));
  return 350;
}
// Waiting to be met (an ace who has offered a duel: calls.js): round and round where he was sent, in no hurry.
export function waits(C, e, goal) {
  const x = e.pos.x - e.homeX, z = e.pos.z - e.homeZ, a = Math.atan2(z, x) + 0.7;
  goal.set(e.homeX + Math.cos(a) * 1000, e.pos.y, e.homeZ + Math.sin(a) * 1000);
  return 250;
}
function drivenOff(C, e) {
  const pay = Math.round(e.score / 2);
  C.player.score += pay;
  if (C.target === e) { C.target = null; C.lock = 0; C.locked = false; }
  C.emit('driven', e, pay);
  C._clear(e);
  if (C.alive === 0) C.waveTimer = 4.2;
  if (C.alive === 0 && C.enabled) { const own = C.calls?.over(); C.toast(own ?? `Last one driven off: wave cleared${C.calls?.cleared(C.wave) ?? ''}`, 'good'); if (!C.calls?.busy) C.emit('clear'); } else C.toast(`Driven off: +${pay}`, 'good');
}

export function spite(C, e) {
  e.mood = 'spite'; e.moodT = 0; e.mv = ''; e.twist = 0; e.jink = 0; e.way = ''; e.prey = null; e.state = 'attack';
  C.toast('He means to ram you', 'bad'); C.emit('enemy:spite', e);
}
// Ramming: writes the goal, returns the speed he wants; 0 when it is over, one way or the other.
export function rams(C, e, dt, toP, dist, goal) {
  const P = C.player, along = toP.dot(e.fwd), t = e.moodT += dt;
  if (dist < RAM.near && !P.dead && P.invuln <= 0) {
    C.hitFrom.copy(toP).multiplyScalar(-1 / Math.max(dist, 1)); C._breather(); if (C.threat) { C.threat = null; C.emit('threat', null, 'hit'); }          // (after a hit nobody launches or arrives for a while, as after a missile's)
    C._hurt(HIT * C.level.hit * RAM.hit * (C.up?.hit ?? 1));
    C._kill(e, 'ram'); return 0;
  }
  if (P.dead || t > RAM.secs || (t > 3 && dist < 1200 && along < 0)) {          // (he has missed: he has nothing left but the way home, if he may go)
    e.mood = ''; if (e.leaves) goHome(C, e);
    return 0;
  }
  if (dist < RAM.blind && along > 0.5 * dist) goal.copy(e.pos).addScaledVector(e.fwd, 2000);
  else goal.copy(P.pos).addScaledVector(P.vel, Math.min(2.6, dist / Math.max(200, _d.copy(e.vel).sub(P.vel).length())));
  return 360;
}

// How a hurt jet takes the turn and the speed it asked for; also shakes it, and pulls it toward the wing that drops.
export function flies(C, e, rate, want) {
  const s = e.wound; out.rate = rate; out.want = want;
  if (!s) return out;
  const H = HURT[s], half = e.ace ? 0.5 : 1;
  out.rate = rate * (1 - (1 - H.turn) * half); out.want = Math.max(Math.min(want, 205), want * (1 - (1 - H.speed) * half));
  if (H.shake && e.mood !== 'spite') {          // (one who rams holds steady: he means it)
    const a = H.shake * half, t = C.now * 3.4 + e.orbit * 2, side = s === 3 ? e.side * a * 0.8 : 0, w = Math.sin(t) * a - side, r = e.right;          // (e.side: the wing hits.js drops; positive is the left)
    e.awayX += r.x * w; e.awayZ += r.z * w; e.awayY += (Math.sin(t * 1.7) - (s === 3 ? 0.6 : 0)) * a * 0.7;
  }
  return out;
}

// ---- what is said of it: words until they are recorded
export const LINES = {
  eHome: 'I am hit. I am going home.',
  eCover: 'Go, go. I will keep him busy.',
  eSpite: 'Then you are coming with me.',
  driven: 'He is running for home, Ember One. Let him go or finish him.',
};
const say = (key, who, o) => game.sound?.say?.(key, { who, text: LINES[key], ...o });
let told = 0;          // (Sundial explains it twice a session, not every time)
on('enemy:home', () => { say('eHome', 'enemy', { pri: 3, every: 20, wait: 0.5, ttl: 3 }); if (told < 2) { told++; say('driven', 'awacs', { pri: 2, every: 60, wait: 2.5, ttl: 6 }); } });
on('enemy:cover', () => say('eCover', 'enemy', { pri: 3, every: 30, wait: 1.6, ttl: 4 }));
on('enemy:spite', () => say('eSpite', 'enemy', { pri: 5, every: 8, ttl: 2.5 }));
