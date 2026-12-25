// What an aircraft pulls out of a cloud (src/cloud-wake.js), checked without a browser. usage: node tools/cloudwaketest.node.mjs
import * as THREE from 'three';
import { game } from '../src/game.js';
import { CloudWake, shedding, MOST, LIFE } from '../src/cloud-wake.js';
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };
{ const s = {}; const a = shedding(s, 0, 1), b = shedding(s, 0.5, 2), c = shedding(s, 0, 2.1), d = shedding(s, 0, 2.6), e = shedding(s, 0, 3.2);
  check('nothing in clear air, nothing inside; coming out it sheds, less and less, for a second', a === 0 && b === 0 && c > 0.9 && d > 0.3 && d < c && e === 0);
  shedding(s, 0.5, 9); shedding(s, 0, 9.1); check('a new flight starts clean', shedding(s, 0, 1) === 0); }
// a cloud 400 m deep across the way, flown through at 250 m/s with the burner lit, and another aircraft beside
const u = value => ({ value }), scene = new THREE.Scene(), world = { cloudAt: (x, y, z) => (z < -500 && z > -900 ? 0.8 : 0), cloudPass: { u: { uSunE: u(new THREE.Vector3(1, 1, 1)), uAmbTop: u(new THREE.Vector3(1, 1, 1)) } } };
const W = new CloudWake(scene, { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2()), uNoise: u(null) }, world);
const pos = new THREE.Vector3(0, 2000, 0), forward = new THREE.Vector3(0, 0, -1), foe = { alive: true, pos: new THREE.Vector3(300, 2000, -100), fwd: forward, speed: 250 };
Object.assign(game, { started: true, flight: { pos, forward, speed: 250, spool: 1 }, combat: { player: {}, enemies: [foe], friends: [] } });
let t = 5, most = 0, glow = 0, before = 0, frames = 0, went = false; const live = () => { let n = 0; for (let i = 0; i < MOST; i++) if (t - W.at.getW(i) < LIFE && t >= W.at.getW(i)) n++; return n; };
for (; frames < 60 * 9; frames++) { t += 1 / 60; pos.z -= 250 / 60; foe.pos.z -= 250 / 60; W.update(pos, t); if (pos.z > -900) { if (pos.z > -480) before = Math.max(before, +W.mesh.visible); glow = Math.max(glow, W.glow.value.w); } most = Math.max(most, live()); if (pos.z < -1000 && W.mesh.visible) went = true; }
check(`unseen before the cloud; the burner lights the mist inside it (${glow.toFixed(2)}); shreds after it (${most} at once, of ${MOST} there may be)`, before === 0 && glow > 0.5 && went && most > 15 && most <= MOST);
check('and nothing is drawn once they are gone', !W.mesh.visible && W.glow.value.w === 0);
const mine = [...Array(MOST).keys()].filter(i => W.at.getW(i) > 0), side = mine.filter(i => W.at.getX(i) > 200).length; check(`some of them are the other aircraft's (${side} of ${mine.length})`, side > 5 && side < mine.length);
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
