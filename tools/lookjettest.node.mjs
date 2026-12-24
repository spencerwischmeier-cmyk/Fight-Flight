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
const camera = { position: new THREE.Vector3(0, 3010, 30) };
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
    check(`${a.id}: a flame an engine, a lit disc a pipe, every mover mounted`, jet.flames.filter(f => f.visible).length === model.anchors.flames.length && jet.mesh.discs.length === model.discs.length && jet.movers.length === model.movers.length);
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
  check('from the seat the pilot is hidden and the opening is cut out; from outside neither', seat.cut === 0.5 && seat.pilot === false && noon.cut < 0.3 && noon.pilot === true, JSON.stringify({ noon, seat }));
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
  const cruise = { len: jet.flames[0].scale.z, pinch: jet.petals.uPinch.value, light: jet.burn.intensity };
  flight.boost = 1; for (let i = 0; i < 120; i++) jet.update(1 / 60, flight);
  const burner = { len: jet.flames[0].scale.z, pinch: jet.petals.uPinch.value, light: jet.burn.intensity };
  check('at cruise the nozzles are closed down and the flame is short; in afterburner they open and it is long and lights the tail',
    cruise.pinch > 0.15 && burner.pinch < 0.01 && burner.len > cruise.len * 5 && cruise.light === 0 && burner.light > 3, JSON.stringify({ cruise, burner }));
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
  check('showroom: its own reflections, walls and floor, a reflection of the aircraft, every lamp lit', jet.scene.environment !== env && jet.stage.group.visible && !!jet.mirror && jet.lamps.visible && jet.dark === 1);
  check('showroom: no flames, cold closed pipes, nothing moving, level', jet.flames.every(f => !f.visible) && jet.petals.uPinch.value === jet.pinch && jet.movers.every(m => Math.abs(m.mesh.quaternion.w) > 0.99999) && Math.abs(jet.group.quaternion.x) < 1e-9 && Math.abs(jet.group.quaternion.z) < 1e-9);
  jet.setAirframe(other, PAINTS[1]); flyOne();
  check('showroom: the reflection and the floor follow a change of aircraft', jet.mirror.movers.length === jet.model.movers.length && jet.stage.floor.position.y < jet.model.size.box.min.y);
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
  check('the first jet in the plain scheme still wears the sheets the enemies borrow', jet.skin.map === jet.paint.map && jet.skin.roughnessMap === jet.paint.orm);
}
console.log(`look jet: ${passes} passed, ${fails} failed${fails ? '' : ' (all passed)'}`);
process.exit(fails ? 1 : 0);
