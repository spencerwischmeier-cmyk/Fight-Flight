// How the enemy's fighter pilots fly (round 10): a handful of moves, each begun for a reason the player can see and
// learn, and each open to an answer. combat.js asks choose() which one fits where a jet is and how hurt it is, and
// fly() where to point it while the move lasts. No page and no picture in here: tools/weaponmovetest.node.mjs flies it.
//
//   break     locked by the player: a hard turn across his nose               answer: wait, it comes out slow
//   scissors  the player close behind it: it slows and swings from side to side, to have him slide past
//                                                                              answer: slow down as well
//   dive      slow or badly hurt: down for speed, burner lit                   answer: follow, it must pull out
//   yoyo      coming in too fast from the side: up over the turn, then down    answer: turn under it as it climbs
//   drag      locked with a friend near: it runs past the friend, who waits    answer: go for the friend
//   cloud     chased, with a cloud in reach (cover.js): into it, round, and out somewhere else   answer: do not follow; watch the edges
//   (an ace's favourite, one for each ace, the same every time)
//   over      up and over the top, to come down on whoever was behind it
//   cut       chops its engine, rears up on its tail (e.rear: _fly in combat.js) and drops back past the player
//   roll      a wide barrel roll round its own path
//   (a named ace's last, once, when he is nearly beaten: src/duels.js)
//   curtain   every flare at once, then up and over                             answer: turn away from under him, lock him again as he comes down
//   deck      down to the water, and away flat out, swinging low from side to side  answer: follow him down with the gun
//   headon    round and straight at the player                                  answer: shoot first, or break across him
// And two fighters sent together work as a pair (bracket): while one is ahead of the player the other goes round
// behind, and the other way about.
import * as THREE from 'three';
import { sunOf } from './cover.js';

const UP = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3();
export const TRICKS = ['over', 'cut', 'roll'];
export const MOVES = ['break', 'scissors', 'dive', 'yoyo', 'drag', 'cloud', ...TRICKS];

// What a level's pilots know, how long each waits between moves (seconds: least, and up to so much more), how many may
// be in one at once (so the sky can be read), and how much harder than usual they turn in it.
export const PILOTS = {
  easy: { know: ['break', 'dive'], wait: [14, 8], most: 1, turn: 1, pairs: false },
  normal: { know: ['break', 'dive', 'scissors', 'yoyo', 'cloud'], wait: [9, 6], most: 2, turn: 1.05, pairs: true },
  hard: { know: ['break', 'dive', 'scissors', 'yoyo', 'drag', 'cloud'], wait: [5, 4], most: 4, turn: 1.12, pairs: true },
};
// how long each may last (seconds)
export const LASTS = { break: 2.4, scissors: 5.6, dive: 3.6, yoyo: 3.8, drag: 6, cloud: 15, over: 4.6, cut: 2.6, roll: 2.8, curtain: 4.6, deck: 11, headon: 7 };

// Which move fits? s, the situation: dist (m to the player), off (cosine of how far off the jet's nose the player is),
// nose (the same for the jet off the player's nose), same (how far the two point the same way), closing (m/s),
// locked (the player's lock is building on it), hurt (share of its armour left), speed (m/s, as a fighter's), high
// (m over the land), friend (another jet is near enough to run to), cloud (there is one to hide in). '' when none does.
export function choose(e, s, know) {
  const ace = !!e.trick, k = m => know.includes(m);
  if (s.cloud && k('cloud')) return 'cloud';
  if (s.nose > 0.75 && s.dist < 2400 && (s.locked || s.dist < 1400) && ace) return e.trick;
  if (s.locked && s.nose > 0.85 && s.dist < 4200) { if (k('drag') && s.friend && s.dist > 900) return 'drag'; if (k('break')) return ace ? '' : 'break'; }
  if (k('scissors') && s.nose > 0.8 && s.same > 0.35 && s.dist < 1200) return 'scissors';
  if (k('dive') && s.high > 1700 && (s.speed < 188 || (s.hurt < 0.45 && s.nose > 0.3))) return 'dive';
  if (k('yoyo') && s.dist > 450 && s.dist < 1900 && s.off > 0.5 && s.closing > 45 && s.nose < 0.35 && s.high > 700) return 'yoyo';
  return '';
}

// Begin a move: e.mv and what it needs to remember (which side, the way it was heading).
export function begin(e, move, toP) {
  e.mv = move; e.mvT = 0; e.mvIn = 0; e.mvFor = LASTS[move] ?? 2;
  const h = Math.hypot(e.fwd.x, e.fwd.z) || 1;
  e.mvX = e.fwd.x / h; e.mvZ = e.fwd.z / h;
  e.mvSide = e.mvX * toP.z - e.mvZ * toP.x > 0 ? 1 : -1;          // (the side the player is on: 1 is its own right. It turns into him, as pilots do)
}

// One step of the move under way: where to point (goal is written), and out: rate (times its turn), want (m/s),
// brake (m/s lost each second), over (it has finished). P: { pos, vel, fwd }; high: metres over the land; mate: who a drag runs to.
const out = { rate: 1, want: 300, brake: 0, over: false };
export function fly(e, P, high, mate, goal, dt) {
  e.mvT += dt;
  const t = e.mvT, side = e.mvSide, rx = -e.mvZ, rz = e.mvX;          // (rx, rz: to the right of the way it was heading)
  out.rate = 1; out.want = 320; out.brake = 0; out.over = t >= e.mvFor; e.twist = 0;
  switch (e.mv) {
    case 'break':
      goal.copy(e.pos).addScaledVector(_s.set(rx, 0, rz), side * 1500); goal.y += high > 1600 ? -450 : 350;
      out.rate = 1.2; break;
    case 'scissors': {
      const way = Math.floor(t / 1.4) % 2 ? -side : side;
      goal.copy(e.pos).addScaledVector(e.fwd, 500).addScaledVector(e.right, way * 1000); goal.y = e.pos.y + (high < 600 ? 150 : 0);
      out.rate = 1.1; out.want = 190; out.brake = e.speed > 175 ? 32 : 0; break;
    }
    case 'dive':
      goal.set(e.pos.x + e.mvX * 1500, e.pos.y - 1150, e.pos.z + e.mvZ * 1500);
      out.want = 370; if (high < 900) out.over = true; break;
    case 'yoyo':
      if (t < 1.5) { goal.copy(P.pos).addScaledVector(P.vel, 0.4); goal.y = Math.max(goal.y, e.pos.y) + 1100; out.want = 235; }
      else { goal.copy(P.pos).addScaledVector(P.vel, 0.7); out.want = 330; out.rate = 1.15; }
      break;
    case 'drag':
      if (!mate || !mate.alive) { out.over = true; goal.copy(e.pos).addScaledVector(e.fwd, 2000); break; }
      goal.copy(mate.pos).addScaledVector(_s.subVectors(mate.pos, e.pos).normalize(), 900); goal.y += 250;
      out.want = 345; if (e.pos.distanceToSquared(mate.pos) < 700 * 700) out.over = true; break;
    case 'cloud':          // (e.gx, e.hideY, e.gz: the cloud. Once in it: round to one side for a few seconds, and so out of another edge of it)
      if (!e.mvIn) {
        goal.set(e.gx, e.hideY, e.gz); out.want = 370; out.rate = 1.1;
        if (e.pos.distanceToSquared(goal) < 320 * 320) { const h = Math.hypot(e.fwd.x, e.fwd.z) || 1; e.mvIn = t; e.mvFor = t + 4; e.mvX = e.fwd.x / h; e.mvZ = e.fwd.z / h; }
      } else { goal.set(e.pos.x + e.mvX * 500 + rx * side * 1500, e.pos.y, e.pos.z + e.mvZ * 500 + rz * side * 1500); out.want = 300; }
      break;
    case 'curtain':
    case 'over':          // (steeply up while it comes about, never quite straight up; then down on what is under it)
      if (t < 2.7) { goal.set(e.pos.x - e.mvX * 500 + rx * side * 700, e.pos.y + 1250, e.pos.z - e.mvZ * 500 + rz * side * 700); out.want = 300; out.rate = 1.35; }
      else { goal.copy(P.pos).addScaledVector(P.vel, 0.6); out.rate = 1.25; out.want = 330; }
      break;
    case 'cut':
      goal.copy(e.pos).addScaledVector(e.fwd, 1000).addScaledVector(e.right, side * 220); goal.y = e.pos.y + 160;
      out.want = 150; out.brake = e.speed > 150 ? (t > 0.2 && t < 1.2 ? 84 : 40) : 0; break;
    case 'roll': {
      const a = t / LASTS.roll * Math.PI * 2;
      goal.copy(e.pos).addScaledVector(e.fwd, 900).addScaledVector(_s.set(rx, 0, rz), Math.cos(a) * 620 * side).addScaledVector(UP, Math.sin(a) * 620);
      if (high < 700) goal.y = Math.max(goal.y, e.pos.y + 100);
      out.rate = 1.25; out.want = 300; e.twist = -side * a; break;          // (right round, once)
    }
    case 'deck': {          // (e.lowT: _fly lets it down to eighty metres while this lasts)
      const sway = Math.sin(t * 1.5) * side * 700;
      goal.set(e.pos.x + e.mvX * 1600 + rx * sway, e.pos.y - (high - 85) * (high > 500 ? 1.6 : 2.4), e.pos.z + e.mvZ * 1600 + rz * sway);
      if (high > 500 && t < 9) e.mvFor = t + 9;          // (its time counts from when it is down)
      out.want = 385; out.rate = high > 500 ? 1.3 : 1; break;
    }
    case 'headon':
      goal.copy(P.pos).addScaledVector(P.vel, 0.8); out.want = 345; out.rate = 1.3;
      if (t > 1.5 && e.pos.distanceToSquared(P.pos) < 420 * 420) out.over = true; break;
    default: out.over = true;
  }
  if (out.over) { e.mv = ''; e.twist = 0; }
  return out;
}

// A pair's approach: with its leader in front of the player it makes for the place behind him, and with its leader
// behind it goes for the front. It writes the goal and says whether it did. (Close in, each fights as it likes.)
export function bracket(e, lead, P, dist, goal) {
  if (!lead || !lead.alive || dist < 1700 || dist > 9000) return false;
  const ahead = _s.subVectors(lead.pos, P.pos).dot(P.fwd) > 0;
  goal.copy(P.pos).addScaledVector(P.fwd, ahead ? -1300 : 2300); goal.y += 260;
  // (round him, not through him: swung wide on its own side until it is past)
  const far = Math.min(1, (dist - 1700) / 2600);
  _s.crossVectors(P.fwd, UP).normalize();
  goal.addScaledVector(_s, (_s.x * (e.pos.x - P.pos.x) + _s.z * (e.pos.z - P.pos.z) > 0 ? 1 : -1) * 1500 * far);
  return true;
}

// ---------------------------------------------------------------- whose turn it is, and from where (round 11)
// Watched from above (tools/pilotwatch.node.mjs), a wave used to end up nose to tail behind the player, on one line and
// often inside each other. Now only so many press him at once (from behind, for as long as `press` says, or until they have
// fired: then they break away, and that is the moment to turn on them). The others are never idle and never all on one side: each
// runs out to a gate of its own round the player, the emptiest there is, turns in from there, passes, and goes out again.
//   e.way: '' still arriving, 'press' on his tail, 'out' on the way to its gate, 'in' coming at him from it; e.wayT: seconds of it
export const TURNS = {
  easy: { most: 1, press: 8 },
  normal: { most: 1, press: 10 },
  hard: { most: 2, press: 12 },
};
const GATES = [-0.45, 0.45, -1.15, 1.15, -1.9, 1.9, 0], SUN = 6, GATE_OUT = 2300;          // (radians off the player's nose: a little ahead on either side, abeam, just behind the beam; m. The seventh is wherever the sun stands: turnsStep keeps it)
const sunny = { easy: 0.25, normal: 0.45, hard: 0.55 };          // (how often one who goes out goes up into the sun, when there is one)
const isPilot = e => e.alive && !e.ship && e.k.burner && e.k.brain === 'dogfight' && !e.route;
const bearing = (e, P) => { const x = e.pos.x - P.pos.x, z = e.pos.z - P.pos.z; return Math.atan2(z * P.fwd.x - x * P.fwd.z, x * P.fwd.x + z * P.fwd.z); };          // (off his nose over the ground, to the right positive)
const gap = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };

export function goOut(e, C) {
  // the emptiest gate, with a little for the one it can reach soonest
  const P = C.player, now = bearing(e, P);
  let best = 0, bs = -1e9;
  for (let i = 0; i < SUN; i++) {
    let room = 3;
    for (const o of C.enemies) if (o !== e && isPilot(o)) room = Math.min(room, gap(GATES[i], o.way === 'out' ? GATES[o.gate] : bearing(o, P)));
    const s = room - 0.95 * gap(GATES[i], now) + (i < 2 ? 0.7 : 0) - (i === e.gate ? 0.5 : 0);          // (ahead of him by choice: there he sees it)
    if (s > bs) { bs = s; best = i; }
  }
  // (or up to where the sun is, to come down out of it: one at a time)
  if (C.sun && !e.role && Math.random() < (sunny[C.level.id] ?? 0.35)) { let up = true; for (const o of C.enemies) if (o.alive && o !== e && o.gate === SUN && o.way !== 'press' && o.way !== '') up = false; if (up) best = SUN; }
  e.gate = best; e.way = 'out'; e.wayT = 0; e.fired = false;
}

// Looked at a few times a second for the whole sky.
export function turnsStep(C, dt) {
  if ((C.turnsT = (C.turnsT ?? 0) - dt) > 0) return;
  const step = 0.25 - Math.min(0, C.turnsT); C.turnsT = 0.25;
  const T = TURNS[C.level.id] ?? TURNS.normal, P = C.player;
  let pressing = 0, next = null, nd = 1e9;
  C.sun = sunOf(C); if (C.sun) GATES[SUN] = Math.atan2(C.sun.z * P.fwd.x - C.sun.x * P.fwd.z, C.sun.x * P.fwd.x + C.sun.z * P.fwd.z);
  for (const e of C.enemies) {
    if (!isPilot(e)) continue;
    if (e.prey) { e.way = ''; continue; }          // (after a friend: that is its own affair)
    if (e.mood) { e.way = ''; continue; }          // (running for home, or ramming: wounded.js)
    if (e.role) { if (e.way === 'press') pressing++; continue; }          // (one of a pair of aces: they settle it between them, pairs.js)
    e.wayT += step;
    if (e.way === 'press' && (e.fired || (e.wayT > T.press && e.dist < 2600))) goOut(e, C);
    if (e.way === '' && e.dist < 1500) { if (pressing < T.most) { e.way = 'press'; e.wayT = 0; e.fired = false; } else goOut(e, C); }
    if (e.way === 'press') { pressing++; continue; }
    if (e.way === 'in' && ((e.dist < 1300 && e.vel.dot(P.pos) - e.vel.dot(e.pos) < 0) || e.wayT > 16 || (e.wayT > 4 && e.dist < 3200 && (e.pos.x - P.pos.x) * P.fwd.x + (e.pos.z - P.pos.z) * P.fwd.z < -0.45 * e.dist))) goOut(e, C);          // (or it has only fallen in behind him, where one is enough)
    if (e.way === 'out' && e.wayT > (e.gate === SUN ? 12 : e.dist < 1200 ? 11 : 8.5)) turnIn(e, C);
    if ((e.way === 'in' || (e.wayT > 5 && e.gate !== SUN)) && e.way !== '' && e.dist < nd) { nd = e.dist; next = e; }
  }
  if (next && pressing < T.most && !P.dead) { next.way = 'press'; next.wayT = 0; next.fired = false; }
}

function turnIn(e, C) { e.way = 'in'; e.wayT = 0; if (e.gate === SUN && C.sun && (e.pos.x - C.player.pos.x) * C.sun.x + (e.pos.z - C.player.pos.z) * C.sun.z > 0) C.emit('enemy:sun', e); }

// Where that takes it: writes the goal (it holds the point just ahead of the player as it comes in) and returns the speed it wants, or 0 to leave both alone.
export function comeIn(e, C, dist, goal) {
  const P = C.player;
  if (e.way === 'out') {
    if (e.gate === SUN && C.sun) {          // (up to where the sun stands, seen from him: as high as it is, but never so high that it is another fight)
      const S = C.sun, k = 2700 / (Math.hypot(S.x, S.z) || 1);
      goal.set(P.pos.x + P.vel.x * 2 + S.x * k, P.pos.y + Math.min(1900, Math.max(350, S.y * k)), P.pos.z + P.vel.z * 2 + S.z * k);
      if (e.wayT > 1.5 && e.pos.distanceToSquared(goal) < 900 * 900) turnIn(e, C);
      return Math.min(395, Math.max(330, P.speed + 90));
    }
    const h = Math.atan2(P.fwd.z, P.fwd.x) + GATES[e.gate];
    goal.set(P.pos.x + P.vel.x * 2 + Math.cos(h) * GATE_OUT, P.pos.y + (e.gate % 3 - 1) * 320 + 150, P.pos.z + P.vel.z * 2 + Math.sin(h) * GATE_OUT);
    if (e.wayT > 1.5 && e.pos.distanceToSquared(goal) < 900 * 900) { e.way = 'in'; e.wayT = 0; }
    // (from behind him it has a long way to go, and goes flat out: at seventy metres a second more than his it never got there)
    return (e.pos.x - P.pos.x) * P.fwd.x + (e.pos.z - P.pos.z) * P.fwd.z < 0 ? Math.min(480, Math.max(360, P.speed + 200)) : Math.min(395, Math.max(320, P.speed + 75));
  }
  if (e.way === 'in' && e.gate === SUN && dist > 1500) return 375;          // (down out of the sun, fast)
  // arriving: each a little further out to its own side, and at its own height, until it is near
  if (e.way === '' && e.lane && dist > 1500) {
    const x = P.pos.x - e.pos.x, z = P.pos.z - e.pos.z, h = Math.hypot(x, z) || 1, out = e.lane * 1500 * Math.min(1, (dist - 1500) / 3000);
    goal.x += -z / h * out; goal.z += x / h * out; goal.y += e.lane * 260;
  }
  return 0;
}

// Jets keep out of each other's way: whoever would pass within `room` of another in the next moment and a half is nudged off its
// line, each its own way (e.awayX, Y, Z: _fly adds it to where it is going). Once a step, for enemies and friends together; no garbage.
// (The places and speeds are copied into plain arrays of numbers first, and the sums done on those.)
const LOOK = 1.6, MOST = 24, who = [], N = new Float64Array(MOST * 7), W = new Float64Array(MOST * 3);
export function apart(C) {
  let n = 0;
  const E = C.enemies, F = C.friends, me = C.player;
  for (let i = 0; i < E.length && n < MOST - 1; i++) { const e = E[i]; if (e.alive && !e.ship) put(e, n++, e.pack ? 55 : 85 * e.size); }
  const jets = n;
  for (let i = 0; i < F.length && n < MOST - 1; i++) { const f = F[i]; if (!f.alive) continue; if (f.formed) f.awayX = f.awayY = f.awayZ = 0; else put(f, n++, 85); }
  const others = n;
  // (and out of the player's: he is the last on the list, and is of course not nudged himself)
  if (!me.dead) put(me, n++, 0);
  for (let i = 0; i < others; i++) for (let j = i + 1; j < n; j++) {
    if (j === others && (i >= jets || who[i].mood === 'spite')) continue;
    const a = i * 7, b = j * 7, x = N[b] - N[a], y = N[b + 1] - N[a + 1], z = N[b + 2] - N[a + 2], dd = x * x + y * y + z * z;
    if (dd > 1.44e6) continue;
    const u = N[b + 3] - N[a + 3], v = N[b + 4] - N[a + 4], w = N[b + 5] - N[a + 5], t = Math.min(LOOK, Math.max(0, -(x * u + y * v + z * w) / (u * u + v * v + w * w + 1)));
    let mx = x + u * t, my = y + v * t, mz = z + w * t;
    const room = j === others ? 150 : N[a + 6] + N[b + 6], m = Math.sqrt(mx * mx + my * my + mz * mz);
    if (m > room) continue;
    if (m < 12) { mx = 0; my = 12; mz = 0; }          // (dead on: one goes over, the other under)
    const k = 1.6 * (1 - m / room) / Math.max(m, 12);
    W[i * 3] -= mx * k; W[i * 3 + 1] -= my * k; W[i * 3 + 2] -= mz * k; W[j * 3] += mx * k; W[j * 3 + 1] += my * k; W[j * 3 + 2] += mz * k;
  }
  for (let i = 0; i < others; i++) { const e = who[i]; e.awayX = W[i * 3]; e.awayY = W[i * 3 + 1]; e.awayZ = W[i * 3 + 2]; }
}
function put(e, i, room) {
  const p = e.pos, v = e.vel, a = i * 7;
  who[i] = e; N[a] = p.x; N[a + 1] = p.y; N[a + 2] = p.z; N[a + 3] = v.x; N[a + 4] = v.y; N[a + 5] = v.z; N[a + 6] = room;
  W[i * 3] = W[i * 3 + 1] = W[i * 3 + 2] = 0;
}
