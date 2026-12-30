// The ships of Smokeholm that move: `game.scenery.boats` (called as act 4's are: src/delta-boats.js, whose wakes, fires and rolling these have). One draw for each kind that is in the picture, one for all wakes.
//   const b = boats.put('landing', { x, z, h, v, deep, burn, down, ramp })      metres from the country's middle, h the game's heading; b.x b.z b.h b.v are the caller's to move, burn, down 0 to 1, ramp 0 to 1 (a landing boat's bow comes down)
//     b.heel, b.tip   radians she leans and stands up by the bow; b.lift metres over the sea she stands at (none said: on the water)
//   kinds: landing, ore, tanker, coaster, trawler, tug, freighter (the great one, without her ring), ring (the last ring of the gun, about its own middle, its axis along u. Where it stands on her: RING in src/areas/fire-ships.js; her `ramp` over a half: its chains are gone)      drop(b), clear()
import { shapes } from './areas/fire-kit.js';
import { ship, freighter, SHIPS } from './areas/fire-ships.js';
import { Boats } from './delta-boats.js';
import { many } from './delta-air.js';
export const SIZES = { landing: { long: 36, wide: 8.6, high: 4, draught: 0.6 }, ore: { long: 168, wide: 25, high: 26, draught: 1 }, tanker: { long: 152, wide: 23, high: 22, draught: 1 }, coaster: { long: 72, wide: 12.5, high: 11, draught: 0.8 }, trawler: { long: 21, wide: 6, high: 6, draught: 0.6 }, tug: { long: 30, wide: 9, high: 9, draught: 0.6 }, freighter: { long: 330, wide: 54, high: 60, draught: 1 }, ring: { long: 110, wide: 8, high: 60, draught: 1 } };
const MOST = { landing: 10, ore: 4, tanker: 4, coaster: 6, trawler: 12, tug: 4, freighter: 1, ring: 1 }, FAR = { landing: 5200, ore: 14000, tanker: 14000, coaster: 9000, trawler: 6000, tug: 5000, freighter: 24000, ring: 24000 };
const HOW = /* glsl */`
attribute vec4 iAt, iHow, iLook; attribute float aPart;      // iAt: where (the world's metres), which way; iHow: heel, how far the bow is up, how far the ramp is down; iLook: her own throw, how dark she is burnt
vec3 onShip(inout vec3 n, inout vec4 tint) {
  vec3 q = position; if (aPart > 2.5) { if (iHow.z > 0.5) return vec3(iAt.x, -900.0, iAt.z); } else if (aPart > 1.5) { float a = iHow.z * 1.25, c = cos(a), s = sin(a); vec2 e = q.xy - vec2(13.0, -0.6); q.xy = vec2(13.0, -0.6) + vec2(e.x * c + e.y * s, e.y * c - e.x * s); }
  tint.rgb *= 1.0 - 0.82 * iLook.z; float c = cos(iHow.x), s = sin(iHow.x); q.yz = vec2(q.y * c - q.z * s, q.y * s + q.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
  c = cos(iHow.y); s = sin(iHow.y); q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
  vec2 way = vec2(-sin(iAt.w), -cos(iAt.w)); n = vec3(way.x * n.x - way.y * n.z, n.y, way.y * n.x + way.x * n.z); return vec3(iAt.x + way.x * q.x - way.y * q.z, iAt.y + q.y, iAt.z + way.y * q.x + way.x * q.z);
}
`;
function shipLook(kit) {
  const look = kit.lend.builtLook(), was = '  vTint = aTint;'; if (!look.vertexShader.includes(was)) console.warn('The ships lie at the edge of the world: the land\'s shader has changed.');
  look.vertexShader = look.vertexShader.replace('void main() {', `${HOW}\nvoid main() {`).replace(was, `${was}\n  { vec3 nb = normal; vec4 tb = aTint; wp.xyz = onShip(nb, tb); facing = nb; vTint = tb; wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }`); return look;
}
export class Fleet extends Boats {
  constructor(kit) { super(kit); this.sizes = SIZES; this.far = FAR; }
  *build() {
    const T = this.T, kit = this.kit, mat = kit.use(new T.ShaderMaterial(shipLook(kit)));
    for (const kind of Object.keys(SIZES)) {
      const S = shapes({ ...kit, X: x => x, Z: z => z, heightAt: () => 0, builder: kit.builder }), part = []; S.at(0, 0, 0); if (kind === 'freighter') freighter(S, 0.3, 'ship'); else if (kind === 'ring') freighter(S, 0.3, 'ring'); else ship(S, kind, { seed: 0.6 }); S.pad(); yield;
      const b = S.B, n = b.pos.length / 3, g = new T.InstancedBufferGeometry(), most = MOST[kind]; for (let v = 0; v < n; v++) part.push(0);
      if (S.chains != null) for (let v = S.chains; v < n; v++) part[v] = 3;
      if (kind === 'landing') { for (let v = 0; v + 3 < n; v += 4) { let on = true; for (let k = 0; k < 4; k++) on &&= b.pos[(v + k) * 3] >= SHIPS.landing.L / 2 - 5.01; if (on) for (let k = 0; k < 4; k++) part[v + k] = 2; } }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b.nor), 3)); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(b.tint), 4)); g.setAttribute('aHouse', new T.BufferAttribute(new Float32Array(S.own), 4)); g.setAttribute('aPart', new T.BufferAttribute(new Float32Array(part), 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.idx), 1)); g.instanceCount = 0; yield;
      const m = new T.Mesh(g, mat); m.name = `ships: ${kind}`; m.frustumCulled = false; m.visible = false; kit.group.add(m); this.kinds[kind] = { m, g, n: 0, most, at: many(T, g, 'iAt', 4, most), how: many(T, g, 'iHow', 4, most), look: many(T, g, 'iLook', 4, most), shade: many(T, g, 'aShade', 2, most, Uint8Array, true), triangles: b.idx.length / 3 }; yield;
    }
    this._wakes(); yield;
  }
  put(kind, o = {}) { const b = super.put(kind, { ramp: 0, deep: 0.4, lamp: 0, ...o }); return b; }
  update(camera, time, dt) { for (const b of this.list) b.nets = b._n = b.ramp ?? 0; super.update(camera, time, dt); }
}
