// The sums behind the hologram table's picture: where the eye stands so that what is spoken of lies in the free part of the screen, and where each name stands so
// that none lies on another, or on a mark, or under the page's words. Plain numbers: no page and no three.js (tools/briefingtest.node.mjs asks it all of every mission).
const D = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The part of the screen the page's words leave free: left, top, right, bottom in points; and the lens for that screen: `fov` in degrees, `f` how many points
// wide a thing one unit wide is at one unit off, `near` and `far` how much further off the eye stands than on a wide screen, and at most.
const lens = (box, H, fov, near, far) => ({ ...box, fov, f: H * 0.5 / Math.tan(fov * D / 2), near, far });
export const freeOf = (W, H, name = 0) => (W > H ? lens({ l: Math.max(214, W * 0.355), t: 12, r: W - 14, b: H - (H < 380 ? 122 : 130) }, H, 30, 1, 3.6) : lens({ l: 10, t: Math.max(Math.min(96, H * 0.115), name + 12), r: W - 10, b: H * 0.57 }, H, 50, 1.45, 5.9));

// Where a point of the table falls on the screen, seen from `eye` { at: {x, y, z}, d, yaw, pitch }: out = [x, y, how far off]. `at` falls on the middle of `free`.
export function project(eye, p, free, out = []) {
  const a = eye.yaw * D, b = eye.pitch * D, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), x = p.x - eye.at.x, y = p.y - eye.at.y, z = p.z - eye.at.z;
  const right = x * ca - z * sa, back = x * sa + z * ca, up = y * cb - back * sb, off = eye.d - (back * cb + y * sb), k = free.f / Math.max(off, 0.05);
  out[0] = (free.l + free.r) / 2 + right * k; out[1] = (free.t + free.b) / 2 - up * k; out[2] = off; return out;
}
// One step of moving the eye's aim and its distance so that all of `pts` come to lie within `free`, no nearer than `near`: call it a few times, or once a frame.
const q = [0, 0, 0];
export function fit(eye, pts, free, near) {
  if (!pts.length) return 1;
  const mx = 16, top = 40, low = 16; let l = 1e9, r = -1e9, t = 1e9, b = -1e9, off = 0;
  for (const p of pts) { project(eye, p, free, q); l = Math.min(l, q[0]); r = Math.max(r, q[0]); t = Math.min(t, q[1]); b = Math.max(b, q[1]); off += q[2]; }
  off /= pts.length; const fl = free.l + mx, fr = free.r - mx, ft = free.t + top, fb = free.b - low, a = eye.yaw * D, sb = Math.max(0.3, Math.sin(eye.pitch * D));
  const ratio = Math.max((r - l) / (fr - fl), (b - t) / (fb - ft)), k = off / free.f;
  // (what sticks out decides, and the middle of it all is kept within a fourteenth of the free part of its middle: a little off it the aim stays where the plan put it)
  const slack = ratio < 1, mid = (a, b, lo, hi) => { const m = (a + b - lo - hi) / 2, r = (hi - lo) * 0.07; return m > r ? m - r : m < -r ? m + r : 0; };
  const dx = slack ? Math.min(0, l - fl) + Math.max(0, r - fr) || mid(l, r, fl, fr) : (l + r - fl - fr) / 2, dy = slack ? Math.min(0, t - ft) + Math.max(0, b - fb) || mid(t, b, ft, fb) : (t + b - ft - fb) / 2;
  const sx = dx * k, sz = dy * k / sb * 0.8; eye.at.x += Math.cos(a) * sx + Math.sin(a) * sz; eye.at.z += -Math.sin(a) * sx + Math.cos(a) * sz;
  const R = Math.hypot(eye.at.x, eye.at.z); if (R > 0.9) { eye.at.x *= 0.9 / R; eye.at.z *= 0.9 / R; }
  eye.d = clamp(eye.d * (ratio > 1 ? Math.min(ratio * 1.01, 1.25) : Math.max(ratio, 0.94)), near * free.near, free.far); return ratio;
}

// A shot by hand (src/briefing-beats.js): the eye keeps its pitch, also one from under it (`fit` cannot), and goes to where `pts` take `fill` of the free part, their middle `lift` of half its height above its middle.
export function frame(eye, pts, free, fill = 1, lift = 0, turns = 10) {
  const fw = free.r - free.l - 24, fh = free.b - free.t - 24, a = eye.yaw * D, cb = Math.max(0.5, Math.cos(eye.pitch * D));
  for (let n = 0; n < turns; n++) {
    let l = 1e9, r = -1e9, t = 1e9, b = -1e9, off = 0; for (const p of pts) { project(eye, p, free, q); l = Math.min(l, q[0]); r = Math.max(r, q[0]); t = Math.min(t, q[1]); b = Math.max(b, q[1]); off += q[2]; } off = Math.max(0.15, off / pts.length);
    const k = off / free.f, dx = ((l + r) / 2 - (free.l + free.r) / 2) * k, dy = ((t + b) / 2 - (free.t + free.b) / 2 + lift * fh / 2) * k; eye.at.x += Math.cos(a) * dx; eye.at.z -= Math.sin(a) * dx; eye.at.y -= dy / cb;
    eye.d = clamp(eye.d * clamp(Math.max((r - l) / fw, (b - t) / fh) / fill, 0.7, 1.4), 0.35, 3.2 * free.near);
  }
  return eye;
}

// ---- the names. Each: { w, on: [[x, y], ...] the points it names on the screen, old: 0 to 1 how much it is of a line gone by }; gives each x, y (its left top corner),
// `ok` (it has a place), and keeps the place it had for as long as that will do.
export const TALL = 17, tall = L => L.high ?? TALL;      // (the one that is spoken of is larger)
const PLACES = []; for (const r of [20, 34, 52, 74, 100, 130, 165]) for (const [x, y, k] of [[1, -1, 0], [-1, -1, 2], [0.35, -1.3, 1], [-0.35, -1.3, 3], [1.3, -0.35, 5], [-1.3, -0.35, 6], [1, 0.8, 14], [-1, 0.8, 15]]) PLACES.push([x * r, y * r * 0.86, k + r * 0.42, r]);
const over = (a, b, m) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + m) * Math.max(0, Math.min(a.y + tall(a), b.y + tall(b)) - Math.max(a.y, b.y) + m);
const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const cross = (a, b, c, d) => side(...a, ...b, ...c) * side(...a, ...b, ...d) < 0 && side(...c, ...d, ...a) * side(...c, ...d, ...b) < 0;
const spot = { x: 0, y: 0, w: 0, high: TALL };
function cost(L, place, set, marks, free, blocks) {
  const [ax, ay] = L.head, [dx, dy, base] = place, H = tall(L), x = dx >= 0 ? ax + dx : ax + dx - L.w, y = ay + dy - H; spot.x = x; spot.y = y; spot.w = L.w; spot.high = H; let c = base;
  c += 60 * (Math.max(0, free.l - x) + Math.max(0, x + L.w - free.r) + Math.max(0, free.t - y) + Math.max(0, y + H - free.b));
  for (const o of set) { const v = over(spot, o, 8); if (v > 0) c += 900 + v; }
  for (const b of blocks) { const v = over(spot, b, 0); if (v > 0) c += (b.heavy ?? 170) + 420 * v / (L.w * H); }      // (on the great one itself)
  if (blocks.length && !L.main && !L.m?.c?.weak) { const fx = dx >= 0 ? x : x + L.w, fy = y + H; for (const k of [0.3, 0.6, 0.9]) { const px = ax + (fx - ax) * k, py = ay + (fy - ay) * k; for (const b of blocks) if (px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.high) { c += 230; break; } } }      // (nor its line across it)
  for (const m of marks) if (m[0] > x - 9 && m[0] < x + L.w + 9 && m[1] > y - 9 && m[1] < y + H + 9) c += 90;      // (it hides a mark)
  const foot = [dx >= 0 ? x : x + L.w, y + H], end = [dx >= 0 ? x + L.w : x, y + H];
  for (const o of set) { if (o.foot && (cross(L.head, foot, o.head, o.foot) || cross(foot, end, o.head, o.foot))) c += 420; for (let k = 0; k < 2; k++) { const ex = o.x + (k ? o.w : 0); if (cross(L.head, foot, [ex, o.y], [o.x + o.w - (k ? o.w : 0), o.y + tall(o)])) { c += 380; break; } } }      // (no line crosses another, nor a name)
  return c;
}
export function lay(labels, marks, free, blocks = []) {
  const set = [];
  for (const L of labels) {
    L.ok = false; if (!L.on.length) continue;
    // (the point it hangs from: the highest of those it names that is in the free part, or none)
    let head = null; for (let i = 0; i < L.on.length; i++) { const p = L.on[i], y = p[1] - (i === L.hi ? 14 : 0); if (p[0] > free.l - 6 && p[0] < free.r + 6 && p[1] > free.t && p[1] < free.b + 6 && (!head || y < head.y)) { head = p; head.y = y; L.next = i; } }
    if (!head) { L.was = null; continue; } L.hi = L.next;
    L.head = head; let best = null, least = 1e9;      // (the great one's own name stands well clear of it)
    for (const P of PLACES) { const c = (L.main && P[3] < 50 ? (52 - P[3]) * 2 : 0) + cost(L, P, set, marks, free, blocks) - (P === L.was ? 75 : 0); if (c < least) { least = c; best = P; } }
    L.least = Math.round(least); if (least > (L.gone ? 150 : L.size === 2 ? 1150 : 620)) { L.was = null; continue; }      // (no room: it waits, rather than lie on another)
    L.was = best; L.ok = true; L.dx = best[0] >= 0 ? best[0] : best[0] - L.w; L.dy = best[1] - tall(L); L.x = head[0] + L.dx; L.y = head[1] + L.dy; L.foot = [best[0] >= 0 ? L.x : L.x + L.w, L.y + tall(L)]; L.flip = best[0] < 0; set.push(L);
  }
  return set.length;
}
// The points of a cue that must be seen (in the table's own units: `P(x, z, h)` puts a place on the table).
export function pointsOf(c, P, K) {
  const out = [], round = (at, r, k = 1) => { for (let i = 0; i < 6; i++) out.push(P(at[0] + Math.cos(i * 1.047) * r * k, at[1] + Math.sin(i * 1.047) * r * k, 0)); };
  if (c.path) for (let i = 0, by = Math.max(1, Math.floor(c.path.length / 40)); i < c.path.length; i += by) { const p = c.path[i]; out.push(P(p[0], p[1], p[2] ?? c.h ?? 0)); }
  if (c.units) { out.push(P(c.units.at[0], c.units.at[1], c.units.h)); if (!c.units.still && !c.units.flown) out.push(P(c.units.at[0] + (c.units.to[0] - c.units.at[0]) * 0.55, c.units.at[1] + (c.units.to[1] - c.units.at[1]) * 0.55, c.units.h)); }
  if (c.ring) round(c.ring.at, c.ring.r); if (c.dome) { round(c.dome.at, c.dome.r); const p = P(c.dome.at[0], c.dome.at[1], 0); p.y += c.dome.r * K * 0.5; out.push(p); }
  if (c.beacon) out.push(P(c.beacon.at[0], c.beacon.at[1], 300)); if (c.lamps) for (const l of c.lamps) { out.push(P(l.at[0], l.at[1], 200)); out.push(P(l.at[0] + Math.cos(l.to) * l.r, l.at[1] - Math.sin(l.to) * l.r, 0)); }
  if (c.strike) for (const p of [c.strike.from, ...c.strike.at]) out.push(P(p[0], p[1], 200));
  if (c.sites) for (const s of c.sites) out.push(P(s[1], s[2], 200)); if (c.note != null && c.at) out.push(P(c.at[0], c.at[1], c.h ?? 0));
  return out;
}
