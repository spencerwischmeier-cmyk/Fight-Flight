// What a country builds its things with (`things(kit)` in its file), and what gives all of it back when it is left. x and z are metres from the country's middle everywhere.
//   THREE            three.js
//   heightAt(x, z)   metres of ground over the water (under 0: the bottom); lie(x, z): the ground's lean there [east, south]
//   builder()        plates, boxes and tubes into one list, as the towns and the airfield are built (src/base.js, builder): b.at(X, Z, height, cos, sin) in the WORLD's metres: kit.X(x), kit.Z(z)
//   mesh(b, { name, see })   one mesh of what a builder holds, in the islands' own material for built things: sun, hills' shadow, haze, clouds, lit windows. see: metres from which it is drawn (9,000)
//   add(object, { see, x, z, r })   anything else, hung on the country; drawn from `see` metres from x, z
//   lamp(x, y, z, colour [r, g, b], { size, blink, phase })   a light that shows after dark
//   each(f)          f(camera, time, dt) every frame while the country is up
//   uniforms         the light, sky, cloud and noise of the land's own shaders, for a material of one's own; lamps: { value }, how brightly lamps show under this sky
//   use(thing)       anything with dispose(), given back with the rest;   later(f): f() when it is left
//   scenery          an object: what is put into it stands on `game.scenery` while the country is up (scenery.dust = { wall, off })
//   solid(x, z, r, top)   what stands there is hit: a round thing r metres across the middle, its top so many metres over the water
import * as THREE from 'three';
import { MID, wrap } from './heights.js';
import { half, ways } from '../short-numbers.js';
import { stays } from '../spent.js';
import { InSight, tidying } from '../in-sight.js';
export class Kit {
  constructor(land, lend) {
    this.THREE = THREE; this.land = land; this.lend = lend; this.group = land.group; this.uniforms = lend.shared; this.lamps = lend.lamps; this.list = []; this.own = []; this.bye = []; this.every = []; this.lampList = []; this.solids = []; this.steps = []; this.scenery = {};
    this.heightAt = (x, z) => land.H.at(x, z); this.builder = lend.builder;
  }
  X(x) { return x + MID; }
  Z(z) { return z + MID; }
  lie(x, z, d = 10) { const h = this.heightAt; return [(h(x + d, z) - h(x - d, z)) / (2 * d), (h(x, z + d) - h(x, z - d)) / (2 * d)]; }
  material() { return this._mat ??= this.use(new THREE.ShaderMaterial(this.lend.builtLook())); }
  mesh(b, { name = 'things', see = 9000, material } = {}) {
    const n = b.pos.length / 3; if (!n) return null; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', ways(b.nor)); g.setAttribute('aTint', half(b.tint, 4)); if (b.own?.length) g.setAttribute('aHouse', new THREE.BufferAttribute(new Float32Array(b.own), 4));
    g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(n * 2).fill(255), 2, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx), 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material ?? this.material()), S = g.boundingSphere; m.name = name; m.frustumCulled = false; this.add(m, { see, x: S.center.x - MID, z: S.center.z - MID, r: S.radius }); const q = this.list.at(-1); q.shade = g; q.own = !!material; if (b.idx.length > 900) q.raw = { pos: b.pos, nor: b.nor, tint: b.tint, idx: b.idx }; stays(g.attributes.position); return m;      // (where its corners stand is asked again for every sky)
  }
  add(o, { see = 9000, x = o.position?.x ?? 0, z = o.position?.z ?? 0, r = 200 } = {}) { o.visible = false; this.group.add(o); this.list.push({ o, x, z, see, r }); return o; }
  use(t) { this.own.push(t); return t; }
  later(f) { this.bye.push(f); }
  each(f) { this.every.push(f); }
  lamp(x, y, z, colour, { size = 1, blink = 0, phase = 0 } = {}) { this.lampList.push([x + MID, y, z + MID, ...colour, size, blink, phase]); }
  solid(x, z, r, top) { this.solids.push({ x, z, r, top }); }
  // Each mesh of a builder is put in order, place by place, stout things before thin ones: of a railway forty kilometres long, or a town, only what is in the picture is drawn, and of what is far off no rail and no wire (src/in-sight.js)
  *sights() {
    for (const q of this.list) if (q.own && !q.still) q.raw = null;      // (a material of one's own may move its corners: only if whoever made it says `kit.list.at(-1).still = true`)
    for (const q of this.list) if (q.raw) {
      const { pos, nor, tint, idx } = q.raw; q.raw = null; const places = yield* tidying(pos, idx, 0, idx.length, { cell: Math.max(120, Math.min(500, q.r / 8)), nor, tint, clear: c => tint[c * 4 + 3] < -1.25 && tint[c * 4 + 3] > -1.9, glows: c => { const a = tint[c * 4 + 3]; return a > 0.02 && a <= 1 || a >= 4 && a < 6; } });
      const g = q.shade; yield; g.setIndex(new THREE.BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); q.sight = new InSight(q.o, places); yield;
    }
  }
  *finish() { yield* this.sights(); yield* this.shading(); if (this.lampList.length && this.lend.lampMesh) { const m = this.lend.lampMesh(this.lampList); this.group.add(m); this.lit = m; } yield; }
  // the hills' shadow on what stands there is the shadow on the ground it stands on
  *shading() {
    for (const q of this.list) if (q.shade) {
      const p = q.shade.attributes.position.array, s = q.shade.attributes.aShade, a = s.array; let x0 = 1e9, z0 = 1e9, l = 255, o = 255;
      for (let v = 0; v < s.count; v++) { const x = p[v * 3], z = p[v * 3 + 2]; if (Math.abs(x - x0) + Math.abs(z - z0) > 15) { x0 = x; z0 = z; l = this.land.litAt(x - MID, z - MID) * 255; o = this.land.openAt(x - MID, z - MID) * 255; } a[v * 2] = l; a[v * 2 + 1] = o; if (v % 6000 === 5999) yield; }
      s.needsUpdate = true; yield;
    }
  }
  see(camera, time) {
    const c = camera.position, dt = Math.min(0.1, Math.max(0, time - (this.time ?? time))); this.time = time; const e = camera.matrixWorld.elements;
    for (const q of this.list) { const x = wrap(q.x + MID - c.x), z = wrap(q.z + MID - c.z), d = Math.hypot(x, z); q.o.visible = d < q.see + q.r && (d < q.r + 400 || -(x * e[8] + z * e[10]) + q.r + 400 + c.y * Math.abs(e[9]) > 0); if (q.o.visible && q.sight) q.sight.see(); }
    if (this.lit) this.lit.visible = this.lamps.value > 0.001;
    for (const f of this.every) f(camera, time, dt);
  }
  gone() { for (const f of this.bye) try { f(); } catch (e) { console.warn(e); } for (const t of this.own) t.dispose?.(); this.list.length = this.own.length = this.bye.length = this.every.length = this.lampList.length = this.solids.length = 0; this._mat = this.lit = null; }
}
