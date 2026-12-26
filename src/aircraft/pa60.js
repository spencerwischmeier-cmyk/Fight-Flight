// The PA-60 Nettle: a low attacker pushed by two rings of curved blades (round 15).
// An invented design, laid out so that no real aircraft comes to mind (docs/AIRCRAFT.md is the contract): a slab-sided
// armoured body whose back end sweeps up to carry two drums of scimitar blades, eight and six, turning against each other;
// a thick cranked wing set in the middle, straight out to a pod a side that holds a main wheel, its outer panels turned up
// five degrees; from each pod a boom runs back past the blades and carries a fin above and a short one below, so that nothing
// on the ground can be struck by them; a small foreplane each side of the nose; two round ears on the shoulders for the
// turbine's air, and two flat slots in the flanks, ahead of the blades, where it leaves. A six-barrelled gun under the chin,
// right of the middle line, and eight stations under the wing.
//   the blades, the drums and the tail cone are in pa60-blades.js, the slots and the armour in pa60-parts.js
import * as THREE from 'three';
import * as K from '../airframe-kit.js';
import * as F from './foes-kit.js';
import { scoop, vents, aerial } from './vents.js';
import { tipped, tipSpans } from './tips.js';
import { flatScreen, pane } from './panes.js';
import { rings, tailCone, HUB } from './pa60-blades.js';
import { sideSlot, armour, gunPack, eyeBall, collar } from './pa60-parts.js';

const { DEG, lerp } = K;

// ---- the body: flat sides, a level belly, and a back end that rises and rounds off to the drums
const KEYS = [
  // z      w     yt     yb     yc     a    b
  [-7.04, 0.03, -0.31, -0.36, -0.34, 2.0, 0.6],
  [-7.0, 0.13, -0.22, -0.44, -0.34, 2.0, 0.55],
  [-6.84, 0.27, -0.11, -0.57, -0.33, 2.3, 0.5],
  [-6.3, 0.49, 0.12, -0.75, -0.30, 2.9, 0.42],
  [-5.4, 0.67, 0.41, -0.88, -0.24, 3.6, 0.36],
  [-4.3, 0.79, 0.62, -0.94, -0.18, 4.2, 0.32],
  [-2.8, 0.88, 0.78, -0.96, -0.12, 4.6, 0.3],
  [-1.2, 0.96, 0.93, -0.95, -0.06, 4.6, 0.3],
  [0.6, 0.99, 1.06, -0.86, 0.04, 4.4, 0.3],
  [2.0, 0.92, 1.11, -0.62, 0.18, 3.8, 0.33],
  [3.2, 0.76, 1.09, -0.30, 0.35, 2.9, 0.4],
  [4.05, 0.61, 1.06, -0.08, 0.48, 2.2, 0.47],
  [4.46, 0.53, 1.03, -0.03, HUB.y, 2.0, 0.5],
];
const BELLY = [3.8, 0.33];          // how square the underside is (makeBody)
const NOSE_Z = -7.04, TAIL_Z = 4.46;
const BODY = K.makeBody(KEYS, (z, x, xh) => 0.23 * F.ramp(-1.15, 0.7, z) * (1 - F.ramp(1.9, 4.2, z)) * F.gauss(x / 0.37) * (1 - Math.pow(xh, 5)), BELLY);          // (a broad back that fills the valley between the two intakes' trunks: they lay on it like two pipes)
const CAN = flatScreen(K.hood({ topY: BODY.topY, z0: -5.62, z1: -1.15, crown: [-3.86, 1.31], wide: [-4.2, 0.47], end: [-2.86, 1.16, 0.4], lean: 16, bend: 0.8, blunt: 0.95, tail: 0.34 }), { bowZ: -4.56, zF: -5.3, low: 0.2, high: 0.2 });
const EYE = [0, 0.97, -4.1], HEAD = [0, 0.99, -3.76];

// ---- the wing: thick, straight as far as the pods, then tapered and turned up
const POD_X = 2.38, TIP_X = 6.5, WY = -0.08, UP = Math.tan(5 * DEG), wy = x => WY + Math.max(0, x - POD_X) * UP;
const wingAt = s => tipped(F.sections(s, [[0.5, -1.1, 2.44, WY, 0.135], [POD_X, -0.78, 2.4, WY, 0.135], [TIP_X, 1.3, 2.46, wy(TIP_X), 0.095]]), TIP_X, { run: 0.55, lead: 0.62, trail: 0.1 });          // (round 16: swept 27 degrees ahead of a nearly straight trailing edge; as a plank it looked slow)
const FLAP_IN = { a: 1.14, b: 1.98, frac: () => 0.7 }, FLAP_OUT = { a: 2.8, b: 4.3, frac: () => 0.7 }, AILERON = { a: 4.42, b: 6.02, frac: () => 0.68 };
const POD = s => ({ x: s * POD_X, y: -0.16, rx: 0.32, ry: 0.43, stations: [[-2.12, 0.04], [-2.06, 0.2], [-1.78, 0.47], [-1.1, 0.82], [0.1, 1], [1.7, 0.98], [2.8, 0.78], [3.9, 0.56], [5.4, 0.46], [6.2, 0.36], [6.56, 0.2], [6.64, 0.04]] });
const FIN_Y = -0.1, CANT = 5 * DEG, FIN_TOP = 2.3;
const finAt = s => tipped(F.finSections(s, [POD_X, FIN_Y], CANT, [[-0.2, 3.9, 6.26, 0.075], [0, 4.1, 6.3, 0.075], [FIN_TOP, 5.52, 6.66, 0.062]]), FIN_TOP, { run: 0.36, lead: 0.36, trail: 0.1 });
const RUDDER = { a: 0.42, b: 1.9, frac: () => 0.66 };
const keelAt = s => tipped(F.finSections(s, [POD_X, FIN_Y - 0.08], 176 * DEG, [[-0.1, 4.75, 6.25, 0.07], [0.72, 5.45, 6.3, 0.06]]), 0.72, { run: 0.2, lead: 0.2, trail: 0.05 });
// ---- the foreplanes, turning whole
const FORE = [0.95, -0.13, -5.05], foreAt = s => tipped(F.sections(s, [[0.55, -5.6, -4.5, -0.13, 0.075], [2.12, -4.82, -4.3, -0.06, 0.07]]), 2.12, { run: 0.22, lead: 0.24, trail: 0.05 });
const EAR = { c: [0.64, 0.92], half: [0.35, 0.34], lip: -1.55 };
const RAILS = [1.56, 3.22, 4.3, 5.4];

// The paint sheet is a picture taken from above, and on a slab side all of its height is one line of that picture: streaks. So the outer three
// tenths of the body's width on the sheet are laid out over the side and the corner it turns to, by the way there from the body's own edge.
// (Not where the body narrows to the nose and the tail: the lines the painter runs along its edge came out in steps there.)
function flank(g) {
  const P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = BODY.sec(z), k = f.w * (1 - 0.3 * F.ramp(-5.7, -4.7, z) * (1 - F.ramp(2.2, 3.2, z))), a = Math.abs(x); if (a <= k || k > 0.99 * f.w) continue;
    const up = y >= f.yc, e = (up ? BODY.topY : BODY.bottomY)(z, k), t = Math.min(1, (f.w - a + Math.abs(y - f.yc)) / (f.w - k + Math.abs(e - f.yc) || 1)), [u, v] = (up ? F.uvTop : F.uvBottom)(Math.sign(x) * (f.w - (f.w - k) * t), z);
    U.setXY(i, u, v);
  }
}

// Where a trunk goes down into the back its light becomes the back's own over the last hand's breadth, so no crease is seen where the two skins meet.
function melt(g) {
  const P = g.attributes.position, N = g.attributes.normal, e = 0.02, v = new THREE.Vector3(), own = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k0 = F.ramp(-0.4, 0.6, z), w = BODY.fus(z).w * 0.96; if (!k0) continue;
    const q = Math.min(w, Math.abs(x)), sx = Math.sign(x), top = BODY.topY(z, q), k = k0 * (1 - F.ramp(0.03, 0.24, Math.hypot(Math.max(0, y - top), Math.max(0, Math.abs(x) - w)))); if (!k) continue;
    v.set(-sx * (BODY.topY(z, q) - BODY.topY(z, q - e)) / e, 1, -(BODY.topY(z + e, q) - BODY.topY(z - e, q)) / (2 * e)).normalize(); own.fromBufferAttribute(N, i).lerp(v, k).normalize(); N.setXYZ(i, own.x, own.y, own.z);
  }
}

export function* steps({ far = false } = {}) {
  const fine = !far && !K.GRADE.plain;
  const skin = K.fuselage(BODY, { rings: far ? 10 : 36, cols: far ? 9 : 21, capCols: far ? 9 : 29, bias: 1.1, uvTop: F.uvTop, uvBottom: F.uvBottom });
  if (fine) skin.forEach(flank);
  yield;
  const dark = [], noz = [], lights = [], metal = [], out = { hinges: {}, drives: {}, materials: {} };
  // a flap that slides back as it goes down: its hinge lies under the wing, where the end of the track is
  const fowler = (name, p) => { const d = [0, -0.26, 0.04]; p.moving.translate(-d[0], -d[1], -d[2]); F.mover(out, name, p.moving, p.hinge.origin.clone().add(new THREE.Vector3(...d)), p.hinge.axis, { flap: 34 * DEG, max: 36 * DEG }); };

  for (const s of [1, -1]) {
    yield;
    const side = s > 0 ? 'R' : 'L', at = wingAt(s), pod = POD(s), podIs = K.podBody(pod);
    const inner = F.wingPanel({ sign: s, at, far, k: 12, spans: [0.5, POD_X], cut: FLAP_IN });
    const mid = F.wingPanel({ sign: s, at, far, k: 12, spans: [POD_X, 4.36], cut: FLAP_OUT });
    const outer = F.wingPanel({ sign: s, at, far, k: 12, spans: [4.36, ...tipSpans(TIP_X, 0.4)], cut: AILERON, wicks: 3 });
    skin.push(...inner.fixed, ...mid.fixed, ...outer.fixed);
    if (outer.moving) {
      dark.push(...inner.dark, ...mid.dark, ...outer.dark);
      fowler('flapIn' + side, inner); fowler('flapOut' + side, mid);
      F.mover(out, 'aileron' + side, outer.moving, outer.hinge.origin, outer.hinge.axis, { roll: -s * 20 * DEG, flap: 9 * DEG, max: 28 * DEG });
    }
    yield;
    skin.push(K.pod({ ...pod, stations: far ? pod.stations.filter((_, i) => [0, 3, 5, 8, 11].includes(i)) : pod.stations, n: far ? 5 : 12, uvTop: F.uvTop, uvBottom: F.uvBottom }));
    if (!far) {
      skin.push(...K.fillet({ body: BODY, at: K.rooted(at, 0.9, 1.5, 0.7), normal: [0, 1, 0], from: 0.5, r: 0.26, out: 0.3, to: FLAP_IN.a - 0.02, K: 11, M: 3, uvUp: F.up, uvDown: F.down }), ...K.rootBlade({ at, x0: 0.9, x1: 1.5, ahead: 0.7, uvUp: F.up, uvDown: F.down }));
      skin.push(...K.fillet({ body: podIs, at, normal: [0, 1, 0], from: POD_X, r: 0.12, out: 0.18, to: FLAP_OUT.a - 0.02, K: 10, M: 2, uvUp: F.up, uvDown: F.down }));
      if (fine) skin.push(...K.tracks({ sign: s, at, xs: [1.3, 1.82, 3.0, 4.1], hinge: () => 0.8, long: 1.15, rx: 0.05, ry: 0.13, uv: F.uvBottom }));
    }
    yield;
    const fin = F.fin({ sign: s, at: finAt(s), far, spans: [far ? -0.2 : 0.02, 0.3, ...tipSpans(FIN_TOP, 0.34)], cut: RUDDER, wicks: 2 });
    skin.push(...fin.fixed);
    if (fin.moving) { dark.push(...fin.dark); F.mover(out, 'rudder' + side, fin.moving, fin.hinge.origin, fin.hinge.axis, { yaw: 20 * DEG, brake: s * 26 * DEG, max: 32 * DEG }); }
    const keel = K.flyingSurface({ at: keelAt(s), far, K: far ? 2 : 8, normal: keelAt(s).normal, spans: far ? [0, 0.72] : [0, ...tipSpans(0.72, 0.2)], uvUp: F.down, uvDown: F.down });
    skin.push(...keel.fixed);
    if (!far) skin.push(...K.fillet({ body: podIs, at: finAt(s), normal: finAt(s).normal, from: 0.02, r: 0.08, out: 0.16, to: RUDDER.a - 0.02, K: 9, M: 2, uvUp: F.up, uvDown: F.up }));
    // the foreplane: its front edge comes up to raise the nose
    F.mover(out, 'foreplane' + side, F.allMoving({ at: foreAt(s), spans: far ? [0.62, 2.12] : [0.8, 1.9, 2.04, 2.1, 2.12], pivot: [s * FORE[0], FORE[1], FORE[2]], far }), [s * FORE[0], FORE[1], FORE[2]], [1, 0, 0], { pitch: 16 * DEG, flap: 5 * DEG, max: 24 * DEG });

    // an ear on each shoulder: a round mouth stood off the body, its trunk sinking into the back
    yield;
    const ear = K.intake({
      join: far ? null : { body: BODY, inner: 214, r: 0.2 }, sign: s, centre: EAR.c, half: EAR.half, square: 0.86, lean: 0, rakeFrom: [EAR.c[0], EAR.c[1] + EAR.half[1]], rake: [0.12, 0.22], uv: F.uvTop, n: far ? 8 : 20, probe: far ? 0 : 5,
      outer: far ? [[3.2, 0.03, 0], [1.2, 0.95, 0], [EAR.lip, 0.98, 1]] : [[3.1, 0.12, 0], [2.4, 0.46, 0], [1.4, 0.77, 0], [0.2, 0.98, 0], [-0.9, 1.05, 0.5], [-1.42, 1.01, 1], [-1.53, 0.975, 1], [EAR.lip - 0.01, 0.93, 1], [-1.52, 0.885, 1], [-1.3, 0.86, 0.9]],
      duct: far ? [[EAR.lip + 0.02, 0.93, 1], [EAR.lip + 0.1, 0.03, 1]] : [[-1.3, 0.86, 0.9], [-0.8, 0.82, 0.5], [-0.2, 0.7, 0.2], [0.2, 0.55, 0], [0.3, 0.03, 0]],
    });
    // (going back, the trunk leans in and down until the back has swallowed it: run on straight it came out through the shoulder in a thin dart)
    { const P = ear.skin.attributes.position; for (let i = 0; i < P.count; i++) { const k = F.ramp(0.3, 3.0, P.getZ(i)); if (k > 0) { P.setX(i, P.getX(i) - s * 0.34 * k); P.setY(i, P.getY(i) - 0.2 * k); } } ear.skin.computeVertexNormals(); if (!far) melt(ear.skin); }
    skin.push(ear.skin); dark.push(ear.inside);
    yield;
    if (far) continue;
    const slot = sideSlot({ body: BODY, sign: s }); skin.push(...slot.skin, ...slot.lip); dark.push(...slot.dark);
    const sp = K.splitter({ body: BODY, lip: EAR.lip, sign: s, centre: EAR.c, half: EAR.half, rakeFrom: [EAR.c[0], EAR.c[1] + EAR.half[1]], rake: [0.12, 0.22], uv: F.uvTop, gap: 0.05, ahead: 0.12 }); skin.push(...sp.skin); dark.push(...sp.dark);
    for (const x of RAILS) { const st = at(x), y = st.le[1] - st.t * 0.42, z = st.le[2]; skin.push(...K.pylon({ x: s * x, y: y + 0.05, z0: z + 0.35, z1: Math.min(z + 1.6, st.te[2] - 0.12), drop: 0.32, thick: 0.08, rail: 0, uv: F.uvBottom }), ...K.launcher({ x: s * x, y: y - 0.27, w: 0.056, h: 0.066, z0: z + 0.02, z1: Math.min(z + 1.75, st.te[2] + 0.04), n: 8, uv: F.uvBottom })); }
    yield;
    if (fine) { const a = armour({ body: BODY, sign: s, belly: BELLY }); skin.push(...a.skin); dark.push(...a.dark); }
    lights.push(F.bodyStrip(BODY, s, -6.2, -5.75, 0.45, 0.72), F.finStrip(finAt(s), 1.55, 1.63, 1));
    if (fine) {
      const sc = scoop({ x: s * POD_X, z: 2.9, long: 0.6, wide: 0.09, high: 0.1, skinY: podIs.topY, uv: F.uvTop }); skin.push(...sc.skin); dark.push(...sc.dark);          // cooling air for the wheel's brakes
      dark.push(...vents({ x0: s * 0.2, x1: s * 0.44, z: 3.72, n: 4, gap: 0.09, rake: 0.05, skinY: BODY.topY }));
    }
  }

  // the dive brake: one broad plate on the back, ahead of the blades, opening forward edge down
  yield;
  if (!far) {
    const b = K.airbrake({ x0: -0.3, x1: 0.3, z0: 1.7, z1: 2.75, skinY: BODY.topY, up: 1, uv: F.uvTop });
    F.mover(out, 'brake', b.moving, b.hinge.origin, b.hinge.axis, { brake: 52 * DEG, max: 56 * DEG }); if (fine) dark.push(b.well);
    skin.push(...collar({ z: TAIL_Z }));
  }
  yield;
  // ---- the rings: blades and drums, each ring turning its own way (`turn`: radians)
  const R = yield* rings({ far }), at0 = (g, z) => g.translate(0, HUB.y, z);
  skin.push(...R.still);
  if (!far) for (const [n, dir] of [['A', 1], ['B', -1]]) {
    F.mover(out, 'ring' + n, R['blades' + n], [0, HUB.y, HUB[n]], [0, 0, 1], { turn: dir, material: 'blade' });
    if (fine) { out['blur' + n] = at0(R['blur' + n], HUB[n] + 0.05); out.materials['blur' + n] = 'blur'; }          // (the see-through disc that stands in for the blades once they go too fast to be seen)
  }
  yield;
  const tail = tailCone({ far }); skin.push(...tail.skin); noz.push(...tail.shell); dark.push(...tail.dark);

  yield;
  const can = pane({ hood: CAN, bow: 0.06, hoop: 0.044, post: 0.034, thrift: true, uvSkin: F.uvTop, far });
  yield;
  const c = far ? null : K.crew({ head: HEAD, hood: CAN });
  if (!far) {
    skin.push(can.fairing);
    if (fine) { const e = eyeBall({ body: BODY }); skin.push(...e.skin); dark.push(...e.dark); }
    const g = gunPack({ body: BODY }); skin.push(...g.skin); dark.push(...g.dark);
    dark.push(...K.probes(BODY, [-6.45, -6.2]), K.pitot([-5.7, wy(5.7), 0.92], 0.8), aerial('mast', 0.9, BODY.topY), K.blade(0, BODY.bottomY(-1.6, 0), -1.6, -1), K.blade(0, BODY.bottomY(0.9, 0), 0.9, -1));
    out.frame = can.frame; out.seat = K.merge([c.seat, ...can.struts]); out.lights = K.merge(lights);
  }
  yield;
  Object.assign(out, { skin: K.merge(skin), dark: K.merge(dark), canopy: can.glass, pilot: c?.pilot, nozzles: K.merge(noz), bores: tail.bore, discs: [tail.disc] });

  const rail = x => { const st = wingAt(1)(x); return [x, st.le[1] - st.t * 0.42 - 0.335, st.le[2] + 0.9]; };
  out.anchors = {
    eye: EYE, head: HEAD, flames: [[0, HUB.y, tail.exit - 0.05]], flameWide: 0.12, flameless: true,          // (nothing burns behind a propfan)
    slots: [1, -1].map(s => [s * 0.86, 0.46, 3.82, s]),                                                     // where the hot air leaves, and to which side
    wingtipR: [TIP_X - 0.02, wy(TIP_X), 2.2], wingtipL: [-TIP_X + 0.02, wy(TIP_X), 2.2],
    lights: { right: [TIP_X, wy(TIP_X), 1.95], left: [-TIP_X, wy(TIP_X), 1.95], tail: [POD_X, POD(1).y, 6.62], beacon: [0, BODY.topY(-0.4, 0) + 0.04, -0.4] },
    gun: [0.25, -0.86, -6.95],
    rails: RAILS.flatMap(x => { const r = rail(x); return [r, [-r[0], r[1], r[2]]]; }),
    mist: [{ wing: [[0.95, -1.04], [POD_X, -0.78], [TIP_X, 1.6], [TIP_X, 2.44], [POD_X, 2.4], [0.95, 2.43]], y: WY - 0.1, rise: 0.07 }],          // (a hard pull's mist, one sheet that lies along the wing: it stood as high as the turned-up tips all the way in)
  };
  const WING = [[0.95, -1.04], [TIP_X - 0.1, 1.25], [TIP_X - 0.1, 2.46], [POD_X, 2.4], [0.95, 2.43]], TAIL = [[4.15, 0], [5.4, 2.1], [6.62, 2.1], [6.33, 0]];
  const H = (a, b, f) => [a, b].map(x => { const st = wingAt(1)(x); return [x, lerp(st.le[2], st.te[2], f)]; });
  out.paint = {
    fus: BODY.fus, NOSE_Z, TAIL_Z, WING, wingFull: [[0.3, -1.12], ...WING, [0.3, 2.44]],
    STAB: [[0.72, -5.52], [2.1, -4.82], [2.1, -4.3], [0.72, -4.48]], stabHinge: [[0.8, FORE[2]], [2.05, FORE[2] + 0.42]],
    TAIL, tailFull: [[3.95, -0.2], ...TAIL, [6.3, -0.2]], finMark: { x: 5.4, y: 1.05, sx: 5.2, sy: 0.5, rx: 5.75, ry: 1.82 },
    // (what the painter lays over the coat: armour, heat-tinted metal round the slots and what they blow over it, the walkway beside the cockpit, the gun's soot)
    finish: 'armoured', zones: [
      { kind: 'titanium', on: 'both', pts: [[0.44, 3.2], [1.0, 3.2], [1.0, 4.46], [0.44, 4.46]], from: [0.72, 3.8] },
      { kind: 'soot', on: 'both', pts: [[0.4, 3.6], [1.0, 3.6], [1.0, 4.46], [0.4, 4.46]], from: [0.72, 3.75] },
      { kind: 'soot', on: 'bottom', mirror: false, pts: [[0.02, -6.7], [0.5, -6.7], [0.62, -4.9], [-0.04, -4.9]], from: [0.25, -6.7] },
      // (the drums, unrolled behind the body: a sheet of steel each; the front lap of the tail cone, and what the bearings weep back over the rest of it)
      { kind: 'steel', on: 'both', mirror: false, pts: [[-0.86, 4.5], [0.86, 4.5], [0.86, 5.435], [-0.86, 5.435]] }, { kind: 'steel', on: 'both', mirror: false, pts: [[-0.86, 5.435], [0.86, 5.435], [0.86, 6.325], [-0.86, 6.325]] },
      { kind: 'titanium', on: 'both', mirror: false, pts: [[-0.86, 6.325], [0.86, 6.325], [0.86, 6.561], [-0.86, 6.561]], from: [0, 5.6] },
      { kind: 'soot', on: 'both', mirror: false, pts: [[-0.86, 6.3], [0.86, 6.3], [0.86, 7.12], [-0.86, 7.12]], from: [0, 6.36] },
      { kind: 'walk', on: 'top', pts: [[1.12, -0.35], [1.95, -0.3], [1.95, 1.2], [1.12, 1.2]] },
    ],
    soot: [[0.66, 3.5], [-0.66, 3.5]], mark: { x: 4.55, z: 1.02, tx: 4.55, tz: 1.1 }, well: CAN.well(-4.98, -3.1, 0.02, 8),
    more: [
      { pts: H(FLAP_IN.a, FLAP_IN.b, 0.7), mirror: true }, { pts: H(FLAP_OUT.a, FLAP_OUT.b, 0.7), mirror: true }, { pts: H(AILERON.a, AILERON.b, 0.68), mirror: true },
      { pts: [[POD_X - 0.27, -1.6], [POD_X + 0.27, -1.6], [POD_X + 0.28, 1.7], [POD_X + 0.16, 3.9], [POD_X + 0.12, 6.2], [POD_X - 0.12, 6.2], [POD_X - 0.16, 3.9], [POD_X - 0.28, 1.7]], closed: true, mirror: true },
      { pts: [[-0.3, 1.7], [0.3, 1.7], [0.3, 2.75], [-0.3, 2.75]], closed: true },
      { pts: [[0.5, -1.02], [0.79, -1.02], [0.79, -0.52], [0.5, -0.52]], closed: true, mirror: true }, { pts: [[0.51, -0.77], [0.78, -0.77]], mirror: true },          // (the doors on top of each trunk that let more air in while it stands)
      { pts: [[0.3, EAR.lip], [0.95, EAR.lip], [0.94, 0.2], [0.74, 1.62], [0.4, 0.5]], closed: true, mirror: true },
      { pts: [[3.0, 0.2], [6.2, 1.62]], mirror: true },
    ],
  };
  return out;
}
// (in one go, or a piece at a time while the game runs: src/aircraft/index.js, stages)
export const build = K.whole(steps);
