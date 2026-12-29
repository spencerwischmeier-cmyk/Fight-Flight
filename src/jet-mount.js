// Mounting an aircraft: turns the model buildAircraft() gives (src/aircraft/index.js, docs/AIRCRAFT.md) into
// meshes, with every moving piece on its hinge, and works out from the flight model how far each piece is turned.
// Nothing here knows an aircraft by name, and nothing here needs a page: tools/lookjointest.node.mjs runs it in Node.
import * as THREE from 'three';
import { poseOf } from './aircraft/index.js';
import { FAR_FIN } from './jet-paint.js';
import { joinMovers, placeJoints, jointFrom, still } from './jet-join.js';

// which pieces throw and catch the jet's own shadow: [throws, catches]. Anything not listed is treated like skin.
const SHADOW = {
  canopy: [false, false],           // glass: the sun comes through it into the cockpit
  dark: [false, true], bores: [false, false], lights: [false, false],          // (dark catches it since round 22: the sun shone through roof and cheek onto the white floor of every intake)
  pilot: [false, true], seat: [false, true],
  blur: [false, false],             // (a pusher's blades gone to a smear)
};

// One outer face of a fin is laid on the sheet the other way round, so that its lettering reads the right way; it
// then saw everything else painted for the fin (edge band, panel, hinge line) the wrong way round: a pale stripe
// across it. The painter gives that face a strip of its own, further along the sheet (`tailFlip` and FAR_FIN in
// jet-paint.js), and here the face's corners are moved onto it. The model's own geometry is left as it was built
// (the enemy jets and the other tools use it): a changed copy is made once and kept.
const finFixed = new WeakMap();
export function ownFinStrip(geo) {
  if (finFixed.has(geo)) return finFixed.get(geo);
  let out = geo;
  try {
    const uv = geo.attributes.uv, pos = geo.attributes.position, idx = geo.index;
    if (uv && pos && uv.count === pos.count && !uv.isInterleavedBufferAttribute) {
      const nTri = Math.floor((idx ? idx.count : pos.count) / 3), at = (t, c) => (idx ? idx.getX(t * 3 + c) : t * 3 + c);
      const inStrip = i => uv.getX(i) <= 0.2502 && uv.getY(i) >= 0.751;
      const far = [], use = new Uint8Array(pos.count);        // use: 1 a far-face triangle has this corner, 2 another has
      for (let t = 0; t < nTri; t++) {
        const a = at(t, 0), b = at(t, 1), c = at(t, 2);
        let f = false;
        if (inStrip(a) && inStrip(b) && inStrip(c)) {
          // which way round is it laid? How the sheet's u changes along the aircraft across this triangle
          const z1 = pos.getZ(b) - pos.getZ(a), y1 = pos.getY(b) - pos.getY(a), z2 = pos.getZ(c) - pos.getZ(a), y2 = pos.getY(c) - pos.getY(a);
          const det = z1 * y2 - z2 * y1;
          if (Math.abs(det) > 1e-7) f = ((uv.getX(b) - uv.getX(a)) * y2 - (uv.getX(c) - uv.getX(a)) * y1) / det < 0;
        }
        if (f) far.push(t);
        use[a] |= f ? 1 : 2; use[b] |= f ? 1 : 2; use[c] |= f ? 1 : 2;
      }
      // The inside faces share the strip next to it (`tailIn`), and one laid the other way round wore the leading edge's
      // pale band slantwise across its middle: it is turned end to end where it lies (no lettering there to mind).
      const back = [];
      for (let t = 0; t < nTri; t++) {
        const a = at(t, 0), b = at(t, 1), c = at(t, 2);
        if (![a, b, c].every(i => uv.getX(i) >= 0.2498 && uv.getX(i) <= 0.5002 && uv.getY(i) >= 0.751)) continue;
        const z1 = pos.getZ(b) - pos.getZ(a), y1 = pos.getY(b) - pos.getY(a), z2 = pos.getZ(c) - pos.getZ(a), y2 = pos.getY(c) - pos.getY(a), det = z1 * y2 - z2 * y1;
        if (Math.abs(det) > 1e-7 && ((uv.getX(b) - uv.getX(a)) * y2 - (uv.getX(c) - uv.getX(a)) * y1) / det < 0) back.push(t);
      }
      if (far.length || back.length) {
        out = geo.clone();
        // a corner shared with a face that stays is copied, so only the far face moves
        const dup = new Map();
        if (idx) for (const t of far) for (let c = 0; c < 3; c++) { const i = at(t, c); if (use[i] === 3 && !dup.has(i)) dup.set(i, pos.count + dup.size); }
        if (dup.size) {
          for (const name of Object.keys(out.attributes)) {
            const A = out.attributes[name], arr = new A.array.constructor((A.count + dup.size) * A.itemSize);
            arr.set(A.array);
            for (const [from, to] of dup) for (let k = 0; k < A.itemSize; k++) arr[to * A.itemSize + k] = A.array[from * A.itemSize + k];
            out.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize, A.normalized));
          }
          if (pos.count + dup.size > 65535 && !(out.index.array instanceof Uint32Array)) out.setIndex(new THREE.BufferAttribute(new Uint32Array(out.index.array), 1));
        }
        const U = out.attributes.uv, moved = new Set();
        for (const t of far) for (let c = 0; c < 3; c++) {
          let i = at(t, c);
          if (dup.has(i)) { i = dup.get(i); out.index.setX(t * 3 + c, i); }
          if (!moved.has(i)) { moved.add(i); U.setXY(i, U.getX(i) + FAR_FIN.u, FAR_FIN.v + (U.getY(i) - 0.76) * FAR_FIN.tall / 0.23); }
        }
        for (const t of back) for (let c = 0; c < 3; c++) { const i = at(t, c); if (!moved.has(i)) { moved.add(i); U.setX(i, 0.75 - U.getX(i)); } }
      }
    }
  } catch (e) { console.warn('A fin kept its shared strip of the sheet:', e?.message ?? e); out = geo; }
  finFixed.set(geo, out);
  return out;
}

// The gaps round a control surface, seen from further than about ten metres, are thinner than a pixel, and what a pixel
// found in one was a wall facing along the wing, black in most lights: the outline of every flap and rudder broke into
// black dots (round 10). So the narrow walls inside the gaps are lit as the skin beside them is: each corner of such a
// wall takes the normal of the skin it touches. A wall is known by its place on the sheet: laid straight down onto it,
// it covers a good deal less there than it should (a leaning fin's covers some). Close to, the gap is still a dark line (the strip in it, the shadow, the paint).
const evened = new WeakSet();
export function evenWalls(geo, k = 1) {      // (k: how much larger than life the sheet is painted, `paint.k`)
  const uv = geo.attributes.uv, P = geo.attributes.position, N = geo.attributes.normal, I = geo.index;
  if (!uv || !P || !N || evened.has(geo)) return 0;
  evened.add(geo);
  // (which piece each corner belongs to: corners joined by triangles)
  const own = new Uint32Array(P.count); for (let i = 0; i < own.length; i++) own[i] = i;
  const root = i => { while (own[i] !== i) i = own[i] = own[own[i]]; return i; };
  const n = Math.floor((I ? I.count : P.count) / 3), II = I?.array, PA = P.array, UA = uv.array, wall = new Uint8Array(P.count), skin = new Uint8Array(P.count);      // (the numbers themselves, not by getX: the first aircraft of a visit stood a frame for it)
  for (let t = 0; t < n; t++) {
    const a = II ? II[t * 3] : t * 3, b = II ? II[t * 3 + 1] : t * 3 + 1, c = II ? II[t * 3 + 2] : t * 3 + 2, u = UA[a * 2], v = UA[a * 2 + 1], fin = v > 0.751, x = PA[a * 3], y = PA[a * 3 + 1], z = PA[a * 3 + 2];
    const ax = PA[b * 3] - x, ay = PA[b * 3 + 1] - y, az = PA[b * 3 + 2] - z, bx = PA[c * 3] - x, by = PA[c * 3 + 1] - y, bz = PA[c * 3 + 2] - z;
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, area = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (area < 1e-7) continue;
    const cx = bx - ax, cy = by - ay, cz = bz - az, long = Math.sqrt(Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz));
    const flat = Math.abs((UA[b * 2] - u) * (UA[c * 2 + 1] - v) - (UA[c * 2] - u) * (UA[b * 2 + 1] - v)) * (fin ? 23.2 * 13.5 : 28.8 * 28.4 / (k * k));
    const list = v < 0.94 && area / long < 0.12 && flat < area * 0.55 ? wall : skin; list[a] = list[b] = list[c] = 1;
    own[root(a)] = root(b); own[root(b)] = root(c);
  }
  const key = i => ((Math.round(PA[i * 3] * 2000) + 65536) * 131072 + Math.round(PA[i * 3 + 1] * 2000) + 65536) * 131072 + Math.round(PA[i * 3 + 2] * 2000) + 65536, beside = new Map();      // (one number, 17 bits each way: 32 m; as words it took three times as long)
  let some = false; for (let i = 0; i < P.count && !some; i++) some = wall[i] === 1;
  if (!some) return 0;
  const want = new Set(); for (let i = 0; i < P.count; i++) if (wall[i]) want.add(key(i));
  for (let i = 0; i < P.count; i++) if (skin[i] && !wall[i]) { const k = key(i); if (want.has(k) && !beside.has(k)) beside.set(k, i); }
  // A true wall is two rows of corners, every one of them on the edge of the skin beside it. A plate lying on a steep
  // flank (an air brake) can look thin too, but it has corners in its middle that touch nothing: it is left alone.
  const loose = new Set();
  for (let i = 0; i < P.count; i++) { if (!wall[i] && !skin[i]) continue; const r = root(i); if (loose.has(r)) continue; const j = wall[i] && !skin[i] ? beside.get(key(i)) : undefined; if (j === undefined || root(j) === r) loose.add(r); }
  let done = 0;
  for (let i = 0; i < P.count; i++) {
    if (!wall[i] || skin[i] || loose.has(root(i))) continue;
    const j = beside.get(key(i));
    if (j === undefined || Math.abs(N.getX(i) * N.getX(j) + N.getY(i) * N.getY(j) + N.getZ(i) * N.getZ(j)) > 0.6) continue;
    N.setXYZ(i, N.getX(j), N.getY(j), N.getZ(j)); done++;
  }
  N.needsUpdate = true;
  return done;
}
// The seal round a canopy's glass is one black strip, three centimetres wide and six metres long: a dot wide from the chase view, or less, and where it was less it was a row of
// black dots round the glass. Its width goes along in its `uv` (whose black needs no place on any sheet: v = 2, u the width in metres), and `withSeal` in jet.js lets it go
// over into the paint beside it as a dot grows wider than the strip (round 20). Only the strips; the bow and the hoops are a hand wide.
export function markSeal(geo) {
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index;
  if (!P || !U || !I || geo.userData.sealed !== undefined) return geo.userData.sealed ?? 0;
  const own = Int32Array.from({ length: P.count }, (_, i) => i), root = i => { while (own[i] !== i) i = own[i] = own[own[i]]; return i; }, sums = new Map(), d = (a, b) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b));
  for (let t = 0; t < I.count; t += 3) { const a = root(I.getX(t)), b = root(I.getX(t + 1)), c = root(I.getX(t + 2)); own[a] = b; own[root(c)] = b; }
  // (a strip of two rows: its area against half the way round it. Every edge that only one triangle has is its rim)
  const edges = new Map(), n = P.count;
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], e = [d(v[0], v[1]), d(v[1], v[2]), d(v[2], v[0])], h = (e[0] + e[1] + e[2]) / 2, r = root(v[0]), q = sums.get(r) ?? sums.set(r, { area: 0, rim: 0 }).get(r); q.area += Math.sqrt(Math.max(0, h * (h - e[0]) * (h - e[1]) * (h - e[2]))); for (let k = 0; k < 3; k++) { const x = v[k], y = v[(k + 1) % 3], key = Math.min(x, y) * n + Math.max(x, y); edges.set(key, edges.has(key) ? null : { r, l: e[k] }); } }
  for (const e of edges.values()) if (e) sums.get(e.r).rim += e.l;
  let count = 0; for (let i = 0; i < n; i++) { const q = sums.get(root(i)); if (!q || q.rim < 1.5) continue; const wide = 2 * q.area / q.rim; if (wide < 0.045) { U.setXY(i, wide, 2); count++; } }
  U.needsUpdate = true; geo.userData.sealed = count;
  return count;
}
// Mark the thin strips down in those gaps (long, and under 4 cm wide) among the dark pieces: see `withSlits` in jet.js.
export function markSlits(geo) {
  const P = geo.attributes.position, I = geo.index;
  if (!P || geo.attributes.aSlit) return 0;
  const A = new Float32Array(P.count), at = i => (I ? I.getX(i) : i), n = I ? I.count : P.count, d = (a, b) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b));
  let count = 0;
  for (let t = 0; t + 2 < n; t += 3) {
    const a = at(t), b = at(t + 1), c = at(t + 2), e = d(a, b), f = d(b, c), g = d(c, a), s = (e + f + g) / 2, area2 = 2 * Math.sqrt(Math.max(0, s * (s - e) * (s - f) * (s - g))), long = Math.max(e, f, g);
    if (long > 0.3 && area2 / long < 0.045) { A[a] = A[b] = A[c] = 1; count++; }
  }
  geo.setAttribute('aSlit', new THREE.BufferAttribute(A, 1));
  return count;
}

// A door on a flank (an air brake turned about an upright axis) lies across the line where the sheet's top view gives way to
// the underside, but its shape brings the one or the other for all of it: in a dark scheme with a pale belly it was a pale
// square on a dark side. Each of its triangles takes the view the skin beside it has (the two lie mirrored: u and 1 - u).
// Its inside, which the shape makes as black as an intake, takes the pale paint such doors have inside (jet-paint.js, `patch`).
const doorFixed = new WeakMap();
export function matchFlank(geo, origin, skin) {
  if (doorFixed.has(geo)) return doorFixed.get(geo);
  let out = geo;
  const uv0 = geo.attributes.uv, S = skin?.attributes;
  if (uv0 && S?.uv && S.position) {
    out = geo.index ? geo.toNonIndexed() : geo.clone();
    const P = out.attributes.position, U = out.attributes.uv, I = skin.index?.array, at = i => (I ? I[i] : i), n = I ? I.length : S.position.count, SP = S.position.array, SU = S.uv.array, o = origin ?? { x: 0, y: 0, z: 0 };
    const plan = (v, i) => (v.getY(i) > 0.752 ? 0 : v.getX(i) < 0.5 ? 1 : 2);      // 1 the top view, 2 the underside
    out.computeBoundingBox(); const b = out.boundingBox, near = [];
    for (let t = 0; t + 2 < n; t += 3) {
      const i = at(t), v = SU[i * 2 + 1];
      if (v > 0.752) continue;
      const a = i * 3, d = at(t + 1) * 3, e = at(t + 2) * 3, side = SU[i * 2] < 0.5 ? 1 : 2, x = (SP[a] + SP[d] + SP[e]) / 3 - o.x, y = (SP[a + 1] + SP[d + 1] + SP[e + 1]) / 3 - o.y, z = (SP[a + 2] + SP[d + 2] + SP[e + 2]) / 3 - o.z;
      if (x > b.min.x - 0.4 && x < b.max.x + 0.4 && y > b.min.y - 0.4 && y < b.max.y + 0.4 && z > b.min.z - 0.4 && z < b.max.z + 0.4) near.push(x, y, z, side);
    }
    let turned = 0;
    if (near.length) for (let i = 0; i + 2 < P.count; i += 3) {
      const side = plan(U, i);
      if (U.getY(i) > 0.95 && U.getX(i) > 0.95) { for (let c = i; c < i + 3; c++) U.setX(c, U.getX(c) - 0.18); turned++; }
      if (!side) continue;
      const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
      let best = Infinity, want = side;
      for (let k = 0; k < near.length; k += 4) { const d = (near[k] - x) ** 2 + 4 * (near[k + 1] - y) ** 2 + 0.25 * (near[k + 2] - z) ** 2; if (d < best) { best = d; want = near[k + 3]; } }      // (how high it is counts most)
      if (want !== side) { for (let c = i; c < i + 3; c++) U.setX(c, 1 - U.getX(c)); turned++; }
    }
    if (!turned) { out.dispose(); out = geo; }
  }
  doorFixed.set(geo, out);
  return out;
}

// The static wicks (rods two centimetres thick on the trailing edges) are thinner than a pixel from the chase view, and
// came out as a row of dots. Their triangles are put last in the shape's list, once, so that they can be left off with
// one number (`showWicks`, every frame): no other shape, no draw call, nothing in a shader.
export function wicksLast(geo) {
  if (geo.userData.wicks !== undefined) return geo.userData.wicks;
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index;
  geo.userData.wicks = 0;
  if (!P || !U || geo.groups.length) return 0;
  const n = I ? I.count : P.count, at = i => (I ? I.getX(i) : i), d = (a, b) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), stay = [], rods = [], is = (v, w) => Math.abs(v - w) < 0.0006;
  for (let t = 0; t + 2 < n; t += 3) {
    const a = at(t), b = at(t + 1), c = at(t + 2);
    let rod = false;
    if (U.getX(a) > 0.95 && U.getY(a) > 0.95) { const e = [d(a, b), d(b, c), d(c, a)].sort((x, y) => x - y); rod = is(e[0], 0.01905) ? is(e[1], e[2]) && (is(e[2], 0.2602) || Math.abs(e[1] - 0.1205) + Math.abs(e[2] - 0.1205) < 0.0001) : is(e[0], 0.011) && is(e[1], 0.011) && is(e[2], 0.01905); }      // (its three sides, long or `wick: 0.12`; its three-cornered foot)
    (rod ? rods : stay).push(a, b, c);
  }
  if (!rods.length) return 0;
  geo.setIndex(stay.concat(rods));
  return geo.userData.wicks = stay.length;
}
// `width`: how many pixels a wick is wide from where the camera is. Two numbers, so that it does not flicker between them.
export function showWicks(list, width) {
  for (const g of list) {
    const off = g.drawRange.count !== Infinity, want = off ? width > 1.5 : width > 1.25;
    if (want === off) g.setDrawRange(0, want ? Infinity : g.userData.wicks);
  }
}

// Give a shape's memory on the graphics card back (the copy made for a fin's own strip with it). The numbers stay
// with whoever built it: drawn again, it is simply sent again.
export function dropShape(geo) {
  for (const own of [finFixed.get(geo), doorFixed.get(geo)]) if (own && own !== geo) { own.dispose(); jointFrom(own)?.dispose(); }
  jointFrom(geo)?.dispose();
  geo.dispose();
}

// Build the meshes. `materials` is { skin, dark, canopy, nozzles, bores, frame, pilot, seat, lights } (anything a
// model names that is not in it is drawn like skin); `glow` is the material of the lit back wall of each jet pipe.
// A canopy mirrors the horizon, and an eye sees the smallest unevenness in that line. The shape's own normals lean
// this way and that with the size of the triangles round each corner, so they are worked out again: corners that
// sit in the same place share one normal (unless the glass really has an edge there, 30 degrees or more, as between
// flat windscreen panes) and each is then evened out with its neighbours three times over. Done once a shape.
export function smoothGlass(geo, passes = 3) {
  if (!geo?.isBufferGeometry || geo.userData.smooth || !geo.attributes.normal) return geo;
  geo.userData.smooth = true;
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, I = geo.index, at = new Map(), who = new Int32Array(n), groups = [];
  const key = i => Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000);
  for (let i = 0; i < n; i++) {
    const k = key(i), here = at.get(k) ?? []; if (!here.length) at.set(k, here);
    let g = here.find(j => groups[j].nx * N.getX(i) + groups[j].ny * N.getY(i) + groups[j].nz * N.getZ(i) > 0.87);
    if (g == null) { g = groups.length; groups.push({ nx: N.getX(i), ny: N.getY(i), nz: N.getZ(i), x: 0, y: 0, z: 0, near: new Set() }); here.push(g); }
    who[i] = g;
  }
  const count = I ? I.count : n, id = k => (I ? I.getX(k) : k);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let k = 0; k < count; k += 3) {
    const t = [id(k), id(k + 1), id(k + 2)], g = t.map(i => groups[who[i]]);
    a.fromBufferAttribute(P, t[0]); b.fromBufferAttribute(P, t[1]).sub(a); c.fromBufferAttribute(P, t[2]).sub(a); m.crossVectors(b, c);
    if (m.lengthSq() < 1e-14) continue;
    if (m.x * g[0].nx + m.y * g[0].ny + m.z * g[0].nz < 0) m.negate();
    for (let j = 0; j < 3; j++) { g[j].x += m.x; g[j].y += m.y; g[j].z += m.z; g[j].near.add(who[t[(j + 1) % 3]]); g[j].near.add(who[t[(j + 2) % 3]]); }
  }
  const unit = g => { const l = Math.hypot(g.x, g.y, g.z); if (l > 1e-12) { g.x /= l; g.y /= l; g.z /= l; } else { g.x = g.nx; g.y = g.ny; g.z = g.nz; } };
  groups.forEach(unit);
  for (let p = 0; p < passes; p++) {
    const next = groups.map(g => {
      const o = { x: g.x, y: g.y, z: g.z };
      for (const j of g.near) { const h = groups[j]; if (h !== g && h.x * g.x + h.y * g.y + h.z * g.z > 0.8) { const w = 1 / Math.max(1, g.near.size); o.x += h.x * w; o.y += h.y * w; o.z += h.z * w; } }
      return o;
    });
    next.forEach((o, i) => { groups[i].x = o.x; groups[i].y = o.y; groups[i].z = o.z; unit(groups[i]); });
  }
  for (let i = 0; i < n; i++) { const g = groups[who[i]]; N.setXYZ(i, g.x, g.y, g.z); }
  N.needsUpdate = true;
  return geo;
}

// The lit back walls of an aircraft's two pipes as one shape, so that they are one drawing (they wear the same glow, by each disc's own uv).
// Made once for an aircraft; anything unlike two plain discs is left as it is.
const pairs = new WeakMap();
function joined(discs) {
  if (discs.length < 2 || !discs.every(d => d?.index && d.attributes.position && d.attributes.normal && d.attributes.uv)) return discs;
  let g = pairs.get(discs[0]);
  if (!g) {
    g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const all = discs.flatMap(d => Array.from(d.attributes[k].array)); g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(all), n)); }
    let from = 0; g.setIndex(discs.flatMap(d => { const l = Array.from(d.index.array, i => i + from); from += d.attributes.position.count; return l; }));
    pairs.set(discs[0], g);
  }
  return [g];
}

const LEGS = new Set(['gear', 'squat', 'press', 'dip', 'spin', 'spinN']);      // (what turns a piece that is only there while the wheels are)
// All that the mounting below works out about an aircraft's shapes and remembers, a shape at a time, for whoever puts one together ahead (src/ahead.js): in one go it was a stop of a tenth of a second as he stepped
// along the hangar's aircraft. The same choices as in `add`. (SMOOTH, round 20)
export function* mountSteps(model, materials) {
  const skinned = kind => materials.skin && (materials[kind] ?? materials.skin) === materials.skin;
  const one = function* (geo, kind) {
    if (skinned(kind)) { geo = ownFinStrip(geo); yield; evenWalls(geo, model.paint?.k); yield; wicksLast(geo); yield; }
    if (kind === 'dark') { markSlits(geo); yield; }
    if (kind === 'canopy') { smoothGlass(geo); yield; }
    if (kind === 'frame' && typeof markSeal === 'function') { markSeal(geo); yield; }      // (JETS' own, round 20: here once the branches are together)
  };
  for (const [name, geo] of Object.entries(model.parts ?? {})) if (geo?.isBufferGeometry) yield* one(geo, model.materials?.[name] ?? name);
  for (const mv of model.movers ?? []) if (mv?.geo?.isBufferGeometry) {
    const kind = mv.material ?? 'skin', flank = mv.by?.brake && Math.abs(mv.axis?.y ?? 0) > 0.9 && !mv.parent && kind === 'skin'; let geo = mv.geo;
    if (flank) { geo = matchFlank(geo, mv.origin, model.parts?.skin); yield; }
    yield* one(geo, kind);
  }
}
// Gives { group, mesh: { name: Mesh }, discs: [Mesh], movers: [{ name, mesh, axis }] }.
export function mountAircraft(model, materials, glow) {
  const group = new THREE.Group(), mesh = {}, discs = [], movers = [], wicks = [];
  const pick = kind => materials[kind] ?? materials.skin;
  const add = (name, geo, kind) => {
    if (pick(kind) === materials.skin && materials.skin) geo = ownFinStrip(geo);      // (a fin's far face gets its own strip of the sheet)
    if (pick(kind) === materials.skin && materials.skin) { evenWalls(geo, model.paint?.k); if (wicksLast(geo)) wicks.push(geo); }
    if (kind === 'dark') markSlits(geo);
    if (kind === 'frame') markSeal(geo);
    if (kind === 'canopy') smoothGlass(geo);
    const m = new THREE.Mesh(geo, pick(kind)), s = SHADOW[kind] ?? [true, true];
    m.name = name; m.castShadow = s[0]; m.receiveShadow = s[1];
    group.add(m);
    return m;
  };
  for (const [name, geo] of Object.entries(model.parts ?? {})) {
    if (!geo?.isBufferGeometry) continue;
    mesh[name] = add(name, geo, model.materials?.[name] ?? name);
  }
  for (const [i, geo] of joined(model.discs ?? []).entries()) {
    const m = new THREE.Mesh(geo, glow ?? pick('dark'));
    m.name = 'disc' + i; group.add(m); discs.push(m);
  }
  const made = {};
  for (const mv of model.movers ?? []) {
    if (!mv?.geo?.isBufferGeometry) continue;
    const flank = mv.by?.brake && Math.abs(mv.axis?.y ?? 0) > 0.9 && !mv.parent && (mv.material ?? 'skin') === 'skin';
    const m = add(mv.name, flank ? matchFlank(mv.geo, mv.origin, model.parts?.skin) : mv.geo, mv.material ?? 'skin');
    if (mv.origin) m.position.copy(mv.origin);
    made[mv.name] = m;
    // the undercarriage: a piece turned by `gear` and nothing else is not drawn at all while the gear is up (see
    // poseMovers), so no aircraft needs a wheel well. What hangs from such a piece (`parent`) goes with it.
    const by = Object.keys(mv.by ?? {}), wheels = mv.material === 'gear' || mv.material === 'tyre';
    const only = mv.name === 'hook' || mv.name === 'launchBar' ? by[0] : null, gearOnly = !only && !mv.stays && by.every(k => LEGS.has(k)) && (by.length > 0 || (wheels && !mv.parent));
    movers.push({ name: mv.name, mesh: m, axis: mv.axis ?? new THREE.Vector3(1, 0, 0), gearOnly, bayOnly: by.length > 0 && by.every(k => k === 'bay'), only, gone: mv.gone === true ? 0.5 : mv.gone || 0 });
  }
  // Where each piece of skin is on the aircraft, one triple a piece (an attribute that steps once an instance: a plain
  // drawing sees one instance, so every corner reads the same three numbers). The battle damage asks (src/jet-hurt.js).
  const home = Object.fromEntries((model.movers ?? []).map(m => [m?.name, m?.rest ?? m?.origin]));
  // (round 20: the pipes' moving pieces too, eyelids and paddles: without their places they took themselves for something two metres down the pipe, and their inner sides were pure black)
  const placed = [materials.skin, materials.nozzles, materials.bores].filter(Boolean);
  if (materials.skin) group.traverse(m => { if (!placed.includes(m.material)) return; const to = home[m.name]?.toArray?.() ?? [0, 0, 0], was = m.geometry.attributes.aHome; if (was) { was.array.set(to); was.needsUpdate = true; } else m.geometry.setAttribute('aHome', new THREE.InstancedBufferAttribute(new Float32Array(to), 3)); });      // (a list put in the place of another would leave that one on the chip)
  // a mover on a mover (a flap on a swinging wing) hangs from its parent: its origin is measured from the parent's hinge
  for (const mv of model.movers ?? []) if (mv?.parent && made[mv.parent] && made[mv.name] && mv.parent !== mv.name) made[mv.parent].add(made[mv.name]);
  if (mesh.skin?.geometry.userData.open) movers.skin = mesh.skin;          // (its wheel wells and weapon bay open and shut: poseMovers)
  // (the player's flaps and rudders, its legs, its doors: a kind in one drawing, src/jet-join.js; the rods at their edges are then the joint's)
  group.traverse(m => { if (m.material?.moves) { still(m.geometry); if (m.castShadow) m.customDepthMaterial = m.material.moves.depth; } });      // (and its shadow bends as it does)
  for (const { mesh: { geometry: G } } of joinMovers(group, movers, model) ?? []) {
    for (const g of G.userData.of) { const i = wicks.indexOf(g); if (i >= 0) { wicks.splice(i, 1); g.setDrawRange(0, Infinity); } }
    if (G.userData.wicks) wicks.push(G);
  }
  return { group, mesh, discs, movers, wicks };
}

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// The top speed the sweep and the flaps are measured against (flight.js: 525 m/s, times what the airframe makes of it)
export const topSpeedOf = flight => flight.topSpeed ?? 525 * (flight.tune?.top ?? 1);

// How long each input takes to get where it is going, in seconds. The stick's surfaces are quick; the air brake,
// the flaps and above all a swing wing are heavy things on jacks, and the nozzle's petals follow the engine.
const TIME = { pitch: 0.07, roll: 0.07, yaw: 0.09, thrust: 0.35, brake: 0.55, flap: 0.9, sweep: 1.7, gear: 0.14, bay: 0.1, hook: 0.45, squat: 0.1, bar: 0.1, press: 0.1, dip: 0.1, spin: 0.1, spinN: 0.1, turn: 0.1, fold: 2.2, trait: 0.22 };      // (the four before `turn` are src/aircraft/touch.js's: it writes them after the easing)
const BAY_OPEN = 0.9;               // how long the weapon bay stands open for a shot, in seconds
// The undercarriage runs on jacks at one speed. The take-off film brings `flight.gear` from 1 to 0 evenly over
// about two and a half seconds: the legs follow that number a moment behind (TIME.gear only rounds the start and the
// stop), so they are shut away about three seconds after they start, not six. A number that jumps is followed at
// the jacks' speed: the whole way in GEAR_TRAVEL seconds.
export const GEAR_TRAVEL = 2.2;

// A pusher's rings of blades (`turn`), radians a second: standing with the engine idling, and what throttle adds. In flight as fast as an eye
// can still follow at sixty pictures a second: one of eight blades goes a third to nearly half of the way to the next in each.
const RING = { idle: 4, fly: 15, more: 6, wrap: Math.PI * 200 };

// What the pilot and the air are doing, as the inputs that turn the moving parts, eased so nothing snaps.
export class Inputs {
  constructor() {
    this.now = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0, gear: 0, bay: 0, hook: 0, squat: 0, bar: 0, press: 0, dip: 0, spin: 0, spinN: 0, turn: 0, fold: 0, trait: 0 };
    this.vel = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0, gear: 0, bay: 0, hook: 0, squat: 0, bar: 0, press: 0, dip: 0, spin: 0, spinN: 0, turn: 0, fold: 0, trait: 0 };
    this.want = { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0, gear: 0, bay: 0, hook: 0, squat: 0, bar: 0, press: 0, dip: 0, spin: 0, spinN: 0, turn: 0, fold: 0, trait: 0 };
    this.sweepAt = null;               // the speeds an aircraft that is no swing-wing measures `sweep` by (index.js), else null
    this.ring = 0;                     // how fast the rings of blades go round now, radians a second
    this.fresh = true;                 // the next update jumps straight to where things should be
    this.body = { pitch: 0, roll: 0, yaw: 0, lean: 0, sx: 0, sy: 0, t: 0, was: new THREE.Quaternion(), d: new THREE.Quaternion() };      // (what the flight computer feels: `computer`)
    this.jack = 0;                     // where the undercarriage's jacks have got to, on their way to what is asked
  }
  // the undercarriage put where it is asked at once (the take-off film's first frame, and the cut that ends it)
  foldNow(f) { this.now.fold = this.want.fold = clamp01(f ?? 0); this.vel.fold = 0; }      // (a film's own clock says where the outer wings are)
  gearNow(g) { this.now.gear = this.jack = clamp01(g ?? 0); this.vel.gear = 0; }
  // a missile leaves the weapon bay: its doors snap open, and shut again when the last one has gone
  openBay(seconds = BAY_OPEN) { this.bayLeft = Math.max(this.bayLeft ?? 0, seconds); }
  // where everything should be for this flight model, before any easing
  target(flight) {
    const w = this.want, k = (flight.speed ?? 0) / topSpeedOf(flight);
    w.pitch = flight.stickY ?? 0; w.roll = flight.stickX ?? 0; w.yaw = flight.yawIn ?? 0;
    w.brake = clamp01(flight.brake ?? 0); w.thrust = clamp01(flight.spool ?? flight.boost ?? 0);      // (spool: the engine's own power, where the flight model gives it)
    // wings spread when slow, swept right back at speed
    w.sweep = this.sweepAt ? smooth(this.sweepAt[0], this.sweepAt[1], flight.speed ?? 0) : smooth(0.45, 0.8, k);
    w.flap = 1 - smooth(0.30, 0.42, k);             // flaps and slats out for slow flight only
    w.gear = clamp01(flight.gear ?? 0);             // up in flight (the flight model has no wheels yet: it may say otherwise one day)
    w.bay = this.bayLeft > 0 ? 1 : clamp01(flight.bay ?? 0);
    if (flight.quat && flight.g != null && !(w.gear > 0.5)) this.computer(flight, k);
    w.hook = clamp01(flight.hook ?? 0); w.squat = clamp01(flight.squat ?? 0); w.bar = clamp01(flight.bar ?? 0); w.fold = w.gear > 0.99 ? clamp01(flight.fold ?? 0) : 0; w.trait = clamp01(flight.trait ?? 0);      // (the ship's deck: the hook let down, and the nose leg pulled down on the catapult)
    return w;
  }
  // The flight computer (round 21). No fighter's surfaces copy the stick: they are thrown over to start a movement, come back to the little that keeps it going, and
  // go the other way for a moment to stop it. A turn held on Standard has its ailerons level and its tail pulling. So: how fast the aircraft is really turning
  // about each of its own axes (from its attitude, picture by picture), and how far the stick is ahead of itself. In a hard pull the slats droop and the flaps come
  // down a little by themselves; in a snap turn everything is thrown open, and the tail catches the nose as it comes round.
  computer(flight, k) {
    const w = this.want, B = this.body, sx = w.roll, sy = w.pitch, s = 1.2 - 0.45 * smooth(0.3, 1, k), snap = clamp01(flight.snap ?? 0), one = v => Math.min(1, Math.max(-1, v));
    const side = flight.assist ? Math.abs(B.lean) : 0, ahead = sy - B.sy + side * (Math.abs(sx) - Math.abs(B.sx));
    const rough = 0.09 * (flight.buffet ?? 0) + 0.05 * clamp01(flight.gust?.k ?? 0), t = B.t;
    w.pitch = one(0.62 * s * B.pitch / 0.9 + 1.25 * ahead + 0.06 * (1 - k) - (flight.snapping ? 0 : 0.9 * snap * Math.sign(B.pitch)) + rough * Math.sin(t * 23) * Math.sin(t * 7.3 + 1));
    w.roll = one(0.62 * s * B.roll / 3.5 + 1.25 * (sx - B.sx) + 0.06 * sx + rough * Math.sin(t * 19 + 2) * Math.sin(t * 5.9));
    w.yaw = one(0.85 * w.yaw + 0.25 * one(B.yaw / 0.25) + 0.3 * w.roll + (flight.snapping ? 0.5 * sx * snap : 0));
    const hard = Math.max(smooth(2.4, 6.6, flight.g) * 0.6, smooth(0.1, 0.4, flight.aoa ?? 0) * 0.75) * (1 - smooth(0.66, 0.88, k)) * (1 - this.now.sweep);
    w.flap = Math.max(w.flap, hard, 0.95 * snap); this.quick = Math.max(hard, snap) > 0.03 ? 1 : Math.max(0, (this.quick ?? 0) - 0.02);
    w.brake = Math.max(w.brake, 0.7 * snap);
  }
  // how fast it turns about its own axes, radians a second: nose up, right wing down, nose right (each eased over a few pictures); `sx`, `sy`: the stick a moment ago
  _feel(dt, flight) {
    const B = this.body, q = flight.quat; if (!q) return;
    B.t += Math.min(dt || 0, 0.1);
    const d = B.d.copy(B.was).invert().multiply(q); B.was.copy(q); B.lean = 2 * (q.x * q.y + q.w * q.z);      // (lean: how much of the right wing points up or down)
    if (this.fresh || !(dt > 0) || dt > 0.1 || Math.abs(d.w) < 0.96) { B.pitch = B.roll = B.yaw = 0; B.sx = flight.stickX ?? 0; B.sy = flight.stickY ?? 0; return; }
    const f = (d.w < 0 ? -2 : 2) / dt, e = 1 - Math.exp(-dt * 14), l = 1 - Math.exp(-dt * 7);
    B.pitch += (d.x * f - B.pitch) * e; B.roll += (-d.z * f - B.roll) * e; B.yaw += (-d.y * f - B.yaw) * e;
    B.sx += ((flight.stickX ?? 0) - B.sx) * l; B.sy += ((flight.stickY ?? 0) - B.sy) * l;
  }
  // move on by dt seconds; returns the eased inputs (the same object every time)
  update(dt, flight) {
    this._feel(dt, flight);
    if (this.bayLeft > 0) this.bayLeft -= dt;
    // the blades: from idling on the ground to full pitch as it gathers speed (they take a second or two about it, being heavy)
    const air = smooth(20, 90, flight.speed ?? 0), want = RING.idle + (RING.fly - RING.idle) * Math.max(air, 0.8 * clamp01(flight.spool ?? flight.boost ?? 0)) + RING.more * air * clamp01(flight.spool ?? flight.boost ?? 0);
    this.ringWant = want;
    this.ring += (want - this.ring) * (this.fresh || dt > 0.25 ? 1 : 1 - Math.exp(-dt * 1.4));
    this.want.turn = this.now.turn = (this.now.turn + this.ring * Math.min(dt, 0.25)) % RING.wrap;
    return this.ease(dt, this.target(flight));
  }
  // the same easing toward inputs given outright (`w`, every input named): the showroom's moving parts on show
  ease(dt, w) {
    const x = this.now, v = this.vel;
    if (this.fresh || !(dt > 0) || dt > 0.25) {
      for (const k in x) { x[k] = w[k] ?? x[k]; v[k] = 0; }
      this.fresh = false; this.jack = w.gear;
      return x;
    }
    const step = dt / GEAR_TRAVEL;
    this.jack += Math.min(step, Math.max(-step, w.gear - this.jack));
    for (const k in x) {
      if (k === 'turn') { x.turn = w.turn ?? x.turn; continue; }      // (round and round: `update` keeps it)
      // a spring with no bounce: it starts gently, ends gently, and never overshoots
      const to = k === 'gear' ? this.jack : w[k] ?? 0;
      const om = 2 / (k === 'flap' && this.quick ? 0.9 - 0.62 * this.quick : TIME[k]), h = om * dt, e = 1 / (1 + h + 0.48 * h * h + 0.235 * h * h * h);
      const d = x[k] - to, t = (v[k] + om * d) * dt;
      v[k] = (v[k] - om * t) * e; x[k] = to + (d + t) * e;
    }
    if (w.bay === 0 && x.bay < 0.004) { x.bay = 0; v.bay = 0; }
    if (w.hook === 0 && x.hook < 0.004) { x.hook = 0; v.hook = 0; }      // (fully up is exactly 0: it is then not drawn)
    if (w.fold === 0 && Math.abs(x.fold) < 0.001) { x.fold = 0; v.fold = 0; }
    if (w.squat === 0 && Math.abs(x.squat) < 0.002) { x.squat = 0; v.squat = 0; }
    if (w.bar === 0 && Math.abs(x.bar) < 0.002) { x.bar = 0; v.bar = 0; }
    if (w.gear === 0 && x.gear < 0.002) { x.gear = 0; v.gear = 0; }      // (fully up is exactly 0: the legs are then not drawn)
    return x;
  }
}

// Where the canopy's glass lies seen from above, for the painter: every triangle of it as six numbers (x and z of
// its corners). The skin under the whole glass is painted as a dark floor, so thin glass shows no pale paint.
export function glassPlan(model) {
  try {
    const g = model?.parts?.canopy, p = g?.attributes?.position;
    if (!p || p.count < 3) return null;
    const ix = g.index, n = ix ? ix.count : p.count, out = new Float32Array(Math.floor(n / 3) * 6);
    for (let i = 0; i + 2 < n; i += 3) for (let k = 0; k < 3; k++) { const v = ix ? ix.getX(i + k) : i + k; out[i * 2 + k * 2] = p.getX(v); out[i * 2 + k * 2 + 1] = p.getZ(v); }
    return out;
  } catch (e) { return null; }
}
// (where the wheels stand, seen from above: the painter throws their dust on the belly behind them)
export const gearPlan = model => (model?.anchors?.gear ?? []).map(p => [p.x ?? p[0], p.z ?? p[2]]);
// Where the gun is on the painter's sheet: [x, z, face, z where the skin behind it begins], for the stain it leaves. Most guns sit low on a flank, so the skin
// behind the muzzle is asked which view it is painted from (`face` below 0: the underside) and how squarely that view
// sees it (0.2 to 1): a stain on a steep flank is drawn narrower by as much, or it would run down the side as a slab.
const gunSeen = new WeakMap();
export function gunPlan(model) {
  const g = model?.anchors?.gun, a = model?.parts?.skin?.attributes, p = a?.position, ix = model?.parts?.skin?.index;
  if (!g) return null;
  if (gunSeen.has(model)) return gunSeen.get(model);
  let best = Infinity, face = 1, from = g.z + 0.9;      // (`from`: where the skin behind the muzzle begins; barrels stand half a metre out of some fairings, and the heat was painted on thin air)
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  if (p && a.uv) for (let i = 0, n = ix ? ix.count : p.count; i + 2 < n; i += 3) {
    const i0 = ix ? ix.getX(i) : i;
    if (Math.abs(p.getX(i0) - g.x) > 1.5 || Math.abs(p.getZ(i0) - g.z) > 3 || a.uv.getY(i0) > 0.75) continue;
    A.fromBufferAttribute(p, i0); B.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1); C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2);
    const d = Math.hypot((A.x + B.x + C.x) / 3 - g.x, (A.y + B.y + C.y) / 3 - g.y, ((A.z + B.z + C.z) / 3 - g.z - 0.6) * 0.5);
    const zf = Math.min(A.z, B.z, C.z); if (zf > g.z - 0.15 && zf < from && Math.hypot((A.x + B.x + C.x) / 3 - g.x, (A.y + B.y + C.y) / 3 - g.y) < 0.14) from = zf;
    if (d >= best) continue;
    const up = Math.abs(B.sub(A).cross(C.sub(A)).normalize().y);
    if (up > 0) { best = d; face = Math.min(1, Math.max(0.2, up)) * (a.uv.getX(i0) > 0.5 ? -1 : 1); }
  }
  const out = [g.x, g.z, face, Math.max(from, g.z)]; gunSeen.set(model, out);
  return out;
}
// Turn every mover for the inputs given. `pose` is reused: { name: angle }.
export function poseMovers(model, movers, input, pose, flex = null) {
  poseOf(model, input, pose);
  const down = (input?.gear ?? 0) > 0.001, bay = down || (input?.bay ?? 0) > 0.001, open = movers.skin?.geometry.userData.open;
  if (open) movers.skin.geometry.setDrawRange(0, down ? open.gear : bay ? open.bay : Infinity);          // (the skin over a well is at the end of its list: K.openings)
  for (const m of movers) {
    m.mesh.quaternion.setFromAxisAngle(m.axis, pose[m.name] ?? 0);
    if (m.gone) { m.mesh.visible = !((input?.trait ?? 0) > m.gone); continue; }      // (it has flown off on its own: src/traits.js)
    if (m.only) m.mesh.visible = (input?.[m.only] ?? 0) > 0.001;      // (the hook in its slot, and the catapult's bar, until they are wanted)
    else if (m.gearOnly) m.mesh.visible = down;         // (not drawn, and no shadow, while the gear is fully up)
    else if (m.bayOnly) m.mesh.visible = bay;       // (nor the weapon bay while it is shut; with the wheels down its skin is cut too, so its doors are)
  }
  if (movers.joints) placeJoints(movers.joints, flex);
  return pose;
}

// A made-up undercarriage, for trying the drawing code before an aircraft brings its own (tools/lookjointest and
// Jet.tryGear): three legs that swing down on `gear`, a wheel on each, and `anchors.gear` where the tyres meet the
// ground. The nose leg is `nose` metres longer, so the aircraft stands nose-high. Gives a new model: the one
// handed in (buildAircraft keeps it) is not changed.
export function madeUpGear(model, nose = 0.3) {
  const box = model.size?.box ?? new THREE.Box3(new THREE.Vector3(-6, -1, -9), new THREE.Vector3(6, 2, 9));
  const long = box.max.z - box.min.z, wide = Math.max(1.3, (box.max.x - box.min.x) * 0.15), top = box.min.y + 0.35, R = 0.33;
  const movers = [], gear = [], X = new THREE.Vector3(1, 0, 0);
  const leg = (name, x, z, L) => {
    // built folded back along the belly; a quarter turn about its hinge brings it down
    const strut = new THREE.CylinderGeometry(0.07, 0.09, L, 10).rotateX(Math.PI / 2).translate(0, 0, L / 2);
    const tyre = new THREE.CylinderGeometry(R, R, 0.24, 18).rotateZ(Math.PI / 2);
    const o = new THREE.Vector3(x, top, z);
    movers.push({ name, geo: strut, material: 'gear', origin: o, axis: X, by: { gear: Math.PI / 2 }, max: 1.6, parent: null, rest: o.clone() });
    movers.push({ name: name + 'Wheel', geo: tyre, material: 'tyre', origin: new THREE.Vector3(0, 0, L), axis: X, by: {}, max: 0.6, parent: name, rest: new THREE.Vector3(x, top, z + L) });
    gear.push(new THREE.Vector3(x, top - L - R, z));
  };
  leg('gearNose', 0, box.min.z + long * 0.22, 1.25 + nose);
  leg('gearRight', wide, box.min.z + long * 0.58, 1.25);
  leg('gearLeft', -wide, box.min.z + long * 0.58, 1.25);
  const all = [...model.movers.filter(m => !/^gear(Nose|Right|Left)/.test(m.name)), ...movers];
  return { ...model, movers: all, moverByName: Object.fromEntries(all.map(m => [m.name, m])), anchors: { ...model.anchors, gear } };
}
