// The carrier's deck from close by, in plain Node: what it costs, that nobody and nothing stands where aircraft go, that it gives way to
// the plain deck, that the shadows are laid, and that its shaders compile (where this machine has a driver).   node tools/deckclosetest.node.mjs
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { game } from '../src/game.js';
import { DeckClose } from '../src/carrier-deck.js';
import { HERE } from '../src/carrier-deck-shape.js';
import { PEOPLE } from '../src/carrier-crew.js';
import { DECK, deckAt, runX, portAt, starAt, buildCarrierHull } from '../src/carrier-shape.js';
import * as LOOK from '../src/carrier-deck-look.js';

let fails = 0; const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, extra); };
const tri = g => Math.min(g.index.count - g.drawRange.start, g.drawRange.count) / 3 * (g.isInstancedBufferGeometry ? g.instanceCount : 1), ship = { on: true, pos: new THREE.Vector3(), heading: 0.4, speed: 9, body: new THREE.Matrix4().makeRotationY(0.4), inv: new THREE.Matrix4().makeRotationY(-0.4), squad: { visible: true }, lights: { value: 1 }, age: 5, C: { player: { pos: new THREE.Vector3(0, 21, 0), dead: false } }, hull: { geometry: buildCarrierHull() }, toWorld: (p, o) => o.set(...p).applyMatrix4(ship.body), toShip: (p, o) => o.copy(p).applyMatrix4(ship.inv) };
game.world = { qualityName: 'best', shared: { uSunDir: { value: new THREE.Vector3(0.5, 0.4, -0.7).normalize() }, uSunAz: { value: new THREE.Vector2(1, 0) }, uSkyLut: { value: null } }, noise: null };
const K = new DeckClose(ship, {}), whole = ship.hull.geometry; for (const _ of K.steps()) void _;
const tris = K.shown.reduce((s, m) => s + tri(m.geometry), 0); check('its budget: 82,000 triangles, six draw calls, and the plain squadron\'s one less', tris < 82000 && K.shown.length === 6, `${Math.round(tris)}, of them the aircraft that are seen to 2,600 m ${Math.round(tri(K.parked.geometry))}`);
check('her steel is in the scene from the start, to be warmed', K.meshes.some(m => m.material === K.steel && !K.shown.includes(m)));
check('no broken numbers', [K.fit, K.crew.mesh, K.crew.close].every(m => Object.values(m.geometry.attributes).every(a => a.array.every(Number.isFinite))));
const P = K.fit.geometry.attributes.position, C = K.fit.geometry.attributes.aCol.array; let inWay = 0, onCat = 0;
for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (C[i * 4 + 3] === 6) continue; const u = 146 - z; if (y > DECK.y + 0.42 && y < DECK.y + 9 && u > -4 && u < 205 && Math.abs(x - runX(z)) * Math.cos(DECK.angle) < 12.6) inWay++; if (y > DECK.y + 0.42 && y < DECK.y + 9 && z < DECK.shieldZ - 8 && Math.abs(x - DECK.cat.x) < 6.8) onCat++; }
check('the landing run and the catapult are clear of things', !inWay && !onCat, `${inWay}, ${onCat}`);
check('every aircraft stands on the deck or on the lift', HERE.every(([x, z, , dy]) => dy < 0 || deckAt(x, z) !== null));
{ // a folded wing turned about the wrong height comes away from its stub, and pipes too short stand off the body: both have happened
  const { outline, STAND } = await import('../src/carrier-deck-shape.js'), bad = [], says = [];
  for (const [id, D] of Object.entries(STAND)) {
    const T = outline(id, D.fold, D.hinge); let gap = 9, short = 9;
    if (D.fold) for (const [Q] of T) if (Q.every(p => Math.abs(p[3]) > 0.7)) for (const p of Q) gap = Math.min(gap, Math.hypot(Math.abs(p[0]) - D.fold, p[1] - D.hinge));
    for (const [px, py, pz, , long] of T.pipes) { let end = -9; for (const [Q, , k] of T) if (k === 9) for (const p of Q) if (Math.hypot(p[0] - px, p[1] - py) < 1.1) end = Math.max(end, p[2]); short = Math.min(short, end - (pz - long)); }
    if ((D.fold && gap > 0.05) || short < 0.05) bad.push(id); says.push(`${id} ${D.fold ? gap.toFixed(3) : 'does not fold'}`);
  }
  check('every folded wing is on its hinge, every pipe begins inside the body', !bad.length, bad.length ? bad.join() : says.join(', '));
}
const feet = (t, stage) => { K.crew.update(t, { shot: -99, stand: false, jet: null, trap: -1, free: -1, coming: Infinity, tow: { x: 12.5, z: 72, yaw: 0.03, go: 0, far: 0 }, ...stage }); return PEOPLE.map(([, , , , what], i) => [K.crew.at.getX(i), K.crew.at.getZ(i), what]); };
const off = feet(3, {}).filter(([x, z]) => deckAt(x, z) === null && !(x > portAt(94) - 5.3 && z > 90 && z < 98)); check('everybody stands on something', !off.length, JSON.stringify(off));
const near = l => l.filter(([x, z]) => 146 - z > -4 && 146 - z < 208 && Math.abs(x - runX(z)) < 13.4 && z > -30); check('nobody on the landing run while somebody comes in', !near(feet(5, { coming: 300 })).length, JSON.stringify(near(feet(5, { coming: 300 }))));
{ let hit = []; for (let t = 0; t < 2.2; t += 0.05) for (const [x, z, w] of feet(t, { shot: t })) if (Math.abs(x - DECK.cat.x) < 6.9 && z < DECK.cat.z + 9 && z > DECK.cat.end.z) hit.push([w, +x.toFixed(1), +z.toFixed(1), +t.toFixed(2)]); check('nobody within a wing\'s breadth as it fires', !hit.length, JSON.stringify(hit.slice(0, 3))); }
ship.hull.material = 'his paint'; const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 40, 100); cam.updateMatrixWorld(); K.draw(cam, 1, 100); check('drawn close by, over a hull without the plain things and in steel of mine', K.on && ship.hull.material === K.steel && ship.hull.geometry === K.bare && !ship.squad.visible && K.bare.index.count < whole.index.count - 600, `${(whole.index.count - K.bare.index.count) / 3} plain triangles left out`);
{ let long = 0, n = 0; while (K.job && n++ < 5000) { const t = performance.now(); K.draw(cam, 1 + n / 60, 100); long = Math.max(long, performance.now() - t); } const M = K.u.uMask.value?.image.data; let dark = 0; for (let i = 0; i < M.length; i += 2) dark += M[i] > 128; check('the shadows are laid, a little at a time', M && dark > 20000 && dark < 700000 && n > 5, `${n} frames, longest ${long.toFixed(0)} ms, ${(dark / M.length * 200).toFixed(0)} % dark`); }
{ const t = process.cpuUsage(); for (let i = 0; i < 2000; i++) K.draw(cam, 60 + i / 60, 100); const c = process.cpuUsage(t), ms = (c.user + c.system) / 2e6;          // (this program's own time: the machine is shared)
  check('script a frame', ms < 0.35, `${ms.toFixed(3)} ms`); }
{ cam.position.set(-3, 21, -52); cam.updateMatrixWorld(); K.draw(cam, 90, 100); const seen = K.crew.near.n + K.crew.rest.n; check('of the crew only those in the picture are drawn', seen > 0 && seen < PEOPLE.length, `${seen} of ${PEOPLE.length}`);
  K.crew.update(90, K.stage, ship.toShip(cam.position, new THREE.Vector3())); const near = K.crew.near.n, all = near + K.crew.rest.n; const c = K.crew, by = c.near.n; let far = 0; for (let i = 0; i < by; i++) far = Math.max(far, Math.hypot(c.near.at.getX(i) + 3 * 0 - ship.toShip(cam.position, new THREE.Vector3()).x, c.near.at.getZ(i) - ship.toShip(cam.position, new THREE.Vector3()).z)); check('the nine nearest of the crew are drawn in full, everybody once', all === PEOPLE.length && by + c.rest.n === PEOPLE.length && by > 2 && by <= 9 && far < 64, `${by} within ${far.toFixed(0)} m`); }
{ const tape = { trap: { t: 20, wire: 2 } }, at = (now, t) => { game.replay = { on: true, t, tape }; K.draw(cam, now, 100); return { ...K.stage }; }; const a = at(95, 15), b = at(96, 21.5), c = at(97, 25); check('in a replay the crew acts out the trap', a.trap === -1 && a.coming < 1500 && Math.abs(b.trap - 1.5) < 1e-6 && b.free < 0 && c.free > 1, JSON.stringify([a.trap, a.coming, b.trap, c.free])); game.replay = null; K.wired = -99; }
K.draw(cam, 100, 3000); check('far off only the deck\'s own paint and her steel are left', K.on && !K.near && ship.hull.material === K.steel && K.meshes.filter(m => m.visible).map(m => m.name).join() === 'deck skin'); game.world.qualityName = 'smooth'; K.draw(cam, 101, 100); check('"Smoothest" has none of it', !K.on && ship.hull.material === 'his paint' && ship.hull.geometry === whole && K.meshes.every(m => !m.visible));
{ // the aircraft under tow keeps to its lane, gets out of the way of whoever comes in, and stands still while he runs out; the wings open and close; nothing leaves the deck
  const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 40, 100); cam.updateMatrixWorld(); const W = K.stage.tow; game.world.qualityName = 'high'; game.replay = game.landing = game.takeoff = null; K.wired = K.fired = K.freed = -99; let bad = 0, lo = 99, hi = 0, wing = [9, -9], heli = [999, -999], t = 1000;
  for (let i = 0; i < 9000; i++) { K.draw(cam, t += 1 / 30, 100); const u = K.u; lo = Math.min(lo, W.z); hi = Math.max(hi, W.z); wing = [Math.min(wing[0], u.uTow.value.w), Math.max(wing[1], u.uTow.value.w)]; heli = [Math.min(heli[0], u.uHeli.value.z), Math.max(heli[1], u.uHeli.value.z)]; if (W.x - 3.2 < runX(W.z) + 13.4 || W.x + 3.2 > 16.2) bad++; }
  check('the aircraft under tow goes up and down its own lane, wings open and fold, the helicopter gets about', !bad && lo < 13 && hi > 71 && wing[0] < 0.05 && wing[1] > 1.88 && heli[1] - heli[0] > 150, `z ${lo.toFixed(0)} to ${hi.toFixed(0)}, wings ${wing.map(x => x.toFixed(2))}, helicopter ${heli.map(x => x.toFixed(0))}`);
}
// the shaders
const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'shots/deckglsl'); fs.mkdirSync(dir, { recursive: true }); const exe = path.join(dir, 'check'), cc = spawnSync('gcc', ['-O1', '-w', '-o', exe, path.join(root, 'tools/glslcheck.c'), '-l:libEGL.so.1', '-l:libGLESv2.so.2'], { encoding: 'utf8' });
if (cc.status !== 0) console.log('no compiler or driver here: shaders not looked at');
else {
  // (put together by the real three.js behind a stand-in graphics card, as tools/jetglsltest.node.mjs does it)
  // a stand-in page
  const soft = (base = {}) => new Proxy(base, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (k === 'getImageData' || k === 'createImageData') return (...a) => { const [w, h] = a.length > 2 ? a.slice(2) : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  const canvas = () => { const g = soft(), c = { width: 64, height: 64, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => g }; return c; };
  globalThis.document = { createElement: canvas, createElementNS: canvas };
  globalThis.self ??= globalThis;
  const warn = console.warn; console.warn = () => {};

  // ...and a stand-in graphics card, that only keeps the text of the shaders it is given
  const pairs = [], codes = {}; let n = 1;
  const known = {
    getContextAttributes: () => ({ alpha: true, depth: true }), getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getExtension: () => ({}), getSupportedExtensions: () => [],
    getParameter: k => (k === codes.VERSION ? 'WebGL 2.0' : k === codes.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : k === codes.SCISSOR_BOX || k === codes.VIEWPORT ? [0, 0, 64, 64] : 4096),
    createShader: t => ({ t }), shaderSource: (s, text) => { s.text = text; }, createProgram: () => ({ s: [] }), attachShader: (p, s) => { p.s.push(s); },
    linkProgram: p => { pairs.push(p.s.map(s => s.text)); }, getProgramParameter: (p, k) => (k === codes.LINK_STATUS || k === codes.COMPLETION_STATUS_KHR ? true : 0), getShaderParameter: () => true,
    getProgramInfoLog: () => '', getShaderInfoLog: () => '', getError: () => 0, checkFramebufferStatus: () => codes.FRAMEBUFFER_COMPLETE, isContextLost: () => false, getAttribLocation: () => -1, getUniformLocation: () => null, getActiveUniform: () => null, getActiveAttrib: () => null,
  };
  const gl = new Proxy(known, { get(t, k) { if (k in t) return t[k]; if (typeof k === 'string' && /^[A-Z][A-Z0-9_]*$/.test(k)) return codes[k] ??= 5000 + n++; if (typeof k === 'string' && k.startsWith('create')) return () => ({}); return () => {}; } });
  for (const k of ['VERSION', 'SHADING_LANGUAGE_VERSION', 'SCISSOR_BOX', 'VIEWPORT', 'LINK_STATUS', 'FRAMEBUFFER_COMPLETE']) void gl[k];
  const real = new THREE.WebGLRenderer({ canvas: canvas(), context: gl }), scene = new THREE.Scene(), args = []; real.debug.checkShaderErrors = false; game.world.qualityName = 'best'; K.draw(cam, 200, 100);
  const hullMesh = new THREE.Mesh(K.bare, K.steel); hullMesh.name = 'steel'; hullMesh.frustumCulled = false; for (const m of [...K.shown, hullMesh]) { const from = pairs.length, s = new THREE.Scene(); m.visible = true; s.add(m); real.render(s, cam); pairs.slice(from).forEach((q, n) => { const f = path.join(dir, m.name.replace(/\W+/g, '-') + (n || '')); fs.writeFileSync(f + '.vert', q[0]); fs.writeFileSync(f + '.frag', q[1]); args.push(m.name, f + '.vert', f + '.frag'); }); }
  console.warn = warn; void scene; check('three.js draws all of it', args.length === 15 && real.info.render.calls > 0, `${args.length / 3} shaders`);
  const r = spawnSync(exe, args, { encoding: 'utf8', env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' } }), said = (r.stdout + r.stderr).split('\n').filter(l => l && !/MESA|libEGL/.test(l)).join('\n'); check('the shaders compile', r.status === 0, said.slice(0, 700));
}
console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
