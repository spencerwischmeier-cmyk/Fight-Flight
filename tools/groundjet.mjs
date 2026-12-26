// An aircraft on the ground for tools/sceneryview.mjs, so that its shadow and its lamps (src/ground-shade.js, the real thing) can be looked
// at without a browser. The aircraft itself is only a plain grey shape here. In a view:
//   "jet": { "u": -150, "v": 0, "up": 0, "turn": 0 (degrees off the runway), "pitch": 0, "boost": 1, "gear": 1, "wet": 0.8, "flash": 0 }, "seen": [ahead, right, above] (where the camera stands from it, looking at it), or "jet": [u, up, v], "how": { pitch, boost, ... } and the camera's own "field" and "to"
import * as THREE from 'three';
const { buildAircraft } = await import('../src/aircraft/index.js'), { mountAircraft, poseMovers } = await import('../src/jet-mount.js');
const { GroundShade } = await import('../src/ground-shade.js'), { MOMENT } = await import('../src/moment.js');
const model = buildAircraft('sf26');
const PAINTED = { tyre: [0.03, 0.03, 0.03], dark: [0.04, 0.04, 0.045], canopy: [0.03, 0.035, 0.04], canopyFramed: [0.03, 0.035, 0.04], gear: [0.5, 0.5, 0.5], nozzles: [0.1, 0.09, 0.08], bores: [0.02, 0.02, 0.02] };
const flat = new THREE.Vector3();
// all of it as one list of triangles in the aircraft's own metres, gear up or down
function bake(gear) {
  const mats = new Proxy({}, { get: (_, k) => typeof k === 'string' ? (kinds[k] ??= new THREE.MeshBasicMaterial({ name: k })) : undefined }), kinds = {};
  const m = mountAircraft(model, mats, new THREE.MeshBasicMaterial({ name: 'bores' }));
  poseMovers(model, m.movers, { pitch: 0, roll: 0, yaw: 0, sweep: 0, brake: 0, flap: 0, thrust: 0, gear, bay: 0 }, {}); m.group.updateMatrixWorld(true);
  const pos = [], nor = [], col = [], v = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3();
  m.group.traverseVisible(o => { const g = o.geometry; if (!g) return; const P = g.attributes.position, Q = g.attributes.normal, I = g.index, c = PAINTED[o.material.name] ?? [0.24, 0.25, 0.265]; N.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < (I ? I.count : P.count); i++) { const k = I ? I.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(Q, k).applyMatrix3(N).normalize(); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(...c); } });
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['tint', col]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), 3)); return g;
}
const baked = {}, N = 1024;
// the shadow map: which of its dots have anything of the aircraft in them
function shadow(g, M) {
  const px = new Uint8Array(N * N), P = g.attributes.position, q = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < P.count; i += 3) {
    q.forEach((v, k) => { v.fromBufferAttribute(P, i + k).applyMatrix4(M); v.x *= N; v.y *= N; });
    const [a, b, c] = q, A = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); if (Math.abs(A) < 1e-6) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - 0.5)); y < Math.min(N, Math.max(a.y, b.y, c.y) + 0.5); y++) for (let x = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x) - 0.5)); x < Math.min(N, Math.max(a.x, b.x, c.x) + 0.5); x++) {
      const X = x + 0.5, Y = y + 0.5, e = (p, r) => ((r.x - p.x) * (Y - p.y) - (r.y - p.y) * (X - p.x)) / A; if (e(a, b) >= 0 && e(b, c) >= 0 && e(c, a) >= 0) px[y * N + x] = 255;
    }
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}
let jet = null, body = null;
// Puts it there for one view; gives the point to look at. `cam` is moved.
export function stage(v, { scene, game, atmo, world, cam }) {
  const o = Array.isArray(v.jet) ? { ...v.how, u: v.jet[0], up: v.jet[1], v: v.jet[2] } : v.jet, b = game.scenery.base, c = Math.cos(b.heading), s = Math.sin(b.heading), gear = o.gear ?? 1, g = baked[gear] ??= bake(gear), white = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
  const lamps = SKY_LAMPS(game), A = (n, k) => new THREE.BufferAttribute(new Float32Array(n), k), L = model.anchors.lights ?? {}, G = model.anchors.gear ?? [], low = gear > 0.5 ? -Math.min(...G.map(p => p.y)) : 1.2;
  if (!jet) {
    const vert = 'attribute vec3 tint; varying vec3 vN, vC; void main() { vN = mat3(modelMatrix) * normal; vC = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const frag = 'uniform vec3 uSunDir, uSunE, uAmb; varying vec3 vN, vC; void main() { vec3 n = normalize(vN); gl_FragColor = vec4(vC * (uSunE * max(dot(n, uSunDir), 0.0) * 0.3183 + uAmb * (0.65 + 0.35 * n.y)), 1.0); }';
    body = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { uSunDir: { value: atmo.sunDir }, uSunE: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Vector3() } } })); body.frustumCulled = false; scene.add(body);
    const cam2 = new THREE.OrthographicCamera(-13, 13, 13, -13, 4, 80);
    jet = { scene, group: body, model, shared: { uProbe: { value: white } }, atmo, moment: { light: [1, 1, 1], struck: 0 }, sun: { castShadow: true, shadow: { camera: cam2, map: { depthTexture: null } } }, burner: { reach: 1 },
      lamps: { geometry: { attributes: { position: A(15, 3), aOn: A(5, 1) } }, material: { uniforms: { uTime: { value: 0 } } } }, pipes: new THREE.Vector3(0, 0, model.size.box.max.z) };
    jet.shade = new GroundShade(jet);
    // (this viewer has no comparing shadow textures: a plain picture of what is in the map does the same)
    const m = jet.shade.shade.material; m.fragmentShader = m.fragmentShader.replace('sampler2DShadow', 'sampler2D').replace(/1\.0 - texture\(uMap, vec3\((.*?), 0\.98\)\)/, 'texture(uMap, $1).r');
  }
  body.geometry = g; body.visible = true;
  const u = o.u ?? 0, w = o.v ?? 0; body.position.set(b.x + c * u - s * w, b.height + low + (o.up ?? 0), b.z + s * u + c * w);
  body.quaternion.setFromEuler(new THREE.Euler((o.pitch ?? 0) * Math.PI / 180, Math.atan2(c, s) + (o.turn ?? 0) * Math.PI / 180, 0, 'YXZ')); body.updateMatrixWorld();
  const e = atmo.sunIrradiance(0.05), am = atmo.ambSky; body.material.uniforms.uSunE.value.set(...e); body.material.uniforms.uAmb.value.set(...am).multiplyScalar(2);
  const p = jet.lamps.geometry.attributes, on = p.aOn; [L.right, L.left, L.tail, L.beacon].forEach((q, i) => { on.setX(i, q ? 1 : 0); if (q) p.position.setXYZ(i, q.x, q.y, q.z); }); p.position.setXYZ(4, 0, Math.min(...G.map(q => q.y)) + 1.1, Math.min(...G.map(q => q.z)));
  jet.landingOn = gear; jet.burnNow = (o.boost ?? 0) * (24 + 30 * lamps); jet.lamps.material.uniforms.uTime.value = (o.flash ? 0.99 : 0.2) / 0.85; if (o.wet != null) Object.defineProperty(game.scenery, 'wet', { value: o.wet, configurable: true }); jet.moment.light = e;
  const [ahead, right, above] = v.seen ?? [-22, 6, 5], from = v.field && !v.seen ? cam.position.clone() : null, look = cam.quaternion.clone(), f = new THREE.Vector3(0, 0, -1).applyQuaternion(body.quaternion).setY(0).normalize(); cam.position.copy(body.position).addScaledVector(f, ahead).add(flat.set(-f.z * right, above, f.x * right)); cam.lookAt(body.position.x + f.x * 4, body.position.y + (v.lookUp ?? 0), body.position.z + f.z * 4); if (from) { cam.position.copy(from); cam.quaternion.copy(look); } cam.updateMatrixWorld();
  // the burner on the land (src/moment.js)
  if (jet.burnNow > 0) { const at = jet.pipes.clone().add(flat.set(0, 0.5, 1.6)).applyQuaternion(body.quaternion).add(body.position), h = Math.min(1, Math.max(at.y - b.height, 2) / 40), k = jet.burnNow * ((2 + 9 * lamps) * (1 - h * h) + 45 * h * h) * (0.15 + 0.85 * lamps); MOMENT.uMoA.value.set(at.x, at.y, at.z, 9); MOMENT.uMoAc.value.set(k, k * 0.448, k * 0.21); } else MOMENT.uMoAc.value.set(0, 0, 0);
  jet.shade.update(cam, world, true, false, lamps, atmo.sunDir); if (process.env.WET) { const q = jet.shade.shade.material.uniforms, w = jet.shade._field()?.uWetGround; console.log('wet', w?.value, q.uWetG.value, q.uEye.value.toArray().map(x => +x.toFixed(1)), q.uSkyLow.value.toArray(), q.uSize.value.toArray()); if (o.wet) q.uWetG.value = o.wet; }
  { const Q = jet.shade.all, f = x => x.map(n => +n.toFixed(4)).join(' '); console.log(`${game.scenery.sky}: sun ${f(Q.uSunLow.value.toArray())} x ${Q.uSunK.value} x ${atmo.sunDir.y.toFixed(3)}, sky ${f(Q.uAmbSky.value.toArray())} x ${Q.uAmbK.value}, fill ${Q.uFill.value.toFixed(4)}`); }
  const U = jet.shade.shade.material.uniforms; if (jet.shade.shade.visible) U.uMap.value = shadow(g, U.uShade.value.clone().multiply(new THREE.Matrix4().makeRotationFromQuaternion(body.quaternion)));
}
let SKY_LAMPS = () => 0; const { SKIES } = await import('../src/sky.js'); SKY_LAMPS = game => SKIES[game.scenery.sky]?.lamps ?? 0.7;
