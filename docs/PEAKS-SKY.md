# The Highstair: sky, cloud, mist, weather and the air itself (SKY, round 36)

| What | Where |
| --- | --- |
| Eleven skies, their grades, the map of the sea of cloud | `src/areas/peaks-sky.js` (plain numbers, runs in Node) |
| How ground, trees, buildings and lamps go into the sea of cloud and come out of it | `src/areas/cloud-sea.js` (two pieces of shader; used in land-shader.js, scatter.js and, for built things, scenery.js) |
| Mist in strips, mist on the lakes, smoke that lies flat, snow off the ridges, the two banners, the breath of the pass | `src/areas/peaks-air.js` (two draws, 500 triangles) |
| Lift, sink and thin air | `src/high-air.js` (`game.scenery.air`, `flight.air`) |
| Snow over a country | `snows` in a sky, src/storm.js |

**Names.** 41 `firstlight`, 42 `clear`, 43 `thin`, 44 `sleet`, 45 `lakemist`, 46 `cloudburst`, 47 `lantern`, 48 `haze`, 49 `blizzard` turning into `greymorning` (`game.scenery.changeSky('greymorning', 60)`), 50 `redsnow` (its morning after: `firstlight`). `noon`, `overcast` and `night` stand for `clear`, `sleet` and `lantern` here.

## The sea of cloud

It is the slab of src/world.js, no new draw and no new pass: a sky whose `cloud` has `sea: 1` and lays its own map (`lay`, a generator; `lies`: which places have cloud). The map covers the world once and stands still, so it can be laid metre for metre over the country: `holed` (everywhere but over the Door), `outer` (only behind the ridges: the Stair and the Ladder lie open), `west` (that, and the Hollow Glen up to Nine Bells full to the brim), `whole`. Foot 1,240 m, top about 1,600; under `thin` 1,880 and 2,350, so that only summits stand out; under `lantern` 1,130. As numbers: `SEA`.

What had to be learned, for who makes the next one:
- **The land in it.** Elsewhere all cloud on a line of sight counts as before the land. `throughSea(col, p, dist)` works out how much of the way to a point leads through the slab, and takes the cloud's own picture for its colour. `uCloudSea` = foot, top, how much it dims what is under it, 1. All of it is off (w 0) everywhere else.
- **Net and tiles.** Three things drew a grid on it by a low sun: the lattice of the big noise and of the fine one (both read aslant now: `aslant` in shaders.js, `_aslant` in world.js, the same sum), and the byte that holds a cloud's height, 20 m a step (`finely` in sky-clouds.js puts the rest of the height into the third byte, which inside of cloud has nothing to say).
- Everything finer than about five points of the map (640 m) is evened out in `lay`; the small knobs come from the noise.
- From below it is a grey lid whatever colour the morning has, and the air under it is grey too (land-shader.js, `vUnder`).
- The fight's own questions (`World.cloudAt`, `cloudBetween`) see the same sea: who is in it is hidden, missiles lose him.
- The burner's glow in the mist is a third of what it is elsewhere (cloud-wake.js, wherever `game.scenery.air` is): he goes through it again and again.

## The air

`game.scenery.air.at(x, y, z)` (the WORLD's metres) gives `{ lift, thin }`: metres a second upward (at most 28; at worst 14 down), and 0 to 1 for the thin air from 2,600 to 3,600 m, where his turns grow a fifth wider. The wind blows from west-south-west (`WAY`): west faces lift, east faces press. Nothing under 60 m over the ground, no sink under 160 m nor where the land ahead stands as high as he does. How hard it blows under each sky: `BLOWS` in peaks-air.js. The first time in a flight a short word says what it is (three flights long, then he knows). A mission may add its own on top (43 does); it need not call anything.

## Brightness

Mean of the lower half of the picture, sky left out, 844 x 390, on the real chip (`node tools/areareal.chrome.mjs`): by day never under 80 (82 in the shade of the Door at noon, 85 at Stairfoot under the cloud), by night 71 (`lantern`, on purpose: the lanterns have to shine) and 116 (`blizzard`). Snow is nine times as bright as the woods: lift the dark with the grade's `black` and `power` (end of peaks-sky.js), never with more light.

Tools: `tools/skyfly.chrome.mjs` flies through a sky on the real page and takes pictures on the way; `tools/highairtest.node.mjs` (add `land` for the real country).
