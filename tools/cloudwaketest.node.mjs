// What an aircraft pulls out of a cloud (src/cloud-wake.js), checked without a browser. usage: node tools/cloudwaketest.node.mjs
import * as THREE from 'three';
import { game } from '../src/game.js';
import { CloudWake, shedding, MOST, LIFE, PAST } from '../src/cloud-wake.js';
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name); };
{ const s = {}; const a = shedding(s, 0, 1), b = shedding(s, 0.5, 2), c = shedding(s, 0, 2.1), d = shedding(s, 0, 2.6), e = shedding(s, 0, 3.2);
  check('nothing in clear air, nothing inside; coming out it sheds, less and less, for a second', a === 0 && b === 0 && c > 0.9 && d > 0.3 && d < c && e === 0);
  shedding(s, 0.5, 9); shedding(s, 0, 9.1); check('a new flight starts clean', shedding(s, 0, 1) === 0); }
// a cloud 400 m deep across the way, flown through at 250 m/s with the burner lit, and another aircraft beside
const u = value => ({ value }), scene = new THREE.Scene(), world = { cloudAt: (x, y, z) => (z < -500 && z > -900 ? 0.8 : 0), cloudPass: { u: { uSunE: u(new THREE.Vector3(1, 1, 1)), uAmbTop: u(new THREE.Vector3(1, 1, 1)) } } };
const W = new CloudWake(scene, { uCloudTex: u(null), uCloudDist: u(null), uVeilRes: u(new THREE.Vector2()), uNoise: u(null) }, world);
let glows = 0; for (let i = 0; i < W.go.count; i++) if (W.go.getW(i) < 0) glows++;      // (it was laid on itself a hundred times: a white disc over him in every cloud)
const pos = new THREE.Vector3(0, 2000, 0), forward = new THREE.Vector3(0, 0, -1), foe = { alive: true, pos: new THREE.Vector3(300, 2000, -100), fwd: forward, speed: 250 };
Object.assign(game, { started: true, flight: { pos, forward, speed: 250, spool: 1 }, combat: { player: {}, enemies: [foe], friends: [] } });
let t = 5, most = 0, glow = 0, before = 0, frames = 0, went = false; const live = () => { let n = 0; for (let i = 0; i < MOST; i++) if (t - W.at.getW(i) < LIFE && t >= W.at.getW(i)) n++; return n; };
for (; frames < 60 * 9; frames++) { t += 1 / 60; pos.z -= 250 / 60; foe.pos.z -= 250 / 60; W.update(pos, t); if (pos.z > -900) { if (pos.z > -325) before = Math.max(before, +W.mesh.visible); glow = Math.max(glow, W.glow.value.w); } most = Math.max(most, live()); if (pos.z < -1000 && W.mesh.visible) went = true; }
check(`one glow and no more of them; unseen until the cloud is within reach; the burner lights the mist inside it (${glow.toFixed(2)}); shreds after it (${most} at once, of ${MOST} there may be)`, glows === 1 && before === 0 && glow > 0.2 && glow <= 0.5 && went && most > 15 && most <= MOST);
check('and nothing is drawn once they are gone', !W.mesh.visible && W.glow.value.w === 0);
const mine = [...Array(MOST).keys()].filter(i => W.at.getW(i) > 0), side = mine.filter(i => W.at.getX(i) > 200).length; check(`some of them are the other aircraft's (${side} of ${mine.length})`, side > 5 && side < mine.length);
// the wisps that stream past: they stand still, in the cloud, ahead of the eye when they are born; none after a cut or while the eye stands
{ const wisps = () => [...Array(PAST).keys()].map(i => MOST + 1 + i).filter(i => W.at.getW(i) > 0), born = wisps(); let inside = born.length > 10;
  for (const i of born) inside &&= W.at.getZ(i) < -500 && W.at.getZ(i) > -900 && W.go.getW(i) >= 2 && W.go.getW(i) < 3 && W.go.getX(i) <= 1 && W.go.getY(i) > 0.5 && W.go.getY(i) < 1.5;
  check(`wisps stream past inside it (${born.length} in all, at most ${PAST} at once), every one born in the cloud`, inside);
  const last = W.streamed; pos.set(0, 2000, -700); W.update(pos, t += 1 / 60); for (let i = 0; i < 30; i++) W.update(pos, t += 1 / 60); check('none for an eye put somewhere else, or standing in it', W.streamed === last); }
console.log(bad ? `${bad} checks FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
