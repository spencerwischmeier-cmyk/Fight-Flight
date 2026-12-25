// The lights of other aircraft as they are seen from miles off at night: a steady wing light (green when its right wing is
// toward you, red for the left, white from behind) and a white double flash, each never smaller than a couple of pixels, so
// a dark sky still says where everybody is and which way they are going. One draw call of at most 64 points, only while the
// sky's lamps are lit; storm.js makes one and calls update() once a frame. Close by (350 m) they give way to the aircraft itself.
import * as THREE from 'three';
import { game } from './game.js';
import { FAR_PARS } from './effects.js';

const MOST = 32;                                                        // aircraft
export const GREEN = [0.10, 1.0, 0.35], RED = [1.0, 0.10, 0.07], WHITE = [1.0, 0.94, 0.84];

// Which steady light is seen: `to` is the way from the aircraft to the eye, `right` and `fwd` its own (all unit vectors).
export function sideSeen(tx, ty, tz, right, fwd) {
  if (tx * fwd.x + ty * fwd.y + tz * fwd.z < -0.80) return WHITE;
  return tx * right.x + ty * right.y + tz * right.z > 0 ? GREEN : RED;
}
// How bright the white flash is at time t for aircraft number i: two short ones close together, about every 1.4 s, no two aircraft in step.
export function strobe(t, i) {
  const k = (t / 1.4 + i * 0.381966) % 1;
  return k < 0.045 || (k > 0.12 && k < 0.165) ? 1 : 0;
}

export class FarLights {
  constructor(scene, far) {
    const g = new THREE.BufferGeometry(), dyn = n => { const a = new THREE.BufferAttribute(new Float32Array(MOST * 2 * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', this.at = dyn(3)); g.setAttribute('aCol', this.col = dyn(4));
    g.setDrawRange(0, 0);
    this.on = { value: 0 };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { uCloudTex: far.uCloudTex, uCloudDist: far.uCloudDist, uVeilRes: far.uVeilRes, uOn: this.on },
      vertexShader: /* glsl */`
        attribute vec4 aCol; uniform vec2 uVeilRes; varying vec3 vCol; varying float vDist;
        void main() {
          vec4 mv = viewMatrix * vec4(position, 1.0);
          vDist = length(mv.xyz); mv.xyz *= 1.0 - 14.0 / max(vDist, 15.0);        // (in front of the aircraft it is on)
          gl_Position = projectionMatrix * mv;
          float px = 5.0 * projectionMatrix[1][1] * uVeilRes.y * 0.5 / vDist * aCol.w;
          gl_PointSize = clamp(px, uVeilRes.y / 150.0 * aCol.w, uVeilRes.y / 34.0);
          vCol = aCol.rgb * smoothstep(250.0, 420.0, vDist) * exp(-vDist / 26000.0);
        }`,
      fragmentShader: FAR_PARS + /* glsl */`
        uniform float uOn; varying vec3 vCol; varying float vDist;
        void main() {
          vec2 c = gl_PointCoord * 2.0 - 1.0; float a = max(1.0 - dot(c, c), 0.0);
          gl_FragColor = vec4(vCol * (uOn * a * a * (1.0 - cloudInFront(vDist))), 0.0);
        }`,
    }));
    this.mesh.name = 'far lights'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 40;
    scene.add(this.mesh);
  }

  // `lamps` is the sky's own number (sky.js): 1 at night, 0 at noon. Dusk's 0.7 is too light a sky for these.
  update(eye, time, lamps) {
    const on = Math.max(0, (lamps - 0.75) / 0.25);
    let n = 0;
    if (on > 0) {
      this.on.value = 5.5 * on;
      n = this._add(game.combat?.enemies, eye, time, n, 0);
      n = this._add(game.combat?.friends, eye, time, n, 50);
    }
    if (this.mesh.visible !== n > 0) this.mesh.visible = n > 0;
    if (!n) return;
    this.mesh.geometry.setDrawRange(0, n);
    this.at.needsUpdate = this.col.needsUpdate = true;
  }
  _add(list, eye, time, n, seed) {
    if (!list) return n;
    const P = this.at.array, C = this.col.array;
    for (let i = 0; i < list.length && n < MOST * 2 - 1; i++) {
      const e = list[i];
      if (!e.alive || e.ship || e.site || e.fort) continue;             // (ships and ground targets have lights, or none, of their own)
      const dx = eye.x - e.pos.x, dy = eye.y - e.pos.y, dz = eye.z - e.pos.z, l = 1 / Math.max(1, Math.hypot(dx, dy, dz)), c = sideSeen(dx * l, dy * l, dz * l, e.right, e.fwd);
      P[n * 3] = e.pos.x; P[n * 3 + 1] = e.pos.y; P[n * 3 + 2] = e.pos.z;
      C[n * 4] = c[0] * 0.8; C[n * 4 + 1] = c[1] * 0.8; C[n * 4 + 2] = c[2] * 0.8; C[n * 4 + 3] = 1; n++;
      if (strobe(time, i + seed)) { P[n * 3] = e.pos.x; P[n * 3 + 1] = e.pos.y; P[n * 3 + 2] = e.pos.z; C[n * 4] = C[n * 4 + 1] = C[n * 4 + 2] = 2.2; C[n * 4 + 3] = 1.8; n++; }
    }
    return n;
  }
}
