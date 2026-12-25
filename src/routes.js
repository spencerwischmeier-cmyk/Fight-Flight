// Flying a gorge (round 11). An enemy jet or drone sent with `route` keeps to the line down the middle of the gorge on
// Cleftmoor (game.scenery.gorge, src/gorge.js), between the walls and under the arches. combat.js calls in here; C is the fight.
//
//   combat.spawn(3, { kind: 'drone', route: 'gorge' })                     after the player, down the gorge, wherever he is in it
//   combat.spawn(2, { route: { arm: 1, from: 0, to: 1, run: true } })      a run: from one end of the south arm to the other, whoever is about
//     arm    which line: left out, the gorge itself; 0 the arm to the waterfall, 1 the south arm
//     from   where on it they start, 0 to 1 (west to east; an arm: from the gorge outwards). A chaser left without one starts behind the player
//     to     where a run ends (1, or 0 if it starts nearer the far end). There it is over: 'route:end' (the jet), and it joins the fight
//     run    keeps to its way whatever the player does (for something to be caught); without it, it hunts him
//     high   metres above the water (90); speed (m/s)
// A named ace given `route: 'gorge'` (spawnAce) is at home there: den(), below.
// A hunter leaves the gorge when the player does: he climbs out over the walls, and it comes up after him as any fighter does.
//   combat.ledges({ arm, least, most })   places on the walls flat enough for a gun site, best first: { x, z, y, t, side }
import { game } from './game.js';
import { WORLD } from './textures.js';

const near = d => d - WORLD * Math.round(d / WORLD);          // (the world repeats: the copy nearest)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const gorgeOf = C => C.gorge ?? game.scenery?.gorge ?? null;
const soundOf = C => C.fjord ?? game.scenery?.north?.sound ?? null;          // (the Long Sound in the cold north, a line of the same form: route 'sound', or { in: 'sound', ... })
const lineOf = (C, arm) => { const g = gorgeOf(C); return arm == null ? g : g?.arms?.[arm]?.line ?? g; };

// Which point of a line is nearest a place: from the last answer if there is one (a jet moves on by a point or two at a time).
function indexOf(L, x, z, last = -1) {
  let a = 0, b = L.length - 1, best = 0, bd = 1e18;
  if (last >= 0) { a = Math.max(0, last - 4); b = Math.min(b, last + 4); }
  for (let i = a; i <= b; i++) { const dx = near(L[i].x - x), dz = near(L[i].z - z), d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
  return best;
}
// how far off the middle of the line, to its right (m)
const offLine = (p, x, z) => -near(x - p.x) * Math.sin(p.heading) + near(z - p.z) * Math.cos(p.heading);

// Put a jet that has just been spawned at its place on the line. i: which of the group it is.
export function startRoute(C, e, o, i) {
  const r = o === 'gorge' ? {} : o === 'sound' ? { in: 'sound' } : typeof o === 'object' ? o : null, L = r?.in === 'sound' ? soundOf(C) : lineOf(C, r?.arm);
  if (!r || !L?.length) return;
  const P = C.player, n = L.length - 1;
  let at, way;
  if (r.from == null) {          // behind him: twelve hundred metres back the way he came
    at = indexOf(L, P.pos.x, P.pos.z); way = Math.cos(L[at].heading) * P.fwd.x + Math.sin(L[at].heading) * P.fwd.z >= 0 ? 1 : -1;
    at -= way * 13;
  } else { at = Math.round(clamp(r.from, 0, 1) * n); way = Math.sign((r.to ?? (r.from > 0.5 ? 0 : 1)) - r.from) || 1; }
  at = clamp(at + (r.from == null ? -1 : 1) * way * i * 3, 0, n);          // (one behind another, 270 m apart)
  const p = L[at];
  e.route = { L, i: at, way, end: Math.round(clamp(r.to ?? (way > 0 ? 1 : 0), 0, 1) * n), run: !!r.run, high: r.high ?? 90, speed: r.speed ?? 0, lane: (i % 3 - 1) * 38, swap: 3 + Math.random() * 3, pi: -1 };
  e.pos.set(P.pos.x + near(p.x - P.pos.x) - Math.sin(p.heading) * e.route.lane, p.floor + e.route.high + (i % 2) * 22, P.pos.z + near(p.z - P.pos.z) + Math.cos(p.heading) * e.route.lane);
  e.fwd.set(Math.cos(p.heading) * way, 0, Math.sin(p.heading) * way);
  e.vel.copy(e.fwd).multiplyScalar(e.speed);
}

// One step along it: writes the goal and returns the speed it wants, or 0 when the route is over (e.route is null then).
export function follow(C, e, dt, dist, goal, hunted) {
  const R = e.route, L = R.L, P = C.player;
  R.i = indexOf(L, e.pos.x, e.pos.z, R.i);
  const here = L[R.i];
  let want = R.speed || 285, chase = false;
  if (!R.run) {
    R.pi = indexOf(L, P.pos.x, P.pos.z, R.pi);
    const p = L[R.pi], out = Math.hypot(near(P.pos.x - p.x), near(P.pos.z - p.z));
    // (he has left it: over the walls, or out of this line altogether. Another of its lines, perhaps?)
    if (P.pos.y > p.floor + 480 || out > p.width / 2 + 260) {
      const g = L === soundOf(C) ? L : gorgeOf(C);
      let to = null;
      if (g && P.pos.y < p.floor + 480) for (const l of [g, ...(g.arms ?? []).map(a => a.line)]) if (l !== L) { const k = indexOf(l, P.pos.x, P.pos.z), mine = indexOf(l, e.pos.x, e.pos.z); if (Math.hypot(near(l[k].x - P.pos.x), near(l[k].z - P.pos.z)) < l[k].width / 2 + 60 && Math.hypot(near(l[mine].x - e.pos.x), near(l[mine].z - e.pos.z)) < l[mine].width / 2 + 40) to = l; }
      R.gone = (R.gone ?? 0) + dt;
      if (to) { R.L = to; R.i = R.pi = -1; R.gone = 0; return follow(C, e, dt, dist, goal, hunted); }
      if (R.gone > 2.5) return leave(C, e);
    } else R.gone = 0;
    if (R.pi !== R.i) R.way = R.pi > R.i ? 1 : -1;
    chase = Math.abs(R.pi - R.i) <= 9 && P.vel.x * e.fwd.x + P.vel.z * e.fwd.z > -80;
    want = clamp(P.speed + (dist - 750) * 0.1, 170, 400);
  }
  if (R.way > 0 ? R.i >= R.end : R.i <= R.end) if (R.run) return leave(C, e);
  // where to point: a second or so up the line, on its own side of the middle, swapping sides now and then (and quickly with a missile behind it)
  const ahead = clamp(Math.round(e.speed * 1.15 / 90), 2, 5), j = R.i + R.way * ahead, k = clamp(j, 0, L.length - 1), p = L[k], over = j - k;
  if ((R.swap -= hunted ? dt * 3 : dt) <= 0) { R.swap = 2.5 + Math.random() * 3; R.lane = -Math.sign(R.lane || 1) * (15 + Math.random() * 35); }
  let lane = R.lane, y = p.floor + R.high + Math.sin(C.now * 0.7 + e.orbit) * 18;
  if (chase) {          // (close behind him it goes where he goes, as far as the walls let it)
    lane = clamp(offLine(L[R.pi], P.pos.x, P.pos.z) * 0.8 + R.lane * 0.4, -p.width / 2 + 60, p.width / 2 - 60);
    y = clamp(P.pos.y, p.floor + 50, p.floor + 330);
  }
  for (const a of gorgeOf(C)?.arches ?? []) if (Math.hypot(near(a.x - p.x), near(a.z - p.z)) < 520) { lane = clamp(lane, -42, 42); y = clamp(y, 55, Math.min(100, a.under - 40)); }
  const c = Math.cos(p.heading), s = Math.sin(p.heading);
  goal.set(e.pos.x + near(p.x - e.pos.x) - s * lane + c * over * 90, y, e.pos.z + near(p.z - e.pos.z) + c * lane + s * over * 90);
  // (a bend is taken no faster than it can turn)
  const bend = Math.abs(near2(L[clamp(R.i + R.way * 5, 0, L.length - 1)].heading - here.heading)) / 450;
  if (bend > 1e-4) want = Math.min(want, 0.42 / bend);
  return Math.max(want, 150);
}
// An ace at home in the gorge: every now and then he breaks off, makes for the nearest mouth of it and flies it from end to end,
// daring the player to come after him; then he is back in the open for a while. D: e.ace.den { wait, in }. Writes the goal
// while he is on his way there and returns the speed he wants (0: nothing to do with the gorge now). News 'ace:den' (e) as he turns for it.
export function den(C, e, dt, goal) {
  const D = e.ace.den, L = gorgeOf(C);
  if (!L?.length || C.player.dead) return 0;
  if (!D.in) {
    if ((D.wait -= dt) > 0 || e.mv || e.force || e.ace.clear > 0) return 0;
    const far = i => Math.hypot(near(L[i].x - e.pos.x), near(L[i].z - e.pos.z)), a = far(0), b = far(L.length - 1);
    if (Math.min(a, b) > 12000) { D.wait = 5; return 0; }
    D.in = a < b ? 1 : -1; D.t = 0;
    C.emit('ace:den', e);
  }
  // a point out over the sea in line with the mouth, and then in
  const p = L[D.in > 0 ? 0 : L.length - 1], c = Math.cos(p.heading) * D.in, s = Math.sin(p.heading) * D.in, x = near(e.pos.x - p.x), z = near(e.pos.z - p.z), out = -(x * c + z * s), side = Math.abs(z * c - x * s);
  if ((D.t += dt) > 45) { D.in = 0; D.wait = 15; return 0; }          // (he could not get there: never mind)
  if (out > 0 && out < 1900 && side < 160 + out * 0.12 && e.fwd.x * c + e.fwd.z * s > 0.8) {
    e.route = { L, i: -1, way: D.in, end: D.in > 0 ? L.length - 1 : 0, run: true, high: 95, speed: 275, lane: 0, swap: 3, pi: -1 };
    D.in = 0; D.wait = 24;          // (counted from here, but only while he is out of it)
    return follow(C, e, dt, e.dist, goal, false);
  }
  const back = out > 600 && side < 700 ? Math.max(250, out - 900) : 1500;
  goal.set(e.pos.x + near(p.x - e.pos.x) - c * back, 470, e.pos.z + near(p.z - e.pos.z) - s * back);
  return 335;
}
const near2 = a => Math.atan2(Math.sin(a), Math.cos(a));
function leave(C, e) { const run = e.route.run; e.route = null; e.way = ''; e.wayT = 0; if (run) C.emit('route:end', e); return 0; }

// Held between the walls whatever happens: if the rock beside it stands higher than it flies, it is slid back toward the middle.
export function keepIn(C, e) {
  const G = C.ground, sea = e.route.L[Math.max(0, e.route.i)].floor + 35;
  if (e.pos.y < sea) { e.pos.y = sea; if (e.fwd.y < 0) { e.fwd.y = 0; e.fwd.normalize(); } }
  if (!G || G(e.pos.x, e.pos.z) < e.pos.y - 25) return false;
  const p = e.route.L[Math.max(0, e.route.i)], dx = near(p.x - e.pos.x), dz = near(p.z - e.pos.z), d = Math.hypot(dx, dz) || 1;
  for (let k = 0; k < 40 && G(e.pos.x, e.pos.z) > e.pos.y - 25; k++) { e.pos.x += dx / d * 4; e.pos.z += dz / d * 4; }
  return true;
}

// Shelves on the walls a site can stand on, looked for across the gorge at each point of its line.
export function ledges(C, { arm = null, least = 45, most = 260 } = {}) {
  const L = lineOf(C, arm), G = C.ground, out = [];
  if (!L || !G) return out;
  L.forEach((p, i) => {
    for (const side of [-1, 1]) {
      const nx = -Math.sin(p.heading) * side, nz = Math.cos(p.heading) * side;
      let best = null;
      for (let d = p.width / 2 + 20; d < p.width / 2 + 420; d += 12) {
        const x = p.x + nx * d, z = p.z + nz * d, y = G(x, z);
        if (y < least || y > most) continue;
        const slope = Math.max(Math.abs(G(x + 16, z) - G(x - 16, z)), Math.abs(G(x, z + 16) - G(x, z - 16)), Math.abs(G(x + 11, z + 11) - G(x - 11, z - 11)), Math.abs(G(x + 11, z - 11) - G(x - 11, z + 11))) / 32;
        // (flat, and with nothing between it and the water below: a gun there must see up and down the gorge)
        if (slope < 0.36 && (!best || slope < best.slope) && !C.landBetween?.({ x, y: y + 9, z }, { x: p.x, y: 90, z: p.z })) best = { x, z, y, t: i / (L.length - 1), side, slope };
      }
      if (best) out.push(best);
    }
  });
  return out.sort((a, b) => a.slope - b.slope);
}
