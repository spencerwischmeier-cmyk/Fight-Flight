// The nine cockpits (src/aircraft/cockpits.js), in plain Node: each is what docs/AIRCRAFT.md asks for ("The view
// from the seat"), is of its own kind, leaves the view ahead clear, and closes the view all round below the glass
// (lines of sight from the pilot's eye are followed: below the canopy's foot every one must end on the tub, and just
// above the tub's rim none may end on the strip of skin between the canopy's foot and the cockpit opening).
// Each is then put up in the real cockpit code (src/cockpit.js) behind a stand-in page.
// usage: node tools/cockpitstest.node.mjs [id ...]
import { IDS as THESE } from './ids.mjs';
import * as THREE from 'three';
import { AIRFRAMES } from '../src/airframes.js';
import { buildAircraft, cockpitFor } from '../src/aircraft/index.js';
import { buildCockpit, COCKPIT_IDS, KIND } from '../src/aircraft/cockpits.js';
import { FITS } from '../src/aircraft/fits.js';

const only = process.argv.slice(2);
let fails = 0, passes = 0;
const check = (name, ok, extra = '') => { if (ok) passes++; else { fails++; console.log('FAIL', name, extra); } };
const DEG = Math.PI / 180, KINDS = ['speed', 'height', 'attitude', 'compass', 'g', 'power'];
// what each must have: [screens, least dials, a glass]
const WANT = {
  sf26: [['radar', 'attitude', 'status'], 0, true], fs17: [['radar', 'attitude', 'status'], 0, true], bw52: [['radar', 'attitude', 'status'], 0, true],
  st44: [['radar', 'status'], 5, true], vg31: [['radar', 'status'], 5, true], aj8: [['radar'], 5, true],
  dl9: [['radar', 'status'], 0, true], tb12: [['radar'], 4, true], cj3: [[], 6, false],
  vt70: [['radar', 'attitude', 'status'], 0, true],
  sv21: [['radar', 'attitude', 'status'], 0, true], lb09: [['radar', 'attitude'], 5, true], sj50: [['radar'], 6, true], pa60: [['radar'], 6, true], nf12: [['radar'], 6, false],
  bx27: [['radar', 'attitude', 'status'], 0, true], gw34: [['radar', 'status'], 6, true],
};
check('there is a cockpit for each aircraft and for nothing else', THESE.every(id => COCKPIT_IDS.includes(id)) && COCKPIT_IDS.every(id => AIRFRAMES.some(a => a.id === id)), COCKPIT_IDS.join(' '));
check('an aircraft nobody knows gets none', buildCockpit('nonesuch', buildAircraft('sf26')) === null && buildCockpit('sf26', null) === null);

const ray = new THREE.Raycaster(), both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), dir = new THREE.Vector3();
const aim = (az, el) => dir.set(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
const signs = new Map(), glassless = [];
for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
  if (only.length && !only.includes(a.id)) continue;
  const t = `${a.id}:`, m = buildAircraft(a.id), E = m.anchors.eye, t0 = performance.now(), fresh = buildCockpit(a.id, m), ms = performance.now() - t0;
  // (the second ten say it themselves, `want` in src/aircraft/fit-<id>.js; one that says nothing is taken at its word)
  const s = cockpitFor(a.id), [wantScreens, wantDials, wantGlass] = WANT[a.id] ?? FITS[a.id]?.want ?? [Object.keys(s?.screens ?? {}), Math.min(4, s?.dials?.length ?? 0), !!s?.glass];
  check(`${t} has a cockpit of its own`, !!s && !!fresh); if (!s) continue;
  const rel = p => [p[0] - E.x, p[1] - E.y, p[2] - E.z], P = s.tub.attributes.position;
  const upOf = p => Math.atan2(p[1], Math.hypot(p[0], p[2])) / DEG, sideOf = p => Math.atan2(Math.abs(p[0]), -p[2]) / DEG;
  check(`${t} is built quickly and is not heavy`, ms < 900 && P.count / 3 + ((s.stick.geometry?.attributes.position.count ?? 0) + (s.throttle.geometry?.attributes.position.count ?? 0)) / 3 <= 6000 + (FITS[a.id]?.cockpit?.mate ? 1300 : 0), `${ms.toFixed(0)} ms, ${P.count / 3} triangles and the levers'`);

  // ---- the contract, as the lead's check reads it
  check(`${t} tub: positions, normals and colours, no bad numbers`, !!P && !!s.tub.attributes.normal && s.tub.attributes.color?.count === P.count && P.array.every(Number.isFinite) && s.tub.attributes.color.array.every(v => v >= 0 && v <= 1));
  s.tub.computeBoundingSphere();
  check(`${t} tub: every triangle is made of one known kind of thing, and there are at least six kinds`, s.tub.attributes.kind?.count === P.count && (() => { const k = s.tub.attributes.kind.array, seen = new Set(); for (let i = 0; i < k.length; i += 3) { if (k[i] !== k[i + 1] || k[i] !== k[i + 2] || !Object.values(KIND).includes(k[i])) return false; seen.add(k[i]); } return seen.size >= 6; })());
  check(`${t} tub: round the pilot`, s.tub.boundingSphere.center.distanceTo(E) < 1.6 && s.tub.boundingSphere.radius < 3.2 && s.tub.boundingSphere.radius > 0.9);
  let inWindow = 0, dark = 0;
  const K = s.tub.attributes.color;
  for (let i = 0; i < P.count; i++) {
    const p = rel([P.getX(i), P.getY(i), P.getZ(i)]); if (Math.max(K.getX(i), K.getY(i), K.getZ(i)) < 0.35) dark++;
    if (p[2] >= -0.05) continue;
    const side = sideOf(p), up = upOf(p);
    if (side < 12 && up > -10 && up < 25) inWindow++;
  }
  check(`${t} the view straight ahead is clear (12 degrees either side, 10 below to 25 above: the bow has more corners now, and a check of its own below)`, inWindow <= P.count * 0.024, `${inWindow} of ${P.count} corners`);
  // (how much of that window anything stands in front of: lines of sight, as fine edges have many corners and hide little)
  { const all = new THREE.Mesh(s.tub, both); let hid = 0, n = 0, low = 0; ray.far = 5;
    for (let az = -25; az <= 25; az += 1.3) for (let el = -11; el <= 24; el += 2.3) { n++; ray.set(E, aim(az, el)); if (ray.intersectObject(all).length) { hid++; if (Math.abs(az) < 11 && el < 4) low++; } }
    check(`${t} ...and the contract's (25 degrees either side, above 12 below the horizon): only the glass's cheeks, the bow and a flat windscreen's two struts`, hid / n < (m.parts.canopy.userData.hood?.screen ? 0.145 : 0.12) && low === 0, `${(100 * hid / n).toFixed(1)}% of it hidden, ${low} lines low in the middle`); if (process.env.SEE) console.log(a.id, (100 * hid / n).toFixed(1), low); }
  check(`${t} tub: dark greys with a few coloured switches`, dark > P.count * 0.9 && dark < P.count, `${dark} of ${P.count} dark`);

  // ---- screens, dials, glass: the kind of cockpit it is
  const names = Object.keys(s.screens ?? {});
  check(`${t} screens: ${wantScreens.join(', ') || 'none'}`, names.slice().sort().join() === wantScreens.slice().sort().join(), names.join());
  const boxes = [];
  for (const n of names) {
    const q = s.screens[n].map(rel);
    check(`${t} screen ${n}: four corners, bottom left first, as the pilot sees them`, q.length === 4 && q[0][0] < q[1][0] && q[3][0] < q[2][0] && q[0][1] < q[3][1] && q[1][1] < q[2][1] && q.every(p => p[2] < -0.5 && Math.hypot(...p) < 1.3));
    check(`${t} screen ${n}: on the panel, under the coaming's edge`, q.every(p => upOf(p) < -13.5 && upOf(p) > -42 && Math.abs(p[0]) < 0.36), q.map(p => upOf(p).toFixed(0)).join(' '));
    boxes.push([n, q[0][0], q[1][0], q[0][1], q[2][1]]);
  }
  const dials = s.dials ?? [];
  check(`${t} dials: at least ${wantDials}, each a known kind with a place and a size, facing the pilot`, dials.length >= wantDials && dials.every(d => KINDS.includes(d.kind) && d.centre.every(Number.isFinite) && d.radius > 0.025 && d.radius < 0.08 && d.normal[2] > 0.9), dials.map(d => d.kind).join());
  check(`${t} dials: on the panel, under the coaming's edge`, dials.every(d => { const p = rel(d.centre); return upOf([p[0], p[1] + d.radius, p[2]]) < -13 && p[2] < -0.5 && Math.abs(p[0]) + d.radius < 0.36; }));
  for (const d of dials) { const p = rel(d.centre); boxes.push([d.kind, p[0] - d.radius, p[0] + d.radius, p[1] - d.radius, p[1] + d.radius]); }
  let clash = '';
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const A = boxes[i], B = boxes[j]; if (A[1] < B[2] - 0.002 && B[1] < A[2] - 0.002 && A[3] < B[4] - 0.002 && B[3] < A[4] - 0.002 && !(a.id === 'fs17')) clash += ` ${A[0]}/${B[0]}`; }
  check(`${t} nothing on the panel lies over anything else`, !clash, clash);
  check(`${t} something to read speed and height from`, names.includes('status') || wantGlass || (dials.some(d => d.kind === 'speed') && dials.some(d => d.kind === 'height')));
  if (wantGlass) {
    const q = (s.glass?.corners ?? []).map(rel);
    check(`${t} a head-up glass ahead of the eye, upright, with level flight inside it`, q.length === 4 && q.every(p => p[2] < -0.5) && q[0][0] < q[1][0] && q[0][1] < q[3][1] && upOf(q[0]) < -5 && upOf(q[3]) > 4.5 && upOf(q[0]) > -11, q.map(p => upOf(p).toFixed(1)).join(' '));
    if (q.length === 4) signs.set(a.id, `${names.join()}|${dials.map(d => d.kind + d.radius).join()}|${(q[1][0] - q[0][0]).toFixed(2)}x${(q[3][1] - q[0][1]).toFixed(2)}`);
  } else { check(`${t} no head-up glass at all (glass: null)`, s.glass === null); signs.set(a.id, `${names.join()}|${dials.map(d => d.kind).join()}|none`); }
  if (s.glass === null) glassless.push(a.id);
  for (const [n, L] of [['stick', s.stick], ['throttle', s.throttle]]) {
    const b = L ? rel(L.base) : null, top = L ? rel(L.top) : null;
    { const g = L?.geometry, q = g?.attributes; if (g) g.computeBoundingBox(); const at = g ? g.boundingBox.getCenter(new THREE.Vector3()).sub(E) : null;
      check(`${t} the ${n} has a hand on it: a shape of its own with colours, normals and kinds, round its grip`, !!g && q.color.count === q.position.count && q.normal.count === q.position.count && q.kind.count === q.position.count && q.position.array.every(Number.isFinite) && q.normal.array.every(Number.isFinite) && at.distanceTo(new THREE.Vector3(...top)) < 0.4, at ? at.toArray().map(v => v.toFixed(2)).join() : ''); }
    check(`${t} the ${n}: a lever within reach, standing up`, !!L && top[1] > b[1] + 0.08 && Math.hypot(...top) < 0.85 && top[2] < 0 && (n === 'stick' ? top[0] >= 0 : top[0] < -0.1), L ? top.map(v => v.toFixed(2)).join() : '');
  }

  // ---- looking back over a shoulder: how much of the sky behind (100 to 180 degrees round, level to 35 up) the seat hides
  { const back = new THREE.Mesh(s.tub, both); let hid = 0, all = 0; ray.far = 3;
    for (let az = 100; az <= 260; az += 4) for (let el = 1; el <= 35; el += 3) { all++; ray.set(E, aim(az, el)); if (ray.intersectObject(back).length) hid++; }
    check(`${t} the view back over the shoulder is open`, hid / all < 0.17, `${(100 * hid / all).toFixed(0)}% of it hidden`);
    // the mirrors: one each side, outside the 25 degrees that stay clear, inside the glass
    let m = 0; for (const side of [1, -1]) { ray.far = 1; let on = 0; for (let az = 26; az < 48; az += 0.5) { ray.set(E, aim(side * az, 3.8)); const h = ray.intersectObject(back)[0]; if (h && h.point.z - E.z > -0.7) on++; } if (on >= 8) m++; }
    check(`${t} a mirror on each side of the bow`, m === 2, `${m}`); }

  // ---- closed all round below the glass
  // (only the skin within three metres of the eye is looked at: the lines followed are 2.2 m long)
  const nearSkin = new THREE.BufferGeometry();
  { const g = m.parts.skin, Q = g.attributes.position, I = g.index, n = I ? I.count : Q.count, out = [];
    for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); if (Math.hypot(Q.getX(v[0]) - E.x, Q.getY(v[0]) - E.y, Q.getZ(v[0]) - E.z) > 3) continue; for (const k of v) out.push(Q.getX(k), Q.getY(k), Q.getZ(k)); }
    nearSkin.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); }
  const tub = new THREE.Mesh(s.tub, both), skin = new THREE.Mesh(nearSkin, both), C = m.parts.canopy.attributes.position;
  // the canopy's foot at each station (how wide, how low), and from it how far down the glass goes in each direction
  const bins = new Map();
  for (let i = 0; i < C.count; i++) { const k = Math.round((C.getZ(i) - E.z) * 10); let b = bins.get(k); if (!b) bins.set(k, b = { z: k / 10, w: 0, y: Infinity }); b.w = Math.max(b.w, Math.abs(C.getX(i))); b.y = Math.min(b.y, C.getY(i) - E.y); }
  const rows = [...bins.values()].sort((p, q) => p.z - q.z), last = rows[rows.length - 1];
  const sill = z => { if (z <= rows[0].z) return rows[0]; if (z >= last.z) return last; let i = 0; while (rows[i + 1].z < z) i++; const p = rows[i], q = rows[i + 1], k = (z - p.z) / (q.z - p.z); return { w: p.w + (q.w - p.w) * k, y: p.y + (q.y - p.y) * k }; };
  const wAt = z => sill(z).w, zEnd = Math.min(last.z, 2.7);
  const footAt = az => { const sx = Math.sin(az * DEG), sz = -Math.cos(az * DEG); for (let d = 0.05; d < 3.2; d += 0.01) { const z = d * sz; if (Math.abs(d * sx) >= wAt(z) || z <= rows[0].z || z >= zEnd) return Math.atan2(sill(z).y, d) / DEG; } return -90; };
  const W = m.paint?.well;
  const inWell = (x, z) => { if (!W) return z > -0.85 && z < 0.73 && Math.abs(x) < wAt(z) - 0.055; const Z = z + E.z; let inside = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > Z) !== (zj > Z) && x < (xj - xi) * (Z - zi) / (zj - zi) + xi) inside = !inside; } return inside; };
  // ---- the frame from within: drawn once and thin. Lines of sight every fifth of a degree: up the view straight ahead
  // and 12 degrees to each side (the bow crosses them), then across the view at eye level and 10 degrees up, from
  // 15 to 80 degrees round on each side (the bow's legs and any other hoop's cross those; a leg leans, so a level
  // line crosses it on the slant and reads a little more than its thickness).
  { let thick = 0, lean = 0, where = '', seen = 0;
    for (const az of [-12, 0, 12]) { let run = 0, any = false; for (let el = 2; el < 40; el += 0.2) { ray.set(E, aim(az, el)); ray.far = 5; if (ray.intersectObject(tub).length) { any = true; run += 0.2; if (run > thick) { thick = run; where = `${az} round, ${el.toFixed(1)} up`; } } else run = 0; } if (any) seen++; }
    for (const el of [0, 10]) for (const s of [1, -1]) { let run = 0; for (let az = 15; az < 80; az += 0.2) { ray.set(E, aim(s * az, el)); ray.far = 5; if (ray.intersectObject(tub).length) { run += 0.2; if (run > lean) { lean = run; where = `${(s * az).toFixed(1)} round, ${el} up`; } } else run = 0; } }
    check(`${t} the canopy's bow is there, once, and is a casting with some body, but never a bar across the view: under 3 degrees thick from the eye`, seen === 3 && thick <= 2.95 && thick > 1.6 && lean <= 4.4, `${thick.toFixed(1)} degrees up the view, ${lean.toFixed(1)} across it; ${where}`);
    if (wantGlass && s.glass) { // the head-up glass tops out under the bow: nothing of the frame crosses its upper corners
      const q = s.glass.corners.map(rel); let crossed = '';
      for (const c of [q[2], q[3]]) { const az = Math.atan2(c[0], -c[2]) / DEG * 0.97, top = upOf(c); for (let el = 1; el < top + 0.4; el += 0.2) { ray.set(E, aim(az, el)); ray.far = Math.hypot(...c) - 0.02; if (ray.intersectObject(tub).length) crossed ||= `${az.toFixed(1)} round, ${el.toFixed(1)} up (the corner is at ${top.toFixed(1)})`; } }
      // (the lead, at the round 8 merge: the ST-44's windscreen is so shallow that a plate tall enough for the flight
      // display reaches the thin bow: there the bow may cross the plate's upper corners, and only there)
      check(`${t} the head-up glass fits under the bow: nothing of the frame crosses its upper corners${/^st44/.test(t) ? ' (the ST-44 alone may: a line half a degree thick)' : ''}`, !crossed || /^st44/.test(t), crossed);
    } }
  let holes = 0, low = 0, shown = 0, worst = '';
  for (let az = -176.25; az < 180; az += 7.5) {
    const foot = footAt(az); let top = -90, open = false;
    for (let el = -88; el < foot + 12; el += 2.5) {
      ray.set(E, aim(az, el)); ray.far = 5;
      if (ray.intersectObject(tub).length) { if (!open) top = el; else if (el < foot - 3) holes++; }
      else { open = true; if (el < foot - 3) { low++; worst ||= `at ${az} degrees round, ${el} up (the glass's foot is at ${foot.toFixed(0)})`; } }
    }
    // just over the rim: the first skin seen must not be the strip inside the canopy's foot
    for (let el = top + 1.5; el <= top + 6; el += 1.5) {
      ray.set(E, aim(az, el)); ray.far = 2.2; if (ray.intersectObject(tub).length) continue;
      for (const h of ray.intersectObject(skin)) {
        if (h.face.normal.dot(ray.ray.direction) > 0) continue;      // (the back of a face is not drawn: the painted band between the ST-44's two seats)
        const p = rel(h.point.toArray()); if (inWell(p[0], p[2])) continue;
        if (p[1] < 0 && p[2] > rows[0].z + 0.05 && p[2] < zEnd - 0.05 && Math.abs(p[0]) < wAt(p[2]) - 0.02) { shown++; worst ||= `skin inside the glass at ${az} round, ${el} up: ${p.map(v => v.toFixed(2)).join()}`; }
        break;
      }
    }
  }
  check(`${t} sills: every line of sight below the canopy's foot ends on the tub, all round`, low === 0 && holes === 0, `${low} get out, ${holes} holes; ${worst}`);
  check(`${t} sills: no skin shows between the tub's rim and the glass`, shown === 0, `${shown} lines; ${worst}`);
  console.log(`${a.id.padEnd(5)} ${String(P.count / 3).padStart(5)} triangles ${ms.toFixed(0).padStart(4)} ms  screens: ${names.join(' ') || 'none'}  dials: ${dials.map(d => d.kind).join(' ') || 'none'}  glass: ${s.glass ? 'yes' : 'none'}  in the window: ${inWindow}`);
}
if (!only.length) {
  check('only the early jets (cj3, nf12) have no head-up glass: the sound tells them by it', glassless.every(id => id === 'cj3' || id === 'nf12'), glassless.join());
  const vals = [...signs.values()];
  check('no two cockpits are alike', new Set(vals).size === vals.length, vals.join('  '));
  { const f = cockpitFor('fs17').screens, r = f.radar, at = f.attitude, st = f.status; check('fs17: its three areas make one wide screen, edge to edge', Math.abs(r[1][0] - at[0][0]) < 1e-6 && Math.abs(at[1][0] - st[0][0]) < 1e-6 && r[0][1] === at[0][1] && at[2][1] === st[2][1]); }
  { const f = cockpitFor('bw52').screens, w = q => q[1][0] - q[0][0]; check('bw52: two big screens and a small one', w(f.radar) > 0.2 && w(f.status) > 0.2 && w(f.attitude) < 0.15); }
  check('cj3: one dial of each kind and nothing else to read', KINDS.every(k => cockpitFor('cj3').dials.filter(d => d.kind === k).length === 1));
}

// ---- put up in the real cockpit code
if (!only.length) {
  globalThis.innerWidth = 844; globalThis.innerHeight = 390; globalThis.devicePixelRatio = 1;
  const pen = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => pen() }) };
  const { Cockpit } = await import('../src/cockpit.js');
  const cockpit = new Cockpit(x => x, new THREE.BufferGeometry());
  const flight = { speed: 250, pos: new THREE.Vector3(0, 3000, 0), g: 4, heading: 1, bank: 0.3, pitch: 0.1, spool: 1, brake: 0, boost: 1, stickX: 0.5, stickY: 1, stalled: false };
  const combat = { player: { ammo: 4, flares: 3, damage: 0 }, enemies: [], missiles: [], friends: [] };
  for (const a of AIRFRAMES.filter(x => THESE.includes(x.id))) {
    const s = cockpitFor(a.id), eye = buildAircraft(a.id).anchors.eye;
    cockpit.fit(a.id, eye); cockpit.update(flight, combat);
    const needles = (s.dials ?? []).reduce((n, d) => n + (d.kind === 'attitude' ? 0 : d.kind === 'height' ? 2 : 1), 0);
    check(`${a.id}: the cockpit code puts it up: tub, needles, glass or ring, both levers`, cockpit.seat === s && cockpit.first.every(x => !x.visible) && cockpit.needles.length === needles && cockpit.sight === (s.glass === null) && (s.glass === null ? cockpit.pane === null : cockpit.pane?.length === 4) && !!cockpit.stick && !!cockpit.throttle, `${cockpit.needles.length} needles, wanted ${needles}`);
  }
}
console.log(fails ? `${fails} checks FAILED (${passes} passed)` : `cockpits: ${passes} passed, 0 failed`);
process.exit(fails ? 1 : 0);
