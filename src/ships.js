// Ships: low-polygon hulls made in code (an escort warship and a cargo ship, both invented), one instanced mesh
// for each class and one mesh for every wake. The fight (combat.js) moves the ships and says where they are;
// this file only draws them.
import * as THREE from 'three';
import { fleetWake } from './carrier-wake.js';
import { Spill } from './spill.js';
import { escortShape, cargoShape, BACK, TORN } from './ships-shape.js';
import { SHIP_SCALE, SINK } from './weapon-data.js';
import { wornMaterial, madeOf, openUp } from './foe-worn.js';

export const MAX_SHIPS = 6;
// Each kind's wake: half her breadth and her length at the water, where her stem is (z), how far astern it is drawn (m, as drawn)
export const WAKES = {
  escort: [7 * SHIP_SCALE, 126 * SHIP_SCALE, -62 * SHIP_SCALE, 680], cargo: [10.4 * SHIP_SCALE, 166 * SHIP_SCALE, -82 * SHIP_SCALE, 640], breaker: [12.9 * SHIP_SCALE, 174 * SHIP_SCALE, -87 * SHIP_SCALE, 520],
  skimmer: [9.5, 40, -19, 900],          // (no ship: what src/skimmer.js tears up as it goes over)
};

const HOUSE = [0.285, 0.307, 0.325], DARK = [0.05, 0.055, 0.065];

// One box of a ship: w wide, h tall, l long, its middle at (x, y, z); the bow is toward -z. `plan` pinches the
// box along its length (a width for each station from bow to stern) to make a pointed hull, and `keel` narrows
// its bottom edge.
export function part(out, w, h, l, x, y, z, col, plan = null, keel = 1) {
  const n = plan ? plan.length - 1 : 1;
  const g = new THREE.BoxGeometry(w, h, l, 1, 1, n).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let px = p.getX(i);
    const py = p.getY(i), pz = p.getZ(i);
    if (plan) px *= plan[Math.round((pz / l + 0.5) * n)];
    if (py < 0) px *= keel;
    out.pos.push(px + x, py + y, pz + z); out.col.push(col[0], col[1], col[2]);
  }
  g.dispose();
}
export function finish(out) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
  g.computeVertexNormals();               // (no shared corners, so every face is flat: the low-polygon look)
  return g;
}

// The escort: a long grey hull, a gun forward, a bridge with a mast, one funnel, a missile box and a gun aft. The cargo ship: a deep dark hull, boxes, the bridge aft.
// Their shapes: src/ships-shape.js.
export const buildEscortGeometry = guns => escortShape(guns);
export const buildCargoGeometry = () => cargoShape();

// The escort's two gun mounts, forward and aft, are pieces of their own so that they can turn to what they fire at
// (round 6). TURRETS: where each stands on the hull (the ship's own metres, before SHIP_SCALE; the bow is toward
// -z), the way it points at rest (0: ahead; PI: astern), how high its barrel sits and how long it is.
// arc (round 7): how far round from its rest a mount may turn, either way. The forward mount has the bridge and the
// mast fifteen metres astern of it and the after mount has the after house ahead of it, so neither turns or fires
// within about 25 degrees of straight through the ship: a jet dead ahead is the forward mount's alone.
export const TURRETS = [{ x: 0, y: 8.3, z: -42, rest: 0, arc: 2.55 }, { x: 0, y: 8.3, z: 57, rest: Math.PI, arc: 2.55 }];
export const BARREL = { up: 2.1, length: 11.5 };
// One mount's house (turning about its own middle, standing on y = 0) or its barrel (pointing at -z from the
// house's middle, turning and lifting about its own inner end).
export function buildTurretGeometry(which = 'house') {
  const o = { pos: [], col: [] };
  if (which === 'house') { part(o, 5.5, 1.7, 6.5, 0, 0.85, 0, HOUSE); part(o, 4.3, 1.6, 5.2, 0, 2.4, 0.3, HOUSE); part(o, 1.5, 1.5, 0.3, 0, 2.2, -2.45, DARK); part(o, 0.9, 0.5, 1.1, 1.1, 3.4, 0.6, DARK); }
  else { part(o, 0.4, 0.4, 9.5, 0, 0, -6.75, DARK); part(o, 0.8, 0.8, 2.8, 0, 0, -3.4, HOUSE); part(o, 0.56, 0.56, 0.9, 0, 0, -11.1, DARK); }
  return finish(o);
}

// For the model viewer: an escort with its two mounts turned `yaw` radians off the bow and lifted `up`.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/ships.js:buildEscortPreview shots/x.png '{"args":[0.9,0.3]}'
export function buildEscortPreview(yaw = 0.9, up = 0.3) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 }), g = new THREE.Group();
  g.add(new THREE.Mesh(buildEscortGeometry(), mat));
  for (const T of TURRETS) {
    const h = new THREE.Mesh(buildTurretGeometry('house'), mat), b = new THREE.Mesh(buildTurretGeometry('barrel'), mat);
    h.position.set(T.x, T.y, T.z); h.rotation.set(0, yaw, 0, 'YXZ'); b.position.set(T.x, T.y + BARREL.up, T.z); b.rotation.set(up, yaw, 0, 'YXZ');
    g.add(h, b);
  }
  return g;
}

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _big = new THREE.Vector3(SHIP_SCALE, SHIP_SCALE, SHIP_SCALE);
const _t = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);

// How a ship that has been hit goes down (combat.js, _sinking), worked out from nothing but what the replay knows too: how long she has been at it
// (`sink`), the side she leans to and the end that goes first. Two in four break in the middle: each half rises by its own end.
export const breaks = e => (e.kind === 'cargo' || e.kind === 'escort') && e.list * e.trim > 0;
export function broken(e) { if (e.alive || !(e.sink > 0) || !breaks(e)) return 0; const t = Math.min(1, Math.max(0, (SINK - e.sink) / SINK * 1.5 - 0.5)); return (e.kind === 'cargo' ? 0.37 : 0.46) * Math.min(1, t * 5) ** 2 * (0.35 + 0.65 * t); }
// how far her mast has gone over (radians): it stands for some seconds, leans, and goes
export function mastDown(e) { if (e.alive || !(e.sink > 0)) return 0; const t = Math.min(1, Math.max(0, (SINK - e.sink - 4.5) / 2.4)); return Math.sign(e.list || 1) * (1.28 * t * t * t + 0.05 * t); }
// where she was hit, in one number (src/foe-worn.js): 200 + metres aft of her middle, less than nothing on her left side; the last two are kept
export function struckAt(e, at) {
  const dx = at.x - e.pos.x, dz = at.z - e.pos.z, side = dz * e.fwd.x - dx * e.fwd.z, aft = -(dx * e.fwd.x + dz * e.fwd.z) / SHIP_SCALE, L = (e.k.length ?? 200) / SHIP_SCALE * 0.4;
  e.hitB = e.hitA; e.hitA = (side < 0 ? -1 : 1) * (200 + Math.min(L, Math.max(-L, aft)));
}
// Room for how burnt each one is, how broken and where hit (src/foe-worn.js), and its one colour (white: the sites, which wear the same paint, have a colour each)
export function hurtRoom(m) {
  const n = m.instanceMatrix.count; m.geometry.setAttribute('aHurt', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  m.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
}

// What each face of a warship is (src/foe-worn.js): her side, a deck, a row of windows, or the rest of her
const steel = f => (Math.abs(f.c[0] - TORN) < 1e-5 ? 10 : Math.abs(f.c[0] - f.c[1] + 0.001) < 0.0105 && Math.abs(f.c[2] - f.c[1] - 0.001) < 2e-4 && f.c[1] > 0.3015 && f.c[1] < 0.3125 ? 9 : f.y0 > 1e8 ? 0 : f.y1 < 9 && f.y0 < 6 && f.x1 - f.x0 + f.z1 - f.z0 > 5 && Math.abs(f.n[1]) < 0.7 ? 6 : f.n[1] > 0.9 && f.z1 - f.z0 > 5 && f.y1 < 14 ? 7 : f.c[0] < 0.09 && f.c[2] > f.c[0] && Math.abs(f.n[1]) < 0.6 && f.y0 > 11 && !(f.z0 > 3 && f.z1 < 13) && f.y1 - f.y0 < 1.6 && f.x1 - f.x0 + f.z1 - f.z0 > 4 ? 4 : 0);
// The same paint on an escort drawn elsewhere (the carrier's two: src/carrier.js); `mesh`: the instanced mesh she goes in
export function wornEscort(geo, mesh, fleet) { mesh.geometry = madeOf(geo, null, steel); openUp(mesh.geometry, 0.5); hurtRoom(mesh); mesh.material = fleet.mesh.escort.material; }

const mast = f => f.y0 > 16.35 && f.z0 > -14.5 && f.z1 < -9, aft = z => f => f.n[2] < -0.99 && Math.abs(f.c[0] - TORN) < 1e-5 ? true : f.c[0] === f.c[1] && Math.abs(f.c[0] - TORN) < 1e-5 ? false : (f.z0 + f.z1) / 2 > z;

// The smoke of her engines, out of her funnel: eleven thin puffs that hang in the air where they left her, so that it bends away astern and down the wind. All of it
// follows from the clock. Once she is badly hurt it is dark and thick. (combat.js, after the other puffs)
const STACK = { escort: [0, 20.2, 7.8, 1], cargo: [0, 30.2, 76.4, 1.25] };
export function funnelSmoke(S, e, cam, now, wind) {
  const F = STACK[e.kind]; if (!F || !e.alive || e.speed < 0.5) return; const d = e.pos.distanceTo(cam); if (d > 3600 || !S.seen(e.pos, 260)) return;
  const bad = e.maxHp > 0 && e.hp < e.maxHp * 0.6 ? 1 : 0, gap = 0.5, n = Math.floor(now / gap), part = now / gap - n, far = Math.min(1, (3600 - d) / 900), s = Math.sin(e.heading), c = Math.cos(e.heading), z = F[2] * SHIP_SCALE;
  for (let k = 0; k < 11; k++) {
    const t = (k + part) * gap, u = t / (11 * gap), id = n - k, j = Math.sin(id * 12.9898) * 43758.5; const r = j - Math.floor(j);
    _p.set(e.pos.x + s * z + s * e.speed * t + wind.x * t + (r - 0.5) * 2 * t, F[1] * SHIP_SCALE - e.down + 6.5 * Math.pow(t, 0.72), e.pos.z + c * z + c * e.speed * t + wind.z * t + (r * 7 % 1 - 0.5) * 2 * t);
    S.add(_p, F[3] * (3.0 + 3.4 * t) * (0.8 + 0.4 * r), 0, 0, 0, far * (bad ? 0.66 : 0.40) * Math.min(1, t * 3) * Math.pow(1 - u, 1.2), (id % 4 + 4) % 4 + r * 0.9, bad ? 2.3 : 5, bad ? 0.07 : 0.14);
  }
}

export class Fleet {
  constructor(far, noise = null) {
    // (ships sit in the sea, which is painted, not built: the part of a hull below the water is simply not drawn)
    // Their steel, rust, windows and boxes: src/foe-worn.js.
    const skin = this.skin = (z = 0, cast = []) => wornMaterial(far, noise, 1, z, [0, 16.4, -11.6], cast);
    const boxes = f => (steel(f) > 8 ? steel(f) : f.z0 > -71 && f.z1 < 52 && f.y0 > 11.3 && f.x1 - f.x0 < 3 ? 5 : f.y1 < 14 && f.y0 < 9 && f.z1 - f.z0 + f.x1 - f.x0 > 5 && Math.abs(f.n[1]) < 0.8 ? 6 : steel(f));
    this.mesh = {
      escort: new THREE.InstancedMesh(madeOf(buildEscortGeometry(), null, steel, mast, aft(BACK.escort)), skin(BACK.escort, [[0, -18, 6.2, 18.5], [0, -11.6, 1.5, 27], [0, 7.8, 3.3, 19], [0, 25, 5.6, 12.6], [0, 35, 5.6, 12.6]]), MAX_SHIPS),
      cargo: new THREE.InstancedMesh(madeOf(buildCargoGeometry(), null, boxes, null, aft(BACK.cargo)), skin(BACK.cargo, [[0, 66, 8.8, 26], [0, 76.4, 3.6, 28], [0, 38, 9.4, 18], [0, 14, 9.4, 21], [0, -34, 9.4, 18]]), MAX_SHIPS),
      // the escorts' gun mounts: two a ship, a house and a barrel each (the same skin as the hulls, so no new shader)
      house: new THREE.InstancedMesh(madeOf(buildTurretGeometry('house')), skin(), MAX_SHIPS * 2),
      barrel: new THREE.InstancedMesh(madeOf(buildTurretGeometry('barrel')), skin(), MAX_SHIPS * 2),
    };
    for (const k in this.mesh) { const m = this.mesh[k]; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); hurtRoom(m); }

    this.spill = new Spill(skin());          // (what a cargo ship loses as she goes down: src/spill.js)
    this.wake = fleetWake(far);          // (every wake in one mesh, with the big ships' own shader: src/carrier-wake.js)
  }

  // The meshes, for the scene.
  get meshes() { return [this.mesh.escort, this.mesh.cargo, this.mesh.house, this.mesh.barrel, this.spill.mesh, this.wake]; }

  // (the dark in her corners, a shape a frame: src/foe-worn.js; whoever is drawn before that is done at once)
  open() { for (const k in this.mesh) { const g = this.mesh[k].geometry; if (g.userData.nook) { openUp(g, 0.5); return true; } } return false; }
  begin() { for (const k in this.mesh) this.mesh[k].count = 0; this.wake.begin(); }
  // One ship for this frame. e: { kind, k (its numbers), pos, fwd, heading, speed, down, list, trim, alive }.
  add(e) {
    const mesh = this.mesh[e.kind];
    if (!mesh || mesh.count >= MAX_SHIPS) return;
    if (mesh.geometry.userData.nook) openUp(mesh.geometry, 0.5);
    const H = mesh.geometry.attributes.aHurt; if (!H) return;          // (an icebreaker nobody has built yet)
    // (how much of her is burnt, how far the mast is over, how far she has broken, where she was hit)
    const o = mesh.count * 4, over = mastDown(e), half = broken(e);
    H.array[o] = (e.alive === false ? 1 : e.maxHp > 0 ? Math.min(1, Math.max(0, 0.75 - e.hp / e.maxHp) * 1.3) : 0) + (over ? 2 * (200 + Math.round(over * 100)) : 0); H.array[o + 1] = half; H.array[o + 2] = e.hitA || 0; H.array[o + 3] = e.hitB || 0; H.needsUpdate = true;
    _e.set(e.trim, e.heading, e.list);
    mesh.setMatrixAt(mesh.count++, _m.compose(_p.set(e.pos.x, -e.down, e.pos.z), _q.setFromEuler(_e), _big));
    // an escort's gun mounts ride the hull (as it rolls and goes down too) and point where the fight says:
    // e.gunH[i], a heading for each mount the same way round as the ship's own, and e.gunV, radians up
    if (e.kind === 'escort') {
      const H = this.mesh.house, B = this.mesh.barrel;
      for (let i = 0; i < TURRETS.length && H.count < MAX_SHIPS * 2; i++) {
        if (half > 0.1) break;          // (she has broken: her guns have gone over the side)
        const T = TURRETS[i], yaw = (e.gunH ? e.gunH[i] - e.heading : T.rest);
        H.setMatrixAt(H.count++, _m2.multiplyMatrices(_m, _t.compose(_p.set(T.x, T.y, T.z), _q.setFromEuler(_e.set(0, yaw, 0)), _one)));
        B.setMatrixAt(B.count++, _m2.multiplyMatrices(_m, _t.compose(_p.set(T.x, T.y + BARREL.up, T.z), _q.setFromEuler(_e.set(e.gunV ?? 0.08, yaw, 0)), _one)));
      }
    }
    if (e.speed > 0.85 && WAKES[e.kind]) this.wake.add(e, e.pos.x, e.pos.z, e.heading, e.speed, WAKES[e.kind]);          // (a ship that is hit and slows leaves less and less of one: it fades, and is not switched off)
  }
  // foes: what a skimmer tears up of the sea as it goes over it, in the same mesh
  skims(e) { if (e.pos.y < 14) this.wake.add(e, e.pos.x, e.pos.z, Math.atan2(-e.fwd.x, -e.fwd.z), Math.min(e.speed, 26), WAKES.skimmer); }
  // end foes
  finish(C = null) {
    if (C) this.spill.draw(C);
    for (const k in this.mesh) { const m = this.mesh[k]; m.instanceMatrix.needsUpdate = true; if (k === 'house' || k === 'barrel') m.visible = m.count > 0; }
    this.wake.finish();
  }
}
