// The player's moving pieces drawn a kind at a time, in one call for the picture and one for the shadow, where each used to be a call of its
// own in both: the flaps, rudders and tailplanes (six to eleven), and with the wheels down the legs (sixteen), the tyres and the doors as
// well, some 26 more. three.js handing over draws is most of a frame's script (docs/SPEED.md), and these were up to a third of all the draws of
// a flight and nearly half of those of a take-off or a landing.
//
// How: the shapes of a kind are laid end to end in one, each corner knowing which piece it is of (`aMove`, 1 upwards; what never
// moves has no such list and reads 0: `still`). The material's own shader turns a corner by its piece's place (`uMoves`), so the fixed skin and the
// flaps are one material and one program. The pieces' own meshes stay where they were, on their hinges, and turn as before (what
// hangs on them, and whoever asks where they are, sees no difference); they are only not drawn (`layers`).
//
// What is not joined: pieces of another material (the pipes' paddles), a piece that is the only one of its kind, and one
// with a hole torn in it (src/aircraft/hurt.js): that is taken out and drawn by itself until it is whole again (`apart`).
import * as THREE from 'three';
import { FLEX_PARS, FLEX, flexPlace } from './jet-flex.js';

export const MOST = 40;                             // places a material has room for (the Windlass, with its eighteen slats, fills them all; 160 of the 256 vectors every phone has); pieces beyond that stay on their own
const PARS = `\nattribute float aMove; uniform mat4 uMoves[${MOST}];` + FLEX_PARS;
const TURN = '\nif (aMove > 0.5) transformed = (uMoves[int(aMove + 0.5) - 1] * vec4(transformed, 1.0)).xyz;' + FLEX;

// A material learns to turn corners. `m.moves` is what mountAircraft looks for: without it nothing is joined. Materials that wear one
// program must all learn it (the legs, the tyres and the canopy's frame), and may share one list of places (`U`).
// (`flex`: how the wings are bent just now, src/jet-flex.js)
export const places = (flex = flexPlace()) => ({ value: Array.from({ length: MOST }, () => new THREE.Matrix4()), depth: null, flex });
export function withMoves(m, U = places()) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    first?.call(m, sh, r);
    sh.uniforms.uMoves = U; sh.uniforms.uFlex = U.flex;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + PARS)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (aMove > 0.5) objectNormal = mat3(uMoves[int(aMove + 0.5) - 1]) * objectNormal;\n{ float x = aMove > 0.5 ? (uMoves[int(aMove + 0.5) - 1] * vec4(position, 1.0)).x : position.x; objectNormal.xy += flexLean(x) * vec2(-objectNormal.y, objectNormal.x); }')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + TURN);
  };
  m.customProgramCacheKey = () => key + '-moves';
  // ...and the same for its shadow
  if (U.depth) { m.moves = U; return m; }
  const depth = U.depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = sh => { sh.uniforms.uMoves = U; sh.uniforms.uFlex = U.flex; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + PARS).replace('#include <begin_vertex>', '#include <begin_vertex>' + TURN); };
  depth.customProgramCacheKey = () => 'moves-depth';
  m.moves = U;
  return m;
}

// What never moves says so: a list left out reads as whatever the last drawing left there. (One number for the whole shape, as `aHome` in jet-mount.js.)
export const still = geo => { if (!geo.attributes.aMove) geo.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(1), 1)); };

// One shape out of many, made once for an aircraft and kept with the first of them. The hair-thin rods at the back
// edges go to the end of the list, as they do in each piece (`wicksLast` in jet-mount.js: far off they are left out).
const joints = new WeakMap();
export const jointFrom = geo => joints.get(geo);
function joinShapes(geos, homes, first) {
  let J = joints.get(geos[0]);
  if (J && J.userData.first === first && J.userData.of.length === geos.length && geos.every((g, i) => g === J.userData.of[i])) return J;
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
    for (let j = from; j < from + n; j++) { move[j] = first + i + 1; if (h) { home[j * 3] = h.x; home[j * 3 + 1] = h.y; home[j * 3 + 2] = h.z; } }
    at.push([stay.length, main, rods.length, count - main]);
    for (let j = 0; j < count; j++) (j < main ? stay : rods).push(from + (I ? I.getX(j) : j));
    from += n;
  });
  J.setAttribute('aMove', new THREE.BufferAttribute(move, 1)); J.setAttribute('aHome', new THREE.BufferAttribute(home, 3));
  J.setIndex(new THREE.BufferAttribute((total > 65535 ? Uint32Array : Uint16Array).from(stay.concat(rods)), 1));
  for (const a of at) a[2] += stay.length;
  J.userData = { of: geos, first, at, gone: new Set(), whole: null, wicks: rods.length ? stay.length : 0 };
  joints.set(geos[0], J);
  return J;
}

// Called at the end of a mounting: joins what can be joined, kind by kind (what is always there, what comes with the wheels, what comes with the
// open bay: each is drawn or not as one), hangs it in the aircraft's group, and leaves the list as `movers.joints` for `placeJoints`.
const KINDS = [['surfaces', m => !m.gearOnly && !m.bayOnly], ['wheels', m => m.gearOnly], ['bay', m => m.bayOnly && !m.gearOnly]];
export function joinMovers(group, movers, model) {
  const joints = [], taken = new Map();
  for (const material of new Set(movers.map(m => m.mesh.material))) for (const [name, of] of material.moves ? KINDS : []) {
    const U = material.moves, first = taken.get(U) ?? 0, list = movers.filter(m => m.mesh.material === material && of(m)).slice(0, MOST - first);
    if (list.length < 2) continue;
    taken.set(U, first + list.length);
    const J = joinShapes(list.map(m => m.mesh.geometry), list.map(m => model.moverByName?.[m.name]?.rest ?? m.mesh.position), first), mesh = new THREE.Mesh(J, material);
    // (in view whenever the aircraft is: its box, with room for what swings out of it)
    if (!J.boundingSphere) { const box = model.size?.box; J.boundingSphere = box ? box.getBoundingSphere(new THREE.Sphere()) : new THREE.Sphere(new THREE.Vector3(), 20); J.boundingSphere.radius += 2; }
    mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = U.depth;
    group.add(mesh);
    for (const m of list) { m.mesh.matrixAutoUpdate = false; m.mesh.layers.mask = J.userData.gone.has(m.mesh.geometry) ? 1 : 0; }
    joints.push({ mesh, list, group, places: U.value, first });
  }
  return joints.length ? movers.joints = joints : null;
}
// Every frame, once the pieces are turned: where each of them is on the aircraft. What is folded away is neither placed nor drawn.
export function placeJoints(joints, flex = null) {
  // (all of them turned first: a tyre is of one kind and its leg of another)
  for (const { mesh, list } of joints) {
    const on = list[0].mesh.visible;
    if (mesh.visible !== on) mesh.visible = on;
    if (on) for (const m of list) { m.mesh.updateMatrix(); if (flex && m.mesh.layers.mask) m.mesh.matrix.elements[13] += flex.lift(m.mesh.position.x); }      // (one drawn by itself, a hole in it, does not know where on the wing it is)
  }
  for (const { mesh, list, group, places, first } of joints) {
    if (!mesh.visible) continue;
    for (let i = 0; i < list.length; i++) {
      const M = places[first + i].copy(list[i].mesh.matrix);
      for (let p = list[i].mesh.parent; p && p !== group; p = p.parent) { if (p.matrixAutoUpdate) p.updateMatrix(); M.premultiply(p.matrix); }      // (a flap on a swinging wing, a wheel on its leg)
    }
  }
}
// A piece with a hole in it is drawn by itself, and is back in the joint once whole.
export function apart(movers, geo, on) {
  const j = movers?.joints?.find(x => x.mesh.geometry.userData.of.includes(geo)), J = j?.mesh.geometry, D = J?.userData, i = D ? D.of.indexOf(geo) : -1;
  if (i < 0) return;
  for (const m of j.list) if (m.mesh.geometry === geo) m.mesh.layers.mask = on ? 1 : 0;
  if (D.gone.has(geo) === on) return;
  D.whole ??= J.index.array.slice();
  const I = J.index, [a, n, b, r] = D.at[i];
  if (on) { D.gone.add(geo); I.array.fill(0, a, a + n); I.array.fill(0, b, b + r); }
  else { D.gone.delete(geo); I.array.set(D.whole.subarray(a, a + n), a); I.array.set(D.whole.subarray(b, b + r), b); }
  I.needsUpdate = true;
}
