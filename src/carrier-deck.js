// The Morrow's deck as one sees it standing on it (round 13): within REACH metres of the camera the plain deck of
// src/carrier-shape.js gets a skin of its own, aircraft with folded wings, vehicles, walkways, an island with doors and
// windows, and a crew that works. src/carrier.js makes one of these, builds it with the ship (`steps`), and calls draw() and glow().
//
//   five meshes, five draw calls (the plain squadron's one is left out meanwhile), and the ship's own hull in a paint of mine (src/carrier-deck-hull.js); the numbers are in docs/DECK.md
//   close.shake      0 to 1: how hard the deck trembles this instant (the shot, the wire), for whoever moves a camera
//   close.stage      what is going on, in seconds: { shot, stand, jet, trap, free, coming }
//   On "Smoothest" nothing of this is built or drawn.
import * as THREE from 'three';
import { game } from './game.js';
import { DECK, portAt, starAt } from './carrier-shape.js';
import { MASK, SKIN_VERT, SKIN_FRAG, FIT_VERT, FIT_FRAG, SHADE_VERT, SHADE_FRAG, deckUniforms } from './carrier-deck-look.js';
import { deckSteps, deckSheet, kitSpeck, underDeck, wings } from './carrier-deck-shape.js';
import { HELI, heliAt } from './carrier-heli.js';
import { Crew, PEOPLE } from './carrier-crew.js';
import { lookLess } from './base-ground.js';
import { HULL_VERT, HULL_FRAG } from './carrier-deck-hull.js';
import { InSight, SIGHT, lookFrom, seenAt } from './in-sight.js';
import { stays } from './spent.js';

const WANDS = PEOPLE.map((p, i) => (['director', 'beckon'].includes(p[4]) || (p[4] === 'tow' && p[0] === 'yellow') ? i : -1)).filter(i => i >= 0);
const REACH = 1300, PLANES = 2600, Y = DECK.y, C = DECK.cat, SW = 512, SL = 2048, FINE = 768;          // (SW x SL: the sheet of shadows, 16 by 15 cm a dot, 2 bytes each; FINE: how large the photograph is kept)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), clock = () => performance.now();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), S_AT = new THREE.Vector3();

export class DeckClose {
  constructor(ship, far) {
    this.ship = ship; this.on = false; this.ready = false; this.shake = 0; this.then = 0; this.job = null; this.maskAt = new THREE.Vector3(); this.fast = 0;
    this.stage = { shot: -99, stand: false, jet: null, trap: -1, free: -1, coming: Infinity, tow: { x: 11.8, z: 70, yaw: 0, go: 0, far: 0, hold: 9 } }; this._jet = [0, 0]; this.fired = -99; this.wired = -99; this.freed = -99; this.held = -1; this.shuttle = 0;
    const world = game.world ?? ship.C?.world, atmo = game.atmo ?? ship.C?.jet?.atmo; this.u = deckUniforms(far, world, atmo);          // (made with the fight, before the notice board has the world on it)
    const mat = (v, f, defines = {}) => new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: v, fragmentShader: f, defines });
    const mesh = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.name = name; o.visible = false; o.frustumCulled = false; o.renderOrder = order; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; };
    this.skin = mesh(deckSheet(), mat(SKIN_VERT, SKIN_FRAG), 'deck skin', -1); this.fit = mesh(kitSpeck(), mat(FIT_VERT, FIT_FRAG), 'deck fittings', -2); this.fit.material.side = THREE.DoubleSide;
    this.crew = new Crew(mat(FIT_VERT, FIT_FRAG, { CREW: 1 }), Object.assign(mat(SHADE_VERT, SHADE_FRAG), { transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.crew.mesh.renderOrder = this.crew.close.renderOrder = -3;
    // (the parked aircraft, the one under tow and the helicopter are the last of the fittings' faces: a mesh of their own over the same corners, for they are seen from twice as far)
    this.parked = mesh(this.fit.geometry, new THREE.ShaderMaterial({ uniforms: { ...this.u, uFar: { value: PLANES } }, vertexShader: FIT_VERT, fragmentShader: FIT_FRAG, side: THREE.DoubleSide }), 'deck aircraft', -2);
    this.shown = [this.fit, this.parked, this.crew.close, this.crew.mesh, this.skin, this.crew.shade]; this.steel = mat(HULL_VERT, HULL_FRAG);          // (steel: what the ship's own hull wears meanwhile)
    // (a speck in the same steel, never shown: the warm-up of src/main.js draws all that the scene holds once, out of sight, or the paint would be compiled as she comes near)
    const speck = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aTag', 2]]) speck.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n)); this.meshes = [...this.shown, mesh(speck, this.steel, 'deck steel', 0)];
  }
  get plain() { return !game.world || game.world.qualityName === 'smooth'; }          // (no world: a test in plain Node)
  // Made with the ship, a step at a time (the title screen runs them); after that only the shadows are worked out, while the deck is on show
  *steps() {
    if (this.ready || this.plain) return;
    const g = yield* deckSteps(); if (this.ready) return; yield; g.computeBoundingSphere(); yield; this.fit.geometry = g; stays(g.attributes.position, g.index); { const p = new THREE.BufferGeometry(), at = g.userData.planes ?? 0, all = g.userData.all ?? g.index.count; for (const k in g.attributes) p.setAttribute(k, g.attributes[k]); p.setIndex(g.index); p.setDrawRange(at, all - at); g.setDrawRange(0, at); p.boundingSphere = g.boundingSphere.clone(); this.parked.geometry = p; const S = g.userData.sight; if (S) { this.fits = new InSight(this.fit, S.fit); this.planes = new InSight(this.parked, S.planes); } } yield;
    this.skin.geometry = deckSheet(); yield; this.crew.build(); yield; yield* this._bare(); if (this.ready) return; { const W = wings(); this.u.uWingAt.value.set(W.x, W.y, W.z, W.yaw); this.u.uHinge.value.set(W.fold, W.hinge); } this.ready = true; this.photo();
  }
  // The photograph of the deck's coat; the deck looks right before it comes, and if it never does.
  photo() {
    if (this.asked || typeof Image === 'undefined' || typeof document === 'undefined') return; this.asked = true;
    try { new THREE.TextureLoader().load(new URL('../art/deck.webp', import.meta.url).href, img => { let t = img; try { const c = document.createElement('canvas'); c.width = c.height = FINE; c.getContext('2d').drawImage(img.image, 0, 0, FINE, FINE); t = new THREE.CanvasTexture(c); img.dispose(); } catch (e) { t = img; } t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; this.u.uPhoto.value = t; this.u.uHas.value = 1; }, undefined, () => {}); } catch (e) { console.warn('No picture of the deck:', e); }
  }
  // The ship's own hull without the plain things on its deck (block people, tractors, crane, trolleys, painted number): mine stand there
  // instead. The same corners, another list of faces; whatever FOES puts on the deck goes the same way: anything over the plates and clear of the island.
  *_bare() {
    const g = this.ship.hull.geometry, I = g?.index, P = g?.attributes.position; if (!I) return; const keep = [], a = I.array, p = P.array, col = g.attributes.color.array, end = g.userData?.plain ?? a.length;          // (what he marks as plain comes last: mine is finer)
    for (let i = 0; i < end; i += 3) {
      if (i % 3000 === 2997) yield;
      let lo = 99, hi = -99, x = 0, z = 0, out = -99, near = 99; for (let k = 0; k < 3; k++) { const v = a[i + k] * 3; near = Math.min(near, p[v]); lo = Math.min(lo, p[v + 1]); hi = Math.max(hi, p[v + 1]); x += p[v] / 3; z += p[v + 2] / 3; out = Math.max(out, p[v]); }
      const over = hi > Y + 0.04 && lo > Y - 0.02 && hi < 25.4 && out < 21.55 && x > portAt(z) + 1.2 && !(Math.abs(x - DECK.ball.x) < 6 && Math.abs(z - DECK.ball.z) < 2.2);
      const raft = hi < Y - 1.6 && lo > Y - 2.7 && (x > starAt(z) + 1.15 || x < portAt(z) - 1.15) && col[a[i] * 3] > 0.45;          // (mine are drums)
      const pane = out - near < 0.02 && out > 21 && ((lo > 22.35 && hi < 23.25) || (lo > 27.95 && hi < 28.85)) && !(col[a[i] * 3] > 0.5 && col[a[i] * 3 + 2] > 0.5);          // (his windows a metre wide: a warship has portholes, src/carrier-deck-hull.js; not the number on her side)
      const beam = out - near < 0.02 && out > 20.5 && lo > 26 && hi - lo > 0.13 && hi - lo < 0.17 && col[a[i] * 3] < 0.05;          // (a black beam for the rail of each gallery: mine have rails)
      if (!over && !raft && !pane && !beam) keep.push(a[i], a[i + 1], a[i + 2]);
    }
    // (and without the deck's own plates, which are my skin's at every distance: two sheets a finger apart would flicker from two kilometres off)
    const topless = function* (g, list) { const p = g.attributes.position.array, to = []; for (let i = 0; i < list.length; i += 3) { if (i % 9000 === 8997) yield; const a = p[list[i] * 3 + 1], b = p[list[i + 1] * 3 + 1], c = p[list[i + 2] * 3 + 1]; if (!(Math.min(a, b, c) > Y - 0.02 && Math.max(a, b, c) < Y + 0.1)) to.push(list[i], list[i + 1], list[i + 2]); } const b = new THREE.BufferGeometry(); for (const k in g.attributes) b.setAttribute(k, g.attributes[k]); b.setIndex(new THREE.BufferAttribute(new list.constructor(to), 1)); b.boundingSphere = g.boundingSphere; return b; };
    this.whole = g; this.bare = yield* topless(g, new a.constructor(keep)); stays(this.bare.attributes.position, this.bare.index); this.decked = yield* topless(g, a); yield* this._lid(); const s = this.ship.simple?.geometry; if (s?.index) { this.simple = s; this.simply = yield* topless(s, s.index.array); }
  }

  // Her hull once more, for whoever stands on her deck: the same corners, first all that reaches over the deck, in its order, then her sides in small places, so that what the deck hides is left out (underDeck)
  *_lid() {
    const b = this.bare, p = b.attributes.position.array, I = b.index.array, over = [], under = new Map();
    for (let i = 0; i < I.length; i += 3) {
      if (i % 6000 === 5997) yield; const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3, hi = Math.max(p[A + 1], p[B + 1], p[C + 1]); if (hi > Y - 0.03) { over.push(I[i], I[i + 1], I[i + 2]); continue; }
      const deep = Y - hi, key = `${deep < 0.5 ? 0 : deep < 1 ? 1 : deep < 2 ? 2 : deep < 6 ? 3 : 4} ${Math.floor((p[A] + p[B] + p[C]) / 36)} ${Math.floor((p[A + 2] + p[B + 2] + p[C + 2]) / 36)}`;
      let q = under.get(key); if (!q) under.set(key, q = { list: [], box: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); q.list.push(I[i], I[i + 1], I[i + 2]); for (const v of [A, B, C]) for (let k = 0; k < 3; k++) { q.box[k] = Math.min(q.box[k], p[v + k]); q.box[k + 3] = Math.max(q.box[k + 3], p[v + k]); }
    }
    const all = new I.constructor(I.length); all.set(over); let at = over.length; const sides = []; for (const q of under.values()) { all.set(q.list, at); sides.push({ box: q.box, from: at, to: at += q.list.length }); }
    const g = new THREE.BufferGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]); g.setIndex(new THREE.BufferAttribute(all, 1)); this.lid = g; this.lidOver = over.length; this.sides = sides;
  }
  // `eye` in the ship's metres: her hull as it is seen from there, or null: the whole of it
  lidded(eye) {
    if (!this.lid) return null; const S = this.steels ??= new InSight(this.ship.hull), hidden = SIGHT.all ? null : underDeck(eye); S.start(); if (!hidden) return null;
    S.add(0, this.lidOver); for (const q of this.sides) if (!hidden(q.box)) S.add(q.from, q.to); this.lid.setDrawRange(S.at[0], S.many[0]); return this.lid;
  }

  // ---------------------------------------------------------------- the shadows
  // All that stands on the ship laid flat on the deck along the sun's rays (first byte) and straight down, blurred (second: the
  // dark under things), drawn by this processor into a small sheet, a few thousandths of a second a frame, when the sun has moved.
  *_shadows(sun) {
    const cast = new Uint8Array(SW * SL), under = new Uint8Array(SW * SL), sx = SW / MASK.w, sz = SL / MASK.l, k = 1 / Math.max(sun.y, 0.035), kx = -sun.x * k, kz = -sun.z * k; let t0 = clock();
    const tri = (to, ax, ay, bx, by, cx, cy) => {
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(SL - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      for (let y = y0; y <= y1; y++) {
        const q = y + 0.5; let l = 1e9, r = -1e9;
        if ((ay <= q) !== (by <= q)) { const x = ax + (bx - ax) * (q - ay) / (by - ay); if (x < l) l = x; if (x > r) r = x; }
        if ((by <= q) !== (cy <= q)) { const x = bx + (cx - bx) * (q - by) / (cy - by); if (x < l) l = x; if (x > r) r = x; }
        if ((cy <= q) !== (ay <= q)) { const x = cx + (ax - cx) * (q - cy) / (ay - cy); if (x < l) l = x; if (x > r) r = x; }
        const i0 = Math.max(0, Math.round(l)), i1 = Math.min(SW, Math.max(Math.round(r), Math.round(l) + 1)); if (i1 > i0 && l < 1e8) to.fill(255, y * SW + i0, y * SW + i1);
      }
    };
    for (const [g, all] of [[this.fit.geometry, true], [this.bare ?? this.ship.hull.geometry, false]]) {
      const P = g.attributes.position?.array, I = g.index?.array; if (!P) continue; const X = (v, h) => (P[v] + kx * h - MASK.x0) * sx, Z = (v, h) => (P[v + 2] + kz * h - MASK.z0) * sz;
      for (let i = 0, most = g.userData.all ?? I.length; i < most; i += 3) {      // (`all`: the rougher faces that follow are the same things again)
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, lo = Math.min(P[a + 1], P[b + 1], P[c + 1]), hi = Math.max(P[a + 1], P[b + 1], P[c + 1]); if (hi < Y + 0.06 || P[a] > 90 || lo > 500 || (!all && lo < Y - 0.5)) continue;
        const ha = Math.max(0, P[a + 1] - Y), hb = Math.max(0, P[b + 1] - Y), hc = Math.max(0, P[c + 1] - Y);
        tri(cast, X(a, ha), Z(a, ha), X(b, hb), Z(b, hb), X(c, hc), Z(c, hc)); if (lo < Y + 3.4) tri(under, X(a, 0), Z(a, 0), X(b, 0), Z(b, 0), X(c, 0), Z(c, 0));
        if (i % 384 === 0 && clock() - t0 > 3) { yield; t0 = clock(); }
      }
    }
    // the second one blurred, twice each way, about a metre wide
    const tmp = new Uint8Array(SW * SL), blur = function* (from, to, n, step, rows, stride, r) { for (let j = 0; j < rows; j++) { let s = 0; const o = j * stride; for (let i = -r; i <= r; i++) s += from[o + clamp(i, 0, n - 1) * step]; for (let i = 0; i < n; i++) { to[o + i * step] = s / (2 * r + 1); s += from[o + Math.min(n - 1, i + r + 1) * step] - from[o + Math.max(0, i - r) * step]; } if (j % 64 === 0 && clock() - t0 > 3) { yield; t0 = clock(); } } };
    for (let k = 0; k < 2; k++) { yield* blur(under, tmp, SW, 1, SL, SW, 4); yield* blur(tmp, under, SL, SW, SW, 1, 4); }
    // (the first one a dot's breadth, or its edges are stairs)
    yield* blur(cast, tmp, SL, SW, SW, 1, 1); cast.set(tmp);
    const both = new Uint8Array(SW * SL * 2); for (let i = 0; i < cast.length; i++) { both[i * 2] = cast[i]; both[i * 2 + 1] = under[i]; if (i % 65536 === 0 && clock() - t0 > 3) { yield; t0 = clock(); } }
    const old = this.u.uMask.value, t = new THREE.DataTexture(both, SW, SL, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; this.u.uMask.value = t; old?.dispose?.();
  }

  _wear(m) { this.ship.hull.material = m; if (this.ship.simple) this.ship.simple.material = m; }
  // ---------------------------------------------------------------- every frame, after the ship itself has been laid out
  draw(camera, now, d) {
    const S = this.ship;
    // (nobody made it ahead of time: a few thousandths of a second a frame, from nine kilometres off)
    if (S.on && !this.ready && !this.plain && d < 9000) { this.making ??= this.steps(); const t0 = clock(); try { while (clock() - t0 < 4) if (this.making.next().done) break; } catch (e) { console.error('No close deck:', e); this.making = [][Symbol.iterator](); } }
    // Her steel and the skin of her deck are the same from the wire to the horizon; what stands on the deck is drawn within REACH
    const show = S.on && this.ready && !this.plain, close = show && d < REACH + 160;
    if (!show) { if (this.on) { this.on = this.near = false; for (const m of this.shown) m.visible = false; if (this.whole) { S.hull.geometry = this.whole; if (this.simple) S.simple.geometry = this.simple; } if (this.paint) this._wear(this.paint); } this.shake = 0; return; }
    if (!this.on) { this.on = true; this.paint = S.hull.material; this._wear(this.steel); if (this.bare) S.hull.geometry = close ? this.bare : this.decked; if (this.simply) S.simple.geometry = this.simply; }
    const dt = clamp(now - this.then, 0, 0.1), u = this.u; this.then = now; this.near = close; if (close) S.squad.visible = false;
    for (const m of this.shown) { m.visible = close || m === this.skin || (m === this.parked && d < PLANES + 160); if (m.visible) m.matrixWorld.copy(S.body); m.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, S.body); }
    if (this.fits) { lookFrom(camera, game.world?.height ?? 780); if (this.fit.visible) this.fits.seeOn(S.body, underDeck(S.toShip(camera.position, _b))); if (this.parked.visible) this.planes.seeOn(S.body); }      // (what of it is in the picture: in-sight.js)
    // ---- the light there is
    const jet = game.jet, world = game.world, atmo = jet?.atmo ?? game.atmo, amb = atmo?.ambSky, sun = u.uSunDir.value;
    if (jet?.sun && !jet.studio) u.uSunE.value.set(jet.sun.color.r, jet.sun.color.g, jet.sun.color.b).multiplyScalar(jet.sun.intensity ?? 1);
    if (amb) { const e = u.uSunE.value, l = 0.075 * (0.2126 * e.x + 0.7152 * e.y + 0.0722 * e.z); u.uAmb.value.set(amb[0] * 3 + 0.8 * l + 0.006, amb[1] * 3 + 0.95 * l + 0.008, amb[2] * 3 + 1.15 * l + 0.011); }          // (and what the sea and the haze give back, as the land has it)
   ; if (!u.uNoise.value && world?.noise) u.uNoise.value = world.noise;
    lookLess(world?.renderer, u.uPhoto.value, world?.spare ?? 0);      // (what the governor wants spared)
    u.uTurn.value.setFromMatrix4(S.body); u.uSunShip.value.copy(sun).transformDirection(S.inv);
    const rain = clamp(game.scenery?.rain ?? 0, 0, 1); u.uWet.value += clamp((rain > 0.02 ? 0.55 + 0.45 * rain : 0) - u.uWet.value, -dt * 0.02, dt * 0.25); if (S.age < 0.3) u.uWet.value = rain > 0.02 ? 0.55 + 0.45 * rain : 0;
    u.uLights.value = S.lights.value > 0.5 ? clamp((jet?.dark ?? 0.7) * 1.05, 0.15, 1) : 0.12; u.uTime.value = now % 3600;
    if (!this.job && this.maskAt.distanceToSquared(u.uSunShip.value) > 0.0012) { this.maskAt.copy(u.uSunShip.value); this.job = this._shadows(this.maskAt.clone()); }
    if (this.job) { const t0 = clock(); try { while (clock() - t0 < 3) if (this.job.next().done) { this.job = null; break; } } catch (e) { console.error(e); this.job = null; } }
    this._moments(now, dt); this._life(now, dt, d); this.beat = (this.beat ?? 0) + 1; if (close) if (d < 380 || this.beat % 3 === 0) { const e = S.body.elements, r = d < 380 ? 2.6 : 12; this.crew.update(now, this.stage, S.toShip(camera.position, _b), this.fits ? (x, y, z) => seenAt(e[0] * x + e[4] * (y + 1) + e[8] * z + e[12], e[1] * x + e[5] * (y + 1) + e[9] * z + e[13], e[2] * x + e[6] * (y + 1) + e[10] * z + e[14], r, false) >= 0 : null); }          // (from further off a third as often does)
  }
  // What the catapult and the wires are doing, read from the film and the landing (nothing here is kept by them for my sake)
  _moments(now, dt) {
    const S = this.ship, u = this.u, G = this.stage, T = game.takeoff, A = game.landing?.on && game.landing.run?.deck ? game.landing.run : null, F = game.flight, P = S.C?.player, film = T?.on && T.plan?.ship ? T : null;
    S.toShip(P?.pos ?? F?.pos ?? S.pos, _a); const size = game.jet?.model?.size, L = size?.length > 1 ? size.length : 16, W = size?.span > 1 ? size.span : 11, here = P && !P.dead && game.started && Math.abs(_a.x) < 120 && Math.abs(_a.z) < 320;
    this._jet[0] = _a.x; this._jet[1] = _a.z; G.jet = here ? this._jet : null;
    u.uJet.value.set(_a.x, here ? Math.max(0.6, _a.y - Y) : 999, _a.z, F ? F.heading - S.heading : 0); if (here && _a.y < Y - 1) u.uJet.value.y = 999; u.uJetSize.value.set(L, W, 0);
    // the catapult: `shot` runs from minus two (he has just rolled onto it) through nought (it fires) and on
    G.stand = !!film && T.t < T.plan.go; if (film) { G.shot = T.t - T.plan.go; this.fired = now - G.shot; } else G.shot = this.fired > -90 ? now - this.fired : -99;
    const len = C.z - C.end.z, over = film ? T.plan.over - T.plan.go : 2.15, out = G.shot > 0 && G.shot < over ? len * (G.shot / over) ** 2 : 0, back = clamp((G.shot - over - 2.2) / 6, 0, 1); this.shuttle = G.shot > 0 ? (G.shot < over ? -out : -len * (1 - back * back * (3 - 2 * back))) : 0; u.uShuttle.value = this.shuttle;
    // the wire
    const caught = !!A && A.caught > 0; if (caught && !this.held) this.wired = now; if (caught && A.stopped && !this.stopped) this.freed = now + 0.9; const down = !!A && A.phase === 'roll'; if (down && !this.rolls) this.touched = now; this.rolls = down; this.held = caught; this.stopped = !!(A && A.stopped); const R = game.replay; if (R?.on && R.tape?.trap) { this.wired = now - (R.t - R.tape.trap.t); this.freed = this.wired + 3.9; }          // (looked at again afterwards: they do it all over)
    G.trap = now >= this.wired && now - this.wired < 90 ? now - this.wired : -1; G.free = G.trap >= 0 ? now - this.freed : -1; if (G.free > 90 || this.freed < this.wired) G.free = -1; G.coming = A && A.phase === 'air' ? Math.abs(A.dist ?? 0) : R?.on && this.wired > now ? 60 * (this.wired - now) : Infinity;
    // the burner on the deck and the shield; how the deck trembles under it all
    const fire = here && _a.y < Y + 14 ? clamp(F?.boost ?? 0, 0, 1) : 0; u.uFire.value = fire * (0.86 + 0.14 * Math.sin(now * 61) * Math.sin(now * 37)); if (fire) { const h = u.uJet.value.w; u.uFireAt.value.set(_a.x + Math.sin(h) * (L * 0.5 + 2.6), _a.y - 0.1, _a.z + Math.cos(h) * (L * 0.5 + 2.6)); }
    const shot = G.shot > 0 && G.shot < over + 0.2 ? 0.55 + 0.45 * Math.exp(-G.shot * 3) : 0, trap = G.trap >= 0 ? Math.exp(-G.trap * 1.4) : 0; this.shake = Math.max(shot, trap, G.stand ? 0.30 * fire : 0);
  }

  // The deck about its business: an aircraft goes forward from the lift behind its tug and is backed again, at a walk; another opens its wings, and folds them; the helicopter
  // goes up and down her starboard side, and waits on her quarter while somebody lands
  _life(now, dt, d) {
    const G = this.stage, W = G.tow, u = this.u, landing = G.coming < Infinity || G.trap >= 0;
    // (somebody is on his way in: back abreast of the lift, out of his way; and nothing moves while he runs out)
    if (W.hold > 0) W.hold -= dt; else if (!W.want) W.want = W.z > 40 ? 12 : 72;
    if (G.coming < Infinity) { W.want = 72; W.hold = 0; } const left = W.want ? W.want - W.z : 0, pace = G.trap >= 0 && G.trap < 25 ? 0 : clamp(Math.abs(left) * 0.4 + 0.06, 0, landing ? 1.7 : 1.3);
    if (W.want && Math.abs(left) < 0.05) { W.want = 0; W.hold = 26; } W.v = (W.v ?? 0) + clamp((W.want ? pace : 0) - (W.v ?? 0), -dt * 1.2, dt * 0.5); if (W.want) W.z += Math.sign(left) * Math.min(W.v * dt, Math.abs(left)); W.far += Math.sign(-left) * W.v * dt; W.go = W.want && W.v > 0.08 ? Math.sign(-left) : 0;
    const w = (W.z - 12) / 60; W.x = 11.4 + 1.1 * w * w; W.yaw = Math.atan(2.2 * w / 60);
    // the wings: they open as he stands on the catapult, and otherwise every minute and a half
    if (G.stand && !this.stood) this.wing0 = now - 0.2; this.stood = G.stand; this.wing0 ??= now - 60; if (now < this.wing0) this.wing0 = now; const t = (now - this.wing0) % 96, k = t < 48 ? clamp(t / 9, 0, 1) : 1 - clamp((t - 48) / 9, 0, 1), open = k * k * (3 - 2 * k), turning = k > 0 && k < 1;
    if (turning && !this.turning && t % 48 < 1 && d < 420) { S_AT.set(u.uWingAt.value.x, Y + 3, u.uWingAt.value.z).applyMatrix4(this.ship.body); game.sound?.play?.('wingFold', { pos: S_AT, ref: 60 }); } this.turning = turning;
    u.uTow.value.set(W.x, W.z, W.yaw, 1.92 * (1 - open) + 0.012 * Math.sin(now * 7) * (turning ? 1 : 0));
    heliAt(u.uHeli.value, now, dt, landing);
  }

  // Steam, smoke and spray, as sprites in the fight's one mesh of them: `S.add(where, size, r, g, b, how much it covers, seed, ragged, shade)`
  glow(S, cam, now) {
    if (!this.near) return; const ship = this.ship, d = cam.distanceTo(ship.pos), G = this.stage, wind = 9 + ship.speed; if (d > 1100) return;
    // (a puff keeps clear of the plates, or they cut it off in a straight line; and steam and spray let a low sun through: whoever looks toward it sees them burn at the edge of white)
    const e = this.u.uSunE.value, su = this.u.uSunDir.value, _p = this._at ??= [0, 0, 0];
    const m = ship.body.elements, puff = (x, y, z, size, a, seed, shade = 1.2, long = 0) => { _p[0] = x; _p[1] = Math.abs(z) > 146 || y < Y - 1 ? y : Math.max(y, Y + size * 0.86); _p[2] = z; const w = ship.toWorld(_p, _b), dx = w.x - cam.x, dy = w.y - cam.y, dz = w.z - cam.z, c = Math.max(0, (dx * su.x + dy * su.y + dz * su.z) / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01)), g = shade > 1 ? a * (0.010 + 0.16 * c ** 8) * clamp(1.25 - su.y * 1.6, 0.25, 1) : 0; S.add(w, size, e.x * g, e.y * g, e.z * g, a, seed, 1, shade); if (long && S.streak) S.streak(m[8] * long, 0.10 * long, m[10] * long); };          // (long: drawn out along the wind, metres)
    // (thin steam and spray are light laid over what is behind them, soft all through: a puff that covers less than a fifth is drawn as a few hard scraps, and a row of those was a row of footballs)
    const A = this.u.uAmb.value, L0 = 0.07 + 0.05 * clamp(1 - su.y * 2, 0, 1), hazeR = A.x * 0.75 + e.x * L0, hazeG = A.y * 0.75 + e.y * L0, hazeB = A.z * 0.75 + e.z * L0;
    const mist = (x, y, z, size, a, long = 0) => { if (a < 0.004) return; _p[0] = x; _p[1] = y; _p[2] = z; const w = ship.toWorld(_p, _b), dx = w.x - cam.x, dy = w.y - cam.y, dz = w.z - cam.z, c = Math.max(0, (dx * su.x + dy * su.y + dz * su.z) / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.01)), g = a * (1 + 1.6 * c ** 6); S.add(w, size, hazeR * g, hazeG * g, hazeB * g, 0, 0, 0); if (long && S.streak) S.streak(m[8] * long, 0.08 * long, m[10] * long); };
    // the helicopter's lamps: red and green at its sides, a white one at the tail, a red one that beats under it
    if (this.u.uLights.value > 0.3) { const o = HELI, h = this.u.uHeli.value, t = this.u.uTime.value, sx = o.x + h.x, sy = o.y + h.y, sz = o.z + h.z, z = Math.max(0.22, d * 0.0008), lamp = (x, y, q, r, g, b, k = 1) => { _p[0] = sx + x; _p[1] = sy + y; _p[2] = sz + q; S.add(ship.toWorld(_p, _b), z * k, r, g, b, 0, 0, 0); }; lamp(1.7, 1.2, 8.9, 0.6, 6, 1.5); lamp(-1.7, 1.2, 8.9, 7, 0.6, 0.4); lamp(0, 2.6, 10.2, 5, 4.8, 4.2); if (t % 1.1 < 0.12) lamp(0, -1.1, 1.5, 12, 1.2, 0.6, 1.5); }
    // the lamps along both edges of the landing run and its red foul line, points of light from the seat (their pools on the plates are the skin's)
    if (this.u.uLights.value > 0.3) { const D = DECK.run, k = 0.75 + 0.25 * this.u.uLights.value, ux = (D.x1 - D.x0) / 208, uz = -1; for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const m = 4 + i * 15.4; _p[0] = D.x0 + ux * m + s * DECK.half * 1.0; _p[1] = Y + 0.16; _p[2] = D.z0 + uz * m; const w = ship.toWorld(_p, _b), q = w.distanceTo(cam), z = Math.max(0.30, q * 0.0022); S.add(w, z, 8.5 * k, 7.8 * k, 6.0 * k, 0, 0, 0); }
      for (let i = 0; i < 10; i++) { _p[0] = 16.4; _p[1] = Y + 0.14; _p[2] = 96 - i * 14; const w = ship.toWorld(_p, _b); S.add(w, Math.max(0.26, w.distanceTo(cam) * 0.0019), 8, 0.8, 0.4, 0, 0, 0); }
      for (let i = 0; i < 12; i++) { _p[2] = i < 2 ? (i ? -40 : 58) : 130 - (i >> 1) * 38; _p[0] = i < 2 ? 24 : i % 2 ? starAt(_p[2]) + 1.1 : portAt(_p[2]) - 1.1; _p[1] = i < 2 ? 27 : Y - 0.5; const w = ship.toWorld(_p, _b), k = i < 2 ? 1 : 0.45; S.add(w, Math.max(i < 2 ? 0.34 : 0.16, w.distanceTo(cam) * 0.0015), 7 * k, 0.6 * k, 0.3 * k, 0, 0, 0); } }      // (red: the two floods over the parked aircraft, and the lamps along the walkways under the deck's edge)
    // after dark whoever directs an aircraft does it with two lit wands
    if (this.u.uLights.value > 0.4 && d < 500) for (const i of WANDS) { const A = this.crew.at.array, o = i * 4, h = A[o + 3], c = Math.cos(h), n = Math.sin(h); for (const s of [-1, 1]) { const w = Math.sin(now * 3.4 + i + (s > 0 ? 0 : 0.35)), side = s * (0.42 + 0.06 * w), fore = -0.34 - 0.10 * w; _p[0] = A[o] + side * c + fore * n; _p[1] = A[o + 1] + 1.42 + 0.34 * w; _p[2] = A[o + 2] - side * n + fore * c; _p[1] += 0.2; S.add(ship.toWorld(_p, _b), Math.max(0.12, d * 0.0008), 8, 3.0, 0.4, 0, 0, 0); S.streak?.(0, 0.20, 0); } }
    // the slot leaks: thin wisps along it, laid over by the wind at once; thick while he stands on it
    const many = G.stand ? 26 : 10, thick = G.stand ? 0.115 : 0.05;
    for (let i = 0; i < many; i++) { const r = (i * 0.618) % 1, q = (now * (0.7 + 0.3 * r) + i * 0.37) % 1, z = C.z - 3 - r * (G.stand ? 34 : 96), a = Math.sin(q * Math.PI) * thick * (0.6 + 0.4 * Math.sin(i * 3.1)); mist(C.x + 0.3 * Math.sin(i * 5) + q * 0.5, Y + 0.25 + q * (0.5 + 0.7 * r), z + q * wind * 0.55, 0.3 + q * 1.3, a * 2.2, 0.4 + 2.6 * q); }
    // the shot: a wall of it torn aft along the whole track, low and long, gone in five seconds
    if (G.shot > 0 && G.shot < 6.5) for (let i = 0; i < 34; i++) {
      const at = i / 34, born = 2.15 * Math.sqrt(at), t = G.shot - born; if (t < 0 || t > 3.6) continue; const k = t / 3.6, z = C.z - 4 - at * (C.z - C.end.z - 6);
      const x = C.x + Math.sin(i * 7.3) * (0.4 + 2.2 * k), y = Y + 0.35 + 2.6 * k + 0.4 * Math.sin(i * 2.7), a = (1 - k) ** 1.4 * Math.min(1, t * 5);
      if (i % 2) mist(x, y + 0.4, z + wind * t * 0.8, 1.6 + 4.6 * k, 0.30 * a, 3 + 8 * k); else puff(x, y, z + wind * t * 0.8, 0.9 + 3.3 * k, 0.36 * a, i + 40, 1.3, 3 + 7 * k);
    }
    // what the shield throws up: the burner's heat over its edge
    const f = this.u.uFire.value; if (f > 0.2 && G.stand) for (let i = 0; i < 7; i++) { const q = (now * 1.3 + i / 7) % 1; mist(C.x + Math.sin(i * 9.1) * 4.2, Y + 2.8 + q * 6.5, DECK.shieldZ - 0.5 + q * 5, 1.8 + 4.5 * q, 0.07 * f * Math.sin(q * Math.PI), 2 * q); }
    // the hook on the steel, from the touch until the wire has it: a shower of sparks low over the deck behind him, yellow where they are struck, red where they die
    { const t = G.trap >= 0 ? G.trap : now - (this.touched ?? -99), end = G.trap >= 0 ? 0.5 : 0.9; if (G.jet && t >= 0 && t < end) { const L = this.u.uJetSize.value.x, h = this.u.uJet.value.w, sx = Math.sin(h), cz = Math.cos(h), k = 1 - t / end; for (let i = 0; i < 26; i++) {
      const life = 0.22 + 0.3 * ((i * 0.618) % 1), q = ((now + i * 0.37) % life) / life, back = L * 0.46 + q * life * (16 + 10 * ((i * 0.377) % 1)), side = Math.sin(i * 12.9) * q * 2.1, up = 0.10 + (1.1 + 1.7 * ((i * 0.755) % 1)) * q * (1 - q) * 1.6, hot = (1 - q) * (1 - q) * k * 22;
      _p[0] = G.jet[0] + sx * back + cz * side; _p[1] = Y + up; _p[2] = G.jet[1] + cz * back - sx * side; S.add(ship.toWorld(_p, _b), Math.max(0.05, d * 0.0006) * (1.3 - 0.6 * q), hot, hot * (0.62 - 0.34 * q), hot * (0.26 - 0.2 * q), 0, 0, 0); } } }
    // rubber burnt off as the wheels come down and as the wire takes him: two streaks of blue-grey that hang and drift aft
    if (G.trap >= 0 && G.trap < 3.2 && G.jet) for (let i = 0; i < 14; i++) { const born = i * 0.09, t = G.trap - born; if (t < 0 || t > 1.9) continue; const k = t / 1.9; puff(G.jet[0] + (i % 2 ? 1.8 : -1.8) + Math.sin(i * 4) * 0.4, Y + 0.3 + 1.4 * k, G.jet[1] + 3 + t * wind * 1.2 + i * 0.4, 0.6 + 2.6 * k, 0.32 * (1 - k) * Math.max(0, 1 - G.trap / 3.2), i + 120, 0.8); }
    // in a gale she buries her bow every eight seconds: a sheet of white goes up on either side of it, stands over the deck and is blown aft along it
    if (this.u.uWet.value > 0.4 && ship.speed > 3 && d < 1000) { const beat = now / 8.2, n = Math.floor(beat), T = (beat - n) * 8.2, big = 0.65 + 0.35 * Math.sin(n * 2.4); if (T < 3.8) for (let i = 0; i < 60; i++) {
      const r = (i * 0.618) % 1, o = (i * 0.377 + 0.13 * (i % 5)) % 1, t = T - 0.45 * r, life = 1.7 + 1.5 * o; if (t < 0 || t > life) continue; const k = t / life, s = i % 2 ? 1 : -1, up = (8 + 9 * o) * big, a = big * Math.min(1, t * 5) * (1 - k), x = s * (2.5 + 15 * r + (5 + 4 * o) * t * (1 - 0.35 * k)), y = 8 + 6 * r + up * t - 4.6 * t * t * (0.5 + 0.5 * big), z = -143 + 9 * r + (5 + 11 * k) * t * 1.5;
      mist(x, Math.abs(z) > 146 || y < Y - 1 ? y : Math.max(y, Y + 1), z, 1.6 + 5.5 * k, 0.26 * a, 2 + 7 * k); } }
    // spray over the bow as she puts it down into a sea, and a white line of it along her side
    const sea = clamp(0.25 + this.u.uWet.value, 0, 1);          // (in a calm it stays low about the bow; in foul weather it comes over the deck)
    // (small shreds of it drawn out by the wind, close to one another and to her side: big round puffs apart from one another were balls of wool)
    if (ship.speed > 3 && d < 700) for (let i = 0; i < 20; i++) { const r = (i * 0.618) % 1, beat = now / 6.5 + r * 0.10, q = beat % 1, n = Math.floor(beat), s = i % 2 ? 1 : -1; if (q > 0.42 || (n * 7) % 3 === 0) continue; const k = q / 0.42, o = (i * 0.377) % 1; mist(s * (0.9 + (3.5 + 4.5 * o) * k + 0.8 * o), 0.9 + (1.6 + 5.5 * sea + 2.2 * o) * Math.sin(Math.min(1, k * 1.12) * 2.6), -141.5 + r * 3 + k * (10 + 10 * r), 0.6 + (1.2 + 2.0 * sea) * k, (0.12 + 0.16 * sea) * Math.sin(k * Math.PI), 0.7 + (1.6 + 2.4 * sea) * k); }
  }
}

