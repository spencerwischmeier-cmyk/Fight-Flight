// The stand-in pilots of the eighth act (tools/act8test.node.mjs). Each mission bot keeps his in a file of his own: tools/act8-land.mjs, act8-signet.mjs, act8-works.mjs, act8-count.mjs, act8-skies.mjs:
//   export function pilots(tools) { return { 'front-door': how => { ... }, ... }; }          (tools: below, and what tools/sandspilots.mjs gives: dog, go, strafe, hills, near, jets, plain, pick, calm)
// A mission that has none yet is flown by `any`: whoever is near, then what stands on the ground, then the mark. A stub: only to the mark.
import { sandPilots } from './sandspilots.mjs';
import { it, MID } from './act8land.mjs';
import { wrap } from '../src/mission-logic.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export async function act8Pilots(ctx) {
  const base = sandPilots(ctx), { game, combat: c, flight: f, inp, toward, fire, flares, skill } = ctx, T = base.tools, M = () => game.missions, P = f.pos, s1 = {}, by = {};
  const tools = { ...T, s1, ctx, it, MID, M, P, clamp, wrap, toward, fire, flares, skill, inp, c, f, game };
  const mark = () => { const k = M().marks[0]; if (k) { T.go(k, Math.max(k.y ?? 0, T.G(k.x, k.z) + 500)); inp.boost = 0; T.hills(); } else { T.go(M().goal, 2600); T.hills(); } };
  by.any = () => { const e = T.near(T.jets(), P, 6000); if (e) { T.dog(e); T.hills(); } else if (M().targets.some(e => e.alive)) T.plain(); else mark(); };
  tools.mark = mark; tools.any = by.any;
  for (const who of ['land', 'signet', 'works', 'count', 'skies']) { const own = await import(`./act8-${who}.mjs`).catch(e => { if (!/Cannot find|Failed to fetch|error loading/i.test(e.message)) throw e; return null; }); if (own) Object.assign(by, own.pilots(tools)); }          // (no file system here: the real page loads this too)
  return { ...base, reset() { base.reset(); for (const k in s1) delete s1[k]; }, of: (m, how = null) => () => { T.calm(); inp.highG = false; const fn = m.stub ? mark : by[m.id] ?? by.any; fn(how); if (!s1.keepFlares) flares(); } };
}
