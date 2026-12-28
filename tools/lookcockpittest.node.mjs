// The cockpit's light and materials (src/cockpit-look.js), in plain Node: every piece of shader lands where it should
// in three.js's own shaders (a missed `replace` fails silently and the cockpit simply looks flat), the sun is turned
// into the aircraft's axes, and the screens are told where they stand. Also the gaps round control surfaces
// (evenWalls and markSlits in src/jet-mount.js) on every aircraft. A mistake INSIDE a shader is only seen in Chrome.
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { seatLook, seatSurface, behindGlass, glassPlate, makeHood, lightSeat, placeScreens } from '../src/cockpit-look.js';
import { evenWalls, markSlits, ownFinStrip } from '../src/jet-mount.js';
import { buildAircraft } from '../src/aircraft/index.js';
let bad = 0, n = 0;
const check = (what, ok, extra = '') => { n++; if (!ok) { bad++; console.log('FAIL', what, extra); } };
const near = (a, b) => Math.abs(a - b) < 1e-5;
const U = seatLook(null);
const compile = (m, lib) => { const sh = { uniforms: {}, vertexShader: THREE.ShaderLib[lib].vertexShader, fragmentShader: THREE.ShaderLib[lib].fragmentShader }; m.onBeforeCompile(sh); return sh; };
{ const sh = compile(seatSurface(new THREE.MeshStandardMaterial({ vertexColors: true }), U), 'standard');
  for (const [what, word, where] of [['place', 'vSeatAt = position', 'vertexShader'], ['colour', 'sCloth', 'fragmentShader'], ['what it is made of', 'vSeatK = vec3(uv, kind)', 'vertexShader'], ['lamps after dark', 'totalEmissiveRadiance += vColor', 'fragmentShader'], ['the pilot in the sun\'s way', 'directLight.color *= seatClear()', 'fragmentShader'], ['roughness', '0.97, sSoft', 'fragmentShader'], ['metal', '0.7, max(sBare', 'fragmentShader'], ['grain in the normal', 'sFine.rgb - 0.5', 'fragmentShader'], ['screens\' light', 'near * uGlowing', 'fragmentShader']]) check('a lit surface gets its ' + what, sh[where].includes(word));
  check('...and every number it reads', ['uGrain', 'uSunSeat', 'uBox', 'uPanelZ', 'uGlowing', 'uSeatEye', 'uDaySeat'].every(k => sh.uniforms[k] === U[k])); }
for (const dome of [false, true]) {
  const m = behindGlass(new THREE.MeshBasicMaterial({ map: new THREE.Texture() }), U, dome), sh = compile(m, 'basic');
  check('glass over a ' + (dome ? 'dial' : 'screen'), sh.vertexShader.includes('vPane =') && sh.fragmentShader.includes(dome ? 'fromMid' : '5 mm behind') && sh.fragmentShader.includes('uUpSeat) +') && !sh.fragmentShader.includes('#include <map_fragment>'));
}
{ const sh = compile(glassPlate(new THREE.MeshBasicMaterial({ transparent: true })), 'basic'); check('the head-up plate has its edges', sh.vertexShader.includes('vPlate = uv') && sh.fragmentShader.includes('mix(diffuseColor.a, 0.8, line)')); }
{ const m = behindGlass(new THREE.MeshBasicMaterial({ map: new THREE.Texture() }), U, false, true), sh = compile(m, 'basic'), n = compile(behindGlass(new THREE.MeshBasicMaterial({ map: new THREE.Texture() }), U), 'basic');
  check('the horizon is a branch of the same program, told by its own number', sh.fragmentShader === n.fragmentShader && sh.uniforms.uHorizon.value === 1 && n.uniforms.uHorizon.value === 0 && sh.uniforms.uTilt === U.uTilt && sh.fragmentShader.includes('vec3 seatHorizon')); }
check('the two kinds of glass are two programs', behindGlass(new THREE.MeshBasicMaterial(), U, true).customProgramCacheKey() !== behindGlass(new THREE.MeshBasicMaterial(), U).customProgramCacheKey());
check('the hood leaves the picture\'s alpha alone and hides nothing', (h => h.blendSrcAlpha === THREE.ZeroFactor && h.blendDstAlpha === THREE.OneFactor && !h.depthWrite && h.transparent)(makeHood(U)));
{ // the jet flies east (its nose, -z, turned to +x) with the sun dead ahead in the east: from the seat it is straight ahead
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), cam = { quaternion: turn.clone() };
  lightSeat(U, turn, new THREE.Vector3(1, 0, 0), [1, 0.5, 0.2], [0.3, 0.3, 0.3], 1, 0.4, 600, cam);
  const s = U.uSunSeat.value;
  check('the sun is where the pilot would point', near(s.x, 0) && near(s.y, 0) && near(s.z, -1), s.toArray().join());
  check('looking straight ahead, the camera\'s axes are the aircraft\'s', U.uSeatView.value.elements.every((v, i) => near(v, i % 4 === 0 ? 1 : 0)));
  check('the scratches\' two directions are square to the sun and to each other', near(U.uAcross.value.dot(s), 0) && near(U.uOver.value.dot(s), 0) && near(U.uAcross.value.dot(U.uOver.value), 0));
  check('the screens light the cockpit at night, hardly at noon', U.uGlowing.value > 1 && (lightSeat(U, turn, s, [1, 1, 1], [1, 1, 1], 0, 0, 1, cam), U.uGlowing.value < 0.1)); }
placeScreens(U, [[[-0.3, 1, -5], [-0.1, 1, -5], [-0.1, 1.2, -5], [-0.3, 1.2, -5]], null, undefined], { x: 0, y: 1.3, z: -4.2 });
check('a screen is placed from the eye, and a missing one is nothing', near(U.uBox.value[0].x, -0.3) && near(U.uBox.value[0].z, -0.3) && near(U.uPanelZ.value, -0.8) && U.uBox.value[1].lengthSq() === 0 && U.uBox.value[2].lengthSq() === 0);
for (const id of THESE) {
  const m = buildAircraft(id), g = ownFinStrip(m.parts.skin), was = Float32Array.from(g.attributes.normal.array), fixed = evenWalls(g), turned = (m.movers ?? []).reduce((k, v) => k + (!v.material || v.material === 'skin' ? evenWalls(ownFinStrip(v.geo)) : 0), fixed), N = g.attributes.normal;
  // (an air brake is a plate on a steep flank: only its edges are walls, its face keeps its own light)
  for (const v of m.movers ?? []) if (/^brake/.test(v.name) && v.geo.index) check(`${id}: the air brake's face is left alone`, evenWalls(v.geo.clone()) < v.geo.attributes.position.count * 0.5);
  let real = true; for (let i = 0; i < N.count; i++) if (!(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 0.02)) real = false;
  let same = 0; for (let i = 0; i < was.length; i += 3) if (was[i] === N.array[i] && was[i + 1] === N.array[i + 1] && was[i + 2] === N.array[i + 2]) same++;
  check(`${id}: some narrow walls are lit as the skin beside them, nearly everything is left alone, every normal still real`, turned > 30 && same > N.count * 0.8 && real, `${turned} turned of ${N.count}, real ${real}`);
  check(`${id}: done once only`, evenWalls(g) === 0);
  if (m.parts.dark) check(`${id}: the strips in the gaps are marked, and not every dark piece`, (markSlits(m.parts.dark) > 0 || id === 'sv21') && m.parts.dark.attributes.aSlit.array.some(v => v === 0));
}
{ // enemies and friends stand in the player's light; ships and sites, which are not metal, are left as they were
  const { withFar } = await import('../src/effects.js'), { foeMaterial } = await import('../src/foe-look.js');
  const far = { uDay: { value: new THREE.Vector2(1, 1) } }, once = f => f.split('uniform vec2 uDay;').length === 2 && f.split('*= uDay.x').length === 3 && /indirectDiffuse \*= [^;\n]*uDay\.y/.test(f) && /indirectSpecular \*= [^;\n]*uDay\.y/.test(f);      // (the sun whole, by x; the sky's light and its picture by a share of y: round 23, foes and friends keep more of it)
  check('an aircraft takes jet.day', once(compile(withFar(new THREE.MeshStandardMaterial({ metalness: 0.25 }), far), 'standard').fragmentShader));
  check('so does an enemy in its close paint', once(compile(foeMaterial(far, [1, 1, 1]), 'standard').fragmentShader));
  check('a ship does not', !compile(withFar(new THREE.MeshStandardMaterial({ metalness: 0.05 }), far), 'standard').fragmentShader.includes('uDay'));
}
console.log(`look cockpit: ${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
