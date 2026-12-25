// For the model viewer only (nothing in the game imports this): the FOES bot's three aircraft side by side on one
// sheet, so one viewer run shows all of them.
//   node /home/claude/run/tools/modelshot.mjs <worktree> src/aircraft/foes-show.js:row shots/row.png '{"args":[{"input":{"pitch":1,"roll":1,"yaw":1,"brake":1,"flap":1}}]}'
import { buildFriendMid } from '../friend-shape.js';
import * as THREE from 'three';
import { assembleAircraft } from './index.js';

export function row(opts = {}) {
  const group = new THREE.Group();
  (opts.ids ?? ['fs17', 'aj8', 'cj3']).forEach((id, i, all) => {
    const a = assembleAircraft(id, opts);
    a.position.x = (i - (all.length - 1) / 2) * (opts.gap ?? 15.5);
    group.add(a);
  });
  return group;
}
// The same three one above the other, for close looks at noses or tails in a side or quarter view:
//   '{"args":[{}],"views":[[55,12],[-60,-10]],"zoom":1.7,"target":[0,0,-4.5],"w":1100,"h":1500,"cols":2}'
export function stack(opts = {}) {
  const group = new THREE.Group();
  (opts.ids ?? ['fs17', 'aj8', 'cj3']).forEach((id, i, all) => {
    const a = assembleAircraft(id, opts);
    a.position.y = ((all.length - 1) / 2 - i) * (opts.gap ?? 5.2);
    group.add(a);
  });
  return group;
}
// What hangs on the rails (stores.js), side by side, each under a short dark bar standing in for the rail:
//   '{"look":"clay","views":[[35,18],[90,0],[0,0],[-35,-25]],"cols":2}'
import { STORE_KINDS, buildStore } from './stores.js';
export function stores(opts = {}) {
  const group = new THREE.Group();
  STORE_KINDS.forEach((kind, i) => {
    const s = buildStore(kind), m = new THREE.Mesh(s.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
    m.name = kind; m.position.x = (i - 1) * (opts.gap ?? 0.9);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 1.6), new THREE.MeshStandardMaterial({ color: 0x303236 }));
    bar.name = 'rail'; bar.position.set(m.position.x, 0.02, 0);
    group.add(m, bar);
  });
  return group;
}
// The enemy's shapes in their own paint (vertex colours), side by side: '{"args":[{"kinds":["fighter","ace","drone"]}],"look":"clay"}'
import { buildEnemyShape } from '../enemy-shapes.js';
export function enemies(opts = {}) {
  const group = new THREE.Group(), kinds = opts.kinds ?? ['fighter', 'ace', 'drone'];
  kinds.forEach((kind, i) => {
    const m = new THREE.Mesh(buildEnemyShape(kind, !!opts.far), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 }));
    m.name = kind; m.position.x = (i - (kinds.length - 1) / 2) * (opts.gap ?? 13);
    group.add(m);
  });
  return group;
}
// An aircraft with a store hung at every rail anchor (what the drawing code does in the game), to see sizes and
// clearances: '{"args":["cj3",{"kinds":["short","long","pod"]}],"views":[[35,-14],[0,0],[90,0]]}'
import { buildAircraft } from './index.js';
export function armed(id = 'cj3', opts = {}) {
  const group = new THREE.Group(), rails = buildAircraft(id).anchors.rails, kinds = opts.kinds ?? ['short', 'long', 'pod'];
  group.add(assembleAircraft(id, opts));
  rails.forEach((p, i) => {
    const m = new THREE.Mesh(buildStore(kinds[(i >> 1) % kinds.length]).geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    m.name = 'store' + i; m.position.copy(p);
    group.add(m);
  });
  return group;
}
// Every cockpit (cockpits.js) as its pilot sees it, the nine set far apart in a row, for the viewer's views from a place:
//   node tools/seatviews.mjs prints the options (a view from each eye); the tub is brightened so its shapes can be read.
import { cockpitFor } from './index.js';
export const SEAT_IDS = ['sf26', 'fs17', 'bw52', 'st44', 'vg31', 'aj8', 'dl9', 'tb12', 'cj3'], SEAT_GAP = 40;
export function seats(opts = {}) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), plain = new THREE.MeshStandardMaterial();
  (opts.ids ?? SEAT_IDS).forEach((id, i) => {
    const s = cockpitFor(id); if (!s) return;
    const g = new THREE.Group(); g.position.x = i * SEAT_GAP; group.add(g);
    const tub = s.tub.clone(), c = tub.attributes.color;
    for (let k = 0; k < c.array.length; k++) c.array[k] = Math.min(1, Math.sqrt(c.array[k]) * (opts.bright ?? 1.25));
    const put = (geo, name, m = plain) => { const mesh = new THREE.Mesh(geo, m); mesh.name = name; g.add(mesh); return mesh; };
    put(tub, 'tub', mat);
    const quad = q => { const geo = new THREE.BufferGeometry(), p = []; for (const k of [0, 1, 2, 0, 2, 3]) p.push(...q[k]); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals(); return geo; };
    for (const [name, q] of Object.entries(s.screens ?? {})) put(quad(q.map(p => [p[0], p[1], p[2] + 0.002])), name);
    for (const d of s.dials ?? []) { const m = put(new THREE.CircleGeometry(d.radius, 20), d.kind === 'attitude' ? 'attitude' : 'dial'); m.position.set(d.centre[0], d.centre[1], d.centre[2] + 0.003); }
    if (s.glass) { const q = s.glass.corners; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], w = 0.004; put(quad([[a[0] - w, a[1] - w, a[2]], [b[0] + w, b[1] - w, b[2]], [b[0] + w, b[1] + w, b[2]], [a[0] - w, a[1] + w, a[2]]]), 'hud'); } }
    for (const L of [s.stick, s.throttle]) if (L) { const a = new THREE.Vector3(...L.base), b = new THREE.Vector3(...L.top), m = put(new THREE.BoxGeometry(0.03, a.distanceTo(b), 0.03), 'lever'); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
    if (opts.frame) put(buildAircraft(id).parts.frame, 'outframe');
  });
  return group;
}

// The friends' middle versions side by side (src/friend-shape.js), in rows of three
//   modelshot.mjs <worktree> src/aircraft/foes-show.js:friends shots/x.png '{"args":[["sf26","vg31"]]}'
export function friends(ids = ['sf26', 'dl9', 'st44', 'cj3', 'tb12', 'aj8', 'vg31', 'fs17', 'bw52']) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
  ids.forEach((id, i) => { const m = new THREE.Mesh(buildFriendMid(id), mat); m.name = id; m.position.set((i % 3 - 1) * 19, 0, (Math.floor(i / 3) - 1) * 26); group.add(m); });
  return group;
}

// The viewer paints everything with its own material. This draws with the GAME'S materials instead (enemies, friends, the
// Nightwharf), on a canvas laid over the viewer's page, six views, and stops with an error if a shader does not build.
//   modelshot.mjs <worktree> src/aircraft/foes-show.js:real shots/x.png '{"args":[{"sky":"noon"}],"w":700,"h":420,"cols":3,"views":[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]]}'
export async function real(o = {}) {
  const [{ dressFoes }, { FriendMids }, { FortressMeshes }, { PARTS }, E, { withFar }, I] = await Promise.all([import('../foe-look.js'), import('../friend-shape.js'), import('../fortress-look.js'), import('../fortress-shape.js'), import('../enemy-shapes.js'), import('../effects.js'), import('./index.js')]);
  const W = 700, H = 420, cols = 3, dusk = o.sky === 'dusk', bad = [];
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.debug.onShaderError = (gl, prog, vs, fs) => { bad.push(`${gl.getProgramInfoLog(prog)} ${gl.getShaderInfoLog(vs)} ${gl.getShaderInfoLog(fs)}`); };
  renderer.setSize(W * cols, H * 2); renderer.autoClear = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.style.cssText = 'position:fixed;left:0;top:0;z-index:99'; document.body.append(renderer.domElement);
  const dot = (r, a, float) => { const t = new THREE.DataTexture(float ? new Float32Array([r, 0, 0, a]) : new Uint8Array([r, 0, 0, a]), 1, 1, THREE.RGBAFormat, float ? THREE.FloatType : THREE.UnsignedByteType); t.needsUpdate = true; return t; };
  const far = { uCloudTex: { value: dot(0, 0) }, uCloudDist: { value: dot(60000, 1, true) }, uVeilRes: { value: new THREE.Vector2(W * cols, H * 2) }, uHaze: { value: new THREE.Color(0.5, 0.6, 0.75) } };
  const scene = new THREE.Scene(), sky = new THREE.Scene();
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 p; void main() { float h = normalize(p).y; gl_FragColor = vec4(h > 0.0 ? mix(vec3(${dusk ? '1.3,0.7,0.35' : '0.75,0.85,1.0'}), vec3(${dusk ? '0.12,0.16,0.3' : '0.16,0.32,0.7'}), pow(h, 0.5)) : vec3(0.06, 0.1, 0.13), 1.0); }` })));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(sky).texture; scene.background = scene.environment;
  const sun = new THREE.DirectionalLight(dusk ? 0xffb070 : 0xfff2e0, 3); sun.position.set(60, dusk ? 25 : 90, -50); scene.add(sun);
  const many = (g, n) => { const m = new THREE.InstancedMesh(g, withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }), far), n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.count = 0; m.frustumCulled = false; return m; };
  const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), set = {}, put = (m, mat) => { m.setMatrixAt(m.count++, mat); m.visible = true; };
  for (const k of E.ENEMY_KINDS) { set[k] = { close: many(E.buildEnemyShape(k), 2) }; scene.add(set[k].close); }
  dressFoes(set, far); put(set.fighter.close, at(-14, 0, 0)); put(set.ace.close, at(4, 0, 0)); put(set.drone.close, at(18, 0, 0)); put(set.heavy.close, at(0, 0, 400));
  const mids = new FriendMids({ jetMeshes: [], jet: { scene }, now: 0 }, far, 2);
  ['sf26', 'vg31'].forEach((id, i) => { mids._begin(id); while (mids.job) mids.work(500); const m = mids.kinds[id].mesh, S = m.geometry.attributes.aStick; if (o.stick) S.setXYZW(0, ...o.stick, 0); put(m, at(i * 20 - 10, 0, -400)); });
  const ship = new FortressMeshes(far, many), far2 = new FortressMeshes(far, many);
  for (const i of o.dead ?? [2, 9, 6, 12]) ship.life.value[PARTS[i].tag] = 0;
  const aim = PARTS.filter(p => p.kind === 'turret').map((_, i) => [i * 0.8, 0.4]);
  ship.draw([at(0, 0, 3000), at(0, 0, 3000)], { near: true, aim, dish: 0.4, open: 1 }); far2.draw([at(0, 0, 9000), at(0, 0, 9000)], { near: false, aim, dish: 0, open: 0 });
  scene.add(...ship.all, ...far2.all);
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.5, 60000), look = [[[-24, 9, -26], [2, 0, 0]], [[22, 16, 30], [-2, 0, 0]], [[-30, 26, 366], [0, 0, 402]], [[-10, 8, -428], [0, 0, -402]], o.close ?? [[-44, 46, 3050], [2, 4, 2998]], [[-330, 130, 8600], [0, 0, 9000]]];
  look.forEach(([p, q], i) => { cam.position.set(...p); cam.lookAt(new THREE.Vector3(...q)); cam.updateMatrixWorld(); const x = (i % cols) * W, y = (1 - Math.floor(i / cols)) * H; renderer.setViewport(x, y, W, H); renderer.setScissor(x, y, W, H); renderer.setScissorTest(true); renderer.clear(); renderer.render(scene, cam); });
  if (bad.length) throw new Error('A shader did not build: ' + bad.join('\n').slice(0, 1500));
  return new THREE.BoxGeometry(1, 1, 1);
}

// The big ones of round 10 side by side (add "far": true for the far shapes):
//   '{"args":[{}],"views":[[35,18],[150,20],[90,0],[0,88],[-40,-30],[180,5]],"cols":2,"w":1100,"h":420}'
export function bigFoes(opts = {}) {
  const group = new THREE.Group();
  (opts.kinds ?? ['jammer', 'gunship', 'transport']).forEach((kind, i, all) => {
    const m = new THREE.Mesh(buildEnemyShape(kind, !!opts.far), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    m.name = kind; m.position.x = (i - (all.length - 1) / 2) * (opts.gap ?? 42); group.add(m);
  });
  return group;
}
// The hands on their levers, a stick's and a throttle's side by side, and the transport further off:
//   '{"args":[{}],"cols":3,"views":[{"from":[0.1,0.35,0.45],"at":[0,0,0],"fov":40},{"from":[-0.5,0.2,0.2],"at":[0,0,0],"fov":50},{"from":[40,18,-160],"at":[0,2,-100],"fov":40}]}'
export async function hands(opts = {}) {
  const [{ buildCockpit }, { buildAircraft }] = await Promise.all([import('./cockpits.js'), import('./index.js')]), group = new THREE.Group();
  const add = (g, name, at, x) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })); m.name = name; if (at) m.position.set(x - at[0], -at[1], -at[2]); group.add(m); return m; };
  const s = buildCockpit(opts.id ?? 'st44', buildAircraft(opts.id ?? 'st44'));
  // (brightened: they are made for the dark of a cockpit)
  for (const k of ['stick', 'throttle']) { const c = s[k].geometry.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] = Math.min(1, c.array[i] * 3); add(s[k].geometry, k, s[k].top, k === 'stick' ? 0.12 : -0.12); }
  add(buildEnemyShape('transport'), 'transport').position.z = -100;
  return group;
}
