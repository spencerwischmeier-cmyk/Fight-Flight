# What stands, floats, flies and sounds in Smokeholm (act 6), and missions 54 and 55 (WORKS, round 43)

The land and its lava are LAND's (`src/areas/fire-shape.js`, `fire-lava.js`), skies, ash and eruptions SMOKE's (`fire-sky.js`, `src/eruption.js`, `src/ash.js`), the Bellows FORGE's; this is the rest. Metres from the country's middle everywhere (x east, z south), heights over the sea; `h` is the game's heading in radians: toward (-sin h, -cos h); `a` a builder's turn: its own u lies along (cos a, sin a), v along (-sin a, cos a). Nothing of it is fetched before the country is.

| File | What is in it | Runs in |
| --- | --- | --- |
| `src/areas/fire-things-plan.js` | where everything stands: `WORKS` `HALL` `ROWS` `QUAY` `KILN` `GREYLING` `PERCH` `BATTERIES` `ROADS` `BUCKETS` `HEARTH`; `LEVEL` and `WET` (level ground and deep water asked of the land), `trod(x, z)` for its paint | everywhere: plain numbers, **no imports** |
| `src/areas/fire-solid.js` | `solid` (round), `box`: what is hit; `over` is part of AREA.over. A thing's `top` may be written (0: it has fallen) | everywhere |
| `src/areas/fire-kit.js` | the shapes: the Highstair's and `T.hull` `T.superb` (ships), `T.turf` (a house of Greyling), `T.pylon` `T.boom` (towers and arms of true beams), `T.truss` `T.gallery` `T.saw` `T.heap`; `T.finish(name, see, lights, { mat, soot, floor })` hangs a place up with the light of what is molten on it; `frame(place)` | page (Node: tools/firethings.node.mjs) |
| `src/areas/fire-things.js` | `build(kit)`: the systems (`ready`), then a place after the other (`PARTS`) | the same |
| `fire-things-works.js`, `-quay.js`, `-greyling.js`, `-hearth.js`, `fire-life.js`, `fire-ships.js` | foundries, their districts, gas mains, the Rows; Hammer Quay, Kiln, the batteries' rings, road and buckets; Greyling and the Perch; the outside of the Bellows; lorries, birds, seals, buoys, what is heard; ships as shapes | the same |
| `src/fire-molten.js` | what is molten and is not the land's: channels, moulds, panes with fire behind them, doors, the sheet that floods a foundry; `bake` lays its light on whatever stands beside it (a number a corner, `aHot`), `emberLook` puts that into the towns' shader and lets a place fall (`uFall`) | page |
| `src/fire-fleet.js` | ships that move: act 4's boats (`src/delta-boats.js`: wakes, fires, rolling) with this act's kinds | page |
| `src/fire-birds.js`, `src/ash-walls.js` | seabirds; walls of ash seen from outside (54) | page |

## What a mission asks for (all on `game.scenery`, all with `?.`: none of it is there in Node)

- `works`: `list[i]` { n, x, y, z, a, spots: [[x, y, z, 'hall' | 'furnace' | 'crane' | 'chimney' | 'gate']] }, `flood(i, k)` (written as it goes: the sheet of lava runs in from the west up to k 0.6, fires from 0.3, it falls from 0.4 on, at 1 it lies there and nothing of it is hit any more), `k[i]`, `whole()`, `lamps(k)`.
- `rows`: `people(k)`, `wave(k)`, `run(k)`, `lamps(k)`. `quay`, `kiln`, `batteries` ([{ i, x, y, z, h }]), `buckets.at(s)`, `buckets.stop`, `road.own(on)`.
- `hearth.fall(k)`: the ten cranes go over into the crater one after the other, their ropes are gone at once; `hearth.lamps(k)`.
- `greyling`: `lamps(k)`, `lanterns(k)` (everybody with one), `mole(k)` (how many stand on it), `people(k)` `wave(k)` `run(k)`, `boats[i]` { x, z, h } to be moved, `home(i)`. `perch`: `lamp(k)`, `wave(k)`, `drum` (how fast it turns).
- `boats.put(kind, { x, z, h, v, deep, burn, down, ramp, heel, tip, lift })`: landing, ore, tanker, coaster, trawler, tug, freighter (its `ramp` over a half: the ring's chains are gone), ring (about its own middle). `boats.drop(b)`.
- `birds.leave(true)`: every bird goes, before the mountain blows; `leave(false)`: back. `fires` as in the delta. `ashWalls.put(lines, way, { high, wide })`, `.k`, `.flash(x, z, k)`, `.clear()`.
- `heard`: foundry, quay, holm are written by fire-life.js; the other names by whoever has them.

## How it is done, and what went wrong

- A painted lattice (kind 19 with a number) is mostly air from far off, the more the taller its bays: a crane with bays of twenty metres was not there at all from two kilometres. What has to be seen from miles is made of beams (`T.pylon`, `T.boom`).
- A material of one's own keeps `kit.mesh`'s order (only what is in the picture is drawn) if it says `kit.list.at(-1).still = true` (`T.finish` does).
- Walls and concrete look twice as pale by lava light as by day: the Works are built at 0.6 of their colours (`soot`).
- `kit.heightAt` is the land without what grows on it (the Newborn stands there always): a boat near it needs `lift`.
- Checks: `node tools/firethings.node.mjs [part]` (triangles, numbers that are none, steps; STANDIN=1 without the land). Looking: `AREA=fire node tools/areareal.chrome.mjs`.

## 54 Follow My Lights (`src/mission-followlights.js`)

Three flying boats fly down the way he came (`way`, a trail of points; each keeps its distance behind him along it, `BACK`). The first sees him `N.sight` metres off and before it; else it holds its heading for `N.hold` seconds, then they are blind and turn on the spot until he is before them again. Five walls of ash across the way (`GAPS`: metres across the walls and along them, `cw`), a fishing boat with a lantern on each side of a gap; `ash(m, y)` are the plain numbers, SMOKE's banks and `ash-walls.js` the picture, and over `LID` there is nothing but ash. Part 4: the third is hit by lightning (`_stray`), nobody sees where she is (`f.lost`: hud.js), only her flares. Part 6 begins behind the white veil in blue noon; the film looks back at the wall.
A boat that has had enough goes down on the water (`down`), nobody dies; two of them and it is lost.

## 55 Born at Noon (`src/mission-born.js`)

`on(u, v, y)`: the freighter's own metres into the world, the same sum as the picture's shader. Escorts are the fight's ships, her guns and chains are targets that ride on her (`_ride`). The sea's jets are SMOKE's (`volcano.jet`), said four seconds ahead by white water and a mark. `_rise`: he is put beside her and the eye flies with him while the land grows (`newborn.set`) and takes her along (`_settle`; she comes to lie along the crest of the western rim, `REST`). `_loose`, `_roll`: the ring rolls down the slope as it lies there. Through the ring: 700 points.
Shots: `SHOTS=./worksshots.mjs ONLY=lift TAG=lift node tools/act6real.chrome.mjs` (convoy, lift, ring; dark, stray, light).
