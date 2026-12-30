// One harbour town on the graphics chip: the mesh for close to and the one for far off, and the map of shadows, streets and lamplight that the
// ground's shader and the houses' read. Nothing is made at the start: the plan and the far mesh a piece a frame on the title screen, the near one
// when somebody comes within NEAR_SOON metres (a piece a frame; the far one stands there meanwhile).
import * as THREE from 'three';
import { half } from './short-numbers.js';
import { builder } from './base.js';
import { buildQuay, frameOf } from './town.js';
import { FAR, townShapes, townJobs, townCasts, planSteps, MAP } from './town-near.js';
import { mapJobs, shadowJobs } from './town-plan.js';

const NEAR_SOON = 9000;
const speck = () => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['aTint', 4], ['aHouse', 4], ['aShade', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n)); return g; };
// plain daylight and no lamps, for everything that is built elsewhere
let none = null;
export const noTown = pics => ({ uPics: pics ?? { value: null }, uTownMap: { value: none ??= Object.assign(new THREE.DataTexture(Uint8Array.of(255, 255, 255, 0), 1, 1), { needsUpdate: true }) }, uTownAt: { value: new THREE.Vector4(0, 0, 1, 0) } });

export class TownMesh {
  constructor({ t, scene, look, shade, sun }) {
    this.t = t; this.shade = shade; this.sun = sun; this.tasks = []; this.dark = []; this.ready = this.nearReady = this.asked = false;
    this.map = new Uint8Array(MAP.w * MAP.h * 4); for (let o = 0; o < this.map.length; o++) this.map[o] = o % 4 === 3 ? 0 : 255;
    this.tex = new THREE.DataTexture(this.map, MAP.w, MAP.h, THREE.RGBAFormat); Object.assign(this.tex, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    const f = frameOf(t), L = look(); Object.assign(L.uniforms, { uTownMap: { value: this.tex }, uTownAt: { value: new THREE.Vector4(t.x, t.z, f.ax, f.az) } });
    const mat = new THREE.ShaderMaterial(L);
    t.meshes = ['', ' far'].map(s => { const m = new THREE.Mesh(speck(), mat); m.name = t.name + s; m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
    // the plan, the far mesh, the map
    const steps = planSteps(t, t.ground), plan = () => { if (!steps.next().done) this.tasks.unshift(plan); };
    this.tasks.push(plan, () => this._mesh(true), () => this.tasks.push(...mapJobs(t, this.map), () => { this.ready = true; this.moved(); }));
  }
  _mesh(far) {
    const t = this.t, b = builder(), T = townShapes(b, t), jobs = townJobs(b, T, t, t.ground, buildQuay, far), g = new THREE.BufferGeometry(), n = () => b.pos.length / 3; let nor;
    const floats = (k, list, size, short) => () => { g.setAttribute(k, short ? half(list, size) : new THREE.BufferAttribute(new Float32Array(list), size)); list.length = 0; };
    jobs.push(() => T.pad(), () => { nor = new Int8Array(n() * 4); for (let i = 0; i < n(); i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = Math.round(b.nor[i * 3 + k] * 127); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(n() * 2), 2, true)); b.nor.length = 0; },
      () => { g.setIndex(new THREE.BufferAttribute(n() > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1)); b.idx.length = 0; }, floats('aTint', b.tint, 4, true), floats('aHouse', T.own, 4), floats('position', b.pos, 3),
      () => {
        const m = t.meshes[far ? 1 : 0]; m.geometry.dispose(); m.geometry = g; if (!far) this.nearReady = true; this.shade(m);
      });
    this.tasks.unshift(...jobs);
  }
  // the sun is somewhere else (a new sky, a later hour): the shadows on the ground again, a few houses a frame
  moved(d = this.sun()) {
    if (!this.ready) return;
    const f = frameOf(this.t), flat = Math.hypot(d.x, d.z) || 1, at = { u: (d.x * f.ax + d.z * f.az) / flat, v: (d.z * f.ax - d.x * f.az) / flat, tan: d.y / flat };
    if (this.was && Math.abs(this.was.u - at.u) + Math.abs(this.was.v - at.v) + Math.abs(this.was.tan - at.tan) < 0.012 || this.was && this.was.tan < 0.06 && at.tan < 0.06) return;
    this.was = at; const next = this.next ??= new Uint8Array(this.map.length); next.set(this.map); this.dark = shadowJobs(next, this.casts ??= townCasts(this.t), at); this.dark.push(() => { this.map.set(next); this.tex.image.data = this.map; this.tex.needsUpdate = true; });      // (its numbers again: src/spent.js lets go of a picture's that was sent once, and this one was then sent empty: the chip refused it, and the town kept the shadows of the first sky it had seen)
  }
  step() { const f = this.tasks.length ? this.tasks.shift() : this.dark.shift(); f?.(); return !!f; }
  // `d` metres off, `seen` in the picture; most: thousandths of a second for what is still to be made
  see(d, seen, most, smooth) {
    // (behind the title, where there are 4 ms a frame for it, the town as it is from close to is made at once: made as one came near, its larger pieces were 5 to 11 ms of a frame of the flight each)
    if ((d < NEAR_SOON || most > 1 && !this.tasks.length) && !this.asked && this.ready) { this.asked = true; this._mesh(false); }
    if ((this.tasks.length || this.dark.length) && (d < 26000 || !this.ready)) { const t0 = performance.now(); while (this.step() && performance.now() - t0 < most); }
    const near = d < (smooth ? 900 : FAR) && this.nearReady; this.t.meshes[0].visible = seen && near; this.t.meshes[1].visible = seen && !near;
  }
  finish(near = true) { for (;;) { while (this.step()); if (!near || this.asked) return; this.asked = true; this._mesh(false); } }
}
