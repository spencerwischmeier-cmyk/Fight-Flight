// The ships of Halcyon that move: `game.scenery.boats` (called as act 4's are: src/delta-boats.js, whose wakes, fires and rolling these have). One draw for each kind that is in the picture, one for all wakes, one for all their lamps.
//   const b = boats.put('ferry', { x, z, h, v, burn, down })      metres from the country's middle, h the game's heading; b.x b.z b.h b.v are the caller's to move; burn, down 0 to 1; b.dark: her lamps are out; `ours: true`: the city's own, away while a mission says boats.own(false)
//   kinds: src/areas/city-ships.js      drop(b), clear()
import { shapes } from './areas/city-kit.js';
import { ship, SIZES, MOST, FAR, LAMPS } from './areas/city-ships.js';
import { cityLook } from './areas/city-works-look.js';
import { Boats } from './delta-boats.js';
import { many } from './delta-air.js';
const HOW = /* glsl */`
attribute vec4 iAt, iHow, iLook;      // iAt: where (the world's metres), which way; iHow: heel, how far the bow is up; iLook: her own throw, how dark she is burnt
vec3 onShip(inout vec3 n, inout vec4 tint, float hue) {
  vec3 q = position; tint.rgb *= 1.0 - 0.82 * iLook.z; float c = cos(iHow.x), s = sin(iHow.x); q.yz = vec2(q.y * c - q.z * s, q.y * s + q.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
  c = cos(iHow.y); s = sin(iHow.y); q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
  vec2 way = vec2(-sin(iAt.w), -cos(iAt.w)); n = vec3(way.x * n.x - way.y * n.z, n.y, way.y * n.x + way.x * n.z); return vec3(iAt.x + way.x * q.x - way.y * q.z, iAt.y + q.y, iAt.z + way.y * q.x + way.x * q.z);
}
`, LIT = 260;
export class CityFleet extends Boats {
  constructor(kit) { super(kit); this.sizes = SIZES; this.far = FAR; }
  *build() {
    const T = this.T, kit = this.kit, was = '  vTint = aTint;', mat = kit.use(new T.ShaderMaterial(cityLook(kit, look => { if (!look.vertexShader.includes(was)) console.warn('The ships lie at the edge of the world: the land\'s shader has changed.');
      look.vertexShader = look.vertexShader.replace('void main() {', `${HOW}\nvoid main() {`).replace(was, `${was}\n  { vec3 nb = normal; vec4 tb = aTint; wp.xyz = onShip(nb, tb, 0.0); facing = nb; vTint = tb; wp.xz = cameraPosition.xz + mod(wp.xz - cameraPosition.xz + 32768.0, 65536.0) - 32768.0; }`); })));
    for (const kind of Object.keys(SIZES)) {
      const S = shapes({ ...kit, X: x => x, Z: z => z, heightAt: () => 0, builder: kit.builder }); S.at(0, 0, 0); ship(S, kind); S.pad(); yield; const b = S.B, g = new T.InstancedBufferGeometry(), most = MOST[kind];
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b.nor), 3)); g.setAttribute('aTint', new T.BufferAttribute(new Float32Array(b.tint), 4)); g.setAttribute('aHouse', new T.BufferAttribute(new Float32Array(S.own), 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.idx), 1)); g.instanceCount = 0; yield;
      const m = new T.Mesh(g, mat); m.name = `ships: ${kind}`; m.frustumCulled = false; m.visible = false; kit.group.add(m); this.kinds[kind] = { m, g, n: 0, most, at: many(T, g, 'iAt', 4, most), how: many(T, g, 'iHow', 4, most), look: many(T, g, 'iLook', 4, most), shade: many(T, g, 'aShade', 2, most, Uint8Array, true), triangles: b.idx.length / 3 }; yield;
    }
    this._wakes(); this.lit = kit.fine?.moving?.(LIT, true); this.was = 0; yield;
  }
  put(kind, o = {}) { return super.put(kind, { deep: 0.4, lamp: 0, nets: 0, ...o }); }
  update(camera, time, dt) {
    super.update(camera, time, dt); const L = this.lit; if (!L?.mesh) return; let n = 0; if (this.kit.lamps.value > 0.02) for (const b of this.list) { if (!b.show || b.dark || b._seen < 0 || b._seen > 7000 || b.burn > 0.3 || b.down > 0.05 || b.ours && !this.homely) continue; const wx = -Math.sin(b.h), wz = -Math.cos(b.h); for (const [u, y, v, c, size] of LAMPS[b.kind]) if (n < LIT) L.put(n++, b.x + wx * u - wz * v, b.y + y, b.z + wz * u + wx * v, c, size, 0.9); }
    for (let i = n; i < this.was; i++) L.hide(i); this.was = n;
  }
}
