// Only what is in the picture, and only as much of it as can be made out there. For the great still meshes (the airfield's buildings, its lamps, walls and
// rocks, its vehicles and people, what stands on the ship): one mesh and one shader each, as ever, but the triangles lie in the list place by place, and in each place
// the stout bits first and the thin ones (a rail, a rung, a wire) last. Each frame says which stretches of the list are drawn: nothing behind the lens, and of a
// place far off only its first so many triangles. Nothing is written or sent again for it: a few numbers go with the draw.
//
// tidy()  puts a piece of a list in that order, once, as it is made;     InSight  hangs on the mesh and is asked each frame.
import * as THREE from 'three';
import { isWide } from './spent.js';
import { whole } from './in-steps.js';

// how thin a bit is, metres: a rail of 5 cm goes with the second class. The last class is never too thin to see
export const THIN = [0.6, 0.35, 0.2, 0.13, 0.08, 0.05, 0.03];
const KINDS = THIN.length + 1;
// A bit narrower than this many points of the picture is left out. (It would be a dot here and there, not a line: one point in five of its length.)
export const LEAST = 0.2;

// The triangles idx[from..to) over corners `pos` (three numbers each), put in order in place. `cell`: metres to a place; `clear(corner)`: it is seen through and has to be drawn
// after what lies behind it, in the order it was made; `nor`: the corners' normals; `glows(corner)`: it shines, and is seen from further than it is wide; `bone(corner)`: the row it moves with, a place for each unless it is all one (`whole`);
// `loose(corner)`: it goes about by itself, one place that is always drawn; `thin(corner)`: a wire that the shader keeps a point wide; `shade(corner)`: how much light it gets, a whole number
// `rough`: the list is made that many times more, each with everything stout drawn from fewer corners, none of them further from its place than so many metres
// `drop`: and what is narrower than that share of such a size is left out of that list
// (`idx` grows then, so it has to be a plain list). Gives the places: { x, y, z, r, bone, from, upto: how far the list goes for each class, rough: [[metres, from, upto], ...] }
// Numbers for foursomes of whole numbers, the same for the same ones: 0, 1, 2 ... in the order they are first asked for
// (their two lists are given back and used again: three pairs of them for every hut on the airfield kept the tidying of memory busy)
const spare = [], room = most => { for (let i = 0; i < spare.length; i++) if (spare[i].length >= most) return spare.splice(i, 1)[0]; return new Int32Array(Math.max(most, 4096)); };
class Ids {
  constructor(most) { let size = 16; while (size < most * 2) size *= 2; this.slot = room(size).fill(-1, 0, size); this.mask = size - 1; this.keys = room(most * 4); this.n = 0; }
  done() { spare.push(this.slot, this.keys); if (spare.length > 8) spare.length = 8; this.slot = this.keys = null; }
  of(a, b, c, d) {
    let i = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ Math.imul(d, 15485863); i = (i ^ i >>> 15) & this.mask; const K = this.keys;
    for (;;) { const s = this.slot[i]; if (s < 0) { const o = this.n * 4; K[o] = a; K[o + 1] = b; K[o + 2] = c; K[o + 3] = d; this.slot[i] = this.n; return this.n++; } const o = s * 4; if (K[o] === a && K[o + 1] === b && K[o + 2] === c && K[o + 3] === d) return s; i = i + 1 & this.mask; }
  }
}
export function* tidying(pos, idx, from, to, { cell = 60, nor, clear, glows, bone, whole = false, loose, thin, tint, shade, rough = [], drop = 0, floor = -1 / 0 } = {}) {
  const many = (to - from) / 3; if (many < 1) return [];
  let least = 1 / 0, most = -1; for (let i = from; i < to; i++) { const c = idx[i]; if (c < least) least = c; if (c > most) most = c; }
  const n = most - least + 1, up = new Int32Array(n), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[a > b ? a : b] = a > b ? b : a; };
  for (let i = 0; i < n; i++) up[i] = i;
  // corners at one spot belong together (the sides of a box do not share theirs), so do the three of a triangle
  let x0 = 1 / 0, y0 = 1 / 0, z0 = 1 / 0; for (let i = least * 3; i <= most * 3; i += 3) { if (pos[i] < x0) x0 = pos[i]; if (pos[i + 1] < y0) y0 = pos[i + 1]; if (pos[i + 2] < z0) z0 = pos[i + 2]; }
  const spots = new Ids(n), whose = new Int32Array(n); for (let c = least; c <= most; c++) { const i = c * 3, m = spots.n, o = spots.of(Math.round((pos[i] - x0) * 50), Math.round((pos[i + 1] - y0) * 50), Math.round((pos[i + 2] - z0) * 50), bone ? bone(c) : 0); if (o === m) whose[o] = c - least; else join(c - least, whose[o]); if ((c & 4095) === 4095) yield; } spots.done();
  yield; for (let i = from, k = 0; i < to; i += 3) { join(idx[i] - least, idx[i + 1] - least); join(idx[i] - least, idx[i + 2] - least); if ((++k & 4095) === 0) yield; }      // (a breath every few thousand: a town in one go was ten milliseconds)
  // each bit: its box, its surface, and which way that looks on the whole (a closed thing looks nowhere, a painted line up)
  const bits = new Int32Array(n).fill(-1), mine = new Int32Array(many), list = [];
  for (let t = 0; t < many; t++) {
    const i = from + t * 3, a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, root = find(idx[i] - least); let o = bits[root];
    if (o < 0) { bits[root] = o = list.length; list.push({ first: t, n: 0, lx: 1 / 0, ly: 1 / 0, lz: 1 / 0, hx: -1 / 0, hy: -1 / 0, hz: -1 / 0, s: 0, nx: 0, ny: 0, nz: 0, bone: bone ? bone(idx[i]) : 0, last: !!clear?.(idx[i]), lit: !!glows?.(idx[i]), loose: !!loose?.(idx[i]), wire: !!thin?.(idx[i]) }); }
    mine[t] = o; const q = list[o]; q.n++; if (clear?.(idx[i])) q.last = true; if (glows?.(idx[i])) q.lit = true;
    for (let j = 0; j < 3; j++) { const k = j ? j > 1 ? c : b : a, x = pos[k], y = pos[k + 1], z = pos[k + 2]; if (x < q.lx) q.lx = x; if (x > q.hx) q.hx = x; if (y < q.ly) q.ly = y; if (y > q.hy) q.hy = y; if (z < q.lz) q.lz = z; if (z > q.hz) q.hz = z; }
    const ex = pos[b] - pos[a], ey = pos[b + 1] - pos[a + 1], ez = pos[b + 2] - pos[a + 2], fx = pos[c] - pos[a], fy = pos[c + 1] - pos[a + 1], fz = pos[c + 2] - pos[a + 2], X = (ey * fz - ez * fy) / 2, Y = (ez * fx - ex * fz) / 2, Z = (ex * fy - ey * fx) / 2;
    const S = Math.sqrt(X * X + Y * Y + Z * Z); q.s += S; if (nor) { q.nx += nor[a] * S; q.ny += nor[a + 1] * S; q.nz += nor[a + 2] * S; } else { q.nx += X; q.ny += Y; q.nz += Z; } if ((t & 2047) === 2047) yield;      // (the way it is wound says nothing here: the builders write the normals out)
  }
  yield; let told = 0; const places = new Map(); let last = null, lx = 1e9, ly = 0, lz = 0, other = [null, 1e9, 0, 0], low = false;      // (`floor`: what lies wholly under that height has places of its own, each with its box: a deck may hide them, carrier-deck.js)
  for (const q of list) {
    if ((++told & 1023) === 0) yield;
    // (a bar's surface is four times its length times its thickness, a painted line's once)
    const l = Math.max(0.01, Math.hypot(q.hx - q.lx, q.hy - q.ly, q.hz - q.lz)), open = q.s > 0 ? Math.min(1, Math.hypot(q.nx, q.ny, q.nz) / q.s) : 0, w = q.s / l * (0.25 + 0.75 * open) * (q.lit ? 4 : q.wire ? 1.35 : 1);
    q.w = w; q.kind = q.last ? KINDS - 1 : 0; if (!q.last) while (q.kind < KINDS - 1 && w <= THIN[q.kind]) q.kind++;
    if (q.hy < floor !== low) { low = !low; const was = other; other = [last, lx, ly, lz]; [last, lx, ly, lz] = was; }
    const deep = floor - q.hy, under = low && !q.loose && !q.last ? `u${deep < 0.5 ? 0 : deep < 1 ? 1 : deep < 2 ? 2 : 3} ` : '', side = under ? cell / 3 : cell, cx = (q.lx + q.hx) / 2, cz = (q.lz + q.hz) / 2, key = q.loose ? 'loose' : whole ? (q.last ? 'last' : '') : q.last ? `last${q.bone}` : bone ? `b${q.bone}` : (() => {
      // (what was made one after the other and stands together stays together, in that order: a painted face a finger before its board is told from it, far off, only by being drawn after it)
      const cy = (q.ly + q.hy) / 2, near = last !== null && Math.hypot(cx - lx, cy - ly, cz - lz) < Math.max(4, l) && Math.hypot(cx - places.get(last).ax, cz - places.get(last).az) < side && (!under || last.startsWith(under)); lx = cx; ly = cy; lz = cz; return last = near ? last : `${under}${Math.floor(cx / side)} ${Math.floor(cz / side)}`;
    })();
    let p = places.get(key); if (!p) places.set(key, p = { lx: 1 / 0, ly: 1 / 0, lz: 1 / 0, hx: -1 / 0, hy: -1 / 0, hz: -1 / 0, bone: q.bone, last: q.last, loose: q.loose, ax: cx, az: cz });
    p.lx = Math.min(p.lx, q.lx); p.ly = Math.min(p.ly, q.ly); p.lz = Math.min(p.lz, q.lz); p.hx = Math.max(p.hx, q.hx); p.hy = Math.max(p.hy, q.hy); p.hz = Math.max(p.hz, q.hz); q.place = p;
  }
  // the list again: place by place (what is seen through last of all), class by class, each in the order it was made
  const all = [...places.values()].sort((a, b) => a.last - b.last); all.forEach((p, i) => { p.no = i; });
  const slotOf = q => q.place.no * KINDS + (q.last ? 0 : q.kind), was = new Int32Array(to - from); for (let i = from; i < to; i++) was[i - from] = idx[i];
  const lay = (T, bitOf, at) => {                            // (T: triangles, three corners each; bitOf: the bit each is of; at: where the list goes on)
    const slots = new Int32Array(all.length * KINDS + 1); for (const o of bitOf) slots[slotOf(list[o]) + 1]++; for (let i = 1; i < slots.length; i++) slots[i] += slots[i - 1];
    const ends = slots.slice(1), out = new Int32Array(T.length);      // (then added one after the other: written far beyond its end a list becomes a slow one)
    for (let t = 0; t < bitOf.length; t++) { const o = slots[slotOf(list[bitOf[t]])]++ * 3; out[o] = T[t * 3]; out[o + 1] = T[t * 3 + 1]; out[o + 2] = T[t * 3 + 2]; }
    if (at === idx.length) for (let i = 0; i < out.length; i++) idx.push(out[i]); else for (let i = 0; i < out.length; i++) idx[at + i] = out[i];
    return all.map((p, i) => [at + (i ? ends[i * KINDS - 1] : 0) * 3, Array.from({ length: KINDS }, (_, k) => at + ends[i * KINDS + k] * 3)]);
  };
  const first = lay(was, mine, from), more = []; for (let i = 0; i < rough.length; i++) { yield; const [T, bitOf] = yield* roughly(pos, nor, tint, was, mine, list, rough.slice(0, i + 1), [x0, y0, z0], bone, shade, drop * rough[i]); yield; more.push([rough[i], lay(T, bitOf, idx.length)]); }
  return all.map((p, i) => ({ x: (p.lx + p.hx) / 2, y: (p.ly + p.hy) / 2, z: (p.lz + p.hz) / 2, r: Math.hypot(p.hx - p.lx, p.hy - p.ly, p.hz - p.lz) / 2 + (p.loose ? 1e9 : 0.5), bone: p.bone, ...(p.hy < floor ? { box: [p.lx, p.ly, p.lz, p.hx, p.hy, p.hz] } : {}), from: first[i][0], upto: first[i][1], rough: more.map(([g, L]) => [g, ...L[i]]) }));
}
// (all at once; tidying() stops for breath, for whoever makes things a piece a frame)
export const tidy = (...a) => { const it = tidying(...a); let q = it.next(); while (!q.done) q = it.next(); return q.value; };
// The triangles from fewer corners: of all that lie in one box of so many metres (the largest of `sizes` that it is stouter than) one stands for the rest (one for each way they look and each colour), and what has no surface left goes.
// Only what is stout: a rail thinner than the box would be gone altogether. It stays as it is until it is too thin to be seen.
function* roughly(pos, nor, tint, was, mine, list, sizes, [x0, y0, z0], bone, shade, least1 = 0) {
  let least = 1 / 0, most = 0; for (const c of was) { if (c < least) least = c; if (c > most) most = c; }
  const n = most - least + 1, boxes = new Ids(n), box = new Int32Array(n).fill(-1), best = [], near = [], T = [], bitOf = [];
  const sizeOf = list.map(q => { let k = -1; if (!q.last && !q.loose && !q.wire) while (k + 1 < sizes.length && q.w > 1.2 * sizes[k + 1]) k++; return k; });
  // the box each corner lies in, and of each box the corner nearest its middle
  for (let t = 0; t < mine.length; t++) {
    if ((t & 2047) === 2047) yield; const k = sizeOf[mine[t]]; if (k < 0) continue; const g = sizes[k];
    for (let j = 0; j < 3; j++) {
      const c = was[t * 3 + j], i = c - least; if (box[i] >= 0) continue;
      const x = (pos[c * 3] - x0) / g, y = (pos[c * 3 + 1] - y0) / g, z = (pos[c * 3 + 2] - z0) / g, X = Math.round(x), Y = Math.round(y), Z = Math.round(z), d = (x - X) * (x - X) + (y - Y) * (y - Y) + (z - Z) * (z - Z), o = boxes.of(X, Y, Z, k + 4 * (bone ? bone(c) : 0));
      if (o === best.length) { best.push(c); near.push(d); } else if (d < near[o]) { best[o] = c; near[o] = d; } box[i] = o;
    }
  }
  yield;
  // of each box, for each way a surface looks there and each colour, the corner nearest to that one
  // (its colour and its slope to the last shade, which costs nothing, for the faces are as few either way: two slabs of a shelter's vault that lean by some degrees met in one corner, and through a long lens its wall was one pale sheet)
  const kindOf = c => Math.round(nor[c * 3] * 24) + 24 + 49 * (Math.round(nor[c * 3 + 1] * 24) + 24 + 49 * (Math.round(nor[c * 3 + 2] * 24) + 24 + 49 * Math.min(8000, Math.round(tint[c * 4 + 3] * 20 + 200)))), hue = c => Math.round(tint[c * 4] * 1000) + 1024 * (Math.round(tint[c * 4 + 1] * 1000) + 1024 * Math.round(tint[c * 4 + 2] * 1000));
  const kinds = new Ids(n), kind = new Int32Array(n), stand = [], off = [];
  for (let i = 0; i < n; i++) { if ((i & 4095) === 4095) yield; if (box[i] < 0) continue; const c = i + least, m = best[box[i]] * 3, o = kinds.of(box[i], kindOf(c), hue(c), shade ? shade(c) : 0), d = (pos[c * 3] - pos[m]) ** 2 + (pos[c * 3 + 1] - pos[m + 1]) ** 2 + (pos[c * 3 + 2] - pos[m + 2]) ** 2; if (o === stand.length) { stand.push(c); off.push(d); } else if (d < off[o]) { stand[o] = c; off[o] = d; } kind[i] = o; }
  yield; const seen = new Ids(mine.length);
  for (let t = 0; t < mine.length; t++) {
    if ((t & 2047) === 2047) yield; const a = was[t * 3], b = was[t * 3 + 1], c = was[t * 3 + 2]; if (list[mine[t]].w < least1 && !list[mine[t]].last) continue; if (sizeOf[mine[t]] < 0) { T.push(a, b, c); bitOf.push(mine[t]); continue; }
    const A = box[a - least], B = box[b - least], C = box[c - least]; if (A === B || B === C || A === C) continue;
    const p = kind[a - least], q = kind[b - least], r = kind[c - least], lo = Math.min(p, q, r), hi = Math.max(p, q, r), had = seen.n; if (seen.of(lo, p + q + r - lo - hi, hi, 0) !== had) continue; T.push(stand[p], stand[q], stand[r]); bitOf.push(mine[t]);
  }
  boxes.done(); kinds.done(); seen.done();
  return [T, bitOf];
}

// The same for what a builder (base.js) was given since `from`; and for the jobs that fill one, one after the other: gives the same jobs, and fills `places`
export const tidyingUp = (B, from, more) => { const T = B.tint; return tidying(B.pos, B.idx, from, B.idx.length, { nor: B.nor, tint: T, shade: B.dim && (c => Math.round(B.dim[c] * 100)), clear: c => T[c * 4 + 3] < -1.25 && T[c * 4 + 3] > -1.9, glows: c => { const a = T[c * 4 + 3]; return a > 0.02 && a <= 1 || a >= 4 && a < 6; }, bone: B.bone?.some(b => b) ? c => B.bone[c] : undefined, ...more }); };
export const tidyUp = (B, from, more) => whole(tidyingUp(B, from, more));
export const inPlaces = (B, jobs, places, more) => inOrder(B, jobs, from => places.push(...tidyUp(B, from, more)));
// (as many jobs as there were, and one: what a job made is put in order in the same one if it is little, else at the start of the next)
export const inOrder = (B, jobs, order) => { let owed = -1; const pay = () => { if (owed >= 0) { const from = owed; owed = -1; order(from); } }; return [...jobs.map(job => () => { pay(); const from = B.idx.length; job(); if (B.idx.length > from) { owed = from; if (B.idx.length - from < 3600) pay(); } }), pay]; };

// The four sides of the picture, once a frame for all of them: planes through the lens, and how many points of the picture a metre is at one metre's distance
const EYE = { x: 0, y: 0, z: 0, px: 800, n: new Float64Array(15), frame: -1 }, VP = new THREE.Matrix4();
export function lookFrom(camera, points) {
  const e = VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, n = EYE.n, c = camera.position; EYE.x = c.x; EYE.y = c.y; EYE.z = c.z; EYE.px = camera.projectionMatrix.elements[5] * points / 2;
  for (let k = 0; k < 5; k++) {                              // left, right, below, above, and what lies behind
    const s = k & 1 ? -1 : 1, r = k < 2 ? 0 : 1, x = k < 4 ? e[3] + s * e[r] : e[3], y = k < 4 ? e[7] + s * e[4 + r] : e[7], z = k < 4 ? e[11] + s * e[8 + r] : e[11], l = Math.hypot(x, y, z) || 1; n[k * 3] = x / l; n[k * 3 + 1] = y / l; n[k * 3 + 2] = z / l;
  }
  return EYE;
}
const wrap = d => d - 65536 * Math.round(d / 65536);
export const SIGHT = { all: false };                          // (all: everything is drawn, near and far alike, as if this file were not there: for tools/sightsame.chrome.mjs, which looks for a difference)
// how far off a ball is that is in the picture, metres to its near side; under 0 if it is not
export function seenAt(x, y, z, r, round = true) {
  if (SIGHT.all) return 0;
  const n = EYE.n, dy = y - EYE.y; let dx = x - EYE.x, dz = z - EYE.z; if (round) { dx = wrap(dx); dz = wrap(dz); }
  for (let k = 0; k < 15; k += 3) if (n[k] * dx + n[k + 1] * dy + n[k + 2] * dz < -r) return -1;
  return Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - r);
}
// the last class that can still be made out at so many metres
export const classAt = far => { const w = far * LEAST / EYE.px; let k = KINDS - 1; while (k > 0 && THIN[k - 1] < w) k--; return k; };

// ...and what is drawn of a place at so many metres: added to a list of stretches
export const OFF = 0.8;                                      // (a corner may stand so many points of the picture from its place)
const put = (S, p, far) => { let from = p.from, upto = p.upto; if (p.rough) { const g = far * OFF / EYE.px; for (const L of p.rough) if (L[0] <= g) { from = L[1]; upto = L[2]; } } S.add(from, upto[classAt(far)]); };

// (one call for all the stretches, where the browser has it: Safari since 15)
let asked = null, has = null;
const allAtOnce = r => { if (asked !== r) { asked = r; has = r.extensions?.has?.('WEBGL_multi_draw') ? r.extensions.get('WEBGL_multi_draw') : null; if (typeof has?.multiDrawElementsWEBGL !== 'function') has = null; } return has; };

export class InSight {
  constructor(mesh, places = []) {
    this.mesh = mesh; this.places = places; this.n = 0; this.at = new Int32Array(64); this.many = new Int32Array(64); this.triangles = 0;
    mesh.userData.sight = this; mesh.onAfterRender = (renderer, s, c, geometry) => { if (this.n > 1) this._rest(renderer, geometry.index); };      // (a shape without a list of triangles: the stretches are of its corners)
  }
  start() { this.n = 0; this.triangles = 0; }
  put(p, far) { put(this, p, far); }
  // one stretch of the list more (those that touch are one)
  add(from, to) {
    if (to <= from) return; this.triangles += (to - from) / 3; const k = this.n - 1; if (k >= 0 && this.at[k] + this.many[k] === from) { this.many[k] += to - from; return; }
    if (this.n === this.at.length) { for (const q of ['at', 'many']) { const a = new Int32Array(this.n * 2); a.set(this[q]); this[q] = a; } this.bytes = null; }
    this.at[this.n] = from; this.many[this.n++] = to - from;
  }
  end() { const g = this.mesh.geometry; g.setDrawRange(this.n ? this.at[0] : 0, this.n ? this.many[0] : 0); if (!this.n) this.mesh.visible = false; }
  // each frame, after lookFrom(): a still mesh whose places are where the world is
  see(all = false) { this.start(); for (const p of this.places) { if (all) { this.add(p.from, p.upto[KINDS - 1]); continue; } if (p.hid === true && !SIGHT.all) continue; const d = seenAt(p.x, p.y, p.z, p.r); if (d >= 0) put(this, p, d); } this.end(); }
  // the same for what stands on something that moves as one (the ship): M, where that is; `hidden(box)`: is all of that behind something?
  seeOn(M, hidden = null) {
    const e = M.elements; this.start();
    for (const p of this.places) { if (hidden !== null && p.box !== undefined && !SIGHT.all && hidden(p.box)) continue; const d = p.r > 1e8 ? 0 : seenAt(e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14], p.r, false); if (d >= 0) put(this, p, d); }
    this.end();
  }
  // the same for things that stand on rows of a table T (base-crew.js, twelve numbers a row), in a frame F of their own: { x, y, z, ax, az }
  seeRows(T, F, from = 0, to = this.places.length) {
    for (let i = from; i < to; i++) {
      const p = this.places[i], o = p.bone * 12, u = T[o] * p.x + T[o + 1] * p.y + T[o + 2] * p.z + T[o + 3], y = T[o + 4] * p.x + T[o + 5] * p.y + T[o + 6] * p.z + T[o + 7], v = T[o + 8] * p.x + T[o + 9] * p.y + T[o + 10] * p.z + T[o + 11];
      const d = seenAt(F.x + F.ax * u - F.az * v, F.y + y, F.z + F.az * u + F.ax * v, p.r); if (d >= 0) put(this, p, d);
    }
  }
  // the stretches after the first: the shader, the numbers and the pictures are all still set
  _rest(renderer, index) {
    const gl = renderer.getContext(); if (!index) { let sum = 0; for (let i = 1; i < this.n; i++) sum += this.many[i]; const all = allAtOnce(renderer); if (all) all.multiDrawArraysWEBGL(gl.TRIANGLES, this.at, 1, this.many, 1, this.n - 1); else for (let i = 1; i < this.n; i++) gl.drawArrays(gl.TRIANGLES, this.at[i], this.many[i]); renderer.info?.update?.(sum, gl.TRIANGLES, 1); return; }
    const often = this.mesh.geometry.isInstancedBufferGeometry ? this.mesh.geometry.instanceCount : 0, four = isWide(index), type = four ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, size = four ? 4 : 2, n = this.n; let sum = 0;
    const together = allAtOnce(renderer); for (let i = 1; i < n; i++) sum += this.many[i];
    if (often) for (let i = 1; i < n; i++) gl.drawElementsInstanced(gl.TRIANGLES, this.many[i], type, this.at[i] * size, often);
    else if (together) { const b = this.bytes ??= new Int32Array(this.at.length); for (let i = 1; i < n; i++) b[i] = this.at[i] * size; together.multiDrawElementsWEBGL(gl.TRIANGLES, this.many, 1, type, b, 1, n - 1); }
    else for (let i = 1; i < n; i++) gl.drawElements(gl.TRIANGLES, this.many[i], type, this.at[i] * size);
    renderer.info?.update?.(sum, gl.TRIANGLES, often || 1);
  }
}
