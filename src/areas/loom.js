// The shadow of a great thing on a country's ground: a box standing in the sun, kilometres of shadow behind it when the sun is low. Whoever moves the thing says each frame where it is:
//   game.scenery.loom?.({ x, z, dx, dz, long, wide, high })      world metres; the way it lies; half its length, half its breadth, its height over the ground
//   game.scenery.loom?.(null)                                    it is gone (or lies in pieces)
// The country's own words in the land's shader do the sum (desert.js). Plain numbers with x y z w: this file is also started in the threads that make the heights, where there is no three.js.
const four = () => ({ value: { isVector4: true, x: 0, y: 0, z: 1, w: 0, copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; this.w = v.w; return this; }, equals(v) { return this.x === v.x && this.y === v.y && this.z === v.z && this.w === v.w; }, clone() { return { ...this }; } } });
export const LOOM = { uLoomAt: four(), uLoomIs: four() };
const MID = 32768, WORLD = 65536, near = d => d - WORLD * Math.round(d / WORLD);
export function loom(o) {
  const a = LOOM.uLoomAt.value, b = LOOM.uLoomIs.value; if (!o) { b.w = 0; return; }
  const l = Math.hypot(o.dx, o.dz) || 1; a.x = near(o.x - MID); a.y = near(o.z - MID); a.z = o.dx / l; a.w = o.dz / l; b.x = o.long ?? 180; b.y = o.wide ?? 50; b.z = o.high ?? 95; b.w = o.much ?? 1;
}
