// The player's moving surfaces (flaps, rudders, tailplanes: six to eleven of them) drawn as one shape, in one call for
// the picture and one for the shadow, where each used to be a call of its own in both. three.js handing over draws is most of a frame's script
// (docs/SPEED.md), and these were a fifth to a third of all the draws of a flight.
//
// How: their shapes are laid end to end in one, each corner knowing which piece it is of (`aMove`, 1 upwards; the fixed
// skin has no such list and reads 0). The skin's own shader turns a corner by its piece's place (`uMoves`), so both are
// one material and one program. The pieces' own meshes stay where they were, on their hinges, and turn as before (what
// hangs on them, and whoever asks where they are, sees no difference); they are only not drawn (`layers`).
//
// What is not joined: wheels, legs and doors, which come and go; pieces of another material (the pipes' paddles); and a
// piece with a hole torn in it (src/aircraft/hurt.js): that one is taken out of the joint and drawn by itself until it is whole again (`apart`).
import * as THREE from 'three';

export const MOST = 16;                             // pieces in one joint; more than that stay on their own
const PARS = `\nattribute float aMove; uniform mat4 uMoves[${MOST}];`;
const TURN = '\nif (aMove > 0.5) transformed = (uMoves[int(aMove + 0.5) - 1] * vec4(transformed, 1.0)).xyz;';

// The skin's material learns to turn corners. `m.moves` is what mountAircraft looks for: without it nothing is joined.
export function withMoves(m) {
  const first = m.onBeforeCompile, U = { value: Array.from({ length: MOST }, () => new THREE.Matrix4()) };
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r);
    sh.uniforms.uMoves = U;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + PARS)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (aMove > 0.5) objectNormal = mat3(uMoves[int(aMove + 0.5) - 1]) * objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + TURN);
  };
  // ...and the same for its shadow
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = sh => { sh.uniforms.uMoves = U; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + PARS).replace('#include <begin_vertex>', '#include <begin_vertex>' + TURN); };
  depth.customProgramCacheKey = () => 'moves-depth';
  m.moves = { U, depth };
  return m;
}

// One shape out of many, made once for an aircraft and kept with the first of them. The hair-thin rods at the back
// edges go to the end of the list, as they do in each piece (`wicksLast` in jet-mount.js: far off they are left out).
const joints = new WeakMap();
export const jointFrom = geo => joints.get(geo);
function joinShapes(geos, homes) {
  let J = joints.get(geos[0]);
  if (J && J.userData.of.length === geos.length && geos.every((g, i) => g === J.userData.of[i])) return J;
  J = new THREE.BufferGeometry();
  const total = geos.reduce((n, g) => n + g.attributes.position.count, 0), move = new Float32Array(total), home = new Float32Array(total * 3), stay = [], rods = [], at = [];
  for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const all = new Float32Array(total * size); let o = 0;
    for (const g of geos) { const a = g.attributes[k]; for (let i = 0; i < a.count; i++) for (let q = 0; q < size; q++) all[o++] = a.getComponent(i, q); }
    J.setAttribute(k, new THREE.BufferAttribute(all, size));
  }
  let from = 0;
  geos.forEach((g, i) => {
    const n = g.attributes.position.count, I = g.index, count = I ? I.count : n, main = g.userData.wicks || count, h = homes[i];
    for (let j = from; j < from + n; j++) { move[j] = i + 1; if (h) { home[j * 3] = h.x; home[j * 3 + 1] = h.y; home[j * 3 + 2] = h.z; } }
    at.push([stay.length, main, rods.length, count - main]);
    for (let j = 0; j < count; j++) (j < main ? stay : rods).push(from + (I ? I.getX(j) : j));
    from += n;
  });
  J.setAttribute('aMove', new THREE.BufferAttribute(move, 1)); J.setAttribute('aHome', new THREE.BufferAttribute(home, 3));
  J.setIndex(new THREE.BufferAttribute((total > 65535 ? Uint32Array : Uint16Array).from(stay.concat(rods)), 1));
  for (const a of at) a[2] += stay.length;
  J.userData = { of: geos, at, gone: new Set(), whole: null, wicks: rods.length ? stay.length : 0 };
  joints.set(geos[0], J);
  return J;
}

// Called at the end of a mounting: joins what can be joined, hangs it in the aircraft's group, and leaves `movers.joint` for `placeJoint`.
export function joinMovers(group, movers, skin, model) {
  const list = movers.filter(m => m.mesh.material === skin && !m.gearOnly && !m.bayOnly).slice(0, MOST);
  if (!skin?.moves || list.length < 2) return null;
  const J = joinShapes(list.map(m => m.mesh.geometry), list.map(m => model.moverByName?.[m.name]?.rest ?? m.mesh.position)), mesh = new THREE.Mesh(J, skin);
  // (in view whenever the aircraft is: its box, with room for what swings out of it)
  const box = model.size?.box; J.boundingSphere ??= box ? box.getBoundingSphere(new THREE.Sphere()) : new THREE.Sphere(new THREE.Vector3(), 20);
  if (box && !J.userData.wide) { J.userData.wide = true; J.boundingSphere.radius += 2; }
  mesh.name = 'surfaces'; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = skin.moves.depth;
  group.add(mesh);
  for (const m of list) { m.mesh.matrixAutoUpdate = false; m.mesh.layers.mask = J.userData.gone.has(m.mesh.geometry) ? 1 : 0; }
  return movers.joint = { mesh, list, group, places: skin.moves.U.value };
}
// Every frame, once the pieces are turned: where each of them is on the aircraft.
export function placeJoint({ list, group, places }) {
  for (const m of list) m.mesh.updateMatrix();
  for (let i = 0; i < list.length; i++) {
    const M = places[i].copy(list[i].mesh.matrix);
    for (let p = list[i].mesh.parent; p && p !== group; p = p.parent) M.premultiply(p.matrix);      // (a flap on a swinging wing)
  }
}
// A piece with a hole in it is drawn by itself, and is back in the joint once whole.
export function apart(movers, geo, on) {
  const j = movers?.joint, J = j?.mesh.geometry, D = J?.userData, i = D ? D.of.indexOf(geo) : -1;
  if (i < 0) return;
  for (const m of j.list) if (m.mesh.geometry === geo) m.mesh.layers.mask = on ? 1 : 0;
  if (D.gone.has(geo) === on) return;
  D.whole ??= J.index.array.slice();
  const I = J.index, [a, n, b, r] = D.at[i];
  if (on) { D.gone.add(geo); I.array.fill(0, a, a + n); I.array.fill(0, b, b + r); }
  else { D.gone.delete(geo); I.array.set(D.whole.subarray(a, a + n), a); I.array.set(D.whole.subarray(b, b + r), b); }
  I.needsUpdate = true;
}
