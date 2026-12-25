// The jet's shadow and lamps on the ground (src/ground-shade.js) without a picture: does the sheet lie where the shadow falls, on the
// airfield and on a ship's deck, is it gone up high and in the seat, and does it leave the shadow map's own numbers alone?
// usage: node tools/lightgroundtest.node.mjs
import * as THREE from 'three';
import { game } from '../src/game.js';
import { GroundShade, deckShape } from '../src/ground-shade.js';
let bad = 0; const check = (n, ok, more = '') => { console.log(ok ? 'PASS' : 'FAIL', n, more); if (!ok) bad++; };
const near = (a, b, e = 0.02) => Math.abs(a - b) < e, V = (x, y, z) => new THREE.Vector3(x, y, z);
const sunDir = V(0.4, 0.5, -0.6).normalize(), A = n => new THREE.BufferAttribute(new Float32Array(n), n === 5 ? 1 : 3), cam = new THREE.OrthographicCamera(-13, 13, 13, -13, 4, 80);
const jet = { scene: new THREE.Scene(), group: new THREE.Group(), shared: { uProbe: { value: null } }, atmo: { sunDir, ambSky: [0.2, 0.3, 0.5] }, moment: { light: [3, 2.5, 2], struck: 0 }, sun: { castShadow: true, shadow: { camera: cam, map: null, matrix: new THREE.Matrix4() } },
  model: { size: { span: 11, length: 16 }, anchors: { gear: [V(0, -2, -5), V(-1.5, -2, 1.5), V(1.5, -2, 1.5)] } }, pipes: V(0, 0, 8), burnNow: 0, burner: { reach: 1 }, landingOn: 1, lamps: { geometry: { attributes: { position: A(15), aOn: A(5) } }, material: { uniforms: { uTime: { value: 0 } } } } };
const G = new GroundShade(jet), world = { qualityName: 'sharp' }, eye = { position: V(0, 0, 0) };
const at = (x, y, z) => { jet.group.position.set(x, y, z); jet.group.quaternion.setFromEuler(new THREE.Euler(0, 1.1, 0)); eye.position.set(x + 15, y + 6, z + 15); };
const corners = m => { const P = m.geometry.attributes.position, R = m.material.uniforms.uRel.value; return Array.from({ length: P.count }, (_, i) => V().fromBufferAttribute(P, i).applyMatrix4(R)); };
const inside = (m, p) => { const inv = m.material.uniforms.uRel.value.clone().invert(), q = p.clone().applyMatrix4(inv); return Math.abs(q.x) <= 1 && Math.abs(q.z) <= 1 && near(q.y, 0, 0.05); };

game.scenery = { base: { x: 30000, z: 12000, height: 27, heading: 0.7 }, wet: 0 };
for (const up of [2, 12, 60, 200]) {
  at(30020, 27 + up, 12010); const held = jet.sun.shadow.matrix.clone(); G.update(eye, world, true, false, 0, sunDir);
  const U = G.shade.material.uniforms, foot = sunDir.clone().multiplyScalar(-up / sunDir.y), q = foot.clone().applyMatrix4(U.uShade.value), tip = V(5, 0, 0).applyQuaternion(jet.group.quaternion), fall = tip.clone().addScaledVector(sunDir, -(up + tip.y) / sunDir.y), t = fall.clone().applyMatrix4(U.uShade.value), t2 = tip.clone().applyMatrix4(U.uShade.value);
  check(`${up} m up: the sheet lies on the ground where the shadow falls`, G.shade.visible && corners(G.shade).every(c => near(c.y, -up, 0.01)) && inside(G.shade, foot) && inside(G.shade, fall));
  check(`${up} m up: the middle and a wingtip are found in the shadow map`, near(q.x, 0.5, 1e-3) && near(q.y, 0.5, 1e-3) && near(t.x, t2.x, 1e-3) && near(t.y, t2.y, 1e-3) && t.z > t2.z && jet.sun.shadow.matrix.equals(held));
}
at(30020, 29, 12010); G.update(eye, world, true, false, 0, sunDir);
check('on its wheels the tyres darken the ground', G.shade.material.uniforms.uWheels.value.filter(w => w.w > 0.9).length === 3 && !G.glow.visible && jet.floorUnder === 27);
G.update(eye, world, true, false, 1, sunDir); check('by night its lamps are on the ground, ahead of it', G.glow.visible && inside(G.glow, V(0, -2, -60).applyAxisAngle(V(0, 1, 0), 1.1)) && G.glow.material.uniforms.uLamp.value.x > 0);
G.update(eye, world, true, true, 0, sunDir); check('from the seat no shadow is drawn', !G.shade.visible);
at(30020, 500, 12010); G.update(eye, world, true, false, 1, sunDir); check('high up nothing is drawn', !G.shade.visible && !G.glow.visible);
at(50000, 50, 12010); G.update(eye, world, true, false, 1, sunDir); check('away from both places nothing is drawn', !G.shade.visible && jet.floorUnder === null);
// a ship: 300 m long, its deck wider to port in the middle
const body = new THREE.Matrix4(), wide = z => [-30 - 8 * Math.cos(z / 100), 30], ship = { on: true, pos: V(1000, 0, 2000), body, toWorld: (p, o) => o.set(...p).applyMatrix4(body), deckAt: (x, z) => { const l = V(x, 0, z).applyMatrix4(body.clone().invert()), [a, b] = wide(l.z); return Math.abs(l.z) > 150 || l.x < a || l.x > b ? null : 19; } };
body.compose(ship.pos, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.8), V(1, 1, 1)); const D = deckShape(ship), P = D.geometry.attributes.position; let off = 0; for (let i = 0; i < P.count; i++) off = Math.max(off, Math.abs(P.getX(i) - wide(P.getZ(i))[i % 2]));
check('the deck\'s shape is found by asking the ship', D.y === 19 && P.count === 122 && off < 0.03, `worst ${off.toFixed(3)} m`);
game.carrier = ship; at(1010, 21, 2010); G.update(eye, world, true, false, 0, sunDir); const c = corners(G.shade)[0], w = V(P.getX(0), 19, P.getZ(0)).applyMatrix4(body).sub(jet.group.position);
check('on the deck the sheet is the deck itself, seen from the jet', G.shade.geometry === G.deck.geometry && c.distanceTo(w) < 0.01 && jet.floorUnder === 19);
// the rough shadows the runway's and the deck's own shaders have step back while this one is drawn
const way = new THREE.Mesh(new THREE.BufferGeometry(), { uniforms: { uJetWay: { value: new THREE.Vector4(1, 0, 8, 5) }, uJetLamp: { value: 1 } } }); jet.scene.add(way); ship.close = { u: { uJet: { value: new THREE.Vector4(0, 2, 0, 0) } } }; G.update(eye, world, true, false, 1, sunDir);
const J = way.material.uniforms.uJetWay.value, kept = J.z === 8 && ship.close.u.uJet.value.y === 999; at(30020, 29, 12010); G.update(eye, world, true, false, 1, sunDir); check('one jet, one shadow', kept && J.x === 1 && J.z === 0 && J.w === 0 && way.material.uniforms.uJetLamp.value === 0);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
