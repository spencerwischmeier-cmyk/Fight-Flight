// The undercarriage of every flyable aircraft: legs, wheels and doors that come down on the input `gear`
// (docs/AIRCRAFT.md, "Undercarriage"). The JETS bot's. The makers are in the kit (gearLeg, wheel, gearDoor, stow);
// this file is nine sets of measurements and the code that stands each aircraft on them:
//   - the belly is measured from the aircraft's own skin, so every leg starts at the skin wherever it is put;
//   - the ground is one height for all three legs (the aircraft stands level), never nearer than 0.3 m to anything
//     that hangs under the aircraft: fins, pipes, the belly, a missile under each rail;
//   - legs and tyres are built standing down and stowed 88 degrees about their hinge, so `gear: 1` brings them down;
//   - each bay has two doors cut to the skin that swing open beside the leg.
import * as K from '../airframe-kit.js';

const DEG = K.DEG, FOLD = 88 * DEG, CLEAR = 0.3;
const STORE = 0.55;          // a missile hangs 0.35 m under its rail and its fins reach 0.2 m lower still

// sit:  how far the aircraft's own zero line stands above the ground (raised if anything would come within CLEAR)
// nose: the leg on the middle line at z. main: the right leg (the left mirrors it): its wheels at x, hinged at
//       `from` (left out: straight above the leg). r, w: the tyre. wheels: 1 or 2. fork: one wheel in a fork.
// fold: 'fwd' or 'aft' (about a hinge across the aircraft), 'in' (toward the middle line).
// seg:  how many sides its wheels have (22; fewer on the ST-44, whose six wheels would break the triangle limit).
const SETS = {
  // the first jet: twin nose wheels under the cockpit, mains on the body's shoulders under the wing roots
  sf26: { sit: 1.9, nose: { z: -5.6, r: 0.27, w: 0.17, wheels: 2 }, main: { x: 1.95, from: 1.55, z: 1.9, r: 0.39, w: 0.25 } },
  // the tailless delta: a light fork at the nose, mains in the wing roots inside the inner pylons
  dl9: { sit: 1.52, nose: { z: -4.8, r: 0.24, w: 0.16, fork: true }, main: { x: 1.36, z: 2.3, r: 0.33, w: 0.2 } },
  // the heavy two-seater: two wheels a leg all round, the mains under the low wing beside the weapons pack
  st44: { sit: 1.9, seg: 14, nose: { z: -5.6, r: 0.28, w: 0.18, wheels: 2, tube: 0.08 }, main: { x: 1.75, z: 1.7, r: 0.36, w: 0.24, wheels: 2, tube: 0.085 } },
  // the early jet: its wing is too high to carry a leg, so the mains splay out from the body, close together
  cj3: { sit: 1.62, nose: { z: -4.6, r: 0.24, w: 0.16, fork: true }, main: { x: 1.08, from: 0.62, z: 1.3, r: 0.31, w: 0.19 } },
  // the twin-boom: a fork under each boom, folding back into it, and a small nose wheel under the pod
  tb12: { sit: 1.35, nose: { z: -3.7, r: 0.21, w: 0.14, fork: true, tube: 0.06 }, main: { x: 2.0, z: 1.0, r: 0.29, w: 0.18, fork: true, fold: 'aft', tube: 0.065 } },
  // the attack jet: short thick legs from the body's lower corners, fat tyres set wide
  aj8: { sit: 1.62, nose: { z: -4.7, r: 0.27, w: 0.2, fork: true, tube: 0.085 }, main: { x: 1.45, from: 0.8, z: 1.6, r: 0.37, w: 0.27, tube: 0.09 } },
  // the swing-wing: mains from the body under the fixed gloves (nothing hangs on a wing that moves), splayed out
  vg31: { sit: 2.1, nose: { z: -5.6, r: 0.27, w: 0.17, wheels: 2 }, main: { x: 1.95, from: 1.4, z: 1.8, r: 0.4, w: 0.27, tube: 0.085 } },
  // the forward-swept jet: nose leg ahead of the chin intake, mains from the body's shoulders
  fs17: { sit: 1.85, nose: { z: -4.8, r: 0.25, w: 0.16, wheels: 2 }, main: { x: 1.8, from: 1.3, z: 2.2, r: 0.37, w: 0.24 } },
  // the flying wing: low on short legs, its mains far apart out in the wing
  bw52: { sit: 1.58, nose: { z: -3.6, r: 0.24, w: 0.16, wheels: 2 }, main: { x: 3.5, z: 1.0, r: 0.36, w: 0.24 } },
};
export const GEAR_SETS = SETS;

// the lowest the skin comes at (x, z): straight down through its triangles (null where there is no skin)
function bellyOf(skin) {
  const P = skin.attributes.position.array, I = skin.index.array;
  return (x, z, or = null) => {
    let lo = null;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2];
      if ((x < ax && x < bx && x < cx) || (x > ax && x > bx && x > cx) || (z < az && z < bz && z < cz) || (z > az && z > bz && z > cz)) continue;
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-10) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      const y = u * P[a + 1] + v * P[b + 1] + w * P[c + 1];
      if (lo === null || y < lo) lo = y;
    }
    return lo ?? or;
  };
}
const yOf = p => (Array.isArray(p) ? p[1] : p?.isVector3 ? p.y : Array.isArray(p?.at) ? p.at[1] : null);

// how low the aircraft hangs with the gear up: its pieces (a mover measured at its hinge) and a missile a rail
export function lowestOf(shape) {
  let low = Infinity;
  const hinges = shape.hinges ?? {}, drives = shape.drives ?? {};
  for (const [name, g] of Object.entries(shape)) {
    if (!g?.isBufferGeometry) continue;
    g.computeBoundingBox();
    let y = g.boundingBox.min.y, n = name, hops = 0;
    while (hinges[n] && hops++ < 5) { y += yOf(hinges[n].origin) ?? 0; n = drives[n]?.parent; }
    low = Math.min(low, y);
  }
  for (const r of shape.anchors?.rails ?? []) { const y = yOf(r); if (y !== null) low = Math.min(low, y - STORE); }
  return low;
}

export function gearFor(id, shape) {
  const S = SETS[id];
  if (!S || !shape?.skin?.isBufferGeometry || !shape.skin.index) return null;
  const skinY = bellyOf(shape.skin), ground = Math.min(-S.sit, lowestOf(shape) - CLEAR);
  const out = { hinges: {}, drives: {}, materials: {}, anchors: { gear: [] } };
  const mover = (name, s, angle, material) => { out[name] = s.moving; out.hinges[name] = s.hinge; out.drives[name] = { gear: angle, max: Math.abs(angle) + 0.01 }; if (material) out.materials[name] = material; };
  // one leg: `sign` is +1 for the right main, -1 for the left, 0 for the nose leg; `tag` ends its pieces' names
  const leg = (name, tag, P, sign) => {
    const side = P.fork ? 0 : (P.wheels ?? 1) === 2 ? 0 : (sign || 1), tube = P.tube ?? 0.07;
    const hx = P.w / 2 + tube * 0.75 + 0.025;                                  // (the kit's gap between a leg and a wheel beside it)
    const wx = sign * P.x || 0, tx = P.from !== undefined ? sign * P.from : wx - (side ? side * hx : 0);
    const skin = skinY(tx, P.z);
    if (skin === null) throw new Error(`${id}: no skin over the ${name} leg`);
    const top = [tx, skin + 0.05, P.z], foot = [wx, ground, P.z + (sign ? 0.04 : -0.1)];      // (a nose leg rakes forward a little)
    const fold = P.fold ?? 'fwd', axis = fold === 'in' ? [0, 0, 1] : [1, 0, 0];
    const turn = fold === 'fwd' ? FOLD : fold === 'aft' ? -FOLD : -sign * FOLD, back = fold === 'aft' ? -1 : 1;
    const bz = P.z + (fold === 'in' ? -0.5 : back * 0.55);                     // the stay goes the other way from the fold
    const jz = P.z - (fold === 'in' ? -0.4 : back * 0.42);                    // the jack pushes from inside the bay, on the side it folds to
    const g = K.gearLeg({ top, foot, r: P.r, w: P.w, wheels: P.wheels ?? 1, side, tube, link: -back, lamp: !sign, seg: S.seg ?? 22,
      brace: [tx, skinY(tx, bz, skin) + 0.04, bz], jack: [tx, skinY(tx, jz, skin) + 0.04, jz] });
    mover(`${name}Leg${tag}`, K.stow([g.leg], top, axis, turn), -turn, 'gear');
    mover(`${name}Tyre${tag}`, K.stow([g.tyre], top, axis, turn), -turn, 'tyre');
    out.anchors.gear.push(...g.contacts);
    // two doors over the bay the leg folds into, each hinged on its outer edge
    const len = Math.min(1.25, skin - ground + 0.05), hw = ((P.wheels ?? 1) === 2 ? P.w + tube * 0.75 + 0.1 : P.w / 2 + 0.1), sk = (x, z) => skinY(x, z, skin);
    const door = (n, box, edge) => { const d = K.gearDoor({ ...box, edge, skinY: sk }); mover(n, d, d.open, null); };
    if (fold === 'in') {
      const x0 = sign > 0 ? tx - len : tx - 0.12, x1 = sign > 0 ? tx + 0.12 : tx + len;
      door(`${name}DoorFront${tag}`, { x0, x1, z0: P.z - hw, z1: P.z, nx: 4, nz: 2 }, 'z0');
      door(`${name}DoorBack${tag}`, { x0, x1, z0: P.z, z1: P.z + hw, nx: 4, nz: 2 }, 'z1');
    } else {
      const z0 = fold === 'fwd' ? P.z - len : P.z - 0.12, z1 = fold === 'fwd' ? P.z + 0.12 : P.z + len;
      // (the nose leg's two are R and L; a main leg's are the one toward the middle line and the one away from it)
      const low = sign ? (sign > 0 ? 'In' : 'Out') + tag : 'L', high = sign ? (sign > 0 ? 'Out' : 'In') + tag : 'R';
      door(`${name}Door${low}`, { x0: tx - hw, x1: tx, z0, z1 }, 'x0');
      door(`${name}Door${high}`, { x0: tx, x1: tx + hw, z0, z1 }, 'x1');
    }
  };
  leg('nose', '', S.nose, 0);
  leg('main', 'R', S.main, 1);
  leg('main', 'L', S.main, -1);
  return out;
}
