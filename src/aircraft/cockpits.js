// What the pilot sees inside each of the nine flyable aircraft: the tub, the panel, the frame from within, and where
// the live screens, the round dials and the head-up glass go (docs/AIRCRAFT.md, "The view from the seat", says what
// buildCockpit() returns; src/cockpit.js, the FEEL bot's, draws it). The FOES bot's file. Every cockpit is an invented
// layout of its kind and age, built round that aircraft's own eye point and measured from its own canopy and skin:
//   - the canopy's foot at each station gives the rim the tub must reach (so nothing outside shows under the glass);
//   - the skin between the canopy's foot and the cockpit opening is looked up, and the rim is put on the pilot's
//     line of sight over it, so the skin's cut edge is never seen from the seat;
//   - the canopy's own crown says how near the head-up glass must stand to be inside the windscreen.
// Everything below is worked out relative to the eye (x to the pilot's right, y up, z back: straight ahead is -z).
import * as THREE from 'three';

const DEG = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// Flat-sided pieces with a colour at each corner (linear, dark: the tub is drawn matt in these colours).
class Pieces {
  constructor(E) { this.E = E; this.p = []; this.c = []; }
  tri(a, b, c, ka, kb = ka, kc = ka) {
    const E = this.E;
    this.p.push(a[0] + E.x, a[1] + E.y, a[2] + E.z, b[0] + E.x, b[1] + E.y, b[2] + E.z, c[0] + E.x, c[1] + E.y, c[2] + E.z);
    this.c.push(ka[0], ka[1], ka[2], kb[0], kb[1], kb[2], kc[0], kc[1], kc[2]);
  }
  // a and b along the lower edge, c and d back along the upper one; `lo` colours a and b, `hi` c and d
  quad(a, b, c, d, lo, hi = lo) { this.tri(a, b, c, lo, lo, hi); this.tri(a, c, d, lo, hi, hi); }
  box(x0, x1, y0, y1, z0, z1, top, bottom = top) {
    const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y1, z0], D = [x0, y1, z0], F = [x0, y0, z1], G = [x1, y0, z1], H = [x1, y1, z1], I = [x0, y1, z1];
    this.quad(B, A, D, C, bottom, top); this.quad(F, G, H, I, bottom, top); this.quad(A, F, I, D, bottom, top); this.quad(G, B, C, H, bottom, top);
    this.quad(D, I, H, C, top); this.quad(A, B, G, F, bottom);
  }
  // a flat ring facing the pilot (a dial's bezel), n sides
  ring(x, y, z, r0, r1, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
      this.quad([x + Math.cos(a) * r0, y + Math.sin(a) * r0, z], [x + Math.cos(b) * r0, y + Math.sin(b) * r0, z], [x + Math.cos(b) * r1, y + Math.sin(b) * r1, z + 0.006], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z + 0.006], mul(col, 0.6), col);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}

// ---------------------------------------------------------------- measuring an aircraft from its pilot's eye
function measure(model) {
  const E = model.anchors.eye, C = model.parts.canopy.attributes.position, bins = new Map();
  // the canopy at each station: how wide, where its foot is, how high its crown
  for (let i = 0; i < C.count; i++) {
    const k = Math.round((C.getZ(i) - E.z) * 10);
    let b = bins.get(k); if (!b) bins.set(k, b = { z: k / 10, w: 0, y: Infinity, top: -Infinity });
    b.w = Math.max(b.w, Math.abs(C.getX(i))); b.y = Math.min(b.y, C.getY(i) - E.y); b.top = Math.max(b.top, C.getY(i) - E.y);
  }
  const rows = [...bins.values()].sort((a, b) => a.z - b.z), n = rows.length;
  const sill = z => {
    if (z <= rows[0].z) return rows[0]; if (z >= rows[n - 1].z) return rows[n - 1];
    let i = 0; while (rows[i + 1].z < z) i++;
    const a = rows[i], b = rows[i + 1], t = (z - a.z) / (b.z - a.z);
    return { z, w: lerp(a.w, b.w, t), y: lerp(a.y, b.y, t), top: lerp(a.top, b.top, t) };
  };
  // the skin's upper side near the canopy, as triangles to look heights up in
  const g = model.parts.skin, P = g.attributes.position, I = g.index, count = I ? I.count : P.count, T = [];
  const z0 = rows[0].z - 0.3, z1 = Math.min(rows[n - 1].z, 2.7) + 0.3;
  for (let i = 0; i < count; i += 3) {
    const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
    const ax = P.getX(a), ay = P.getY(a) - E.y, az = P.getZ(a) - E.z, bx = P.getX(b), by = P.getY(b) - E.y, bz = P.getZ(b) - E.z, cx = P.getX(c), cy = P.getY(c) - E.y, cz = P.getZ(c) - E.z;
    if (Math.max(ay, by, cy) < -0.9 || Math.min(Math.abs(ax), Math.abs(bx), Math.abs(cx)) > 0.75 || Math.max(az, bz, cz) < z0 || Math.min(az, bz, cz) > z1) continue;
    T.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  }
  const skin = (x, z) => {
    let top = -Infinity;
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i], az = T[i + 2], bx = T[i + 3], bz = T[i + 5], cx = T[i + 6], cz = T[i + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-10) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const y = u * T[i + 1] + v * T[i + 4] + w * T[i + 7];
      if (y > top && y < 0.05) top = y;
    }
    return top;
  };
  // the cockpit opening painted out of the skin: nothing of the skin is seen inside it
  const W = model.paint?.well;
  const inWell = Array.isArray(W) && W.length >= 3
    ? (x, z) => { const Z = z + E.z; let inside = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const xi = W[i][0], zi = W[i][1], xj = W[j][0], zj = W[j][1]; if ((zi > Z) !== (zj > Z) && x < (xj - xi) * (Z - zi) / (zj - zi) + xi) inside = !inside; } return inside; }
    : (x, z) => z > -0.85 && z < 0.73 && Math.abs(x) < sill(z).w - 0.055;        // the first jet's opening (src/jet-shape.js)
  // The rim: just outside the canopy's foot, and on or above the pilot's line of sight to every bit of skin between
  // the foot and the opening. `m` is that line's slope across the aircraft (y over x), so a point at half-width x
  // on the line is at m * x: the tub's wall rises to it and the shelf behind the wall runs along it to the rim.
  const LIFT = 0.012, rims = new Map();
  const rim = z => {
    const key = Math.round(z * 1000); if (rims.has(key)) return rims.get(key);
    const s = sill(z), x = s.w + 0.02; let r;
    if (s.w < 0.2) r = { x, y: s.y + 0.03, m: 0 };
    else {
      let m = (s.y + 0.02) / s.w;
      for (let j = 0; j < 9; j++) {
        const xq = s.w - 0.004 - j * 0.011; if (inWell(xq, z)) break;
        const h = Math.max(skin(xq, z), skin(-xq, z)); if (h > -0.9) m = Math.max(m, (h + 0.02) / xq);
      }
      m = Math.min(m, (s.y + 0.16) / s.w);
      r = { x, y: m * x + LIFT, m };
    }
    rims.set(key, r); return r;
  };
  return { E, sill, skin, inWell, rim, LIFT, front: rows[0].z, rear: Math.min(rows[n - 1].z, 2.7), rings: [...new Set([...Array(C.count).keys()].map(i => Math.round((C.getZ(i) - E.z) * 500) / 500))].sort((a, b) => a - b) };
}

// ---------------------------------------------------------------- the nine
// pz: how far ahead the panel stands; over: how far the coaming overhangs it; lip: how many degrees below level the
// coaming's edge is seen (never less than 13: the view ahead stays clear); sill: how far inside the canopy's foot
// the tub's wall stands. Screens are [x0, x1, d0, d1] and dials [kind, x, d, radius], d measured down the panel
// from the coaming's edge. glass: [half-width, bottom, top] in degrees from the eye, then how heavy its posts are
// (they are drawn at half this, 5 to 12 mm). The top is the most it may be: it is brought down to stand a degree
// under the windscreen's bow where the bow is low (st44, bw52, dl9). No glass is narrower than 13 degrees each side.
const C = {
  cloth: [0.016, 0.016, 0.018], panel: [0.026, 0.027, 0.03], bezel: [0.075, 0.078, 0.084], bolt: [0.24, 0.24, 0.22], worn: [0.17, 0.17, 0.16],
  sw: [0.3, 0.3, 0.27], yellow: [0.55, 0.38, 0.03], red: [0.42, 0.035, 0.03], white: [0.46, 0.46, 0.42], leather: [0.1, 0.055, 0.03], black: [0.01, 0.01, 0.012],
};
const SPECS = {
  // a modern glass cockpit: three screens, a head-up glass, a side stick
  sf26: { age: 'glass', tint: [0.075, 0.08, 0.092], pz: 0.78, over: 0.05, lip: 14.5, sill: 0.115, stick: 'side',
    screens: { radar: [-0.305, -0.115, 0.035, 0.225], attitude: [-0.095, 0.095, 0.035, 0.225], status: [0.115, 0.305, 0.035, 0.225] },
    dials: [['compass', 0, 0.275, 0.032]], glass: [14, -8, 11.5, 0.012] },
  // one wide screen with three areas on it, a slim coaming
  fs17: { age: 'glass', tint: [0.055, 0.06, 0.066], pz: 0.77, over: 0.025, lip: 14, sill: 0.1, stick: 'centre', oneScreen: true,
    screens: { radar: [-0.315, -0.105, 0.03, 0.225], attitude: [-0.105, 0.105, 0.03, 0.225], status: [0.105, 0.315, 0.03, 0.225] },
    dials: [['compass', 0, 0.305, 0.03]], glass: [13, -8, 11, 0.01] },
  // a wide, deep panel under a long coaming: two big screens and a small one
  bw52: { age: 'glass', tint: [0.09, 0.088, 0.082], pz: 0.8, over: 0.13, lip: 15, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.31, -0.085, 0.035, 0.26], status: [0.085, 0.31, 0.035, 0.26], attitude: [-0.06, 0.06, 0.035, 0.155] },
    dials: [['compass', 0, 0.215, 0.04]], glass: [13.5, -8, 11, 0.012] },
  // a generation older: a radar scope and one screen among round dials, a thick-framed glass, a centre stick
  st44: { age: 'older', tint: [0.065, 0.1, 0.125], pz: 0.7, over: 0.1, lip: 15, sill: 0.1, stick: 'centre', scope: true,
    screens: { radar: [-0.255, -0.095, 0.035, 0.195], status: [0.095, 0.255, 0.035, 0.195] },
    dials: [['attitude', 0, 0.1, 0.06], ['compass', 0, 0.215, 0.04], ['speed', -0.19, 0.255, 0.048], ['height', 0.19, 0.255, 0.048], ['g', -0.085, 0.3, 0.032], ['power', 0.085, 0.3, 0.032]],
    glass: [13.2, -8, 10, 0.028] },
  vg31: { age: 'older', tint: [0.07, 0.115, 0.1], pz: 0.76, over: 0.06, lip: 15, sill: 0.12, stick: 'centre', scope: true,
    screens: { radar: [-0.085, 0.085, 0.035, 0.205], status: [0.115, 0.245, 0.04, 0.17] },
    dials: [['speed', -0.265, 0.09, 0.05], ['attitude', -0.152, 0.09, 0.052], ['height', -0.265, 0.2, 0.05], ['compass', -0.152, 0.2, 0.046], ['g', 0.292, 0.082, 0.038], ['power', 0.292, 0.168, 0.038]],
    glass: [13.2, -7.5, 10, 0.028] },
  // rugged and tall: armoured sills, a big glass, dials and one screen, a heavy stick
  aj8: { age: 'rugged', tint: [0.085, 0.09, 0.066], pz: 0.76, over: 0.06, lip: 15.5, sill: 0.14, stick: 'heavy', armour: true,
    screens: { radar: [0.085, 0.255, 0.035, 0.205] },
    dials: [['attitude', 0, 0.1, 0.062], ['speed', -0.2, 0.088, 0.05], ['g', -0.105, 0.072, 0.036], ['height', -0.2, 0.2, 0.05], ['power', -0.095, 0.218, 0.04], ['compass', 0, 0.218, 0.04]],
    glass: [16, -9, 13, 0.022] },
  // small and simple: two screens (or one and dials), a slim glass, close sills
  dl9: { age: 'small', tint: [0.1, 0.105, 0.112], pz: 0.72, over: 0.035, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.245, -0.055, 0.035, 0.225], status: [0.055, 0.245, 0.035, 0.225] },
    dials: [['attitude', 0, 0.085, 0.042], ['compass', 0, 0.185, 0.036]], glass: [13.2, -6.5, 10.5, 0.008] },
  tb12: { age: 'small', tint: [0.105, 0.098, 0.086], pz: 0.72, over: 0.035, lip: 14.5, sill: 0.07, stick: 'centre',
    screens: { radar: [-0.095, 0.095, 0.035, 0.225] },
    dials: [['speed', -0.185, 0.088, 0.05], ['height', 0.185, 0.088, 0.05], ['power', -0.185, 0.2, 0.044], ['g', 0.185, 0.2, 0.044], ['compass', 0, 0.275, 0.034]], glass: [13.2, -6.5, 10.5, 0.008] },
  // an earlier age: round dials only, no head-up glass (the only one), a framed hood, a centre stick
  cj3: { age: 'early', tint: [0.055, 0.085, 0.068], pz: 0.76, over: 0.045, lip: 15, sill: 0.13, stick: 'centre',
    screens: {},
    dials: [['speed', -0.142, 0.098, 0.058], ['attitude', 0, 0.098, 0.06], ['height', 0.142, 0.098, 0.058], ['g', -0.142, 0.232, 0.054], ['compass', 0, 0.232, 0.054], ['power', 0.142, 0.232, 0.054]],
    glass: null },
};
export const COCKPIT_IDS = Object.keys(SPECS);

export function buildCockpit(id, model) {
  const S = SPECS[id];
  if (!S || !model?.anchors?.eye || !model.parts?.canopy || !model.parts?.skin) return null;
  const M = measure(model), { E, sill, skin, inWell, rim, LIFT } = M, t = new Pieces(E);
  const abs = p => [p[0] + E.x, p[1] + E.y, p[2] + E.z];
  const wall = S.tint, deep = mul(wall, 0.3), early = S.age === 'early', older = S.age === 'older' || S.age === 'rugged';
  const pz = S.pz, zb = 0.42, floor = -0.96, front = M.front, rear = M.rear;
  const lipZ = -(pz - S.over), lipY = lipZ * Math.tan(Math.max(13, S.lip) * DEG);
  const xw = z => Math.max(0.2, sill(z).w - S.sill);                 // the tub's wall
  const tip = rim(front).y;
  // the coaming (glare shield): flat across over the panel, falling to the rim at each side and to the windscreen's
  // foot ahead; never under the skin it covers
  const over = (y, x, z) => { if (inWell(x, z)) return y; const h = skin(x, z); return h > -0.9 && h + 0.02 > y ? h + 0.02 : y; };
  const coam = (x, z) => {
    const r = rim(z), k = clamp((z + pz) / (front + pz), 0, 1), mid = Math.max(lerp(lipY, tip, Math.pow(k, 0.85)), r.y);
    return over(lerp(mid, r.y, smooth(0.72, 1, Math.abs(x) / r.x)), x, z);
  };
  const deck = (x, z) => { const r = rim(z), k = Math.abs(x) / r.x; return over(r.y + 0.03 * (1 - k * k), x, z); };
  const shade = y => 0.35 + 0.65 * smooth(floor, -0.35, y);          // darker toward the floor

  // ---- walls, the shelf behind each wall's top, the floor
  const N = 9, zs = Array.from({ length: N + 1 }, (_, i) => lerp(-pz, zb, i / N));
  for (let i = 0; i < N; i++) {
    const za = zs[i], zc = zs[i + 1], ra = rim(za), rc = rim(zc), wa = xw(za), wc = xw(zc), la = ra.m * wa + LIFT, lc = rc.m * wc + LIFT;
    for (const s of [1, -1]) {
      t.quad([s * wa, floor, za], [s * wc, floor, zc], [s * wc, lc - 0.03, zc], [s * wa, la - 0.03, za], deep, mul(wall, shade(la)));
      t.quad([s * wa, la - 0.03, za], [s * wc, lc - 0.03, zc], [s * wc, lc, zc], [s * wa, la, za], C.worn, mul(C.worn, i % 2 ? 0.8 : 1.1));     // the rail along the wall's top, rubbed bare
      t.quad([s * wa, la, za], [s * wc, lc, zc], [s * rc.x, rc.y, zc], [s * ra.x, ra.y, za], C.cloth);
      if (S.armour) { // a slab of armour inside each sill
        t.quad([s * (wa - 0.035), la - 0.2, za], [s * (wc - 0.035), lc - 0.2, zc], [s * (wc - 0.035), lc - 0.012, zc], [s * (wa - 0.035), la - 0.012, za], mul(wall, 0.5), mul(wall, 1.25));
        t.quad([s * (wa - 0.035), la - 0.012, za], [s * (wc - 0.035), lc - 0.012, zc], [s * wc, lc - 0.012, zc], [s * wa, la - 0.012, za], mul(wall, 1.5));
        if (i % 2 === 0) t.box(s * (wa - 0.04) - 0.004, s * (wa - 0.04) + 0.004, la - 0.06, la - 0.045, za + 0.03, za + 0.045, C.bolt);
      }
    }
    t.quad([-wa, floor, za], [wa, floor, za], [wc, floor, zc], [-wc, floor, zc], mul(wall, 0.22));
    // a rib up each wall at every station, as a pressed skin has; a pale placard (no words) between some of them
    if (i > 0) for (const s of [1, -1]) {
      t.box(Math.min(s * wa, s * (wa - 0.014)), Math.max(s * wa, s * (wa - 0.014)), -0.6, la - 0.04, za - 0.007, za + 0.007, mul(wall, 1.25), mul(wall, 0.5));
      if (i % 3 === 1) { const x = s * (wa - 0.003), y = la - 0.12; t.quad([x, y, za + 0.02], [x, y, za + 0.075], [x, y + 0.03, za + 0.075], [x, y + 0.03, za + 0.02], mul(C.white, 0.55)); }
    }
  }
  { // the canopy's locking handle on the left wall, striped; a red pull under the right rail
    const z = -0.22, w = xw(z), y = rim(z).m * w - 0.1;
    for (let k = 0; k < 5; k++) t.box(-w + 0.004, -w + 0.03, y, y + 0.022, z + k * 0.022, z + k * 0.022 + 0.022, k % 2 ? C.black : C.yellow);
    t.box(w - 0.03, w - 0.004, y - 0.01, y + 0.03, z + 0.02, z + 0.06, C.red, mul(C.red, 0.4));
  }
  // ---- a wall across the tub (the panel's face, the bulkhead behind the seat): from the floor, and outside the walls
  // from the shelf, up to whatever is above it
  const across = (z, topAt, col, K = 14) => {
    const r = rim(z), w = xw(z), xs = [];
    for (let i = 0; i <= K; i++) xs.push(lerp(-w, w, i / K));
    for (let i = 0; i < K; i++) t.quad([xs[i], floor, z], [xs[i + 1], floor, z], [xs[i + 1], topAt(xs[i + 1]), z], [xs[i], topAt(xs[i]), z], mul(col, 0.4), col);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
      const xa = s * lerp(w, r.x, i / 3), xc = s * lerp(w, r.x, (i + 1) / 3);
      t.quad([xa, r.m * Math.abs(xa) + LIFT, z], [xc, r.m * Math.abs(xc) + LIFT, z], [xc, Math.max(topAt(xc), r.m * Math.abs(xc) + LIFT), z], [xa, topAt(xa), z], col);
    }
  };
  across(-pz, x => coam(x, -pz), C.panel);
  across(zb, x => deck(x, zb), mul(wall, 0.7));
  // ---- the coaming ahead of the panel, its overhang toward the pilot with a rolled edge, and the deck behind the seat
  const sheet = (zA, zB, R, K, at, col) => {
    for (let r = 0; r < R; r++) {
      const za = lerp(zA, zB, r / R), zc = lerp(zA, zB, (r + 1) / R), xa = rim(za).x, xc = rim(zc).x;
      for (let c = 0; c < K; c++) {
        const u0 = c / K * 2 - 1, u1 = (c + 1) / K * 2 - 1;
        t.quad([u0 * xa, at(u0 * xa, za), za], [u1 * xa, at(u1 * xa, za), za], [u1 * xc, at(u1 * xc, zc), zc], [u0 * xc, at(u0 * xc, zc), zc], typeof col === 'function' ? col(r / R) : col);
      }
    }
  };
  sheet(-pz, front, 10, 12, coam, k => mul(C.cloth, 1.5 - 0.7 * k));
  sheet(zb, rear, Math.max(6, Math.round((rear - zb) / 0.16)), 8, deck, mul(wall, 0.55));
  { const K = 12, X = rim(-pz).x, edge = early ? C.leather : C.worn;
    for (let c = 0; c < K; c++) {
      const xa = lerp(-X, X, c / K), xc = lerp(-X, X, (c + 1) / K), ya = coam(xa, -pz), yc = coam(xc, -pz);
      t.quad([xa, ya, lipZ], [xc, yc, lipZ], [xc, yc, -pz], [xa, ya, -pz], mul(C.cloth, 1.7), mul(C.cloth, 1.5));
      t.quad([xa, ya - 0.02, lipZ], [xc, yc - 0.02, lipZ], [xc, yc, lipZ], [xa, ya, lipZ], mul(edge, 0.5), edge);        // the rolled edge: padded on the early jet
      t.quad([xa, ya - 0.02, -pz], [xc, yc - 0.02, -pz], [xc, yc - 0.02, lipZ], [xa, ya - 0.02, lipZ], C.black);
    } }

  // ---- the canopy's own frame, seen from within: the outside frame (hidden from the seat) drawn again a little
  // inside the glass. Its sill rails go in as they are. Its hoops (the windscreen bow, the hoop behind the head) are
  // bands 8 to 13 cm wide fore and aft, which from the seat is a black bar five degrees thick right across the view:
  // each is drawn once, as a narrow band on its middle ring, no thicker than THIN from the eye anywhere round it.
  const THIN = 1.45 * DEG, F = model.parts.frame, hoops = [];
  // how wide, fore and aft, a band lying on the glass at station z may be (pts: [x, y] round it, from the eye)
  const thin = (pts, z) => { let a = 1e-6; for (const p of pts) { const r2 = p[0] * p[0] + p[1] * p[1]; a = Math.max(a, Math.sqrt(r2) / (r2 + z * z)); } return clamp(THIN / a, 0.006, 0.06); };
  const band = (pts, z, col) => {
    const wide = thin(pts, z) / 2, cy = Math.min(...pts.map(p => p[1])) - 0.05;
    pts.sort((a, b) => Math.atan2(a[1] - cy, a[0]) - Math.atan2(b[1] - cy, b[0]));
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) continue;
      t.quad([a[0], a[1], z - wide], [b[0], b[1], z - wide], [b[0], b[1], z + wide], [a[0], a[1], z + wide], col, mul(col, 1.4));
    }
    return wide * 2;
  };
  if (F?.attributes?.position) {
    const P = F.attributes.position, I = F.index, n = I ? I.count : P.count, v = [null, null, null], col = mul(wall, 0.42), mm = z => Math.round(z * 1000);
    const put = a => { const z = P.getZ(a) - E.z, by = sill(z).y; return [P.getX(a) * 0.962, by + (P.getY(a) - E.y - by) * 0.962, z]; };
    // the stations where the frame goes over the top are its hoops' rings; rings within a hand of each other are one hoop
    const high = new Map();
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i) - E.z, s = sill(z); if (z < 2.8 && P.getY(i) - E.y - s.y > 0.55 * (s.top - s.y)) high.set(mm(z), null); }
    for (const z of [...high.keys()].sort((a, b) => a - b)) { let h = hoops[hoops.length - 1]; if (!h || z - h.z1 > 90) hoops.push(h = { z0: z, z1: z, zs: [] }); h.z1 = z; h.zs.push(z); high.set(z, h); }
    for (let i = 0; i < n; i += 3) {
      let far = false, h = null;
      for (let j = 0; j < 3; j++) {
        v[j] = put(I ? I.getX(i + j) : i + j); if (v[j][2] > 2.8) far = true;
        const hj = high.get(mm(v[j][2])) ?? null; h = j === 0 || h === hj ? hj : null;
      }
      if (!far && !h) t.tri(v[0], v[1], v[2], col, col, mul(col, 1.3));      // (a triangle wholly on one hoop is left out: the band below stands for it)
    }
    for (const h of hoops) {
      const mid = (h.z0 + h.z1) / 2, zr = h.zs.reduce((a, b) => Math.abs(b - mid) < Math.abs(a - mid) ? b : a);
      h.pts = []; h.z = zr / 1000;
      for (let i = 0; i < P.count; i++) if (mm(P.getZ(i) - E.z) === zr) { const q = put(i); if (!h.pts.some(p => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1e-4)) h.pts.push([q[0], q[1]]); }
      h.wide = h.pts.length >= 4 ? band(h.pts, h.z, col) : 0;
    }
  }
  // one more hoop under the glass at the canopy's ring nearest z (an older hood has more of them), as thin as the
  // rest; not where the frame has a hoop of its own already
  const hoop = (zWant, col) => {
    const P = model.parts.canopy.attributes.position, zr = M.rings.reduce((a, b) => Math.abs(b - zWant) < Math.abs(a - zWant) ? b : a), pts = [];
    if (hoops.some(h => Math.abs(h.z - zr) < 0.15)) return;
    const by = sill(zr).y;
    for (let i = 0; i < P.count; i++) if (Math.abs(P.getZ(i) - E.z - zr) < 0.003) pts.push([P.getX(i) * 0.95, by + (P.getY(i) - E.y - by) * 0.95]);
    if (pts.length >= 4) band(pts, zr, col);
  };
  const bar = mul(wall, 0.5);
  if (early) { hoop(-0.2, bar); hoop(0.38, bar); hoop(0.9, bar);
    // the hood's spine overhead, from the first hoop back: a finger wide
    for (let i = 0; i < 8; i++) { const za = lerp(-0.2, 1.0, i / 8), zc = lerp(-0.2, 1.0, (i + 1) / 8), ya = sill(za).top * 0.95 + sill(za).y * 0.05, yc = sill(zc).top * 0.95 + sill(zc).y * 0.05; t.quad([-0.004, ya - 0.004, za], [0.004, ya - 0.004, za], [0.004, yc - 0.004, zc], [-0.004, yc - 0.004, zc], bar); }
  } else if (older) hoop(0.18, bar);

  // ---- the panel: screens in their surrounds, dials in theirs, bolts, a row of switches
  const zp = -pz + 0.005, screens = {}, dials = [];
  const surround = (x0, x1, y0, y1, b, col) => {
    t.box(x0 - b, x1 + b, y1, y1 + b, zp - 0.004, zp + 0.008, col, mul(col, 0.6)); t.box(x0 - b, x1 + b, y0 - b, y0, zp - 0.004, zp + 0.008, col, mul(col, 0.6));
    t.box(x0 - b, x0, y0, y1, zp - 0.004, zp + 0.008, col, mul(col, 0.6)); t.box(x1, x1 + b, y0, y1, zp - 0.004, zp + 0.008, col, mul(col, 0.6));
    for (const bx of [x0 - b / 2, x1 + b / 2]) for (const byy of [y0 - b / 2, y1 + b / 2]) t.box(bx - 0.003, bx + 0.003, byy - 0.003, byy + 0.003, zp + 0.008, zp + 0.01, C.bolt);
  };
  const names = Object.keys(S.screens);
  for (const name of names) {
    const [x0, x1, d0, d1] = S.screens[name], y1 = lipY - d0, y0 = lipY - d1;
    screens[name] = [[x0, y0, zp], [x1, y0, zp], [x1, y1, zp], [x0, y1, zp]].map(abs);
    if (!S.oneScreen) surround(x0, x1, y0, y1, 0.011, C.bezel);
    if (S.scope && name === 'radar') { // a deep hood round the scope, to keep the sun off it
      const h = 0.055, k = mul(C.cloth, 1.6);
      t.quad([x0 - 0.011, y1 + 0.011, zp], [x1 + 0.011, y1 + 0.011, zp], [x1 + 0.02, y1 + 0.02, zp + h], [x0 - 0.02, y1 + 0.02, zp + h], C.black, k);
      for (const [xa, xc] of [[x0 - 0.011, x0 - 0.02], [x1 + 0.011, x1 + 0.02]]) t.quad([xa, y0 - 0.011, zp], [xa, y1 + 0.011, zp], [xc, y1 + 0.02, zp + h], [xc, y0 + 0.03, zp + h * 0.5], C.black, k);
    }
  }
  if (S.oneScreen && names.length) { // one pane of glass across the panel: a single surround, with a row of keys under it
    const all = names.map(k => S.screens[k]), x0 = Math.min(...all.map(a => a[0])), x1 = Math.max(...all.map(a => a[1])), y1 = lipY - all[0][2], y0 = lipY - all[0][3];
    surround(x0, x1, y0, y1, 0.009, C.bezel);
    for (let i = 0; i < 14; i++) { const x = lerp(x0 + 0.02, x1 - 0.02, i / 13); t.box(x - 0.011, x + 0.011, y0 - 0.034, y0 - 0.02, zp - 0.002, zp + 0.007, i % 5 === 2 ? C.white : C.sw, mul(C.sw, 0.4)); }
  }
  for (const [kind, x, d, r] of S.dials) {
    const y = lipY - d;
    dials.push({ kind, centre: abs([x, y, zp + 0.002]), radius: r, normal: [0, 0, 1] });
    t.ring(x, y, zp - 0.002, r, r * 1.16, early || older ? C.worn : C.bezel);
    if (early || older) for (const a of [45, 135, 225, 315]) { const bx = x + Math.cos(a * DEG) * r * 1.3, byy = y + Math.sin(a * DEG) * r * 1.3; t.box(bx - 0.0035, bx + 0.0035, byy - 0.0035, byy + 0.0035, zp, zp + 0.006, C.bolt); }
  }
  { // a row of switches under everything on the panel, a guarded red one among them, and pale placards (no words)
    const low = Math.max(0.24, ...names.map(k => S.screens[k][3]), ...S.dials.map(d => d[2] + d[3])) + 0.04, y = lipY - low, w = xw(-pz) - 0.05, n = early ? 7 : older ? 11 : 9;
    for (let i = 0; i < n; i++) {
      const x = lerp(-w, w, i / (n - 1)), hot = i === n - 2;
      t.box(x - 0.006, x + 0.006, y - 0.012, y + 0.012, zp - 0.002, zp + (early || older ? 0.022 : 0.009), hot ? C.red : i % 4 === 1 ? C.white : C.sw, mul(C.sw, 0.4));
      t.quad([x - 0.014, y + 0.018, zp], [x + 0.014, y + 0.018, zp], [x + 0.014, y + 0.027, zp], [x - 0.014, y + 0.027, zp], mul(C.white, hot ? 0.9 : 0.45));
    }
    if (!early) for (const s of [1, -1]) t.box(s * (w + 0.012) - 0.012, s * (w + 0.012) + 0.012, y - 0.07, y - 0.03, zp - 0.002, zp + 0.03, s > 0 ? C.yellow : C.sw, C.black);      // a pull handle low at each side
  }

  // ---- side consoles with rows of switches, the seat, and what stands on the coaming
  const cw = Math.min(xw(-0.5), xw(-0.1), xw(0.2)), cy = -0.6;
  for (const s of [1, -1]) {
    t.box(Math.min(s * cw, s * (cw - 0.13)), Math.max(s * cw, s * (cw - 0.13)), floor, cy, -pz, 0.26, mul(wall, 1.1), deep);
    for (let i = 0; i < 7; i++) {
      const z = -pz + 0.1 + i * 0.105, x = s * (cw - 0.065), tall = early || older;
      t.box(x - 0.04, x + 0.04, cy, cy + 0.004, z - 0.036, z + 0.036, mul(C.panel, 1.6));                               // a plate with its own bolts
      for (const u of [-0.022, 0.022]) t.box(x + u - 0.005, x + u + 0.005, cy, cy + (tall ? 0.024 : 0.01), z - 0.006, z + 0.006, (i + (s > 0 ? 1 : 0)) % 5 === 0 ? C.yellow : i % 3 === 1 ? C.white : C.sw, mul(C.sw, 0.5));
      t.box(x - 0.037, x - 0.031, cy + 0.004, cy + 0.006, z - 0.033, z - 0.027, C.bolt); t.box(x + 0.031, x + 0.037, cy + 0.004, cy + 0.006, z + 0.027, z + 0.033, C.bolt);
    }
  }
  const seatCol = early ? C.leather : mul(wall, 0.6);
  t.box(-0.2, 0.2, -0.8, -0.72, -0.24, 0.24, mul(seatCol, 1.2), mul(seatCol, 0.5));                                      // seat pan
  // (Seen over the shoulder, what is behind the head is a hand away and hides more than anything else in the cockpit: a
  // slab 19 cm wide there covered 53 degrees. So a head rest is a slim pad set back from the head, narrower at its top,
  // the seat's back slopes in at the shoulders, and each has a face, a side and an edge of its own shade, so what is
  // left of it reads as a padded thing in the light and not as a black block.)
  const slope = (w0, w1, y0, y1, z0, z1, col, back = 0.02) => {          // a block narrower at the top (w0, w1: half-widths), its front leaning back
    const A = [-w0, y0, z0], B = [w0, y0, z0], c = [w1, y1, z0 + back], D = [-w1, y1, z0 + back], F = [-w0, y0, z1], G = [w0, y0, z1], H = [w1, y1, z1], I = [-w1, y1, z1];
    t.quad(B, A, D, c, mul(col, 0.75), mul(col, 1.25)); t.quad(F, G, H, I, mul(col, 0.35), mul(col, 0.6)); t.quad(A, F, I, D, mul(col, 0.5), mul(col, 0.95)); t.quad(G, B, c, H, mul(col, 0.5), mul(col, 0.95)); t.quad(D, I, H, c, mul(col, 1.7));
  };
  if (early) { // a plain bucket: a low back, a small leather pad for the head, a plate of armour behind
    slope(0.2, 0.19, -0.78, -0.34, 0.2, 0.26, C.leather); slope(0.19, 0.1, -0.34, -0.17, 0.21, 0.27, C.leather);
    slope(0.052, 0.044, -0.11, 0.02, 0.265, 0.3, mul(C.leather, 1.5)); slope(0.13, 0.075, -0.17, 0.05, 0.31, 0.322, mul(wall, 1.1), 0);
  } else if (older) { // a broad back, a head rest, a striped pull loop over it
    slope(0.21, 0.2, -0.78, -0.32, 0.2, 0.29, mul(seatCol, 1.3)); slope(0.2, 0.1, -0.32, -0.14, 0.21, 0.3, mul(seatCol, 1.3)); slope(0.075, 0.055, -0.14, 0.055, 0.265, 0.33, mul(seatCol, 1.7));
    for (let i = 0; i < 5; i++) t.box(lerp(-0.05, 0.03, i / 4), lerp(-0.05, 0.03, i / 4) + 0.02, 0.058, 0.07, 0.275, 0.29, i % 2 ? C.black : C.yellow);
  } else { // a tall narrow seat: a head box between two posts that would break the canopy
    slope(0.19, 0.18, -0.78, -0.32, 0.2, 0.28, mul(seatCol, 1.3)); slope(0.18, 0.085, -0.32, -0.13, 0.21, 0.29, mul(seatCol, 1.3)); slope(0.056, 0.044, -0.13, 0.075, 0.265, 0.34, mul(seatCol, 1.8));
    t.box(-0.03, 0.03, -0.09, 0.03, 0.262, 0.27, mul(seatCol, 2.6), mul(seatCol, 1.7));                              // the pad on its face
    for (const s of [1, -1]) t.box(s * 0.078 - 0.005, s * 0.078 + 0.005, -0.14, 0.1, 0.3, 0.315, C.worn, mul(C.worn, 0.5));
  }

  // ---- two mirrors hung back from the windscreen's bow, a hand each, a little over level and outside the 25 degrees
  // that stay clear. What is in them is painted: sky, a pale line of horizon, the sea, and one of this aircraft's fins.
  const bowNow = hoops.filter(h => h.wide > 0 && h.z < -0.2).sort((a, b) => b.z - a.z)[0];
  if (bowNow) {
    // (as far forward as the glass is wide enough for one to clear the view ahead)
    const wideAt = (z, y) => { const c = sill(z); return c.w * Math.sqrt(Math.max(0, 1 - ((y - c.y) / Math.max(c.top - c.y, 0.05)) ** 2)) * 0.95; };
    let z = bowNow.z + 0.04, x0 = 0, x1 = 0, y = 0;
    for (; z < -0.24; z += 0.01) { y = -z * Math.tan(3.8 * DEG); x1 = wideAt(z, y) - 0.012; x0 = x1 + z * 0.17; if (x0 > -z * Math.tan(25.6 * DEG)) break; }
    const high = -z * 0.037;
    let edge = null;                                   // how far out the bow is there, brought to the mirrors' own distance
    { const e = y / -z, a = bowNow.pts.map(p => [Math.abs(p[0]) / -bowNow.z, p[1] / -bowNow.z]);
      for (let i = 0; i < a.length - 1; i++) { const [p, q] = [a[i], a[i + 1]]; if ((p[1] - e) * (q[1] - e) <= 0 && p[1] !== q[1]) edge = Math.max(edge ?? 0, lerp(p[0], q[0], (e - p[1]) / (q[1] - p[1])) * -z); } }
    if (z < -0.24) for (const s of [1, -1]) {
      const X = u => s * lerp(x0, x1, u), Y = v => y - high + 2 * high * v, W = (u0, u1, v0, v1, lo, hi, lift = 0.0045) => { const q = [[X(u0), Y(v0), z + lift], [X(u1), Y(v0), z + lift], [X(u1), Y(v1), z + lift], [X(u0), Y(v1), z + lift]]; if (s > 0) t.quad(q[0], q[1], q[2], q[3], lo, hi); else t.quad(q[1], q[0], q[3], q[2], lo, hi); };
      t.box(Math.min(X(-0.05), X(1.05)), Math.max(X(-0.05), X(1.05)), Y(-0.1), Y(1.1), z - 0.004, z + 0.003, mul(wall, 0.7), mul(wall, 0.3));          // its case
      // the arm: from whichever edge is nearer the bow, across to where the bow is at that height as the pilot sees it
      if (edge !== null) { const from = edge < x0 ? edge : x1, to = edge < x0 ? x0 : edge; if (to - from > 0.002) t.box(Math.min(s * from, s * to), Math.max(s * from, s * to), Y(0.46), Y(0.66), z - 0.006, z + 0.002, mul(wall, 0.9), mul(wall, 0.4)); }
      W(0, 1, 0, 0.4, [0.03, 0.05, 0.065], [0.09, 0.13, 0.16]); W(0, 1, 0.4, 0.5, [0.34, 0.36, 0.36], [0.4, 0.42, 0.44]); W(0, 1, 0.5, 1, [0.27, 0.34, 0.42], [0.1, 0.17, 0.27]);
      W(0.16, 0.27, 0, 0.72, [0.05, 0.055, 0.06], [0.12, 0.13, 0.14], 0.006);          // (a fin, close to the inner edge: each mirror looks back past the tail)
    }
  }

  // ---- the head-up glass: as far ahead as the windscreen lets it stand, on two bars
  let glass = null;
  if (S.glass) {
    const [half, lo, hi, thick] = S.glass;
    // its top stays under the windscreen's bow as the pilot sees it (a degree clear at the plate's corners): a shallow
    // windscreen makes a lower plate, but never one under 5 degrees up
    let th = Math.tan(hi * DEG);
    const bow = hoops.filter(h => h.wide > 0 && h.z < -0.2).sort((a, b) => b.z - a.z)[0];
    if (bow) {
      const xb = -bow.z * Math.tan(half * DEG), mid = (Math.min(...bow.pts.map(p => p[1])) + Math.max(...bow.pts.map(p => p[1]))) / 2;
      const arc = bow.pts.filter(p => p[1] > mid).map(p => [Math.abs(p[0]), p[1]]).sort((a, b) => a[0] - b[0]);
      let yb = null;
      for (let i = 0; i < arc.length - 1 && yb === null; i++) if (arc[i + 1][0] >= xb) yb = arc[i + 1][0] - arc[i][0] > 1e-6 ? lerp(arc[i][1], arc[i + 1][1], clamp((xb - arc[i][0]) / (arc[i + 1][0] - arc[i][0]), 0, 1)) : Math.min(arc[i][1], arc[i + 1][1]);
      if (yb !== null) th = Math.max(Math.tan(7.5 * DEG) /* (the lead, at the round 8 merge: 5 left the ST-44's plate too short for the flight display; the thin bow may now cross its upper corners) */, Math.min(th, yb / (-bow.z + bow.wide / 2) - Math.tan(1 * DEG)));
    }
    // (a shallow windscreen also brings it nearer, but never nearer than the coaming's edge; its top may stand a hand proud of the glass)
    let d = pz + 0.14; while (d > pz - S.over + 0.06 && th * d > sill(-d).top + 0.09) d -= 0.01;
    const hx = d * Math.tan(half * DEG), y0 = (d + 0.045) * Math.tan(lo * DEG), y1 = d * th, z0 = -(d + 0.045), z1 = -d;
    glass = { corners: [[-hx, y0, z0], [hx, y0, z0], [hx, y1, z1], [-hx, y1, z1]].map(abs) };
    // two thin posts hold it (an older glass's reach further up its sides)
    const up = older ? 0.75 : 0.45, ym = lerp(y0, y1, up), zm = lerp(z0, z1, up), col = older ? mul(wall, 0.8) : C.worn, slim = clamp(thick * 0.5, 0.005, 0.012);
    for (const s of [1, -1]) {
      const x = s * (hx + 0.004), yf = Math.min(coam(x, z0), y0 - 0.02) - 0.01;
      t.quad([x, yf, z0 - 0.014], [x, yf, z0 + 0.014], [x, ym, zm + 0.006], [x, ym, zm - 0.006], mul(col, 0.5), col);                      // side plate, a little wider at the foot
      t.quad([x, yf, z0 + 0.014], [x + s * slim, yf, z0 + 0.014], [x + s * slim, ym, zm + 0.006], [x, ym, zm + 0.006], mul(col, 0.6), mul(col, 1.2));
    }
    // the box the picture is thrown from: low on the coaming and well inside the posts, so the view over the nose is open
    { const bw = Math.min(hx * 0.42, 0.085), top = Math.min(coam(0, z0) + 0.022, y0 - 0.012);
      t.box(-bw, bw, Math.min(coam(0, z0), top) - 0.01, top, z0 - 0.03, z0 + 0.04, mul(C.cloth, 2.2), C.black); }
  } else { // no glass: a small reflector sight stands on the coaming, below the view
    const z = -(pz + 0.1), y = coam(0, z);
    t.box(-0.04, 0.04, y - 0.01, y + 0.03, z - 0.05, z + 0.04, mul(wall, 0.8), C.black);
    t.box(-0.028, 0.028, y + 0.03, y + 0.036, z - 0.03, z + 0.02, C.worn);
  }
  // ---- the levers
  const side = cw - 0.065;
  const stick = S.stick === 'side' ? { base: abs([side, cy, -0.36]), top: abs([side, cy + 0.15, -0.35]) }
    : { base: abs([0, floor + 0.02, -0.42]), top: abs([0, S.stick === 'heavy' ? -0.46 : -0.54, -0.4]) };
  if (S.stick !== 'side') t.box(-0.05, 0.05, floor, floor + (S.stick === 'heavy' ? 0.14 : 0.07), -0.47, -0.37, mul(C.leather, S.stick === 'heavy' ? 1.2 : 0.7), C.black);   // the boot at its foot
  const throttle = { base: abs([-side, cy, -0.4]), top: abs([-side, cy + 0.12, -0.42]) };
  t.box(-side - 0.03, -side + 0.03, cy, cy + 0.012, -0.52, -0.3, mul(C.panel, 2), C.black);                                // the slot the throttle runs in

  return { id, tub: t.build(), screens, dials, glass, stick, throttle };
}
