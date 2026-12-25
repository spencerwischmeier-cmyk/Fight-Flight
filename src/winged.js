// The submarine's winged missiles: `kind: 'winged'`. Each is a small unmanned aircraft with a warhead: thrown up out of its
// well on a booster, it noses over, comes down to fifty metres and flies in a straight line at 700 km/h to what it was sent
// at. It does not dodge and does not shoot; it is dark on top and low over a dark sea, so it is hard to find from above and
// easy to catch from behind. It must be shot down before it arrives.
//
// News: 'winged:near' (e, metres left), 'winged:hit' (e, how many still fly: one got through), 'winged:down' (e, how many still fly, by).
import * as THREE from 'three';
import { game } from './game.js';
import { addKind, pointAlong } from './foe-kinds.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), rnd = (k = 1) => (Math.random() * 2 - 1) * k;
export const CRUISE = 194, LOW = 50, BOOST = 2.6, NEAR = 6500;          // its speed (m/s), how high it flies (m), seconds on the booster, how far off 'winged:near' says it is
const FEEL = [0, 1.5, 3.5, 6, 9];          // (it looks at the ground this many seconds ahead)
const _w = new THREE.Vector3(), _p = new THREE.Vector3();

export const WINGED = addKind({
  id: 'winged', name: 'Winged missile', many: 'winged missiles', tag: 'WINGED', armour: 45, speed: 0.68, turn: 0.3, size: 0.9, tint: [1, 1, 1], gap: 1,
  brain: 'winged', fire: 0, hold: 1, fireRange: 0, fireCone: 0, evade: false, flareAt: 0, flareEvery: 0.35, spoof: 0, score: 150,
  bank: 0.8, roll: 2, burner: false, fall: [0.25, 0.4], pieces: 3, own: flies, lost: down,
});
export const wingedLeft = C => { let n = 0; for (const e of C.enemies) if (e.alive && e.kind === 'winged') n++; return n; };

// Send one off. from: where it leaves (a THREE.Vector3), or { x, y, z }; dir: which way it is thrown (left out: it is already
// on its way, low and at speed). to: { x, z, y? }, or anything with a `pos` that moves (a ship): it follows that. Returns it, or null.
export function sendWinged(C, from, dir, to) {
  const e = C.spawn(1, { kind: 'winged', bearing: 0, distance: 9000 })[0]; if (!e) return null;
  const at = to?.pos ?? to ?? C.player.pos;
  e.pos.set(from.x, from.y ?? LOW, from.z); e.gx = at.x; e.gz = at.z; e.hasGoal = false; e.cooldown = 1e9; e.hunt = null;
  if (dir) e.fwd.copy(dir).normalize(); else e.fwd.set(at.x - from.x, 0, at.z - from.z).normalize();
  e.speed = dir ? 24 : CRUISE; e.vel.copy(e.fwd).multiplyScalar(e.speed); e.bank = 0; pointAlong(e.fwd, 0, e.right, e.quat);
  const w = e.wing = { t: dir ? 0 : 99, to: to?.pos ? to : null, y: at.y ?? to?.y ?? 0, near: false, puff: 0, left: 1e9 };
  void w; e.dist = e.pos.distanceTo(C.player.pos);
  return e;
}

function flies(C, e, dt) {
  const w = e.wing ??= { t: 99, to: null, y: 0, near: false, puff: 0, left: 1e9 }, G = C.ground;
  e.dist = e.pos.distanceTo(C.player.pos); w.t += dt;
  if (w.to?.pos && w.to.alive !== false) { e.gx = w.to.pos.x; e.gz = w.to.pos.z; }
  const dx = e.gx - e.pos.x, dz = e.gz - e.pos.z, far = Math.hypot(dx, dz) || 1, boost = w.t < BOOST;
  if (boost) {
    // on the booster: up and forward, a column of white smoke under it
    e.speed += 62 * dt; _w.copy(e.fwd); _w.y = Math.max(_w.y, 0.55); _w.normalize(); C._steer(e.fwd, _w, 0.5 * dt);
    if ((w.puff -= dt) <= 0) { w.puff = 0.07; _p.copy(e.pos).addScaledVector(e.fwd, -8); C._spawn('smoke', _p, rnd(4) - e.fwd.x * 14, rnd(3) - 4, rnd(4) - e.fwd.z * 14, 2.6 + Math.random(), 4, 22); C._spawn('flash', _p, e.vel.x, e.vel.y, e.vel.z, 0.08, 2, 5); }
  } else {
    e.speed += (CRUISE - e.speed) * Math.min(1, dt * 0.8);
    let floor = 0; if (G) for (const s of FEEL) floor = Math.max(floor, G(e.pos.x + e.vel.x * s, e.pos.z + e.vel.z * s));
    const y = far < 900 ? Math.max(w.y + 6, 6) : floor + LOW, climb = clamp((y - e.pos.y) * 0.7, -70, 85) / Math.max(e.speed, 60);
    _w.set(dx / far, 0, dz / far).multiplyScalar(Math.sqrt(1 - Math.min(0.5, climb * climb))); _w.y = climb; _w.normalize();
    C._steer(e.fwd, _w, (w.t < 12 ? 0.6 : 0.4) * dt);
  }
  const side = (e.fwd.z * dx - e.fwd.x * dz) / far;          // (how far off its nose the target is, right positive: it leans into the turn)
  e.bank += ((boost ? 0 : clamp(-side * 1.6, -0.7, 0.7)) - e.bank) * Math.min(1, dt * 2);
  e.burn += ((boost ? 1 : 0) - e.burn) * Math.min(1, dt * 5);
  e.vel.copy(e.fwd).multiplyScalar(e.speed); e.pos.addScaledVector(e.vel, dt);
  const land = G ? Math.max(0, G(e.pos.x, e.pos.z)) : 0; if (e.pos.y < land + 8 && !(far < 900)) e.pos.y = land + 8;
  pointAlong(e.fwd, e.bank, e.right, e.quat);
  if (!w.near && far < NEAR) { w.near = true; C.emit('winged:near', e, far); }
  // there: closer than fifty metres, or going away again
  if (!boost && (far < 50 || (far < 400 && far > w.left))) {
    const sea = land <= 0; e.pos.y = Math.max(e.pos.y, land + 4); C.explode(e.pos, 2.2); C.groundBlast?.(e.pos, 1.8, sea);
    try { game.sound?.play?.('bigBoom', { pos: e.pos, gain: 0.9, ref: 1800 }); } catch (err) { /* only sound */ }
    C.remove(e); C.toast('One got through', 'bad'); C.emit('winged:hit', e, wingedLeft(C));
    return;
  }
  w.left = far;
  if (e.hp < e.maxHp) C._wear(e);
}
function down(C, e, by) { C.explode(e.pos, 1.5); C.emit('winged:down', e, wingedLeft(C), by); }
