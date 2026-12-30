// The houses of the Charterlands on the page (act 8, SIGNET): the capital, its suburbs, the villages: ten shapes, one shader (charter-city-look.js), and a list, written as he looks about, of which of them are in the picture, place by place, the nearest first.
// Near by a block has its houses, one by one; then each of its four rows is a roof; then it is one ring of roofs; from afar a lump; from the horizon every third lump, and the spires. What stands where: charter-houses.js; what is hit: charter-solid.js; who is in whose shadow: charter-shade.js.
//   build(kit)      the generator that charter.js runs (PARTS).   It puts on kit.scenery.charter: city (this), shade (its uniforms are for everybody's shaders), bells and gate (charter-walls.js), wake(i, metres, down) the waking of a quarter (78), awake: how many windows burn by themselves at night (1; 0: nobody is up)
import { VERT, FRAG, WIDE } from './charter-city-look.js';
import { housesIn, solids, bellOf, BOX, ROUND, GABLE, HOUSE, STEP, RING, LUMP, SPIRE, DOME, TENT } from './charter-houses.js';
import { stands, first } from './charter-solid.js';
import { Shade } from './charter-shade.js';
import { BELLS } from './charter-plan.js';
import { seenAt } from '../in-sight.js';
import { MID } from './heights.js';
import { game } from '../game.js';
// (metres from the nearest edge of a place: small things, houses one by one, rows, rings, lumps, and what stands by itself out there)
const SEE = { small: 1100, near: 170, mid: 1000, ring: 2600, lump: 5200, thing: 4800 }, PICTURE = 'art/charter-fronts.webp', S = 512;
const shown = (cls, f) => cls === 0 || (cls === 1 ? f <= SEE.small : cls === 2 ? f <= SEE.near : cls === 3 ? f > SEE.near && f <= SEE.mid : cls === 4 ? f > SEE.mid && f <= SEE.ring : cls === 5 ? f > SEE.ring && f <= SEE.lump : cls === 6 ? f > SEE.lump : f > (SEE.ring) && f <= SEE.thing);
const step = f => (f <= SEE.near ? 0 : f <= SEE.mid ? 1 : f <= SEE.small ? 2 : f <= SEE.ring ? 3 : f <= SEE.thing ? 4 : f <= SEE.lump ? 5 : 6);

// ---- the shapes: x and z from -1 to 1. aHow: which face, how its height is told (charter-city-look.js); uv.x: how far along the wall; uv.y: how many half rows' depth it lies in from the edge (RING, LUMP)
function shape(T, kind) {
  const pos = [], nor = [], uv = [], how = [], idx = [];
  const quad = (p, n, f, m = 0, u = [0, 1, 1, 0], inn = [0, 0, 0, 0]) => { const o = pos.length / 3; p.forEach((q, i) => { pos.push(...q); nor.push(...(Array.isArray(n[0]) ? n[i] : n)); uv.push(u[i] ?? 0, inn[i] ?? 0); how.push(f, m); }); for (let i = 2; i < p.length; i++) idx.push(o, o + i - 1, o + i); };
  const walls = (y, m, ends = true) => { quad([[-1, 0, 1], [1, 0, 1], [1, y, 1], [-1, y, 1]], [0, 0, 1], 0, m); quad([[1, 0, -1], [-1, 0, -1], [-1, y, -1], [1, y, -1]], [0, 0, -1], 0, m); if (ends) { quad([[1, 0, 1], [1, 0, -1], [1, y, -1], [1, y, 1]], [1, 0, 0], 0, m); quad([[-1, 0, -1], [-1, 0, 1], [-1, y, 1], [-1, y, -1]], [-1, 0, 0], 0, m); } };
  const chimney = (x, z, w, d, y0, y1, m) => { const a = x - w, b = x + w, c = z - d, e = z + d; quad([[a, y0, e], [b, y0, e], [b, y1, e], [a, y1, e]], [0, 0, 1], 9, m); quad([[b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c]], [0, 0, -1], 9, m); quad([[b, y0, e], [b, y0, c], [b, y1, c], [b, y1, e]], [1, 0, 0], 9, m); quad([[a, y0, c], [a, y0, e], [a, y1, e], [a, y1, c]], [-1, 0, 0], 9, m); quad([[a, y1, e], [b, y1, e], [b, y1, c], [a, y1, c]], [0, 1, 0], 9, m); };
  if (kind === ROUND) { const n = 12, at = (i, y) => [Math.cos(i / n * 2 * Math.PI), y, Math.sin(i / n * 2 * Math.PI)]; for (let i = 0; i < n; i++) { const w = at(i + 0.5, 0); quad([at(i + 1, 0), at(i, 0), at(i, 1), at(i + 1, 1)], w, 5, 0, [(i + 1) / n, i / n, i / n, (i + 1) / n]); } quad(Array.from({ length: n }, (_, i) => at(n - i, 1)), [0, 1, 0], 4); }
  else if (kind === SPIRE) { const n = 8, at = i => [Math.cos((i + 0.5) / n * 2 * Math.PI) * 1.05, 0, Math.sin((i + 0.5) / n * 2 * Math.PI) * 1.05]; for (let i = 0; i < n; i++) quad([at(i + 1), at(i), [0, 1, 0]], [Math.cos((i + 1) / n * 2 * Math.PI), 0, Math.sin((i + 1) / n * 2 * Math.PI)], 14, 0, [(i + 1) / n, i / n, (i + 0.5) / n]); }
  else if (kind === DOME) { const n = 14, r = [[1, 0], [0.93, 0.36], [0.72, 0.68], [0.38, 0.92]], at = (i, k) => [Math.cos(i / n * 2 * Math.PI) * r[k][0], r[k][1], Math.sin(i / n * 2 * Math.PI) * r[k][0]]; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI; for (let k = 0; k < 3; k++) { const up = (r[k][1] + r[k + 1][1]) / 2, q = Math.sqrt(1 - up * up); quad([at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1)], [Math.cos(a) * q, up, Math.sin(a) * q], 15, 0, [(i + 1) / n, i / n, i / n, (i + 1) / n]); } } quad(Array.from({ length: n }, (_, i) => at(n - i, 3)), [0, 1, 0], 15); }
  else if (kind === BOX) { walls(1, 0); quad([[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [0, 1, 0], 4); }
  else if (kind === STEP) {      // its gable to the street, in steps
    walls(1, 2); for (const s of [1, -1]) quad([[s, 1, s], [s, 1, -s], [0, 2, -s], [0, 2, s]], [s, 0, 0], 10, 2, [0, 1, 1, 0]);
    const W = [1.0, 0.76, 0.52, 0.28], Y = [1.0, 1.42, 1.68, 1.94, 2.22]; for (const z of [1.02, 0.94]) for (let k = 0; k < 4; k++) { const n = z > 1 ? 1 : -1, w = W[k] * n; quad([[-w, k ? Y[k] : 1, z], [w, k ? Y[k] : 1, z], [w, Y[k + 1], z], [-w, Y[k + 1], z]], [0, 0, n], 12, 2, [0.5 - w / 2, 0.5 + w / 2, 0.5 + w / 2, 0.5 - w / 2]); } quad([[1, 1, -1], [-1, 1, -1], [0, 2, -1]], [0, 0, -1], 7, 2, [0, 1, 0.5]); chimney(0.45, -0.3, 0.14, 0.09, 1.3, 2.35, 2);
  } else if (kind === RING || kind === LUMP) {
    const lump = kind === LUMP; walls(1, 3); for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const tx = nz || 0, tz = -nx || 0, P = (t, y) => [nx + tx * t, y, nz + tz * t]; quad([P(-1, 1), P(1, 1), P(1, 2), P(-1, 2)], [nx, 0, nz], 11, 3, [0, 1, 1, 0], [0, 0, 1, 1]); if (!lump) quad([P(-1, 2), P(1, 2), P(1, 1), P(-1, 1)], [-nx, 0, -nz], 11, 3, [0, 1, 1, 0], [1, 1, 2, 2]); }
    if (lump) quad([[-1, 1.86, 1], [1, 1.86, 1], [1, 1.86, -1], [-1, 1.86, -1]], [0, 1, 0], 13, 3, [0, 1, 1, 0], [1, 1, 1, 1]);
  } else {
    walls(1, 1, false); quad([[-1, 1, 1], [1, 1, 1], [1, 2, 0], [-1, 2, 0]], [0, 0, 1], 6, 1); quad([[1, 1, -1], [-1, 1, -1], [-1, 2, 0], [1, 2, 0]], [0, 0, -1], 6, 1);
    if (kind !== TENT) { quad([[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 2, 0], [1, 1, 1]], [1, 0, 0], 7, 1, [0, 1, 1, 0.5, 0]); quad([[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 2, 0], [-1, 1, -1]], [-1, 0, 0], 7, 1, [0, 1, 1, 0.5, 0]); }
    if (kind === HOUSE) {      // two dormers to the street, one to the yard, a chimney
      for (const [x, s] of [[-0.45, 1], [0.45, 1], [0.1, -1]]) { const w = 0.17, z0 = 0.80 * s, z1 = 0.32 * s, y0 = 1.18, y1 = 1.66; quad([[x - w * s, y0, z0], [x + w * s, y0, z0], [x + w * s, y1, z0], [x - w * s, y1, z0]], [0, 0, s], 8, 1); quad([[x - w * 1.15 * s, y1, z0 * 1.05], [x + w * 1.15 * s, y1, z0 * 1.05], [x + w * 1.15 * s, y1 + 0.05, z1], [x - w * 1.15 * s, y1 + 0.05, z1]], [0, 1, 0], 6, 1); for (const q of [-1, 1]) { const X = x + w * q; quad(q * s > 0 ? [[X, y0, z0], [X, y1, z1], [X, y1, z0]] : [[X, y0, z0], [X, y1, z0], [X, y1, z1]], [q, 0, 0], 9, 1); } }
      chimney(0.86, 0.06, 0.09, 0.10, 1.6, 2.32, 1);
    }
  }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(uv), 2)); g.setAttribute('aHow', new T.BufferAttribute(Float32Array.from(how), 2)); g.setIndex(idx); return g;
}

// the photographs, eight pictures of 512 one behind the other; until they are there a grey one
function* fronts(T, u, kit) {
  const make = (d, n) => { const t = new T.DataArrayTexture(d, n, n, 8); t.format = T.RGBAFormat; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  u.uFronts.value = make(new Uint8Array(8 * 4).fill(130), 1); yield; if (typeof Image === 'undefined') return; let gone = false; kit.later(() => { gone = true; u.uFronts.value?.dispose(); });
  const im = new Image(); im.src = PICTURE; const come = im.decode().then(async () => {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), all = new Uint8Array(S * S * 4 * 8);
    for (let k = 0; k < 8; k++) { if (gone) return; x.drawImage(im, k % 4 * S, (k >> 2) * S, S, S, 0, 0, S, S); all.set(x.getImageData(0, 0, S, S).data, k * S * S * 4); await new Promise(r => setTimeout(r, 0)); }
    if (gone) return; const t = make(all, S), was = u.uFronts.value; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; kit.lend.renderer.initTexture?.(t); u.uFronts.value = t; was.dispose(); c.width = c.height = 1;
  }, e => console.warn('the fronts of Signet', e)); yield Promise.race([come, new Promise(r => setTimeout(r, 6000))]);
}
/** what of the city is hit (needs no page: `first` lays it when somebody asks). ground(x, z): metres over the water */
export const lay = ground => first(() => stands('signet', solids(ground)));

export class Signet {
  constructor(kit) { this.kit = kit; this.T = kit.THREE; this.drawn = { pieces: 0, triangles: 0, places: 0 }; this.awake = 1; }
  *making() {
    const { kit, T } = this, K = this.K = yield* housesIn((x, z) => kit.heightAt(x, z)); yield; const H = Math.ceil(K.n / WIDE), D = new Float32Array(WIDE * 2 * H * 4); D.set(K.P); K.P = null; yield;
    const parts = new T.DataTexture(D, WIDE * 2, H, T.RGBAFormat, T.FloatType); parts.minFilter = parts.magFilter = T.NearestFilter; parts.needsUpdate = true; parts.onUpdate = () => { parts.image.data = null; parts.onUpdate = null; }; kit.use(parts); yield;
    const C = kit.scenery.charter ??= {}; C.city = this; const shade = this.shade = C.shade = new Shade(T); kit.use(shade); this.bells = Array.from({ length: 7 }, (_, i) => new T.Vector4(BELLS[i].x, BELLS[i].z, -1, 0)); C.wake = (i, metres, down = 0) => { this.bells[i].z = metres; this.bells[i].w = down; }; C.bellOf = i => bellOf(BELLS[i]);
    const u = this.u = { ...kit.uniforms, uEye: kit.land.u.uEye, uLamps: kit.lamps, ...shade.uniforms, uParts: { value: parts }, uFronts: { value: null }, uAwake: { value: 1 }, uWetRoof: { value: 0 }, uBells: { value: this.bells } };
    yield* fronts(T, u, kit); const mat = this.mat = kit.use(new T.ShaderMaterial({ name: 'houses of Signet', vertexShader: VERT, fragmentShader: FRAG, uniforms: u })); yield;
    const many = Array(10).fill(0); for (const c of K.chunks) for (const r of c.runs) many[r.shape] += r.to - r.from; const names = ['boxes', 'round towers', 'gables', 'houses', 'stepped gables', 'blocks', 'blocks afar', 'spires', 'domes', 'rows afar'];
    this.draws = names.map((name, k) => { const g = kit.use(shape(T, k)), a = new T.InstancedBufferAttribute(new Float32Array(Math.min(many[k], 9000)), 1); a.setUsage(T.DynamicDrawUsage); g.setAttribute('aWhich', a); g.instanceCount = 0; const m = new T.Mesh(g, mat); m.name = 'Signet: ' + name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -1; m.visible = false; kit.group.add(m); return { m, g, a, n: 0, tri: g.index.count / 3 }; }); yield;
    this.order = K.chunks.map((c, i) => i); this.far = new Float32Array(K.chunks.length); this.mark = 0; lay((x, z) => kit.heightAt(x, z)); kit.each((camera, time, dt) => this.see(camera, dt)); yield;
  }
  see(camera, dt) {
    const K = this.K, L = K.chunks, F = this.far, O = this.order; this.shade.follow(this.kit.lend.sun()); const u = this.u; u.uAwake.value = this.awake; u.uWetRoof.value += (Math.min(1, 1.4 * (game.scenery?.rain ?? 0)) - u.uWetRoof.value) * 0.02;
    // which places are in the picture, and how far off (the order hardly changes from frame to frame: sorted by moving each to its place)
    let mark = 17; for (let i = 0; i < L.length; i++) { const p = L[i]; let d = seenAt(p.x + MID, p.y, p.z + MID, p.r + 10); F[i] = d < 0 ? 1e9 : Math.max(0, d - p.flat); }
    for (let i = 1; i < O.length; i++) { const k = O[i], f = F[k]; let j = i - 1; while (j >= 0 && F[O[j]] > f) { O[j + 1] = O[j]; j--; } O[j + 1] = k; }
    for (let i = 0; i < O.length && F[O[i]] < 1e9; i++) mark = (Math.imul(mark, 31) + O[i] * 8 + step(F[O[i]])) | 0;
    if (mark === this.mark) return; this.mark = mark; for (const d of this.draws) d.n = 0; let places = 0;
    for (let i = 0; i < O.length; i++) { const k = O[i], f = F[k]; if (f >= 1e9) break; places++; const R = L[k].runs; for (let j = 0; j < R.length; j++) { const r = R[j]; if (!shown(r.cls, f)) continue; const d = this.draws[r.shape], a = d.a.array; for (let q = r.from; q < r.to && d.n < a.length; q++) a[d.n++] = q; } }
    let all = 0, tri = 0; for (const d of this.draws) { d.g.instanceCount = d.n; d.m.visible = d.n > 0; if (d.n) { d.a.clearUpdateRanges(); d.a.addUpdateRange(0, d.n); d.a.needsUpdate = true; } all += d.n; tri += d.n * d.tri; } this.drawn.pieces = all; this.drawn.triangles = tri; this.drawn.places = places;
  }
}
export function* build(kit) { if (!kit.land.u) { lay((x, z) => kit.heightAt(x, z)); return; } const H = new Signet(kit); yield* H.making(); const w = yield import('./charter-walls.js').then(m => (H.more = m), e => console.warn('Signet without its bells:', e.message)); if (H.more) yield* H.more.build(kit, H); }
export { SHADERS } from './charter-city-look.js';
