// The showroom's things to work, on every real aircraft, in plain Node: the canopy cut at the bow with nothing lost and
// nothing left in the way, the three jacks from floor to skin, what each aircraft offers, and the row's own rules
// (one that ends by itself, another aircraft on show, the hangar shut). About five seconds.
import * as THREE from 'three';
import { buildAircraft, isBuilt } from '../src/aircraft/index.js';
import { AIRFRAMES } from '../src/airframes.js';
import { bowOf, cutAcross } from '../src/hangar-hood.js';
import { WORKS, worksOf, stickAt, bellyOver, jacksFor, makeWorks } from '../src/hangar-works.js';
let fails = 0;
const check = (name, ok, extra = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : extra); };
const area = g => { const p = g.attributes.position, ix = g.index, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); let s = 0; for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) { const a = k => (ix ? ix.getX(i + k) : i + k); A.fromBufferAttribute(p, a(0)); B.fromBufferAttribute(p, a(1)).sub(A); C.fromBufferAttribute(p, a(2)).sub(A); s += B.cross(C).length() / 2; } return s; };
const bad = [], bow = [], jacks = [], tris = [];
for (const a of AIRFRAMES.filter(a => isBuilt(a.id))) {      // (one whose own shape is not here yet stands in another's clothes)
  const m = buildAircraft(a.id), z = bowOf(m), c = m.parts.canopy, [front, back] = cutAcross(c, z), zs = g => { g.computeBoundingBox(); return g.boundingBox; };
  c.computeBoundingBox();
  const head = m.anchors.head?.z ?? m.anchors.eye.z;
  if (!(z > c.boundingBox.min.z + 0.4 && z < head)) bow.push(`${a.id} ${z} head ${head}`);
  if (Math.abs(area(front) + area(back) - area(c)) > 1e-3 || zs(front).max.z > z + 1e-5 || zs(back).min.z < z - 1e-5) bad.push(a.id);
  // its jacks: three, each from the floor (where the tyres stand) to the skin over it
  const G = m.anchors.gear, floor = Math.min(...G.map(p => p.y)), J = jacksFor(m, () => floor);
  if (!J || J.userData.pads.length !== 3 || J.userData.pads.some(([x, y, zz]) => Math.abs(bellyOver(m, x, zz) - y) > 0.05 || y - floor < 0.5)) jacks.push(`${a.id} ${JSON.stringify(J?.userData.pads)}`);
  tris.push(J ? J.attributes.position.count / 3 : 0);
}
check('every aircraft has a bow for its canopy to open at, ahead of the pilot\'s head and behind the windscreen\'s foot', !bow.length, bow.join('; '));
check('the glass is cut there with nothing lost, ahead and behind', !bad.length, bad.join());
check('three jacks reach from the floor to the skin of every aircraft', !jacks.length, jacks.join('; '));
check('...for no more than 1,500 triangles', Math.max(...tris) <= 1500, tris.join());
const has = Object.fromEntries(AIRFRAMES.filter(a => isBuilt(a.id)).map(a => [a.id, worksOf(buildAircraft(a.id))]));
check('every aircraft has a canopy, gear, brake, stick, burner and weapons to work; the bay and the wings only where they are', Object.entries(has).every(([id, l]) => ['hood', 'gear', 'brake', 'stick', 'burner', 'rails'].every(i => l.includes(i) || (i === 'burner' && id === 'pa60'))) && !has.pa60.includes('burner') && AIRFRAMES.filter(a => !a.trait && has[a.id]?.includes('fold')).map(a => a.id).join() === 'lb09,gw34'
  && ['vg31', 'hd90'].every(i => has[i].includes('sweep')) && AIRFRAMES.filter(a => !a.trait && has[a.id]?.includes('sweep')).length === 2 && has.sf26.includes('bay') && !has.cj3.includes('bay'), JSON.stringify(has));
const s = {}; let far = [0, 0, 0, 0, 0, 0];
for (let t = 0; t <= 1; t += 0.01) { stickAt(t, s); far = [Math.max(far[0], s.pitch), Math.min(far[1], s.pitch), Math.max(far[2], s.roll), Math.min(far[3], s.roll), Math.max(far[4], s.yaw), Math.min(far[5], s.yaw)]; }
check('the stick goes all the way both ways, one thing at a time, and ends in the middle', far.every(v => Math.abs(v) > 0.98) && Math.abs(stickAt(1, s).yaw) + Math.abs(s.pitch) + Math.abs(s.roll) < 1e-9, far.join());
// the rules of the row, on a stand-in jet
{
  const m = buildAircraft('sf26'), mat = () => ({}), mesh = n => { const x = new THREE.Mesh(m.parts[n], mat()); return x; }, group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const jet = { model: m, studio: true, group, mesh: { canopy: mesh('canopy'), frame: mesh('frame') }, showIn: { now: { gear: 1 } }, tilt: 0, floorAt: -2, stage: { wheels: { visible: true } }, stores: { mesh: { short: { count: 2 } } }, flames: [], time: 0,
    burn: { color: new THREE.Color(), distance: 0, decay: 2, intensity: 850, position: new THREE.Vector3() }, burnAt: new THREE.Vector3(0, 0, 9), glow: { color: new THREE.Color() }, petals: { uPinch: { value: 0 }, uHot: { value: new THREE.Vector2() } }, asked: null, show(i) { this.asked = i && { ...i }; } };
  body.add(jet.mesh.canopy, jet.mesh.frame);
  const plays = [], game = { jet, sound: { play: n => { plays.push(n); return n === 'canopyMotor' ? null : {}; } } }, W = makeWorks(game), run = t => { for (let i = 0; i < t * 60; i++) { jet.time += 1 / 60; jet.burn.intensity = 850; W.frame(1 / 60); } };
  W.work('hood'); run(2);
  const lid = body.children.find(c => c.isGroup), top = new THREE.Box3().setFromObject(lid.children[0]);
  check('open, the aircraft\'s own glass is away and the lid stands well up over the pilot', W.hood.at === 1 && jet.mesh.canopy.layers.mask === 0 && jet.hoodUp === true && top.max.y > (m.anchors.head.y + 0.8), JSON.stringify(top));
  check('its motor is heard, and until that recording is here the gear stands in', plays.join() === 'canopyMotor,gearDown', plays.join());
  W.work('hood'); run(2);
  check('shut, the aircraft\'s own glass is back', W.hood.at === 0 && jet.mesh.canopy.layers.mask === 1 && lid.visible === false && jet.hoodUp === false);
  { const at = x => { W.work('burner', true); for (let i = 0; i < 20; i++) { jet.time += 1 / 60; W.frame(1 / 60, { position: new THREE.Vector3(x, 3, 15) }); } return jet.burn.position.x; }, r = at(12), l = at(-12), m = at(0); W.rest(true); W.frame(1 / 60);
    check('the burner\'s lamp stands to the side the tail is looked at from, and in the middle from behind', r > 2 && Math.abs(r + l) < 1e-6 && Math.abs(m) < 1e-6, [r, l, m].join()); jet.burn.intensity = 850; }
  W.work('burner'); run(0.5); const lit = W.fire.power, lamp = jet.burn.distance; run(6);
  check('the burner lights the floor, goes out by itself after two seconds, and the showroom has its own light back', lit > 0.4 && lamp > 0 && !W.isOn('burner') && W.fire.power < 0.02 && jet.burn.distance === 0 && jet.burn.intensity === 850 && jet.asked === null && plays.includes('burnerOff'), JSON.stringify({ lit, lamp, p: W.fire.power, d: jet.burn.distance, i: jet.burn.intensity }));
  W.work('stick'); run(7);
  check('so does the stick', !W.isOn('stick') && jet.asked === null);
  W.work('gear'); jet.showIn.now.gear = 0; W.work('rails'); run(0.1);
  check('gear up it stands on jacks, and its weapons come off', W.jacks.visible && jet.asked.jacks === 1 && jet.stores.mesh.short.count === 0);
  jet.model = buildAircraft('cj3'); jet.showIn.now.gear = 1; W.work('flap'); run(0.05);
  check('another aircraft on show starts with everything at rest but what is asked of it', W.on.join() === 'flap' && !W.jacks.visible);
  // still to be won: the twin in the floor plain dark, nobody in the seat; another one on show, and one that is his: all as it was
  { const twin = () => { const g = new THREE.Group(), skin = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()), lamp = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending })); g.add(skin, lamp); return { group: g, skin, was: skin.material, lamp, shine: lamp.material }; }, man = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()), a = twin(), b = twin(), eye = { position: new THREE.Vector3(6, 3, -15) };
    jet.mats = { pilot: man.material }; jet.under = [man]; jet.mirror = a; jet.paintId = 'in-the-dark'; W.frame(1 / 60, eye); const dark = a.skin.material !== a.was && a.lamp.material === a.shine && man.layers.mask === 0;
    jet.mirror = b; W.frame(1 / 60, eye); const next = a.skin.material === a.was && b.skin.material !== b.was && man.layers.mask === 0; jet.paintId = 'grey'; W.frame(1 / 60, eye); const his = b.skin.material === b.was && man.layers.mask === 1;
    jet.paintId = 'in-the-dark'; W.frame(1 / 60, eye); jet.studio = false; W.frame(1 / 60, eye); const shut = b.skin.material === b.was && man.layers.mask === 1; jet.studio = true; jet.paintId = 'grey'; jet.mirror = null;
    check('one still to be won: its twin in the floor is plain dark and nobody sits in it, until it is his or the hangar shuts', dark && next && his && shut, [dark, next, his, shut].join()); }
  jet.studio = false; run(0.05);
  check('with the showroom shut nothing is left of it', !W.on.length && jet.asked === null);
}
check('the words on the buttons are short, and none is said twice', new Set(WORKS.map(w => w.name)).size === WORKS.length && WORKS.every(w => w.name.length <= 8));
console.log(fails ? `${fails} checks FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
