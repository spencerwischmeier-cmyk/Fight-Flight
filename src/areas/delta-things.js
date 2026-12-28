// What stands about in the Thousand Mouths: rough (LAND, round 34): the spray of its falls, the stepped temple at Hundred Steps, houses on stilts at Stiltmarket, huts and lamps on Lantern Island. Whoever builds the country does it properly.
import { shapes, dice } from './desert-kit.js';
import { FALLS, levelAt } from './delta-shape.js';
const STONE = [0.23, 0.22, 0.175], WOOD = [0.16, 0.11, 0.07], THATCH = [0.27, 0.20, 0.11], TIN = [0.30, 0.31, 0.30];

export function* build(kit) {
  for (const f of FALLS) kit.spray({ x: f.x, z: f.z + 110, y: levelAt(f.x, f.z + 260), wide: f.wide * 0.9, high: 60 + f.wide * 0.35 }); yield;
  // Hundred Steps: nine floors, each smaller, a stair up every side, a broken tower on top
  { const T = shapes(kit), x = -9300, z = 4200, y = Math.min(kit.heightAt(x, z), kit.heightAt(x + 60, z), kit.heightAt(x, z + 60), kit.heightAt(x - 60, z)) - 4; T.put(x, z, 0.3, 0, y);
    for (let k = 0; k < 9; k++) { const w = 118 - k * 11.5; T.box(0, 0, k * 6.2, k * 6.2 + 6.6, w, w, STONE.map(v => v * (0.86 + 0.05 * (k % 3))), 1); if (k % 3 === 2) yield; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let s = 0; s < 18; s++) T.box(a * (62 - s * 2.9), b * (62 - s * 2.9), 0, 3.4 + s * 3.1, a ? 5.5 : 13, b ? 5.5 : 13, STONE, 1);
    T.box(0, 0, 55, 70, 17, 17, STONE, 1).box(0, 0, 70, 81, 11, 11, STONE, 1).box(3, -1, 81, 87, 5, 6, STONE, 1); T.done('Hundred Steps', 14000); yield; }
  // Stiltmarket: along the bank and out over the water
  { const T = shapes(kit), r = dice(31); for (let k = 0; k < 110; k++) { const a = 0.6 + 1.5708, u = (r() - 0.5) * 640, v = (r() - 0.62) * 330, x = 2350 + Math.cos(0.6) * u + Math.cos(a) * v, z = 8250 + Math.sin(0.6) * u + Math.sin(a) * v, w = 7 + 6 * r(), d = 6 + 4 * r(), g = Math.max(kit.heightAt(x, z), 0); if (kit.lie(x, z)[0] ** 2 + kit.lie(x, z)[1] ** 2 > 0.1) continue; T.put(x, z, 0.6 + (r() < 0.5 ? 0 : 1.5708), 0, g);
      for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.box(p * w * 0.42, q * d * 0.42, -4, 2.6, 0.4, 0.4, WOOD, 1); T.box(0, 0, 2.5, 5.4, w, d, WOOD.map(v => v * (0.8 + 0.6 * r())), 2 + r() * 0.9).box(0, 0, 5.4, 6.3, w + 1.6, d + 1.6, r() < 0.6 ? THATCH : TIN, 1).box(0, 0, 6.3, 7.4, w * 0.5, d + 1.2, r() < 0.6 ? THATCH : TIN, 1); if (k % 14 === 13) yield; if (r() < 0.3) kit.lamp(x, g + 5, z, [1, 0.62, 0.26], { size: 0.8 }); }
    T.done('Stiltmarket', 9000); yield; }
  { const T = shapes(kit), r = dice(8); for (let k = 0; k < 12; k++) { const u = -130 + (k % 6) * 52, v = k < 6 ? -26 : 26, x = 500 + Math.cos(2.6) * u - Math.sin(2.6) * v, z = -900 + Math.sin(2.6) * u + Math.cos(2.6) * v; T.put(x, z, 2.6).box(0, 0, -1, 3.4, 34, 9, WOOD, 2.5).box(0, 0, 3.4, 4.6, 36, 10.5, TIN, 1); if (r() < 0.8) kit.lamp(x, kit.heightAt(x, z) + 7, z, [1, 0.72, 0.36], { size: 1 }); } T.done('Lantern Island', 9000); }
}
