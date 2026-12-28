// The picture's grade (src/grade.js) and the last pass that uses it (src/post.js), without a browser: every sky has a grade with
// sensible numbers, the shader is handed everything it asks for, and the grade follows the sky and the seat.
import * as THREE from 'three';
import { SKY_NAMES } from '../src/sky.js';
import { GRADES, gradeFor, overSnow, overGround } from '../src/grade.js';
import { FINAL_FRAG, FINAL_VERT, BLOOM_DOWN_FRAG, BLOOM_UP_FRAG, BLOOM_UP_VERT } from '../src/shaders.js';
import { Post } from '../src/post.js';
let failed = 0; const check = (what, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${extra ? ' (' + extra + ')' : ''}`); };
for (const k of [...SKY_NAMES, 'studio', 'hall']) {
  const g = GRADES[k];
  check(`${k}: has a grade in sensible bounds`, !!g && g.exposure > 0.3 && g.exposure < 1.0 && g.black >= 0 && g.black < 0.10 && g.power > 0.7 && g.power < 1.3 && g.s.every(v => v >= 0 && v <= 1.2)
    && g.from[1] > g.from[0] && g.grain >= 0.01 && g.grain <= 0.03 && g.shade.concat(g.light).every(v => v > 0.85 && v < 1.2) && g.day.every(v => v > 0.3 && v <= 1.1) && g.others > 0.3 && g.others <= 1);
  const seat = gradeFor(k, true); check(`${k}: the cockpit's shade is left open`, seat.black <= 0.01 && seat.s[0] < g.s[0] && gradeFor(k, true) === seat);
  // the curve must never turn back on itself: more light is never darker
  const S = x => x + (g.s[0] + (g.s[1] - g.s[0]) * x) * x * (1 - x) * (2 * x - 1); let up = true; for (let i = 1; i <= 200; i++) if (S(i / 200) < S((i - 1) / 200) - 1e-9) up = false;
  check(`${k}: brighter stays brighter`, up);
}
for (const k of SKY_NAMES) {      // over the cold north: a part of the way by nearness, in steps nobody sees, and never a curve that turns back
  const g = GRADES[k], one = overSnow(g, 1); let most = 0; for (let i = 1; i <= 50; i++) most = Math.max(most, Math.abs(overSnow(g, i / 50).exposure / overSnow(g, (i - 1) / 50).exposure - 1));
  const S = x => x + (one.s[0] + (one.s[1] - one.s[0]) * x) * x * (1 - x) * (2 * x - 1); let up = true; for (let i = 1; i <= 200; i++) if (S(i / 200) < S((i - 1) / 200) - 1e-9) up = false;
  check(`${k}: over snow no jump, and brighter stays brighter`, most < 0.005 && up && overSnow(g, 0) === g && overSnow(g, 0.5) === overSnow(g, 0.503));
}
check('an unknown sky gets a grade', gradeFor('nothing') === GRADES.dusk);
const target = []; const renderer = { extensions: { has: () => false }, setRenderTarget: t => target.push(t), render() {}, autoClear: false, getContext: () => ({}), clear() {} };
const post = new Post(renderer, { exposure: 0.5, tone: 0, bloom: 0.075, grain: 0.028 });
const asks = src => [...src.matchAll(/uniform\s+\w+\s+([^;]+);/g)].flatMap(m => m[1].split(',').map(v => v.trim()));
for (const [name, pass, src] of [['last pass', post.final, FINAL_VERT + FINAL_FRAG], ['glow down', post.down, BLOOM_DOWN_FRAG], ['glow up', post.up, BLOOM_UP_VERT + BLOOM_UP_FRAG]]) { const missing = asks(src).filter(u => !pass.u[u]); check(`${name}: is handed all it asks for`, !missing.length, missing.join(' ')); }
for (const k of ['dusk', 'dawn']) { const g = GRADES[k], o = overGround(g, 1); check(`${k} on the ground: opened up, no hole in the shade, and the shade bluer`, o.exposure > g.exposure * 1.04 && o.exposure < 1.05 && o.black < g.black * 1.15 && o.black < 0.08 && o.shade[2] > g.shade[2] && o.shade[2] < 1.25 && overGround(g, 1) === o && overGround(g, 0) === g); }
post.look('noon'); const u = post.final.u; check('the grade follows the sky', u.uExposure.value === GRADES.noon.exposure && u.uCurve.value.x === GRADES.noon.black && post.down.u.uFrom.value.x === GRADES.noon.from[0]);
post.look('noon', true); check('...and the seat', u.uCurve.value.x === gradeFor('noon', true).black);
check('a number in the page address wins', new Post(renderer, { exposure: 0.7, bloom: 0.075, grain: 0.028 }).final.u.uExposure.value === 0.7);
post.resize(844, 390); post.render({ texture: new THREE.Texture() }, 1); /* (the first makes the tone table as well: src/tone-table.js) */ target.length = 0; post.render({ texture: new THREE.Texture() }, 1);
check('ten passes of glow and one last one', new Set(target.filter(t => t)).size === 10, String(new Set(target.filter(t => t)).size));
check('no picture is drawn into while it is read', post.final.u.uBloom.value === post.upRT[1].texture);
{ // the sun in the lens: where the camera has it, only while it is in the picture, and not the moon
  const cam = new THREE.PerspectiveCamera(60, 2, 0.1, 1000); cam.lookAt(0, 0, -1); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const G = post.final.u.uSunGlare.value, at = post.final.u.uSun.value;
  const dir = new THREE.Vector3(0.3, 0.2, -1).normalize(), p = dir.clone().multiplyScalar(500).project(cam);
  post.sunAt(cam, dir, [18, 16, 13], 380); check('the sun in the lens stands where the sun does', Math.abs(at.x - (p.x * 0.5 + 0.5)) < 1e-4 && Math.abs(at.y - (p.y * 0.5 + 0.5)) < 1e-4 && G.x > 0 && G.w > 1000, `${at.x.toFixed(3)} ${at.y.toFixed(3)}`);
  const noon = G.x; post.sunAt(cam, dir, [8, 3, 0.6], 380); check('...as strong at dusk as at noon, and redder', G.x / noon > 0.6 && G.x / noon < 2.2 && G.z / G.x < 0.5, (G.x / noon).toFixed(2));
  let none = true; for (const [d, disc] of [[new THREE.Vector3(0, 0, 1), 380], [new THREE.Vector3(5, 0, -1).normalize(), 380], [dir, 14], [dir, 0]]) { post.sunAt(cam, d, [18, 16, 13], disc); none = none && G.w === 0 && G.x === 0; }
  check('...and there is none behind the camera, off the picture, by the moon or under cloud', none); }
post.resize(667, 375); check('resizing gives the old pictures back and makes new ones', post.downRT.length === 6 && post.upRT.filter(Boolean).length === 4);
console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
