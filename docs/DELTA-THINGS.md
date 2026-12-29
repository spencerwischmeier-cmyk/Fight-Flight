# What stands, floats, flies and sounds in the Thousand Mouths (act 4)

The country's land, water and skies are LAND's (`src/areas/delta*.js`); this is the rest. Metres from the country's middle everywhere (x east, z south); `h` is the game's heading in radians: toward (-sin h, -cos h). Nothing of it is fetched before the country is.

| File | What is in it | Runs in |
| --- | --- | --- |
| `src/areas/delta-things-plan.js` | where everything stands: `BOATS` (sizes), `MARKET`, `CAMP`, `STRIP`, `TEMPLE`, `WORKS`, `POCKETS` (open places in the forest that these need), `stoneAt` (the temple in the land's heights), `spotAt(place, u, v)` | everywhere: plain numbers, **no imports** (delta-shape.js reads it in its threads) |
| `src/areas/delta-things.js` | `build(kit)`: the systems (`ready`), then a place after the other (`PARTS`) | page (Node with a stand-in kit: tools/deltathings.node.mjs) |
| `src/areas/delta-things-town.js` | the Stiltmarket; `hut`, `way`, `hump` (a bridge), used elsewhere too | the same |
| `src/areas/delta-things-camp.js` | Lantern Island with its searchlights; Cutgrass with its nets | the same |
| `src/areas/delta-things-temple.js` | Hundred Steps: built in numbers of its own and drawn out (`scale`) at the end | the same |
| `src/areas/delta-things-works.js` | docks, hulls, cranes, sparks in VEIL's hall behind the Long Veil (`delta-cave.js`; without that file nothing is built) | the same |
| `src/areas/delta-life.js` | landings, herons' places, the country's own fishermen, charcoal burners, fireflies, what is heard (`HEARD`) | the same |
| `src/areas/delta-kit.js` | the desert's shapes, a third darker (the light between green walls is weak) | the same |
| `src/delta-boats.js`, `-fires.js`, `-gleam.js`, `-people.js`, `-birds.js`, `-watch.js` | the systems: one draw each (boats: one for each kind that is in the picture, and one for all wakes) | page |
| `src/delta-air.js` | light and haze for them, as the land has them (`LIT`, `lightFor`), instanced lists (`many`, `sent`), `lens(camera)` | page |

## What a mission asks for (all on `game.scenery`, all with `?.`: none of it is there in Node)

- `boats.put(kind, { x, z, h, v, deep, lamp, nets, load, wave, paint, crew })` -> a boat that is moved by writing into it; `b.y` tells the water it lies on. `nets` (1 covered, 0 bare) and `wave` move by themselves in half a second. `load`: 'catch', 'crates', 'guns', 'people'. `burn` 0..1, `down` 0..1 (gone under), `show`. `boats.drop(b)`, `.clear()`, `.own(false)` (the country's own go home), `.seafire(k)` (how brightly stirred water glows at night; the deeper a boat, the longer and brighter its wake).
- `fires.put({ x, z, y, wide, high, smoke })` -> f, `f.k` 0..1; `fires.line(points, { every, wide, high, smoke })`: a front; `.drop(f)`, `.clear()`.
- `herons.sit([{ x, z, n, near }])`, `.rise(i)`, `.gone()`, `.told = f`; `birds.over([{ x, z, y, r }])`, `.start(i)`, `.gone()`.
- `watch.put([{ x, z, h }])`, `.spots`, `.lit(i, k)`, `.fall(i)`, `.gone()`; `ropes.put([{ ax, az, bx, bz, y, rags, bridge }])`, `.at(i, t)`, `.cut(i)`, `.gone()`. Built as they are asked for.
- `market.lamps(k)`, `.people(k)`; `camp.lamps(k)`, `.tower(i, { on, x, z, dead })`, `.people(k)`, `.plane(on)`; `cutgrass.open(t)` (six seconds), `.now`, `.lamps(k)`; `temple.people(k)`, `.spots`; `works.lamps(k)`, `.sparks(k)`, `.ships[i].hit`.
- `heard`: { jungle, jungleNight, frogs, greatFall, market } 0..1: audio.js plays `jungleLoop`, `jungleNightLoop`, `frogsLoop`, `greatFallLoop`, `marketLoop` by them as soon as src/sounds.js has these names.

## How it is done, and what went wrong

- A boat's shape says of every corner which part it belongs to (`aPart`: net, load, somebody, his arm); the shader (put into the towns' own by `boatLook`: it looks for the line `  vTint = aTint;`) hides what this one has not, draws the net back and sets it down on the water. A new kind: a shape in `shapeOf`, a line in `BOATS`, `MOST`, `SEE`.
- A wake is laid along the way the boat came (20 points, kept in the script), so it bends as she does. A boat that is set down elsewhere (90 m and more) has a new one.
- Lamps over water: `gleam.lamp` (the streak only; the lamp itself is `kit.lamp`), `gleam.own` (lamp, streak and pool, all of them dimmed by a group's `k`: the camp's), `gleam.air` (lit air over a place), `gleam.moving(put => ...)` every frame. The streak is the lamp turned over in the water, laid where each corner is seen: a flat card on the water was as wide as a road from near by.
- The temple is in the land's heights a little under what is drawn: that is what stops an aircraft and a shot, and what throws its shadow. Whoever changes its size changes `TEMPLE` and nothing else; its bare place (`BARE` in delta-shape.js) must reach 10 m past its foot.
- `kit.heightAt` gives the heads of the trees where the forest stands: `floorAt` (delta-shape.js) is the ground.
- Looked at with `tools/areareal.chrome.mjs`; what moves by itself stands still there: step `kit.every` by hand (docs: the head of `tools/deltapics.py`).
- Checks: `node tools/deltathings.node.mjs [part]` (triangles, numbers that are none, steps), `node tools/deltaglsl.node.mjs` (every shader compiles).
