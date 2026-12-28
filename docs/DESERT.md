# The Cinnabar (act 3's country): how it is made

The contract for a country is `docs/AREAS.md`; this is what stands behind the desert's side of it. Metres from the country's middle everywhere: x east, z south.

| File | What is in it | Runs in |
| --- | --- | --- |
| `src/areas/desert.js` | `AREA`: the four grounds, the ground shader's own words (`WORDS`, `LIGHT`), scatter, ways, places; hands on everything missions ask for (`WELLS`, `PILLARS`, `FIELD`, `PATIENCE`, `JETTIES`, `ROADS`, `RAIL`, `ARCH`, `CANYON`, `FLARES`) | threads, Node, page: **no three.js** |
| `src/areas/desert-shape.js` | `height(x, z)` and what it is made of | the same |
| `src/areas/desert-arch-shape.js` | the arch as a sum: `over(x, z, y)` | the same |
| `src/areas/desert-sky.js` | what noon, dusk, dawn, night, overcast mean here, and `dust` | the same |
| `src/areas/desert-things.js`, `desert-kit.js` | what stands there: one function a place, one mesh each | page (Node with a stand-in kit) |
| `src/areas/desert-arch.js` | the arch drawn, in the walls' own rock | page |
| `src/areas/dust.js` | the sandstorm: `game.scenery.dust` | page |
| `art/desert-ground.webp` | sand, rock, gravel, salt as greys: `python3 tools/bakedesert.py` (a minute) | |

## The shape

- `first()` is the land before the rain: plains (`LEVELS`), the tableland round the canyon's line, lone tables and hills (`LONE`), Cairn Ridge, the coast (`inland`).
- `making()` rains on it: on grids of 160, 80 and 40 m every square's water finds its way out (lowest first: `floodSome`), gathers (`gather`) and cuts (`wear`), hard beds slower than soft ones, hills faster than tables, half as fast within 700 m of the canyon. The grid is a bent one (`bend`), or streams would run along its lines. 1.3 s; the page does it in LAND's threads, Node at the first height asked.
- `height()` lays over that, point by point: crinkles in rock, the beds (`BEDS`, `stepped`: cliffs and benches at the same heights in every wall), the canyon's walls from its line (`LINE`: width and floor), the salt (`saltOut`), dunes (`dune`, `lane`: the lorries' way is left free), pillars, level pads (`PADS`), roads (`ROADS`: never steeper than 1 in 9). About 0.3 us.
- To move a place: change `PLACES`, `LEVELS` and whatever list it has, then `node tools/deserttest.node.mjs` (flies the canyon at 500 knots, measures walls, pillars, roads, salt) and `node tools/desertmap.mjs shots/x.png x z metres [pixels]` (a picture of any piece from above in three seconds, no browser).

## The ground

`ground()` gives sand, rock, gravel, salt; `WORDS` mixes them once more softly (sand thins out over gravel, salt has a brown wet edge), and draws what must be sharp at any distance: the runway and its ways, the strip at Tamar, the arch's shadow and the sheds', sand running before the wind (`uBlown`), the salt's wide net as seen from high up, lit rims under a low sun. `LIGHT` is laid on after the sun: the two flares, lamps in pools (`POOLS`).

## Skies

`SKY` is laid over the skies there are while the country is up (`skiesOver` in `src/scenery.js`, on `area:change`): no rain, no cloud caught on hills that are home's, no northern lights. `air` is how thick the haze is, times the sky's own. Dawn's sun stands at 82 degrees, 3.6 up: whoever comes from the west sees things black against it. A country's sky may have a name that home has not (`dust`).

## The storm

`game.scenery.dust.wall({ x, z, dx, dz, half, long, high })` every frame, `off()` at the end (three seconds without a word end it too). `inside` 0 to 1, `sight` in metres. A closed skin of 5,000 triangles with 150 round heads of dust on it; inside, the haze every shader has is thickened (`world.sand`, over `World.setMurk`), the clouds thinned, the eye darkened and warmed (`post.dim`), and 230 grains fly past.

## What stands there

`shapes(kit)` in `desert-kit.js` is the towns' kit (`src/town-near.js`: every face has metres and a kind that the town's paint knows: 2 a wall with windows, 12 rough wall, 14 glass, 15 ribbed sheet, 19 steel or, with a number, a lattice) plus `bar`, `tube`, `tank`, `lattice`, `mud`, `palm`, `road`. What moves is moved by the chip: kinds 20 (a pump's beam), 21 (a car of the train), 22 and 23 (the river and its banks, drawn a little nearer than they lie). Twelve draws, 90,000 triangles in all, hung with the distance each is seen from. `node tools/desertthings.node.mjs [part]` counts them and finds numbers that are none.
