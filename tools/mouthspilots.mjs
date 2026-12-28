// The stand-in pilots of the fourth act (tools/mouthstest.node.mjs): 31 to 35 here, 36 to 40 in tools/veilpilots.mjs (`export function veilPilots(tools) { return { stiltmarket: how => { ... }, ... }; }`), and for one that
// has none yet: go to the mark and shoot what is there. What they fly with (dog, go, strafe, hills ...) is the third act's: tools/sandspilots.mjs.
import { sandPilots } from './sandspilots.mjs';
import { it, MID } from './mouthsland.mjs';
import { wrap } from '../src/mission-logic.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export async function mouthsPilots(ctx) {
  const base = sandPilots(ctx), { game, combat: c, flight: f, inp, toward, fire, flares, skill } = ctx, T = base.tools, M = () => game.missions, P = f.pos, s1 = {}, by = {};
  // under the edge of the trees, along a river's own middle: `line` in metres from the goal, `k` kept in s1; high: metres over the water
  function along(line, { high = 26, look = 380, slow = 0.42 } = {}) {
    const G = M().goal, X = p => P.x + wrap(G.x + p[0] - P.x), Z = p => P.z + wrap(G.z + p[1] - P.z); if (s1.line !== line) { s1.line = line; let bd = 1e18; line.forEach((p, i) => { const d = (X(p) - P.x) ** 2 + (Z(p) - P.z) ** 2; if (d < bd) { bd = d; s1.k = i; } }); }
    while (s1.k < line.length - 1 && Math.hypot(X(line[s1.k]) - P.x, Z(line[s1.k]) - P.z) < look) s1.k++;
    const p = line[s1.k], w = Math.max(0, c.ground(P.x, P.z)), d = Math.hypot(X(p) - P.x, Z(p) - P.z), a = toward({ x: X(p), y: P.y + clamp(w + high - P.y, -0.13 * d, 0.13 * d), z: Z(p) }); inp.brake = Math.abs(a.ex) > slow ? 1 : 0; inp.boost = 0; return { a, k: s1.k, end: s1.k >= line.length - 1 };
  }
  const tools = { ...T, along, s1, ctx, it, MID, M, P, clamp, wrap, toward, fire, flares, skill, inp, c, f };
  const mark = () => { const k = M().marks[0]; if (k) { T.go(k, T.G(k.x, k.z) + 700); inp.boost = 0; T.hills(); } else { T.go(M().goal, 900); T.hills(); } };
  by.any = () => { const e = T.near(T.jets(), P, 6000); if (e) { T.dog(e); T.hills(); } else if (M().targets.some(e => e.alive)) T.plain(); else mark(); };
  tools.mark = mark; tools.any = by.any;
  Object.assign(by, (await import('./mouthsown.mjs').then(m => m.own(tools), () => ({})))); const veil = await import('./veilpilots.mjs').then(m => m.veilPilots(tools), e => { if (!/veilpilots/.test(e.message)) throw e; return {}; }); Object.assign(by, veil);
  return { ...base, reset() { base.reset(); for (const k in s1) delete s1[k]; }, of: (m, how = null) => () => { T.calm(); inp.highG = false; const fn = m.stub ? mark : by[m.id] ?? by.any; fn(how); if (!s1.keepFlares) flares(); } };
}
