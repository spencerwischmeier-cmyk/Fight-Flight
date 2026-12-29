// TD-28 Thistledown, LET GO: its two wingtips are small aircraft. They fly off, keep level with him, go for whatever he has chosen (or whoever is nearest) with a small gun each, come back and click in.
import * as THREE from 'three';
import { clamp, nearest, flock, Plates, UP } from './kit.js';
// (reach: how far from him they go for anyone, m; hit: what a round of theirs takes off; every: s between two)
export const numbers = { lasts: 25, back: 16, reach: 2600, hit: 4.4, every: 0.12, easy: { hit: 6, back: 12 }, hard: { hit: 3.6, back: 20 } };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const GRAPHITE = [0.045, 0.047, 0.052], EDGE = [0.09, 0.09, 0.1], CORAL = [0.62, 0.17, 0.1], DARK = [0.01, 0.01, 0.011];
// a dart three metres long: until its aircraft brings its own tips (drives with `gone`)
function dart() {
  const P = new Plates(); P.body([[-1.7, 0.02, DARK], [-1.1, 0.15, GRAPHITE], [-0.2, 0.23, GRAPHITE], [0.8, 0.2, EDGE], [1.3, 0.14, DARK], [1.32, 0.02, DARK]], 8, 0.8);
  for (const s of [1, -1]) P.both([0.15 * s, 0, -0.5], [1.25 * s, -0.04, 0.75], [1.25 * s, -0.04, 1.05], [0.15 * s, 0, 0.8], GRAPHITE).both([1.22 * s, -0.035, 0.72], [1.28 * s, -0.04, 0.76], [1.28 * s, -0.04, 1.05], [1.22 * s, -0.035, 1.05], CORAL);
  for (const s of [1, -1]) P.both([0, 0.12 * s, 0.5], [0, 0.62 * s, 1.1], [0, 0.62 * s, 1.35], [0, 0.12 * s, 1.15], EDGE); return P.geometry();
}
export default T => {
  let mesh = null, out = false, home = 0, told = 0; const pair = [1, -1].map(side => ({ side, up: false, pos: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), vel: new THREE.Vector3(), quat: new THREE.Quaternion(), right: new THREE.Vector3(1, 0, 0), bank: 0, speed: 0, gunT: 0, age: 0, away: 0, wide: 0, burn: 0, foe: null, x: 0, y: 0, on: false }));
  const seat = s => { const l = T.places(null), w = T.size.span / 2; return l?.[s.side > 0 ? 0 : 1] ?? [s.side * w * 0.86, 0, 2.2]; };
  function put(s) { T.at(seat(s), s.pos); s.fwd.copy(T.f.forward); s.quat.copy(T.f.quat); s.speed = T.f.speed; s.vel.copy(s.fwd).multiplyScalar(s.speed); s.bank = T.f.bank ?? 0; }
  function go() { out = true; home = 0; for (const s of pair) { put(s); s.up = true; s.age = 0; s.away = 0; s.foe = null; s.gunT = 0.8 + 0.06 * s.side; s.wide = 0; } T.pose(1); T.lend({ roll: 1.22, turn: 0.94 }); for (const s of pair) for (let i = 0; i < 3; i++) T.C._spawn('wake', s.pos, s.vel.x * 0.9 + Math.random() * 6 - 3, s.vel.y * 0.9 + Math.random() * 6 - 3, s.vel.z * 0.9 + Math.random() * 6 - 3, 0.5, 0.5, 2.6); }          // (a breath of gas out of the seam)
  function done(quiet) { out = false; home = 0; for (const s of pair) s.up = false; T.pose(0); T.lend(null); if (mesh) { mesh.count = 0; mesh.visible = false; } if (!quiet) { T.play('wingFold', { gain: 0.8 }); T.play('deckClunk', { gain: 0.5, rate: 1.4 }); T.jolt(0.2, 70); } }
  function fly(s, dt) {
    const C = T.C, P = T.P, f = T.f; s.age += dt; s.away -= dt; let rate = 1.9, want = P.speed, gun = false;
    if (home > 0) {          // back to his place at the wingtip, faster the later it gets
      T.at(seat(s), _a); const d = _a.distanceTo(s.pos); if (d < 7) { put(s); return true; }
      _b.subVectors(_a, s.pos).multiplyScalar(1 / d); const k = clamp(1.6 - home * 0.45, 0.4, 1.6), v = Math.min(d * 2.2, 260) * k; s.pos.addScaledVector(P.vel, dt).addScaledVector(_b, Math.min(d, v * dt)); s.fwd.lerp(f.forward, 1 - Math.exp(-dt * 6)).normalize(); s.quat.slerp(f.quat, 1 - Math.exp(-dt * 6)); s.vel.copy(P.vel); s.burn = 1; return false;
    }
    const t = s.foe = nearest(C, P.pos, T.num('reach', 2600), !!C.target?.ship && C.target.pos.distanceTo(P.pos) < 2600);
    if (s.age < 1.3) { _a.copy(f.forward).addScaledVector(f.right, s.side * (s.age < 0.8 ? 0.13 : 0.3)).addScaledVector(f.up, 0.05); want = P.speed + 5 + 24 * s.age; }          // (away from the wing first, slowly enough to be seen going)
    else if (t && s.away <= 0) {
      const d = _a.subVectors(t.pos, s.pos).length(); _b.copy(t.vel ?? _b.set(0, 0, 0)); _a.addScaledVector(_b, clamp(d / 1050, 0, 1.4)).addScaledVector(s.vel, -clamp(d / 1050, 0, 1.4)).normalize();
      want = clamp((t.speed ?? 0) + 40 + d * 0.12, 220, 520); gun = d < 760 && _a.dot(s.fwd) > 0.9965; if (d < (t.ship ? 260 : 110)) { s.away = 1.1 + 0.4 * Math.random(); s.wide = Math.random() < 0.5 ? 1 : -1; } if (t.ship) rate = 1.4;
    } else if (t) { _a.copy(s.fwd).addScaledVector(s.right, 0.9 * s.wide).addScaledVector(UP, 0.45).normalize(); want = 420; }          // (past it, wide and round again)
    else {          // nobody there: beside him, a little ahead
      _b.copy(P.pos).addScaledVector(f.right, s.side * 34).addScaledVector(f.forward, 26).addScaledVector(f.up, 3).addScaledVector(P.vel, 0.9); _a.subVectors(_b, s.pos); const d = _a.length(), ahead = _a.dot(f.forward) - P.speed * 0.9; _a.normalize(); want = clamp(P.speed + clamp(ahead * 1.1, -90, 170), 120, 620); if (d > 1500) want = 640;
    }
    const G = C.ground, low = Math.max(0, G?.(s.pos.x + s.fwd.x * s.speed * 1.2, s.pos.z + s.fwd.z * s.speed * 1.2, s.pos.y) ?? 0, G?.(s.pos.x, s.pos.z, s.pos.y) ?? 0); if (s.pos.y + s.fwd.y * s.speed * 1.2 < low + 60) { _a.y = Math.max(_a.y, 0.35) + 0.25; _a.normalize(); rate = 3; gun = false; }
    _b.copy(s.fwd); C._steer(s.fwd, _a.normalize(), rate * dt); s.speed += clamp(want - s.speed, -220 * dt, 190 * dt); s.burn += ((want > s.speed + 15 ? 1 : 0.35) - s.burn) * Math.min(1, dt * 4);
    s.vel.copy(s.fwd).multiplyScalar(s.speed); s.pos.addScaledVector(s.vel, dt); const land = Math.max(0, G?.(s.pos.x, s.pos.z, s.pos.y) ?? 0) + 8; if (s.pos.y < land) s.pos.y = land;
    // (it banks into its turns)
    _x.crossVectors(s.fwd, UP); if (_x.lengthSq() < 1e-6) _x.copy(s.right); _x.normalize(); const turn = _y.subVectors(s.fwd, _b).dot(_x) / Math.max(dt, 1e-4); s.bank += (clamp(turn * 1.5, -1.5, 1.5) - s.bank) * Math.min(1, dt * 7); s.right.copy(_x); _y.crossVectors(_x, s.fwd); _z.copy(_x).multiplyScalar(Math.cos(s.bank)).addScaledVector(_y, -Math.sin(s.bank)); _y.multiplyScalar(Math.cos(s.bank)).addScaledVector(_x, Math.sin(s.bank)); _m.makeBasis(_z, _y, _x.copy(s.fwd).negate()); s.quat.setFromRotationMatrix(_m);
    if ((s.gunT -= dt) <= 0 && gun && !(C.landBetween?.(s.pos, t.pos))) { s.gunT = T.num('every', 0.12); s.shot = (s.shot ?? 0) + 1; const r = C.tracers.fire(_b.copy(s.pos).addScaledVector(s.fwd, 1.8), _a.multiplyScalar(1050).add(s.vel), 0.9); if (r) { r.dmg = T.num('hit', 5); r.dim = s.shot % 2 !== 0; r.fat = 0.8; } s.flash = C.now + 0.05; if (s.shot % 4 === 1) T.play('gun', { pos: s.pos, gain: 0.4, rate: 1.35, ref: 220 }); }
    return false;
  }
  return {
    build() { mesh = flock(T, dart(), 2); }, gone() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } },
    begin() { done(true); T.warm('wingFold', 'deckClunk', 'gliderPass', 'gun'); fit(); }, end() { done(true); },
    press() { if (out) return false; go(); T.play('wingFold', { gain: 1 }); T.play('gliderPass', { gain: 0.6, rate: 1.2 }); T.jolt(0.35, 90); },
    // (his time is up, or he is down: they come home, or are simply gone)
    stop(why) { if (why === 'time' && out) home = 0.001; else done(true); },
    shift(v) { for (const s of pair) s.pos.add(v); },
    tick(dt) { if (!out) return; if (home > 0) home += dt; let n = 0; for (const s of pair) if (s.up && (fly(s, dt) || home > 4.5)) s.up = false; for (const s of pair) if (s.up) n++; if (!n) done(false); },
    glow(S, cam) {
      if (!mesh || !out) return; let n = 0;
      for (const s of pair) {
        if (!s.up) continue; mesh.setMatrixAt(n++, _m.compose(s.pos, s.quat, _one)); const d = s.pos.distanceTo(cam); if (!S.seen(s.pos, 20)) continue;
        S.add(_a.copy(s.pos).addScaledVector(s.fwd, -1.6), Math.max(0.24, d * 0.0014), 9 * s.burn + 2, 5 * s.burn + 1, 2.6 * s.burn + 0.6, 0, 0, 0); S.streak(-s.fwd.x * 1.1 * s.burn, -s.fwd.y * 1.1 * s.burn, -s.fwd.z * 1.1 * s.burn);
        if (T.now < s.flash) S.add(_a.copy(s.pos).addScaledVector(s.fwd, 2), Math.max(0.5, d * 0.003), 24, 15, 5, 0, 0, 0);
      }
      mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
    },
    hud(hud, camera) {
      if (!out) return; const g = hud.g; g.save(); g.lineWidth = 1.5; g.strokeStyle = '#8ce2be';
      for (const s of pair) { if (!s.up || s.pos.distanceToSquared(T.P.pos) < 3600) continue; const p = hud._project(s.pos, camera); if (!p.on || hud.faint?.(p.x, p.y, 7, 7)) continue; g.beginPath(); g.moveTo(p.x - 6, p.y + 5); g.lineTo(p.x, p.y - 6); g.lineTo(p.x + 6, p.y + 5); g.stroke(); }
      g.restore();
    },
    get pair() { return pair; }, get out() { return out; },
  };
  // its aircraft's own tips in place of the dart, as soon as there are any: the skin of a drive with `gone`, in graphite with the coral seam
  function fit() {
    const M = T.game.jet?.model?.movers?.filter?.(m => m.gone && m.geo?.attributes?.position) ?? []; if (M.length !== 2 || !mesh || told) return;
    const g = M.find(m => /R$/.test(m.name))?.geo ?? M[0].geo, b = g.index ? g.toNonIndexed() : g.clone(); b.computeBoundingBox(); const c = b.boundingBox.getCenter(new THREE.Vector3()); b.translate(-c.x, -c.y, -c.z);
    const n = b.attributes.position.count, col = new Float32Array(n * 3), in_ = b.boundingBox.min.x + 0.09; for (let i = 0; i < n; i++) { const k = b.attributes.position.getX(i) < in_ ? CORAL : GRAPHITE; col[i * 3] = k[0]; col[i * 3 + 1] = k[1]; col[i * 3 + 2] = k[2]; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', b.attributes.position); o.setAttribute('normal', b.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); mesh.geometry.dispose(); mesh.geometry = o; told = 1;
  }
};
