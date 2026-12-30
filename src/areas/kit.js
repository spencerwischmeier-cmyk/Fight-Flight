// What a country builds its things with (`things(kit)` in its file), and what gives all of it back when it is left. x and z are metres from the country's middle everywhere.
//   THREE            three.js
//   heightAt(x, z)   metres of ground over the water (under 0: the bottom); lie(x, z): the ground's lean there [east, south]
//   builder()        plates, boxes and tubes into one list, as the towns and the airfield are built (src/base.js, builder): b.at(X, Z, height, cos, sin) in the WORLD's metres: kit.X(x), kit.Z(z)
//   mesh(b, { name, see })   one mesh of what a builder holds, in the islands' own material for built things: sun, hills' shadow, haze, clouds, lit windows. see: metres from which it is drawn (9,000)
//   add(object, { see, x, z, r })   anything else, hung on the country; drawn from `see` metres from x, z
//   lamp(x, y, z, colour [r, g, b], { size, blink, phase })   a light that shows after dark
//   spray({ x, z, y, wide, high })   the cloud that stands at the foot of a fall, y metres over the water, so wide and so high (all of a country's are one draw)
//   each(f)          f(camera, time, dt) every frame while the country is up
//   uniforms         the light, sky, cloud and noise of the land's own shaders, for a material of one's own; lamps: { value }, how brightly lamps show under this sky
//   use(thing)       anything with dispose(), given back with the rest;   later(f): f() when it is left
//   scenery          an object: what is put into it stands on `game.scenery` while the country is up (scenery.dust = { wall, off })
//   solid(x, z, r, top)   what stands there is hit: a round thing r metres across the middle, its top so many metres over the water
import * as THREE from 'three';
import { MID, wrap } from './heights.js';
import { half, ways } from '../short-numbers.js';
import { stays } from '../spent.js';
import { InSight, tidying, seenAt } from '../in-sight.js';
import { SPRAY_VERT, SPRAY_FRAG } from './giant.js';
import { veiled } from './cloud-sea.js';
export class Kit {
  constructor(land, lend) {
    this.THREE = THREE; this.land = land; this.lend = lend; this.group = land.group; this.uniforms = lend.shared; this.lamps = lend.lamps; this.list = []; this.own = []; this.bye = []; this.every = []; this.lampList = []; this.solids = []; this.sprays = []; this.steps = []; this.scenery = {};
    this.sea = Object.values(land.A?.sky ?? {}).some(s => s.cloud?.sea) || !!land.A?.towers;      // (a country with a sea of cloud in its valleys: whatever is built in it goes into that: cloud-sea.js)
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
  use(t) { this.own.push(t); return this.sea ? veiled(t, this.uniforms, THREE) : t; }
  later(f) { this.bye.push(f); }
  each(f) { this.every.push(f); }
  lamp(x, y, z, colour, { size = 1, blink = 0, phase = 0 } = {}) { this.lampList.push([x + MID, y, z + MID, ...colour, size, blink, phase]); }
  spray(o) { this.sprays.push(o); }
  // (soft cards that rise, grow and drift off, each over and over: the shader of a giant's dust, giant.js, with a clock that goes round)
  _spray() {
    if (!this.sprays.length || !this.land.u) return; const at = [], how = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const o of this.sprays) for (let k = 0, n = Math.min(44, 8 + Math.round(o.wide / 9)); k < n; k++) { const life = 9 + 9 * r(), low = k % 3 === 0; const off = r() - 0.5; at.push(o.x + off * o.wide * (low ? 1.5 : 1.05), o.y + 0.02 * o.high, o.z + (r() - 0.25) * (low ? 1.0 * o.wide + 60 : 0.35 * o.wide + 20), life * k / n + r()); how.push(o.high * (low ? 0.8 + 0.7 * r() : (1.0 + 1.3 * r()) * (1.15 - 2.6 * off * off)), life, r(), 0); }      // (some lie low and wide on the pool, the others stand up out of it)
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.of(0, 1, 2, 0, 2, 3), 1)); g.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(how), 4)); g.instanceCount = at.length / 4;
    const m = new THREE.Mesh(g, this.use(new THREE.ShaderMaterial({ name: 'spray', uniforms: { ...this.land.u, uWindOf: { value: new THREE.Vector3(2.0, 0.60, 4.5) }, uDust: { value: new THREE.Vector3(0.92, 0.94, 0.95) }, uBack: { value: new THREE.Vector4() } }, vertexShader: SPRAY_VERT, fragmentShader: SPRAY_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })));
    m.name = 'spray'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; this.group.add(m);
  }
  solid(x, z, r, top) { this.solids.push({ x, z, r, top }); }
  // Each mesh of a builder is put in order, place by place, stout things before thin ones: of a railway forty kilometres long, or a town, only what is in the picture is drawn, and of what is far off no rail and no wire (src/in-sight.js)
  *sights() {
    for (const q of this.list) if (q.own && !q.still) q.raw = null;      // (a material of one's own may move its corners: only if whoever made it says `kit.list.at(-1).still = true`)
    for (const q of this.list) if (q.raw) {
      const { pos, nor, tint, idx } = q.raw; q.raw = null; const places = yield* tidying(pos, idx, 0, idx.length, { cell: Math.max(120, Math.min(500, q.r / 8)), nor, tint, clear: c => tint[c * 4 + 3] < -1.25 && tint[c * 4 + 3] > -1.9, glows: c => { const a = tint[c * 4 + 3]; return a > 0.02 && a <= 1 || a >= 4 && a < 6; } });
      const g = q.shade; yield; g.setIndex(new THREE.BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); q.sight = new InSight(q.o, places); yield;
    }
  }
  *finish() { this._spray(); yield; yield* this.sights(); yield* this.shading(); if (this.lampList.length && this.lend.lampMesh) { const m = this.lend.lampMesh(this.lampList); this.group.add(m); this.lit = m; } yield; }
  // the hills' shadow on what stands there is the shadow on the ground it stands on
  *shading() {
    for (const q of this.list) if (q.shade) {
      const p = q.shade.attributes.position.array, s = q.shade.attributes.aShade, a = s.array; let x0 = 1e9, z0 = 1e9, l = 255, o = 255;
      for (let v = 0; v < s.count; v++) { const x = p[v * 3], z = p[v * 3 + 2]; if (Math.abs(x - x0) + Math.abs(z - z0) > 15) { x0 = x; z0 = z; l = this.land.litAt(x - MID, z - MID) * 255; o = this.land.openAt(x - MID, z - MID) * 255; const roof = this.land.it?.area?.under; if (roof && roof(wrap(x - MID), wrap(z - MID), p[v * 3 + 1] + 3) !== null) { l = 0; o = 60; } }          // (under a mountain: no sun, and little of the sky)
        a[v * 2] = l; a[v * 2 + 1] = o; if (v % 6000 === 5999) yield; }
      s.needsUpdate = true; yield;
    }
  }
  see(camera, time) {
    const c = camera.position, dt = Math.min(0.1, Math.max(0, time - (this.time ?? time))); this.time = time; const e = camera.matrixWorld.elements;
    for (const q of this.list) { const x = wrap(q.x + MID - c.x), z = wrap(q.z + MID - c.z), d = Math.hypot(x, z); q.o.visible = d < q.see + q.r && q.hid !== true && (d < q.r + 400 || -(x * e[8] + z * e[10]) + q.r + 400 + c.y * Math.abs(e[9]) > 0); if (q.o.visible && q.sight) q.sight.see(); }
    if (this.land.A.high && this.land.H.whole && !this.land.nohide) this._behind(c);
    if (this.lit) this.lit.visible = this.lamps.value > 0.001;
    for (const f of this.every) f(camera, time, dt);
  }
  // something long (a viaduct): it is hidden if all of these places [x, y over the sea, z] are
  hides(name, pts) { const q = this.list.find(q => q.o.name === name); if (q && !q.sight) q.pts = pts; }
  // Between high mountains most of what is built stands behind one: a place that the ground hides is not drawn. Some of them are looked at in every frame, in turn (a third of a millisecond at most), and each a little before it comes out
  _behind(c) {
    const B = this.back ??= { x: 0, z: 0, i: 0, list: null, n: 0 }; if (!B.list || B.n !== this.list.length) { B.n = this.list.length; B.list = []; for (const q of this.list) if (q.sight) { for (const p of q.sight.places) if (p.r < 700) B.list.push(p); } else if (q.pts) { q.hid = false; B.list.push({ q, pts: q.pts }); } else if (q.r < 700) { q.hid = false; B.list.push({ q, x: q.x + MID, z: q.z + MID, r: q.r, y: this.heightAt(q.x, q.z) }); } }
    const L = B.list, jump = Math.abs(wrap(c.x - B.x)) + Math.abs(wrap(c.z - B.z)) > 250; B.x = c.x; B.z = c.z; if (jump) for (const p of L) { p.hid = false; if (p.q) p.q.hid = false; }
    const A = this.land.A, hole = !!A.under && A.under(wrap(c.x - MID), wrap(c.z - MID), c.y) !== null; if (hole) { const W = this.land.framed ? this.land.win : null; for (const p of L) { let hid = false; if (W && p.pts) { hid = true; for (let m = 0; m < p.pts.length && hid; m++) { const t = p.pts[m], dx = wrap(t[0] + MID - c.x), dy = t[1] - c.y, dz = wrap(t[2] + MID - c.z); let out = false; for (let k = 0; k < 12 && !out; k += 3) out = W[k] * dx + W[k + 1] * dy + W[k + 2] * dz < -160; hid = out; } } else if (W && !(p.inner ??= A.under(wrap(p.x - MID), wrap(p.z - MID), p.y + 8) !== null)) { const dx = wrap(p.x - c.x), dy = p.y - c.y, dz = wrap(p.z - c.z), r = p.r + 40; for (let k = 0; k < 12 && !hid; k += 3) hid = W[k] * dx + W[k + 1] * dy + W[k + 2] * dz < -r; } p.hid = hid; if (p.q) p.q.hid = hid; } return; }          // (out of a tunnel's mouth one sees what the grid takes for hidden)
    if (!L.length) return; let cost = jump ? 60000 : 9000; for (let k = 0; k < L.length && cost > 0; k++) {
      B.i = (B.i + 1) % L.length; const p = L[B.i]; if (p.pts) { let hid = true; for (let m = 0; m < p.pts.length && hid; m++) { const t = p.pts[m], x = wrap(t[0] + MID - c.x), z = wrap(t[2] + MID - c.z), d = Math.hypot(x, z); cost -= 26; hid = d > 600 && this._under(c, x, t[1], z, d); } p.q.hid = hid; continue; } if (p.q && Math.abs(p.q.x + MID - p.x) + Math.abs(p.q.z + MID - p.z) > 1) { p.x = p.q.x + MID; p.z = p.q.z + MID; p.y = this.heightAt(p.q.x, p.q.z); } const dx = wrap(p.x - c.x), dz = wrap(p.z - c.z), d = Math.hypot(dx, dz); let hid = false; cost -= 4;
      if (d > p.r + 350 && d < 30000) { if (!p.q && seenAt(p.x, p.y, p.z, p.r + 60) < 0) continue; const top = p.y + (p.q ? Math.min(260, p.r) : p.r * 0.85), sx = -dz / d * p.r, sz = dx / d * p.r; cost -= 80; hid = this._under(c, dx, top, dz, d) && this._under(c, dx + sx, top, dz + sz, d) && this._under(c, dx - sx, top, dz - sz, d); }
      p.hid = hid; if (p.q) p.q.hid = hid;
    }
  }
  // is there ground in the way from the eye to a place dx, dz metres off and y high? (the grid's own points, the nearest one: twelve metres of doubt)
  _under(c, dx, y, dz, d) {
    const H = this.land.H, G = H.near, n = H.n, one = 1 / H.cell, x0 = wrap(c.x - MID) + H.half, z0 = wrap(c.z - MID) + H.half, lo = H.lo - 14, step = H.step, stop = 1 - Math.min(0.5, 90 / d), dy = y - c.y, by = Math.max(1 / 220, 55 / d);
    for (let t = Math.min(0.2, 200 / d); t < stop; t += by) { const i = (x0 + dx * t) * one + 0.5 | 0, j = (z0 + dz * t) * one + 0.5 | 0; if (i >= 0 && j >= 0 && i < n && j < n && lo + G[j * n + i] * step > c.y + dy * t) return true; } return false;
  }
  gone() { for (const f of this.bye) try { f(); } catch (e) { console.warn(e); } for (const t of this.own) t.dispose?.(); this.list.length = this.own.length = this.bye.length = this.every.length = this.lampList.length = this.solids.length = this.sprays.length = 0; this._mat = this.lit = null; }
}
