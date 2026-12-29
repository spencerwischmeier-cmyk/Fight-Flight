// WR-35 Windrow, SOW: held along a road, a railway or a deck it lays a row of small bombs, eight a second, and the row burns.
import * as THREE from 'three';
import { clamp, strike, flock, Plates } from './kit.js';
// (every: s between two; hit: what each takes off within `r` metres. From full to empty, `lasts`, it is twenty-four of them)
export const numbers = { lasts: 3, back: 25, every: 0.125, hit: 70, r: 34, easy: { back: 20, hit: 80 }, hard: { back: 32, hit: 58 } };
const N = 36, AHEAD = 470, FALL = 24, DRAG = 0.14;          // (thrown on ahead of him, m/s, so that he sees the row march away in front)
const _a = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
export default T => {
  let mesh = null, due = 0, side = 1, down = 0, hits = 0, told = -9; const seeds = Array.from({ length: N }, () => ({ up: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), t: 0 })), bays = [[1.7, -0.9, 0.6], [-1.7, -0.9, 0.6]];
  function shape() { const P = new Plates(), C = [0.07, 0.075, 0.07], B = [0.5, 0.33, 0.05]; P.body([[-0.62, 0.03, C], [-0.4, 0.15, B], [-0.28, 0.17, C], [0.35, 0.15, C], [0.6, 0.05, C]], 7); for (const s of [1, -1]) P.both([0, 0.05 * s, 0.35], [0, 0.32 * s, 0.7], [0, 0.32 * s, 0.85], [0, 0.04 * s, 0.6], C).both([0.05 * s, 0, 0.35], [0.32 * s, 0, 0.7], [0.32 * s, 0, 0.85], [0.04 * s, 0, 0.6], C); return P.geometry(); }
  const range = (h, dive = 0) => { const v = T.f.speed + AHEAD, down = 6 - dive * v, t = (Math.sqrt(Math.max(0, down * down + 2 * FALL * h)) - down) / FALL; return v * Math.sqrt(Math.max(0.05, 1 - dive * dive)) * (1 - Math.exp(-DRAG * t)) / DRAG; };          // (how far ahead one strikes that is let go now, from h metres up; dive: how steeply he goes, the y of his way)
  function drop() { const s = seeds.find(x => !x.up); if (!s) return; const L = T.places(bays); side = (side + 1) % L.length; T.at(L[side], s.pos); s.vel.copy(T.f.path?.isVector3 ? T.f.path : T.f.forward).multiplyScalar(T.f.speed + AHEAD).addScaledVector(T.f.up, -6).addScaledVector(T.f.right, (side ? 8 : -8) + Math.random() * 6 - 3); s.up = true; s.t = 0; T.play('mineDrop', { gain: 0.35, rate: 1.5 + 0.1 * Math.random() }); T.game.haptics?.pulse?.(0.18, 0.1, 40); }
  function lands(s, land) {
    const C = T.C, sea = land <= 0; s.up = false; down++; s.pos.y = Math.max(s.pos.y, land + 1.5); if (sea) C.groundBlast(s.pos, 0.8, true); else { C.explode(s.pos, 0.85, 0.6); if (down % 2 === 0) C.scars?.add(s.pos, land, 9, 0.8, 26); for (let i = 0; i < 3; i++) C._spawn('dust', s.pos, Math.random() * 44 - 22, 9 + Math.random() * 14, Math.random() * 44 - 22, 1.8, 3, 13); }
    hits += strike(C, s.pos, T.num('r', 34), T.num('hit', 70), { full: 16, how: 'missile', only: e => e.ship });
  }
  return {
    build() { mesh = flock(T, shape(), N); }, gone() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } },
    begin() { for (const s of seeds) s.up = false; due = down = hits = 0; T.pose(0); T.warm('mineDrop', 'bayDoor'); }, end() { for (const s of seeds) s.up = false; if (mesh) { mesh.count = 0; mesh.visible = false; } T.pose(0); },
    press() { due = 0.12; T.pose(1); T.play('bayDoor', { gain: 0.8, rate: 1.2 }); const h = T.P.pos.y - Math.max(0, T.C.ground?.(T.P.pos.x, T.P.pos.z) ?? 0); if (h > 600 && T.now > told + 20) { told = T.now; T.said('Lower: the row lies close under 400 m'); } }, stop() { T.pose(0); },
    shift(v) { for (const s of seeds) s.pos.add(v); },
    tick(dt, on) {
      if (on) for (due -= dt; due <= 0; due += T.num('every', 0.125)) drop();
      const G = T.C.ground; for (const s of seeds) { if (!s.up) continue; s.t += dt; s.vel.y -= FALL * dt; s.vel.x *= 1 - DRAG * dt; s.vel.z *= 1 - DRAG * dt; s.pos.addScaledVector(s.vel, dt); const land = Math.max(0, G?.(s.pos.x, s.pos.z, s.pos.y) ?? 0); if (s.pos.y <= land + 2) lands(s, land); else if (s.t > 25) s.up = false; }
    },
    glow() { if (!mesh) return; let n = 0; for (const s of seeds) { if (!s.up) continue; _d.copy(s.vel).normalize(); _x.crossVectors(_d, _a.set(0, 1, 0)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_x, _d); mesh.setMatrixAt(n++, _m.compose(s.pos, _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _d.negate())), _one)); } mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true; },
    hud(hud, camera) {          // where the row would begin and which way it runs
      const f = T.f, P = T.P, G = T.C.ground, land = Math.max(0, G?.(P.pos.x, P.pos.z) ?? 0), h = P.pos.y - land; if (h > 900 || P.dead) return; const r = range(h, (f.path?.isVector3 ? f.path : f.forward).y), l = Math.hypot(P.fwd.x, P.fwd.z) || 1, g = hud.g; g.save(); g.strokeStyle = T.on ? '#ffb45e' : 'rgba(140,226,190,.8)'; g.lineWidth = 2; g.beginPath(); let n = 0;
      for (let i = 0; i < 9; i++) { const d = r + i * 70, x = P.pos.x + P.fwd.x / l * d, z = P.pos.z + P.fwd.z / l * d, p = hud._project(_a.set(x, Math.max(0, G?.(x, z) ?? 0) + 2, z), camera); if (!p.on) continue; const w = clamp(9 - i, 2, 8); g.moveTo(p.x - w, p.y); g.lineTo(p.x + w, p.y); n++; } if (n) g.stroke(); g.restore();
    },
    range, get laid() { return { down, hits }; },
  };
};
