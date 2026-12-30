// The great land of a country (docs/AREAS.md): drawn from one small square of 8 x 8, laid down some three hundred times a frame round the eye, each time as large as the distance allows (5 m to a square by the eye,
// 640 m at the horizon). The corners take their heights out of a picture (heights.js, landAt), so nothing is built and nothing is sent as he flies but the list of where the squares lie.
// Two draws: what stands clear of the water, before the sky and the sea (which are then not worked out behind it), and what goes down into the water, after them; and the rim, out to the horizon.
import * as THREE from 'three';
import { Heights, HEIGHTS_GLSL, MID, RIM_N, wrap } from './heights.js';
import { makeHere, makeAside, shadeRows, fourIn } from './making.js';
import { carpet, heads } from './crowns.js';
import { GREAT_VERT, greatFrag, M, K } from './land-shader.js';
import { SEEN_DEPTH } from '../island-shape.js';
import { Kit } from './kit.js';
import { Scatter, palmPicture, sownOf } from './scatter.js';
import { inSlices } from '../picture-slices.js';
import { takeWorn } from './worn.js';
import { InSight, seenAt } from '../in-sight.js';
import { Giant, trail } from './giant.js';

let proved = null;                                       // (whether this chip gives the corners their heights: _proof)
const TOP = 7, CELL = 5, MOST = 1500, FAR = 46000;      // the largest square is CELL * 2^TOP metres; pieces in a frame at most; how far they are laid
const ROWS = 64;                                         // rows of a picture sent in one go (a quarter of a megabyte)

// A picture of the land on the chip, sent row by row. `kind`: what a point is
const KINDS = {
  heights: [THREE.RedIntegerFormat, THREE.UnsignedShortType, 1, 'RED_INTEGER', 'UNSIGNED_SHORT'], lean: [THREE.RGFormat, THREE.UnsignedByteType, 2, 'RG', 'UNSIGNED_BYTE'],
  ground: [THREE.RGBAFormat, THREE.UnsignedShort4444Type, 1, 'RGBA', 'UNSIGNED_SHORT_4_4_4_4'], one: [THREE.RedFormat, THREE.UnsignedByteType, 1, 'RED', 'UNSIGNED_BYTE'], four: [THREE.RGBAFormat, THREE.UnsignedByteType, 4, 'RGBA', 'UNSIGNED_BYTE'],
  way: [THREE.RGBAFormat, THREE.HalfFloatType, 4, 'RGBA', 'HALF_FLOAT'],
};
function picture(kind, n) {
  const [format, type] = KINDS[kind], t = new THREE.DataTexture(null, n, n, format, type), whole = kind === 'heights';
  t.generateMipmaps = !whole; t.minFilter = whole ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter; t.magFilter = whole ? THREE.NearestFilter : THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1;
  t.source.dataReady = false; t.needsUpdate = true; t.userData.kind = kind; t.name = 'great land: ' + kind; return t;      // (dataReady: three.js makes room for it and sends nothing; the rows go over below)
}
// (`bands`: [{ j0: its first row, data }], one below the other)
function* send(renderer, t, bands) {
  const [, , per, F, T] = KINDS[t.userData.kind], gl = renderer.getContext?.(), n = t.image.width; if (!gl?.texSubImage2D || !renderer.initTexture) return;
  renderer.initTexture(t); const S = renderer.state, on = renderer.properties.get(t).__webglTexture;
  for (const { j0, data } of bands) for (let at = 0, end = data.length / (n * per); at < end; at += ROWS) {
    const y = j0 + at, rows = Math.min(ROWS, end - at); S.bindTexture(gl.TEXTURE_2D, on); S.pixelStorei(gl.UNPACK_ALIGNMENT, 1); S.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); S.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, n, rows, gl[F], gl[T], data.subarray(at * n * per, (at + rows) * n * per)); gl.flush?.();      // (handed over strip by strip: left to pile up, the forty megabytes went in one step of 30 to 70 ms)
    S.unbindTexture(); yield;
  }
  if (t.generateMipmaps) { S.bindTexture(gl.TEXTURE_2D, on); gl.generateMipmap(gl.TEXTURE_2D); S.unbindTexture(); yield; }
}

// How far it is to the middle of a level bed that runs through the country (AREA.bed(x, z, out): out[0], out[1] the way there, out[2] metres; beyond 600 m: 999), every eighty metres
function* bedWay(A, half) {
  const n = 512, d = new Uint16Array(n * n * 4), o = [0, 0, 0], h = THREE.DataUtils.toHalfFloat, none = h(999);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const q = (j * n + i) * 4; A.bed((i + 0.5) / n * 2 * half - half, (j + 0.5) / n * 2 * half - half, o); if (o[2] > 900) { d[q + 2] = none; continue; } d[q] = h(o[0]); d[q + 1] = h(o[1]); d[q + 2] = h(o[2]); } if (j % 6 === 5) yield; } return d;
}
// Rivers narrower than the picture of shores is fine (AREA.stream(x, z, out): out[0], out[1] the way to its middle, out[2] half its width; false: none within a hundred metres), a point every forty metres: the way (a metre a step, 128: none), the
// half width (a quarter of a metre a step), and how far it is (so that nobody takes the middle between two rivers for one)
function* streamWay(A, H) {
  const n = H.n >> 1, d = new Uint8Array(n * n * 4), o = [0, 0, 0], c = 2 * H.half / n;
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const q = (j * n + i) * 4; if (!A.stream(i * c - H.half, j * c - H.half, o)) { d[q] = d[q + 1] = 128; d[q + 3] = 255; continue; } const l = Math.hypot(o[0], o[1]), k = l > 126 ? 126 / l : 1; d[q] = 128.5 + o[0] * k; d[q + 1] = 128.5 + o[1] * k; d[q + 2] = Math.min(255, o[2] * 4 + 0.5); d[q + 3] = Math.min(255, l + 0.5); } if (j % 12 === 11) yield; } return d;
}
// The beds of the rock as one line of 512 colours that goes on where it began: some forty of them, thick and thin, soft ones worn back (alpha under a half) and hard ones that stand out. Root of the colour, eight bits each
function bedPicture(S) {
  const N = 512, d = new Uint8Array(N * 4), list = []; let n = 12345; const dice = () => { n = Math.imul(n ^ (n >>> 15), 2246822519) + 0x6D2B79F5 | 0; return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
  for (let left = 1, last = -1; left > 0;) { const thick = Math.min(left, (0.35 + 1.9 * dice() ** 2) / 40); let k; do k = Math.floor(dice() * S.colours.length); while (k === last && S.colours.length > 1); last = k; list.push({ thick, c: S.colours[k], light: 0.82 + 0.36 * dice(), hard: dice() }); left -= thick; }
  let at = 0, k = 0, upto = list[0].thick; const acc = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    acc.fill(0); for (let s = 0; s < 8; s++) { at = (i + (s + 0.5) / 8) / N; while (at > upto && k < list.length - 1) upto += list[++k].thick; const b = list[k], e = (upto - at) / b.thick, lip = b.hard > 0.5 ? 0.5 + 0.5 * b.hard : 0.5 * b.hard + 0.12 * e; acc[0] += b.c[0] * b.light; acc[1] += b.c[1] * b.light; acc[2] += b.c[2] * b.light; acc[3] += lip; }
    for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.min(255, Math.sqrt(acc[c] / 8) * 255); d[i * 4 + 3] = Math.min(255, acc[3] / 8 * 255);
  }
  const t = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export class GreatLand {
  // `it`: areaOf(id). `lend`: what the scenery lends: scene, shared (its uniforms), renderer, world, builtLook, lamps, pictures, sun() (the way to it), builder
  constructor(it, lend) {
    this.it = it; this.lend = lend; this.H = it.heights; this.A = it.area; this.made = false; this.dead = false; this.sunWas = null; this.up = 500; this.most = MOST; this.laid = { pieces: 0, triangles: 0 };
    this.group = new THREE.Group(); this.group.name = it.area.name; this.group.visible = false; lend.scene.add(this.group);
    this.kit = new Kit(this, lend);
  }
  // Everything, in small steps (areas.js carries it): the numbers beside the game or here, then what is drawn from them
  *making() {
    const { H, A, lend } = this, renderer = lend.renderer, t0 = performance.now(); if (A.picture && typeof Image !== 'undefined') { this.early = new Image(); this.early.src = A.picture; } if (A.drawn && typeof Image !== 'undefined') { this.early2 = new Image(); this.early2.src = A.drawn; }      // (on its way while the numbers are made)
    const trees = this._trees();
    let L = H.whole ? null : yield* this._aside(); L ??= yield* this._here(); this.madeIn = Math.round(performance.now() - t0); yield 0.7;
    const four = this.four = fourIn(A); this.open = new Uint8Array((H.n >> 1) ** 2 * four); yield 0.7; for (const b of L) { this.open.set(b.open, (b.j0 >> 1) * (H.n >> 1) * four); yield 0.7; } this.where = 'bounds'; yield* this._bounds(L); yield 0.72;
    const T = this.T = {}, make = (name, kind, n) => { this.where = name; return makeOne(name, kind, n); }, makeOne = function* (name, kind, n) { T[name] = picture(kind, n); if (renderer.initTexture) renderer.initTexture(T[name]); yield; };
    yield* make('heights', 'heights', H.n); yield* send(renderer, T.heights, [{ j0: 0, data: H.near }]); yield* make('far', 'heights', RIM_N); yield* send(renderer, T.far, [{ j0: 0, data: H.rim() }]); yield 0.8;
    yield* make('lean', 'lean', H.n); yield* send(renderer, T.lean, L.map(b => ({ j0: b.j0, data: b.lean }))); yield* make('ground', 'ground', H.n); yield* send(renderer, T.ground, L.map(b => ({ j0: b.j0, data: b.ground }))); yield* make('grows', 'ground', H.n >> 1); yield* send(renderer, T.grows, L.map(b => ({ j0: b.j0 >> 1, data: b.grows }))); this.sown = yield* sownOf(L, H.n); L = null; yield* make('open', four > 2 ? 'four' : four > 1 ? 'lean' : 'one', H.n >> 1); yield* send(renderer, T.open, [{ j0: 0, data: this.open }]); yield 0.88;
    // (of its four numbers a place only the first two are ever asked for again here, openAt and wetAt: the script keeps those, two megabytes and not four)
    this.per = Math.min(four, 2); if (four > 2) { const a = this.open, b = new Uint8Array((a.length / four) * 2); for (let i = 0, j = 0; i < a.length; i += four) { b[j++] = a[i]; b[j++] = a[i + 1]; if ((i & 0x7ffff) === 0) yield 0.88; } this.open = b; }
    yield* make('shade', 'one', H.n); this.edge = new Uint8Array(H.n * H.n); yield; this.where = 'shade'; yield* this._shade(); yield 0.92;
    this.where = 'crowns'; if (A.grounds.some(g => g.picture === 'crowns')) {
      // (sent in strips as the heights are: a megabyte and its smaller pictures in one go was a step of ten milliseconds)
      const im = function* (name, d, n, wrap) { const t = T[name] = picture('four', n); if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } yield* send(renderer, t, [{ j0: 0, data: d }]); };
      const stand = function* (n = 256) { const one = yield* heads(n), all = new Uint8Array(one.length * 4); for (let k = 0; k < 4; k++) all.set(one, k * one.length); return all; };
      // (four seconds are waited for them at most; one that is not there by then is put in its place when it comes: _late)
      const got = [null, null, null]; if (trees) { trees.forEach((q, k) => q.then(d => { got[k] ??= d; })); yield Promise.race([Promise.all(trees), new Promise(r => setTimeout(r, 4000))]); } if (this.dead) return; const now = [...got], late = (k, name, wrap) => { if (!now[k] && trees?.[k]) trees[k].then(d => this._late(name, d, A.trees[k][1], wrap)); }; got.fill(0);
      // (the country's own trees, grown leaf by leaf: tools/bakejungle.py; or, if they do not come, some worked out here)
      if (now[0]) yield* im('crowns', now[0], A.trees[0][1], true); else { yield* im('crowns', yield* carpet(), 512, true); late(0, 'crowns', true); }
      if (now[1]) yield* im('heads', now[1], A.trees[1][1], false); else { yield* im('heads', yield* stand(), 1024, false); late(1, 'heads', false); }
      // (...and a country may have more makes of tree for its roof, eight from the side and the same from above: scatter.js, MAKES)
      if (A.trees?.[2]) { if (now[2]) yield* im('makes', now[2], A.trees[2][1], false); else { yield* im('makes', yield* stand(128), 512, false); late(2, 'makes', false); } } now.fill(null); yield;
    }
    if (A.bed) { yield* make('way', 'way', 512); yield* send(renderer, T.way, [{ j0: 0, data: yield* bedWay(A, H.half) }]); }
    if (A.stream) { this.where = 'worn'; if (A.shape && !A.shape.ready) { yield* takeWorn(H, document.baseURI); yield* A.shape.making(); }      // (the page itself asks for its shores: the worn land out of the same file, not worn again)
      yield* make('stream', 'four', H.n >> 1); T.stream.generateMipmaps = false; T.stream.minFilter = THREE.LinearFilter; yield* send(renderer, T.stream, [{ j0: 0, data: yield* streamWay(A, H) }]); }
    this.where = 'shapes'; this._shapes(); yield; const proof = proved ??= this._proof(); yield* this._tall(); this.where = 'scatter'; if (A.scatter?.some(s => s.kind === 'palm')) { this.where = 'palms'; this.palms = yield* palmPicture(); } yield; this.where = 'scatter'; this.scatter = new Scatter(this); this.palms = null; lend.pictures?.want?.('Harrow'); yield 0.94;
    this.where = 'things'; if (A.things) { const r = A.things(this.kit); if (r?.then) yield r; else if (r?.next) yield* r; }
    this.where = 'photo'; if (A.picture) yield this._photo(A.picture); if (A.drawn) yield this._photo(A.drawn, 'uRills');      // (a second one, by its own name)
    this.where = 'kit'; yield* this.kit.finish(); this.where = 'shaders'; yield 0.98;
    // (its shaders are ordered before anybody sees it, one a step: the browser builds them beside the game)
    if (renderer.compile && lend.camera) { const met = new Set(), list = []; this.group.traverse(o => { if (!o.material) return; const k = `${o.material.id} ${o.isInstancedMesh} ${!!o.instanceColor}`; if (!met.has(k)) { met.add(k); list.push(o); } });
      for (const o of list) { const was = renderer.getRenderTarget(); if (lend.world?.hdr) renderer.setRenderTarget(lend.world.hdr); try { renderer.compile(o, lend.camera, lend.scene); } catch (e) { console.warn('a shader of the land', e); } renderer.setRenderTarget(was); yield 0.98; if (lend.calm?.()) yield new Promise(r => setTimeout(r, 50)); } }      // (calm: a briefing is looked at over it. Four a frame, forty of them, were half a second at fifteen pictures a second just as the great foe came up)
    { let ok = true; yield proof.then(v => { ok = v; }); this.proved = ok; if (!ok) { console.warn('This chip does not read the heights: the land is a plain mesh'); yield* this._plain(); } }
    this.made = true; this.tookMs = Math.round(performance.now() - t0);
  }
  *_aside() { const it = makeAside(this.H, this.job = {}); let r; for (;;) { r = it.next(); if (r.done) { this.job = null; return r.value; } yield typeof r.value === 'number' ? r.value * 0.7 : r.value; } }
  *_here() { if (!this.H.near.length) this.H.near = new Uint16Array(this.H.n ** 2); const file = yield* takeWorn(this.H, document.baseURI); if (!file && this.A.shape?.making) yield* this.A.shape.making(); const it = makeHere(this.H); let r; for (;;) { r = it.next(); if (r.done) return r.value; yield (r.value ?? 0) * 0.7; } }

  // the trees of a closed forest (AREA.trees: [the roof from above, sixteen trees four by four, sixteen more], each four greys two by two): [file, points a side], sent for at once, taken apart in slices while the numbers are made. Null: none said, or no page
  // A promise for each picture; a picture that fails is asked for again. Null for one that never comes
  _trees() {
    const files = this.A.trees; if (!files || typeof Image === 'undefined' || typeof document === 'undefined') return null;
    return files.map(([f, size]) => new Promise(done => {
      let tries = 0; const again = () => { if (this.dead || ++tries > 5) done(null); else setTimeout(ask, 1200 * tries); }, ask = () => { if (this.dead) { done(null); return; } const im = new Image(); im.src = tries ? `${f}${f.includes('?') ? '&' : '?'}again=${tries}` : f; inSlices(im, size, d => (im.naturalWidth === 2 * size ? done(d) : again()), again); }; ask();
    }));
  }
  // One that comes after the country is up (a poor line): it takes the place of the stand-in, sent a strip a frame, or the forest was dark balls for the whole flight
  _late(name, d, n, wrap) {
    if (!d || this.dead) return; const next = globalThis.requestAnimationFrame ?? (f => setTimeout(f, 16)), t = picture('four', n); if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
    const it = send(this.lend.renderer, t, [{ j0: 0, data: d }]), go = () => {
      if (this.dead) { t.dispose(); return; } if (!this.made) { next(go); return; }      // (not into a country that is still being made)
      if (!it.next().done) { next(go); return; }
      const old = this.T[name]; this.T[name] = t; if (name === 'crowns') this.u.uCrowns.value = t; else for (const k of this.scatter?.kinds ?? []) { const q = k.body.material.uniforms.uPics; if (q?.value === old) q.value = t; } old?.dispose();
    }; next(go);
  }
  // the photographs of its own ground: four greys, two by two (art/soil-2.webp is packed the same way). A country whose picture does not come is drawn without
  _photo(file, name = 'uOwn') {
    if (typeof Image === 'undefined') return Promise.resolve();
    return new Promise(done => {
      const own = name === 'uOwn', im = (own ? this.early : this.early2) ?? new Image(), end = setTimeout(done, 6000), fin = () => { clearTimeout(end); done(); }; if (own) this.early = null; else this.early2 = null; im.onerror = fin;
      const here = () => { const n = im.naturalWidth >> 1; if (!n) { fin(); return; } inSlices(im, n, d => { if (!this.dead) { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.anisotropy = own ? 4 : 2; t.needsUpdate = true; this.lend.renderer.initTexture?.(t); if (own) { this.own.dispose(); this.own = this.u.uOwn.value = t; } else { this.drawn?.dispose(); this.drawn = this.u[name].value = t; } } fin(); }, fin); };
      if (im.complete && im.naturalWidth) here(); else { im.onload = here; if (!im.src) im.src = file; }
    });
  }

  // The lowest and the highest ground in every square of 160 m (the threads found them), and in squares of twice that, and so on: what of the land can be in the picture. And how uneven each is: one that is even enough is drawn with fewer triangles
  *_bounds(L) {
    const G = this.H.near, n = this.H.n; let m = n >> 3; const list = [], first = { m, lo: new Uint16Array(m * m), hi: new Uint16Array(m * m), off: new Uint16Array(m * m) }; list.push(first);
    for (const b of L) { const o = (b.j0 >> 3) * m; first.lo.set(b.low, o); first.hi.set(b.high, o); first.off.set(b.uneven, o); } yield;
    for (let step = 2; m > 4; step *= 2) {
      const { lo, hi } = list.at(-1), w = m >> 1, a = new Uint16Array(w * w).fill(65535), b = new Uint16Array(w * w), off = new Uint16Array(w * w), last = n - 1;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = (j >> 1) * w + (i >> 1), o = j * m + i; if (lo[o] < a[k]) a[k] = lo[o]; if (hi[o] > b[k]) b[k] = hi[o]; } yield;
      for (let j = 0; j < w; j++) { for (let i = 0; i < w; i++) { const at = (u, v) => G[Math.min(last, (j * 8 + v) * step) * n + Math.min(last, (i * 8 + u) * step)], A = at(0, 0), B = at(8, 0), C = at(0, 8), D = at(8, 8); let most = 0; for (let v = 0; v < 9; v++) { const t = v / 8, p = A + (C - A) * t, q = (B + (D - B) * t - p) / 8; for (let u = 0; u < 9; u++) { const d = Math.abs(at(u, v) - p - q * u); if (d > most) most = d; } } off[j * w + i] = most; } if (j % 16 === 15) yield; }
      m = w; list.push({ m, lo: a, hi: b, off });
    }
    this.bounds = list; yield; const F = this.H.rim(); let a = 65535, b = 0; for (let j = 0; j < RIM_N; j++) { if (j % 128 === 127) yield; for (let i = 0; i < RIM_N; i++) { const x = i * 128 - MID, z = j * 128 - MID; if (Math.max(Math.abs(x), Math.abs(z)) < this.H.half - 700) continue; const v = F[j * RIM_N + i]; if (v < a) a = v; if (v > b) b = v; } }
    this.rimLow = this.H.lo + a * this.H.step; this.rimHigh = this.H.lo + b * this.H.step;
  }
  *_shade(d = this.lend.sun()) {
    const flat = Math.hypot(d.x, d.z) || 1e-6; this.sunWas = [d.x, d.y, d.z]; 
    yield* shadeRows(this.H, d.x / flat, d.z / flat, Math.max(d.y, 0.002) / flat, this.edge); yield* send(this.lend.renderer, this.T.shade, [{ j0: 0, data: this.edge }]); yield* this.kit.shading();
  }
  _shapes() {
    const { shared, renderer } = this.lend, A = this.A, S = A.strata, one = (d, f) => { const t = new THREE.DataTexture(Uint8Array.from(d), 1, 1, f ?? THREE.RGBAFormat); t.needsUpdate = true; return t; };
    this.beds = S ? bedPicture(S) : one([128, 128, 128, 128]); this.own = one([128, 128, 128, 128]);
    const T = this.T, H = this.H, u = this.u = { ...shared, uHeights: { value: T.heights }, uFar: { value: T.far }, uLean: { value: T.lean }, uGround: { value: T.ground }, uShade: { value: T.shade }, uOpen: { value: T.open }, uGrows: { value: T.grows }, uOwn: { value: this.own }, uCrowns: { value: T.crowns ?? null }, uBeds: { value: this.beds }, ...(A.drawn ? { uRills: { value: this.drawn = one([128, 128, 128, 128]) } } : {}), ...(T.stream ? { uStream: { value: T.stream } } : {}), ...(T.way ? { uBedWay: { value: T.way } } : {}),
      uGrid: { value: new THREE.Vector4(H.step, H.lo, H.half, H.n) }, uHalf: { value: H.half }, uEye: { value: new THREE.Vector3() }, uReach: { value: K }, uDoor: { value: new THREE.Vector4() }, uDoorY: { value: 0 }, uMistK: { value: 1 }, uLamps: this.lend.lamps, uShadeK: { value: 1 }, uRimLand: { value: A.rim === 'land' ? 1 : 0 },
      uBedAt: { value: new THREE.Vector4(1 / ((S?.thick ?? 20) * 40), S?.tilt?.[0] ?? 0, S?.tilt?.[1] ?? 0, S ? 1 : 0) }, ...trail(), ...(A.waves ? { uWave: { value: this.lend.world?.bgPass?.u?.uWave?.value ?? null } } : {}), ...(A.uniforms ?? {}) };      // (uWave: the sea's own wind waves, for a river near by)
    const frag = greatFrag(A), look = (shore) => new THREE.ShaderMaterial({ name: shore ? 'great shore' : 'great land', uniforms: u, vertexShader: GREAT_VERT, fragmentShader: frag, defines: { ...(shore ? { SHORE: 1 } : {}), ...(A.water ? { RIVERS: (A.river?.reach ?? 1.5).toFixed(2) } : {}), ...(A.glsl?.relief ? { RELIEF: 1 } : {}), ...(A.bed ? { BEDDED: 1 } : {}), ...(A.high ? { HIGHRIM: 1 } : {}), ...(A.growing ? { GROWN: `(${A.growing.low.toFixed(1)})` } : {}) }, ...(shore ? { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { blending: THREE.NoBlending }) });
    // one square of 8 x 8, its corners in whole numbers, each little square cut the other way than its neighbours (so that no ridge is combed one way)
    const pos = [], idx = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) pos.push(i, j, 0);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + 1, c = a + M + 1, d = c + 1; if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    // (and one for ground that is even: its rim as fine as ever, so that it meets its neighbours, and one point in the middle: 32 triangles for 128)
    const even = [], rim = []; for (let k = 0; k < M; k++) rim.push(k); for (let k = 0; k < M; k++) rim.push(k * (M + 1) + M); for (let k = M; k > 0; k--) rim.push(M * (M + 1) + k); for (let k = M; k > 0; k--) rim.push(k * (M + 1)); for (let k = 0; k < rim.length; k++) even.push((M / 2) * (M + 2), rim[(k + 1) % rim.length], rim[k]);
    const P = new THREE.BufferAttribute(new Float32Array(pos), 3), I = new THREE.BufferAttribute(new Uint16Array(idx), 1), E = new THREE.BufferAttribute(new Uint16Array(even), 1);
    const mesh = (name, material, order, index = I) => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', P); g.setIndex(index); const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aPiece', a); g.instanceCount = 0;
      const m = new THREE.Mesh(g, material); m.name = name; m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; this.group.add(m); return { mesh: m, g, a, list: a.array, n: 0 };
    };
    this.solid = mesh('great land', look(false), 900); this.even = mesh('great land, even', this.solid.mesh.material, 900.5, E); this.shore = mesh('great shore', look(true), 5);      // (the solid one after every solid thing, before the sky and the sea: main.js, solidFirst)
    // the rim: rings from where the last square ends
    { const R = A.high ? [38000, 40000, 42200, 44600, 47200, 50200, 53600, 57500, 62000, 67500, 74000, 82000, 92000, 110000, 180000, 320000] : [38000, 45000, 56000, 75000, 110000, 180000, 320000], q = A.high ? 252 : 72, rp = [], ri = []; for (const r of R) for (let k = 0; k < q; k++) rp.push(Math.cos(k / q * 2 * Math.PI), Math.sin(k / q * 2 * Math.PI), r); for (let s = 0; s < (A.high ? 2 * q : q); s++) for (let r = 0; r < R.length - 1; r++) { const k = s % q, a = r * q + k, b = r * q + (k + 1) % q, c = a + q, d = b + q; ri.push(a, b, c, b, d, c); }      // (sector by sector; with many of them the round lies in the list twice, and only the stretch he looks at is drawn: _look)
      this.rimOf = A.high ? { q, per: (R.length - 1) * 6 } : null;
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rp), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ri), 1)); g.setAttribute('aPiece', new THREE.InstancedBufferAttribute(Float32Array.of(0, 0, 1, 9), 4)); g.instanceCount = 1;
      const m = new THREE.Mesh(g, (A.rim === 'sea' ? this.shore : this.solid).mesh.material); m.name = 'great rim'; m.frustumCulled = false; m.renderOrder = A.rim === 'sea' ? 4 : 901; m.matrixAutoUpdate = false; m.visible = A.rim !== 'sea'; this.group.add(m); this.rim = m; }
  }
  // Tall rocks that stand by themselves (AREA.tall: [[x, z, how far from there to look for its foot], ...]): from a few kilometres off the land's squares are wider than they are, and each would be drawn as a tent. So each has a
  // stout shape of its own inside the true one, found by walking out from its middle: near by the land hides it, far off it is what is seen. In the land's own shader, a few thousand triangles for all of them
  *_tall() {
    const list = this.A.tall; if (!list?.length) return; const H = this.H, pos = [], idx = [], places = [], SIDES = 14, PARTS = [0.93, 0.72, 0.45, 0.2, 0.06];
    for (const [cx, cz, far] of list) {
      const top = H.at(cx, cz); let foot = 1e9; for (let k = 0; k < 8; k++) foot = Math.min(foot, H.at(cx + Math.cos(k * 0.785) * far * 1.15, cz + Math.sin(k * 0.785) * far * 1.15)); if (this.A.rim === 'sea') foot = Math.max(foot, 0.4); const high = top - foot; if (!(high > 30)) continue; const from = pos.length / 3, begun = idx.length;
      for (let s = 0; s < SIDES; s++) { const a = s / SIDES * 2 * Math.PI, dx = Math.cos(a), dz = Math.sin(a); let d = 0; for (const q of PARTS) { const y = foot + high * q; while (d < far * 1.2 && H.at(cx + dx * (d + 6), cz + dz * (d + 6)) > y) d += 6; pos.push(cx + dx * d * 0.97, y, cz + dz * d * 0.97); } }
      pos.push(cx, foot + high * 0.96, cz); const mid = pos.length / 3 - 1, n = PARTS.length;
      for (let s = 0; s < SIDES; s++) { const a = from + s * n, b = from + (s + 1) % SIDES * n; idx.push(mid, b, a); for (let q = 0; q < n - 1; q++) idx.push(a + q, b + q, a + q + 1, b + q, b + q + 1, a + q + 1); } places.push({ x: cx + MID, y: foot + high / 2, z: cz + MID, r: Math.hypot(far, high / 2), from: begun, upto: new Array(8).fill(idx.length) }); yield;
    }
    if (!idx.length) return; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.setAttribute('aPiece', new THREE.InstancedBufferAttribute(Float32Array.of(0, 0, 0, 10), 4)); g.instanceCount = 1;
    const m = new THREE.Mesh(g, this.solid.mesh.material); m.name = 'tall rocks'; m.frustumCulled = false; m.renderOrder = 902; m.matrixAutoUpdate = false; this.group.add(m); this.tall = new InSight(m, places);
  }
  // Does this chip give the corners their heights as they were sent? Sixteen places, asked by the shader of a corner and read back, held against the script's own answer (docs/SPEED.md, round 34). One that does not would leave a hole where the land is
  // (once for a page, beside all the rest: nothing waits for the chip here)
  async _proof() {
    const { renderer } = this.lend, H = this.H, gl = renderer.getContext?.(), N = 16; if (!gl?.readPixels || !renderer.readRenderTargetPixelsAsync || !renderer.compileAsync || typeof document === 'undefined') return true;
    // (a browser that cannot say when a shader is built would stand still for it, a second here: it is not asked, unless the page's address says `proof`: tools/areatest)
    if (!renderer.extensions?.has?.('KHR_parallel_shader_compile') && !/[?&]proof/.test(globalThis.location?.search ?? '')) return true; if (/[?&]proof=wrong/.test(globalThis.location?.search ?? '')) return false;      // (proof=wrong: to see the plain mesh)
    const rt = new THREE.WebGLRenderTarget(N, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), at = new Float32Array(N * 3), g = new THREE.BufferGeometry(), px = new Uint8Array(N * 4); let wrong = 0;
    for (let i = 0; i < N; i++) { const p = H.area.places[i % H.area.places.length]; at[i * 3] = Math.round(p.x + (i * 377) % 1900 - 900); at[i * 3 + 1] = Math.round(p.z + (i * 613) % 1700 - 800); at[i * 3 + 2] = i; } g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    const m = new THREE.ShaderMaterial({ name: 'proof of the land', uniforms: { uHeights: this.u.uHeights, uFar: this.u.uFar, uGrid: this.u.uGrid }, depthTest: false, blending: THREE.NoBlending, vertexShader: `precision highp float; precision highp int; ${HEIGHTS_GLSL} varying float vH; void main() { vH = (landAt(position.xy) - uGrid.y) / (uGrid.x * 65535.0); gl_Position = vec4((position.z + 0.5) / ${N / 2}.0 - 1.0, 0.0, 0.0, 1.0); gl_PointSize = 1.0; }`, fragmentShader: 'precision highp float; varying float vH; void main() { float v = floor(clamp(vH, 0.0, 1.0) * 65535.0 + 0.5); gl_FragColor = vec4(floor(v / 256.0) / 255.0, mod(v, 256.0) / 255.0, 0.0, 1.0); }' });
    const q = new THREE.Points(g, m), s = new THREE.Scene(); let was = null, wiped = true; q.frustumCulled = false; s.add(q);
    const eye = new THREE.Camera(); try {
      await renderer.compileAsync(s, eye); was = renderer.getRenderTarget(); wiped = renderer.autoClear; renderer.setRenderTarget(rt); renderer.autoClear = true; renderer.render(s, eye); renderer.setRenderTarget(was); renderer.autoClear = wiped; const mine = Array.from({ length: N }, (_, i) => H.at(at[i * 3], at[i * 3 + 1])), lo = H.lo, step = H.step;
      await renderer.readRenderTargetPixelsAsync(rt, 0, 0, N, 1, px); for (let i = 0; i < N; i++) if (Math.abs(lo + (px[i * 4] * 256 + px[i * 4 + 1]) * step - mine[i]) > 1.5) wrong++;
    } catch (e) { console.warn('proof of the land', e); wrong = 0; renderer.setRenderTarget(was); renderer.autoClear = wiped; }
    rt.dispose(); g.dispose(); m.dispose(); this.asked = N - wrong; return wrong < 3;
  }
  // ...and what is drawn there instead: the land as sixty-four plain meshes, eighty metres to a square, in the same shader, its corners worked out here. Coarse, and no small things on it; but land
  *_plain() {
    const H = this.H, n = 8, m = 64, size = 2 * H.half / n, step = size / m, idx = []; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const I = new THREE.BufferAttribute(new Uint16Array(idx), 1), one = new THREE.InstancedBufferAttribute(Float32Array.of(0, 0, 0, 10), 4); this.plain = [];
    for (let k = 0; k < n * n; k++) {
      const x0 = (k % n) * size - H.half, z0 = Math.floor(k / n) * size - H.half, pos = new Float32Array((m + 1) ** 2 * 3); let o = 0, low = 1e9, high = -1e9;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const x = x0 + i * step, z = z0 + j * step, h = H.at(x, z); pos[o++] = x; pos[o++] = h; pos[o++] = z; if (h < low) low = h; if (h > high) high = h; } if (high < SEEN_DEPTH) continue;
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(I); g.setAttribute('aPiece', one); g.instanceCount = 1; const dry = low > 1.5, q = new THREE.Mesh(g, (dry ? this.solid : this.shore).mesh.material); q.name = 'plain land'; q.frustumCulled = false; q.renderOrder = dry ? 900 : 5; q.matrixAutoUpdate = false; this.group.add(q); this.plain.push({ q, x: x0 + size / 2, z: z0 + size / 2 }); yield;
    }
    this.most = 0;
  }
  show(on) { this.group.visible = on; }
  // something enormous that crosses it: its shadow, its ruts, its dust, paler air behind it (giant.js). One at a time: the last one's ruts go as the next comes
  giant(o) { this.great?.gone(); return this.great = new Giant(this, o); }

  // ---- each frame: which squares lie where
  update(camera, time, still) {
    if (!this.made || !this.group.visible) return;
    camera.updateMatrixWorld(); const c = camera.position, H = this.H, u = this.u, ex = wrap(c.x - MID), ez = wrap(c.z - MID), under = H.at(ex, ez), over = Math.max(c.y - Math.max(under, 0), 2);
    // (how high he is counts as distance; but flying out over the edge of a canyon must not change every square at once: it follows him, quickly near the ground)
    const dt = Math.min(0.1, Math.max(0, time - (this.time ?? time))); this.time = time; const cut = Math.hypot(ex - (this.ex ?? 0), ez - (this.ez ?? 0), c.y - (this.ey ?? 0)) > 500; this.up = still || cut || Math.abs(this.up - over) > 3000 ? over : this.up + (over - this.up) * (1 - Math.exp(-dt * (over < this.up ? 3 : 1.2)));
    const smooth = this.lend.world?.qualityName === 'smooth', reach = smooth ? 64 : K - 3 * Math.min(3, this.lend.world?.spare ?? 0);      // (never under 63: nearer than that a square would begin to turn into the next size before the last smaller one beside it has: tools/areastest)
    u.uReach.value = reach; if (this.A.mist) u.uMistK.value = this.A.mistBy?.[this.lend.sky?.()] ?? 0.5; u.uEye.value.set(ex, this.up, ez);
    // the lens's four sides, through the eye
    const e = camera.matrixWorld.elements, ty = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1), tx = ty * camera.aspect, S = this.sides ??= new Float32Array(24);
    for (let k = 0; k < 4; k++) { const s = k & 1 ? -1 : 1, t = k < 2 ? tx : ty, o = k < 2 ? 0 : 4; for (let a = 0; a < 3; a++) S[k * 3 + a] = -s * e[o + a] - t * e[8 + a]; }
    // (out of a tunnel he sees the country through its mouth: four sides more. AREA.window)
    this.win ??= new Float32Array(12); this.framed = !!this.A.window && !this.nohide && this.A.window(ex, ez, c.y, -e[8], -e[10], this.win) !== null; if (this.framed) S.set(this.win, 12); this.planes = this.framed ? 24 : 12;
    this.ex = ex; this.ey = c.y; this.ez = ez; this.hides = !!this.A.high && !this.nohide && over > 3 && !(this.A.under && this.A.under(ex, ez, c.y) !== null); this.solid.n = this.shore.n = this.even.n = 0; this.r = reach;
    const size = 2 * M * CELL * 2 ** TOP, i0 = Math.floor(ex / size), j0 = Math.floor(ez / size), many = Math.ceil(FAR / size);
    for (let ring = 0; ring <= many; ring++) for (let j = -ring; j <= ring; j++) for (let i = -ring; i <= ring; i += Math.abs(j) === ring ? 1 : Math.max(1, 2 * ring)) this._visit(TOP, (i0 + i) * size, (j0 + j) * size, size);
    for (const L of this.lots ??= [this.solid, this.shore, this.even]) { L.g.instanceCount = L.n; L.mesh.visible = L.n > 0; if (L.n) { L.a.clearUpdateRanges(); L.a.addUpdateRange(0, L.n * 4); L.a.needsUpdate = true; } }
    this.laid.pieces = this.solid.n + this.shore.n + this.even.n; this.laid.even = this.even.n; this.laid.triangles = (this.solid.n + this.shore.n) * M * M * 2 + this.even.n * M * 4;
    if (this.plain) for (const p of this.plain) { const x = p.x - ex, z = p.z - ez; p.q.visible = Math.hypot(x, z) < FAR && (Math.hypot(x, z) < 6000 || x * e[8] + z * e[10] < 3700 + c.y); }
    // (the tall rocks: those in the picture, and not the near ones, which the land's own squares show as they are)
    if (this.tall) { const T = this.tall; T.start(); for (const p of T.places) { const d = seenAt(p.x, p.y, p.z, p.r); if (d > 900) T.put(p, d); } T.mesh.visible = true; T.end(); }
    if (this.rimOf && this.rim) this._rimSeen(e, Math.hypot(tx, ty));
    this.great?.see(ex, ez); if (!this.plain) this.scatter.see(ex, ez, over, smooth); this.kit.see(camera, time);
  }
  // of the rim's round only the sectors before the lens: as wide as the picture's diagonal, all of them for who looks steeply up or down
  _rimSeen(e, diag) {
    const { q, per } = this.rimOf, g = this.rim.geometry, up = Math.abs(e[9]), two = Math.hypot(e[8], e[10]) || 1; if (up > 0.6) { g.setDrawRange(0, q * per); return; }
    const wide = Math.min(Math.PI, Math.atan2(diag, Math.max(0.05, two - up * diag)) + 0.06), n = Math.min(q, Math.ceil(wide / Math.PI * q) + 2), mid = Math.atan2(-e[10], -e[8]) / (2 * Math.PI) * q, from = ((Math.floor(mid - n / 2) % q) + q) % q; g.setDrawRange(from * per, n * per);
  }
  // Between high mountains: does the ground hide all of a square (x, z its corner, s its side, hi its highest point)? One look for every hundred and fifty metres of its width, over the LOWEST ground of each 160 m on the way: what is hidden so is hidden
  // (`nohide`: all of it is laid all the same, for a test that looks for a difference: tools/peakshide.chrome.mjs)
  _hidden(x, z, s, hi) {
    const cx = x + s / 2 - this.ex, cz = z + s / 2 - this.ez, d = Math.sqrt(cx * cx + cz * cz), w = s * 0.7072, near = d - w; if (near < 700) return false;
    const B = this.bounds[0], m = B.m, lo = B.lo, H = this.H, half = H.half, one = m / (2 * half), up = hi + 12 - this.ey, slope = up > 0 ? up / near : up / (d + w), ux = cx / d, uz = cz / d, n = Math.ceil(2 * w / 150) + 1, base = H.lo, step = H.step, ey = this.ey, x0 = (this.ex + half) * one, z0 = (this.ez + half) * one;
    for (let r = 0; r < n; r++) {
      const off = ((r / (n - 1)) * 2 - 1) * w / d, l = 1 / Math.sqrt(1 + off * off), dx = (ux - uz * off) * l * one, dz = (uz + ux * off) * l * one; let shut = false;
      for (let t = 240, end = near - 60; t < end; t += 130) { const i = x0 + dx * t | 0, j = z0 + dz * t | 0; if (i < 0 || j < 0 || i >= m || j >= m) break; if (base + lo[j * m + i] * step > ey + slope * t) { shut = true; break; } }
      if (!shut) return false;
    }
    return true;
  }
  // one square of size 2 M cells of this level: its four quarters, the nearest first, each drawn at this level or, near enough, gone into
  _visit(level, x, z, size) {
    const h = size / 2, near = ((this.ex > x + h) ? 1 : 0) | ((this.ez > z + h) ? 2 : 0), finer = level > 0 ? this.r * CELL * 2 ** (level - 1) : -1;
    for (let q = 0; q < 4; q++) {
      const k = near ^ q, a = x + (k & 1) * h, b = z + (k >> 1) * h, dx = Math.max(a - this.ex, this.ex - a - h, 0), dz = Math.max(b - this.ez, this.ez - b - h, 0), d2 = dx * dx + dz * dz; if (d2 > FAR * FAR) continue;
      const in1 = this._seen(a, b, h, level); if (in1 === 0 || this.hides && this._hidden(a, b, h, this.top)) continue;
      if (level > 0 && d2 + this.up * this.up < finer * finer) this._visit(level - 1, a, b, h); else this._lay(in1, a, b, CELL * 2 ** level, level, d2);
    }
  }
  _lay(kind, x, z, cell, level, d2) { const L = kind === 1 ? (this._isEven(x, z, level, d2) ? this.even : this.solid) : this.shore; if (L.n >= this.most) return; const o = L.n++ * 4, l = L.list; l[o] = x; l[o + 1] = z; l[o + 2] = cell; l[o + 3] = level; }
  // is what it leaves out if it is laid as one that is even less than can be seen from here (a seven hundredth of the way to it: about a point of the picture)? (AREA.even, under 1: how much of its unevenness counts. A forest's is its trees, and they are painted)
  _isEven(x, z, level, d2) {
    const H = this.H.half, s = M * CELL * 2 ** level; if (x < 640 - H || z < 640 - H || x + s > H - 640 || z + s > H - 640) return false;
    const B = this.bounds[Math.max(0, Math.min(this.bounds.length - 1, level - 2))], w = 2 * H / B.m, off = B.off[Math.floor((z + H + 1) / w) * B.m + Math.floor((x + H + 1) / w)] * this.H.step * (this.A?.even ?? 1); return off * off * 490000 < d2 + this.up * this.up;
  }
  // 0 not in the picture (or all of it deep water), 1 dry, 2 with water in it
  _seen(x, z, s, level) {
    let lo = this.rimLow, hi = this.rimHigh; const H = this.H.half;
    if (x > -H - 1 && z > -H - 1 && x + s < H + 1 && z + s < H + 1) {
      const B = this.bounds[Math.max(0, Math.min(this.bounds.length - 1, level - 1 + (s > M * CELL * 2 ** level ? 1 : 0)))], w = 2 * H / B.m, i = Math.min(B.m - 1, Math.floor((x + H + 1) / w)), j = Math.min(B.m - 1, Math.floor((z + H + 1) / w)), o = j * B.m + i, st = this.H.step, l0 = this.H.lo;
      let a = B.lo[o], b = B.hi[o]; const i2 = Math.min(B.m - 1, Math.floor((x + s + H - 1) / w)), j2 = Math.min(B.m - 1, Math.floor((z + s + H - 1) / w)); if (i2 > i || j2 > j) for (let y = j; y <= j2; y++) for (let v = i; v <= i2; v++) { const p = y * B.m + v; if (B.lo[p] < a) a = B.lo[p]; if (B.hi[p] > b) b = B.hi[p]; }
      a = l0 + a * st - 4; b = l0 + b * st + 4; if (Math.max(Math.abs(x), Math.abs(z), Math.abs(x + s), Math.abs(z + s)) > H - 700) { if (a < lo) lo = a; if (b > hi) hi = b; } else { lo = a; hi = b; }
    } else if (x + s > -H && z + s > -H && x < H && z < H) { lo = Math.min(lo, this.H.lo); hi = Math.max(hi, this.H.lo + 65535 * this.H.step); }
    if (hi < SEEN_DEPTH) return 0; this.top = hi;
    const S = this.sides, x0 = x - this.ex, z0 = z - this.ez, y0 = Math.max(lo, SEEN_DEPTH) - this.ey, y1 = hi - this.ey;
    for (let k = 0, end = this.planes; k < end; k += 3) if (S[k] * (S[k] > 0 ? x0 + s : x0) + S[k + 1] * (S[k + 1] > 0 ? y1 : y0) + S[k + 2] * (S[k + 2] > 0 ? z0 + s : z0) < 0) return 0;
    { const g = this.A?.growing; if (g && g.k < 1 && x < g.x + g.r && x + s > g.x - g.r && z < g.z + g.r && z + s > g.z - g.r) return 2; }      // (AREA.growing: a piece of land that is still under water)
    return lo > (this.A?.brink ?? 1.5) ? 1 : 2;      // (AREA.brink: a town whose quays stand four metres over the water: its streets are no beach)
  }
  // The sun stands somewhere else (another sky, a later hour): the hills' shadows over again, a few rows a frame
  // (`d`: the way to the sun of a sky that is still to come up, behind a briefing)
  relight(ms = 2, d = this.lend.sun()) {
    if (!this.made) return; const w = this.sunWas;
    if (!this.shading) { if (w && d.x * w[0] + d.y * w[1] + d.z * w[2] > 0.999985) return; this.shading = this._shade(d); }
    const t = performance.now(); do if (this.shading.next().done) { this.shading = null; return; } while (performance.now() - t < ms);
  }
  // how much sun gets past the hills at a place, 0 to 1, and how much sky it sees (metres from the middle)
  litAt(x, z) { const { n, cell, half } = this.H, i = Math.round((x + half) / cell), j = Math.round((z + half) / cell); if (!this.edge || i < 0 || j < 0 || i >= n || j >= n) return 1; const e = this.edge[j * n + i]; return Math.min(1, Math.max(0, (e - 124) / 8)); }
  // is there water at a place: the sea, or a river that lies higher (as far as the picture of shores tells: some metres)
  wetAt(x, z) { const { half, cell, n } = this.H; if (this.H.at(x, z) <= 0) return true; if (this.four < 4 || !this.A.water || !this.open) return false; const m = n >> 1, i = Math.round((x + half) / cell / 2), j = Math.round((z + half) / cell / 2); return i >= 0 && j >= 0 && i < m && j < m && this.open[(j * m + i) * this.per + 1] > 128; }
  openAt(x, z) { const { n, cell, half } = this.H, m = n >> 1, i = Math.round((x + half) / cell) >> 1, j = Math.round((z + half) / cell) >> 1; return !this.open || i < 0 || j < 0 || i >= m || j >= m ? 1 : this.open[(j * m + i) * this.per] / 255; }

  // everything it had on the chip and in the script, given back
  gone() {
    this.dead = true; this.made = false; this.great?.gone(); this.great = null; this.job?.stop?.(); this.kit.gone(); this.lend.scene.remove(this.group);
    const seen = new Set(); this.group.traverse(o => { if (o.geometry) seen.add(o.geometry); for (const m of [].concat(o.material ?? [])) seen.add(m); }); for (const x of seen) x.dispose();
    for (const t of Object.values(this.T ?? {})) t.dispose(); this.beds?.dispose(); this.own?.dispose(); this.drawn?.dispose(); this.scatter?.gone(); this.group.clear();
    this.T = this.u = this.edge = this.open = this.bounds = this.solid = this.shore = this.even = this.lots = this.rim = this.scatter = null; const H = this.H; H.near = new Uint16Array(0); H.far = null; H.whole = false;      // (whoever asks for a height now has it worked out for him)
  }
}
