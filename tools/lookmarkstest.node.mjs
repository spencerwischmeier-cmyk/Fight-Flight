// The marks (src/paint-marks.js): every aircraft its own, inside its outlines, and lettering on a round flank as if on a flat wall. No browser.
import { buildAircraft } from '../src/aircraft/index.js';
import { DRESS, dressOf, sidePlan, fits, touchy, drawFlank, drawNumber, finTouch, tipTouch } from '../src/paint-marks.js';
import { stripFor } from '../src/jet-tally.js';
import { SkinGlow, LAMPS } from '../src/skin-glow.js';
import * as THREE from 'three';
let good = 0, bad = 0; const check = (what, ok, more = '') => { ok ? good++ : (bad++, console.log('FAIL', what, more)); };
// a canvas that writes down the transform each piece of lettering is drawn with, and whether save and restore match
const canvas = () => { let m = [1, 0, 0, 1, 0, 0]; const st = [], texts = [], mul = (n) => { m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; };
  return { texts, get deep() { return st.length; }, save() { st.push(m); }, restore() { m = st.pop(); }, transform(...a) { mul(a); }, translate(x, y) { mul([1, 0, 0, 1, x, y]); }, scale(x, y) { mul([x, 0, 0, y, 0, 0]); }, fillText(t) { texts.push({ t, m }); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, rect() {}, clip() {}, fill() {}, stroke() {}, fillRect(...a) { if (!a.every(Number.isFinite)) bad++; } }; };
const ids = 'sf26 vg31 bw52 st44 cj3 aj8 fs17 dl9 tb12 vt70 lb09 nf12 cd33 gw34 bx27 pa60 sj50 sv21 qm88 hd90'.split(' '), looks = new Set(); let numbered = 0;
for (const id of ids) {
  const m = buildAircraft(id), P = m.paint, d = dressOf(P), k = P.k ?? 1; check(`${id} has a hand of its own`, d === DRESS[P.serial.slice(0, 2)]); looks.add(JSON.stringify([d.num, d.cut, d.wings, d.fin, d.tip]));
  const s = sidePlan(m); if (s) numbered++; check(`${id}: a number on its flank only where it is meant to have one`, !s || d.nose > 0, id);
  if (s) {
    check(`${id}: it stands on steep skin, clear of the nose cone`, s.size > 0.15 && s.size <= s.room && s.z - s.d > (P.radome === false || P.radome === undefined ? P.NOSE_Z : P.radome) * k, JSON.stringify([s.size, s.room]));
    // each slice's letters, carried back to the skin, are as tall as they are meant to be: squeezed on the sheet by what the skin stretches
    const g = canvas(); drawFlank(g, s, '07', 'solid', '#fff'); check(`${id}: two sides, balanced`, g.deep === 0 && g.texts.length >= 8 && g.texts.length % 2 === 0, g.texts.length);
    for (const { m: t } of g.texts) { const run = Math.abs(t[1]) * 100, tall = Math.abs(t[2]) * 100; check(`${id}: never wider on the sheet than it is on the skin`, Math.abs(run - s.size) < 1e-6 && tall <= s.size * 1.001 && tall > 0, JSON.stringify([run, tall, s.size])); check(`${id}: reads the right way round`, t[0] * t[3] - t[1] * t[2] > 0); }
  }
  // (the kill marks stand along the left under the glass: jet-tally.js)
  if (s) { const g = stripFor(m)?.geo.attributes.position; let hit = 0; if (g) for (let i = 0; i < g.count; i++) if (Math.abs(g.getZ(i) * k - s.z) < s.size * 0.5) hit++; check(`${id}: the number keeps clear of the kill marks`, hit === 0, hit); }
  if (P.TAIL && d.fin) { const g = canvas(); finTouch(g, d.fin, P.TAIL, P.tailFull ?? P.TAIL, false); check(`${id}: the fin's touch leaves the canvas as it was`, g.deep === 0); }
  if (d.tip) { const g = canvas(); tipTouch(g, d.tip, P.WING, P.wingFull ?? P.WING); check(`${id}: so do the wingtips'`, g.deep === 0); }
  // the lamps
  const G = new SkinGlow(); G.fit(m.anchors, m.parts.lights); check(`${id}: its lamps light the skin beside them`, G.spots.length >= 3 && G.spots.length <= LAMPS && G.spots.every(q => Number.isFinite(q.p.x + q.p.y + q.p.z + q.k)), G.spots.length);
  const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 3, 20); cam.updateMatrixWorld(); const body = new THREE.Group(); G.show(cam, body, null, 0, 0); check(`${id}: none of it by day`, G.on.value === 0);
  G.show(cam, body, null, 1, 0.3); const a = G.at.value[0], q = G.spots[0].p; check(`${id}: and in the camera's place by night`, Math.abs(a.z - (q.z - 20)) < 1e-5 && Math.abs(a.y - (q.y - 3)) < 1e-5 && a.w > 0);
}
check('every one has a number on its flank (round 18)', numbered === ids.length, numbered);
{ const { stripFor } = await import('../src/jet-tally.js'); for (const id of ids) { const m = buildAircraft(id), s = sidePlan(m), t = stripFor(m); if (!t) continue; t.geo.computeBoundingBox(); const b = t.geo.boundingBox, k = m.paint.k ?? 1; check(`${id}: the kill marks keep clear of it`, b.max.z <= (s.z - s.d) / k + 0.01 || b.min.z >= (s.z + s.d) / k - 0.01, `${b.min.z.toFixed(2)} to ${b.max.z.toFixed(2)}, number ${s.z.toFixed(2)}`); check(`${id}: and still have a row`, t.long > 1.2, t.long); } }
check('no two of the twenty wear their marks alike', looks.size === ids.length, looks.size);
check('a pilot\'s own design and the striped schemes get no touches', touchy({ plain: true }) && !touchy({ code: 'x' }) && !touchy({ pattern: {} }) && !touchy({ number: '12' }));
const sq = [[0, 0], [1, 0], [1, 1], [0, 1]]; check('a number too large for its fin is made smaller', fits(sq, 0.5, 0.5, 2, 1, 0.8, 0.2) < 1 && fits(sq, 0.5, 0.5, 0.4, 1, 0.8) === 0.4 && fits(sq, 3, 3, 0.4, 1, 1) === 0.4);
{ const g = canvas(); for (const c of ['solid', 'slant', 'stencil', 'shade', 'thin']) drawNumber(g, '07', 1, 2, 0.7, c, '#fff', true, true); check('every cut of number', g.deep === 0 && g.texts.length === 6); }
console.log(`look marks: ${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
