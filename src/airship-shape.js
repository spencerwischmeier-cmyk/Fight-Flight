// The Long Night: the Commodore's airship, drawn here 620 m from her blunt head to the tips of her fins and flown at SCALE times that (1,150 m): a black whale of the air whose ribs show through her skin. This file is her shape and nothing else
// (src/airship.js flies her and fights her, src/airship-look.js draws her). Nose along -Z, right +X, up +Y.
//
// Layout: the body, 28 ribs with the skin hollow between them; under it a keel gallery with three gun decks, one behind the other; three engines on arms to each side, each with a slow propeller behind
// it; a crest of spires along the back that grows into the fins at the tail; a glass bridge under the chin, the one warm light on her, with one man in it. Behind the skin, amidships, her heart.
//
// Corners carry `aTag` as the Nightwharf's do (src/fortress-shape.js), and she is drawn with the same shader. Skin has the glow 0.003, the bare ribs 0.0075: too little to be seen, enough for the shader to know them by.
import { panel } from './enemy-shapes.js';
import { Piece, block, drum, tag, merge, rail, ladder, door, strip, STEEL, DARK, METAL, WARM, COLD } from './fortress-shape.js';

export const SCALE = 1.85, MAN = 1 / SCALE;          // how many times these metres she is in the world (round 34: a kilometre and a little); a man's metre in hers
export const NAME = 'The Long Night', LONG = 620, HALF = 310, RIBS = 28, SKIN = 0.003, HOT = 0.0075;
const BLACK = [0.030, 0.033, 0.041], INK = [0.022, 0.024, 0.030], IRON = [0.085, 0.092, 0.105], PALE = [0.16, 0.175, 0.20], BONE = [0.10, 0.105, 0.115], FIRE = [1, 0.42, 0.10], ICE = [0.52, 0.80, 1];

// ---------------------------------------------------------------- where everything is
// the body's sections: [z, half its width, up, down, middle's height]: a whale's: a blunt head, deepest behind it, then a long thin tail
const BODY = [[-310, 7, 9, 7, 6], [-304, 20, 23, 18, 5], [-292, 32, 36, 30, 3], [-270, 44, 47, 43, 1], [-230, 55, 56, 55, 0], [-180, 62, 60, 62, 0], [-120, 66, 62, 65, 0], [-50, 67, 62, 65, 0], [30, 64, 59, 61, 1], [100, 57, 53, 53, 3], [170, 45, 43, 41, 7], [230, 31, 31, 28, 12], [275, 18, 19, 16, 16], [300, 8, 9, 7, 19], [310, 2, 2, 2, 20]];
const sec = (z, i) => { let k = 0; while (k < BODY.length - 2 && z > BODY[k + 1][0]) k++; const a = BODY[k], b = BODY[k + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), s = t * t * (3 - 2 * t) * 0.35 + t * 0.65; return a[i] + (b[i] - a[i]) * s; };
const on = (z, a, k = 1) => { const c = Math.cos(a), s = Math.sin(a), w = sec(z, 1), h = s > 0 ? sec(z, 2) : sec(z, 3); return [c * w * k, sec(z, 4) + s * h * k, z]; };          // (a point of the skin: a round the ring, 0 to the right, up a quarter on)
export const topAt = z => sec(z, 4) + sec(z, 2), footAt = z => sec(z, 4) - sec(z, 3), sideAt = z => sec(z, 1);
const RIB = Array.from({ length: RIBS }, (_, i) => -296 + i * (590 / (RIBS - 1)));

const GALLERY = { z0: -238, z1: 214, w: 8, top: -52, foot: -68 };
export const DECKS = [-150, -8, 134], DECK = { w: 19, l: 59, top: -66, foot: -84 };          // three gun decks: their middles; half as wide and as long, from the gallery down
const ENGINES = [-118, 26, 150], ARM = 40, NAC = { r: 7.5, l: 20 };          // how far out from the skin; half its length
export const PROP = 25;          // half a propeller's span
const nacelle = (z, s) => ({ x: s * (sideAt(z) + ARM - (z > 100 ? 8 : 0)), y: sec(z, 4) - 14, z });
const NACELLES = [...ENGINES.map(z => nacelle(z, -1)), ...ENGINES.map(z => nacelle(z, 1))];
export const HEART = [0, 2, -62], WOUND = [62, 30];          // the heart, and how far along and how high the skin tears open before it
export const BRIDGE = [0, -56, -246];

export const PARTS = [
  { kind: 'turret', at: [0, DECK.foot - 1.6, DECKS[0] - 34], up: -1 }, { kind: 'turret', at: [0, DECK.foot - 1.6, DECKS[0] + 34], up: -1 }, { kind: 'turret', at: [0, DECK.foot - 1.6, DECKS[1]], up: -1 }, { kind: 'turret', at: [0, DECK.foot - 1.6, DECKS[2] + 20], up: -1 },
  { kind: 'turret', at: [0, topAt(-170) + 7, -170], up: 1 }, { kind: 'turret', at: [0, topAt(60) + 7, 60], up: 1 },
  { kind: 'launcher', at: [-DECK.w - 3, -72, DECKS[0]], up: -1 }, { kind: 'launcher', at: [DECK.w + 3, -72, DECKS[1] + 30], up: -1 }, { kind: 'launcher', at: [-DECK.w - 3, -72, DECKS[2] - 26], up: -1 },
  { kind: 'radar', at: [0, topAt(-60) + 13, -60], up: 1 },
  ...NACELLES.map(n => ({ kind: 'engine', at: [n.x, n.y, n.z], up: 0, nozzle: [n.x, n.y, n.z + NAC.l] })),
  { kind: 'core', at: HEART, up: 1 },
].map((p, i) => ({ ...p, tag: i + 1, half: 0, name: '' }));
export const CORE = PARTS.length - 1;
export const LAMPS = { left: [-sideAt(26) - ARM - 8, 0, 26], right: [sideAt(26) + ARM + 8, 0, 26], top: [0, 104, 262], tail: [0, 20, 311] };

// Is a point inside her, or within `pad` of her?
export function solid(x, y, z, pad = 0) {
  if (z < -311 - pad || z > 312 + pad || y > 112 + pad || y < -90 - pad) return false; const ax = Math.abs(x);
  const zz = Math.min(309, Math.max(-309, z)), d = y - sec(zz, 4), h = (d > 0 ? sec(zz, 2) : sec(zz, 3)) + pad, w = sec(zz, 1) + pad; if ((ax / w) ** 2 + (d / h) ** 2 < 1) return true;
  if (y < GALLERY.top + pad && y > GALLERY.foot - pad && ax < GALLERY.w + pad && z > GALLERY.z0 - pad && z < GALLERY.z1 + pad) return true;
  if (y < DECK.top + pad && y > DECK.foot - pad && ax < DECK.w + pad) for (const m of DECKS) if (Math.abs(z - m) < DECK.l + pad) return true;
  if (ax > 40) for (let i = 3; i < 6; i++) { const n = NACELLES[i], dz = Math.abs(z - n.z), dx = ax - n.x, dy = y - n.y; if (dz < NAC.l + pad && dx * dx + dy * dy < (NAC.r + pad) ** 2) return true; if (dz < 4 + pad && Math.abs(y - n.y - 3) < 2.5 + pad && dx < 0) return true; if (Math.abs(z - n.z - NAC.l - 3) < 2 + pad && dx * dx + dy * dy < (PROP * 0.35) ** 2) return true; }
  if (z > 190 - pad) { const s = (z - 190) / 100; if (ax < 2 + pad && y > 0 && y < 24 + 78 * Math.min(1, s) + pad) return true; if (Math.abs(y - (14 + ax * 0.25)) < 2.5 + pad && ax < 22 + 72 * Math.min(1, s) + pad && z < 306) return true; }
  if (Math.abs(z - BRIDGE[2]) < 24 + pad && ax < 9 + pad && y > -66 - pad && y < -40) return true;
  return false;
}

// ---------------------------------------------------------------- building her
// the skin: a ring at every rib and one hollow between; round it 40 seams, the cloth drawn in between them, so that ribs and seams stand out as they do on a thin animal
function skin(far) {
  const P = new Piece(), rows = [], N = far ? 14 : 44, zs = [-310, -304]; for (let i = 0; i < RIBS; i++) { zs.push(RIB[i]); if (!far && i < RIBS - 1) zs.push((RIB[i] + RIB[i + 1]) / 2); } zs.push(310); const Z = far ? zs.filter((_, i) => i % 3 === 0 || i > zs.length - 2) : zs;
  Z.forEach(z => { const rib = RIB.includes(z), row = []; for (let k = 0; k < N; k++) { const q = far ? 1 : (rib ? 1 : z < -300 ? 1 : 0.972) * (k % 2 ? 0.990 : 1); const [x, y] = on(z, k / N * Math.PI * 2, q); row.push(P.p.length / 3); P.p.push(x, y, z); const c = rib && !far ? PALE.map((v, i) => v * 0.32 + BLACK[i] * 0.5) : BLACK; P.c.push(...c); } row.push(row[0]); rows.push(row); });          // (closed on itself, not laid edge to edge: the light broke along the seam)
  for (let j = 1; j < rows.length; j++) for (let k = 0; k < N; k++) { const a = rows[j - 1][k], b = rows[j - 1][k + 1], c = rows[j][k + 1], d = rows[j][k]; P.i.push(a, c, d, a, b, c); }
  for (const [row, z] of [[rows[0], -311], [rows[rows.length - 1], 311]]) { const c = P.p.length / 3; P.p.push(0, sec(z, 4), z); P.c.push(...BLACK); for (let k = 0; k < N; k++) z < 0 ? P.i.push(c, row[k + 1], row[k]) : P.i.push(c, row[k], row[k + 1]); }
  return tag(P, 0, SKIN);
}
// a fin with ribs, and spires along its edge like a cathedral's roof: stations as panel()'s, at `cant` degrees
function fin(out, root, cant, st, mx, far) {
  out.push(tag(panel(root, cant, st, IRON, BLACK, far, mx))); if (far) return; const c = Math.cos(cant * Math.PI / 180), s = Math.sin(cant * Math.PI / 180), end = st[st.length - 1][0], at = (u, i) => { let k = 0; while (k < st.length - 2 && u > st[k + 1][0]) k++; const a = st[k], b = st[k + 1], t = (u - a[0]) / (b[0] - a[0]); return a[i] + (b[i] - a[i]) * t; };
  for (let u = 6; u < end; u += 8) { const x = mx * (root[0] + c * u), y = root[1] + s * u, l = at(u, 1), t = at(u, 2), th = at(u, 3) * 0.62; out.push(tag(block(x, y - 0.5, (l + t) / 2, (Math.abs(s) * th + Math.abs(c) * 0.9) * 2, (Math.abs(c) * th + Math.abs(s) * 0.9) * 1.2, t - l + 1, PALE, 0.9))); spire(out, x, y, l - 0.5, 5 + 7 * (u / end), mx * c, s); }
}
function spire(out, x, y, z, h, dx, dy) { const P = new Piece(), w = 0.8, tip = [x + dx * h * 0.55, y + dy * h * 0.55, z - h * 0.75], b = [[x - w, y, z], [x, y + w, z], [x + w, y, z], [x, y - w, z]]; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; P.quad(b[k], b[j], tip, tip, PALE); P.quad(b[j], b[k], tip, tip, PALE); } out.push(tag(P)); }

export function* airshipSteps(far = false) {
  const out = [], put = (P, part = 0, glow = 0) => { for (const q of Array.isArray(P) ? P : [P]) out.push(tag(q, part, glow)); };
  out.push(skin(far)); if (!far) yield;
  // the keel gallery, and the three gun decks under it, two storeys each, stepped, with a rail round the lower one's roof
  put(block(0, GALLERY.foot, (GALLERY.z0 + GALLERY.z1) / 2, GALLERY.w * 2, GALLERY.top - GALLERY.foot, GALLERY.z1 - GALLERY.z0, IRON, 0.86, INK, 0.98));
  for (const m of DECKS) {
    put(block(0, DECK.top, m, DECK.w * 1.5, DECK.top - 7 - DECK.top, DECK.l * 2 - 16, IRON, 1.2, PALE, 1.1)); put(block(0, DECK.top - 7, m, DECK.w * 2, DECK.foot - DECK.top + 7, DECK.l * 2, INK, 0.84, IRON, 0.92));
    if (far) { for (const s of [1, -1]) { strip(out, s * (DECK.w + 0.3), -76, m, DECK.l * 1.9, 1.4, s, ICE, 1.3); } continue; }
    for (const s of [1, -1]) {
      // eleven guns a side, each in its port with a lamp over it: the broadside
      for (let i = 0; i < 11; i++) { const z = m + (i - 5) * 10, x = s * (DECK.w - 0.6); put(block(x, -80.4, z, 1.2, 4.6, 5.4, IRON, 1)); put(block(x + s * 0.5, -79.6, z, 1.0, 3.0, 3.4, DARK, 1)); put(block(x + s * 5, -78.7, z, 11, 1.15, 1.15, METAL, 1)); put(block(x + s * 10.2, -78.95, z, 1.6, 1.6, 1.6, DARK, 1)); strip(out, s * (DECK.w + 0.25), -74.6, z, 1.3, 0.5, s, ICE, 3.2); }
      strip(out, s * (DECK.w * 0.92), -69.4, m, DECK.l * 1.8, 1.1, s, COLD, 1.3, 26); const L = []; for (const [x, z] of [[s * DECK.w * 0.98, m - DECK.l + 1], [s * DECK.w * 0.98, m + DECK.l - 1]]) L.push([x, DECK.top - 6.95, z]); rail(out, L, PALE, 1.15 * MAN, 2.4 * MAN);
      for (const z of [-46, -24, 0, 24, 46]) door(out, s * (DECK.w * 0.86), DECK.top - 6.9, m + z, s, MAN);
    }
    for (const e of [1, -1]) { put(block(0, -58, m + e * (DECK.l - 6), 3, -10, 3, PALE, 0.8)); strip(out, 0, -76, m + e * (DECK.l + 0.2), 26, 1.2, 0, ICE, 1.4, 9); }
  }
  yield;
  // the glass bridge under her chin: tall panes, warm inside, and one man standing at them
  const [bx, by, bz] = BRIDGE; put(block(0, by + 9, bz + 4, 10, 8, 42, IRON, 0.8)); put(block(0, by - 9, bz, 17, 2, 46, IRON, 0.9)); put(block(0, by + 7, bz, 18, 2.4, 48, INK, 0.9, IRON));
  if (far) { for (const s of [1, -1]) strip(out, s * 8.6, by, bz, 42, 11, s, WARM, 1.5); strip(out, 0, by, bz - 23.4, 15, 11, 0, WARM, 1.9); }
  else {
    for (const s of [1, -1]) { strip(out, s * 7.4, by - 0.4, bz, 42, 13, s, [1, 0.70, 0.36], 1.15, 14); for (let i = 0; i <= 14; i++) put(block(s * 8, by - 7, bz - 21 + i * 3, 0.5, 14, 0.36, IRON, 1)); } strip(out, 0, by - 0.4, bz - 22, 14, 13, 0, [1, 0.72, 0.40], 1.7, 5); for (let i = 0; i <= 5; i++) put(block(-7 + i * 2.8, by - 7, bz - 22.6, 0.36, 14, 0.5, IRON, 1));
    for (const h of [-3.4, 0.2, 3.8]) { for (const s of [1, -1]) put(block(s * 8.05, by + h, bz, 0.42, 0.34, 43, IRON, 1)); put(block(0, by + h, bz - 22.7, 16, 0.34, 0.4, IRON, 1)); }          // (four storeys of it)
    put(block(1.2, by - 6.6, bz - 22.5, 0.62, 1.5, 0.3, [0.004, 0.004, 0.005], 0.8)); put(block(1.2, by - 5.1, bz - 22.5, 0.3, 0.34, 0.3, [0.004, 0.004, 0.005], 0.8)); put(block(1.2, by - 6.0, bz - 22.48, 0.9, 0.7, 0.2, [0.004, 0.004, 0.005], 0.7));          // (he is a man's size: 1.9 m)
    put(block(0, by - 11.2, bz + 2, 6, 2.2, 20, IRON, 0.7)); rail(out, [[-8.4, by + 9.4, bz - 23], [8.4, by + 9.4, bz - 23], [8.4, by + 9.4, bz + 23], [-8.4, by + 9.4, bz + 23], [-8.4, by + 9.4, bz - 23]], PALE, 1.15 * MAN, 2.2 * MAN); ladder(out, 8.9, by - 7, by + 8, bz + 18, 1, MAN);
  }
  // the engines on their arms
  NACELLES.forEach((n, k) => {
    const p = PARTS.findIndex(q => q.kind === 'engine') + 1 + k, s = Math.sign(n.x), x0 = s * (sideAt(n.z) - 6), L = Math.abs(n.x - x0), ring = far ? 7 : 18, T = [[-NAC.l, 0.55], [-NAC.l + 3, 0.86], [-NAC.l + 9, 1], [NAC.l - 12, 1], [NAC.l - 3, 0.72], [NAC.l, 0.42]], P = new Piece();
    for (let j = 1; j < T.length; j++) for (let i = 0; i < ring; i++) { const q = (j, i) => { const a = i / ring * Math.PI * 2, r = T[j][1] * NAC.r; return [n.x + Math.cos(a) * r, n.y + Math.sin(a) * r, n.z + T[j][0]]; }; P.quad(q(j - 1, i), q(j, i), q(j, i + 1), q(j - 1, i + 1), j === 1 ? METAL : IRON); } put(P, p); put(block(n.x, n.y - NAC.r * 0.5, n.z - NAC.l + 0.2, NAC.r * 0.9, NAC.r, 0.6, DARK, 0.9), p, 0);
    for (const [dy, dz, w] of [[3, 0, 5], [-2.2, -7, 1.6], [-2.2, 7, 1.6]]) put(block((n.x + x0) / 2, n.y + dy - 1, n.z + dz, L, dy > 0 ? 3.2 : 1.6, w, dy > 0 ? IRON : PALE, 1), p);          // (a wide arm, two struts under it)
    if (far) return; const walk = []; for (const u of [0.1, 0.9]) walk.push([x0 + (n.x - x0) * u, n.y + 5.2, n.z - 2.2]); rail(out, walk, PALE, 1.15 * MAN, 2.4 * MAN); for (let u = 0.12; u < 0.95; u += 0.2) put(block(x0 + (n.x - x0) * u, n.y + 1.9, n.z, 0.8, -0.6, 0.8, ICE), p, 2.6);
    for (const e of [-1, 1]) put(block(n.x + e * (NAC.r - 0.2), n.y - 2, n.z, 0.8, 4, 16, PALE, 0.8), p); door(out, n.x - s * (NAC.r - 0.1), n.y - 1, n.z + 4, -s, MAN); ladder(out, n.x, n.y + NAC.r - 0.4, n.y + NAC.r + 5, n.z + 3, 0, MAN);
  });
  yield;
  // the crest along her back, spire after spire, growing toward the tail; platforms for the guns and the lookout up there
  if (!far) for (let i = 2; i < RIBS - 1; i++) { const z = RIB[i], y = topAt(z), h = 6 + 20 * (i / RIBS) ** 1.6; if (PARTS.some(p => p.up === 1 && p.kind !== 'core' && Math.abs(p.at[2] - z) < 13)) continue; put(block(0, y - 2, z, 2.2, h * 0.6, 5, IRON, 0.5)); spire(out, 0, y + h * 0.4, z + 1, h, 0, 1.3); }
  for (const p of PARTS) if (p.up === 1 && p.kind !== 'core') { const [x, y, z] = p.at, foot = topAt(z) - 4; put(block(x, foot, z, 20, y - 1.8 - foot - (p.kind === 'radar' ? 5 : 0), 24, IRON, 0.72, INK)); if (!far) { const t = y - 1.8 - (p.kind === 'radar' ? 5 : 0), w = 7.1, l = 8.5; rail(out, [[-w, t, z - l], [w, t, z - l], [w, t, z + l], [-w, t, z + l], [-w, t, z - l]], PALE, 1.15 * MAN, 2.2 * MAN); if (p.kind === 'radar') put(block(0, t, z, 1.6, 5, 1.6, STEEL, 0.7)); ladder(out, 9.2, foot + 1, t, z, 1, MAN); } }
  // the fins: a tall one above, two wide ones a little raised, one below
  for (const [cant, root, st, both] of [[90, [0, 30], [[0, 176, 300, 5], [34, 216, 304, 3.4], [66, 252, 306, 2.0], [80, 274, 304, 1.0]], 0], [12, [16, 14], [[0, 178, 298, 5], [38, 220, 302, 3.4], [74, 260, 304, 1.6]], 1], [-90, [0, 6], [[0, 206, 296, 4], [22, 236, 300, 2.6], [36, 262, 300, 1.2]], 0]]) for (const mx of both ? [1, -1] : [1]) fin(out, root, cant, st, mx, far);
  yield;
  // hundreds of small cold lamps in rows along her sides, one at every seam, and the launchers' boxes
  if (!far) { const P = new Piece(); for (const a of [0.52, 0.20, -0.16, -0.50]) for (const s of [1, -1]) for (let z = -276; z < 262; z += 11) { const t = s > 0 ? a : Math.PI - a, [x, y] = on(z, t, 1.004), [x2, y2] = on(z + 0.9, t, 1.004), u = [x, y + 0.42, z], v = [x2, y2 + 0.42, z + 0.9], q = [u, v, [x2, y2 - 0.42, z + 0.9], [x, y - 0.42, z]]; P.quad(...(s > 0 ? q : q.reverse()), ICE); } put(P, 0, 3.4); }
  else for (const s of [1, -1]) for (const a of [0.2, -0.3]) for (let z = -260; z < 240; z += 125) { const t = s > 0 ? a : Math.PI - a, A = on(z, t, 1.01), B = on(z + 110, t, 1.01), P = new Piece(), q = [[A[0], A[1] + 0.6, A[2]], [B[0], B[1] + 0.6, B[2]], [B[0], B[1] - 0.6, B[2]], [A[0], A[1] - 0.6, A[2]]]; P.quad(...(s > 0 ? q : q.reverse()), ICE); put(P, 0, 0.8); }
  for (const p of PARTS) if (p.kind === 'launcher') { const [x, y, z] = p.at, s = Math.sign(x); put(block(x, y - 3, z, 7, 6, 18, STEEL, 0.94, IRON), p.tag); if (!far) for (let i = 0; i < 4; i++) for (const h of [-1.6, 1.4]) put(block(x + s * 3.2, y + h - 1, z + (i - 1.5) * 4.2, 1.2, 2, 2.6, i % 2 ? DARK : [0.34, 0.09, 0.04], 1), p.tag); }
  // her heart: what the skin has hidden: a great furnace of gas between two bulkheads, its ribs in front of it
  const H = HEART; put(drum(H[0], H[1] - 24, H[2], 21, 26, 22, FIRE, far ? 8 : 20, FIRE), CORE + 1, 2.6); put(drum(H[0], H[1] - 2, H[2], 26, 17, 26, FIRE, far ? 8 : 20, FIRE), CORE + 1, 2.0); if (!far) for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; put(block(Math.cos(a) * 28, H[1] - 30, H[2] + Math.sin(a) * 28, 2, 60, 2, DARK, 0.9), CORE + 1); } for (const s of [1, -1]) put(block(0, -40, H[2] + s * (WOUND[0] + 6), 92, 82, 2, BONE, 0.9));
  return merge(out);
}
export function buildAirship(far = false) { const S = airshipSteps(far); let r; do r = S.next(); while (!r.done); return r.value; }

// what stands when the skin is gone: every rib a ring, twelve long stringers, a cross of wires in each fourth frame
export function buildBones() {
  const out = [], P = new Piece(), n = 20, t = 0.95;
  const bar = (a, b, w, col = BONE) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = Math.abs(d[2]) / l > 0.7 ? [0, 1, 0] : [0, 0, 1], v = [(d[1] * u[2] - d[2] * u[1]) / l * w, (d[2] * u[0] - d[0] * u[2]) / l * w, (d[0] * u[1] - d[1] * u[0]) / l * w], q = u.map(k => k * w); const c = (p, i, j) => [p[0] + v[0] * i + q[0] * j, p[1] + v[1] * i + q[1] * j, p[2] + v[2] * i + q[2] * j]; for (const [i, j, k, m] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) P.quad(c(a, i, j), c(b, i, j), c(b, k, m), c(a, k, m), col); };
  for (let i = 0; i < RIBS; i++) for (let k = 0; k < n; k++) bar(on(RIB[i], k / n * Math.PI * 2, 0.985), on(RIB[i], (k + 1) / n * Math.PI * 2, 0.985), i % 4 === 0 ? t * 1.5 : t);
  for (let k = 0; k < 14; k++) { const a = (k + 0.5) / 14 * Math.PI * 2; for (let i = 1; i < RIBS; i++) bar(on(RIB[i - 1], a, 0.975), on(RIB[i], a, 0.975), 0.6); }
  for (let i = 0; i < RIBS; i += 4) for (let k = 0; k < 6; k++) bar(on(RIB[i], k / 6 * Math.PI, 0.97), on(RIB[i], k / 6 * Math.PI + Math.PI, 0.97), 0.28);
  out.push(tag(P, 0, HOT)); return merge(out);
}
// one propeller: four broad blades on a hub, turned round its own Z
export function buildProp() {
  const P = new Piece(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (r, w, z) => [c * r - s * w, s * r + c * w, z], R = [[2, 1.3, 1.5], [9, 2.7, 1.1], [18, 2.9, 0.6], [PROP, 1.2, 0.2]]; for (let i = 1; i < R.length; i++) { const [r0, w0, z0] = R[i - 1], [r1, w1, z1] = R[i], q = [at(r0, -w0, z0), at(r1, -w1, z1), at(r1, w1, -z1), at(r0, w0, -z0)]; P.quad(...q, IRON); P.quad(...q.reverse(), INK); } }
  const g = merge([tag(P), tag(block(0, -2.2, 0, 4.4, 4.4, 5, STEEL, 0.9))]); g.deleteAttribute('aTag'); return g;
}
