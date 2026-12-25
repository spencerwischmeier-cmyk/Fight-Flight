// The crew of an aircraft that has been shot down (round 11): some of them get out. The canopy blows off, a seat goes up on
// its rocket, and a moment later a parachute opens and drifts down on the wind. Nothing aims at them, nothing hits them:
// they are not in the fight's list of things at all. Two draw calls while anyone is in the air, none when nobody is.
import * as THREE from 'three';
import { withFar } from './effects.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rnd = (k = 1) => (Math.random() * 2 - 1) * k;
const MOST = 6, ROCKET = 0.55, OPENS = 1.7, FILLS = 1.1, SINK = 7, LINE = 9;          // LINE: how far the crew hang below the skirt (m)
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler();

// The canopy: twelve gores, white and orange by turns, scalloped at the skirt, with a hole at the top; and its lines.
export function chuteShape() {
  const pos = [], col = [], G = 12, R = 5.2, rings = [[0.08, 3.1], [0.42, 2.85], [0.78, 1.9], [1, 0]];
  const at = (g, r) => { const a = g / G * Math.PI * 2, [w, y] = rings[r], lift = r === 3 && g % 1 ? 0.5 : 0, k = g % 1 ? 1.03 : 1; return [Math.cos(a) * R * w * k, y + lift + LINE, Math.sin(a) * R * w * k]; };
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(...k); };
  for (let g = 0; g < G; g++) for (let r = 0; r < 3; r++) for (const h of [0, 0.5]) {
    const k = g % 2 ? [0.95, 0.3, 0.05] : [0.86, 0.85, 0.8], a = at(g + h, r), b = at(g + h + 0.5, r), c = at(g + h, r + 1), d = at(g + h + 0.5, r + 1);
    tri(a, b, c, k); tri(b, d, c, k);
  }
  for (let g = 0; g < G; g += 2) { const a = at(g, 3); tri([0, 1, 0], [a[0] - 0.035, a[1], a[2]], [a[0] + 0.035, a[1], a[2]], [0.3, 0.3, 0.28]); }
  return shape(pos, col);
}
// Whoever is under it: helmet, body, arms up to the lines, legs. A dozen boxes' worth; a couple of pixels, mostly.
export function crewShape() {
  const pos = [], col = [];
  const box = (x, y, z, w, h, d, k) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); col.push(...k); }
  };
  const suit = [0.2, 0.24, 0.17], pale = [0.8, 0.8, 0.78];
  box(0, 0.98, 0, 0.32, 0.34, 0.36, pale); box(0, 0.42, 0, 0.5, 0.72, 0.34, suit); box(0, -0.12, 0.1, 0.46, 0.34, 0.5, [0.12, 0.12, 0.11]);
  for (const s of [-1, 1]) { box(s * 0.3, 0.95, 0, 0.13, 0.7, 0.13, suit); box(s * 0.14, -0.62, 0.06, 0.17, 0.85, 0.19, suit); box(s * 0.14, -1.08, -0.02, 0.17, 0.14, 0.32, [0.05, 0.05, 0.05]); }
  return shape(pos, col);
}
function shape(pos, col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
// (for the model viewer: one, open)
export function chutePreview() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); g.add(new THREE.Mesh(chuteShape(), m), new THREE.Mesh(crewShape(), m)); return g; }

// Do the crew of this one get out? A drone has none; a friend's always do.
const CHANCE = { fighter: 0.45, ace: 0.7, heavy: 0.6, jammer: 0.6, gunship: 0.6 };
export const getsOut = e => (e.friend ? true : Math.random() < (CHANCE[e.kind] ?? 0));

export class Chutes {
  constructor(far) {
    this.items = Array.from({ length: MOST }, () => ({ alive: false, wait: 0, age: 0, land: 0, down: false, seed: 0, from: null, friend: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), up: new THREE.Vector3(), quat: new THREE.Quaternion() }));
    const mat = withFar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), far);
    const mesh = g => { const m = new THREE.InstancedMesh(g, mat, MOST); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.visible = false; return m; };
    this.cloth = mesh(chuteShape()); this.crew = mesh(crewShape()); this.meshes = [this.cloth, this.crew];
    this.wind = new THREE.Vector3(5, 0, 2.5);
  }
  get up() { let n = 0; for (const c of this.items) if (c.alive) n++; return n; }
  clear() { for (const c of this.items) c.alive = false; }
  shift(v) { for (const c of this.items) if (c.alive) c.pos.add(v); }
  // Somebody will leave `e` in `wait` seconds (it goes on falling meanwhile, and they go with it).
  send(e, wait = 0.5) {
    const c = this.items.find(x => !x.alive) ?? this.items.reduce((a, b) => (a.age > b.age ? a : b));
    c.alive = true; c.from = e; c.pos.copy(e.pos); c.vel.copy(e.vel); c.quat.copy(e.quat); c.wait = wait; c.age = 0; c.land = 0; c.down = false; c.seed = Math.random() * 7; c.friend = !!e.friend;
    return c;
  }
  // C: the fight (its sparks, smoke and pieces, and the ground).
  update(C, dt) {
    for (let i = 0; i < MOST; i++) {
      const c = this.items[i];
      if (!c.alive) continue;
      if (c.from) {
        c.wait -= dt;
        const e = c.from;
        if (c.wait > 0 && (e.fall > 0 || e.kind === 'player')) { c.pos.copy(e.pos); c.vel.copy(e.vel); c.quat.copy(e.quat); continue; }
        // out: up and away from whichever side is up, and the glass goes first
        c.from = null; c.up.set(0, 1, 0).applyQuaternion(c.quat); if (c.up.y < 0.2) { c.up.y = 0.4; c.up.normalize(); }
        C._throw(e, 5, false); const b = C.thrown;
        if (b) { b.pos.copy(c.pos).addScaledVector(c.up, 1.5); b.vel.copy(c.vel).multiplyScalar(0.85).addScaledVector(c.up, 26); b.scale.set(1.1, 5, 2.4); b.r = 0.05; b.g = 0.07; b.b = 0.09; b.fire = false; b.life = 4; if (b.ribbon >= 0) { C.trails.close(b.ribbon); b.ribbon = -1; } }
        c.vel.multiplyScalar(0.8).addScaledVector(c.up, 30);
        C._spawn('flash', c.pos, c.vel.x, c.vel.y, c.vel.z, 0.12, 0.8, 4);
        C.emit('eject', c.friend ? e : null, c.pos);
      }
      c.age += dt;
      if (c.age < ROCKET) {
        c.vel.addScaledVector(c.up, 34 * dt);
        if ((c.wait -= dt) <= 0) { c.wait = 0.045; C._spawn('glint', c.pos, c.vel.x * 0.9, c.vel.y * 0.9 - 14, c.vel.z * 0.9, 0.2, 0.5, 0.2); C._spawn('puff', c.pos, c.vel.x * 0.4, c.vel.y * 0.4, c.vel.z * 0.4, 1.3, 0.7, 4.5); }
      }
      const open = this.open(c), W = this.wind, land = Math.max(0, C.ground ? C.ground(c.pos.x, c.pos.z) : 0);
      if (c.down) {          // on the ground or in the water: the cloth settles, and after a while it is gone
        c.land += dt; if (c.land > 9) c.alive = false;
        continue;
      }
      // (free, it falls as a stone does in thick air; under the cloth it slows to a walk and goes with the wind)
      const k = 1 - Math.exp(-dt * (0.35 + 2.4 * open * open));
      c.vel.x += (W.x - c.vel.x) * k; c.vel.z += (W.z - c.vel.z) * k; c.vel.y += (-SINK - c.vel.y) * k * open - 9.8 * dt * (1 - open);
      c.pos.addScaledVector(c.vel, dt);
      if (c.pos.y < land + 1.2) { c.pos.y = land + 1.2; c.down = true; if (land <= 0) C._spawn('foam', c.pos, 0, 2, 0, 1.6, 2, 7); }
      if (c.age > 90 || c.pos.distanceToSquared(C.player.pos) > 81e6) c.alive = false;          // (nobody is near enough to see it go)
    }
  }
  open(c) { return c.age < OPENS ? 0 : Math.min(1, (c.age - OPENS) / FILLS); }
  draw(now, warm) {
    let n = 0, k = 0;
    for (const c of this.items) {
      if (!c.alive || c.from) continue;
      const o = this.open(c), sway = o * (c.down ? 0 : 0.13);
      if (o < 1 && c.age < OPENS) _q.setFromEuler(_e.set(c.age * 5 + c.seed, c.seed, c.age * 2.2)); else _q.setFromEuler(_e.set(sway * Math.sin(now * 1.1 + c.seed), c.seed + now * 0.12, sway * Math.sin(now * 0.8 + c.seed * 2)));
      this.crew.setMatrixAt(k++, _m.compose(c.pos, _q, _s.setScalar(1)));
      if (o <= 0) continue;
      // filling: long and narrow first, then a breath wider than it stays; down: the cloth sinks over
      const wide = c.down ? 1 + 0.1 * c.land : clamp(0.12 + o * 1.02 + 0.12 * Math.sin(o * Math.PI), 0.12, 1.2), tall = c.down ? Math.max(0.03, 1 - c.land * 0.8) : 0.55 + 0.45 * o;
      this.cloth.setMatrixAt(n++, _m.compose(c.pos, _q, _s.set(wide, tall, wide)));
    }
    this.crew.count = k; this.cloth.count = n; this.crew.visible = warm || k > 0; this.cloth.visible = warm || n > 0;
    if (k) this.crew.instanceMatrix.needsUpdate = true; if (n) this.cloth.instanceMatrix.needsUpdate = true;
  }
}
