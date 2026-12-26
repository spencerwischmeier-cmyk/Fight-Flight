// What a cargo ship loses as she goes down (round 18): boxes off her deck, out of the break if her back goes, over the low rail if she lies over. Each slides, falls, throws up water, and then
// floats as they do in life, low, one corner down, rolling a little, spreading slowly over the place where she was for a minute and a half; some fill and go under.
//
// Worked out from the clock and from what the ship says of herself (`sink`, `list`, `trim`: src/ships.js), so the replay has it as well; only the splashes are thrown as time runs.
// One mesh and one draw for all, with the ships' own paint (src/foe-worn.js), nothing drawn when nothing has sunk.
import * as THREE from 'three';
import { SHIP_SCALE, SINK } from './weapon-data.js';
import { hurtRoom } from './ships.js';

const EACH = 26, SHIPS = 2, LAST = 100, G = 15, MID = 12.86;          // boxes a ship, ships remembered, seconds they stay; (falling a little faster than in life: the ships are drawn larger than in life too)
const TINT = [[0.23, 0.052, 0.032], [0.045, 0.10, 0.18], [0.25, 0.145, 0.05], [0.075, 0.13, 0.085], [0.30, 0.30, 0.28], [0.27, 0.10, 0.03], [0.10, 0.11, 0.12]];
const chance = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3().setScalar(SHIP_SCALE), _off = new THREE.Vector3(), _a = new THREE.Vector3();

export class Spill {
  constructor(material) {
    const g = new THREE.BoxGeometry(2.5, 2.52, 10.2).toNonIndexed(), n = g.attributes.position.count, nook = new Float32Array(n * 2); g.translate(0, MID, 0); g.deleteAttribute('uv');
    for (let i = 0; i < n; i++) { nook[i * 2] = g.attributes.position.getY(i) < MID ? 0.72 : 1; nook[i * 2 + 1] = 5; }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aNook', new THREE.BufferAttribute(nook, 2));
    const m = this.mesh = new THREE.InstancedMesh(g, material, EACH * SHIPS); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); hurtRoom(m);
    this.lots = Array.from({ length: SHIPS }, () => ({ of: null, born: -1e9, x: 0, z: 0, h: 0, side: 1, two: false, box: Array.from({ length: EACH }, () => ({ off: false, wet: false, x: 0, y: 0, z: 0 })) })); this.next = 0; this.was = 0;
  }
  // a cargo ship that is going down, once a frame: where she is now, for whatever leaves her now
  see(e, now) {
    if (e.kind !== 'cargo' || e.alive || !(e.sink > 0)) return;
    const born = now - (SINK - e.sink); let L = this.lots.find(l => l.of === e && Math.abs(l.born - born) < 2.5);
    if (!L) { L = this.lots.reduce((a, b) => (a.born < b.born ? a : b)); L.of = e; L.born = born; for (const b of L.box) b.off = b.wet = false; }
    L.x = e.pos.x; L.z = e.pos.z; L.h = e.heading; L.side = Math.sign(e.list || 1); L.two = e.list * e.trim > 0; L.down = e.down; L.vx = e.vel.x; L.vz = e.vel.z;
  }
  draw(C) {
    const M = this.mesh, now = C.now; M.count = 0; let k = 0; const live = now > this.was && now - this.was < 0.2; this.was = now;
    for (const L of this.lots) {
      const t = now - L.born; if (!L.of || t < 0 || t > LAST) { if (t < 0) L.of = null; continue; }
      const fx = -Math.sin(L.h), fz = -Math.cos(L.h), rx = -fz, rz = fx;          // (her bow, and her right hand)
      for (let i = 0; i < EACH; i++) {
        const b = L.box[i], n = i + L.born % 1 * 50, at = L.two ? SINK / 3 + 0.3 + i * 0.16 * (0.6 + chance(n, 1)) : 3.5 + i * 0.42 * (0.6 + 0.8 * chance(n, 1)); if (t < at) continue;
        if (!b.off) {          // it goes: from which bay, how high it stood, which way it slides
          b.off = true; b.wet = false; const s = L.two ? (chance(n, 2) < 0.5 ? -1 : 1) : L.side, z = L.two ? 2 + (chance(n, 3) - 0.5) * 34 : (chance(n, 3) - 0.5) * 100 - 6, up = Math.max(2, (11.6 + 2.6 * Math.floor(chance(n, 4) * 3)) * SHIP_SCALE - (L.down ?? 0));
          b.x = L.x + (rx * s * 8.4 - fx * z) * SHIP_SCALE; b.z = L.z + (rz * s * 8.4 - fz * z) * SHIP_SCALE; b.y = up; const out = 5 + 6 * chance(n, 5), along = (chance(n, 6) - 0.5) * 6; b.vx = (L.vx ?? 0) * 0.6 + rx * s * out + fx * along; b.vz = (L.vz ?? 0) * 0.6 + rz * s * out + fz * along; b.vy = L.two ? 4 + 9 * chance(n, 7) : 1.5;
          b.hit = (b.vy + Math.sqrt(b.vy * b.vy + 2 * G * b.y)) / G;
        }
        const u = t - at, air = Math.min(u, b.hit), w = Math.max(0, u - b.hit), easy = 1 - Math.exp(-w * 0.9), far = 1 - Math.exp(-w / 26);
        if (w > 0 && !b.wet) { b.wet = true; if (live && w < 0.3) { _a.set(b.x + b.vx * b.hit, 2, b.z + b.vz * b.hit); for (let j = 0; j < 2; j++) C._spawn('spout', _a, b.vx * 0.2, 17 + 9 * chance(n, 8) - j * 6, b.vz * 0.2, 1.5, 3, 11); C._spawn('foam', _a, b.vx * 0.3, 4, b.vz * 0.3, 1.9, 5, 17); } }
        // (in the water: down with the plunge, up again, then low and awash; the drift takes each its own way)
        const float = (-0.35 + 0.75 * chance(n, 9)) * SHIP_SCALE, plunge = -5.5 * Math.exp(-w * 0.8) * Math.sin(Math.min(w * 1.7, 6.3)), swell = 0.35 * Math.sin(now * 0.9 + i * 2.1) * easy, full = chance(n, 10) < 0.4 ? Math.max(0, w - 22 - 40 * chance(n, 11)) * 0.32 : Math.max(0, t - LAST + 9) * 0.6; if (full > 9) continue;
        const px = b.x + b.vx * (air + 1.1 * easy) + (chance(n, 12) - 0.5) * 62 * far, pz = b.z + b.vz * (air + 1.1 * easy) + (chance(n, 13) - 0.5) * 62 * far, py = w > 0 ? float + plunge + swell - full : b.y + b.vy * air - 0.5 * G * air * air;
        const turn = L.h + (chance(n, 14) - 0.5) * 1.2 + (chance(n, 15) - 0.5) * (0.5 * air + 2.2 * far), roll = (chance(n, 16) - 0.5) * 2.6 * air, pitch = (chance(n, 17) - 0.5) * 1.5 * air;
        _q.setFromEuler(_e.set(pitch, turn, roll)); if (w > 0) _q.slerp(_q2.setFromEuler(_e.set((chance(n, 18) - 0.5) * 0.36 + 0.03 * Math.sin(now * 0.7 + i) - full * 0.12 * (chance(n, 19) - 0.5), turn, Math.round(roll / 1.5708) * 1.5708 + (chance(n, 20) - 0.5) * 0.3 + 0.05 * Math.sin(now * 0.8 + i * 1.7))), easy);
        _m.compose(_p.set(px, py, pz).sub(_off.set(0, MID, 0).multiplyScalar(SHIP_SCALE).applyQuaternion(_q)), _q, _s); M.setMatrixAt(k, _m); const T = TINT[Math.floor(chance(n, 21) * TINT.length)]; M.instanceColor.setXYZ(k, T[0], T[1], T[2]); k++;
      }
    }
    M.count = k; M.visible = k > 0 || (this.frames = (this.frames ?? 0) + 1) < 6; if (k) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
  }
  clear() { for (const L of this.lots) { L.of = null; L.born = -1e9; } }
}
