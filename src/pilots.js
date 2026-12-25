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
//   (an ace's favourite, one for each ace, the same every time)
//   over      up and over the top, to come down on whoever was behind it
//   cut       chops its engine and drops back past the player
//   roll      a wide barrel roll round its own path
// And two fighters sent together work as a pair (bracket): while one is ahead of the player the other goes round
// behind, and the other way about.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3();
export const TRICKS = ['over', 'cut', 'roll'];
export const MOVES = ['break', 'scissors', 'dive', 'yoyo', 'drag', ...TRICKS];

// What a level's pilots know, how long each waits between moves (seconds: least, and up to so much more), how many may
// be in one at once (so the sky can be read), and how much harder than usual they turn in it.
export const PILOTS = {
  easy: { know: ['break', 'dive'], wait: [14, 8], most: 1, turn: 1, pairs: false },
  normal: { know: ['break', 'dive', 'scissors', 'yoyo'], wait: [9, 6], most: 2, turn: 1.05, pairs: true },
  hard: { know: ['break', 'dive', 'scissors', 'yoyo', 'drag'], wait: [5, 4], most: 4, turn: 1.12, pairs: true },
};
// how long each may last (seconds)
export const LASTS = { break: 2.4, scissors: 5.6, dive: 3.6, yoyo: 3.8, drag: 6, over: 4.6, cut: 2.6, roll: 2.8 };

// Which move fits? s, the situation: dist (m to the player), off (cosine of how far off the jet's nose the player is),
// nose (the same for the jet off the player's nose), same (how far the two point the same way), closing (m/s),
// locked (the player's lock is building on it), hurt (share of its armour left), speed (m/s, as a fighter's), high
// (m over the land), friend (another jet is near enough to run to). '' when none does.
export function choose(e, s, know) {
  const ace = !!e.trick, k = m => know.includes(m);
  if (s.nose > 0.75 && s.dist < 2400 && (s.locked || s.dist < 1400) && ace) return e.trick;
  if (s.locked && s.nose > 0.85 && s.dist < 4200) { if (k('drag') && s.friend && s.dist > 900) return 'drag'; if (k('break')) return ace ? '' : 'break'; }
  if (k('scissors') && s.nose > 0.8 && s.same > 0.35 && s.dist < 1200) return 'scissors';
  if (k('dive') && s.high > 1700 && (s.speed < 188 || (s.hurt < 0.45 && s.nose > 0.3))) return 'dive';
  if (k('yoyo') && s.dist > 450 && s.dist < 1900 && s.off > 0.5 && s.closing > 45 && s.nose < 0.35 && s.high > 700) return 'yoyo';
  return '';
}

// Begin a move: e.mv and what it needs to remember (which side, the way it was heading).
export function begin(e, move, toP) {
  e.mv = move; e.mvT = 0; e.mvFor = LASTS[move] ?? 2;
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
    case 'over':          // (steeply up while it comes about, never quite straight up; then down on what is under it)
      if (t < 2.7) { goal.set(e.pos.x - e.mvX * 500 + rx * side * 700, e.pos.y + 1250, e.pos.z - e.mvZ * 500 + rz * side * 700); out.want = 300; out.rate = 1.35; }
      else { goal.copy(P.pos).addScaledVector(P.vel, 0.6); out.rate = 1.25; out.want = 330; }
      break;
    case 'cut':
      goal.copy(e.pos).addScaledVector(e.fwd, 1000).addScaledVector(e.right, side * 220); goal.y = e.pos.y + 160;
      out.want = 150; out.brake = e.speed > 150 ? 48 : 0; break;
    case 'roll': {
      const a = t / LASTS.roll * Math.PI * 2;
      goal.copy(e.pos).addScaledVector(e.fwd, 900).addScaledVector(_s.set(rx, 0, rz), Math.cos(a) * 620 * side).addScaledVector(UP, Math.sin(a) * 620);
      if (high < 700) goal.y = Math.max(goal.y, e.pos.y + 100);
      out.rate = 1.25; out.want = 300; e.twist = -side * a; break;          // (right round, once)
    }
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
