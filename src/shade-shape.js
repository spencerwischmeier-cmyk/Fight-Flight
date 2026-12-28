// What throws the aircraft's shadow on itself is a list of its own (BEAT, round 30).
//
// The shadow of the aircraft on its own skin, on the runway and in the seat is drawn from the sun into a picture whose dots are two and a half centimetres wide, with an edge some
// nine centimetres soft, in every frame: and it was drawn from the very shape he looks at, rivet strips, nozzle petals and all, 20,000 to 28,000 triangles. Here each piece gets a
// second list of triangles over the SAME corners, with every corner left out whose going moves the surface by less than a few millimetres (`EPS`, a fifth of a dot). The corners
// stay where they are on the chip, so flaps, bending wings and folded legs move as they did; only while the sun's picture is drawn does the piece lay its short list out
// (`onBeforeShadow`) and take its own back. Nothing is added to the scene, and what he sees is drawn from the whole shape as before.
//
// A piece with a hole in it (src/aircraft/hurt.js) throws its shadow from its whole list, until it is mended. A skin's parts that open (wheel wells, the bay) keep their place at the end.
import * as THREE from 'three';

export const EPS = 0.007;                      // metres a surface may move
const SEAT = 0.003;                            // (and in the seat, where the frame is an arm's length off)
const LEAST = 240;                             // triangles: below this it is not worth a list

// The list idx over corners pos (three numbers each), with fewer triangles. `kind(corner)`: corners of different kinds never become one (pieces that turn by themselves).
// `ends`: places in the list where another part begins that may be left off (their seams are kept). A corner may become its neighbour when the corner itself, and every corner that went
// before it there, still lies within `eps` of the triangles that are left. A generator: it stops for breath. Gives { idx, ends }.
export function* fewer(pos, idx, { eps = EPS, kind = null, ends = [] } = {}) {
  const n = pos.length / 3, own = new Int32Array(n).fill(-1), seen = new Map(), who = [], count = (idx.length / 3) | 0;
  // corners at one place are one
  for (let k = 0; k < idx.length; k++) {
    const c = idx[k]; if (own[c] >= 0) continue;
    const key = Math.round(pos[c * 3] * 4000) + 131072 * (Math.round(pos[c * 3 + 1] * 4000) + 65536 + 131072 * (Math.round(pos[c * 3 + 2] * 4000) + 131072)), of = kind ? kind(c) : 0;
    let at = seen.get(of); if (!at) seen.set(of, at = new Map()); let o = at.get(key); if (o === undefined) { at.set(key, o = who.length); who.push(c); } own[c] = o;
    if (k % 6000 === 5999) yield;
  }
  const m = who.length, P = new Float64Array(m * 3 + 3); for (let i = 0; i < m; i++) for (let q = 0; q < 3; q++) P[i * 3 + q] = pos[who[i] * 3 + q];
  yield;
  const T = new Int32Array(count * 3), part = new Uint8Array(count), dead = new Uint8Array(count), F = new Float64Array(count * 3), round = Array.from({ length: m }, () => []), sits = new Array(count), walls = new Map();
  let nt = 0, live = 0;
  const face = (a, b, c, out, o) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) return 0;
    out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l; return l;
  };
  const edges = new Map();
  for (let t = 0; t < count; t++) {
    const a = own[idx[t * 3]], b = own[idx[t * 3 + 1]], c = own[idx[t * 3 + 2]]; if (a === b || b === c || a === c) continue;
    if (!face(a, b, c, F, nt * 3)) continue;
    let p = 0; while (p < ends.length && t * 3 >= ends[p]) p++;
    T[nt * 3] = a; T[nt * 3 + 1] = b; T[nt * 3 + 2] = c; part[nt] = p; round[a].push(nt); round[b].push(nt); round[c].push(nt);
    for (let q = 0; q < 3; q++) { const u = T[nt * 3 + q], v = T[nt * 3 + (q + 1) % 3], key = u < v ? u * m + v : v * m + u, had = edges.get(key); if (had === undefined) edges.set(key, nt); else if (had >= 0) edges.set(key, part[had] === p ? -1 : had); }
    nt++; if (t % 1500 === 1499) yield;
  }
  live = nt;
  // an edge with one face only, or between two parts: its ends stay on the lines that met there, [a point and a way] each
  let e = 0; for (const [key, t] of edges) {
    if (t < 0) continue; const a = Math.floor(key / m), b = key % m, x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], l = Math.hypot(x, y, z), w = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2], x / l, y / l, z / l];
    for (const v of [a, b]) { let W = walls.get(v); if (!W) walls.set(v, W = []); W.push(w); } if (++e % 1500 === 0) yield;
  }
  edges.clear(); yield;
  // how far (squared) a point lies from a triangle
  const D = (p, a, b, c) => {
    a *= 3; b *= 3; c *= 3; p *= 3; const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, wx = P[p] - ax, wy = P[p + 1] - ay, wz = P[p + 2] - az;
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, d = uu * vv - uv * uv;
    let s = 0, t = 0; if (d > 1e-18) { s = (vv * wu - uv * wv) / d; t = (uu * wv - uv * wu) / d; }
    if (d <= 1e-18 || s < 0 || t < 0 || s + t > 1) {      // (beside it: the nearest of its three edges)
      let least = Infinity, S = 0, R = 0; const g = Math.min(1, Math.max(0, wu / uu)), h = Math.min(1, Math.max(0, wv / vv)), q = uu - 2 * uv + vv, k = Math.min(1, Math.max(0, (wv - wu + uu - uv) / (q || 1)));
      for (let i = 0; i < 3; i++) { const x = i === 0 ? g : i === 1 ? 0 : 1 - k, y = i === 0 ? 0 : i === 1 ? h : k, f = (wx - x * ux - y * vx) ** 2 + (wy - x * uy - y * vy) ** 2 + (wz - x * uz - y * vz) ** 2; if (f < least) { least = f; S = x; R = y; } } s = S; t = R; return least;
    }
    return (wx - s * ux - t * vx) ** 2 + (wy - s * uy - t * vy) ** 2 + (wz - s * uz - t * vz) ** 2;
  };
  const G = new Float64Array(3), fan = [], held = [], home = [], near = [], gone = new Uint8Array(m), E = eps * eps;
  // may v become u? Leaves in `home` which triangle of the new fan each point sits on
  const may = (v, u) => {
    const W = walls.get(v);
    if (W) { if (!walls.has(u)) return false; for (const w of W) { const x = P[u * 3] - w[0], y = P[u * 3 + 1] - w[1], z = P[u * 3 + 2] - w[2], k = x * w[3] + y * w[4] + z * w[5]; if ((x - k * w[3]) ** 2 + (y - k * w[4]) ** 2 + (z - k * w[5]) ** 2 > E) return false; } }
    fan.length = 0;
    for (const t of round[v]) {
      if (dead[t]) continue; const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; if (a === u || b === u || c === u) continue;
      if (!face(a === v ? u : a, b === v ? u : b, c === v ? u : c, G, 0)) return false;
      if (G[0] * F[t * 3] + G[1] * F[t * 3 + 1] + G[2] * F[t * 3 + 2] < 0.25) return false;
      fan.push(t);
    }
    home.length = 0; if (!fan.length) return false;
    for (const p of held) { let least = Infinity, on = -1; for (const t of fan) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], d = D(p, a === v ? u : a, b === v ? u : b, c === v ? u : c); if (d < least) { least = d; on = t; } } if (least > E) return false; home.push(on); }
    // (and nothing new may stand where no surface was: a pipe's lip, ring by ring, closed over its mouth, with every corner that was still close to something)
    const o = m * 3; for (const t of fan) {
      const a = T[t * 3] === v ? u : T[t * 3], b = T[t * 3 + 1] === v ? u : T[t * 3 + 1], c = T[t * 3 + 2] === v ? u : T[t * 3 + 2], x = a === u ? b : a, y = c === u ? b : c;
      for (let i = 0; i < 3; i++) {
        if (i === 0) for (let q = 0; q < 3; q++) P[o + q] = (P[a * 3 + q] + P[b * 3 + q] + P[c * 3 + q]) / 3; else { const w = i === 1 ? x : y; for (let q = 0; q < 3; q++) P[o + q] = (P[u * 3 + q] + P[w * 3 + q]) / 2; }
        let ok = false; for (const w of round[v]) if (!dead[w] && D(m, T[w * 3], T[w * 3 + 1], T[w * 3 + 2]) <= E) { ok = true; break; } if (!ok) return false;
      }
    }
    return true;
  };
  let steps = 0; const flat = new Float64Array(3);
  for (const most of [0.15, 0.5, 1, 1, 1, 1]) {      // (what hardly matters goes first; then as much as may)
    const before = live;
    for (let v = 0; v < m; v++) {
      if (gone[v]) continue; const R = round[v];
      if (++steps % 120 === 0) yield;
      near.length = 0; held.length = 0; held.push(v); flat.fill(0);
      for (const t of R) { if (dead[t]) continue; for (let q = 0; q < 3; q++) { const u = T[t * 3 + q]; if (u !== v && !near.includes(u)) near.push(u); flat[q] += F[t * 3 + q]; } if (sits[t]) for (const p of sits[t]) held.push(p); }
      if (!near.length) continue;
      // the neighbours, the one that lies most nearly in the plane here first
      const l = Math.hypot(flat[0], flat[1], flat[2]) || 1, lies = u => Math.abs((P[u * 3] - P[v * 3]) * flat[0] + (P[u * 3 + 1] - P[v * 3 + 1]) * flat[1] + (P[u * 3 + 2] - P[v * 3 + 2]) * flat[2]) / l;
      let best = -1; near.sort((a, b) => lies(a) - lies(b)); for (const u of near) { if (most < 1 && lies(u) > most * eps * 4) break; if (may(v, u)) { best = u; break; } }
      if (best < 0) continue;
      const to = round[best].filter(t => !dead[t]); gone[v] = 1;
      for (const t of R) {
        if (dead[t]) continue; sits[t] = undefined; const o = t * 3, a = T[o], b = T[o + 1], c = T[o + 2];
        if (a === best || b === best || c === best) { dead[t] = 1; live--; continue; }
        if (a === v) T[o] = best; else if (b === v) T[o + 1] = best; else T[o + 2] = best;
        face(T[o], T[o + 1], T[o + 2], F, o); to.push(t);
      }
      held.forEach((p, i) => (sits[home[i]] ??= []).push(p));
      if (walls.has(v)) { const W = walls.get(best); for (const w of walls.get(v)) if (!W.includes(w)) W.push(w); }
      round[v] = null; round[best] = to;
    }
    if (most === 1 && before - live < before * 0.03) break;
  }
  yield;
  const out = [], upto = ends.map(() => 0);
  for (let p = 0; p <= ends.length; p++) { for (let t = 0; t < nt; t++) if (!dead[t] && part[t] === p) out.push(who[T[t * 3]], who[T[t * 3 + 1]], who[T[t * 3 + 2]]); if (p < ends.length) upto[p] = out.length; }
  return { idx: out, ends: upto };
}

// ---- on a mesh
const lists = new WeakMap();                   // by shape: { index, ends, of: [the shape's own ends] }, or null: not worth one
export const SHORT = { on: true };             // (off: the shadow is drawn from the whole shape, as it was: for the checks)
const was = { on: false, index: null, count: Infinity };
function lay(renderer, object, camera, shadowCamera, geometry) {
  const S = SHORT.on ? lists.get(geometry) : null, U = geometry.userData, D = geometry.drawRange;
  if (!S || U.torn || U.gone?.size) return;
  let n = Infinity; if (D.count !== Infinity) { const i = S.of.indexOf(D.count); if (i < 0) return; n = S.ends[i]; }      // (wells open, or the rods at the back edges left off: as the whole list has it just now)
  was.on = true; was.index = geometry.index; was.count = D.count; geometry.index = S.index; D.count = n;
}
function back(renderer, object, camera, shadowCamera, geometry) { if (was.on) { geometry.index = was.index; geometry.drawRange.count = was.count; was.on = false; } }

// Makes the lists for these meshes, a little at a time. (Shapes are shared by whoever wears them, and so are the lists.)
function* shortShadows(meshes, close) {
  for (const mesh of meshes) {
    const g = mesh.geometry, I = g?.index, U = g?.userData, A = g?.attributes?.position, n = I ? I.count : A?.count ?? 0; if (n < LEAST * 3 || A.isInterleavedBufferAttribute) continue;
    if (!lists.has(g)) {
      if (U.torn || U.gone?.size) continue;
      const of = [...new Set([U.open?.gear, U.open?.bay, U.wicks].filter(x => x > 0 && x < n))].sort((a, b) => a - b), M = g.attributes.aMove, move = M && !M.isInstancedBufferAttribute ? M.array : null;
      const { idx, ends } = yield* fewer(A.array, I ? I.array : Uint32Array.from({ length: n }, (_, i) => i), { eps: close.has(mesh) ? SEAT : EPS, ends: of, kind: move && (c => move[c]) });
      lists.set(g, idx.length < n * 0.8 ? { index: new THREE.BufferAttribute((A.count > 65535 ? Uint32Array : Uint16Array).from(idx), 1), ends, of } : null);
      yield;
    }
    if (lists.get(g)) { mesh.onBeforeShadow = lay; mesh.onAfterShadow = back; }
  }
}
// Once a frame: is there another aircraft, or another seat, than the lists were last made for? Then theirs, for so many milliseconds a frame.
let body = null, seat = null, inside = -1, hung = null, job = null;
export function shortStep(jet, ms) {
  const C = jet.cockpit;
  if (jet.body !== body || (C?.seat ?? null) !== seat || (C?.own?.children.length ?? 0) !== inside || (jet.stores?.build ?? null) !== hung) {
    body = jet.body; hung = jet.stores?.build ?? null; seat = C?.seat ?? null; inside = C?.own?.children.length ?? 0; const list = [], close = new Set();
    for (const from of [body?.group, C?.group]) from?.traverse(m => { if (m.isMesh && m.castShadow) { list.push(m); if (from !== body?.group) close.add(m); } }); for (const k in jet.stores?.mesh) if (jet.stores.mesh[k].castShadow) list.push(jet.stores.mesh[k]);      // (what hangs on the rails: many of one shape)
    job = shortShadows(list, close);
  }
  if (!job) return true;
  const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < ms);
  if (r.done) job = null; return !job;
}
