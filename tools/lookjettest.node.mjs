// The whole jet object (src/jet.js) run in plain Node behind a stand-in page and a stand-in renderer: it is built,
// every aircraft in the table is put on it in every paint scheme, flown for a few frames (with and without the
// extra numbers the flight model gives from round 4) and drawn from outside and from the pilot's seat. Nothing is
// really drawn: this catches a mistake in the JavaScript, not in a shader. usage: node tools/lookjettest.node.mjs
import * as THREE from 'three';

// a stand-in page and renderer: they take whatever is done to them
const soft = (base = {}) => new Proxy(base, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const canvas = () => { const c = { width: 0, height: 0, style: {} }, g = soft(); c.getContext = () => g; return c; };
globalThis.document = { createElement: () => canvas() };
const renderer = soft({ capabilities: { getMaxAnisotropy: () => 4, isWebGL2: true }, shadowMap: {}, xr: {}, info: {}, coordinateSystem: THREE.WebGLCoordinateSystem, autoClear: true, toneMapping: THREE.NoToneMapping });
const warned = [];
const warn = console.warn; console.warn = (...a) => { warned.push(a.join(' ')); };

const { game, on } = await import('../src/game.js');
const { Jet } = await import('../src/jet.js');
const { AIRFRAMES } = await import('../src/airframes.js');
const { PAINTS } = await import('../src/paint.js');
const { buildAircraft } = await import('../src/aircraft/index.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };

const atmo = { ambSky: [0.2, 0.3, 0.5], ambHorizon: [0.4, 0.4, 0.5], sunIrradiance: () => [3, 2.5, 2], texture: null, sunAz: new THREE.Vector2(1, 0), sunDir: new THREE.Vector3(0.3, 0.5, 0.8).normalize() };
const world = { shared: { uSunDir: { value: atmo.sunDir }, uCamPos: { value: new THREE.Vector3() } }, field: {}, sunAtCamera: [3, 2.5, 2], cloudTexture: null, width: 844, height: 390, cloudRT: { textures: [null, null] }, hdr: null };
const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 3010, 30);
const flight = { pos: new THREE.Vector3(0, 3000, 0), quat: new THREE.Quaternion(), stickX: 0.4, stickY: -0.6, boost: 0.5, turn: 0.9, speed: 300, shift: new THREE.Vector3(), tune: { top: 1 } };

let jet = null, threw = '';
try { jet = new Jet(renderer, world, atmo); } catch (e) { threw = e.stack ?? String(e); }
check('the jet is built', !!jet, threw);
if (jet) {
  const first = buildAircraft().id;
  check('it starts as the first jet and says so', jet.airframe === first && jet.airframeId === first && jet.model === buildAircraft(first) && jet.eye.equals(buildAircraft(first).anchors.eye));
  check('the enemy jets can still borrow its plain sheets, its far uniforms and its scene', jet.paint.map?.isTexture && jet.paint.orm?.isTexture && !!jet.far.uHaze && jet.scene.isScene);
  const news = [];
  on('airframe', id => news.push(id));
  game.scenery = { sky: 'night' };
  const fly = (frames, extra = {}) => { Object.assign(flight, extra); for (let i = 0; i < frames; i++) { jet.update(1 / 60, flight); } jet.render(renderer, camera, world, true, false); jet.render(renderer, camera, world, true, true); jet.render(renderer, camera, world, false, false); };
  for (const a of [...AIRFRAMES.slice(1), AIRFRAMES[0]]) {
    const model = buildAircraft(a.id);
    let err = '';
    try {
      jet.setAirframe(a.id, PAINTS[1]);
      fly(3);
      for (const p of PAINTS) jet.setPaint(p);
      fly(3, { spool: 0.8, yawIn: 0.5, brake: 1, g: 7.5, aoa: 0.2, supersonic: true });       // what the flight model adds in round 4
      fly(2, { supersonic: false, g: 1 });
      delete flight.spool; delete flight.yawIn; delete flight.brake; delete flight.g; delete flight.aoa; delete flight.supersonic;
    } catch (e) { err = e.stack ?? String(e); }
    check(`${a.id}: put on, painted in every scheme, flown and drawn`, !err, err);
    check(`${a.id}: the jet says which aircraft it is, where the eye is, and sends the news`, jet.airframe === a.id && jet.model === model && jet.eye.equals(model.anchors.eye) && news[news.length - 1] === a.id, news.join());
    check(`${a.id}: a flame an engine, a lit disc a pipe, every mover mounted`, jet.flames.filter(f => f.visible).length === (model.anchors.flameless ? 0 : model.anchors.flames.length) && jet.mesh.discs.reduce((n, d) => n + d.geometry.index.count, 0) === model.discs.reduce((n, g) => n + g.index.count, 0) && jet.movers.length === model.movers.length);
    check(`${a.id}: every piece is on the jet with a material`, Object.keys(model.parts).every(n => jet.mesh[n]?.isMesh && jet.mesh[n].material?.isMaterial && jet.mesh[n].parent?.parent === jet.group));
    check(`${a.id}: the scheme last asked for is the one worn`, jet.paintId === PAINTS[PAINTS.length - 1].id);
  }
  check('one piece of news for each change of aircraft, none for the same one again', (jet.setAirframe(jet.airframe), news.length === AIRFRAMES.length), String(news.length));
  // lamps follow the sky; the pilot is hidden from the seat; the opening in the skin is cut only from the seat
  jet.setAirframe(first, PAINTS[0]);
  game.scenery.sky = 'noon'; jet.render(renderer, camera, world, true, false);
  const noon = { lamps: jet.lamps.visible, strips: jet.mats.lights.emissiveIntensity, cut: jet.skin.alphaTest, pilot: jet.mesh.pilot?.visible };
  game.scenery.sky = 'night'; jet.render(renderer, camera, world, true, true);
  const seat = { cut: jet.skin.alphaTest, pilot: jet.mesh.pilot?.visible, lamps: jet.lamps.visible, frame: jet.mesh.frame?.visible, seat: jet.mesh.seat?.visible, glass: jet.mesh.canopy?.visible, skin: jet.mesh.skin?.visible };
  jet.render(renderer, camera, world, true, false);
  const night = { lamps: jet.lamps.visible, strips: jet.mats.lights.emissiveIntensity };
  check('no lamps and no glowing strips at noon; both at night', !noon.lamps && noon.strips === 0 && night.lamps && night.strips > 0.5, JSON.stringify({ noon, night }));
  check('from the seat the pilot is hidden and the opening is cut out; from outside neither', seat.cut > 0.3 && seat.cut <= 0.5 && seat.pilot === false && noon.cut < 0.3 && noon.pilot === true, JSON.stringify({ noon, seat }));
  check("from the seat the outside model's canopy frame and seat are hidden as well, and nothing else is", seat.frame === false && seat.seat === false && seat.glass === true && seat.skin === true && jet.mesh.frame.visible === true, JSON.stringify(seat));
  { // a flat exhaust gives a flat flame, a round pipe a round one: from the pipe's own lit disc, not from a name
    const round = jet.flames[0].scale.y / jet.flames[0].scale.x;
    const d = jet.model.discs[0]; d.computeBoundingBox(); const keep = d.boundingBox.clone(), mid = (keep.min.y + keep.max.y) / 2, half = (keep.max.x - keep.min.x) * 0.21;
    d.boundingBox.min.y = mid - half; d.boundingBox.max.y = mid + half;
    jet._mount(jet.model); jet.update(1 / 60, flight);
    const flat = jet.flames[0].scale.y / jet.flames[0].scale.x, other = jet.flames[1].scale.y / jet.flames[1].scale.x;
    d.boundingBox.copy(keep); jet._mount(jet.model); jet.update(1 / 60, flight);
    check("a flame is as flat as its own pipe's mouth", Math.abs(round - 1) < 0.1 && Math.abs(flat - 0.42) < 0.02 && Math.abs(other - 1) < 0.1, JSON.stringify({ round, flat, other }));
  }
  // the afterburner: flames grow, the pipes' mouths open, the tail is lit
  flight.boost = 0; for (let i = 0; i < 120; i++) jet.update(1 / 60, flight);
  const long = () => jet.flames[0].material.uniforms.uSize.value.x * jet.flames[0].scale.z;
  const cruise = { len: long(), pinch: jet.petals.uPinch.value, light: jet.burn.intensity };
  flight.boost = 1; for (let i = 0; i < 120; i++) jet.update(1 / 60, flight);
  const burner = { len: long(), pinch: jet.petals.uPinch.value, light: jet.burn.intensity };
  check('at cruise the nozzles are closed down and the flame is short; in afterburner they open and it is long and lights the tail',
    cruise.pinch > 0.15 && burner.pinch < 0.01 && burner.len > 7 && burner.len > cruise.len * 3 && cruise.light === 0 && burner.light > 3, JSON.stringify({ cruise, burner }));
  check('nothing was skipped by the painter', warned.length === 0, warned.slice(0, 3).join(' | '));
}
console.warn = warn;

if (jet) {
  // ---- round 5: the showroom, sheets kept and painted over frames, stores on the rails, damage
  const first = buildAircraft().id, other = AIRFRAMES.find(a => a.id !== first && buildAircraft(a.id).anchors.rails.length >= 2).id, third = AIRFRAMES.find(a => a.id !== first && a.id !== other).id;
  const flyOne = () => { jet.update(1 / 60, flight); jet.render(renderer, camera, world, true, false); };
  jet.spread = false; jet.setAirframe(first, PAINTS[0]); flyOne();
  const env = jet.scene.environment, shine = jet.scene.environmentIntensity = 2.2;
  jet.setStudio(true); flyOne();
  check('showroom: its own reflections, walls and floor, a reflection of the aircraft, every lamp lit', jet.scene.environment !== env && jet.stage.group.visible && !!jet.mirror && jet.lamps.visible && jet.dark > 0.3);
  check('showroom: no flames, cold closed pipes, nothing moving, level', jet.flames.every(f => !f.visible) && jet.petals.uPinch.value === jet.pinch && jet.movers.filter(m => !m.gearOnly && !m.bayOnly).every(m => Math.abs(m.mesh.quaternion.w) > 0.99999) && Math.abs(jet.group.quaternion.x) < 1e-9 && Math.abs(jet.group.quaternion.z) < 1e-9);
  jet.setAirframe(other, PAINTS[1]); flyOne();
  check('showroom: the reflection and the floor follow a change of aircraft', jet.mirror.movers.length === jet.model.movers.length && jet.stage.group.position.y < jet.model.size.box.min.y);
  jet._rail(0); jet.update(1 / 60, flight);
  const loaded = Object.values(jet.stores.mesh).reduce((n, m) => n + m.count, 0);
  check('showroom: every rail is loaded, even one just fired', loaded > 0 && loaded === Math.min(24, jet.model.anchors.rails.length), `${loaded} of ${jet.model.anchors.rails.length}`);
  jet.scene.environment = env; flyOne();            // (the scenery changes the sky while the hangar is open)
  check('showroom: a change of sky does not put the sky back on the aircraft', jet.scene.environment === jet.studioEnv);
  jet.setStudio(false); flyOne();
  check('leaving the showroom gives the sky back, with its own strength', jet.scene.environment === env && jet.scene.environmentIntensity === shine && !jet.stage.group.visible && !jet.mirror && jet.flames.some(f => f.visible));
  // stores
  const count = () => Object.values(jet.stores.mesh).reduce((n, m) => n + m.count, 0);
  const { emit } = await import('../src/game.js');
  emit('respawn'); jet.update(1 / 60, flight);      // (a fresh aircraft has every rail loaded)
  const all = count();
  game.combat = { player: { damage: 0 } };
  emit('launch', { mine: false }); jet.update(1 / 60, flight); const afterFoe = count();
  emit('launch', { mine: true }); jet.update(1 / 60, flight); const afterMine = count();
  for (let i = 0; i < 130; i++) jet.update(1 / 60, flight);
  check('stores: one a rail; one goes when the player fires and is back two seconds later', all === jet.model.anchors.rails.length && afterFoe === all && afterMine === all - 1 && count() === all, `${all} ${afterFoe} ${afterMine} ${count()}`);
  emit('rail', 1); jet.update(1 / 60, flight); const told = count();
  emit('launch', { mine: true }); jet.update(1 / 60, flight); const told2 = count();
  emit('rail', 1, true); jet.update(1 / 60, flight);
  check('stores: the fight\'s own news of a rail is followed, and then a launch alone takes nothing', told === all - 1 && told2 === all - 1 && count() === all, `${told} ${told2} ${count()}`);
  // damage
  game.combat.player.damage = 90; for (let i = 0; i < 60; i++) jet.update(1 / 60, flight); jet.render(renderer, camera, world, true, false);
  const hurt = { skin: jet.hurt.value, smoke: jet.smoke.mesh.visible, sooty: jet.sooty };
  game.combat.player.damage = 0; jet.update(1 / 60, flight);
  check('damage: the skin scorches, black smoke past 80, clean at once after a respawn', Math.abs(hurt.skin - 0.9) < 1e-6 && hurt.smoke && hurt.sooty === 1 && jet.hurt.value === 0, JSON.stringify(hurt));
  // sheets: kept, and painted over frames
  const worn = () => ({ map: jet.skin.map, orm: jet.skin.roughnessMap });
  jet.spread = false; jet.setAirframe(other, PAINTS[1]); const a1 = worn();
  jet.setAirframe(third, PAINTS[1]); jet.setAirframe(other, PAINTS[1]); const a2 = worn();
  check('sheets: going back to an aircraft and scheme seen before wears the same sheets again', a1.map === a2.map && a1.orm === a2.orm && a1.map !== jet.paint.map && a1.orm !== jet.paint.orm);
  for (const a of AIRFRAMES) jet.setAirframe(a.id, PAINTS[2]);
  check('sheets: no more than three sets are kept', jet.coats.size <= 3 && jet.looks.size <= 3, `${jet.coats.size} ${jet.looks.size}`);
  jet.spread = true; for (let i = 0; i < 4; i++) flyOne();
  const fresh = AIRFRAMES.find(a => a.id !== first && !jet.looks.has(a.id)).id;
  jet.setAirframe(fresh, PAINTS[1]);
  const mid = { job: !!jet.job, plain: jet.skin.map === jet.paint.map, id: jet.paintId };
  let frames = 0; while (jet.job && frames < 2000) { flyOne(); frames++; }
  check('sheets: a new aircraft while flying is painted over frames, in the plain sheets until its own are ready', mid.job && mid.plain && mid.id === PAINTS[1].id && frames > 0 && !jet.job && jet.skin.map === jet.coats.get(fresh + '|' + PAINTS[1].id) && jet.skin.roughnessMap === jet.looks.get(fresh).orm, JSON.stringify({ ...mid, frames }));
  const next = AIRFRAMES.find(a => a.id !== first && !jet.looks.has(a.id)).id;
  jet.setAirframe(next, PAINTS[1]); flyOne(); jet.setAirframe(fresh, PAINTS[1]);
  check('sheets: a change of mind drops the half-painted set and wears the kept one', !jet.job && jet.skin.map === jet.coats.get(fresh + '|' + PAINTS[1].id) && !jet.looks.has(next));
  jet.setAirframe(next, PAINTS[1]); emit('begin', {});
  check('sheets: flying never begins in half-painted sheets', !jet.job && jet.skin.map === jet.coats.get(next + '|' + PAINTS[1].id));
  const late = AIRFRAMES.find(a => a.id !== first && !jet.looks.has(a.id)).id;
  jet.setAirframe(late, PAINTS[1]);
  check('sheets: an aircraft put on just after flying begins (a test flight) is painted at once', !jet.job && jet.skin.map === jet.coats.get(late + '|' + PAINTS[1].id));
  jet.begun = -1e9; game.started = true; for (let i = 0; i < 4; i++) flyOne();
  const flown = AIRFRAMES.find(a => a.id !== first && !jet.looks.has(a.id)).id;
  jet.setAirframe(flown, PAINTS[1]);
  check('sheets: and so is any change while flying', !jet.job && jet.skin.map === jet.coats.get(flown + '|' + PAINTS[1].id));
  game.started = false;
  jet.setAirframe(first, PAINTS[0]);
  jet.paintNow();
  check('the first jet is painted sheets of its own like any other: none are kept for it while another is flown', jet.skin.map === jet.coats.get(first + '|' + PAINTS[0].id) && jet.skin.map !== jet.paint.map && jet.paint.map.image.width === 1);
  emit('begin', {});
  check('in flight one set of sheets is kept, the one that is worn', jet.coats.size === 1 && jet.looks.size === 1 && jet.skin.map === [...jet.coats.values()][0] && jet.skin.normalMap === jet.looks.get(first).normal);
}
if (jet) {
  // ---- round 6: the aircraft on its wheels, anchors that ride a mover, the fight's own word on the rails, spray
  const { emit } = await import('../src/game.js');
  const { anchorNow } = await import('../src/aircraft/index.js');
  const flyOne = (dt = 1 / 60) => { jet.update(dt, flight); jet.render(renderer, camera, world, true, false); };
  const first = buildAircraft().id, other = AIRFRAMES.find(a => a.id !== first && buildAircraft(a.id).anchors.rails.length >= 2).id;
  const count = () => Object.values(jet.stores.mesh).reduce((n, m) => n + m.count, 0);
  game.combat = { player: { damage: 0 } }; game.started = false; jet.spread = false;
  jet.setAirframe(other, PAINTS[0]); flyOne();
  check('the floor has no height outside the showroom', jet.floorY === null);
  const before = jet.movers.length, legs = jet.tryGear(true, 0.3); flyOne();
  const gearOnly = jet.movers.filter(m => m.gearOnly), by = n => jet.movers.find(m => m.name === n);
  check('gear: a made-up undercarriage goes on (three legs, three wheels, three places on the ground)', legs === 3 && jet.movers.length === before + 6 && gearOnly.length >= 3, `${legs} ${jet.movers.length - before} ${gearOnly.length}`);
  check('gear: legs in the gear metal, tyres in rubber, both lit and shadowed', by('gearNose').mesh.material === jet.mats.gear && by('gearNoseWheel').mesh.material === jet.mats.tyre && jet.mats.gear !== jet.mats.skin && jet.mats.tyre !== jet.mats.skin && by('gearNose').mesh.castShadow && by('gearNoseWheel').mesh.receiveShadow);
  check('gear: up in flight, and then no leg is drawn (each wheel hangs from its leg, so it goes too)', jet.pose.gearNose === 0 && gearOnly.every(m => !m.mesh.visible) && by('gearNoseWheel').mesh.parent === by('gearNose').mesh && jet.movers.filter(m => !m.gearOnly).every(m => m.mesh.visible === !m.only));
  jet.setStudio(true); flyOne();
  const G = jet.model.anchors.gear, onFloor = G.map(p => p.clone().applyQuaternion(jet.group.quaternion).add(jet.group.position).y - jet.floorY);
  check('gear: down in the showroom, every leg drawn', Math.abs(jet.pose.gearNose - Math.PI / 2) < 1e-9 && gearOnly.every(m => m.mesh.visible));
  check('showroom: the aircraft stands ON the floor: every tyre meets it', typeof jet.floorY === 'number' && onFloor.every(d => Math.abs(d) < 0.002), JSON.stringify(onFloor));
  const nose = new THREE.Vector3(0, 0, -1).applyQuaternion(jet.group.quaternion);
  jet.scene.updateMatrixWorld(true);
  const floorUp = new THREE.Vector3(0, 1, 0).transformDirection(jet.stage.floor.matrixWorld);
  check('showroom: a longer nose leg gives a nose-high stance, and the floor is still level', nose.y > 0.01 && nose.y < 0.2 && floorUp.y > 0.999999, `${nose.y} ${floorUp.y}`);
  check('showroom: a patch of shadow under each wheel', jet.stage.wheels.count === 3);
  const mirrored = G[0].clone().applyMatrix4(jet.mirror.group.matrix), above = new THREE.Vector3(0, jet.floorAt + 1, 0), below = above.clone().applyMatrix4(jet.mirror.group.matrix);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(jet.group.quaternion), h = v => v.clone().applyQuaternion(jet.group.quaternion).add(jet.group.position).y - jet.floorY;
  check('showroom: the reflection is the aircraft turned over through the floor (a tyre meets its own reflection)', mirrored.distanceTo(G[0]) < 1e-6 && jet.mirror.group.matrix.determinant() < 0 && Math.abs(h(above) + h(below)) < 1e-6 && h(above) > 0.5, `${mirrored.distanceTo(G[0])} ${h(above)} ${h(below)}`);
  check('showroom: the floor\'s height is where the reflection is lit from', jet.shared.uFloorY.value === jet.floorY && up.y > 0.98);
  jet.tryGear(false); flyOne();
  { // (from round 6 every shape has wheels of its own: with the made-up legs off it stands on those)
    const G2 = jet.model.anchors.gear ?? [], own = G2.length > 0;
    const on2 = G2.map(p => p.clone().applyQuaternion(jet.group.quaternion).add(jet.group.position).y - jet.floorY);
    check(own ? 'showroom: with the made-up legs off the aircraft stands on its own wheels' : 'showroom: an aircraft without wheels hangs level over the floor as before',
      own ? on2.every(d => Math.abs(d) < 0.002) && jet.stage.wheels.count >= 3 && jet.movers.length === before
          : Math.abs(jet.floorY - (flight.pos.y + jet.model.size.box.min.y - 0.75)) < 1e-6 && Math.abs(jet.group.quaternion.x) < 1e-9 && jet.stage.wheels.count === 0 && jet.movers.length === before, `${jet.floorY} ${JSON.stringify(on2)}`);
  }
  jet.setStudio(false); flyOne();
  check('leaving the showroom: no floor height, wheels up', jet.floorY === null && jet.tilt === 0);

  // anchors that ride a mover: the swing wing's tips and lamps
  if (AIRFRAMES.some(a => a.id === 'vg31')) {
    jet.setAirframe('vg31', PAINTS[0]);
    const M = jet.model, tip = M.anchors.wingtips[0], lamp = M.anchors.lights.right, v = new THREE.Vector3();
    const top = 525;
    const at = () => ({ trail: new THREE.Vector3(jet.trails[0].pts[0], jet.trails[0].pts[1], jet.trails[0].pts[2]).sub(flight.pos), lamp: new THREE.Vector3().fromBufferAttribute(jet.lamps.geometry.attributes.position, 0) });
    const was = { speed: flight.speed, top: flight.topSpeed };
    flight.topSpeed = top; flight.speed = top * 0.2; flyOne(1); flyOne();
    const spread = at(), sweep0 = jet.inputs.now.sweep, bent = p => { const q = p.clone(); q.y += jet.flex.lift(q.x); return q; }, tip0 = bent(tip);      // (the wing bends: src/jet-flex.js)
    flight.speed = top * 0.95; flyOne(1); flyOne();
    const swept = at(), sweep1 = jet.inputs.now.sweep, now = bent(anchorNow(M, jet.pose, tip, v)), lampNow = anchorNow(M, jet.pose, lamp, new THREE.Vector3());
    check('riding: the swing wing\'s tip and lamp ride the wing (the shape says so)', !!tip.on && !!lamp.on && sweep0 === 0 && sweep1 === 1, `${tip.on} ${lamp.on} ${sweep0} ${sweep1}`);
    check('riding: spread, the trail starts at the tip as built', spread.trail.distanceTo(tip0) < 1e-3 && tip0.y > tip.y, `${spread.trail.distanceTo(tip0)}`);
    check('riding: swept, the trail starts where the tip has swung to', swept.trail.distanceTo(now) < 1e-3 && swept.trail.distanceTo(tip) > 0.5, `${swept.trail.distanceTo(now)} ${swept.trail.distanceTo(tip)}`);
    check('riding: the wing lamp follows too', Math.abs(swept.lamp.x - lampNow.x * 1.01) < 1e-3 && Math.abs(swept.lamp.z - lampNow.z) < 1e-3 && Math.abs(spread.lamp.z - lamp.z) < 1e-3 && swept.lamp.distanceTo(spread.lamp) > 0.5, `${swept.lamp.toArray()} ${lampNow.toArray()}`);
    flight.speed = was.speed; if (was.top === undefined) delete flight.topSpeed; else flight.topSpeed = was.top;
  }

  // the rails: the fight's own word
  jet.setAirframe(other, PAINTS[0]); emit('respawn'); jet.update(1 / 60, flight);
  const all = count(), n = jet.model.anchors.rails.length;
  game.combat = { player: { damage: 0, loaded: jet.model.anchors.rails.map(() => true) } };
  game.combat.player.loaded[1] = false; emit('rail', 1, 'standard'); jet.update(1 / 60, flight); const fired = count();
  for (let i = 0; i < 400; i++) jet.update(1 / 60, flight);
  const stays = count();
  emit('rail', 0, 'cinder'); jet.update(1 / 60, flight); const rocket = count();
  game.combat.player.loaded[1] = true; emit('rail:load', 1); jet.update(1 / 60, flight);
  check('rails: a rail is empty from the moment its missile leaves until the fight loads it again; a rocket takes nothing', all === n && fired === n - 1 && stays === n - 1 && rocket === n - 1 && count() === n, `${all} ${fired} ${stays} ${rocket} ${count()}`);
  game.combat.player.loaded.fill(false); jet.update(1 / 60, flight); const none = count();
  game.combat.player.loaded.fill(true); jet.update(1 / 60, flight);
  check('rails: what the fight says is loaded is what hangs there (none, then all after a respawn)', none === 0 && count() === n, `${none} ${count()}`);
  game.combat = { player: { damage: 0 } };
  emit('rail', 0, 'standard'); for (let i = 0; i < 400; i++) jet.update(1 / 60, flight); const noWord = count();
  emit('rail', 1, 'cinder'); jet.update(1 / 60, flight); const noWord2 = count();
  emit('begin', {}); jet.update(1 / 60, flight);
  check('rails: without the fight\'s list the news alone is followed, and a new flight loads every rail', noWord === n - 1 && noWord2 === n - 1 && count() === n, `${noWord} ${noWord2} ${count()}`);

  { // a hill before the sun, and the cold north
    const was = game.scenery, sun = new THREE.Vector3(0, 0.1, -1).normalize(), at = (x, y, z) => new THREE.Vector3(x, y, z); let asked = 0;
    game.scenery = { heightAt: (x, z) => { asked++; return z < -2000 && z > -3000 ? 700 : 0; }, north: { x: 60480, z: 9980 } };
    const low = jet._hill(at(0, 100, 0), sun), high = jet._hill(at(0, 900, 0), sun), away = jet._hill(at(0, 100, 0), sun.clone().setZ(1).normalize()), top = jet._hill(at(0, 3000, 0), sun);
    check('a hill before the sun puts the jet in its shadow, and only then', low === 1 && high === 0 && away === 0 && top === 0 && asked < 90, `${low} ${high} ${away} ${top}, ${asked} looks`);
    const n = game.scenery.north, was2 = jet.groundY; jet.groundY = 50; jet._snow(n, at(n.x - 65536 + 500, 600, n.z), at(n.x - 65536 + 500, 610, n.z + 20)); const here = [jet.snowNear, jet.snowUnder, jet.snowy];
    jet._snow(n, at(n.x + 11000, 600, n.z), at(n.x + 11000, 610, n.z)); const near = [jet.snowNear, jet.snowUnder]; jet._snow(n, at(25600, 900, 38400), at(25600, 900, 38400)); const far = [jet.snowNear, jet.snowUnder, jet.snowy];
    check('the cold north is known by nearness, round the edge of the world too', here[0] === 1 && here[1] > 0.8 && here[2] === 1 && near[0] > 0.2 && near[0] < 0.8 && near[1] === 0 && far.every(v => v === 0), JSON.stringify([here, near, far]));
    jet.groundY = was2; game.scenery = was;
  }
  // spray over the sea
  const keep = { y: flight.pos.y, speed: flight.speed, scenery: game.scenery };
  let ground = 0, asked = 0;
  game.scenery = { ...(keep.scenery ?? {}), heightAt: () => { asked++; return ground; } };
  jet.groundIn = 9;      // (the belly's light asks for the ground every sixteenth frame, up high as well: not on this one)
  flyOne(); const high = { wet: jet.wet, seen: jet.spray.mesh.visible, asked };
  flight.pos.y = 41; flight.speed = 300; for (let i = 0; i < 5; i++) flyOne();
  const low = { wet: jet.wet, seen: jet.spray.mesh.visible && jet.furrow.mesh.visible, n: jet.spray.count, y: jet.spray.pts[1], fy: jet.furrow.pts[1] };
  flight.pos.y = 66; flyOne(); const higher = jet.wet;
  flight.pos.y = 41; flight.speed = 140; flyOne(); const slower = jet.wet;
  flight.speed = 60; flyOne(); const slow = jet.wet;
  flight.speed = 300; ground = 25; flyOne(); const land = jet.wet;
  for (let i = 0; i < 120; i++) flyOne(); const gone = jet.spray.mesh.visible || jet.furrow.mesh.visible;
  ground = 0; flyOne(); const again = jet.spray.count;
  jet.setStudio(true); flyOne(); const indoors = jet.spray.mesh.visible; jet.setStudio(false);
  jet.sprayOn = false; flight.pos.y = 41; flight.speed = 300; ground = 0; for (let i = 0; i < 120; i++) flyOne();
  const off = { wet: jet.wet, seen: jet.spray.mesh.visible }; jet.sprayOn = true; flyOne(); jet.spray.rebuild(camera.position);
  const A = jet.spray.misc, most = Math.max(...Array.from({ length: jet.spray.n }, (_, i) => A[i * 4 + 1]));
  check('spray: switched off it is never drawn; on, it is soft (no part of it more than a third opaque, its head faded in)', off.wet === 0 && !off.seen && jet.wet > 0.95 && most <= 0.34 && A[1] === 0, JSON.stringify({ off, most, head: A[1] }));
  check('spray: none up high, and the ground is not even asked about there', high.wet === 0 && !high.seen && high.asked === 0, JSON.stringify(high));
  check('spray: on the deck (the flight model\'s lowest height) and fast over the sea, white spray off the water and a furrow on it', low.wet > 0.95 && low.seen && low.n === 5 && low.y > 1 && low.y < 5 && low.fy < 0.5, JSON.stringify(low));
  check('spray: weaker higher up and weaker slower, none when slow, none over land', higher > 0 && higher < low.wet * 0.5 && slower > 0 && slower < low.wet && slow === 0 && land === 0, `${higher} ${slower} ${slow} ${land}`);
  check('spray: it is gone two seconds after the sea is left, a new wake starts afresh, none indoors', !gone && again === 1 && !indoors, `${gone} ${again} ${indoors}`);
  flight.pos.y = keep.y; flight.speed = keep.speed; game.scenery = keep.scenery; flyOne();
  jet.setAirframe(first, PAINTS[0]);
}
if (jet) {
  // ---- round 7: glass you see into, moving parts on show, the real undercarriage through its whole travel, the
  // landing lamp, and the shapes of an aircraft no longer kept given back
  const { poseOf, anchorNow } = await import('../src/aircraft/index.js');
  const flyOne = (dt = 1 / 60) => { jet.update(dt, flight); jet.render(renderer, camera, world, true, false); };
  const first = buildAircraft().id, three = ['sf26', 'vg31', 'bw52'].filter(id => AIRFRAMES.some(a => a.id === id));
  game.combat = { player: { damage: 0 } }; game.started = false; jet.spread = false; game.scenery = { sky: 'dusk' };
  for (const [name, G] of Object.entries(jet.glass)) {
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
    G.onBeforeCompile(sh);
    check(`glass (${name}): one layer that dims what is behind and lays the reflections on top; the picture's alpha is left alone`, G.transparent && G.depthWrite && G.blending === THREE.CustomBlending && G.blendSrc === THREE.OneFactor && G.blendDst === THREE.OneMinusSrcAlphaFactor && G.blendSrcAlpha === THREE.ZeroFactor && G.blendDstAlpha === THREE.OneFactor && G.roughness <= 0.06);
    check(`glass (${name}): its shader darkens toward the edge and fades in mist (both changes found their place)`, sh.fragmentShader.includes('gEdge') && sh.fragmentShader.includes('gl_FragColor *= tv') && sh.fragmentShader.includes('uCoat') && !sh.fragmentShader.includes('cl.rgb / max(1.0 - cl.a, 0.25), gl_FragColor.rgb, tv') && !sh.fragmentShader.includes('#include <opaque_fragment>\n#include <opaque_fragment>'));
  }
  check('a tyre is never shiny, and the pilot and seat can glow after dark', jet.mats.tyre.roughness >= 0.9 && jet.mats.tyre.metalness === 0 && jet.mats.tyre.envMapIntensity <= 0.5 && jet.mats.pilot.emissiveIntensity === 1 * (jet.dark ?? 0) && jet.mats.seat.emissive.getHex() > 0);
  { const { emit } = await import('../src/game.js');
    // a shot from a rail inside the body opens the weapon bay, a shot from a wingtip does not
    jet.setStudio(false); jet.setAirframe('sf26', PAINTS[0]); jet.update(1 / 60, flight);
    const R = jet.model.anchors.rails, wing = R.findIndex(r => !r.bay), inside = R.findIndex(r => r.bay);
    jet.inputs.bayLeft = 0; emit('rail', wing, 'standard'); const tip = jet.inputs.bayLeft; emit('rail', inside, 'standard'); const bay = jet.inputs.bayLeft;
    for (let i = 0; i < 20; i++) jet.update(1 / 60, flight);
    const door = jet.movers.find(m => m.name === 'bayDoorR'), seen = door.mesh.visible; for (let i = 0; i < 90; i++) jet.update(1 / 60, flight);
    check('a shot from inside opens the weapon bay, one from the wingtip does not, and it shuts by itself', tip === 0 && bay > 0.5 && seen && !door.mesh.visible, JSON.stringify({ tip, bay, seen, after: door.mesh.visible }));
  }
  const asked = { flap: 1, brake: 1, sweep: 1, pitch: 0.6, roll: -0.6, thrust: 1, gear: 0 };
  for (const id of three) {
    jet.setAirframe(id, PAINTS[0]); jet.setStudio(true); flyOne();
    const M = jet.model, rest = { ...jet.pose }, want = poseOf(M, { ...asked, gear: 1, bay: 1 }), big = M.movers.filter(m => Math.abs(want[m.name] - rest[m.name]) > 0.05).map(m => m.name);
    jet.show(asked); flyOne();
    const early = { ...jet.pose };
    for (let i = 0; i < 480; i++) jet.update(1 / 60, flight);
    flyOne();
    const full = { ...jet.pose }, gearOnly = jet.movers.filter(m => m.gearOnly);
    check(`${id}: on show, the moving parts ease to what is asked (not there in one frame, there in the end)`, big.length > 0 && big.every(n => Math.abs(early[n] - rest[n]) < Math.abs(want[n] - rest[n]) * 0.5 && Math.abs(full[n] - want[n]) < 2e-3), JSON.stringify({ big, early, full, want }).slice(0, 400));
    check(`${id}: on show, the gear stays down whatever is asked, no flame is lit, and the pipes open if they are the drawn-in kind`, jet.showIn.now.gear === 1 && gearOnly.length >= 3 && gearOnly.every(m => m.mesh.visible) && jet.flames.every(f => !f.visible) && jet.petals.uPinch.value < 1e-3, `${jet.showIn.now.gear} ${jet.petals.uPinch.value}`);
    check(`${id}: on show, the reflection moves with the aircraft and carries its missiles`, jet.mirror.movers.every((m, i) => m.mesh.quaternion.angleTo(jet.movers[i].mesh.quaternion) < 1e-6) && Object.keys(jet.stores.mesh).every(k => jet.mirror.stores[k]?.count === jet.stores.mesh[k].count && jet.mirror.stores[k].instanceMatrix === jet.stores.mesh[k].instanceMatrix && jet.mirror.stores[k].parent === jet.mirror.group) && Object.values(jet.stores.mesh).reduce((n, m) => n + m.count, 0) === M.anchors.rails.length);
    const own = new Set(); jet.body.group.traverse(o => { if (o.geometry) own.add(o.geometry); }); for (const m of Object.values(jet.stores.mesh)) own.add(m.geometry);
    let extra = 0; jet.mirror.group.traverse(o => { if (o.geometry && !own.has(o.geometry)) extra++; });
    check(`${id}: the reflection holds no shape of its own (nothing to give back but the aircraft's)`, extra === 0, String(extra));
    jet.show(null);
    for (let i = 0; i < 480; i++) jet.update(1 / 60, flight);
    check(`${id}: show(null) puts everything back`, M.movers.every(m => Math.abs(jet.pose[m.name] - rest[m.name]) < 2e-3));
    jet.show({ brake: 1 }); jet.setStudio(false); flyOne();
    check(`${id}: closing the showroom forgets what was on show; no floor, no wheel patches outside it`, jet.shown === null && jet.floorY === null && jet.stage.group.visible === false && jet.mirror === null);

    // the real undercarriage in flight: down, then up over a second and a half, every piece drawn all the way
    const legs = jet.movers.filter(m => m.gearOnly), modelOf = n => M.moverByName[n], lamp = jet.lamps.geometry.attributes;
    const kinds = { gear: 0, tyre: 0, door: 0 }; for (const m of legs) kinds[modelOf(m.name).material === 'gear' ? 'gear' : modelOf(m.name).material === 'tyre' ? 'tyre' : 'door']++;
    flight.gear = 1; jet.inputs.fresh = true; game.scenery.sky = 'noon'; flyOne();
    const at = new THREE.Vector3().fromBufferAttribute(lamp.position, 4), nose = (t => { while (!t.by.gear && modelOf(t.parent)) t = modelOf(t.parent); return t; })(legs.map(m => modelOf(m.name)).filter(m => m.material === 'tyre').reduce((a, m) => (m.rest.z < a.rest.z ? m : a)));      // (the nose wheel's own hinge: a door's hinge can lie further forward)
    const lowest = Math.min(...M.anchors.gear.map(p => p.y));
    check(`${id}: real gear down in flight: legs (${kinds.gear}), tyres (${kinds.tyre}) and doors (${kinds.door}) all drawn and all throwing shadow; tyres in rubber`, kinds.gear >= 3 && kinds.tyre >= 3 && kinds.door >= 3 && legs.every(m => m.mesh.visible && m.mesh.castShadow) && legs.filter(m => modelOf(m.name).material === 'tyre').every(m => m.mesh.material === jet.mats.tyre), JSON.stringify(kinds));
    check(`${id}: the landing lamp is lit while the gear is down (by day too), on the nose leg under the nose`, lamp.aOn.getX(4) === 1 && jet.lamps.visible && jet.lamps.material.uniforms.uOn.value === 0 && (M.moverByName[jet.landing?.on]?.rest.distanceTo(nose.rest) ?? 9) < 1e-6 && Math.abs(at.x) < 0.25 && at.y < nose.rest.y - 0.1 && at.y > lowest + 0.2 && at.z < nose.rest.z + 0.3 && at.z > nose.rest.z - 1.2, `${lamp.aOn.getX(4)} ${at.toArray().map(v => v.toFixed(2))} hinge ${nose.rest.toArray().map(v => v.toFixed(2))} ground ${lowest.toFixed(2)}`);
    { // can the lamp be seen? A straight line to it from an eye ahead of the nose and a little low must meet nothing
      jet.scene.updateMatrixWorld(true);
      const lampW = at.clone().applyMatrix4(jet.group.matrixWorld), ray = new THREE.Raycaster();
      const clear = deg => {
        const a = deg * Math.PI / 180, eye = lampW.clone().add(new THREE.Vector3(Math.sin(a) * 14, -0.35, -Math.cos(a) * 14)), d = lampW.clone().sub(eye);
        ray.set(eye, d.clone().normalize()); ray.far = d.length() - 0.03;
        return ray.intersectObjects(jet.body.group.children, true).filter(h => h.object.visible).length === 0;
      };
      const seen = [0, 10, -10, 25, -25, 45, -45].map(clear);
      check(`${id}: the landing lamp can be seen from dead ahead and a little low (nothing of the aircraft is in front of it)`, seen[0], seen.join());
      if (process.argv.includes('--lamp')) console.log(id, 'lamp seen from 0, 10, -10, 25, -25, 45, -45 degrees off the nose:', seen.join(' '));
    }
    flight.gear = 0;
    let frames = 0, hidden = 0, last = 1, back = false, lampOutAt = -1;
    while (jet.inputs.now.gear > 0 && frames < 600) {
      flyOne(); frames++;
      if (jet.inputs.now.gear > 0 && !legs.every(m => m.mesh.visible)) hidden++;
      if (jet.inputs.now.gear > last + 1e-9) back = true; last = jet.inputs.now.gear;
      if (lampOutAt < 0 && lamp.aOn.getX(4) === 0) lampOutAt = jet.inputs.now.gear;
    }
    flyOne();
    check(`${id}: the gear comes up in view: over ${(frames / 60).toFixed(1)} s, never going back, every leg, wheel and door drawn until it is home`, frames > 45 && frames < 400 && hidden === 0 && !back, `${frames} ${hidden} ${back}`);
    check(`${id}: gear up: nothing of it drawn (so no shadow of it), the landing lamp out, no lamps at noon`, legs.every(m => !m.mesh.visible) && lamp.aOn.getX(4) === 0 && lampOutAt > 0.3 && !jet.lamps.visible && jet.stage.group.visible === false, `${lampOutAt} ${jet.lamps.visible}`);
    delete flight.gear; game.scenery.sky = 'dusk';
  }
  // shapes: the last two aircraft's stay on the card, an older one's are given back
  const shapes = m => [...Object.values(m.parts), ...m.discs, ...m.movers.map(v => v.geo)].filter(g => g?.isBufferGeometry);
  const gone = new Map(), ids = AIRFRAMES.map(a => a.id);
  for (const id of ids) for (const g of new Set(shapes(buildAircraft(id)))) g.addEventListener('dispose', () => gone.set(g, (gone.get(g) ?? 0) + 1));
  if (three.length === 3) {
    const [a, b, c] = three.map(id => buildAircraft(id));
    jet.setAirframe(a.id, PAINTS[0]); flyOne(); jet.setAirframe(b.id, PAINTS[0]); flyOne(); gone.clear();
    jet.setStudio(true); flyOne(); jet.setAirframe(c.id, PAINTS[0]); flyOne();
    const kept = new Set([...shapes(b), ...shapes(c), jet.cockpitShape]), mine = shapes(a).filter(g => !kept.has(g));
    check('a third aircraft pushes the oldest out: every shape of its own is given back once, none of the two kept', mine.length > 10 && mine.every(g => gone.get(g) === 1) && [...kept].every(g => !gone.has(g)) && jet.worn.map(m => m.id).join() === `${b.id},${c.id}`, `${mine.length} ${mine.filter(g => gone.get(g) === 1).length} ${jet.worn.map(m => m.id)}`);
    let most = 0, sheets = 0;
    for (let i = 0; i < 20; i++) { jet.setAirframe(ids[(i + 1) % ids.length], PAINTS[i % 2]); flyOne(); most = Math.max(most, jet.worn.length); sheets = Math.max(sheets, jet.looks.size, jet.coats.size); }
    const live = ids.filter(id => shapes(buildAircraft(id)).some(g => (gone.get(g) ?? 0) === 0 && g !== jet.cockpitShape && !jet.worn.some(m => shapes(m).includes(g))));
    check('twenty changes round all nine: never more than two aircraft\'s shapes and two sets of sheets kept', most === 2 && sheets <= 2 && jet.worn.length === 2, `${most} ${sheets} still held: ${live}`);
    jet.setStudio(false); flyOne();
  }
  jet.setAirframe(first, PAINTS[0]); flyOne();
  { // round 11: the player's own paint: the shop's quick way on the real jet, then flown, changed and changed back
    const { paintFor, schemeOf, decode, openBook } = await import('../src/paint-own.js'), { LivePaint } = await import('../src/paint-shop.js');
    const later = [], raf = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = f => later.push(f);
    openBook({ get: () => '', set() {} });
    const id = AIRFRAMES[1].id, A = schemeOf(decode('3.2.19.1.0.42.2.1')), B = schemeOf(decode('12.14.0.4.2.7.5.3')), seams = () => jet.skin.normalMap;
    jet.setAirframe(id, PAINTS[1]); jet.paintNow(); const n0 = seams(), L = new LivePaint(jet);
    L.show(A); while (later.length) later.shift()(); L.show(B); flyOne(); while (later.length) later.shift()();
    check('own paint: tried on in the shop, the seams stay and the finish is its own', jet.skin.map === L.tex && seams() === n0 && jet.skin.roughness === B.rough && jet.paintId === 'own1');
    const t = L.tex; L.end(); const was = jet.skin.map; jet.setPaint(B); flyOne();
    check('own paint: the shop shut, asked for again it is not painted again', was === t && jet.skin.map === t && !jet.job && jet.coats.size <= 2);
    jet.setPaint(A); jet.paintNow(); check('own paint: another design in the same slot is another paint', jet.skin.map !== t && jet.skin.roughness === A.rough);
    jet.setPaint(PAINTS[1]); jet.paintNow(); check('own paint: an ordinary scheme puts the finish back', jet.skin.roughness === 1 && jet.skin.metalness === 1);
    const other = AIRFRAMES[2].id; jet.setAirframe(other, paintFor('own1', other)); const M = new LivePaint(jet);
    M.show(B); let k = 0; while (later.length && k++ < 3000) { flyOne(); later.shift()?.(); } M.end(); flyOne();
    check('own paint: straight onto an aircraft just put on, its own seams are painted too', jet.paintId === 'own1' && jet.scheme.code === B.code && jet.skin.normalMap !== n0 && jet.coats.size <= 2, `${jet.scheme?.code} ${jet.coats.size}`);
    globalThis.requestAnimationFrame = raf;
    jet.setAirframe(first, PAINTS[0]); jet.paintNow?.(); flyOne();
  }
}
console.log(`look jet: ${passes} passed, ${fails} failed${fails ? '' : ' (all passed)'}`);
process.exit(fails ? 1 : 0);
