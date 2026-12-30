// The houses of Halcyon on the page (act 7, TOWERS): three draws for all of them (boxes, round ones, gables), one shader (city-towers-look.js), and a list, written as he looks about, of which of them are in the picture: place by place, the nearest first (what
// stands behind a wall is not painted). Near by a lot has its houses, one by one, and what lies on the roofs; from afar one lump. What stands where: city-houses.js; what is hit: city-solid.js; who is in whose shadow: city-shade.js.   docs/CITY-TOWERS.md
//   build(kit)      the generator that city.js runs.   It puts on kit.scenery.city: houses (this), shade (city-shade.js: its uniforms are for everybody's shaders), charter (One Charter Place: below)
import { VERT, FRAG, LAMP_VERT, LAMP_FRAG, WIDE } from './city-towers-look.js';
import { housesIn, BOX, ROUND, GABLE, CHARTER } from './city-houses.js';
import { CHARTER_STANDS, topAt } from './city-solid.js';
import { Shade } from './city-shade.js';
import { CityLight } from '../city-light.js';
import { seenAt } from '../in-sight.js';
import { MID } from './heights.js';
import { game, on } from '../game.js';
const SEE = { small: 1500, near: 720, mid: 1600, low: 3800 }, PICTURE = 'art/city-fronts.webp', S = 512;

// ---- the three shapes: x and z from -1 to 1, y from 0 to 1. aFace: 0 a wall, 4 a flat roof, 5 a round wall, 6 a slope, 7 a gable's end; uv.x: how far along the wall
function shape(T, kind) {
  const pos = [], nor = [], uv = [], face = [], idx = [], quad = (p, n, f, u = [0, 1, 1, 0]) => { const o = pos.length / 3; p.forEach((q, i) => { pos.push(...q); nor.push(...(Array.isArray(n[0]) ? n[i] : n)); uv.push(u[i], 0); face.push(f); }); for (let i = 2; i < p.length; i++) idx.push(o, o + i - 1, o + i); };
  if (kind === ROUND) { const n = 20, at = (i, y) => [Math.cos(i / n * 2 * Math.PI), y, Math.sin(i / n * 2 * Math.PI)], way = i => [Math.cos(i / n * 2 * Math.PI), 0, Math.sin(i / n * 2 * Math.PI)]; for (let i = 0; i < n; i++) quad([at(i + 1, 0), at(i, 0), at(i, 1), at(i + 1, 1)], (q => [q, q, q, q])(way(i + 0.5)), 5, [(i + 1) / n, i / n, i / n, (i + 1) / n]); quad(Array.from({ length: n }, (_, i) => at(n - i, 1)), [0, 1, 0], 4, Array(n).fill(0)); }
  else {
    const y = kind === GABLE ? 0.5 : 1; quad([[-1, 0, 1], [1, 0, 1], [1, y, 1], [-1, y, 1]], [0, 0, 1], 0); quad([[1, 0, -1], [-1, 0, -1], [-1, y, -1], [1, y, -1]], [0, 0, -1], 0);
    if (kind === BOX) { quad([[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]], [1, 0, 0], 0); quad([[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]], [-1, 0, 0], 0); quad([[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [0, 1, 0], 4); }
    else { quad([[1, 0, 1], [1, 0, -1], [1, 0.5, -1], [1, 1, 0], [1, 0.5, 1]], [1, 0, 0], 7, [0, 1, 1, 0.5, 0]); quad([[-1, 0, -1], [-1, 0, 1], [-1, 0.5, 1], [-1, 1, 0], [-1, 0.5, -1]], [-1, 0, 0], 7, [0, 1, 1, 0.5, 0]); quad([[-1, 0.5, 1], [1, 0.5, 1], [1, 1, 0], [-1, 1, 0]], [0, 0, 1], 6); quad([[1, 0.5, -1], [-1, 0.5, -1], [-1, 1, 0], [1, 1, 0]], [0, 0, -1], 6); }
  }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(uv), 2)); g.setAttribute('aFace', new T.BufferAttribute(Float32Array.from(face), 1)); g.setIndex(idx); return g;
}

// the photographs, eight pictures of 512 one behind the other; until they are there a grey one
function* fronts(T, u, kit) {
  const make = (d, n) => { const t = new T.DataArrayTexture(d, n, n, 8); t.format = T.RGBAFormat; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  u.uFronts.value = make(new Uint8Array(8 * 4).fill(130), 1); yield; if (typeof Image === 'undefined') return; let gone = false; kit.later(() => { gone = true; u.uFronts.value?.dispose(); });
  const im = new Image(); im.src = PICTURE; const come = im.decode().then(async () => {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), all = new Uint8Array(S * S * 4 * 8);
    for (let k = 0; k < 8; k++) { if (gone) return; x.drawImage(im, k % 4 * S, (k >> 2) * S, S, S, 0, 0, S, S); all.set(x.getImageData(0, 0, S, S).data, k * S * S * 4); await new Promise(r => setTimeout(r, 0)); }
    if (gone) return; const t = make(all, S), was = u.uFronts.value; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; kit.lend.renderer.initTexture?.(t); u.uFronts.value = t; was.dispose(); c.width = c.height = 1;
  }, e => console.warn('the fronts of the houses', e)); yield Promise.race([come, new Promise(r => setTimeout(r, 6000))]);
}

export class Houses {
  constructor(kit) { this.kit = kit; this.T = kit.THREE; this.drawn = { pieces: 0, triangles: 0, places: 0 }; this.awake = 1; }
  *making() {
    const { kit, T } = this, K = this.K = yield* housesIn((x, z) => kit.heightAt(x, z)); yield; const H = Math.ceil(K.n / WIDE), D = new Float32Array(WIDE * 2 * H * 4); D.set(K.P); K.P = null; topAt(0, 0); yield;
    const parts = this.parts = new T.DataTexture(D, WIDE * 2, H, T.RGBAFormat, T.FloatType); parts.minFilter = parts.magFilter = T.NearestFilter; parts.needsUpdate = true; parts.onUpdate = () => { parts.image.data = null; parts.onUpdate = null; }; kit.use(parts); yield;
    const city = kit.scenery.city ??= {}; city.lights ??= new CityLight(); city.houses = this; const shade = this.shade = city.shade = new Shade(T); kit.use(shade); kit.use({ dispose() { } });
    const v = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) }), u = this.u = { ...kit.uniforms, uEye: kit.land.u.uEye, uLamps: kit.lamps, ...city.lights.uniforms, ...shade.uniforms, uParts: { value: parts }, uFronts: { value: null }, uAwake: { value: 1 }, uJet: v(0, -999, 0), uJetF: v(0, 0, -1), uJetR: v(1, 0, 0), uJetFire: { value: 0 }, uTimber: { value: new T.Vector4(1, 0, 0, 1) }, uTimberAt: v(CHARTER.x, 11, CHARTER.z), uStump: { value: 1 } };
    yield* fronts(T, u, kit); const mat = this.mat = kit.use(new T.ShaderMaterial({ name: 'houses', vertexShader: VERT, fragmentShader: FRAG, uniforms: u })); yield;
    const many = [0, 0, 0]; for (const c of K.chunks) for (const r of c.runs) many[r.shape] += r.to - r.from;
    this.draws = [BOX, ROUND, GABLE].map(k => { const g = kit.use(shape(T, k)), a = new T.InstancedBufferAttribute(new Float32Array(Math.min(many[k], 26000)), 1); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aWhich', a); g.instanceCount = 0; const m = new T.Mesh(g, mat); m.name = ['houses', 'round houses', 'gables'][k]; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -1; m.visible = false; kit.group.add(m); return { m, g, a, n: 0, tri: g.index.count / 3 }; }); yield;
    { // the red lamps on the roofs: points that go out with their quarter
      const L = K.lamps.filter(l => l[3] > 0 || l[1] > 170), g = kit.use(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(L.flatMap(l => [l[0], l[1], l[2]])), 3)); g.setAttribute('aHow', new T.BufferAttribute(Float32Array.from(L.map(l => l[3])), 1));
      const m = new T.Points(g, kit.use(new T.ShaderMaterial({ name: 'roof lamps', vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG, uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); m.name = 'roof lamps'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 30; kit.group.add(m); this.roofs = m; } yield;
    this.order = K.chunks.map((c, i) => i); this.far = new Float32Array(K.chunks.length); this.mark = 0; this.jet = { p: new T.Vector3(), f: new T.Vector3(), r: new T.Vector3() };
    kit.each((camera, time, dt) => this.see(camera, dt)); kit.later(() => { CHARTER_STANDS.value = 1; });
    // (it is felled in mission 67: after that one, and in a free flight once he has done it, its stump stands there; in 67 the mission has it in hand)
    { const AFTER = ['candlepower', 'wide-load', 'the-crown'], done = () => !!game.missions?.list?.find?.(m => m.id === 'timber')?.best, set = id => { if (id !== 'timber') this.charter(id ? !AFTER.includes(id) : !done()); }; set(game.missions?.run?.mission?.id ?? null); const off = [on('mission:start', m => set(m?.id)), on('begin', o => { if (o?.mode !== 'mission') set(null); })]; kit.later(() => { for (const f of off) f?.(); }); }
  }
  // One Charter Place: stands (true), is gone but for its stump (false); or as it leans: fell(which way it goes: x, z; how far, radians; at: its hinge, metres from the middle; foot: how much of its lowest ninety metres still stands)
  charter(stands) { const v = stands ? 1 : 0, T = this.u.uTimber.value; T.set(1, 0, 0, stands ? 1 : 0.7); this.u.uStump.value = stands ? 1 : 0.2; if (CHARTER_STANDS.value !== v) { CHARTER_STANDS.value = v; this.shade.again(); } }
  fell(x, z, angle, at, foot = 1) { this.u.uStump.value = foot; this.u.uTimber.value.set(x, z, angle, 1); if (at) this.u.uTimberAt.value.set(...at); }
  see(camera, dt) {
    const K = this.K, L = K.chunks, F = this.far, O = this.order, c = camera.position; this.shade.follow(this.kit.lend.sun()); this.u.uAwake.value = this.awake; this.roofs.visible = this.kit.lamps.value > 0.05;
    // which places are in the picture, and how far off (the order hardly changes from frame to frame: sorted by moving each to its place)
    let mark = 17; for (let i = 0; i < L.length; i++) { const p = L[i]; let d = seenAt(p.x + MID, p.y, p.z + MID, p.r + 10); if (d >= 0) { d = Math.max(0, Math.hypot(d, 0) - p.r); if (d > SEE.low && p.y1 - p.y0 < 60) d = -1; } F[i] = d < 0 ? 1e9 : d; }
    for (let i = 1; i < O.length; i++) { const k = O[i], f = F[k]; let j = i - 1; while (j >= 0 && F[O[j]] > f) { O[j + 1] = O[j]; j--; } O[j + 1] = k; }
    for (let i = 0; i < O.length && F[O[i]] < 1e9; i++) { const f = F[O[i]]; mark = (Math.imul(mark, 31) + O[i] * 4 + (f < SEE.near ? 0 : f < SEE.small ? 1 : f < SEE.mid ? 2 : 3)) | 0; }
    if (mark !== this.mark) {
      this.mark = mark; for (const d of this.draws) d.n = 0; let places = 0;
      for (let i = 0; i < O.length; i++) { const k = O[i], f = F[k]; if (f >= 1e9) break; places++; for (const r of L[k].runs) { if (r.cls === 1 ? f > SEE.small : r.cls === 2 ? f > SEE.near : r.cls === 3 ? f <= SEE.near || f > SEE.mid : r.cls === 4 ? f <= SEE.mid : r.cls === 5 ? f <= SEE.near : false) continue; const d = this.draws[r.shape], a = d.a.array; for (let q = r.from; q < r.to && d.n < a.length; q++) a[d.n++] = q; } }
      let all = 0, tri = 0; for (const d of this.draws) { d.g.instanceCount = d.n; d.m.visible = d.n > 0; if (d.n) { d.a.clearUpdateRanges(); d.a.addUpdateRange(0, d.n); d.a.needsUpdate = true; } all += d.n; tri += d.n * d.tri; } this.drawn.pieces = all; this.drawn.triangles = tri; this.drawn.places = places;
    }
    // his own aircraft, for the glass
    const f = game.flight, u = this.u; if (f?.pos && game.started !== false) { u.uJet.value.set(f.pos.x - MID, f.pos.y, f.pos.z - MID); u.uJetF.value.copy(f.forward); if (f.right) u.uJetR.value.copy(f.right); u.uJetFire.value += ((0.12 + 0.9 * (f.spool ?? 0)) - u.uJetFire.value) * Math.min(1, dt * 4); }
  }
}
export function* build(kit) { if (!kit.land.u) return; const H = new Houses(kit); yield* H.making(); }
export { SHADERS } from './city-towers-look.js';
