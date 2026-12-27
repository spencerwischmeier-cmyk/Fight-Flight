// The pieces of src/warm-bits.js on three.js's own renderer over a chip that says yes: every thing drawn once and once only, few kinds a frame, empty pools too, nothing left changed after it, no thing without a shape, no lamp too many.
import { openPage, asked, chip } from './wholepage.mjs';
openPage('http://localhost/index.html?nosw=1', {}); const THREE = await import('three'); const { WarmBits } = await import('../src/warm-bits.js');
let bad = 0; const check = (t, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more); };
const canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, context: chip }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); r.autoClear = false; r.shadowMap.enabled = true; camera.position.set(0, 0, 50);
const hdr = new THREE.WebGLRenderTarget(640, 300, { type: THREE.HalfFloatType }), box = () => new THREE.BoxGeometry(1, 1, 1), done = new WeakSet(), sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun);
const shut = new THREE.Group(); shut.visible = false; shut.add(new THREE.PointLight()); scene.add(shut); const all = [];
for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(box(), new THREE.MeshStandardMaterial({ name: 'm' + i, transparent: i % 3 === 0 })); m.position.x = 9000 * i; m.castShadow = i % 2 === 0; if (i % 4 === 1) m.visible = false; (i % 5 === 2 ? shut : scene).add(m); all.push(m); }
const pool = new THREE.InstancedMesh(box(), new THREE.MeshStandardMaterial(), 40); pool.count = 0; scene.add(pool); all.push(pool);
const ig = new THREE.InstancedBufferGeometry().copy(box()); ig.instanceCount = 0; const sparks = new THREE.Mesh(ig, new THREE.MeshBasicMaterial()); shut.add(sparks); all.push(sparks);
const none = box(); none.setDrawRange(0, 0); const trail = new THREE.Mesh(none, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); scene.add(trail); all.push(trail);
const late = new THREE.Mesh(new THREE.BufferGeometry(), all[0].material); late.name = 'late'; scene.add(late);
const drawn = new Map(), lamps = new Set(), real = r.renderBufferDirect, into = new Set(); r.renderBufferDirect = function (c, s, g, m, o, k) { const n = asked.draws; real.call(this, c, s, g, m, o, k); if (asked.draws > n && s) drawn.set(o, (drawn.get(o) ?? 0) + 1); else if (s) drawn.set(o, drawn.get(o) ?? 0); into.add(r.getRenderTarget()?.width); };
const state = () => JSON.stringify([...all, late, shut, sun].map(o => [o.visible, o.frustumCulled, o.layers.mask, o.count, o.geometry?.instanceCount === Infinity ? 'all' : o.geometry?.instanceCount, o.geometry?.drawRange?.count === Infinity ? 'all' : o.geometry?.drawRange?.count])) + r.autoClear + r.shadowMap.autoUpdate + r.shadowMap.needsUpdate;
let told = 0; const before = state(), W = new WarmBits(r, { scene: () => scene, camera, target: () => hdr, done, shadow: () => told++ }); let n = 0, most = 0;
while (n < 200) { const p = r.info.programs?.length ?? 0, more = W.step(); most = Math.max(most, (r.info.programs?.length ?? 0) - p); if (!more) break; n++; }
check('every thing is drawn, once', all.every(o => drawn.get(o) === 1), all.filter(o => drawn.get(o) !== 1).map(o => `${o.material.name || o.type} ${drawn.get(o)}`).join()); check('a few a frame', n >= 6 && n <= 20, `${n} frames for ${all.length}`);
check('nothing without a shape', !drawn.has(late) && !done.has(late)); check('into a small picture', [...into].every(w => w === 16 || w === sun.shadow.mapSize.width), [...into].join()); check('all is as it was', state() === before); check('the kept shadows are told to come again', told > 0);
{ const n0 = r.info.programs.length; r.setRenderTarget(hdr); for (const o of all) r.compile(o, camera, scene); r.setRenderTarget(null); check('the same shaders as are ordered ahead: a lamp in something hidden stays out', r.info.programs.length === n0, `${n0}, ${r.info.programs.length}`); }
drawn.clear(); check('and nothing a second time', !W.step() && !drawn.size); late.geometry = box(); let k = 0; while (W.step() && k++ < 9); check('what gets its shape later is drawn then', drawn.get(late) === 1 && drawn.size === 1);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
