# What stands, hangs, walks, flies and sounds in the Highstair (act 5)

The country's land is LAND's (`src/areas/peaks-shape.js`), its ground FIR's, its skies SKY's, the line and its trains RAIL's (`peaks-rail*.js`, `src/train*.js`), the dams and the flood STEPS'; this is the rest. Metres from the country's middle everywhere (x east, z south), heights over the sea; `h` is the game's heading in radians: toward (-sin h, -cos h); `a` a builder's turn: its own u lies along (cos a, sin a). Nothing of it is fetched before the country is.

| File | What is in it | Runs in |
| --- | --- | --- |
| `src/areas/peaks-things-plan.js` | where everything stands: `FOOT` `LEDGE` `OVER` `BELLS` `HALT` `IRON` `ROPE` `PATH` `ROADS`, `LEVEL` (level ground asked of the land), `trod(x, z)` (gravel and cinders, for the ground) | everywhere: plain numbers, **no imports** |
| `src/areas/peaks-roads.js` | `WAYS.stair .ladder .step`, `wayAt(name, s, out, side)`: the roads as they lie; written by `node tools/peaksroads.node.mjs` (again after the land has changed) | everywhere |
| `src/areas/peaks-solid.js` | `solid(x, z, r, foot, top)`: round things that are hit; `over` is part of AREA.over | everywhere |
| `src/peaks-ropeway.js`, `src/peaks-lanterns.js` | the ropeway and the four hundred lanterns as numbers | everywhere |
| `src/areas/peaks-kit.js` | the shapes: `T.home`, `T.church`, `T.tower`, `T.wall`, `T.wagon`, `T.rails`, `T.drift`, `T.fir`, `T.cast`; `sinking(kit)`: a look for a mesh that can go down as a whole; `alongLine(LINE, s0)` | page (Node: tools/peaksthings.node.mjs) |
| `src/areas/peaks-things.js` | `build(kit)`: the systems (`ready`), then a place after the other (`PARTS`) | the same |
| `peaks-things-foot.js`, `-ledge.js`, `-bells.js`, `-halt.js`, `-rope.js`, `peaks-life.js` | Stairfoot; Underledge and Overwater; Nine Bells; High Halt; Ironside and the ropeway; roads, lift, meadows, birds, lanterns, what is heard | the same |
| `src/peaks-moving.js` | `Movers`: up to forty things built of the towns' shapes that move, one draw a lot (buckets, pylons that fall, lorries, bells, cabins) | page |
| `src/peaks-lights.js`, `-birds.js`, `-veil.js` | lanterns that are carried (seen from 3 km and more); eagles and jackdaws; a thin fall of water | page |

## What a mission asks for (all on `game.scenery`, all with `?.`)

- `ropeway`: `line`, `length`, `at(s, out, side)`, `buckets`, `speed`, `cut(i)`, `fallAt(i)`, `snap(s)`, `whole()`, `told = f(bucket, 'cut' | 'land')` (head of src/peaks-ropeway.js). The page steps it; in Node `step(dt)`.
- `lanterns`: `start({ s, n, gap, v })`, `s`, `v`, `halt`, `dark` (they cover their lamps), `lift` (they hold them up), `out[i]`, `spot(i, out)`, `home`, `saddle`, `length`, `gone()`.
- `bells`: `ring(i, k)` (0 north, 1 north-east ... 7 north-west, 8 the great one; its tower is lit while it swings), `at(i)`, `toll(on)`, `rung = f(i)`, `lamps(k)`. The sound is the caller's.
- `road`: `put('stair' | 'ladder' | 'step', { s, v, side, stop, load })` -> a lorry that is driven by writing into it, `drop(l)`, `clear()`, `own(false)` (the country's own go home), `long(way)`.
- `stairfoot.guns` (six places on the terraces { x, y, z, h }), `.wagons`; `underledge.lamps(k)`, `.yard`, `.church`; `overwater.flood(k)` (0 to 1: the houses go under), `.people(k)`, `.lamps(k)`; `halt.people(k)` (0 to 1: the platforms fill), `.lamps(k)`, `.light(k)` (box nine's one window), `.box`; `ironside.shells`.
- `birds`: `over([{ x, z, y, r, n, kind }])` (kind 0 eagles, 1 jackdaws), `start(i)`, `told`, `gone()`; `fires` as in the delta (docs/DELTA-THINGS.md).
- `heard`: { ridge, alp, yard, step, ropeway, blizzard, halt, quarry, walk } 0..1: audio.js plays `ridgeLoop` `alpLoop` `yardLoop` `stepLoop` `ropewayLoop` `blizzardLoop` `haltLoop` `quarryLoop` `snowWalk` by them; a name that src/sounds.js does not have is silent.

## How it is done, and what went wrong

- The built look leaves a mesh's own place out of the sum (`wp = vec4(position, 1)`): `mesh.position` does nothing. What moves or sinks does it in the shader (`Movers`, `sinking`).
- `T.shadow` works in the frame that is set: `T.put(x, z, a)` before it, or use `T.cast`.
- In `Movers` a corner's `aHouse.z` is number x 1000 + the girder's height, and `aHouse.w` 21.x says how it is painted. Their light is asked of the land by the script, a few a frame.
- Lamps on snow: light that is only added to a bright ground is lost. The lanterns cover what is behind them (`over`: colour already weighed), and stand for each other from far off (every second, fourth, eighth).
- Nothing at High Halt stands within 44 m of the line's middle: the great one goes through.
- Underledge's rock roof wears the look of the desert's arch (`desert-arch.js`, SHADERS) with three words changed: it has the land's own strata.
- Checks: `node tools/peaksthings.node.mjs [part]` (triangles, numbers that are none, steps). Pictures: `tools/areareal.chrome.mjs` with AREA=peaks; the act's: `tools/peakspics.mjs`, `tools/peakskeeper.mjs`. What moves by itself stands still in a staged picture: step `kit.every` by hand.
