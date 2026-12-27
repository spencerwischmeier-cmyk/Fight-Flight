// The old line on Harrow (round 22): a stone viaduct of nineteen arches across the mouth of the cove north-east of the airfield, and the empty bed of the
// line that comes along the hillside to it from both sides. Something to know the island by: on the right hand as one climbs away from the runway.
// One mesh in the towns' own material and shapes (town-near.js), with a village's manners (town-villages.js): made within SOON metres, drawn within SEEN.
// It is solid for missiles, rounds and wrecks (`stoneTop`), which may pass under its arches; the jet is held over it (`rise`, asked by the flight's own ground in scenery.js): it goes over the parapet and never through.
import * as THREE from 'three';
import { builder } from './base.js';
import { townShapes, track, shadowOf } from './town-near.js';

export const VIADUCT = { name: 'The old line', island: 'Harrow', x: 39230, z: 28570, inland: Math.PI / 2 };          // (u east, v south)
export const SOON = 12000, SEEN = 10500, FINE = 2200;
// an arc of 588 m radius from (0, -FROM) to (0, FROM), bowed 34 m toward the sea; its rails lie TOP metres over the sea
const FROM = 198, BOW = 34, R = (FROM * FROM + BOW * BOW) / (2 * BOW), HALF = Math.asin(FROM / R);
export const TOP = 47, WIDE = 8.2, BAYS = 19;
const spot = a => ({ u: R * Math.cos(a) - (R - BOW), v: R * Math.sin(a), c: -Math.sin(a), s: Math.cos(a) });          // (a: the angle along the arc; c, s: the way the line runs there)
const wrap = d => d - 65536 * Math.round(d / 65536);
// what the flight must be held over near the line, as a height of ground (the jet keeps 40 m over ground): nothing from 190 m off, enough to clear the parapet by a dozen metres over it
export function rise(x, z) {
  const u = wrap(x - VIADUCT.x), v = wrap(z - VIADUCT.z); if (u < -240 || u > 260 || v < -330 || v > 330) return 0;
  const off = Math.abs(Math.hypot(u + R - BOW, v) - R), past = Math.max(0, Math.abs(v) - FROM + 12), k = Math.max(0, 1 - Math.max(0, Math.hypot(off, past) - 14) / 176);
  return (TOP + 1.3 + 13 - 40) * k * k * (3 - 2 * k);
}

// The masonry itself, for whatever flies or falls: a point inside deck, parapet, spandrel or pier is under the top of it, as a point inside a hill is; through an open arch the way is free.
// (three metres more to either side: a missile goes some fifteen metres from one look to the next)
export function stoneTop(x, z, y) {
  if (y > TOP + 1.3 || y < 0) return 0; const u = wrap(x - VIADUCT.x), v = wrap(z - VIADUCT.z); if (u < -60 || u > 60 || v < -FROM || v > FROM) return 0;
  const off = Math.abs(Math.hypot(u + R - BOW, v) - R); if (off > WIDE / 2 + 3) return 0;
  const pitch = 2 * HALF * R / BAYS, at = Math.atan2(v, u + R - BOW) * R / pitch + BAYS / 2, k = Math.abs(at - Math.floor(at) - 0.5) * pitch, r = (pitch - 3.5) / 2, crown = TOP - 2.3, spring = crown - r;          // (k: metres from the middle of its bay)
  return y > crown || k > r - 0.3 || y > spring && Math.hypot(k, y - spring) > r ? TOP + 1.3 : 0;
}
// Where no tree stands (GLSL, for trees.js; p: metres from VIADUCT, g: the ground's height there): in the line's bed, which keeps to one height along the hill, and through the deck where the ground comes up to it.
export const CLEAR_LINE = /* glsl */`bool onLine(vec2 p, float g, float stand) {
  if (abs(p.y) > 760.0 || abs(p.x) > 480.0) return false; float room = 3.2 + 3.0 * stand;
  return abs(p.y) > ${FROM.toFixed(1)} ? abs(g - ${TOP.toFixed(1)}) < room : g > ${(TOP - 22).toFixed(1)} && abs(length(p + vec2(${(R - BOW).toFixed(1)}, 0.0)) - ${R.toFixed(1)}) < 8.0 + 6.0 * stand;
}
`;

const STONE = [0.232, 0.214, 0.186], BAND = [0.246, 0.228, 0.199], DARK = [0.150, 0.138, 0.120], BED = [0.118, 0.106, 0.088], IRON = [0.115, 0.075, 0.052], WALL = -30;
export function buildViaduct(b, ground) {
  const own = [], T = townShapes(b, VIADUCT, own), g = (u, v) => ground(VIADUCT.x + u, VIADUCT.z + v), pitch = 2 * HALF * R / BAYS, thick = 3.5, r = (pitch - thick) / 2, crown = TOP - 2.3, spring = crown - r, w = WIDE / 2, N = 10;
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fine = [];
  const side = (e, z, x0, x1, y0, y1, y2, y3, col = STONE) => T.face([[x0, y0, e * z], [x1, y1, e * z], [x1, y2, e * z], [x0, y3, e * z]], col, WALL, [[x0, y0], [x1, y1], [x1, y2], [x0, y3]], 0, 1);
  const bay = k => spot((k + 0.5 - BAYS / 2) * 2 * HALF / BAYS), pier = k => spot((k - BAYS / 2) * 2 * HALF / BAYS), foot = q => Math.min(g(q.u, q.v), g(q.u - q.s * w, q.v + q.c * w), g(q.u + q.s * w, q.v - q.c * w));
  for (let k = 0; k < BAYS; k++) {
    const m = bay(k), low = Math.min(foot(pier(k)), foot(pier(k + 1)), foot(m)), open = foot(m) < crown - 5; T.at(m.u, m.v, 0, m.c, m.s);
    const X = pitch / 2 + 0.12;          // (the bays meet at an angle: a hand's breadth over each other)
    if (!open) { T.solid(0, 0, 0); for (const e of [-1, 1]) side(e, w, -X, X, low - 2, low - 2, TOP, TOP); }
    else {
      T.solid(0, crown + 1.4, 0);
      for (const e of [-1, 1]) {
        for (const q of [-1, 1]) side(e, w, q * r, q * X, spring, spring, TOP, TOP);
        for (let j = 0; j < N; j++) { const a0 = Math.PI * j / N, a1 = Math.PI * (j + 1) / N, x0 = -r * Math.cos(a0), x1 = -r * Math.cos(a1), y0 = spring + r * Math.sin(a0), y1 = spring + r * Math.sin(a1);
          side(e, w, x0, x1, y0, y1, TOP, TOP);
          // (the ring of cut stones round the arch, a hand proud of the wall)
          const o = r + 0.95, X0 = -o * Math.cos(a0), X1 = -o * Math.cos(a1), Y0 = spring + o * Math.sin(a0), Y1 = spring + o * Math.sin(a1); T.face([[x0, y0, e * (w + 0.12)], [x1, y1, e * (w + 0.12)], [X1, Y1, e * (w + 0.12)], [X0, Y0, e * (w + 0.12)]], BAND, WALL, [[x0, y0], [x1, y1], [X1, Y1], [X0, Y0]], 0, 1); }
      }
      for (let j = 0; j < N; j++) { const a0 = Math.PI * j / N, a1 = Math.PI * (j + 1) / N, x0 = -r * Math.cos(a0), x1 = -r * Math.cos(a1), y0 = spring + r * Math.sin(a0), y1 = spring + r * Math.sin(a1);
        T.solid(x0 * 2, spring + (y0 - spring) * 2 + 1, 0).face([[x0, y0, -w], [x1, y1, -w], [x1, y1, w], [x0, y0, w]], DARK, WALL, [[r * a0, 0], [r * a1, 0], [r * a1, WIDE], [r * a0, WIDE]], 0, 1); }
    }
    if (open) {          // (the deck's own shadow, a length to each bay: laid down where it stands and moved away from the sun by the shader, as a house's walls are)
      const G = (x, z) => g(m.u + x * m.c - z * m.s, m.v + x * m.s + z * m.c), f = T.f, gu = (g(m.u + 12, m.v) - g(m.u - 12, m.v)) / 24, gv = (g(m.u, m.v + 12) - g(m.u, m.v - 12)) / 24, gx = gu * f.ax - gv * f.az, gz = gu * f.az + gv * f.ax; T.solid(0, -99, 0); T.pad();
      b.face([[-X, -w], [X, -w], [X, w], [-X, w]].map(([x, z]) => [x, G(x, z) + 1.4, z]), [0, 0, 0], 0); for (let q = 0; q < 4; q++) own.push(gx, gz, TOP - foot(m), 8.5);
    }
    // a course that stands out under the parapet, the two parapets with their coping, the bed between them, and what is left of the rails
    T.box(0, 0, TOP - 0.75, TOP - 0.25, 2 * X, WIDE + 0.7, BAND, 1);
    for (const e of [-1, 1]) { T.box(0, e * (w - 0.22), TOP - 0.25, TOP + 1.12, 2 * X, 0.48, STONE, 1, 0, null).box(0, e * (w - 0.22), TOP + 1.12, TOP + 1.3, 2 * X, 0.66, BAND, 1); }
    T.solid(0, 0, 0).face([[-X, TOP + 0.1, -w + 0.45], [X, TOP + 0.1, -w + 0.45], [X, TOP + 0.1, w - 0.45], [-X, TOP + 0.1, w - 0.45]], BED, 0, [[0, 0], [2 * X, 0], [2 * X, WIDE], [0, WIDE]], 0, 12.4);
    const from = b.idx.length; for (const e of [-0.72, 0.72]) if (k < 7 || k > 9) T.box(0, e, TOP + 0.1, TOP + 0.27, 2 * X, 0.09, IRON, 1); fine.push(...b.idx.splice(from));
  }
  for (let k = 0; k <= BAYS; k++) {
    const p = pier(k), low = foot(p); if (low > spring - 1) continue; T.at(p.u, p.v, 0, p.c, p.s); const H = spring - low, t0 = thick / 2, t1 = t0 + 0.030 * H, w1 = w + 0.045 * H, broad = k % 6 === 3;          // (every sixth is a stop: broader, and it stands up past the parapet)
    const y0 = low - 1.5, ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; T.solid(0, (y0 + spring) / 2, 0);
    for (let e = 0; e < 4; e++) { const [a, c] = ring[e], [d, f] = ring[(e + 1) % 4], long = e % 2 ? 2 * w1 : 2 * t1; T.face([[a * t1, y0, c * w1], [d * t1, y0, f * w1], [d * t0, spring, f * w], [a * t0, spring, c * w]], STONE, WALL, [[0, y0], [long, y0], [long, spring], [0, spring]], 0, 1); }
    T.box(0, 0, spring - 0.55, spring, thick + 0.8, WIDE + 0.8, BAND, 1);
    if (broad) for (const e of [-1, 1]) T.box(0, e * (w + 0.55), low - 1.5, TOP + 1.75, thick + 0.4, 1.5, STONE, 1, 0, BAND);
    if (H > 6) { shadowOf(T, { u: p.u, v: p.v, c: p.c, s: p.s, g: 0 }, thick, WIDE, TOP - low, (u, v) => g(u, v)); }
  }
  // the bed of the line along the hillside, as level as whoever laid it could make it: from each end it feels its way on, a dozen metres at a time
  const paths = b.idx.length;
  for (const e of [-1, 1]) {
    const p = spot(e * HALF); let u = p.u - p.c * 3 * e * 1, v = p.v - p.s * 3 * e, a = Math.atan2(p.s * e, p.c * e); const pts = [[u, v]];
    for (let k = 0; k < 44; k++) { let best = 1e9, turn = 0; for (let q = -5; q <= 5; q++) { const h = a + q * 0.035, d = Math.abs(g(u + 26 * Math.cos(h), v + 26 * Math.sin(h)) - TOP) + Math.abs(q) * 0.25; if (d < best) { best = d; turn = q * 0.035; } } a += turn; u += 12 * Math.cos(a); v += 12 * Math.sin(a); if (g(u, v) < 20 || g(u, v) > 80) break; pts.push([u, v]); }
    track(T, pts, 2.1, g, BED);
  }
  fine.unshift(...b.idx.splice(paths)); b.coarse = b.idx.length; b.idx.push(...fine); T.pad(); return T.own;
}

// Red lamps on its three broad piers for whoever flies here in the dark, in base.js's form: they flash one after the other along it.
export const viaductLamps = () => [3, 9, 15].map((k, i) => { const p = spot((k - BAYS / 2) * 2 * HALF / BAYS); return [VIADUCT.x + p.u, TOP + 2.5, VIADUCT.z + p.v, 1, 0.08, 0.035, 3.0, 2.8, i * 0.12]; });

export class Viaduct {
  constructor(isl, ground, material, shade) {
    this.t = VIADUCT; this.isl = isl; this.ground = ground; this.small = true; this.shade = shade;
    const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aHouse', 4], ['aShade', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
    const m = new THREE.Mesh(g, material); m.name = 'viaduct'; m.frustumCulled = false; m.visible = false; this.meshes = [m];
  }
  build() {
    const b = builder(), own = buildViaduct(b, this.ground), g = new THREE.BufferGeometry(), m = this.meshes[0];
    for (const [k, a, n] of [['position', b.pos, 3], ['normal', b.nor, 3], ['aTint', b.tint, 4], ['aHouse', own, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
    g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(b.pos.length / 3 * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.idx), 1));
    m.geometry.dispose(); m.geometry = g; this.built = true; this.coarse = b.coarse; this.all = b.idx.length; this.shade(m);
  }
  see(d, ahead) { if (!this.built && d < SOON) this.build(); const m = this.meshes[0]; m.visible = !!this.built && d < SEEN && (d < 700 || ahead > -500); if (this.built) m.geometry.setDrawRange(0, d < FINE ? this.all : this.coarse); }
}
