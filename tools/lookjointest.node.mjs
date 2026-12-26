// The join between the aircraft's shapes and the code that draws them, checked in plain Node (no browser):
// every aircraft in the table, and a made-up one that is nothing like the first jet, must mount (every piece with
// a material, every mover on its hinge and turned by the right input), must paint without a single skipped step,
// and the eased inputs must never snap. usage: node tools/lookjointest.node.mjs
import * as THREE from 'three';

// a stand-in page: a canvas whose 2D context takes whatever is drawn on it
const calls = { n: 0 };
const ctx = () => new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData' || k === 'createImageData') return (...a) => { const w = a.length > 2 ? a[2] : a[0], h = a.length > 2 ? a[3] : a[1]; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
    if (k === 'measureText') return () => ({ width: 10 });
    return () => { calls.n++; };
  },
  set(t, k, v) { t[k] = v; return true; },
});
const canvas = () => { const c = { width: 0, height: 0, style: {} }; const g = ctx(); c.getContext = () => g; return c; };
globalThis.document = { createElement: () => canvas() };
const warned = [];
const warn = console.warn; console.warn = (...a) => { warned.push(a.join(' ')); };

const { buildAircraft, poseOf } = await import('../src/aircraft/index.js');
const { AIRFRAMES } = await import('../src/airframes.js'), { IDS: THESE } = await import('./ids.mjs');
const { mountAircraft, Inputs, poseMovers, topSpeedOf, glassPlan, gunPlan } = await import('../src/jet-mount.js');
const { paintJet, SHEET, normalFromHeight } = await import('../src/jet-paint.js');
const { PAINTS } = await import('../src/paint.js');

let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const renderer = { capabilities: { getMaxAnisotropy: () => 4 } };
const KINDS = ['skin', 'dark', 'canopy', 'nozzles', 'bores', 'frame', 'pilot', 'seat', 'lights'];
const mats = Object.fromEntries(KINDS.map(k => [k, Object.assign(new THREE.MeshBasicMaterial(), { name: k })]));
const glow = Object.assign(new THREE.MeshBasicMaterial(), { name: 'glow' });

function checkModel(model, label) {
  const body = mountAircraft(model, mats, glow);
  const partNames = Object.keys(model.parts);
  check(`${label}: every fixed part is mounted`, partNames.every(n => body.mesh[n]?.isMesh), partNames.join());
  check(`${label}: each part has the material of its kind (anything else like skin)`, partNames.every(n => {
    const kind = model.materials?.[n] ?? n;
    return body.mesh[n].material === (mats[kind] ?? mats.skin);
  }));
  check(`${label}: one lit disc a pipe`, body.discs.reduce((a, d) => a + d.geometry.index.count, 0) === model.discs.reduce((a, g) => a + g.index.count, 0) && body.discs.length === Math.min(1, model.discs.length) && body.discs.every(d => d.material === glow));
  check(`${label}: every mover is mounted at its hinge`, body.movers.length === model.movers.length && model.movers.every((m, i) => body.movers[i].mesh.position.distanceTo(m.origin) < 1e-9));
  check(`${label}: the glass throws no shadow, the skin does`, (!body.mesh.canopy || !body.mesh.canopy.castShadow) && body.mesh.skin.castShadow);
  // each input turns the movers it should, by the angle the contract's own arithmetic gives
  const pose = {};
  for (const k of ['pitch', 'roll', 'yaw', 'sweep', 'brake', 'flap', 'thrust']) {
    const input = { [k]: 1 }, want = poseOf(model, input);
    poseMovers(model, body.movers, input, pose);
    const ok = body.movers.every(m => {
      const q = new THREE.Quaternion().setFromAxisAngle(m.axis, want[m.name]);
      return Math.abs(Math.abs(q.dot(m.mesh.quaternion)) - 1) < 1e-9 && Number.isFinite(pose[m.name]);
    });
    check(`${label}: movers follow '${k}'`, ok);
  }
  // the paint: every scheme, and nothing skipped
  const before = warned.length;
  let threw = '';
  try {
    const sheets = paintJet(renderer, {}, null, model.paint);
    if (!(sheets?.map && sheets?.orm && (sheets?.normal || sheets?.bump))) threw = 'no sheets came back';
    for (const s of PAINTS.slice(0, 3)) paintJet(renderer, s, canvas(), model.paint);
    // (round 8) the dark floor under the whole glass: the glass's triangles seen from above go to the painter
    // the gun's stain is painted on the view its own skin is painted from (most guns are on the lower flank)
    const gp = gunPlan(model), ga = model.anchors.gun;
    if (ga) check(`${model.id}: the gun's stain knows its side of the sheet`, gp[0] === ga.x && gp[1] === ga.z && Math.abs(gp[2]) >= 0.2 && Math.abs(gp[2]) <= 1 && (ga.y < -0.2 ? gp[2] < 0 : true), gp?.join());
    const plan = glassPlan(model);
    if (model.parts.canopy) check(`${label}: the glass seen from above is given to the painter, a triangle at a time`, plan && plan.length >= 6 && plan.length % 6 === 0 && plan.every(Number.isFinite), `${plan?.length}`);
    paintJet(renderer, {}, canvas(), { ...model.paint, glass: plan });
  } catch (e) { threw = e.stack ?? String(e); }
  check(`${label}: the painter paints it`, !threw, threw);
  check(`${label}: no step of the paint was skipped`, warned.length === before, warned.slice(before).join(' | '));
  return body;
}

// ---- every aircraft in the table
for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
  const model = buildAircraft(a.id);
  checkModel(model, a.id);
  check(`${a.id}: a flame anchor an engine, two wingtips, an eye`, model.anchors.flames.length >= 1 && model.anchors.wingtips.length === 2 && model.anchors.eye?.isVector3);
}
{ // the first jet in detail has what the round was promised
  const m = buildAircraft('sf26');
  check('the first jet brings six movers, a frame, a pilot, a seat and lights', m.movers.length >= 6 && ['frame', 'pilot', 'seat', 'lights'].every(k => m.parts[k]));
}

// ---- a made-up aircraft nothing like the first: a flying wing, no tailplane, no fin, one engine, wings on `sweep`
const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const wing = {
  id: 'made-up', name: 'Made-up wing', source: 'module',
  parts: { skin: box(6, 0.5, 8), dark: box(0.2, 0.2, 0.2, 0, 0, -4.2), canopy: box(0.8, 0.4, 1.6, 0, 0.45, -1), nozzles: box(0.7, 0.7, 0.5, 0, 0, 4.2), bores: box(0.6, 0.6, 0.4, 0, 0, 4.2),
    pilot: box(0.3, 0.3, 0.3, 0, 0.4, -1), pod: box(0.4, 0.4, 2, 2, -0.3, 0), hatch: box(0.5, 0.05, 0.5, 0, -0.27, 0) },
  materials: { hatch: 'dark' },
  discs: [box(0.5, 0.5, 0.02, 0, 0, 4)],
  movers: [
    { name: 'wingR', geo: box(4, 0.2, 2.5, 2, 0, 0.6), material: 'skin', origin: new THREE.Vector3(3, 0, 0), axis: new THREE.Vector3(0, 1, 0), by: { sweep: -0.8 }, max: 0.8 },
    { name: 'wingL', geo: box(4, 0.2, 2.5, -2, 0, 0.6), material: 'skin', origin: new THREE.Vector3(-3, 0, 0), axis: new THREE.Vector3(0, 1, 0), by: { sweep: 0.8 }, max: 0.8 },
    { name: 'brake', geo: box(1, 0.05, 1, 0, 0, 0.5), material: 'dark', origin: new THREE.Vector3(0, 0.3, 2), axis: new THREE.Vector3(1, 0, 0), by: { brake: 0.9 }, max: 0.9 },
    { name: 'petals', geo: box(0.7, 0.7, 0.3), material: 'nozzles', origin: new THREE.Vector3(0, 0, 4.5), axis: new THREE.Vector3(0, 0, 1), by: { thrust: 0.3 }, max: 0.3 },
  ],
  anchors: { eye: new THREE.Vector3(0, 0.6, -1.2), head: null, flames: [new THREE.Vector3(0, 0, 4.6)], flameWide: 1.2, wingtips: [new THREE.Vector3(7, 0, 1), new THREE.Vector3(-7, 0, 1)],
    lights: { right: new THREE.Vector3(7, 0, 1), left: new THREE.Vector3(-7, 0, 1), tail: null, beacon: null }, gun: null, rails: [] },
  paint: { fus: z => ({ w: Math.max(0.05, 3 - Math.abs(z) * 0.6) }), NOSE_Z: -4, TAIL_Z: 4, WING: [[3, -3], [7, 0.5], [7, 1.5], [4, 2.5], [3, 3.5]], wingFull: [[1, -3.5], [3, -3], [7, 0.5], [7, 1.5], [4, 2.5], [3, 3.5], [1, 4]],
    STAB: null, TAIL: null, soot: [[0, 3.6]], mark: { x: 4.5, z: 0.8, tx: 4.5, tz: 0.9 }, well: null,
    more: [{ pts: [[3, -3], [3, 3.5]], mirror: true }, { pts: [[0.4, 1], [1.2, 1], [1.2, 2], [0.4, 2]], closed: true, mirror: true }, { pts: 'not points' }], serial: 'MU 1' },
};
{
  const body = checkModel(wing, 'made-up wing');
  check('made-up wing: the piece named in `materials` is drawn dark, the unknown one like skin', body.mesh.hatch.material === mats.dark && body.mesh.pod.material === mats.skin);
  check('made-up wing: movers take the material they name', body.movers.find(m => m.name === 'brake').mesh.material === mats.dark && body.movers.find(m => m.name === 'petals').mesh.material === mats.nozzles);
  const pose = poseMovers(wing, body.movers, { sweep: 1 }, {});
  check('made-up wing: full sweep turns the wings 0.8 radians, opposite ways', Math.abs(pose.wingR + 0.8) < 1e-9 && Math.abs(pose.wingL - 0.8) < 1e-9);
  const tip = new THREE.Vector3(4, 0, 0).applyQuaternion(body.movers[0].mesh.quaternion).add(body.movers[0].mesh.position);
  check('made-up wing: a swept right wing has its tip further back', tip.z > 2 && tip.x < 7, tip.toArray().map(v => v.toFixed(2)).join());
}
{ // outlines that are missing or nonsense: a gap in the paint, never an error thrown
  const broken = [{}, { fus: 'no', WING: 'no', STAB: [[1, 2]], TAIL: 5, soot: 7, mark: {}, finMark: null, well: 'x', more: 3 }, { ...wing.paint, fus: () => ({}), WING: [[1, 1]] }, { ...wing.paint, fus: () => { throw new Error('bad outline'); } }];
  let threw = '';
  for (const P of broken) { try { paintJet(renderer, {}, null, P); paintJet(renderer, PAINTS[1] ?? {}, canvas(), P); } catch (e) { threw = e.stack ?? String(e); } }
  check('the painter never fails on outlines it cannot use', !threw, threw);
}

// ---- the eased inputs
{
  const fl = (speed, o = {}) => ({ speed, tune: { top: 1 }, stickX: 0, stickY: 0, boost: 0, ...o });
  const top = topSpeedOf(fl(0));
  const at = k => new Inputs().update(0, fl(top * k));
  check('wings are spread below 45% of top speed and fully swept at 80%', at(0.2).sweep === 0 && at(0.45).sweep === 0 && at(0.8).sweep === 1 && at(1).sweep === 1 && at(0.62).sweep > 0.3 && at(0.62).sweep < 0.7);
  check('flaps are out below 30% of top speed and in at 42%', at(0.1).flap === 1 && at(0.3).flap === 1 && at(0.42).flap === 0 && at(0.9).flap === 0 && at(0.36).flap > 0.2 && at(0.36).flap < 0.8);
  check('a faster airframe sweeps at a higher speed', new Inputs().update(0, { ...fl(400), tune: { top: 1.3 } }).sweep < new Inputs().update(0, fl(400)).sweep);
  const io = new Inputs();
  const first = { ...io.update(1 / 60, fl(top * 0.2, { stickY: 1, brake: 1 })) };
  check('a new aircraft starts where it should be, not from zero', first.pitch === 1 && first.brake === 1 && first.flap === 1);
  // then everything asked for at once: full stick the other way, brake in, burner, and top speed
  const after = fl(top, { stickY: -1, stickX: 1, yawIn: 1, brake: 0, boost: 1 });
  let prev = { ...io.now }, worst = {}, took = {}, over = false;
  for (let i = 1; i <= 600; i++) {
    const x = io.update(1 / 60, after);
    for (const k in x) {
      if (k === 'turn') continue;      // (radians, round and round: ringstest)
      worst[k] = Math.max(worst[k] ?? 0, Math.abs(x[k] - prev[k]));
      if (took[k] == null && Math.abs(x[k] - io.want[k]) < 0.02) took[k] = i / 60;
      if (x[k] < -1.0001 || x[k] > 1.0001) over = true;
    }
    prev = { ...x };
  }
  check('nothing snaps: no input moves more than a quarter of its travel in one frame', Object.values(worst).every(v => v < 0.5), JSON.stringify(worst));
  check('nothing overshoots', !over);
  check('everything arrives', Object.keys(io.now).every(k => Math.abs(io.now[k] - io.want[k]) < 1e-3), JSON.stringify(io.now));
  check('the stick surfaces are quick, the air brake slow, the swing wing slowest', took.pitch < 0.4 && took.brake > took.pitch * 2 && took.sweep > took.brake && took.sweep > 2 && took.sweep < 8, JSON.stringify(took));
  check('the nozzle follows the engine', took.thrust > took.pitch && took.thrust < took.sweep);
  const z = new Inputs(); z.update(1 / 60, fl(300)); const a = z.update(0.5, fl(300, { stickX: 1 }));
  check('a long gap between frames jumps instead of crawling', a.roll === 1);
}

// ---- the sheets
{
  const sheets = paintJet(renderer, {}, null, buildAircraft('sf26').paint);
  check('the plain sheets are a colour, a roughness-and-metal sheet and a normal map, the normal map as big as the colour',
    sheets.map?.isTexture && sheets.orm?.isTexture && sheets.normal?.isTexture && sheets.map.image.width === SHEET && sheets.normal.image.width === SHEET && sheets.orm.image.width === 1024);
  // another aircraft's own sheets: the colour alone for a change of scheme, all three when the aircraft changes
  let put = 0;
  const own = () => { const c = canvas(), g = c.getContext('2d'); g.putImageData = () => { put++; }; c.width = c.height = 8; return c; };
  const o = own(), n = own();
  check('a change of scheme paints the colour only', paintJet(renderer, PAINTS[1], canvas(), wing.paint) === null && put === 0);
  check('a change of aircraft paints its normal map too', paintJet(renderer, PAINTS[1], canvas(), wing.paint, { o, n }) === null && put === 1, 'normal maps written: ' + put);
}
{ // a normal map from a height sheet: a groove cut into level skin
  const N = 64, data = new Uint8ClampedArray(N * N * 4).fill(128);
  for (let y = 0; y < N; y++) for (const x of [30, 31]) data[(y * N + x) * 4] = 58;
  let out = null;
  const src = { width: N, height: N, getContext: () => ({ getImageData: () => ({ data }) }) };
  const dst = { width: N, height: N, getContext: () => ({ createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: img => { out = img.data; } }) };
  normalFromHeight(src, dst);
  const at = (x, y) => [0, 1, 2, 3].map(i => out[(y * N + x) * 4 + i]);
  const left = at(29, 20), right = at(32, 20), flat = at(10, 20);
  check('the skin leans into a groove from both sides', left[0] > 132 && right[0] < 123, JSON.stringify({ left, right }));
  check('the third number is the finish: a groove drawn dark in red alone reads as metal, level grey as paint', out[(20 * N + 30) * 4 + 2] > 190 && flat[2] === 128);
  check('a seam is gentle: it leans less than 25 degrees', Math.abs(left[0] - 127.5) < 127.5 * Math.sin(25 * Math.PI / 180), String(left[0]));
  check('level skin stays very nearly level (only the slight dishing between frames)', Math.abs(flat[0] - 127.5) < 3 && Math.abs(flat[1] - 127.5) < 3 && flat[2] === 128 && flat[3] === 255, JSON.stringify(flat));
}
{ // fin markings: one outer face sees the fin's strip of the sheet mirrored end to end, so a fin that sits to one
  // end of the strip gets its markings a second time at the mirrored place; a fin in the middle does not need them
  const count = P => { let n = 0; const c = canvas(), g = c.getContext('2d'); g.fillText = str => { if (str === '07') n++; }; paintJet(renderer, PAINTS[1], c, P); return n; };
  const fin = z => ({ TAIL: [[z, 0], [z + 1.6, 2.4], [z + 2.4, 2.4], [z + 2.6, 0]], tailFull: [[z - 0.2, -0.4], [z, 0], [z + 1.6, 2.4], [z + 2.4, 2.4], [z + 2.6, 0], [z + 2.6, -0.4]], finMark: { x: z + 1.6, y: 1.2, sx: z + 1.6, sy: 0.6, rx: z + 2.0, ry: 1.9 } });
  const first = count(buildAircraft('sf26').paint), back = count({ ...wing.paint, ...fin(6.4) }), mid = count({ ...wing.paint, ...fin(5.0) }), none = count(wing.paint);
  // (from round 5 the far face of a fin has a strip of its own on the player's aircraft: one more number a fin)
  check("the number is painted on the wings top and bottom, once on a fin in the middle of its strip, twice on a fin at one end, once more on the far face's own strip, never on no fin",
    none === 2 && first === 4 && mid === 4 && back === 5, JSON.stringify({ none, first, mid, back }));
}
{ // the far face of a fin is moved onto its own strip of the sheet, the near face and the model's own geometry stay
  const { ownFinStrip } = await import('../src/jet-mount.js');
  for (const id of ['sf26', 'cj3', 'vg31']) {
    const m = buildAircraft(id), g = m.parts.skin, before = Array.from(g.attributes.uv.array), f = ownFinStrip(g), u = f.attributes.uv;
    let far = 0, near = 0, bad = 0;
    for (let i = 0; i < u.count; i++) { const x = u.getX(i), y = u.getY(i); if (y >= 0.72 && y <= 0.9502 && x >= 0.7498) far++; else if (y >= 0.751 && x <= 0.2502) near++; if (y > 0.7525 && y < 0.9502 && x > 0.5005 && x < 0.7495) bad++; if (!Number.isFinite(x)) bad++; }
    let hi = 0; for (let i = 0; i < f.index.count; i++) hi = Math.max(hi, f.index.getX(i));
    check(`${id}: a fin face on its own strip, one left on the shared strip, the model's geometry untouched, every corner real`, f !== g && far > 10 && near > 10 && bad === 0 && hi < u.count && f.index.count === g.index.count && before.every((v, i) => v === g.attributes.uv.array[i]) && ownFinStrip(g) === f, JSON.stringify({ far, near, bad, hi, n: u.count }));
  }
}
{ // the engine's own power, when the flight model gives it, drives the nozzle in place of the throttle
  const a = new Inputs().update(0, { speed: 300, tune: { top: 1 }, boost: 1, spool: 0.25 }), b = new Inputs().update(0, { speed: 300, tune: { top: 1 }, boost: 1 });
  check("the nozzle follows the engine's spool where there is one, the throttle where there is not", a.thrust === 0.25 && b.thrust === 1);
}

// ---- round 6: an undercarriage (made up here: no shape has brought one yet) and anchors that ride a mover
{
  const { madeUpGear } = await import('../src/jet-mount.js');
  const { anchorNow } = await import('../src/aircraft/index.js');
  const mats = { skin: new THREE.MeshBasicMaterial(), gear: new THREE.MeshBasicMaterial(), tyre: new THREE.MeshBasicMaterial() };
  for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
    // (from round 6 every shape brings an undercarriage of its own; the made-up one is for a shape that has none)
    const base = buildAircraft(a.id), own = !!base.anchors.gear?.length, n = base.movers.length, model = own ? base : madeUpGear(base, 0.3);
    const body = mountAircraft(model, mats, null), legs = body.movers.filter(m => m.gearOnly), pose = {};
    poseMovers(model, body.movers, { gear: 0 }, pose);
    const up = legs.length >= 3 && legs.every(m => !m.mesh.visible) && body.movers.filter(m => !m.gearOnly).every(m => m.mesh.visible === !(m.bayOnly || m.only));          // (nor is a weapon bay while it is shut)
    poseMovers(model, body.movers, { gear: 1 }, pose);
    body.group.updateMatrixWorld(true);
    if (own) {
      // gear down, the lowest point of the whole undercarriage is the ground its anchors give
      const box = new THREE.Box3(); let low = Infinity, tyres = 0, metal = 0;
      for (const m of body.movers) { if (m.mesh.material === mats.tyre) tyres++; if (m.mesh.material === mats.gear) metal++; if (m.gearOnly) { box.setFromObject(m.mesh, true); low = Math.min(low, box.min.y); } }
      const ground = model.anchors.gear[0].y, down = legs.every(m => m.mesh.visible) && Math.abs(low - ground) < 0.03;
      check(`${a.id}: its own gear: not drawn when up, drawn when down with its tyres on the ground the anchors give`, up && down, `${up} ${down} ${low.toFixed(3)} ${ground.toFixed(3)}`);
      check(`${a.id}: its own gear: tyres in rubber, legs in the gear metal`, tyres >= 3 && metal >= 3, `${tyres} ${metal}`);
      continue;
    }
    // gear down, each tyre's lowest point is where anchors.gear says the wheel meets the ground
    const wheels = ['gearNoseWheel', 'gearRightWheel', 'gearLeftWheel'].map(w => body.movers.find(m => m.name === w).mesh);
    const off = wheels.map((w, i) => new THREE.Vector3().setFromMatrixPosition(w.matrixWorld).sub(model.anchors.gear[i]));
    const down = legs.every(m => m.mesh.visible) && off.every(d => Math.abs(d.x) < 1e-6 && Math.abs(d.z) < 1e-6 && Math.abs(d.y - 0.33) < 1e-6);
    check(`${a.id}: made-up gear: not drawn when up, drawn when down with every tyre on its place on the ground`, up && down, `${up} ${down} ${off.map(d => d.toArray().map(v => v.toFixed(3)))}`);
    check(`${a.id}: made-up gear: in its own materials, and the kept model is not changed`, wheels.every(w => w.material === mats.tyre) && legs.every(m => m.mesh.material === mats.gear) && base.movers.length === n && !(base.anchors.gear?.length) && model.anchors.gear.length === 3 && model.anchors.gear[0].y < model.anchors.gear[1].y);
  }
  const g = new Inputs(); g.update(0, { speed: 100, tune: { top: 1 }, gear: 1 });
  const downNow = g.now.gear; let least = 1, back = false;
  for (let i = 0; i < 600; i++) { const v = g.update(1 / 60, { speed: 100, tune: { top: 1 } }).gear; if (v > least + 1e-9) back = true; least = Math.min(least, v); }
  check('the gear input: down at once on a first frame, then eased up without a bounce, and exactly 0 when up', downNow === 1 && !back && g.now.gear === 0, `${downNow} ${back} ${g.now.gear}`);
  check('the gear input: up in flight when the flight model says nothing', new Inputs().update(0, { speed: 100, tune: { top: 1 } }).gear === 0);
  // the swing wing: tips, lamps and rails ride the wing
  if (AIRFRAMES.some(a => a.id === 'vg31')) {
    const M = buildAircraft('vg31'), tip = M.anchors.wingtips[0], lamp = M.anchors.lights.right;
    const spread = poseOf(M, { sweep: 0 }, {}), swept = poseOf(M, { sweep: 1 }, {});
    const a0 = anchorNow(M, spread, tip, new THREE.Vector3()), a1 = anchorNow(M, swept, tip, new THREE.Vector3()), l1 = anchorNow(M, swept, lamp, new THREE.Vector3());
    // mount it and find the same point by hand on the wing's own mesh: where the drawn wing has carried its tip
    const body = mountAircraft(M, mats, null); poseMovers(M, body.movers, { sweep: 1 }, {}); body.group.updateMatrixWorld(true);
    const wing = body.movers.find(m => m.name === tip.on), hinge = M.moverByName[tip.on].rest;
    const byMesh = wing ? tip.clone().sub(hinge).applyMatrix4(wing.mesh.matrixWorld) : null;
    check('vg31 unswept: the tip is where it was built', a0.distanceTo(tip) < 1e-9);
    check('vg31 swept: the tip has gone back and in with the wing, exactly where the drawn wing carries it', !!byMesh && a1.distanceTo(byMesh) < 1e-5 && a1.z > tip.z + 0.5 && Math.abs(a1.x) < Math.abs(tip.x) - 0.3, `${a1.toArray()} ${byMesh?.toArray()} ${tip.toArray()}`);
    check('vg31 swept: the wing lamp stays on the tip', l1.distanceTo(a1) < 0.6 && l1.distanceTo(lamp) > 0.5, `${l1.distanceTo(a1)}`);
    check('vg31: every rail on the wing rides it too', M.anchors.rails.filter(r => r.on).every(r => anchorNow(M, swept, r, new THREE.Vector3()).distanceTo(r) > 0.05));
  }
}

{ // ---- round 7: inputs given outright are eased by the same spring; a shape's memory can be given back
  const { dropShape, ownFinStrip } = await import('../src/jet-mount.js');
  const a = new Inputs(), b = new Inputs(), flightLike = { stickY: 0.6, stickX: -0.6, brake: 1, spool: 1, speed: 0, gear: 1 };
  a.fresh = b.fresh = false;
  let same = true, snapped = false, last = 0;
  for (let i = 0; i < 900; i++) {
    const x = a.update(1 / 60, flightLike), w = b.want;
    Object.assign(w, { pitch: 0.6, roll: -0.6, yaw: 0, brake: 1, thrust: 1, sweep: 0, flap: 1, gear: 1 });
    const y = b.ease(1 / 60, w);
    for (const k in x) if (k !== 'turn' && Math.abs(x[k] - y[k]) > 1e-12) same = false;
    if (y.flap - last > 0.05) snapped = true; last = y.flap;
  }
  check('on show: inputs given outright are eased exactly as the flight model\'s are, and never snap', same && !snapped && Math.abs(b.now.flap - 1) < 5e-3 && Math.abs(b.now.gear - 1) < 5e-3, `${same} ${snapped} ${b.now.flap}`);
  for (const id of ['sf26', 'vg31', 'bw52'].filter(id => AIRFRAMES.some(a => a.id === id))) {
    // the real undercarriage, step by step through its travel: every piece of it is drawn until the gear is home
    const M = buildAircraft(id), body = mountAircraft(M, { skin: new THREE.MeshBasicMaterial(), gear: new THREE.MeshBasicMaterial(), tyre: new THREE.MeshBasicMaterial() }, null);
    const gearOnly = body.movers.filter(m => m.gearOnly), names = gearOnly.map(m => m.name);
    let ok = gearOnly.length >= 9, moved = 0;
    const at0 = {}; poseMovers(M, body.movers, { gear: 0 }, at0);
    ok = ok && gearOnly.every(m => !m.mesh.visible);
    for (let k = 1; k <= 20; k++) {
      const pose = poseMovers(M, body.movers, { gear: k / 20 }, {});
      if (!gearOnly.every(m => m.mesh.visible && m.mesh.castShadow)) ok = false;
      if (k === 20) moved = names.filter(n => Math.abs(pose[n] - at0[n]) > 0.2).length;
    }
    check(`${id}: real gear: ${gearOnly.length} pieces (legs, wheels, doors), all drawn and throwing shadow at every step of the travel, none drawn when up, legs and doors turn (pins and bushes on the hinge line may end where they began)`, ok && moved >= 9, `${gearOnly.length} ${moved}`);
    const everyGearPiece = M.movers.filter(m => m.material === 'gear' || m.material === 'tyre' || /Door/.test(m.name)).filter(m => !/^bay/.test(m.name));
    check(`${id}: real gear: no leg, wheel or door is left out of it (each is driven by the gear alone, or hangs from one that is)`, everyGearPiece.every(m => names.includes(m.name) || (m.parent && names.includes(m.parent))), everyGearPiece.filter(m => !names.includes(m.name)).map(m => m.name).join());
  }
  const geo = new THREE.BoxGeometry(1, 1, 1); let gone = 0; geo.addEventListener('dispose', () => gone++);
  ownFinStrip(geo); dropShape(geo);
  check('a shape given back is let go once, and can be mounted again afterwards', gone === 1 && ownFinStrip(geo).isBufferGeometry);
}

// The legs follow the flight's own number (round 8): an even two and a half seconds is not stretched to six, a number
// that jumps is followed at the jacks' speed, and the take-off film's cuts put the legs where they are asked at once.
{
  const run = (gearAt, secs) => {
    const I = new Inputs(), f = { speed: 100, gear: 1 }; I.update(1 / 60, f);
    let worst = 0, zeroAt = -1;
    for (let i = 1; i <= secs * 60; i++) { const t = i / 60; f.gear = gearAt(t); const x = I.update(1 / 60, f); worst = Math.max(worst, Math.abs(x.gear - f.gear)); if (zeroAt < 0 && x.gear === 0) zeroAt = t; }
    return { worst, zeroAt };
  };
  const even = run(t => Math.max(0, 1 - t / 2.5), 6), jump = run(() => 0, 6);
  check('gear sent up evenly over 2.5 s: the legs are never more than 0.07 behind, and exactly up within 3.2 s', even.worst < 0.07 && even.zeroAt > 2.5 && even.zeroAt < 3.2, `${even.worst.toFixed(3)} ${even.zeroAt.toFixed(2)}`);
  check('gear sent up all at once: the legs take the jacks\' time, up between 2 and 3 s', jump.zeroAt > 2 && jump.zeroAt < 3, `${jump.zeroAt.toFixed(2)}`);
  const I = new Inputs(), f = { speed: 100, gear: 1 }; I.update(1 / 60, f); f.gear = 0; I.update(1 / 60, f); I.gearNow(0);
  check('a cut: gearNow puts the legs where they are asked at once, and they stay', I.now.gear === 0 && I.update(1 / 60, f).gear === 0);
}

{ // round 11: a flank door wears what the skin beside it wears; the wicks can be left off, and only they
  const { matchFlank, showWicks } = await import('../src/jet-mount.js');
  const m = buildAircraft('cj3'), views = g => { let top = 0, low = 0; const u = g.attributes.uv; for (let i = 0; i < u.count; i++) if (u.getY(i) < 0.752) u.getX(i) < 0.5 ? top++ : low++; return [top, low]; };
  for (const v of m.movers.filter(q => /^brake/.test(q.name))) { const g = matchFlank(v.geo, v.origin, m.parts.skin), [t, l] = views(g); check(`cj3 ${v.name}: its upper half is of the top view, its lower of the underside, and the shape it was made from is not touched`, t > 0 && l > 0 && g !== v.geo && views(v.geo).includes(0) && matchFlank(v.geo, v.origin, m.parts.skin) === g, `${t} ${l}`); }
  for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
    const b = mountAircraft(buildAircraft(a.id), { skin: new THREE.MeshBasicMaterial(), dark: new THREE.MeshBasicMaterial(), gear: new THREE.MeshBasicMaterial(), tyre: new THREE.MeshBasicMaterial() }), n = b.wicks.reduce((t, g) => t + (g.index.count - g.userData.wicks) / 3, 0);
    showWicks(b.wicks, 0.9); const off = b.wicks.every(g => g.drawRange.count === g.userData.wicks); showWicks(b.wicks, 1.4); const still = b.wicks.every(g => g.drawRange.count === g.userData.wicks); showWicks(b.wicks, 3);
    check(`${a.id}: the wicks go off under a pixel and a bit, and come back close up`, n % 6 === 0 && n < 200 && off && still && b.wicks.every(g => g.drawRange.count === Infinity), n);
  }
}

console.warn = warn;
check('the paint sheet is 2048 across', SHEET === 2048);
console.log(`look join: ${passes} passed, ${fails} failed${fails ? '' : ' (all passed)'}`);
process.exit(fails ? 1 : 0);
