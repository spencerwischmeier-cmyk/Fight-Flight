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
| `src/areas/desert-river.js` | the river: a ribbon that carries its own measures, water, bars and banks drawn in its shader | page |
| `src/areas/desert-life.js` | smoke, steam, dust devils, lorries' dust (one draw), birds (one draw), Tamar's palms (one draw), how loud the desert's three loops are | page |
| `src/areas/dust.js` | the sandstorm: `game.scenery.dust` | page |
| `art/desert-ground.webp` | sand, STONES (heights, not light: see The ground), gravel plain with its dry beds, salt, as greys: `python3 tools/bakedesert.py` (a minute) | |
| `art/pic-*.webp`, `pic2-*` of act three | what the pages show behind each mission: `tools/desertpics.py` says how to take them again | |

## The shape

- `first()` is the land before the rain: plains (`LEVELS`), the tableland round the canyon's line, lone tables and hills (`LONE`), Cairn Ridge, the coast (`inland`).
- `making()` rains on it: on grids of 160, 80 and 40 m every square's water finds its way out (lowest first: `floodSome`), gathers (`gather`) and cuts (`wear`), hard beds slower than soft ones, hills faster than tables, half as fast within 700 m of the canyon. The grid is a bent one (`bend`), or streams would run along its lines. 1.3 s; the page does it in LAND's threads, Node at the first height asked.
- `height()` lays over that, point by point: crinkles in rock, the beds (`BEDS`, `stepped`: cliffs and benches at the same heights in every wall), the canyon's walls from its line (`LINE`: width and floor), the salt (`saltOut`), dunes (`dune`, `lane`: the lorries' way is left free), pillars, level pads (`PADS`), roads (`ROADS`: never steeper than 1 in 9). About 0.3 us.
- To move a place: change `PLACES`, `LEVELS` and whatever list it has, then `node tools/deserttest.node.mjs` (flies the canyon at 500 knots, measures walls, pillars, roads, salt) and `node tools/desertmap.mjs shots/x.png x z metres [pixels]` (a picture of any piece from above in three seconds, no browser).

## The ground

`ground()` gives sand, rock, gravel, salt; `WORDS` mixes them once more softly (sand thins out over gravel, salt has a brown wet edge), and draws what must be sharp at any distance: the runway and its ways, the strip at Tamar, the arch's shadow and the sheds', sand running before the wind (`uBlown`), the salt's wide net as seen from high up, lit rims under a low sun. Then what one sees from close to: stones and cracks (`STONES`: the second quarter of the picture is a map of heights, asked twice, a step apart toward the sun, at 37 m and at 8 m to a tile: so they are lit from where the sun stands, and throw nothing under an overcast sky), ruts, the burnt ground under the flares, the yards of Ninewells and Kettle Point, all of Fort Tamar's oasis (trodden earth, the green belt, crooked gardens with ditches, the pool: `gloss` 1.7 is water), and the salt that breaks round Old Patience (`uBigAt`, a box: a storm is round and breaks nothing).
The Organ is one bed as thick as a cathedral over thin ones: `bedsOf` (handed to the land's shader as `glsl.beds`: metres added to the height as the beds read it), and joints from top to bottom.
`LIGHT` is laid on after the sun: what the sunlit ground throws back up into rock and slopes (without it shade is black, and no canyon looks like that), the dust at the storm's foot, the two flares, lamps in pools (`POOLS`). `uBounce` among the country's `uniforms` does the same for bushes and stones (scatter.js). A GLSL comment may hold no backtick: it ends the string, and nothing says so but the browser.

## Skies

`SKY` is laid over the skies there are while the country is up (`skiesOver` in `src/scenery.js`, on `area:change`): no rain, no cloud caught on hills that are home's, no northern lights. `air` is how thick the haze is, times the sky's own. Dawn's sun stands at 82 degrees, 5.4 up: whoever comes from the west sees things black against it. A country's sky may have a name that home has not (`dust`).

## The storm

`game.scenery.dust.wall({ x, z, dx, dz, half, long, high })` every frame, `off()` at the end (three seconds without a word end it too). `inside` 0 to 1, `sight` in metres. A closed skin of 5,000 triangles with 150 round heads of dust on it, standing 430 m inside the storm's true edge, for it bulges; the haze begins 330 m before that edge and is whole by 70 m inside, so that nobody ever sees through the skin as he passes it. Near by its folds go under in one colour (`hang`), and the ground at its foot under the same (desert.js, `LIGHT`). Its shadow is `castBig`, round, two kilometres of it on the side away from the sun. Inside, the haze every shader has is thickened (`world.sand`, over `World.setMurk`; reckoned for how low the land lies there, so that `sight` is what one sees: 420 to 1,370 m), the clouds thinned, the eye darkened and warmed (`post.dim`), 230 grains fly past, half of them dark, and 24 rags of thicker dust in a box of 900 m. No dust devils while it stands.

## What stands there

`shapes(kit)` in `desert-kit.js` is the towns' kit (`src/town-near.js`: every face has metres and a kind that the town's paint knows: 2 a wall with windows, 12 rough wall, 14 glass, 15 ribbed sheet, 19 steel or, with a number, a lattice) plus `bar`, `tube`, `tank`, `lattice`, `mud`, `palm`, `road`. What moves is moved by the chip: kinds 20 (a pump's beam) and 21 (a car of the train, or a lorry: `uTrain`, fifteen cars and then seven lorries; built about nought, that is about 32,768, which the shader takes off again: until round 34 it did not, and there was no train to be seen). Lorries go from Tamar over the ridge road and along the pipe, each with its dust. Lamps in the town, at the wells and in the harbour have each their own hour (`phase` without `blink`): at dusk they come on one by one.
Thirty draws, 100,000 triangles in all, hung with the distance each is seen from; no builder takes over 5 ms at a time (`yield`, `T.doneSoft`). `node tools/desertthings.node.mjs [part]` counts them, finds numbers that are none and what lies under the ground (`T.shadow` draws in the frame it finds: `T.put` first); `node tools/desertglsl.node.mjs` compiles the desert's own shaders.

The birds: doves over the pool, gulls at the jetties, vultures over the canyon, and a flock that stands on the salt in the way of Old Patience and goes up when she is a mile off, or he comes over low.
What is heard: `game.scenery.heard` = { sand, flares, dunes }, 0 to 1 (audio.js has a loop for each as soon as src/sounds.js has it).

