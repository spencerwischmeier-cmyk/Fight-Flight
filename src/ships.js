// Ships: low-polygon hulls made in code (an escort warship and a cargo ship, both invented), one instanced mesh
// for each class and one mesh for every wake. The fight (combat.js) moves the ships and says where they are;
// this file only draws them.
import * as THREE from 'three';
import { withFar, FAR_PARS } from './effects.js';
import { SHIP_SCALE } from './weapon-data.js';

export const MAX_SHIPS = 6;

const GREY = [0.43, 0.47, 0.52], DECK = [0.27, 0.29, 0.32], HOUSE = [0.66, 0.69, 0.72], DARK = [0.1, 0.11, 0.13];
const BLACK = [0.07, 0.09, 0.12], RUST = [0.42, 0.16, 0.1], TEAL = [0.1, 0.33, 0.36], SAND = [0.56, 0.47, 0.3], WHITE = [0.86, 0.86, 0.82];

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

// The escort: a long grey hull, a gun forward, a bridge with a mast, one funnel, a missile box and a gun aft.
export function buildEscortGeometry() {
  const o = { pos: [], col: [] };
  part(o, 15, 9, 132, 0, 3.5, 0, GREY, [0.04, 0.6, 0.94, 1, 1, 0.95, 0.72], 0.5);
  part(o, 10, 0.6, 96, 0, 8.2, 6, DECK);
  part(o, 7, 0.5, 7, 0, 8.4, -42, DARK); part(o, 6, 0.5, 6, 0, 8.4, 57, DARK);          // (the rings the two gun mounts turn on: the mounts are TURRETS, below)
  part(o, 11, 8, 18, 0, 12.4, -18, HOUSE); part(o, 8, 4, 10, 0, 18.4, -17.5, HOUSE); part(o, 8.3, 1.2, 10.3, 0, 18.9, -17.5, DARK);
  part(o, 1.3, 15, 1.3, 0, 27.5, -12, DARK); part(o, 8, 1, 1.6, 0, 33, -12, DARK);
  part(o, 5, 9, 8, 0, 13, 8, HOUSE); part(o, 5.3, 2, 8.3, 0, 18.4, 8, DARK);
  part(o, 10, 5, 20, 0, 10.9, 30, HOUSE);
  part(o, 6.5, 4, 6.5, 0, 10.4, 47, DARK);
  return finish(o);
}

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
  if (which === 'house') { part(o, 5.5, 3, 6.5, 0, 1.5, 0, HOUSE); part(o, 5.7, 0.5, 4, 0, 3.2, 1, DARK); }
  else part(o, 0.8, 0.8, 9.5, 0, 0, -6.75, DARK);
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

// The cargo ship: a deep dark hull, blocks of cargo down the deck, and the bridge right aft.
export function buildCargoGeometry() {
  const o = { pos: [], col: [] };
  part(o, 22, 12, 170, 0, 4.5, 0, BLACK, [0.06, 0.72, 1, 1, 1, 1, 0.86], 0.7);
  part(o, 22.2, 1.6, 150, 0, 1, 4, RUST, [0.5, 0.92, 1, 1, 1, 1, 0.86], 0.9);
  const cargo = [RUST, TEAL, SAND, TEAL, RUST];
  for (let i = 0; i < 5; i++) part(o, 17, i % 2 ? 9 : 6.5, 21, 0, 10.5 + (i % 2 ? 4.5 : 3.25), -58 + i * 24, cargo[i]);
  part(o, 1.4, 14, 1.4, 0, 17, -74, DARK);
  part(o, 20, 15, 15, 0, 18, 66, WHITE); part(o, 20.4, 1.4, 15.4, 0, 22, 66, DARK);
  part(o, 6, 8, 6, 0, 29.5, 70, DARK);
  return finish(o);
}

const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _big = new THREE.Vector3(SHIP_SCALE, SHIP_SCALE, SHIP_SCALE);
const _t = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);

export class Fleet {
  constructor(far) {
    // (ships sit in the sea, which is painted, not built: the part of a hull below the water is simply not drawn)
    const skin = () => {
      const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 }), far), base = mat.onBeforeCompile;
      mat.onBeforeCompile = sh => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'if (vFarWorld.y < 0.0) discard;\n#include <dithering_fragment>'); };
      mat.customProgramCacheKey = () => 'far-ship';
      return mat;
    };
    this.mesh = {
      escort: new THREE.InstancedMesh(buildEscortGeometry(), skin(), MAX_SHIPS),
      cargo: new THREE.InstancedMesh(buildCargoGeometry(), skin(), MAX_SHIPS),
      // the escorts' gun mounts: two a ship, a house and a barrel each (the same skin as the hulls, so no new shader)
      house: new THREE.InstancedMesh(buildTurretGeometry('house'), skin(), MAX_SHIPS * 2),
      barrel: new THREE.InstancedMesh(buildTurretGeometry('barrel'), skin(), MAX_SHIPS * 2),
    };
    for (const k in this.mesh) { const m = this.mesh[k]; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }

    // every wake is one four-cornered patch of foam on the water behind its ship, all in one mesh
    this.wakePos = new Float32Array(MAX_SHIPS * 12);
    const uv = new Float32Array(MAX_SHIPS * 8), idx = [];
    for (let i = 0; i < MAX_SHIPS; i++) { uv.set([-1, 0, 1, 0, -1, 1, 1, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.wakePos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.wake = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...far },
      vertexShader: /* glsl */`
        varying vec2 vUv; varying float vDist;
        void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uSmoke; varying vec2 vUv; varying float vDist;
        ${FAR_PARS}
        float h1(vec2 i) { return fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453); }
        float grain(vec2 x) { vec2 i = floor(x), t = fract(x); t = t * t * (3.0 - 2.0 * t); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), t.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), t.x), t.y); }
        void main() {
          // churned water down the middle, a broken line of foam along each edge, old foam between, all of it fading astern: torn
          // into patches and lace, for a ruled white line is no water. What is too small for a pixel gives way to its average
          vec2 p = vUv; float px = fwidth(p.y);
          float n = mix(grain(vec2(p.x * 4.0 + 7.0, p.y * 95.0)), 0.5, smoothstep(0.3, 1.0, px * 95.0)), f = mix(grain(vec2(p.x * 13.0 + 3.0, p.y * 330.0 + n * 2.0)), 0.5, smoothstep(0.3, 1.0, px * 330.0));
          float g = grain(vec2(sign(p.x) * 3.0 + 5.0, p.y * 13.0)), fade = 1.0 - p.y, across = abs(p.x) + 0.30 * (n - 0.5) * (0.4 + p.y) + 0.10 * (f - 0.5);
          float middle = (1.0 - smoothstep(0.0, 0.60, across)) * fade * (0.6 + 0.4 * g);
          float arms = smoothstep(0.45, 0.80, across) * (1.0 - smoothstep(0.80, 0.98, across)) * (0.35 + 0.65 * g) * pow(fade, 0.7);
          float b = max(max(middle, arms), 0.30 * (1.0 - smoothstep(0.70, 0.95, across)) * fade);
          float a = smoothstep(0.40, 1.05, 0.5 * (n + f) + 0.55 * b) * min(1.25 * b, 1.0) * smoothstep(0.0, 0.03, p.y);
          gl_FragColor = vec4(uSmoke * 1.8 + 0.03, a * 0.92 * (1.0 - cloudInFront(vDist)));
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.wake.frustumCulled = false; this.wake.renderOrder = 3;
    this.wakes = 0;
  }

  // The meshes, for the scene.
  get meshes() { return [this.mesh.escort, this.mesh.cargo, this.mesh.house, this.mesh.barrel, this.wake]; }

  begin() { for (const k in this.mesh) this.mesh[k].count = 0; this.wakes = 0; }
  // One ship for this frame. e: { kind, k (its numbers), pos, fwd, heading, speed, down, list, trim, alive }.
  add(e) {
    const mesh = this.mesh[e.kind];
    if (!mesh || mesh.count >= MAX_SHIPS) return;
    _e.set(e.trim, e.heading, e.list);
    mesh.setMatrixAt(mesh.count++, _m.compose(_p.set(e.pos.x, -e.down, e.pos.z), _q.setFromEuler(_e), _big));
    // an escort's gun mounts ride the hull (as it rolls and goes down too) and point where the fight says:
    // e.gunH[i], a heading for each mount the same way round as the ship's own, and e.gunV, radians up
    if (e.kind === 'escort') {
      const H = this.mesh.house, B = this.mesh.barrel;
      for (let i = 0; i < TURRETS.length && H.count < MAX_SHIPS * 2; i++) {
        const T = TURRETS[i], yaw = (e.gunH ? e.gunH[i] - e.heading : T.rest);
        H.setMatrixAt(H.count++, _m2.multiplyMatrices(_m, _t.compose(_p.set(T.x, T.y, T.z), _q.setFromEuler(_e.set(0, yaw, 0)), _one)));
        B.setMatrixAt(B.count++, _m2.multiplyMatrices(_m, _t.compose(_p.set(T.x, T.y + BARREL.up, T.z), _q.setFromEuler(_e.set(e.gunV ?? 0.08, yaw, 0)), _one)));
      }
    }
    if (!e.alive || e.speed < 1 || this.wakes >= MAX_SHIPS) return;          // a sinking ship leaves no wake
    const a = this.wakePos, o = this.wakes++ * 12, k = e.k, fx = e.fwd.x, fz = e.fwd.z;
    // (long and wide: from a jet the wake is what gives a ship away, and which way it is going)
    const sx = e.pos.x + fx * k.length * 0.36, sz = e.pos.z + fz * k.length * 0.36, len = k.length + 52 * e.speed, w0 = k.beam * 0.75, w1 = k.beam * 0.75 + len * 0.17;
    a[o] = sx + fz * w0; a[o + 1] = 1.2; a[o + 2] = sz - fx * w0; a[o + 3] = sx - fz * w0; a[o + 4] = 1.2; a[o + 5] = sz + fx * w0;
    const tx = sx - fx * len, tz = sz - fz * len;
    a[o + 6] = tx + fz * w1; a[o + 7] = 1.2; a[o + 8] = tz - fx * w1; a[o + 9] = tx - fz * w1; a[o + 10] = 1.2; a[o + 11] = tz + fx * w1;
  }
  finish() {
    for (const k in this.mesh) { const m = this.mesh[k]; m.instanceMatrix.needsUpdate = true; if (k === 'house' || k === 'barrel') m.visible = m.count > 0; }
    this.wakePos.fill(0, this.wakes * 12);
    this.wake.geometry.attributes.position.needsUpdate = true;
  }
}
