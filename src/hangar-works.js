// The showroom's row of things to work: canopy, undercarriage, weapon bay, flaps, air brake, swinging wings, the
// stick's surfaces, two seconds of afterburner, and what hangs on the rails. hangar.js puts the row on the page; this
// does the moving. The aircraft's own moving parts are asked for through `jet.show()`; the rest is done here, once a
// drawn frame, after the jet has placed itself and before the picture is drawn. Nothing of it runs outside the showroom.
import * as THREE from 'three';
import { Hood } from './hangar-hood.js';
import { Burner, setPlume } from './plume.js';
import { SFX } from './sounds.js';

// id, the word on its button, what the line over the row says while it is on and as it goes off, and the noise it makes (`until`: another in its place while that recording is still on its way).
// `own`: other words where a thing works another way (`wordsOf`). `ask`: what the aircraft's movers are given. `by`: only for an aircraft with a mover that input turns. `runs`: seconds, then it ends by itself.
export const WORKS = [
  { id: 'hood', name: 'Canopy', on: 'Canopy open', off: 'Canopy shut', sound: 'canopyMotor', until: 'gearDown' },
  { id: 'gear', name: 'Gear', on: 'Gear up, on jacks', off: 'Standing on its wheels', by: 'gear', ask: { jacks: 1 }, sound: 'gearUp' },
  { id: 'bay', name: 'Bay', on: 'Weapon bay shut', off: 'Weapon bay open', by: 'bay', ask: { bay: -1 }, sound: 'bayDoor' },
  { id: 'flap', name: 'Flaps', on: 'Flaps and slats out', off: 'Flaps and slats in', by: 'flap', ask: { flap: 1 }, sound: 'gearDown' },
  { id: 'brake', name: 'Brake', on: 'Air brake out', off: 'Air brake in', by: 'brake', ask: { brake: 1 }, sound: 'brakeOut' },
  { id: 'sweep', name: 'Wings', on: 'Wings swept', off: 'Wings spread', by: 'sweep', ask: { sweep: 1 }, sound: 'gearDown',
    own: { hd90: { name: 'Tips', on: 'Wingtips down', off: 'Wingtips level' } } },
  { id: 'fold', name: 'Fold', on: 'Wings folded, to fit in a bay', off: 'Wings spread', by: 'fold', ask: { fold: 1 }, sound: 'gearDown' },
  { id: 'stick', name: 'Stick', on: 'Stick and pedals, all the way round', off: 'Stick in the middle', runs: 6, sound: 'switch' },
  { id: 'burner', name: 'Burner', on: 'Afterburner', off: 'Engines off', runs: 2.2, ask: { thrust: 1 }, sound: 'burnerLight', last: 'burnerOff' },
  { id: 'rails', name: 'Weapons', on: 'Weapons off', off: 'Weapons on', sound: 'switch' },
];
export const workById = id => WORKS.find(w => w.id === id);
export const wordsOf = (w, model) => ({ ...w, ...w?.own?.[model?.id] });
// What an aircraft has to work: by its own movers, so a new one needs nothing said here.
export function worksOf(model) {
  const driven = by => !!model?.movers?.some?.(m => m?.by && by in m.by);
  return WORKS.filter(w => (w.by ? driven(w.by) : w.id === 'hood' ? Hood.fits(model) : w.id === 'burner' ? !!model?.anchors?.flames?.length && !model.anchors.flameless : w.id === 'rails' ? !!model?.anchors?.rails?.length : true)).map(w => w.id);
}
// The stick's round: back and forward, over to each side, then the pedals; `t` runs 0 to 1. Written into `out`.
export function stickAt(t, out) {
  const wave = (a, b) => (t > a && t < b ? Math.sin((t - a) / (b - a) * Math.PI * 2) : 0);
  out.pitch = wave(0, 0.34); out.roll = wave(0.34, 0.68); out.yaw = wave(0.68, 1);
  return out;
}
// The underside straight over a point (x, z) of the aircraft: the lowest skin there, or null.
export function bellyOver(model, x, z) {
  const g = model?.parts?.skin, P = g?.attributes?.position, ix = g?.index;
  if (!P) return null;
  let low = null;
  for (let i = 0, n = ix ? ix.count : P.count; i + 2 < n; i += 3) {
    const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
    const ax = P.getX(a) - x, az = P.getZ(a) - z, bx = P.getX(b) - x, bz = P.getZ(b) - z, cx = P.getX(c) - x, cz = P.getZ(c) - z;
    const u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az, s = u + v + w;
    if (Math.abs(s) < 1e-9 || u / s < 0 || v / s < 0 || w / s < 0) continue;
    const y = (u * P.getY(a) + v * P.getY(b) + w * P.getY(c)) / s;
    if (low === null || y < low) low = y;
  }
  return low;
}
// Three jacks in one shape: a screw under a pad, three legs to the floor, a ring to tie them. The floor is at `floor(z)`.
export function jacksFor(model, floor) {
  const G = model?.anchors?.gear ?? [], box = model?.size?.box;
  if (G.length < 3 || !box) return null;
  const front = G.reduce((a, p) => (p.z < a.z ? p : a)), main = G.reduce((a, p) => (p.x > a.x ? p : a)), pos = [], col = [], nor = [], parts = [];
  const YELLOW = [0.55, 0.34, 0.03], STEEL = [0.32, 0.34, 0.36];
  const put = (geo, m, c) => { const g = geo.toNonIndexed(); g.applyMatrix4(m); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(...c); geo.dispose(); g.dispose(); };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
  const rod = (a, b, r, c) => { A.copy(b).sub(a); const l = A.length(); put(new THREE.CylinderGeometry(r, r, l, 7, 1, true), M.compose(B.copy(a).add(b).multiplyScalar(0.5), Q.setFromUnitVectors(UP, A.normalize()), ONE), c); };
  // (clear of the doors: the nose jack well behind the nose leg, the main ones outside the main legs, or wherever near
  // there this aircraft has skin to lift by: a thin wing is passed over for a thicker place, and one side is the other's double)
  const under = (x, z) => { const t = bellyOver(model, x, z); return t === null || t - floor(z) < 0.5 ? null : t; };
  const spot = (xs, zs) => { for (const x of xs) for (const z of zs) if (under(x, z) !== null) return [x, z]; return null; };
  const wide = main.x, zm = main.z, long = zm - front.z;
  const nose = spot([0], [0.45, 0.55, 0.35, 0.65].map(k => front.z + long * k)), side = spot([0.85, 1.2, 0.6, 1.6, -0.7, -1].map(d => wide + d).filter(x => x > 0.6).concat(0.6, 0.5, 0.42), [-0.3, -0.8, 0.3, -1.4, 0.9]
    .map(d => zm + d));
  for (const [x, z] of [nose, side, side && [-side[0], side[1]]].filter(Boolean)) {
    const top = under(x, z), y0 = floor(z);
    if (top === null) continue;
    const y = top - 0.02, neck = y0 + (y - y0) * 0.62, v = (a, b, c) => new THREE.Vector3(a, b, c);
    put(new THREE.CylinderGeometry(0.1, 0.13, 0.05, 10), M.makeTranslation(x, y - 0.02, z), STEEL);
    rod(v(x, y0 + 0.25, z), v(x, y - 0.03, z), 0.045, STEEL); rod(v(x, y0 + 0.3, z), v(x, neck, z), 0.085, YELLOW);
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + 0.5, n = (k + 1) * Math.PI * 2 / 3 + 0.5, R = 0.62, f = v(x + Math.sin(a) * R, y0 + 0.04, z + Math.cos(a) * R), g = v(x + Math.sin(n) * R, y0 + 0.04, z + Math.cos(n) * R);
      rod(f, v(x, neck, z), 0.032, YELLOW); rod(f, g, 0.022, YELLOW); rod(f, v(x, y0 + 0.32, z), 0.022, YELLOW);
      put(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 8), M.makeTranslation(f.x, y0 + 0.025, f.z), STEEL);
    }
    parts.push([x, y, z]);
  }
  if (!parts.length) return null;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.userData.pads = parts;
  return out;
}

// The burner's light on the showroom's painted wall: the wall is a picture on a far ball (src/jet.js, makeStage), so the
// light on it is worked out as if it were a hall 26 m about the aircraft under a roof 13 m up, with the fire standing
// behind the tail: strongest on the wall it blows at, thin at the far end, the pillars and the beams catching it first.
// No light and no draw call more; the wall's own few sums a point, and only this material's shader changes. `uFire`:
// its colour times its strength, and how far aft it burns (metres, in the stage's own coordinates).
export const WALL_FIRE = /* glsl */`
        { float flat2 = max(length(d.xz), 0.05); vec3 hall = d * (26.0 / flat2); float roof = step(13.0, hall.y);
          hall = mix(vec3(hall.x, max(hall.y, -1.0), hall.z), d * (13.0 / max(d.y, 0.05)), roof);
          vec3 way = vec3(0.0, 1.8, uFire.w) - hall; float r2 = dot(way, way);
          float faces = max(dot(mix(vec3(-d.x, 0.0, -d.z) / flat2, vec3(0.0, -1.0, 0.0), roof), way) / sqrt(r2), 0.0);
          c += uFire.rgb * (112.0 / (r2 + 30.0)) * (0.10 + 0.90 * faces) * (0.66 + 0.40 * pillar + 0.7 * beams); }
        `;
export function lightWall(stage) {
  const m = stage?.wall?.material, end = 'gl_FragColor = vec4(c *';
  if (!m?.isShaderMaterial) return null;
  if (m.uniforms.uFire) return m.uniforms.uFire.value;
  if (!['float pillar', 'float beams', 'vec3 c', end].every(w => m.fragmentShader.includes(w))) return null;      // (painted some other way by now: it stays as it is)
  m.fragmentShader = 'uniform vec4 uFire;\n' + m.fragmentShader.replace(end, WALL_FIRE + end);
  m.uniforms.uFire = { value: new THREE.Vector4(0, 0, 0, 8) }; m.needsUpdate = true;
  return m.uniforms.uFire.value;
}

const COOL = [0.72, 0.85, 1], FIRE = [1, 0.5, 0.2];      // the lamp behind the tail in the showroom (as jet.js sets it), and as the burner's light
export function makeWorks(game) {
  const on = new Set(), left = {}, sent = {}, stick = { pitch: 0, roll: 0, yaw: 0 }, fire = new Burner(), still = new THREE.Vector3(), v = new THREE.Vector3();
  let hood = null, jacks = null, jackFor = null, lit = false, dark = 0, shown = null, changes = 0;
  const turn = new THREE.Quaternion(); let side = 0;
  let wall = null, room = null, twins = [], twinsIn = null;      // the wall's light; the flames once more in the polished floor, and the reflection they are in
  const jet = () => game.jet, able = () => typeof jet()?.show === 'function';
  const play = (name, until) => { try { if (name && !game.sound?.play?.(name) && until) game.sound?.play?.(until); } catch { /* the show goes on without it */ } };
  // the row is out: the recordings heard nowhere else are fetched before the first press
  const ready = () => { try { for (const w of WORKS) if (w.until) for (const f of SFX[w.sound]?.files ?? []) game.sound?.clips?.warm?.('sfx', f); } catch { /* the stand-in is heard */ } };
  function tell() {
    let any = false;
    for (const k in sent) delete sent[k];
    for (const id of on) { const a = workById(id)?.ask; if (a) { Object.assign(sent, a); any = true; } }
    if (on.has('stick')) { Object.assign(sent, stickAt(1 - left.stick / workById('stick').runs, stick)); any = true; }
    try { jet()?.show?.(any ? sent : null); } catch (e) { console.error('The aircraft would not show its moving parts:', e); }
  }
  // another aircraft on show: nothing of the last one is held out
  function fresh() { const m = jet()?.model; if (shown !== m) { if (shown && (on.size || hood?.at || lit)) rest(true); shown = m; } }
  // Work one of them (on, or off again). Gives the words for the line over the row, or null if there is nothing to work.
  function work(id, want) {
    const w = workById(id);
    if (!w || !able() || !worksOf(jet().model).includes(id)) return null;
    fresh(); const say = wordsOf(w, jet().model);
    const now = want ?? !on.has(id);
    if (now === on.has(id)) return now ? say.on : say.off;
    if (now) on.add(id); else on.delete(id);
    changes++;
    if (w.runs) left[id] = now ? w.runs : 0;
    if (id === 'hood') { hood ??= new Hood(jet()); hood.set(now); }
    if (id === 'burner') fire.fresh = false;          // (it lights and dies in its own time, even the first time)
    play(now || !w.last ? w.sound : w.last, w.until);
    tell();
    return now ? say.on : say.off;
  }
  // everything back as it was. `atOnce`: no easing (the hangar has shut, another aircraft is on show)
  function rest(atOnce = false) {
    const had = on.size > 0;
    if (had) changes++;
    on.clear(); left.stick = left.burner = 0;
    hood?.set(false);
    if (had) tell();
    if (atOnce) { hood?.drop(); quench(); if (jacks) jacks.visible = false; if (jet()?.stage?.wheels) jet().stage.wheels.visible = true; }
    return had;
  }
  // The hall round the aircraft (src/hangar-room.js, its light and its photographs: some 400 KB the title does not wait for): asked for a few seconds after the
  // start, or when the hangar opens before that; until it is here, or if it never comes, the plain painted wall stands.
  let asked = null, clear = false;
  // (the painted wall's shader with the fire in it is ordered there and then: it used to be built in the first frame of the first flight after a visit)
  function fetchHall() { const j = jet(); if (asked || !j?.renderer || typeof Image === 'undefined') return asked; return asked = import('./hangar-room.js').then(m => new m.HangarRoom(j).load()).then(r => { if (r.ok) room = r; if (!j.studio && !game.started && (wall ??= lightWall(j.stage)) && game.world?.hdr) { const R = j.renderer, was = R.getRenderTarget(); try { R.setRenderTarget(game.world.hdr); R.compile(j.stage.wall, game.camera, j.scene); } finally { R.setRenderTarget(was); } } return r; }).catch(e => { console.warn('No hall:', e?.message ?? e); }); }
  // (the fire's light on the hall, or on the plain painted wall while the hall is not there)
  function blaze(r, g, b, z) { if (room?.up) room.fire(r * 5, g * 5, b * 5, 0, 1.7, z); else wall?.set(r, g, b, z); }
  function quench() {
    const j = jet();
    fire.lit = false; fire.reach = fire.flash = fire.puff = fire.power = fire.heat = 0; dark = 0;
    if (lit && j?.burn && j.studio) { j.burn.distance = 0; j.burn.decay = 2; j.burn.color.setRGB(...COOL); }
    blaze(0, 0, 0, 8); for (const t of twins) t.visible = false;
    lit = false;
  }
  // the flames in the floor: the same shapes and materials, turned over with the rest of the reflection
  function mirrored(j) {
    const M = j.mirror?.group ?? null;
    if (M !== twinsIn) { for (const t of twins) t.removeFromParent(); twins = []; twinsIn = M; }
    if (!M) return;
    while (twins.length < j.flames.length) { const f = j.flames[twins.length], t = new THREE.Mesh(f.geometry, f.material); t.frustumCulled = false; t.renderOrder = -3.5; t.name = 'flame-mirrored'; M.add(t); twins.push(t); }      // (before the floor, which is laid thinly over it)
    j.flames.forEach((f, i) => { const t = twins[i]; if ((t.visible = f.visible)) { t.geometry = f.geometry; t.position.copy(f.position); t.quaternion.copy(f.quaternion); t.scale.copy(f.scale); } });
  }
  // Two seconds of afterburner on the parked aircraft: the same flames and the same fire as in flight. The one light the
  // showroom has behind the tail goes down to the pipes for it, and lights the floor there.
  function burn(dt, j, cam) {
    const want = on.has('burner') ? 1 : 0;
    if (!want && fire.reach <= 0 && fire.heat < 0.02 && fire.puff <= 0) { if (lit) quench(); return; }
    lit = true;
    fire.update(Math.min(dt, 0.1), want, 0, 0.6);
    const shut = j.petals?.uPinch?.value ?? 0, wide = 0.66 * (j.flameWide ?? 1) * (1 - shut);
    j.flames.forEach((f, i) => {
      f.visible = !!f.userData.on && fire.reach > 0;
      if (!f.visible) return;
      f.scale.set(wide, wide * (f.userData.tall ?? 1), wide);
      setPlume(f, fire, j.time, still, i * 0.37);
    });
    mirrored(j);
    const h = fire.heat * fire.heat, glow = fire.power * fire.reach, live = glow * (0.92 + 0.08 * Math.sin(j.time * 23 + 2 * Math.sin(j.time * 9.1))) + fire.flash * fire.flash;
    blaze(FIRE[0] * live, FIRE[1] * live, FIRE[2] * live, j.burnAt.z + 1.4);
    j.glow?.color?.setRGB(0.02 + 9.5 * h * (0.35 + 0.65 * fire.heat), 0.01 + 4.6 * h * h, 2.3 * h * h * h);
    j.petals?.uHot?.value.set(fire.heat + 0.12 * want, glow + 2 * fire.flash * fire.flash);
    const L = j.burn;
    if (!L) return;
    if (glow > 0.02 || want) {
      dark = 1; L.distance = 26; L.decay = 1.3; L.color.setRGB(...FIRE);
      L.intensity = 260 * live;
      // (a fire metres long lights a tail from all round, and one lamp cannot: it stands a little to the side it is looked at
      // from, or the near fin's outer face is black beside a burning engine)
      // (less so from ahead, where the light only skims the fin and would burn it white)
      if (cam?.position) { v.copy(cam.position).sub(j.group.position).applyQuaternion(turn.copy(j.group.quaternion).invert()); side = Math.max(-1, Math.min(1, v.x / 6)) * Math.max(0.35, Math.min(1, 0.65 + v.z / 20)); }
      L.intensity *= 1 - 0.25 * Math.abs(side);
      L.position.copy(j.burnAt); L.position.x += 3.4 * side; L.position.y += 0.9 * Math.abs(side); L.position.z += 1.4 + 2.2 * Math.abs(side); L.position.applyQuaternion(j.group.quaternion).add(j.group.position);
    } else {                          // (out: the showroom's own light comes up again)
      dark = Math.max(0, dark - dt * 1.6);
      L.distance = 0; L.decay = 2; L.color.setRGB(...COOL); L.intensity *= 1 - dark;
    }
  }
  function stand(j) {
    const up = 1 - (j.showIn?.now?.gear ?? 1), S = j.stage;
    if (up <= 0.001) { if (jacks?.visible) { jacks.visible = false; if (S?.wheels) S.wheels.visible = true; } return; }
    if (jackFor !== j.model) {
      jackFor = j.model;
      const b = Math.tan(-(j.tilt ?? 0)), geo = jacksFor(j.model, z => (j.floorAt ?? -1.9) + b * z);
      if (jacks) { jacks.geometry.dispose(); jacks.geometry = geo ?? new THREE.BufferGeometry(); }
      else { jacks = new THREE.Mesh(geo ?? new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 })); jacks.castShadow = jacks.receiveShadow = true; jacks.name = 'jacks'; }
      jacks.userData.ok = !!geo;
    }
    if (jacks.parent !== j.group) j.group.add(jacks);
    jacks.visible = jacks.userData.ok;
    if (S?.wheels) S.wheels.visible = up < 0.35;
  }
  // An aircraft still to be won stands in the dark (round 15): the big light over it is all but out, and the lamp from behind the tail comes
  // round low to the side away from whoever looks, a little behind it, and draws its edges. The same two lights, no more.
  let shy = false; const KEY = 4.6, RIM = 1500;      // how strong the lamps over the aircraft and the evening behind it are on its paint
  const SHY = [1, 0.8, 0.56];                  // a warm lamp left on at the end of the hall
  // Its twin in the polished floor is plain dark meanwhile: what one sees of it there is the belly, which no lamp reaches, and every rivet in it caught that one
  // low lamp as a bright speck. And nobody sits in it yet: a pale helmet and suit were the brightest things in the hall. (`layers`: jet.js looks after `visible`.)
  const INK = new THREE.MeshBasicMaterial({ color: 0x0d0c0b }); let inked = null;
  function ink(m, j) {
    if (inked && inked.m !== m) { for (const [o, was] of inked.list) o.material = was; for (const o of inked.crew) o.layers.set(0); inked = null; }
    if (!m || inked) return;
    const list = [], crew = [...(j.under ?? [])].filter(o => o.material === j.mats?.pilot);
    m.group?.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && !o.material.transparent && o.material.blending === THREE.NormalBlending) { list.push([o, o.material]); o.material = INK; } });
    for (const o of crew) o.layers.disableAll(); inked = { m, list, crew };
  }
  function dim(j, cam) {
    const want = j.paintId === 'in-the-dark', up = room?.up; if (up) room.light(want); ink(want ? j.mirror : null, j);
    if (!want) {                                 // (the big light over it comes on with the hall's own lamps)
      if (j.sun) j.sun.intensity = up ? 0.05 + KEY * Math.min(1, room.inner) : 1;
      if (up && j.burn && !lit && room.rim) {     // (the light behind the tail is the evening in the gate, or the low sun in it: its colour, from where it stands)
        const g = room.rim; j.burn.color.setRGB(...g.color); j.burn.intensity = RIM * g.strength * room.open * (1 - dark);
        j.burn.position.set(...g.at).applyQuaternion(j.group.quaternion).add(j.group.position); }
      if (shy) { shy = false; if (j.burn) j.burn.color.setRGB(...COOL); if (!lit) blaze(0, 0, 0, 8); } return;
    }
    shy = true;
    if (j.sun) j.sun.intensity = up ? 1.1 : 0.09;
    if (!j.burn || lit || !cam?.position) return;
    v.copy(cam.position).sub(j.group.position).applyQuaternion(turn.copy(j.group.quaternion).invert());
    // (round 27: like a car under the edge of a cloth. This lamp stands on the side of whoever looks, some fifty degrees round, and models the flank he sees; the faint big light, always from ahead on its left, draws the other edge.
    // Round 26 had both of them on the far side: from the page's own places the aircraft was a black shape before a lit floor)
    const eye = Math.atan2(v.x, v.z), at = eye - 0.85;
    if (up) room.fire(SHY[0] * 5, SHY[1] * 5, SHY[2] * 5, Math.sin(eye + 2.6) * 16, 3.4, Math.cos(eye + 2.6) * 16);      // (in the hall it stands behind the aircraft, a little aside: it is seen against the floor that lamp lights)
    j.burn.color.setRGB(...SHY); j.burn.intensity = up ? 5200 : 8000;
    j.burn.position.set(Math.sin(at) * 20, 8, Math.cos(at) * 20).applyQuaternion(j.group.quaternion).add(j.group.position);
  }
  // `cam`: where it is looked at from
  function frame(dt, cam) {
    const j = jet();
    if (!j?.studio || !j.model) { if (on.size || hood?.at || lit) rest(true); if (shy && j) { shy = false; ink(null, j); if (j.sun) j.sun.intensity = 1; } if (room?.up) { room.leave(); if (j?.sun) j.sun.intensity = 1; if (clear) { clear = false; game.world.cloudsOn = game.world.reset = true; } } return; }
    fresh();
    wall ??= lightWall(j.stage); if (!room) fetchHall(); else if (room.ok) { room.frame(dt || 0, game.renderer?.domElement?.height); if (room.up && game.world?.cloudsOn) { game.world.cloudsOn = false; clear = true; }      // (no cloud is seen from in here: the dearest pass of a frame is spared)
      if (room.struck) { room.struck = false; play('lampStrike', 'switch'); } }
    for (const id of ['stick', 'burner']) if (on.has(id)) {
      left[id] -= Math.min(dt, 0.1);
      if (left[id] <= 0) work(id, false); else if (id === 'stick') tell();
    }
    hood?.step(dt);
    if ((on.has('rails') || shy) && j.stores) {      // (an aircraft still to be won stands with bare rails: pale missiles burned white under its one lamp)
      for (const k in j.stores.mesh) j.stores.mesh[k].count = 0;
      const R = j.mirror?.stores; if (R) for (const k in R) R[k].count = 0;
    }
    stand(j); burn(dt, j, cam); dim(j, cam);
  }
  return { work, rest, frame, ready, isOn: id => on.has(id), get changes() { return changes; }, get on() { return [...on]; }, list: () => (able() ? worksOf(jet().model) : []), get hood() { return hood; }, get fire() { return fire; }, get jacks() { return jacks; }, get room() { return room; }, fetchHall, lampsSoon: () => { try { for (const f of SFX.lampStrike?.files ?? []) game.sound?.clips?.warm?.('sfx', f); } catch { /* the switch is heard */ } }, lampsUp: () => room?.up && room.light(false, true) };
}
