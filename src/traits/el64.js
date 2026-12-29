// EL-64 Corposant, DISCHARGE: cloud, speed and the hits it takes charge it; pressed, lightning jumps from foe to foe, weaker with each jump, and whoever small it strikes tumbles.
import * as THREE from 'three';
import { blow, ray, Tumble, farFrom } from './kit.js';
// (first and next: how far it jumps to the first and from one to the next, m; most: how many; hit: what the first takes; less: each after it so much of the one before)
export const numbers = { tip: 'Lightning: it jumps foe to foe', lasts: 0, back: 40, first: 1300, next: 800, most: 5, hit: 150, less: 0.8, easy: { back: 32, most: 7, first: 1600 }, hard: { back: 50, most: 4, hit: 125 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
export default T => {
  let tumble = null, t = -1, n = 0, seed = 0, wet = 0; const node = Array.from({ length: 9 }, () => new THREE.Vector3()), struck = [], HOOD = [[0, 0.3, -4], [1.7, 0.2, -3], [-1.7, 0.2, -3], [1.2, 0.4, -1.4], [-1.2, 0.4, -1.4]];
  const pick = (from, reach) => { let best = null, least = reach; const c = T.C.target; for (const e of T.C.enemies) { if (!e.alive || e.truce || struck.includes(e)) continue; const d = farFrom(T.C, e, from) - (!struck.length && e === c ? 700 : 0); if (!struck.length && _c.subVectors(e.pos, from).dot(T.f.forward) < 0) continue; if (d < least) { least = d; best = e; } } return best; };
  return {
    begin() { tumble ??= new Tumble(T.C); tumble.clear(); t = -1; T.warm('thunderNear', 'lampStrike', 'strikeNear'); }, end() { tumble?.clear(); t = -1; T.pose(0); },
    struck(damage) { if (damage < 100) T.gain(0.3); },
    press() {
      struck.length = 0; T.at(T.places(HOOD)[0], node[0]); let from = node[0], hit = T.num('hit', 150), e = pick(from, T.num('first', 1300)); if (!e) { T.said('Nobody close enough ahead'); return false; } n = 1;
      while (e && n <= T.num('most', 5)) { struck.push(e); node[n].copy(e.pos); T.C._spawn('flash', e.pos, 0, 0, 0, 0.09, 6, 18); T.C._spawn('glare', e.pos, 0, 0, 0, 0.2, 22, 34); if (tumble.add(e, 1.6)) { /* he tumbles, if he is still there */ } blow(T.C, e, hit, 'beam', 0.35); hit *= T.num('less', 0.8); from = node[n++]; e = pick(from, T.num('next', 800)); }
      t = 0; seed = Math.random() * 99; T.pose(1); T.play('thunderNear', { gain: 1, dry: true }); T.play('strikeNear', { gain: 1, rate: 1.4, dry: true }); T.play('lampStrike', { gain: 0.8 }); T.jolt(1, 300); T.game.rig?.knock?.(0.03); T.said(struck.length > 1 ? `${struck.length} struck` : 'Struck', 'good'); T.C.emit('bolt', struck.length);
    },
    shift(v) { for (const p of node) p.add(v); },
    tick(dt) { tumble.tick(dt); if (t >= 0 && (t += dt) > 0.55) { t = -1; T.pose(0); } wet = T.C.inCloud?.(T.P.pos) ? 1 : 0; if (T.full < 1) T.gain(dt / T.back * (wet * 4 + (T.f.speed > 380 ? 1 : 0))); },
    glow(S, cam, now) {
      const f = Math.floor(now * 22), r = i => { const s = Math.sin((i + 1) * 91.7 + f * 13.3 + seed) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
      if (t >= 0) { const k = Math.pow(1 - t / 0.55, 1.4) * (0.6 + 0.4 * Math.abs(r(5))); for (let i = 1; i < n; i++) { const e = struck[i - 1]; if (e?.alive) node[i].copy(e.pos); if (i === 1) T.at(T.places(HOOD)[0], node[0]); const A = node[i - 1], B = node[i], L = A.distanceTo(B), J = 7; _a.copy(A); for (let j = 1; j <= J; j++) { _b.copy(A).lerp(B, j / J); if (j < J) { _b.x += r(i * 31 + j) * L * 0.055; _b.y += r(i * 37 + j * 3) * L * 0.055; _b.z += r(i * 41 + j * 5) * L * 0.055; } ray(S, _a, _b, 0.3, 14 * k, 20 * k, 36 * k, 1); _a.copy(_b); } S.add(B, 5, 3 * k, 4.4 * k, 8 * k, 0, 0, 0); } }
      const q = T.full * (0.35 + 0.65 * Math.max(0, r(9))) * (T.full >= 1 ? 1 : 0.5); if (q > 0.1) for (let i = 0; i < 2; i++) { const L = T.places(HOOD), p = L[Math.floor(Math.abs(r(20 + i)) * (L.length - 0.01))]; if (Math.abs(r(30 + i)) > 0.72) { T.at(p, _a); S.add(_a, 0.16, 5 * q, 8 * q, 15 * q, 0, 0, 0); _c.set(r(40 + i), r(50 + i), r(60 + i)).multiplyScalar(0.7); S.streak(_c.x, _c.y, _c.z); } }          // (little fires that run over its hood as it fills)
    },
    get struck_() { return struck; },
  };
};
