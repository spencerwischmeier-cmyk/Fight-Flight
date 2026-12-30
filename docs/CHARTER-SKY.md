# The Charterlands: skies, wind, air, the Fences' picture, the tornado (SKIES, round 45)

| What | Where |
| --- | --- |
| Ten skies (and `firstgold`, `goldenend`), their grades, the clouds this country lays itself (`layTowers`, `layPuffs`, `layMist`), what mist lies under each (`MIST_BY`) | `src/areas/charter-sky.js` (plain numbers, runs in Node) |
| One wind for everybody | `src/wind.js` (runs in Node) |
| Leaves, shafts of light, the harvest moon, far lightning, the Fences' bursts and noise, the look toward the tornado | `src/areas/charter-air.js`; soft cards and their light: `src/areas/charter-soft.js` |
| The Fences: towers, guns, rangefinders, searchlights; the Avenue of 77 | `src/areas/charter-fences.js`, `src/areas/charter-avenue.js` |
| Their bursts; what his display shows of them | `src/fence-look.js`, `src/fence-show.js` |
| The tornado: numbers; picture | `src/tornado.js` (Node), `src/tornado-look.js` |
| Doris, the cow it carries round: her shape and coat (made by `tools/cowmake.py`) | `src/cow-shape.js` (Node) |

**Skies.** 71 `frontdoor`, 72 `grindstone`, 73 `breezy`, 74 `greensky`, 75 `payday`, 76 `harvestmoon`, 77 `firstfrost`, 78 `curfew` turning into `firstgold`, 79 `bigsky`, 80 `laststorm` turning into `goldenend` (`game.scenery.changeSky('goldenend', 40)`). `overcast`, `noon`, `night`, `dawn`, `dusk`, `storm`, `mist` stand for grindstone, breezy, harvestmoon, firstgold, goldenend, greensky, firstfrost.
What went wrong on the way: a dark sky graded with the eye's own measuring (`meter`) is a pale one: for a dark lid take `meter` down, not the light; haze (`air`, `mie`) turned the plain pink from three kilometers on: by day it is a quarter to a half of the other countries'; `gap` has a second lobe opposite the sun (`wide` keeps it out); a sun's red (`sunTint`) dyes clouds and his aircraft: the red strip is `gap.pale`, not the sun.
`beams` in a sky: shafts of light side by side round a place, out of the edge of the lid. `moon`: a harvest moon with its seas, so many degrees across, instead of the disc. The small clouds of `breezy` run with WIND and turn with it (`world.blows`). The mist of `harvestmoon` is one of the game's own clouds, 85 to 98 m over the sea: `combat.hidden` knows it.

**Wind.** `WIND.x, WIND.z` metres a second it blows toward, `gust` 0 to 1, `uWind` for a shader (east, south, gust, clock). A mission turns it: `WIND.set(x, z, seconds)`; a new sky brings its own.

**The Fences' picture.** One shader for all of it: every corner says what part it is (stands, turns, turns and lifts, flash, beam), and the chip turns barrels after `uAim`. 14 towers in full within 1,500 m, the rest as forty triangles; 84 pits, 40 rangefinders, 30 lamps; only what is in the picture is sent, eight times a second. Six draws, 3,000 triangles from afar, 25,000 in the Avenue. Bursts: 250 cards in one draw, written only when new; as black as the air behind them allows (`air1`), brown or gray as they age. Searchlights by the sky (`scenery.fences.lamps(k)`).

**The tornado.** The rope is one band that turns to the eye and is lit, streaked and torn as a round thing at every point (forty pieces); its axis is the same sum in script and shader (`at`, AXIS: change both). Dust 46 cards, hay, boards, a barn door and the cow in one draw, the turning cloud with its rim and the curtain of rain in one. `scenery.twister = { list, storm: { x, z, k, y }, barn }`. While he flies round it the chase camera goes to the side it is on and stands upright (`gazer`), and the wind carries him, so nobody grays out.

Looking at it: `AREA=charter node tools/areareal.chrome.mjs out.jpg '[...]'`; `ONLY=w74 TAG=a node tools/act8real.chrome.mjs`; all shaders: `node tools/areasglsltest.node.mjs`.
