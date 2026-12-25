// How the Nightwharf is drawn: one material for both halves of the hull, and the few pieces that move (turrets, the
// radar's dish, the leaves over the core) as instanced meshes. Eight draw calls at most near by, two from far off.
import * as THREE from 'three';
import { withFar } from './effects.js';
import { PARTS, CORE, BREAK, buildFortressHull, buildFortressPiece } from './fortress-shape.js';

export const PART_SLOTS = PARTS.length + 1;          // (slot 0 is the ship itself)

// The ship's paint: the corners' own colours, plating drawn by sums (no picture, so no memory: seams every few metres and
// no two plates quite the same grey, faded out where they would be finer than a pixel), its own lights, and for each
// part one number, `life`: 1 as it is, over 1 a flash as it is hit, 0 burnt black, crumpled and dark.
// at sea: 1 for a ship of the sea (src/cruiser-look.js): planked decks and a red foot instead of the Nightwharf's stripes, and
// nothing drawn under the water. One shader for both.
export function fortressMaterial(far, life, lights, atSea = 0) {
  const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.22 }), far), first = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => {
    first(sh);
    sh.uniforms.uLife = life; sh.uniforms.uLights = lights; sh.uniforms.uSea = { value: atSea };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 aTag; uniform float uLife[${PART_SLOTS}]; varying vec2 vTag; varying vec3 vShip; varying vec3 vFace;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float life = uLife[int(aTag.x + 0.5)];
        vTag = vec2(life, aTag.y); vShip = position; vFace = abs(normal);
        if (life < 0.5) transformed += 0.75 * vec3(sin(position.z * 1.7 + position.y), sin(position.x * 2.3 + position.z * 0.9) - 0.5, sin(position.y * 3.1 + position.x));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTag; varying vec3 vShip; varying vec3 vFace; uniform float uLights, uSea;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 on = vFace.y > 0.6 ? vShip.xz : vFace.x > vFace.z ? vShip.zy : vShip.xy;
          // (each row of plates starts somewhere else and no two rows alike, or it reads as brickwork)
          float row = floor(on.y / 3.4);
          vec2 cell = vec2(on.x / 7.2 + fract(sin(row * 12.99) * 437.58), on.y / 3.4);
          float px = max(fwidth(cell.x) * 2.0, fwidth(cell.y)), show = clamp(1.0 - px * 3.5, 0.0, 1.0);
          vec2 edge = min(fract(cell), 1.0 - fract(cell)) * vec2(7.2, 3.4);
          float seam = 1.0 - smoothstep(0.012, 0.03 + px * 1.6, min(edge.x, edge.y));
          float plate = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5), wide = fract(sin(dot(floor(on / vec2(23.0, 9.0)), vec2(39.3, 11.1))) * 1753.5);
          diffuseColor.rgb *= mix(1.0, (0.92 + 0.13 * plate) * (1.0 - 0.3 * seam), show) * (0.86 + 0.2 * wide);
          // dirt drawn back along the sides, and paint: a cream band round each wing, warning stripes about the core's pit
          float run = fract(sin(floor(vShip.y * 1.9) * 17.3 + floor(vShip.z / 17.0) * 5.1) * 913.7);
          if (vFace.x > 0.6) diffuseColor.rgb *= 1.0 - 0.16 * run * show;
          float ax = abs(vShip.x), wing = step(84.0, ax) * step(ax, 88.5) * step(0.5, vFace.y) * step(-6.0, vShip.y) * step(2.0, vShip.z) * (1.0 - uSea);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.55, 0.43), wing);
          float pit = length(vShip.xz - vec2(0.0, 12.0)), ring = step(7.7, pit) * step(pit, 9.7) * step(0.8, vFace.y) * step(7.0, vShip.y) * step(vShip.y, 9.6) * (1.0 - uSea);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.03), vec3(0.62, 0.36, 0.04), step(0.5, fract((vShip.x + vShip.z) * 0.42))), ring);
          if (uSea > 0.5) {
            // red below the load line, a black band over it, rust run down from the scuppers; planks on what is painted as wood
            float side = step(vFace.y, 0.6), foot = vShip.y + 0.35 * sin(vShip.z * 0.05);
            float weep = smoothstep(0.86, 1.0, fract(sin(floor(vShip.z / 1.9) * 91.7) * 437.5)) * smoothstep(-2.0, 13.0, vShip.y) * step(vShip.y, 14.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.085, 0.035), side * weep * 0.4 * show);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02), side * step(foot, 2.6));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.035, 0.022), side * step(foot, 1.3));
            float wood = step(0.6, vFace.y) * step(1.35, vColor.r / max(vColor.b, 0.001)) * step(vColor.r, 0.3), plank = vShip.x / 0.42, pw = max(fwidth(plank), 0.001), near = clamp(1.0 - pw * 1.6, 0.0, 1.0);
            diffuseColor.rgb *= mix(1.0, (0.8 + 0.36 * fract(sin(floor(plank) * 12.9 + floor(vShip.z / 6.5 + fract(sin(floor(plank) * 7.7) * 91.0)) * 3.3) * 437.5)) * (1.0 - 0.45 * smoothstep(0.34, 0.5, abs(fract(plank) - 0.5))), wood * near);
          }
          diffuseColor.rgb *= vTag.x < 0.999 ? mix(0.1, 1.0, vTag.x) : 1.0;
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += vColor.rgb * vTag.y * uLights * clamp(vTag.x, 0.0, 1.0) + vec3(0.5, 0.3, 0.14) * max(vTag.x - 1.0, 0.0);')
      .replace('#include <dithering_fragment>', 'if (uSea > 0.5 && vFarWorld.y < 0.0) discard;\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'far-fortress';
  return mat;
}

const TURRETS = PARTS.filter(p => p.kind === 'turret'), RADAR = PARTS.find(p => p.kind === 'radar');
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1), _flat = new THREE.Vector3(1, 0.45, 1);
const FLIP = new THREE.Quaternion(0, 0, 1, 0);          // (a turret under the belly hangs upside down)

export class FortressMeshes {
  constructor(far, many) {
    this.life = { value: new Float32Array(PART_SLOTS).fill(1) }; this.lights = { value: 1 };
    const mat = fortressMaterial(far, this.life, this.lights);
    const one = (half, simple) => { const m = new THREE.Mesh(buildFortressHull(half, simple), mat); m.frustumCulled = true; m.visible = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; return m; };
    this.near = [one(0, false), one(1, false)]; this.simple = [one(0, true), one(1, true)];
    this.house = many(buildFortressPiece('house'), TURRETS.length); this.barrels = many(buildFortressPiece('barrels'), TURRETS.length);
    this.dish = many(buildFortressPiece('dish'), 1); this.leaf = many(buildFortressPiece('leaf'), 2);
    this.pieces = [this.house, this.barrels, this.dish, this.leaf];
    this.all = [...this.near, ...this.simple, ...this.pieces];
  }
  // warm: left in the picture, empty of anything to see, for the first frames, so its shader is built on the title screen
  hide(warm = false) {
    for (const m of this.pieces) { m.count = 0; m.visible = warm; }
    // (the hull too, shrunk to nothing: the graphics card has its corners before the ship is ever met)
    for (const m of this.near) { m.visible = warm; m.frustumCulled = !warm; if (warm) m.matrixWorld.makeScale(1e-6, 1e-6, 1e-6); }
    for (const m of this.simple) { m.visible = warm; m.frustumCulled = !warm; if (warm) m.matrixWorld.makeScale(1e-6, 1e-6, 1e-6); }
  }
  _put(mesh, half, at, quat, scale, shade) {
    const i = mesh.count++, c = mesh.instanceColor.array;
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = shade;
    _m.compose(at, quat, scale).premultiply(half); mesh.setMatrixAt(i, _m);
  }
  // halves: the two halves' places (Matrix4). state: { near, aim: [[turn, raise], ...] in the ship's own frame for each
  // turret, dish (angle), open (0 to 1) }. `life` is written by the caller.
  draw(halves, state) {
    const L = this.life.value;
    for (let h = 0; h < 2; h++) {
      const a = this.near[h], b = this.simple[h];
      a.visible = state.near; b.visible = !state.near;
      (state.near ? a : b).matrixWorld.copy(halves[h]);
    }
    for (const m of this.pieces) m.count = 0;
    if (state.near) {
      for (let i = 0; i < TURRETS.length; i++) {
        const p = TURRETS[i];
        const life = L[p.tag], live = life > 0.5, H = halves[p.half], s = live ? 1 + (life - 1) * 1.6 : 0.12;
        _q.setFromEuler(_e.set(0, state.aim[i][0], live ? 0 : 0.14)); if (p.up < 0) _q.premultiply(FLIP);
        _p.fromArray(p.at); this._put(this.house, H, _p, _q, live ? _one : _flat, s);
        // (its barrels ride the house at the height of its mantlet; a dead one's hang down)
        _p.y += p.up * (live ? 0.9 : 0.2);
        _q2.setFromEuler(_e.set(live ? state.aim[i][1] : -0.3, state.aim[i][0], 0)); if (p.up < 0) _q2.premultiply(FLIP);
        this._put(this.barrels, H, _p, _q2, _one, s);
      }
      const r = RADAR, dead = L[r.tag] < 0.5;
      _q.setFromEuler(_e.set(dead ? 0.9 : 0, state.dish, dead ? 0.5 : 0)); _p.fromArray(r.at); if (dead) _p.y -= 2.4;
      this._put(this.dish, halves[0], _p, _q, _one, dead ? 0.12 : 1 + (L[r.tag] - 1) * 1.6);
      const c = PARTS[CORE], open = state.open;
      for (let s = 0; s < 2; s++) {          // the two leaves, swung up and out
        _q.setFromEuler(_e.set(0, s * Math.PI, 0)); _q2.setFromEuler(_e.set(0, 0, open * 1.95)); _q.multiply(_q2);
        _p.set(s ? 6.2 : -6.2, c.at[1] + 0.45, c.at[2]); this._put(this.leaf, halves[0], _p, _q, _one, L[c.tag] < 0.5 ? 0.12 : 1);
      }
    }
    for (const m of this.pieces) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}

// For the model viewer: the ship standing still. o: { far, dead: [part numbers], open, broken }
//   modelshot.mjs <worktree> src/fortress-look.js:buildFortressPreview shots/x.png '{"args":[{"open":1}]}'
export function buildFortressPreview(o = {}) {
  const group = new THREE.Group(), stand = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
  const many = (g, n) => { const m = new THREE.InstancedMesh(g, stand, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; return m; };
  const plain = { uCloudTex: { value: null }, uVeilRes: { value: new THREE.Vector2(1, 1) }, uHaze: { value: new THREE.Color() } };
  const M = new FortressMeshes(plain, many), halves = [new THREE.Matrix4(), new THREE.Matrix4()];
  if (o.broken) { halves[0].makeRotationX(-0.3); halves[1].makeRotationX(0.35).setPosition(0, -10, 30); }
  for (const i of o.dead ?? []) M.life.value[PARTS[i].tag] = 0;
  M.draw(halves, { near: !o.far, aim: PARTS.filter(p => p.kind === 'turret').map((_, i) => [i * 0.8, 0.35]), dish: 0.5, open: o.open ?? 0 });
  // (a material of its own without the sky's haze, which the viewer does not have)
  const mat = fortressPlain(M.life, M.lights);
  for (const m of M.all) if (m.visible) { if (!m.isInstancedMesh) { m.material = mat; m.matrix.copy(m.matrixWorld); m.matrixWorldAutoUpdate = true; } m.name = m.isInstancedMesh ? 'piece' : 'hull'; group.add(m); }
  return group;
}
function fortressPlain(life, lights) {
  const real = fortressMaterial({}, life, lights), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.22 });
  mat.onBeforeCompile = sh => {
    real.onBeforeCompile(sh);
    sh.fragmentShader = sh.fragmentShader.replace(/\{\s*float dist = length\(vFarWorld[\s\S]*?cloudInFront\(dist\)\);\s*\}/, '');
  };
  mat.customProgramCacheKey = () => 'fortress-viewer';
  return mat;
}
