// The Highstair, the country of act 5: deep valleys cut by ice, dams, a railway over a pass, peaks above the clouds. Its shape is peaks-shape.js (LAND); what lies on it peaks-ground.js (FIR); its light and weather peaks-sky.js (SKY); the line
// peaks-line.js and peaks-rail.js (RAIL); the dams peaks-dams.js (STEPS); what stands and lives there peaks-things.js (TOWNS). docs/AREAS.md has its map. Runs in Node: plain numbers. Metres from the country's middle, x to the east, z to the south.
import { height, far, water, shore, bare, ice, Shape, PLACES, SUMMITS, RIVERS, LAKES, LINE, stream } from './peaks-shape.js';
import { damOver, drown, DAMS } from './peaks-dams-plan.js';
import { over as thingsOver } from './peaks-solid.js';
import { under, hold, window as lookOut } from './peaks-bore.js';
import { lineOver } from './peaks-rail-solid.js';
import { groundOf, hedge } from './peaks-ground.js';
import { SKY } from './peaks-sky.js';
import { noise } from './desert-shape.js';
import { takeWorn } from './worn.js';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// (what builds in it: each file has `build(kit)`, a function, a promise or a generator. One that is not there yet, or fails, leaves the rest standing)
const PARTS = [() => import('./peaks-bore-light.js'), () => import('./peaks-rail.js'), () => import('./peaks-dams.js'), () => import('./peaks-things.js'), () => import('./peaks-air.js'), () => import('./peaks-falls.js')];

const P = {};
export const AREA = {
  id: 'peaks', name: 'The Highstair', size: 40960, cell: 20, range: [100, 4100],
  height, far, shape: Shape,
  ...groundOf({ height, shore, bare, ice }),
  water, river: { colour: [0.060, 0.088, 0.086], foam: [0.62, 0.66, 0.68], trees: 0, lip: 9999 },
  // valley fog: over the rivers and in the closed glen (the sea of cloud is SKY's: cloud-sea.js)
  mist: (x, z, h) => { const glen = smooth(-9000, -10200, x) * smooth(-3500, 1500, z) * smooth(13500, 11500, z) * smooth(1050, 720, h); return Math.max(glen, 0.5 * smooth(-420, 20, shore(x, z)) * smooth(1700, 900, h)) * (0.8 + 0.4 * noise(x / 700, z / 700)); },
  mistHigh: 90, mistThick: 0.0045, mistBy: { firstlight: 0.7, clear: 0.05, thin: 0.05, sleet: 0.5, lakemist: 1.0, cloudburst: 0.5, lantern: 0.4, haze: 0.35, blizzard: 0.3, greymorning: 0.5, redsnow: 0.3 },
  picture: 'art/peaks-rock.webp',      // (tools/bakemassif.py: its rock, slabs and long cracks, in place of the islands': land-shader.js, `massif`)
  sky: SKY, rim: 'land', tall: [[-9800, -2400, 330]],
  // where its rivers run, to the metre (they are narrower than the picture of shores is fine)
  stream,
  // the line's bed, for the squares of the far land (land-shader.js, bedded): the way to its middle. In a tunnel and on a viaduct there is none: from their ends it grows as far as one is past them
  bed: (x, z, out) => { const b = LINE.beside(x, z); if (!b) { out[2] = 999; return out; } LINE.at(b.s, P); let past = 0; for (const k of LINE.kinds) if ((k.kind === 'tunnel' || k.kind === 'viaduct') && b.s > k.from && b.s < k.to) past = Math.max(0, Math.min(b.s - k.from, k.to - b.s) - (k.kind === 'tunnel' ? 20 : -10)); out[0] = P.x - x; out[1] = P.z - z; out[2] = Math.hypot(b.side, past * 1.5); return out; },
  // the tunnels of the line from inside (peaks-bore.js); how high sheer rock holds him off (gorge.js, keepOut)
  under, hold, high: 4200, window: lookOut,
  over: (x, z, y) => Math.max(damOver(x, z, y), lineOver(x, z, y), thingsOver(x, z, y)),
  levels: LAKES, line: LINE, places: PLACES, summits: SUMMITS,
  ways: RIVERS.map(r => ({ kind: 'river', line: r.line.map(p => [p[0], p[1]]) })),
  things: function* (kit) {
    // (what every builder has laid together goes to the chip as lists of its own, and the plain ones it was made of were kept for the whole flight by whoever had built with it: some megabytes of them. They go with the first picture)
    const laid = kit.laid = [], made = kit.builder; kit.builder = (...a) => { const b = made(...a); laid.push(b); return b; }; kit.each(() => { for (const b of laid.splice(0)) for (const k of ['pos', 'nor', 'tint', 'idx', 'own', 'dim', 'bone']) if (Array.isArray(b[k])) b[k].length = 0; });
    // (the page itself asks for shores and heights as well: the worn land out of the same file, not worn again)
    if (!Shape.ready && kit.land?.H && typeof document !== 'undefined') yield* takeWorn(kit.land.H, document.baseURI); yield* Shape.making();
    for (const part of PARTS) { let it = null; yield part().then(m => { it = m; }, e => console.warn('The Highstair without a part of it:', e.message)); if (!it?.build) continue; try { const b = it.build(kit); if (b?.then) yield b; else if (b?.next) yield* b; } catch (e) { console.error('A part of the Highstair fell over:', e); } yield; }
    // (what is long and stands in one valley is hidden when all of it is: kit.js, _behind)
    const H = LINE.kinds.find(k => k.id === 'harp'), N = LINE.kinds.find(k => k.id === 'nine'), along = (k, n, ups) => Array.from({ length: n }, (_, i) => ups.map(u => { const p = LINE.place(k.from + (k.to - k.from) * i / (n - 1), 0, u, {}); return [p.x, p.y, p.z]; })).flat();
    kit.hides('The Harp', along(H, 7, [165, 0])); kit.hides('Old Nine', along(N, 4, [12])); kit.hides('dams: what moves', DAMS.flatMap(D => [-0.9, 0, 0.9].map(u => [D.x + u * D.half, D.crest + 60, D.z])));
    kit.hides('falling water', DAMS.flatMap(D => [-0.9, -0.45, 0, 0.45, 0.9].flatMap(u => [[D.x + u * D.half, D.crest + 6, D.z], [D.x + u * D.half * 0.8, D.foot + 70, D.z + 90]])));
    kit.hides('lakes', LAKES.flatMap(L => L.mid.flatMap(([x, z, w]) => [-0.75, 0, 0.75].map(u => [x + u * w, L.level + 4, z]))));
    let F = null; yield import('./peaks-falls.js').then(m => { F = m; }, () => {}); if (F?.FALLS) { const at = []; for (const [x, z] of F.FALLS) { const way = F.wayDown(kit.heightAt, x, z); for (let i = 0; i < way.length; i += 9) at.push([way[i][0], way[i][1] + 14, way[i][2]]); yield; } kit.hides('brooks over the walls', at); }
  },
};
drown(AREA); hedge(AREA);          // (STEPS: where the flood of mission 46 has been there is mud, and no tree)
