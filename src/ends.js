// How an aircraft that has been shot down ends (round 12), for combat.js. Six ends, chosen by what hit it, where, how high it is
// and what it is: `chooseEnd`. C is the fight (Combat); e is the aircraft, out of the fight from the moment it was hit.
//   dive    burning, all the way down
//   roll    one engine gone: it rolls slowly on the other until that is over too
//   wing    a wing torn off, and what is left goes down in a flat spin
//   parts   it breaks up in the air: nose, two wings and tail, each tumbling and smoking, each meeting the sea for itself
//   ball    a fireball, and two of those pieces that go on out of it
//   skip    low over the sea: it comes down on the water, skips, ploughs in and goes under
// The big pieces are the enemy's own close shape (enemy-shapes.js), cut into four the first time it is needed (`cutShape`; on the
// title screen, one kind a frame). A broken jet is one call to draw and no more triangles than it had whole: the four parts are
// one shape, and each corner is moved by the matrix of the part it belongs to. At most HULKS of them at once; after that the
// ends that keep an aircraft whole are used. What stays behind on the sea and the land: scars.js.
// Round 17: the broken one wears the paint of the whole one (src/foe-look.js), so nothing changes in the moment it breaks. Two more parts: a fin of its
// own, and an engine (made here: nobody sees it until it flies out). Each corner knows how far it is from where its part tears off (`aTear`, metres; -1 inside
// the break, -2 a strip of bent skin at its rim): the edge is eaten away along a ragged line, black and bright with torn metal, and glows; inside are frames
// and dark. Nothing of that shows on a part that is still in its place.
import { READY as PICTURES } from './burst-picture.js';
import * as THREE from 'three';
import { ENEMY_KINDS, buildEnemyShape, enemyAnchors } from './enemy-shapes.js';
import { friendMaterial, coatOn } from './friend-shape.js';
import { friendCoat } from './paint-coats.js';
import { foeMaterial, badgeOf } from './foe-look.js';
import { dimNook } from './enemy-shapes.js';

export const HULKS = 6, PARTS = 6, NOSE = 0, RIGHT = 1, LEFT = 2, TAIL = 3, FIN = 4, ENGINE = 5;
export const ENDS = ['', 'dive', 'roll', 'wing', 'parts', 'ball', 'skip'];
const G0 = 9.81, CLIFF = 18, SEA_LOW = 320;          // below this over the sea it may come down on the water in one piece (m)
const CUT = { fighter: 0.8, ace: 0.8, heavy: 3, drone: 0.9, jammer: 3.6, gunship: 3.8, transport: 4.6, heli: 1.7, lifter: 1.6, skimmer: 3.1 };          // where the body snaps (m behind the middle)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = (dt, r) => 1 - Math.exp(-dt * r);
const big = e => clamp(e.size, 0.6, 1.8);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const ZAXIS = new THREE.Vector3(0, 0, 1);
const lost = e => (e.kind === 'heli' || e.kind === 'lifter' ? TAIL : e.endSide > 0 ? RIGHT : LEFT);          // what the 'wing' end takes off it: a wing, or a helicopter's tail

// ---------------------------------------------------------------- which end
// o: { kind, size, how ('missile', 'rocket', 'gun', 'beam'...), side (-1 left to 1 right) and aft (-1 nose to 1 tail): where it was hit,
// height over what is below, sea (is that water), sink (how fast it is going down, m/s), cut (can it be broken), last (the end before) }
export function endOdds(o) {
  const W = { dive: 1, roll: 0.6, wing: 0.6, parts: 0.6, ball: 0.6, skip: 0 }, flank = Math.abs(o.side ?? 0) > 0.5, aft = (o.aft ?? 0) > 0.5, fore = (o.aft ?? 0) < -0.5;
  if (o.how === 'gun') { W.ball = 0.35; W.parts = 0.3; if (aft) { W.roll = 2; W.dive = 1.5; } if (flank) W.wing = 1.8; }
  else if (o.how === 'rocket') { W.parts = 1.8; W.ball = 1.4; if (flank) W.wing = 1.4; }
  else if (o.how === 'beam') { W.wing = 1.7; W.ball = 1.2; W.parts = 0.8; }
  else { if (aft) { W.dive = 1.4; W.ball = 1.3; W.roll = 1; } if (flank) { W.wing = 2.2; W.parts = 1; } if (fore) { W.parts = 2; W.ball = 1; } }
  if (o.pipe) W.roll += 2.4;          // (it had lost an engine already: it goes over to that side)
  if (o.kind === 'friend') W.ball = 0;          // (its crew always gets out)
  if (o.kind === 'drone') { W.ball = 1.6; W.roll = 0; W.parts *= 0.5; }
  else if ((o.size ?? 1) >= 1.6) { W.roll += 0.9; W.parts += 0.8; W.ball *= 0.5; }          // (a big one takes longer to die)
  if (o.kind === 'heli' || o.kind === 'lifter') { W.roll = 0; W.wing = 2.4; W.dive = 0.5; }          // (its tail goes, and it turns and turns on its way down: that needs no height)
  else if (o.height < 350) { W.wing = 0; W.roll *= 0.4; }          // (no room to spin)
  if (o.sea && o.height < SEA_LOW && (o.sink ?? 0) < 70 && o.kind !== 'drone' && o.kind !== 'heli' && o.kind !== 'lifter') W.skip = 3.5;
  if (o.kind === 'skimmer') { W.dive = W.roll = W.wing = 0; W.skip = 4; W.parts = 0.8; W.ball = 0.5; }          // (it is on the water already)
  if (!o.cut) W.wing = W.parts = W.skip = 0;
  if (o.last && W[o.last]) W[o.last] *= 0.3;          // (seldom the same twice running)
  return W;
}
export function chooseEnd(o, r = Math.random()) {
  const W = endOdds(o); let sum = 0;
  for (const k in W) sum += W[k];
  let at = r * sum;
  for (const k in W) if ((at -= W[k]) < 0) return k;
  return 'dive';
}

// ---------------------------------------------------------------- the enemy's shape, cut in four
const shapes = {}, uncut = {};
// (close: the shape the fight draws it with near by. Where that is all of it, and somebody has looked into its corners already, it is taken as it is: nothing is built twice)
const TURNING = { gunship: 1, jammer: 1, skimmer: 1 };          // (what turns by itself on these is not in it)
const wholeShape = (kind, close = null) => uncut[kind] ??= close?.userData.nook === false && !TURNING[kind] ? { g: close } : { g: dimmed(buildEnemyShape(kind, false, false)), own: true }, dimmed = g => { dimNook(g); return g; };          // (half the work of a cut: on the title screen it has a frame to itself)
export function cutShape(kind, close = null) {
  if (shapes[kind]) return shapes[kind];
  const { g, own: mine } = wholeShape(kind, close), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index?.array, n = P.count, T = (I ? I.length : n) / 3, at = k => (I ? I[k] : k), PA = P.array, NA = N.array, CA = C.array, SA = g.attributes.aSkin.array, KA = g.attributes.aNook.array;
  // the closed parts it was built from: corners that share a triangle or a place belong together
  const up = new Int32Array(n), seen = new Map(), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < n; i++) up[i] = i;
  for (let t = 0; t < T; t++) { up[find(at(t * 3))] = find(at(t * 3 + 1)); up[find(at(t * 3 + 1))] = find(at(t * 3 + 2)); }
  for (let i = 0; i < n; i++) { const k = ((Math.round(PA[i * 3] * 1e3) + 4e4) * 8e4 + Math.round(PA[i * 3 + 1] * 1e3) + 4e4) * 8e4 + Math.round(PA[i * 3 + 2] * 1e3), j = seen.get(k); if (j === undefined) seen.set(k, i); else up[find(i)] = find(j); }
  const comp = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i); let c = comp.get(r); if (!c) comp.set(r, c = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], part: -1 });
    for (let d = 0; d < 3; d++) { const v = PA[i * 3 + d]; if (v < c.lo[d]) c.lo[d] = v; if (v > c.hi[d]) c.hi[d] = v; }
  }
  const zm = CUT[kind] ?? 0.8, all = [...comp.values()], mid = (c, d) => (c.lo[d] + c.hi[d]) / 2, root = [0, 0, 0], half = [0, 0, 0], wings = [];
  for (const [part, s] of [[RIGHT, 1], [LEFT, -1]]) {
    const own = all.filter(c => (s > 0 ? c.lo[0] > -0.06 : c.hi[0] < 0.06) && Math.abs(mid(c, 0)) > 0.4), wing = own.reduce((a, c) => (c.hi[0] - c.lo[0] > a.hi[0] - a.lo[0] ? c : a));
    wings[part] = wing; wing.part = part; root[part] = s > 0 ? wing.lo[0] : wing.hi[0]; half[part] = wing.hi[0] - wing.lo[0];
    // what hangs on it goes with it (pipes, tip pods), and what hangs on that (a gunship's boom, and the tail on the boom)
    const on = own.filter(c => c !== wing && Math.abs(mid(c, 0) - root[part]) > half[part] * 0.17 && mid(c, 2) > wing.lo[2] - 0.5 && mid(c, 2) < wing.hi[2]);
    for (let k = 0; k < on.length; k++) { on[k].part = part; for (const c of own) if (c.part < 0 && !on.includes(c) && [0, 1, 2].every(d => c.lo[d] <= on[k].hi[d] && c.hi[d] >= on[k].lo[d]) && Math.abs(mid(c, 0)) > half[part] * 0.17) on.push(c); }
  }
  // its fin, or one of the two: the tallest thing behind the break that is thin and stands up
  let fin = null; for (const c of all) { const tall = c.hi[1] - c.lo[1]; if (c.part < 0 && tall > 0.9 && c.hi[0] - c.lo[0] < tall * 0.75 && mid(c, 2) > zm && c.hi[2] - c.lo[2] < tall * 3 && (!fin || tall > fin.hi[1] - fin.lo[1] + 0.01)) fin = c; }
  if (fin) fin.part = FIN;
  for (const c of all) if (c.part < 0 && (c.lo[0] > -0.06 && mid(c, 0) > 0.4 || c.hi[0] < 0.06 && mid(c, 0) < -0.4)) c.part = mid(c, 2) < zm ? NOSE : TAIL;
  // (whatever is left lies across the middle: it is cut through, along a ragged line)
  const cutAt = (x, y) => zm + 0.35 * y + 0.4 * Math.sin(x * 5.1 + y * 3.7) + 0.25 * Math.sin(y * 9.3 - x * 2.2);
  const of = new Int8Array(n), behind = new Float32Array(n);          // each corner's part, if its piece has one; and if not, how far behind the cut it is
  for (let i = 0; i < n; i++) { of[i] = comp.get(find(i)).part; if (of[i] < 0) behind[i] = PA[i * 3 + 2] - cutAt(PA[i * 3], PA[i * 3 + 1]); }
  const pos = [], nor = [], col = [], part = [], idx = [], made = new Int32Array(n * PARTS).fill(-1), loops = new Map(), skin = [], nook = [], tear = [];
  const put = (p, x, y, z, nx, ny, nz, r, gr, b) => {
    // (how far from where it tears: along the cut, at the root of a wing or a fin)
    tear.push(p === RIGHT || p === LEFT ? Math.abs(x - root[p]) : p === FIN ? y - fin.lo[1] - 0.12 : Math.abs(z - cutAt(x, y)));
    pos.push(x, y, z); nor.push(nx, ny, nz); col.push(r, gr, b); part.push(p); return part.length - 1;
  };
  const whole = (p, i) => { const k = p * n + i, o = i * 3; if (made[k] < 0) made[k] = put(p, PA[o], PA[o + 1], PA[o + 2], NA[o], NA[o + 1], NA[o + 2], CA[o], CA[o + 1], CA[o + 2]) + 0 * skin.push(SA[i * 4], SA[i * 4 + 1], SA[i * 4 + 2], SA[i * 4 + 3]) * nook.push(KA[i * 2], KA[i * 2 + 1]); return made[k]; };
  const mixed = (p, a, b, f) => { const x = a * 3, y = b * 3, l = (A, d) => A[x + d] + (A[y + d] - A[x + d]) * f; for (let d = 0; d < 4; d++) skin.push(d === 3 ? SA[a * 4 + 3] : SA[a * 4 + d] + (SA[b * 4 + d] - SA[a * 4 + d]) * f); for (let d = 0; d < 2; d++) nook.push(d ? KA[a * 2 + 1] : KA[a * 2] + (KA[b * 2] - KA[a * 2]) * f); return put(p, l(PA, 0), l(PA, 1), l(PA, 2), l(NA, 0), l(NA, 1), l(NA, 2), l(CA, 0), l(CA, 1), l(CA, 2)); };
  for (let t = 0; t < T; t++) {
    const i0 = at(t * 3), i1 = at(t * 3 + 1), i2 = at(t * 3 + 2), own = of[i0];
    const s0 = own >= 0 ? 0 : behind[i0], s1 = own >= 0 ? 0 : behind[i1], s2 = own >= 0 ? 0 : behind[i2], one = own >= 0 ? own : s0 >= 0 && s1 >= 0 && s2 >= 0 ? TAIL : s0 < 0 && s1 < 0 && s2 < 0 ? NOSE : -1;
    if (one >= 0) { idx.push(whole(one, i0), whole(one, i1), whole(one, i2)); continue; }
    const v = [i0, i1, i2], s = [s0, s1, s2];
    for (const [p, sign] of [[NOSE, -1], [TAIL, 1]]) {
      const poly = [], edge = [];
      for (let k = 0; k < 3; k++) {
        const a = v[k], b = v[(k + 1) % 3], sa = s[k] * sign, sb = s[(k + 1) % 3] * sign;
        if (sa >= 0) poly.push(whole(p, a));
        if (sa >= 0 !== sb >= 0) { const w = mixed(p, a, b, sa / (sa - sb)); poly.push(w); edge.push(sa >= 0 ? w : -1 - w); }          // (going out, and coming back in)
      }
      for (let k = 2; k < poly.length; k++) idx.push(poly[0], poly[k - 1], poly[k]);
      if (edge.length === 2) { const out = edge.find(x => x >= 0), back = -1 - edge.find(x => x < 0), key = p * n + find(i0); (loops.get(key) ?? loops.set(key, { p, e: [] }).get(key)).e.push(back, out); }
    }
  }
  // the stump of each wing: its root once more, on the body, seen only when that wing has gone (`aTear` below -9: ten and how far out)
  for (const w of [RIGHT, LEFT]) for (let t = 0; t < T; t++) {
    const v = [at(t * 3), at(t * 3 + 1), at(t * 3 + 2)], out = i => Math.abs(PA[i * 3] - root[w]); if (comp.get(find(v[0])) !== wings[w] || Math.min(...v.map(out)) > 1.2) continue;
    idx.push(...v.map(i => { const k = whole(TAIL, i); tear[k] = -10 - out(i); return k; }));
  }
  { const A = enemyAnchors(kind); if (A.nozzles?.length) engine(A.nozzles[0], A.nozzleRadius ?? 0.4, { pos, nor, col, part, idx, skin, nook, tear }); }
  const S = finish(pos, nor, col, part, idx, loops, root, zm, { skin, nook, tear });
  if (fin) S.hot[FIN].set(mid(fin, 0), fin.lo[1], mid(fin, 2));
  S.badge = badgeOf(g); if (mine) g.dispose(); delete uncut[kind];
  return (shapes[kind] = S);
}
// An engine out of its aircraft: the fan at the front, casings, belts, the pipe; lying where it lay, its mouth at `at`. Bare metal, scorched.
function engine(at, r, o) {
  const R = Math.max(0.3, r * 0.92), n = 9, rings = [[-6.2, 0.10], [-5.8, 0.94], [-6.0, 1.0], [-4.6, 1.0], [-4.5, 0.8], [-3.2, 0.72], [-3.1, 0.92], [-2.3, 0.9], [-0.2, 0.86], [0, 0.98], [0, 0.94], [-0.9, 0.5]], first = o.part.length;
  for (let k = 0; k < rings.length; k++) for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), [z, q] = rings[k], deep = k < 2 || k > 9, w = deep ? 0.04 : [0.2, 0.17, 0.09, 0.13, 0.22][(k + (i % 3 === 0 ? 2 : 0)) % 5];
    o.pos.push(at.x + c * q * R, at.y + s * q * R, at.z + z * R); o.nor.push(k === 0 ? 0 : c * 0.95, k === 0 ? 0 : s * 0.95, deep ? (k < 2 ? -1 : 1) : 0.2); o.col.push(w, w * 0.92, w * 0.84); o.part.push(ENGINE); o.skin.push(c, s, q * R, deep ? 2 : 3); o.nook.push(k === 11 ? 0.3 : deep ? 0.7 : 1, deep ? -2 : 0);          // (deep: the blades of the fan, the back of the pipe)
    o.tear.push(50);
  }
  for (let k = 0; k < rings.length - 1; k++) if (k !== 1 && k !== 9) for (let i = 0; i < n; i++) { const a = first + k * (n + 1) + i, b = a + n + 1; o.idx.push(a, b, a + 1, a + 1, b, b + 1); }
}
// (both ways of cutting end here; skins: what the paint knows of each corner: skin and nook for the enemy's own kinds, shine for the player's)
function finish(pos, nor, col, part, idx, loops, root, zm, skins) {
  // a cut end is closed with a burnt hollow: a cone sunk into the part, so it is a broken tube and not a shell with nothing in it
  for (const { p, e } of loops.values()) {
    let x = 0, y = 0, z = 0; for (const i of e) { x += pos[i * 3]; y += pos[i * 3 + 1]; z += pos[i * 3 + 2]; }
    const m = e.length, wing = p === RIGHT || p === LEFT, d = p === NOSE ? 1 : -1, w = wing ? -Math.sign(root[p]) : 0, hub = part.length;
    // (let in by half a metre, so that the torn edge of the skin stands out round it)
    const more = (px, py, pz, nx, ny, nz, c, t) => { pos.push(px, py, pz); nor.push(nx, ny, nz); col.push(c[0], c[1], c[2]); part.push(p); if (skins.shine) skins.shine.push(0); else { skins.skin.push(nx, ny, 0.5, 0); skins.nook.push(0.6, 0); } skins.tear.push(t); }, X = x / m, Y = y / m, Z = z / m, nz = wing ? 0 : d;
    more(X - w * 1.1, Y, Z - nz * 1.3, w, 0, nz, [0.05, 0.022, 0.01], -1);
    for (let k = 0; k < m; k += 2) {
      const a = part.length, E = [e[k], e[k + 1]].map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]); for (const q of E) more(q[0] + (X - q[0]) * 0.05 - w * 0.5, q[1] + (Y - q[1]) * 0.05, q[2] - nz * 0.5, w, 0, nz, [0.02, 0.018, 0.016], -1); idx.push(a, a + 1, hub);
      if (skins.shine ? (k * 3 + p) % 8 > 1 : (k * 7 + p * 5) % 4 < 2) continue;          // (strips of skin and the ends of stringers, bent out of it: on every second side, on every fourth of the finer ones)
      const b = part.length, h = ((k * 37 + p * 11) % 10) / 10, out = [E[0][0] - X, E[0][1] - Y], l = Math.hypot(...out) || 1, far = 0.35 + 0.6 * h, bend = (h * 1.7 % 1 - 0.35) * 0.5, u = 0.15 + 0.3 * h, v = u + 0.16 + 0.3 * (1 - h);
      const on = f => [0, 1, 2].map(j => E[0][j] + (E[1][j] - E[0][j]) * f), A0 = on(u), A1 = on(v), n0 = [out[0] / l, out[1] / l, 0]; for (const q of [A0, A1]) more(q[0] - w * 0.3, q[1], q[2] - nz * 0.3, ...n0, [0.13, 0.125, 0.115], -2); more(A0[0] + n0[0] * bend + w * far, A0[1] + n0[1] * bend, A0[2] + nz * far, ...n0, [0.16, 0.15, 0.13], -2); idx.push(b, b + 1, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry(), wide = new Float32Array(part.length); wide.set(part);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aPart', new THREE.BufferAttribute(wide, 1)); geo.setIndex(idx);
  geo.setAttribute('aTear', new THREE.Float32BufferAttribute(skins.tear, 1)); if (skins.shine) geo.setAttribute('aShine', new THREE.Float32BufferAttribute(skins.shine, 1)); else { geo.setAttribute('aSkin', new THREE.Float32BufferAttribute(skins.skin, 4)); geo.setAttribute('aNook', new THREE.Float32BufferAttribute(skins.nook, 2)); }
  // the middle of each part (what it tumbles about), how big it is, and where it burns
  const mids = [], reach = [], hot = [], has = Array.from({ length: PARTS }, () => false), LO = has.map(() => [1e9, 1e9, 1e9]), HI = has.map(() => [-1e9, -1e9, -1e9]);
  for (let i = 0; i < part.length; i++) { const p = part[i], lo = LO[p], hi = HI[p]; has[p] = true; for (let d = 0; d < 3; d++) { const v = pos[i * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; } }
  for (let p = 0; p < PARTS; p++) {
    const lo = LO[p], hi = HI[p]; if (!has[p]) { mids.push(new THREE.Vector3()); reach.push(0); hot.push(new THREE.Vector3()); continue; }
    mids.push(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)); reach.push(Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 2);
    hot.push(p === NOSE || p === TAIL ? new THREE.Vector3(0, 0.2, zm) : p > TAIL ? mids[p].clone() : new THREE.Vector3(root[p] * 1.1, mids[p].y, mids[p].z));
  }
  return { geometry: geo, mids, reach, hot, has, tris: idx.length / 3 };
}
// An aircraft of the player's own kinds, as a friend or a named ace flies it: it is not built of closed parts, so it is cut by planes. What sticks out past the root of
// the wing, and hangs together with the wing or lies along it, goes with the wing; tails and noseplanes stay on the body, and one fin comes off by itself. Cut twice (round 19): its
// far-off shape as soon as it is expected, and in its place the close one (src/friend-shape.js), glass, coat and all, once that is made. pipes: where its engines end, for the one that flies out.
export function cutCraft(g, pipes, r) { const run = cuttingCraft(g, pipes, r); for (;;) { const x = run.next(); if (x.done) return x.value; } }
// Where a fin stands on it: as low as it is still a thin thing by itself (skins, rudder and cap, whatever touches). { h: the height it is cut at, own(corner): is that corner on it, x, z } or null.
// id: which corners are the same place; free(corner): not on a wing.
function* finOf(P, T, at, id, zm, free) {
  let top = 0; const up = new Int32Array(id.length), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, tri = [];
  for (let t = 0; t < T; t++) {
    let hi = -1e9, z = 0, ok = true; for (let k = 0; k < 3; k++) { const i = at(t * 3 + k); hi = Math.max(hi, P[i * 3 + 1]); z = Math.max(z, P[i * 3 + 2]); ok &&= free(i); }
    if (ok && hi > 0.4 && z > zm - 2) { tri.push(t); if (z > zm + 1) top = Math.max(top, hi); }
  }
  for (let h = 0.45; h < top - 0.7; h += 0.1) {
    yield;
    for (const t of tri) for (let k = 0; k < 3; k++) { const i = id[at(t * 3 + k)]; up[i] = i; }
    for (const t of tri) { let a = -1; for (let k = 0; k < 3; k++) { const i = at(t * 3 + k); if (P[i * 3 + 1] <= h) continue; if (a >= 0) up[find(id[i])] = find(id[a]); a = i; } }
    const lots = new Map(), lot = i => { const r = find(id[i]); return lots.get(r) ?? lots.set(r, { r, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, in: false }).get(r); }, wide = (L, x, y, z) => [x, y, z].forEach((v, d) => { L.lo[d] = Math.min(L.lo[d], v); L.hi[d] = Math.max(L.hi[d], v); });
    for (const t of tri) for (let k = 0; k < 3; k++) {
      const i = at(t * 3 + k), j = at(t * 3 + (k + 1) % 3), hi = P[i * 3 + 1], hj = P[j * 3 + 1]; if (hi > h) wide(lot(i), P[i * 3], hi, P[i * 3 + 2]); if ((hi > h) === (hj > h)) continue;
      const L = lot(hi > h ? i : j), u = (h - hi) / (hj - hi), x = P[i * 3] + (P[j * 3] - P[i * 3]) * u, z = P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * u; wide(L, x, h, z); L.x0 = Math.min(L.x0, x); L.x1 = Math.max(L.x1, x); L.z0 = Math.min(L.z0, z); L.z1 = Math.max(L.z1, z);
    }
    const all = [...lots.values()], touch = (a, c) => [0, 1, 2].every(d => a.lo[d] < c.hi[d] + 0.05 && a.hi[d] > c.lo[d] - 0.05); let best = null;
    for (const from of all) {
      if (from.in) continue; const on = [from], F = { on, top: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; from.in = true;
      for (let k = 0; k < on.length; k++) { const L = on[k]; F.top = Math.max(F.top, L.hi[1]); F.x0 = Math.min(F.x0, L.x0); F.x1 = Math.max(F.x1, L.x1); F.z0 = Math.min(F.z0, L.z0); F.z1 = Math.max(F.z1, L.z1); for (const c of all) if (!c.in && touch(L, c)) { c.in = true; on.push(c); } }
      if (F.top - h > 0.7 && F.x1 - F.x0 < 0.5 && F.z1 - F.z0 > 0.7 && F.z0 > zm + 0.4 && (!best || F.top > best.top + 0.02)) best = F;
    }
    if (best) { const of = new Set(best.on.map(L => L.r)); return { h, own: i => P[i * 3 + 1] > h && free(i) && of.has(find(id[i])), x: (best.x0 + best.x1) / 2, z: (best.z0 + best.z1) / 2 }; }
  }
  return null;
}
// (the same a few faces at a time: it stops for breath, and is taken up again in the next frame)
function* cuttingCraft(g, pipes = null, r0 = 0.4) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, D = g.attributes.aDrive?.array, I = g.index?.array, n = P.length / 3, T = (I ? I.length : n) / 3, at = k => (I ? I[k] : k), zm = 0.8;
  let span = 0; for (let i = 0; i < n; i++) span = Math.max(span, Math.abs(P[i * 3]));
  const out = Math.max(0.9, span * 0.3), up = new Int32Array(n), id = new Int32Array(n), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map();
  for (let i = 0; i < n; i++) {
    const k = ((Math.round(P[i * 3] * 1e3) + 4e4) * 8e4 + Math.round(P[i * 3 + 1] * 1e3) + 4e4) * 8e4 + Math.round(P[i * 3 + 2] * 1e3), j = seen.get(k); if (j === undefined) seen.set(k, i); id[i] = j ?? i; up[i] = i;
    if (Math.abs(P[i * 3]) > out) up[i] = id[i]; if (i % 2000 === 1999) yield;
  }
  yield;
  for (let t = 0; t < T; t++) for (const s of [1, -1]) { let a = -1; for (let k = 0; k < 3; k++) { const i = at(t * 3 + k); if (P[i * 3] * s <= out) continue; if (a >= 0) up[find(i)] = find(a); a = i; } }          // (what hangs together out there)
  const lots = new Map();
  const box = (i, v) => { const r = find(i); let c = lots.get(r); if (!c) lots.set(r, c = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], part: -1 }); for (let d = 0; d < 3; d++) { if (v[d] < c.lo[d]) c.lo[d] = v[d]; if (v[d] > c.hi[d]) c.hi[d] = v[d]; } };
  for (let i = 0; i < n; i++) if (Math.abs(P[i * 3]) > out) box(i, [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) {          // (and where its faces come in over the root)
    const i = at(t * 3 + k), s = Math.sign(P[i * 3]); if (Math.abs(P[i * 3]) <= out) continue;
    for (const j of [at(t * 3 + (k + 1) % 3), at(t * 3 + (k + 2) % 3)]) if (P[j * 3] * s < out) { const u = (P[i * 3] - s * out) / (P[i * 3] - P[j * 3]); box(i, [s * (out + 1e-4), P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * u, P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * u]); }
  }
  yield;
  const root = [0, 0, 0], half = [0, 0, 0];
  for (const [part, s] of [[RIGHT, 1], [LEFT, -1]]) {
    const own = [...lots.values()].filter(c => c.lo[0] * s > 0 && c.hi[0] * s > 0);
    root[part] = s * out; half[part] = span - out; if (!own.length) continue;
    // (it is many pieces: skins, slats, flaps, pylons. From those out at its tip inward, whatever touches; what is also fast to the body goes along only if it lies no further aft than the tip does)
    const far = own.filter(c => Math.max(-c.lo[0], c.hi[0]) > span * 0.8), aft = Math.max(...far.map(c => c.hi[2])), on = [...far], touch = (a, c) => [0, 1, 2].every(d => a.lo[d] < c.hi[d] + 0.07 && a.hi[d] > c.lo[d] - 0.07);
    for (const c of on) c.part = part;
    for (let k = 0; k < on.length; k++) for (const c of own) if (c.part < 0 && touch(on[k], c) && (Math.min(Math.abs(c.lo[0]), Math.abs(c.hi[0])) > out + 0.05 || (c.lo[2] + c.hi[2]) / 2 < aft)) { c.part = part; on.push(c); }
  }
  const fin = yield* finOf(P, T, at, id, zm, i => (Math.abs(P[i * 3]) <= out || lots.get(find(i)).part < 0) && !(D?.[i * 4 + 3] > 1.5));          // (nor a blade) yield;
  const cutAt = (x, y) => zm + 0.35 * y + 0.4 * Math.sin(x * 5.1 + y * 3.7) + 0.25 * Math.sin(y * 9.3 - x * 2.2);
  const pos = [], nor = [], col = [], part = [], idx = [], loops = new Map(), tear = [], shine = [];
  const put = (p, v, stump = false) => {
    tear.push(stump ? -10 - Math.abs(v[0] - stump) : p === RIGHT || p === LEFT ? Math.abs(v[0] - root[p]) : p === FIN ? v[1] - fin.h : Math.abs(v[2] - cutAt(v[0], v[1])));          // (how far from where it tears)
    pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); col.push(v[6], v[7], v[8]); shine.push(v[9]); part.push(p); return part.length - 1;
  };
  // cuts a flat piece in two where f goes through nothing: what lies on the plus side, what on the minus side, and the edge between
  const cut = (poly, f) => {
    const F = poly.map(f), plus = [], minus = [], edge = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length], fa = F[k], fb = F[(k + 1) % poly.length];
      (fa >= 0 ? plus : minus).push(a);
      if (fa >= 0 !== fb >= 0) { const u = fa / (fa - fb), w = a.map((x, d) => x + (b[d] - x) * u); w[9] = Math.min(a[9], b[9]); plus.push(w); minus.push(w); edge.push(w); }
    }
    return [plus, minus, edge];
  };
  const fan = (p, poly, stump) => { if (poly.length < 3) return; const v = poly.map(x => put(p, x, stump)); for (let k = 2; k < v.length; k++) idx.push(v[0], v[k - 1], v[k]); };
  const rim = (p, edge) => { if (edge.length === 2) (loops.get(p) ?? loops.set(p, { p, e: [] }).get(p)).e.push(put(p, edge[0]), put(p, edge[1])); };
  for (let t = 0; t < T; t++) {
    if (t % 90 === 89) yield;
    let body = [], right = false, left = false, up3 = false;
    for (let k = 0; k < 3; k++) { const i = at(t * 3 + k), o = i * 3, s = D ? D[i * 4 + 3] : 0; body.push([P[o], P[o + 1], P[o + 2], N[o], N[o + 1], N[o + 2], C[o], C[o + 1], C[o + 2], s > 1.5 ? 0 : s]); if (Math.abs(P[o]) > out) { const c = lots.get(find(i)); right ||= c.part === RIGHT; left ||= c.part === LEFT; if (c.part < 0) up3 ||= !!fin?.own(i); } else up3 ||= !!fin?.own(i); }
    for (const [wing, s] of [[RIGHT, 1], [LEFT, -1]]) if (wing === RIGHT ? right : left) {          // (one face may run from tip to tip; its root once more, on the body: the stump, seen only when that wing has gone)
      const [off, rest, edge] = cut(body, v => v[0] * s - out); fan(wing, off); rim(wing, edge); if (off.some(v => v[0] * s < out + 1.2)) fan(TAIL, cut(off, v => out + 1.2 - v[0] * s)[0], s * out); body = rest;
    }
    if (body.length < 3) continue;
    if (up3) {          // (its foot on the body is closed with a dark lid, hidden while it stands)
      const [off, rest, edge] = cut(body, v => v[1] - fin.h); fan(FIN, off); body = rest;
      if (edge.length === 2) { const lid = [edge[0], edge[1], [fin.x, fin.h, fin.z]].map(v => [v[0], fin.h - 0.03, v[2], 0, 1, 0, 0.02, 0.019, 0.017, 0]); fan(TAIL, lid); fan(TAIL, [lid[1], lid[0], lid[2]]); }
      if (body.length < 3) continue;
    }
    const [tail, nose, edge] = cut(body, v => v[2] - cutAt(v[0], v[1])); fan(TAIL, tail); fan(NOSE, nose); rim(TAIL, edge); rim(NOSE, edge);
  }
  yield;
  if (pipes?.length) { const o = { pos, nor, col, part, idx, tear, skin: [], nook: [] }, was = part.length; engine(pipes[0], r0, o); for (let i = was; i < part.length; i++) shine.push(o.skin[(i - was) * 4 + 3] === 2 ? 0 : 0.5); }
  const S = finish(pos, nor, col, part, idx, loops, root, zm, { tear, shine }); if (fin && S.has[FIN]) S.hot[FIN].set(fin.x, fin.h, fin.z);
  return S;
}
// For the viewer: a broken jet with its parts pulled `gap` metres apart (modelshot, shapeview: src/ends.js:buildBroken).
export function buildBroken(kind = 'fighter', gap = 2) {
  const S = kind.attributes ? cutCraft(kind) : cutShape(kind), g = S.geometry.clone(), P = g.attributes.position, A = g.attributes.aPart;
  for (let i = 0; i < P.count; i++) { const p = A.getX(i); P.setXYZ(i, P.getX(i) + (p === RIGHT ? gap : p === LEFT ? -gap : 0), P.getY(i), P.getZ(i) + (p === NOSE ? -gap : p === TAIL || p === FIN ? gap : p === ENGINE ? gap * 3 : 0)); }
  return g;
}

// ---------------------------------------------------------------- the pool
class Piece {
  constructor() {
    this.alive = false; this.loose = false; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.axis = new THREE.Vector3(1, 0, 0);
    this.rate = 0; this.drag = 0.2; this.age = 0; this.ribbon = -1; this.fire = false; this.seed = 0;
  }
}
class Hulk {
  constructor() { this.on = false; this.kind = 'fighter'; this.shape = null; this.of = null; this.r = this.g = this.b = 1; this.w = 1; this.since = 0; this.pieces = Array.from({ length: PARTS }, () => new Piece()); }
}

// Where a part tore off: eaten away along a ragged line, soot, bright edges, and heat in them; the inside of the skin with its frames; the hollow of the break.
const HINGES = 'attribute vec3 aHinge; attribute vec3 aAxis; attribute vec4 aDrive;', SUN_WHOLE = 'vSunTo = transpose(mat3(modelMatrix)) * uSunTo;', EYE_WHOLE = 'vEye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);', TEAR = /* glsl */`
{
  vec3 w = vTear.xyz; vec4 r1 = texture2D(uGrit, w.xz * 0.23 + w.y * 0.31), r2 = texture2D(uGrit, vec2(w.z * 0.71 + w.x * 0.9, w.y * 0.83 + w.x * 0.27)); float wide = max(length(dFdx(w)), length(dFdy(w)));
  float ring = smoothstep(0.36, 0.44, abs(fract(w.z / 0.62) - 0.5)), rib = smoothstep(0.38, 0.45, abs(fract((atan(w.y, w.x) + w.x * 0.4) * 2.6) - 0.5)); vec3 bones = mix(vec3(0.018, 0.017, 0.013), vec3(0.085, 0.082, 0.055), max(ring, rib * 0.7) * clamp(1.4 - wide * 5.0, 0.0, 1.0)) * (0.5 + r2.r);
  float tear = vTear.w; if (tear < -60.0) { tear += 100.0; if (w.z < uCut + 0.4 * sin(w.x * 5.1)) discard; }          // (a stump on a tail that has lost its nose ends where the tail does)
  if (tear < 40.0) {
    if (tear < 0.0 && tear > -9.0) rawAt = 1.0; if (tear < -1.5 && tear > -9.0) diffuseColor.rgb = vec3(0.10, 0.095, 0.085) * (0.4 + r2.r);
    else if (tear < 0.0 && tear > -9.0) { diffuseColor.rgb = bones * 0.8; totalEmissiveRadiance += vec3(1.5, 0.30, 0.025) * smoothstep(0.56, 0.72, r1.g * 0.5 + r2.g * 0.5) * 0.5; }
    else {
      float eaten = clamp((r1.r * 0.55 + r2.g * 0.65 - 0.33) * 2.4, 0.0, 0.95), in0 = tear < 0.0 ? 11.0 - eaten + tear : tear - eaten; if (in0 < 0.0) discard;
      float burnt = 1.0 - smoothstep(0.0, 2.1, in0 + (r1.g - 0.5) * 2.4), edge = 1.0 - smoothstep(0.015, 0.05 + wide, in0);
      rawAt = max(burnt * 0.9, gl_FrontFacing ? 0.0 : 1.0); if (!gl_FrontFacing) diffuseColor.rgb = bones; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013, 0.012, 0.011), burnt * 0.9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.32, 0.30), edge * 0.55);
      totalEmissiveRadiance += vec3(1.7, 0.36, 0.03) * (1.0 - smoothstep(0.01, 0.13, in0)) * smoothstep(0.50, 0.70, r1.b * 0.4 + r2.r * 0.6) * 0.55;
    }
  }
}`;
// A scrap of skin for the fight's small pieces (combat.js, `bits`; its Shards draw them): a thin plate bent and torn all round, its stringers still on the inside, that side dull primer.
// As the plain one it takes the place of it is a metre each way about its middle, wide at -X; its scale upward is how much it is bent, not how thick.
export function scrapGeometry() {
  const pos = [], col = [], nx = 4, nz = 3, j = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1 - 0.5, at = (i, k, y = 0) => {
    const u = i / nx, v = k / nz, rim = i === 0 || i === nx || k === 0 || k === nz ? 1 : 0.35, wide = 1 - 0.55 * u, x = u - 0.5 + j(i, k + 9) * 0.2 * rim, z = (v - 0.5) * wide + 0.08 * u + j(i + 5, k) * 0.2 * rim; return [x, 0.075 * Math.cos(z * 3.4) + 0.05 * x * z * 4 + j(i + 2, k + 3) * 0.035 * rim + y, z]; };
  const tri = (a, b, c, ca, cb, cc) => { pos.push(...a, ...b, ...c); for (const q of [ca, cb, cc]) col.push(q[0], q[1], q[2]); }, soot = (i, k, m) => { const e = i === 0 || i === nx || k === 0 || k === nz ? 0.3 + 0.5 * (j(i + 3, k + 1) + 0.5) : 0.95 + 0.2 * j(i, k); return [m[0] * e, m[1] * e, m[2] * e]; };
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (i === nx - 1 && k === 0) continue;          // (a corner gone)
    const q = [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]], T = q.map(([a, b]) => at(a, b)), U = q.map(([a, b]) => at(a, b, -0.004)), c = q.map(([a, b]) => soot(a, b, [1, 1, 1])), d = q.map(([a, b]) => soot(a, b, [0.62, 0.66, 0.42]));
    tri(T[0], T[1], T[2], c[0], c[1], c[2]); tri(T[0], T[2], T[3], c[0], c[2], c[3]); tri(U[0], U[2], U[1], d[0], d[2], d[1]); tri(U[0], U[3], U[2], d[0], d[3], d[2]);
  }
  for (const k of [1, 2]) for (let i = 0; i < nx - 1; i++) { const a = at(i, k), b = at(i + 1, k), l = v => [v[0], v[1] - 0.035, v[2]], c = [0.5, 0.52, 0.36]; tri(a, l(a), l(b), c, c, c); tri(a, l(b), b, c, c, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
export class Ends {
  constructor(C, far) {
    this.C = C; this.hulks = Array.from({ length: HULKS }, () => new Hulk()); this.last = ''; this.force = ''; this.mesh = {}; this.made = 0; this.soon = []; this.rough = []; this.far = far;
    this.struck = new THREE.Vector3(); this.struckAt = -1;          // where the last round or missile went off, and when: says which side the damage is on
    for (const kind of ENEMY_KINDS) this.mesh[kind] = this._mesh(far, kind);
    this.plain = this._mesh(far); this.meshes = [...Object.values(this.mesh), this.plain];          // (the last is never used: friends and named aces wear another shader, and it is built with the rest on the title screen)
  }
  _mesh(far, kind = null) {
    const at = Array.from({ length: HULKS * PARTS }, () => new THREE.Matrix4()), tint = new Float32Array(HULKS * 3).fill(1), badge = new THREE.Vector3(0, 0, 0.001);
    const g = new THREE.InstancedBufferGeometry(), own = kind ? [['aSkin', 4], ['aNook', 2]] : [['aShine', 1]], each = kind ? [['aStick', 4]] : [['aStick', 4], ['aCoat', 4], ['aCoatNose', 3]];
    for (const [k, w] of [['position', 3], ['normal', 3], ['color', 3], ['aPart', 1], ['aTear', 1], ...own]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * w), w));
    for (const [k, w] of each) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(HULKS * w), w).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    const m = new THREE.Mesh(g, this._paint(far, kind, at, tint, badge)); m.frustumCulled = false; m.visible = false; m.at = at; m.tint = tint; m.badge = badge; m.cut = false;
    return m;
  }
  // The paint of the whole one, and what is torn. as: what the whole one's was made with (friends and named aces: src/friend-shape.js, `args`).
  _paint(far, kind, at, tint, badge, as = [[4, 2, 0.001], 99]) {
    const noise = far?.uGrit?.value ?? null, mat = kind ? foeMaterial(far, [0, 0, 0.001], [0, 0, 1, 99], kind, noise) : friendMaterial(far, ...as), first = mat.onBeforeCompile; mat.side = THREE.DoubleSide;
    mat.onBeforeCompile = sh => {
      first(sh);
      sh.uniforms.uPart = { value: at }; sh.uniforms.uTint = { value: tint }; sh.uniforms.uCut = { value: CUT[kind] ?? 0.8 }; sh.uniforms.uStrips = { value: 0 }; if (kind) sh.uniforms.uBadge = { value: badge };
      sh.vertexShader = sh.vertexShader.replace(HINGES, 'attribute float aShine; const vec3 aHinge = vec3(0.0), aAxis = vec3(1.0, 0.0, 0.0);')          // (nothing on a wreck answers its stick)
        .replace('#include <common>', `#include <common>\nuniform mat4 uPart[${HULKS * PARTS}]; uniform vec3 uTint[${HULKS}]; attribute float aPart, aTear; varying vec4 vTear;`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n mat4 partAt = uPart[gl_InstanceID * ${PARTS} + int(aPart + 0.5)]; float loose = partAt[0].w;${kind ? '' : ' vec4 aDrive = vec4(0.0, 0.0, 0.0, aShine);'} objectNormal = mat3(partAt) * objectNormal;`)
        .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= uTint[gl_InstanceID];')
        .replace(EYE_WHOLE, 'vEye = transpose(mat3(partAt)) * (cameraPosition - partAt[3].xyz);').replace(SUN_WHOLE, 'vSunTo = transpose(mat3(partAt)) * uSunTo;')
        // (the bottom row of a part's matrix says whether it has torn off: until then what is inside the break is folded away)
        .replace('#include <project_vertex>', `bool stump = aTear < -9.0; vTear = vec4(position, stump ? aTear - 100.0 * loose : loose > 0.5 ? aTear : 50.0); if (stump ? (position.x > 0.0 ? partAt[1].w : partAt[2].w) < 0.5 : loose < 0.5 && aTear < 0.0) transformed = vec3(0.0);
          transformed = (partAt * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec4 vTear; uniform float uCut; float rawAt = 0.0;')
        .replace('#include <normal_fragment_maps>', 'roughnessFactor = mix(roughnessFactor, 0.96, rawAt); metalnessFactor *= 1.0 - rawAt;\n#include <normal_fragment_maps>')          // (soot, primer and frames do not mirror the sky)
        .replace('#include <alphamap_fragment>', TEAR + '\n#include <alphamap_fragment>')
      // (the sea is painted, not built: what is under it is not drawn, as with the ships)
        .replace('#include <dithering_fragment>', 'if (vFarWorld.y < 0.0) discard;\n#include <dithering_fragment>');
    };
    mat.customProgramCacheKey = () => (kind ? 'far-hulk-foe' : 'far-hulk-friend');
    return mat;
  }
  // The shape of a kind, cut and put on its mesh.
  _ready(kind) {
    const m = this.mesh[kind];
    if (!m) return null;
    const S = m.whole ? (m.shape ??= cutCraft(m.whole, m.pipes, m.pipe)) : cutShape(kind, this.C.foeMesh?.[kind]?.close.geometry);
    if (!m.cut) { m.cut = true; const g = m.geometry; for (const k in S.geometry.attributes) g.setAttribute(k, S.geometry.attributes[k]); if (S.badge) m.badge.set(...S.badge); g.setIndex(S.geometry.index); }
    return S;
  }
  // An aircraft of the player's own kinds is about to fly with or against him (combat.js, _friendKind): F: { id, mesh }. Its broken shape is made in a frame of its own, soon after.
  expect(F) {
    const key = '*' + F.id;
    if (this.mesh[key] || !F.mesh?.geometry) return;
    const m = this.mesh[key] = this._mesh(this.far); m.whole = F.mesh.geometry; m.pipes = F.anchors.nozzles; m.pipe = F.anchors.nozzleRadius; this.meshes.push(m); this.C.jet.scene.add(m); this.soon.push(key); this.rough.push(key);
  }
  // Its close shape has been made since (src/friend-shape.js): that is cut too, a little at a time, and takes the place of the far-off one while none of them is broken.
  _finer() {
    for (const key of this.rough) {
      const m = this.mesh[key], near = m.cut && this.C.friendMids?.kinds[key.slice(1)]?.mesh; if (!near) continue;
      if (!m.fine) { const x = (m.run ??= cuttingCraft(near.geometry, m.pipes, m.pipe)).next(); if (!x.done) return; m.run = null; m.fine = x.value; return; }
      if (this.hulks.some(h => h.on && h.kind === key)) continue;
      m.geometry.dispose(); m.shape = m.fine; m.cut = false; m.material = this._paint(this.far, null, m.at, m.tint, m.badge, near.args); this._ready(key); this.rough.splice(this.rough.indexOf(key), 1); return;
    }
  }
  _key(e) { return e.craft ? '*' + e.craft.id : e.friend ? '*' + e.aircraft : e.kind; }
  can(e) { return !!this.mesh[this._key(e)]; }
  get up() { let n = 0; for (const h of this.hulks) if (h.on) n++; return n; }

  clear() { for (const h of this.hulks) if (h.on) { for (const p of h.pieces) this._gone(p); if (h.of) h.of.hulk = null; h.on = false; h.of = null; } }
  shift(v) { for (const h of this.hulks) if (h.on) for (const p of h.pieces) p.pos.add(v); }
  _gone(p) { p.alive = false; this.C.trails.close(p.ribbon); p.ribbon = -1; }

  // A broken jet out of the pool, in place of `e`: all four parts still on it. null if there is none to be had.
  take(e) {
    if (e.hulk) return e.hulk;
    if (!this.can(e)) return null;
    let h = null; for (const x of this.hulks) if (!x.on) { h = x; break; }
    if (!h) return null;
    const key = this._key(e), T = e.craft ? e.tint : null, G = e.craft ? friendCoat(e.craft.id)?.gain : null;          // (its own paint, as in combat.js, _layJets)
    h.shape = this._ready(key); h.on = true; h.kind = key; h.of = e; h.w = big(e); h.since = this.C.now; h.shots = e.shots ?? 0; h.r = (T?.[0] ?? 1) * (G?.[0] ?? 1); h.g = (T?.[1] ?? 1) * (G?.[1] ?? 1); h.b = (T?.[2] ?? 1) * (G?.[2] ?? 1); h.coat = T?.coat ? T : null; h.foe = !!e.craft; h.scar = e.sway?.scar || this.C.friendMids?.stick.get(e)?.scar || 1;          // (scar: the side it was burnt on)
    e.hulk = h;
    for (const [i, p] of h.pieces.entries()) { p.alive = h.shape.has[i]; p.loose = false; p.ribbon = -1; p.fire = false; p.age = 0; }
    return h;
  }
  // One part comes away: thrown outward by `push` m/s, tumbling. smoke: does it drag a trail; fire: does it burn.
  loosen(h, i, push, smoke, fire) {
    const p = h.pieces[i], e = h.of, C = this.C, w = h.w;
    if (!p.alive || p.loose || !e) return p;
    p.loose = true; p.age = 0; p.seed = Math.random() * 7; p.quat.copy(e.quat);
    p.pos.copy(h.shape.mids[i]).applyQuaternion(e.quat).add(e.pos);
    _a.copy(h.shape.mids[i]).setY(0).normalize().applyQuaternion(e.quat);
    const wing = i === RIGHT || i === LEFT, small = i > TAIL; if (i === FIN) _a.set(rnd(0.6), 1, 0.3).applyQuaternion(e.quat); else if (i === ENGINE) _a.set(rnd(0.5), -0.3, 0.8).applyQuaternion(e.quat);
    p.vel.copy(e.vel).multiplyScalar((wing ? 0.72 : i === NOSE ? 1 : 0.88) + rnd(0.05)).addScaledVector(_a, push * (0.7 + Math.random() * 0.6)); p.vel.y += push * (0.2 + 0.7 * Math.random()); p.vel.x += rnd(5); p.vel.z += rnd(5);
    // a wing goes over and over along its span; the nose and the tail go end over end, slower the bigger they are
    if (wing) p.axis.set(1, rnd(0.35), rnd(0.35)); else p.axis.set(i === NOSE ? -1 : 1, rnd(0.6), rnd(0.8));
    p.axis.normalize().applyQuaternion(e.quat); p.rate = (wing || small ? 3.4 + Math.random() * 3 : 1.3 + Math.random() * 1.8) / Math.sqrt(w) * (Math.random() < 0.5 && wing ? -1 : 1);
    p.drag = wing ? 0.24 : i === FIN ? 0.4 : i === ENGINE ? 0.05 : i === NOSE ? 0.11 : 0.15; p.fire = fire;
    p.ribbon = smoke ? C.trails.open(fire ? 4.6 : 3, (small ? 0.35 : 0.6) * w, (small ? 3.4 : fire ? 9 : 4.5) * w, 0.72, fire ? 0.13 : 0.3) : -1;
    return p;
  }
  // All that is still on it comes away, and the aircraft itself is no more.
  apart(e, push = 16, all = false) {
    const h = e.hulk;
    if (!h) return;
    const cold = Math.random() < 0.5 ? LEFT : RIGHT;          // (one wing burns, the other only smokes; all: out of a fireball, whatever is left)
    for (let i = 0; i < PARTS; i++) if (i < FIN || i === ENGINE || Math.random() < 0.5) this.loosen(h, i, i > TAIL ? push * 1.5 : push, i !== FIN, i !== FIN && (all || (i !== cold && i !== NOSE)));          // (the fin goes by itself, or down with the tail)
    this.letGo(e);
  }
  // The aircraft gives up its place: what is still fixed to it goes on by itself.
  letGo(e) {
    const h = e.hulk;
    if (!h) return;
    for (let i = 0; i < FIN; i++) if (h.pieces[i].alive && !h.pieces[i].loose) this.loosen(h, i, 8, i === TAIL, i === TAIL);
    if (!h.pieces[ENGINE].loose) this._gone(h.pieces[ENGINE]);          // (nobody has seen it)
    h.of = null; e.hulk = null;
  }

  // ---------------------------------------------------------------- the ends
  // Shot down (combat.js, _fallStart): choose the end and begin it. Returns true if the usual small blast is to be left out.
  start(e, how) {
    const C = this.C, w = big(e), land = C.ground ? Math.max(0, C.ground(e.pos.x, e.pos.z, e.pos.y)) : 0, far = e.pos.distanceToSquared(C.player.pos) > 81e6;
    const fresh = C.now - this.struckAt < 0.05 && how !== 'beam', free = this.up < HULKS;
    if (fresh) _a.subVectors(this.struck, e.pos).applyQuaternion(_q.copy(e.quat).invert()); else _a.set(rnd(), 0, rnd());
    const l = _a.length() || 1, side = clamp(_a.x / l * 1.2, -1, 1), aft = clamp(_a.z / l * 1.2, -1, 1);
    const o = this.about ??= { kind: '', size: 1, how: '', side: 0, aft: 0, height: 0, sea: true, sink: 0, cut: true, last: '', pipe: false };
    o.kind = e.kind; o.size = e.size; o.how = how; o.side = side; o.aft = aft; o.height = e.pos.y - land; o.sea = land <= 0; o.sink = -e.vel.y; o.cut = free && !far && this.can(e); o.last = this.last; o.pipe = e.pipe >= 0;
    let end = this.force || chooseEnd(o);
    if (!o.cut && (end === 'wing' || end === 'parts' || end === 'skip')) end = 'dive';
    this.last = end;
    e.end = end; e.endT = 0; e.endN = 0; e.endSide = Math.abs(side) > 0.15 ? Math.sign(side) : Math.random() < 0.5 ? -1 : 1; e.burn = 0; e.aoa = 0;
    e.spin = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.2) / w;
    if (end === 'roll') { const x = e.pipe >= 0 ? (e.anchors ?? enemyAnchors(e.kind)).nozzles[e.pipe]?.x : 0; if (x) e.endSide = Math.sign(x); e.spin = e.endSide * (0.8 + Math.random() * 0.5) / Math.sqrt(w); e.fall = 4.5 + Math.random() * 3.5; }
    else if (end === 'wing') { e.fall = 13 + Math.random() * 4; e.spin = -e.endSide * (2.1 + Math.random() * 0.9) / Math.sqrt(w); e.heading = Math.atan2(-e.fwd.x, -e.fwd.z); }
    else if (end === 'parts') e.fall = 0.3 + Math.random() * 0.6;
    else if (end === 'ball') e.fall = 1e-3;
    else if (end === 'skip') { e.fall = 40; e.spin = 0; }
    else e.fall = 14 + Math.random() * 6;
    if (far) e.fall = Math.min(e.fall, 3);          // (nobody is near enough to see it all the way down)
    if (end === 'wing') { const h = this.take(e), i = lost(e); if (h) { this.loosen(h, i, 20, true, false); C.explode(_b.copy(h.shape.hot[i]).applyQuaternion(e.quat).add(e.pos), 0.55 * w); return true; } }
    else if (end === 'skip') this.take(e);
    else if ((end === 'dive' || end === 'roll') && o.cut && this.up < HULKS - 2 && e.kind !== 'heli' && e.kind !== 'lifter' && e.pos.distanceToSquared(C.player.pos) < 9e6 && Math.random() < 0.75) { const h = this.take(e); if (h) this.loosen(h, h.shape.has[FIN] && Math.random() < 0.6 ? FIN : ENGINE, 17, true, true); }          // (what the hit tears off it is a part of this very aircraft)
    return end === 'ball';          // (its own is bigger, and comes at once)
  }
  // A big one hit hard, and still flying (combat.js, _hitEnemy): the engine nearest to the blow goes, once. Its pipe is dark from then on, and the fire and
  // the smoke come from there (`e.pipe`: which). News: 'engine:out', the aircraft.
  engineOut(e) {
    const C = this.C, Z = (e.anchors ?? enemyAnchors(e.kind)).nozzles, w = big(e);
    if (C.now - this.struckAt < 0.05) _a.subVectors(this.struck, e.pos).applyQuaternion(_q.copy(e.quat).invert()); else _a.set(rnd(9), 0, 0);
    let i = 0; for (let k = 1; k < Z.length; k++) if (Math.abs(Z[k].x - _a.x) < Math.abs(Z[i].x - _a.x)) i = k;
    e.pipe = i; _b.copy(Z[i]).applyQuaternion(e.quat).add(e.pos);
    C.explode(_b, 0.4 * w); for (let k = 0; k < 2; k++) { C._throw(e, 4 + k, false); C.thrown?.pos.copy(_b); }
    C.emit('engine:out', e);
  }
  // Where it burns: the fire and the smoke both start here (into out).
  burnsAt(e, out) {
    const A = e.anchors ?? enemyAnchors(e.kind), Z = A.nozzles;
    if (e.end === 'wing' && e.hulk) out.copy(e.hulk.shape.hot[lost(e)]);
    else if (e.end === 'roll') { let n = Z[0]; for (const z of Z) if (z.x * e.endSide > n.x * e.endSide) n = z; out.copy(n); if (Z.length < 2) out.x += e.endSide * 0.5; }
    else out.copy(Z[0]).multiplyScalar(0.6);
    return out.applyQuaternion(e.quat).add(e.pos);
  }
  // One step of the way down.
  step(e, dt) {
    const C = this.C, v = e.vel, w = big(e), land = C.ground && e.pos.y < 4200 ? Math.max(0, C.ground(e.pos.x, e.pos.z, e.pos.y)) : 0;
    e.fall -= dt; e.endT += dt;
    const t = e.endT;
    if (e.end === 'skip') { if (!this._skip(e, dt, land, w)) return; }
    else {
      if (e.end === 'wing') {
        // flat: all its speed goes into the turning; the nose sweeps round and round and it comes down like a leaf
        const k = Math.min(1, t * 0.7), drag = Math.exp(-0.42 * k * dt);
        v.x *= drag; v.z *= drag; v.y += (-68 - v.y) * ease(dt, 0.55 * k + 0.1);
        e.heading += e.spin * k * dt;
        const nose = -0.16 * k + 0.09 * Math.sin(t * 2.3), c = Math.cos(nose);
        _b.set(-Math.sin(e.heading) * c, Math.sin(nose), -Math.cos(e.heading) * c); e.fwd.lerp(_b, ease(dt, 3 + 5 * k)).normalize();
        e.bank += (e.endSide * -0.3 + 0.16 * Math.sin(t * 1.7 + e.orbit) - e.bank) * ease(dt, 1.6);
      } else {
        // some lift is left in it at first, less and less: a long line down that steepens (rolling on one engine it holds up longest)
        const lift = e.end === 'roll' ? Math.max(0, 0.75 - t * 0.09) : e.end === 'dive' ? Math.max(0, 0.45 - t * 0.12) : 0.2;
        v.y -= G0 * 1.5 * (1 - lift) * dt; v.multiplyScalar(Math.exp(-(e.end === 'roll' ? 0.06 : 0.03) * dt));
        if (e.end === 'roll') { const a = e.endSide * -0.1 * dt, x = v.x, z = v.z; v.x = x + z * a; v.z = z - x * a; }          // (it slews toward the dead side)
        C._steer(e.fwd, _c.copy(v).normalize(), 1.1 * dt);
        e.bank += e.spin * (e.end === 'roll' ? 0.75 + 0.45 * Math.sin(t * 1.9) : Math.min(1, 0.25 + t * 0.2)) * dt;
      }
      e.pos.addScaledVector(v, dt); e.speed = v.length(); C._pose(e);
      // on the way: a scrap comes off it, a spurt of fire
      if (e.end !== 'parts' && t > e.endN && e.dist < 5000) { e.endN = t + 0.7 + Math.random() * 1.6; C._throw(e, 4 + Math.floor(Math.random() * 3), false); this.burnsAt(e, _a); C._spawn('boil', _a, v.x * 0.8, v.y * 0.8, v.z * 0.8, 1.2, 2 * w, 9 * w); }
    }
    this.burnsAt(e, _a); if (e.end === 'skip') _a.y += 5 * w;          // (it goes up off the fire: laid along the water it was a black road painted on it)
    C.trails.feed(e.trail, _a, C.now, 0.07, 2.2);
    if (e.end !== 'skip' && e.pos.y < land + 4) this.crash(e, land); else if (e.fall <= 0) { if ((e.end === 'wing' || e.end === 'dive') && e.pos.y - land < -2.5 * v.y) e.fall = 0.05; else this.burstUp(e); }          // (so near the end of its way, it goes the whole of it)
  }
  // It comes apart in the air.
  burstUp(e) {
    const C = this.C, w = big(e), ball = e.end === 'ball' || (e.end === 'roll' && Math.random() < 0.6) || e.kind === 'drone', n = e.k.pieces - 1;
    e.fall = 0; C.trails.close(e.trail); e.trail = -1; e.trailLv = 0;
    const h = this.take(e);
    C.explode(e.pos, (ball ? 1.7 : 0.95) * w); C.emit('breakup', e, false);
    if (h) {
      // (a fireball leaves two of the four; a break-up all of them, and fewer scraps with them)
      if (ball) { const a = Math.random() < 0.5 ? NOSE : TAIL, b = Math.random() < 0.5 ? RIGHT : LEFT; for (let i = 0; i < PARTS; i++) if (i !== a && i !== b && i !== ENGINE && !h.pieces[i].loose) this._gone(h.pieces[i]); }
      this.apart(e, ball ? 34 : 15, ball);
      for (let i = 2; i < (ball ? n : Math.min(n, 4)); i++) C._throw(e, i, false);
    } else for (let i = 0; i < n; i++) C._throw(e, i, false);
  }
  // It meets the sea or the land.
  crash(e, land) {
    const C = this.C, w = big(e), sea = land <= 0, cliff = land - e.pos.y > CLIFF;          // (into the side of a cliff: it goes off there, not on the top)
    e.fall = 0; C.trails.close(e.trail); e.trail = -1; e.trailLv = 0; if (!cliff) e.pos.y = land + 5;
    if (e.hulk) { for (const p of e.hulk.pieces) if (!p.loose) this._gone(p); this.letGo(e); }
    C.groundBlast(e.pos, 1.15 * w, sea); C.emit('breakup', e, true);
    for (let i = 0; i < e.k.pieces - 1; i++) C._throw(e, i, true);
    if (!cliff) C.scars.add(e.pos, land, (sea ? 34 : 17) * w, 1);
  }
  // Down on the water. endN: how often it has touched (10: ploughing in, 20: going under). Returns false when it is over.
  _skip(e, dt, land, w) {
    const C = this.C, v = e.vel, flat = Math.hypot(v.x, v.z) || 1; let nose = 0.07;
    if (land > 0 && e.pos.y < land + 4) { this.crash(e, land); return false; }          // (a shore came first)
    if (e.endN < 10) {
      // a glide for the water, the wings coming level; once it has touched, only weight brings it back down
      if (e.endN === 0) { v.y += (-clamp(e.pos.y * 0.34, 6, 58) - v.y) * ease(dt, 1.5); const s = Math.max(0.2, 1 - 7 * dt / flat); if (flat > 130) { v.x *= s; v.z *= s; } }
      else v.y -= 15 * dt;
      const level = Math.round(e.bank / 6.2832) * 6.2832;
      e.bank += (level + 0.09 * Math.sin(e.endT * 2.6 + e.orbit) - e.bank) * ease(dt, e.endN ? 1.2 : 1.8);
      e.pos.addScaledVector(v, dt);
      if (e.pos.y < 1.4 && v.y < 0) {
        e.pos.y = 1.4; this.spray(e.pos, v, (1.5 - 0.25 * e.endN) * w);
        if (flat > 90 && e.endN < 3) { v.y = 12.5 - 3.2 * e.endN + rnd(1.5); v.x *= 0.8; v.z *= 0.8; e.bank += e.endSide * (0.1 + 0.12 * Math.random()); e.endN++; C.scars.add(e.pos, 0, 13 * w, 0, 11); }
        else { e.endN = 10; v.y = 0; e.endT = 0; if (Math.random() < 0.6) { const h = e.hulk; if (h) this.loosen(h, e.endSide > 0 ? RIGHT : LEFT, 24, false, false); } }
      }
      _b.set(v.x / flat * Math.cos(nose), Math.sin(clamp(v.y / flat * 0.6 + nose, -0.35, 0.2)), v.z / flat * Math.cos(nose)).normalize();
      C._steer(e.fwd, _b, 1.4 * dt);
    } else if (e.endN < 20) {
      // it digs in: a wall of water, the nose going under
      const s = Math.exp(-1.35 * dt); v.x *= s; v.z *= s; v.y = 0; e.pos.addScaledVector(v, dt); e.pos.y = 1.1;
      e.heading = Math.atan2(-e.fwd.x, -e.fwd.z) + e.endSide * 0.5 * dt * Math.min(1, flat / 60);
      _b.set(-Math.sin(e.heading), -0.13, -Math.cos(e.heading)).normalize(); C._steer(e.fwd, _b, 1.6 * dt);
      e.bank += (e.endSide * 0.2 - e.bank) * ease(dt, 1);
      if ((e.smokeT -= dt) <= 0 && flat > 14) { e.smokeT = 0.09; this.spray(e.pos, v, 0.35 + flat / 150 * w, 2); }
      if (flat < 9) { e.endN = 20; e.endT = 0; e.smokeT = 0; C.scars.add(e.pos, 0, 30 * w, 0.8); }
    } else {
      // and it goes down by the nose
      e.pos.y -= (0.35 + e.endT * 0.28) * dt * w; v.set(0, 0, 0);
      e.heading = Math.atan2(-e.fwd.x, -e.fwd.z); const d = Math.min(1.1, 0.13 + e.endT * 0.11); _b.set(-Math.sin(e.heading) * Math.cos(d), -Math.sin(d), -Math.cos(e.heading) * Math.cos(d)); C._steer(e.fwd, _b, 0.3 * dt);
      if (e.endT > 9) {
        e.fall = 0; C.trails.close(e.trail); e.trail = -1; e.trailLv = 0;
        if (e.hulk) { for (const p of e.hulk.pieces) if (!p.loose) this._gone(p); this.letGo(e); }
        return false;
      }
    }
    e.speed = v.length(); C._pose(e);
    return true;
  }

  // ---------------------------------------------------------------- for the replay (tape.js keeps `code` while a jet falls)
  code(e) { return Math.max(0, ENDS.indexOf(e.end)) * 2 + (e.endSide > 0 ? 1 : 0); }
  // A falling jet of the replay, put in the state it was in. Then, when the tape says it broke up: against the surface (low), or in the air.
  mirror(e, code) {
    const end = ENDS[code >> 1] ?? '';
    if (e.end === end && (e.hulk || (end !== 'wing' && end !== 'skip'))) return;
    e.end = end; e.endSide = code & 1 ? 1 : -1; e.endT = 0; e.endN = 0;
    if (end === 'wing') { const h = this.take(e); if (h) this.loosen(h, lost(e), 20, true, false); } else if (end === 'skip') this.take(e);
  }
  again(e, low) {
    const C = this.C, land = C.ground ? Math.max(0, C.ground(e.pos.x, e.pos.z)) : 0;
    if (low) { if (e.hulk) { for (const p of e.hulk.pieces) if (!p.loose) this._gone(p); this.letGo(e); } if (land - e.pos.y < CLIFF) C.scars.add(e.pos, land, (land > 0 ? 17 : 34) * big(e), 1); }
    else if (this.take(e)) { if (e.end === 'ball') { this._gone(e.hulk.pieces[NOSE]); this._gone(e.hulk.pieces[e.endSide > 0 ? RIGHT : LEFT]); } this.apart(e, e.end === 'ball' ? 34 : 15, e.end === 'ball'); }
    e.end = '';
  }

  // Water thrown up where something meets the sea at `v`: a sheet of it goes on ahead, and a column stands behind.
  spray(pos, v, k, n = 7) {
    const C = this.C; _c.copy(pos).setY(2.6);
    // (round 21: with the burst's pictures the water is the thrown water of those, one great curtain or a small one: jets of it drawn out were a row of icicles)
    const real = PICTURES.burst; if (real && (n > 3 || Math.random() < 0.35)) C._geyser(_c, (n > 3 ? 0.34 : 0.2) * k);
    for (let i = 0; i < n; i++) if (!real || i % 2 === 0) C._spawn(i % 2 ? 'spout' : 'foam', _c, v.x * (0.25 + 0.35 * Math.random()) + rnd(16), (12 + Math.random() * 24) * Math.sqrt(k), v.z * (0.25 + 0.35 * Math.random()) + rnd(16), 1.1 + Math.random() * 0.9, 3.5 * k, (11 + Math.random() * 7) * k);
    if (n > 3) C.emit('splash', pos, k);
  }

  // The parts that are loose: down, over and over, until each meets something. (Called with the scraps, from combat.js's _debris.)
  fly(dt) {
    const C = this.C, G = C.ground;
    for (let k = 0; k < HULKS; k++) {
      const h = this.hulks[k];
      if (!h.on) continue;
      if (h.of && !(h.of.fall > 0)) this.letGo(h.of);          // (its aircraft is over and nobody said so: the replay, after a cut)
      let left = 0;
      for (let i = 0; i < PARTS; i++) {
        const p = h.pieces[i];
        if (!p.alive) continue;
        if (!p.loose) { if (i === FIN && !h.of && !h.pieces[TAIL].alive) this._gone(p); else if (i !== ENGINE || h.of) left++; continue; }          // (a fin still on its tail goes with it)
        p.age += dt; p.vel.y -= G0 * 1.35 * dt; p.vel.multiplyScalar(Math.exp(-p.drag * dt)); p.pos.addScaledVector(p.vel, dt);
        p.quat.premultiply(_q.setFromAxisAngle(p.axis, p.rate * dt));
        const land = G && p.pos.y < 4200 ? Math.max(0, G(p.pos.x, p.pos.z, p.pos.y)) : 0;
        if (p.pos.y < land + 1) { const cliff = land - p.pos.y > CLIFF; if (!cliff) p.pos.y = land + 1; this._lands(h, i, p, land, cliff); continue; }
        if (p.age > 34) { this._gone(p); continue; }
        left++;
        if (p.ribbon >= 0) C.trails.feed(p.ribbon, _a.copy(h.shape.hot[i]).sub(h.shape.mids[i]).applyQuaternion(p.quat).add(p.pos), C.now, 0.08, 2);
      }
      if (!left && !h.of) h.on = false;
    }
  }
  _lands(h, i, p, land, cliff) {
    const C = this.C, k = h.w * (i === RIGHT || i === LEFT ? 0.6 : 0.8), near = p.pos.distanceToSquared(C.player.pos) < 36e6;
    this._gone(p);
    if (land <= 0) {
      if (near) { this.spray(p.pos, p.vel, k, 5); _c.copy(p.pos).setY(3); if (PICTURES.burst) C._geyser(_c, 0.26 * k); else for (let n = 0; n < 2; n++) C._spawn('spout', _c, rnd(4), (30 + 18 * n) * Math.sqrt(k), rnd(4), 1.9 + 0.3 * n, 5 * k, (13 - 3 * n) * k); }
      C.scars.add(p.pos, 0, (i === TAIL ? 24 : 13) * h.w, p.fire && i === TAIL ? 0.7 : 0, i === TAIL && p.fire ? 60 : 13);
    } else {
      for (let n = 0; n < (near ? 6 : 3); n++) C._spawn(n < 4 ? 'dust' : 'clod', p.pos, rnd(26) * k, 8 + Math.random() * 22, rnd(26) * k, 1.6 + Math.random() * 1.4, 3 * k, (n < 4 ? 15 : 0.8) * k);
      if (p.fire) { C._spawn('boil', p.pos, 0, 9, 0, 1.3, 3 * k, 13 * k); if (!cliff) C.scars.add(p.pos, land, 8 * h.w, i === TAIL ? 0.8 : 0.4, 60); }
    }
  }

  // ---------------------------------------------------------------- drawing
  // Lay out the broken ones for this frame. warm: the first frames, with everything drawn empty so its shader is built; after
  // those, one kind's shape is built or cut every fourth frame, while the title is still up.
  draw(warm, laid = 0) {
    for (const m of this.meshes) m.geometry.instanceCount = 0;
    for (let k = 0; k < HULKS; k++) {
      const h = this.hulks[k];
      if (!h.on) continue;
      const m = this.mesh[h.kind], n = m.geometry.instanceCount++;
      m.tint[n * 3] = h.r; m.tint[n * 3 + 1] = h.g; m.tint[n * 3 + 2] = h.b; const A = m.geometry.attributes, K = A.aStick; if (A.aCoat) { K.array[n * 4 + 3] = (h.foe ? 4 : 0) + 0.45 * h.scar; coatOn(h.coat, A, n); } else { K.array[n * 4 + 2] = 0.85 * h.scar; K.array[n * 4 + 3] = Math.max(0, 4 - h.shots); } K.needsUpdate = true;
      for (let i = 0; i < PARTS; i++) {
        const p = h.pieces[i], M = m.at[n * PARTS + i];
        const T = h.pieces[TAIL], rides = i === FIN && !p.loose && T.loose;
        if (!p.alive || (i === ENGINE && !p.loose) || (!p.loose && !h.of && !rides) || (rides && !T.alive)) { M.makeScale(0, 0, 0); continue; }
        const from = p.loose ? p : rides ? T : h.of;
        if (p.loose || rides) { _a.copy(h.shape.mids[rides ? TAIL : i]).applyQuaternion(from.quat); _b.subVectors(from.pos, _a); } else _b.copy(from.pos);
        const s = from.age > 33 ? 34 - from.age : 1;
        M.compose(_b, from.quat, s < 1 ? _c.setScalar(Math.max(0.01, s)) : _one); M.elements[3] = p.loose || (i === NOSE || i === TAIL ? h.pieces[NOSE].loose || T.loose : false) ? 1 : 0; if (i === TAIL) { M.elements[7] = h.pieces[RIGHT].loose || !h.pieces[RIGHT].alive ? 1 : 0; M.elements[11] = h.pieces[LEFT].loose || !h.pieces[LEFT].alive ? 1 : 0; }
      }
    }
    for (const m of this.meshes) m.visible = m.geometry.instanceCount > 0 || (warm && (m === this.meshes[0] || m === this.plain));
    if (!warm && this.soon.length && laid % 2) {          // (one that is waited for: a millisecond or so every second frame)
      const m = this.mesh[this.soon[0]], x = m.shape ? null : (m.run ??= cuttingCraft(m.whole)).next();
      if (!x || x.done) { if (x) m.shape = x.value; m.run = null; this._ready(this.soon.shift()); }
    } else if (!warm && this.rough.length && laid % 2) this._finer();
    if (!warm && this.made < ENEMY_KINDS.length && laid > 20 && laid % 4 === 0) { const kind = ENEMY_KINDS[this.made]; if (laid % 8) { if (!shapes[kind]) wholeShape(kind, this.C.foeMesh?.[kind]?.close.geometry); } else { this._ready(kind); this.made++; } }
  }
  // The fire on one that is falling (combat.js, _drawJets), d metres from the camera.
  burns(S, e, d, now) {
    const w = big(e), end = e.end, k = 0.8 + 0.2 * Math.sin(now * 29 + e.orbit), flick = Math.floor(now * 17) * 0.61 + e.orbit, out = end === 'skip' && e.endN >= 10 ? Math.max(0, 1 - (e.endN >= 20 ? 0.4 + e.endT / 6 : 0.4)) : 1;
    if (out <= 0) return;
    this.burnsAt(e, _a);
    S.add(_a, Math.max((end === 'dive' ? 5 : 3.8) * w * k, d * 0.002), 9 * out, 3.6 * out, 0.6 * out, 0.7, 1 + (now * 0.8 + e.orbit) % 0.95, 2, 0.1);
    if (end === 'dive' || !end) S.add(e.pos, 4.4 * w * k, 7, 2.5, 0.35, 0.7, 2 + (now * 0.7 + e.orbit) % 0.95, 2, 0.1);
    if (d < 4500) {          // the flame drawn out behind it: longer the faster it goes
      // (two long tongues, where five round puffs were: hot at the root, dull and sooty at the end. Red never without its yellow: that came out pink. Round 26: as long again as they were, and a third, torn off now and then:
      // at 400 m a wreck was a bead at the end of a string)
      const l = -Math.min(1, e.speed / 200) * w / (e.vel.length() || 1), beat = Math.sin(now * 37 + e.orbit), lash = 0.5 + 0.5 * Math.sin(now * 11 + e.orbit * 3), long = end === 'dive' || !end ? 1.75 : 1.2;
      _a.addScaledVector(e.vel, l * 3.2 * long); S.add(_a, (3.1 + 0.5 * beat) * w, 11 * out, 4.4 * out, 0.6 * out, 0.45, flick + 1, 1, 0.11); S.streak(e.vel.x * l * 2.9 * long, e.vel.y * l * 2.9 * long, e.vel.z * l * 2.9 * long);
      _a.addScaledVector(e.vel, l * 5 * long); S.add(_a, (3.1 - 0.6 * beat) * w, 6 * out, 2.1 * out, 0.24 * out, 0.8, flick + 2.7, 1, 0.09); S.streak(e.vel.x * l * 4.8 * long, e.vel.y * l * 4.8 * long, e.vel.z * l * 4.8 * long);
      if (long > 1.5 && d < 2500) { _a.addScaledVector(e.vel, l * (6 + 5 * lash)); S.add(_a, (2.4 + 1.2 * lash) * w, 4.5 * (1 - 0.7 * lash) * out, 1.4 * (1 - 0.7 * lash) * out, 0.14 * out, 0.7, flick + 4.3, 1, 0.08); S.streak(e.vel.x * l * 4, e.vel.y * l * 4, e.vel.z * l * 4); }
    }
  }
  // And on the parts.
  glow(S, cam, now) {
    for (let k = 0; k < HULKS; k++) {
      const h = this.hulks[k];
      if (!h.on) continue;
      for (let i = 0; i < PARTS; i++) {
        const p = h.pieces[i];
        if (!p.alive || !p.loose || !p.fire) continue;
        _a.copy(h.shape.hot[i]).sub(h.shape.mids[i]).applyQuaternion(p.quat).add(p.pos);
        const d = _a.distanceTo(cam), f = Math.max(0.45, 1 - p.age / 16), l = -h.w / (p.vel.length() || 1);
        S.add(_a, Math.max((2.8 + 0.5 * Math.sin(now * 31 + p.seed)) * h.w, d * 0.0015), 9 * f, 3.6 * f, 0.5 * f, 0.65, Math.floor(p.seed) + (now * 1.1 + p.seed) % 0.95, 2, 0.1);
        if (d < 4000) { _a.addScaledVector(p.vel, l * 3.4); S.add(_a, (2.3 + 0.4 * Math.sin(now * 37 + p.seed)) * h.w, 8 * f, 2.7 * f, 0.3 * f, 0.6, p.seed + Math.floor(now * 16) * 0.61 + 1, 1, 0.1); S.streak(p.vel.x * l * 3, p.vel.y * l * 3, p.vel.z * l * 3); }
      }
    }
  }
}
