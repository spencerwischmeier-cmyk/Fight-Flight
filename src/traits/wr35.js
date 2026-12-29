// WR-35 Windrow, SOW: held along a road, a railway or a deck it lays a row of small bombs, eight a second, and the row burns.
import * as THREE from 'three';
import { clamp, strike, flock, Plates } from './kit.js';
// (every: s between two; hit: what each takes off within `r` metres. From full to empty, `lasts`, it is twenty-four of them)
export const numbers = { tip: 'Hold it over a road: a row of fire', lasts: 3, back: 25, every: 0.125, hit: 70, r: 34, easy: { back: 20, hit: 80 }, hard: { back: 32, hit: 58 } };
const N = 40, UNDER = 7.3 / 57.3, AHEAD = 820;          // (thrown on ahead, so that each strikes as many degrees under the nose, whatever his height: over his wings on the screen, where he sees the row march away. AHEAD: how much faster than he they go, m/s)
const _a = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _one = new THREE.Vector3(1, 1, 1);
export default T => {
  let mesh = null, look = 0, burns = 0, due = 0, side = 1, down = 0, hits = 0, told = -9; const thrown = { t: 0, v: 0, vy: 0, g: 0 }, seeds = Array.from({ length: N }, () => ({ up: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), t: 0, g: 20 })), bays = [[1.7, -0.9, 0.6], [-1.7, -0.9, 0.6]];
  function shape() { const P = new Plates(), C = [0.07, 0.075, 0.07], B = [0.5, 0.33, 0.05]; P.body([[-0.62, 0.03, C], [-0.4, 0.15, B], [-0.28, 0.17, C], [0.35, 0.15, C], [0.6, 0.05, C]], 7); for (const s of [1, -1]) P.both([0, 0.05 * s, 0.35], [0, 0.32 * s, 0.7], [0, 0.32 * s, 0.85], [0, 0.04 * s, 0.6], C).both([0.05 * s, 0, 0.35], [0.32 * s, 0, 0.7], [0.32 * s, 0, 0.85], [0.04 * s, 0, 0.6], C); return P.geometry(); }
  // (two furrows, thirteen metres to each side: a wall as broad as a road)
  // one that is let go now, h metres over where it will strike (dive: how steeply he goes, the y of his way): t, the seconds it flies; v, along the ground; g, how hard it falls
  const plan = (h, dive = 0, out = thrown) => { h = Math.max(h, 12); const down = Math.asin(clamp(-dive, -0.3, 0.95)), far = clamp(h / Math.tan(clamp(UNDER + down, 0.1, 1.3)), 240, 2700), on = T.f.speed * Math.cos(down), vy = T.f.speed * dive - 4; let t = Math.max(0.5, far / AHEAD); out.g = Math.max(14, 2 * (h + vy * t) / (t * t)); t = (vy + Math.sqrt(vy * vy + 2 * out.g * h)) / out.g; out.vy = vy; out.v = on + far / Math.max(0.5, far / AHEAD); out.t = t; return out; };
  const range = (h, dive = 0) => { const p = plan(h, dive); return p.v * p.t; };          // (how far ahead it strikes)
  const height = () => { const f = T.f, w = f.path?.isVector3 ? f.path : f.forward, l = Math.hypot(w.x, w.z) || 1, G = T.C.ground, at = d => f.pos.y - Math.max(0, G?.(f.pos.x + w.x / l * d, f.pos.z + w.z / l * d) ?? 0); let h = at(0); for (let i = 0; i < 3; i++) h = at(range(Math.max(h, 12), w.y)); return h; };          // (over the place where it comes down, not over the one he is above)
  function drop() {
    const s = seeds.find(x => !x.up); if (!s) return; const L = T.places(bays), w = T.f.path?.isVector3 ? T.f.path : T.f.forward, l = Math.hypot(w.x, w.z) || 1, p = plan(height(), w.y); side = (side + 1) % L.length; T.at(L[side], s.pos);
    s.vel.set(w.x / l * p.v, p.vy, w.z / l * p.v).addScaledVector(T.f.right, ((side ? 13 : -13) + Math.random() * 8 - 4) / p.t); s.g = p.g; s.up = true; s.t = 0; T.play('mineDrop', { gain: 0.35, rate: 1.5 + 0.1 * Math.random() }); T.game.haptics?.pulse?.(0.18, 0.1, 40);
  }
  // each stands up as a flame sixty metres high and goes over into smoke: with its neighbours a wall that burns three seconds and hangs six (seen from a mile off: smaller, and nobody saw the row)
  function lands(s, land) {
    const C = T.C, sea = land <= 0; s.up = false; down++; burns = 4.2; s.pos.y = Math.max(s.pos.y, land + (sea ? 5 : 1.5)); {          // (on the sea it burns as well, on what it has spilt, beside its column of water: the columns alone were too pale to be seen)
      C.explode(s.pos, 0.59, 0); if (sea) { C._geyser?.(s.pos, 0.7); C.scars?.add(s.pos, 0, 16, 0, 9); } else if (down % 2 === 0) C.scars?.add(s.pos, land, 9, 0.8, 26); C._spawn('glare', s.pos, 0, 0, 0, 0.42, 90, 135);
      for (let i = 0; i < 2; i++) { const q = C._spawn('boil', s.pos, Math.random() * 10 - 5, (i ? 58 : 22) + Math.random() * 8, Math.random() * 10 - 5, i ? 6.8 : 5.4, i ? 14 : 15, i ? 42 : 32); if (q) { q.puff = 1; q.floor = land; } }
      for (let i = 0; i < 2; i++) C._spawn(sea ? 'foam' : 'dust', s.pos, Math.random() * 50 - 25, 6 + Math.random() * 10, Math.random() * 50 - 25, 2.2, 4, 17);
    }
    hits += strike(C, s.pos, T.num('r', 34), T.num('hit', 70), { full: 16, how: 'missile', only: e => e.ship });
  }
  return {
    build() { mesh = flock(T, shape(), N); }, gone() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } },
    begin() { for (const s of seeds) s.up = false; due = down = hits = look = burns = 0; T.pose(0); T.warm('mineDrop', 'bayDoor'); }, end() { for (const s of seeds) s.up = false; if (mesh) { mesh.count = 0; mesh.visible = false; } T.pose(0); },
    press() { due = 0.12; T.pose(1); T.play('bayDoor', { gain: 0.8, rate: 1.2 }); if (height() > 600 && T.now > told + 20) { told = T.now; T.said('Too high: get under 2,000 feet'); } }, stop() { T.pose(0); },
    shift(v) { for (const s of seeds) s.pos.add(v); },
    // while the row falls and burns the eye climbs a little behind him and looks down over his back, or his own tail would hide the road
    camera(camera) { if (look <= 0.001) return; const m = T.game.rig?.mode; if (m !== 'chase' && m !== 'close') return; const k = look * look * (3 - 2 * look); camera.position.addScaledVector(T.f.up, (m === 'close' ? 2.2 : 3.6) * k); camera.rotateX(-0.075 * k); camera.updateMatrixWorld?.(); },
    tick(dt, on) {
      const up = on || seeds.some(s => s.up); if (burns > 0 && !up) burns -= dt; look = clamp(look + (up || burns > 0 ? dt * 1.6 : -dt * 0.9), 0, 1);
      if (on) for (due -= dt; due <= 0; due += T.num('every', 0.125)) drop();
      const G = T.C.ground; for (const s of seeds) { if (!s.up) continue; s.t += dt; s.vel.y -= s.g * dt; s.pos.addScaledVector(s.vel, dt); const land = Math.max(0, G?.(s.pos.x, s.pos.z, s.pos.y) ?? 0); if (s.pos.y <= land + 2) lands(s, land); else if (s.t > 25) s.up = false; }
    },
    glow() { if (!mesh) return; let n = 0; for (const s of seeds) { if (!s.up) continue; _d.copy(s.vel).normalize(); _x.crossVectors(_d, _a.set(0, 1, 0)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_x, _d); mesh.setMatrixAt(n++, _m.compose(s.pos, _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _d.negate())), _one)); } mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true; },
    hud(hud, camera) {          // where the row would begin and which way it runs
      const f = T.f, P = T.P, G = T.C.ground, h = height(); if (h > 900 || P.dead || (!T.on && burns > 0)) return;          // (not over the fire he has just laid)
      const w = f.path?.isVector3 ? f.path : f.forward, l = Math.hypot(w.x, w.z) || 1, r = range(h, w.y), g = hud.g; g.save(); g.strokeStyle = T.on ? '#ffb45e' : 'rgba(140,226,190,.85)'; g.lineWidth = 2; g.beginPath(); let n = 0;
      for (let i = 0; i < 5; i++) { const d = r + i * 180, x = P.pos.x + w.x / l * d, z = P.pos.z + w.z / l * d, p = hud._project(_a.set(x, Math.max(0, G?.(x, z) ?? 0) + 2, z), camera); if (!p.on) continue; const q = 11 - 2 * i; g.moveTo(p.x - q, p.y); g.lineTo(p.x + q, p.y); n++; } if (n) g.stroke(); g.restore();
    },
    range, get laid() { return { down, hits }; },
  };
};
