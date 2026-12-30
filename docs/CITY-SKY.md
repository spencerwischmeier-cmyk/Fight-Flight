# Halcyon: skies, the city's light, the Hush, fireworks, the people's lights (LAMPS, round 44)

| What | Where |
| --- | --- |
| Ten skies (and `openmorning`, `crownmorning`), their grades, the fog's lie | `src/areas/city-sky.js` (plain numbers, runs in Node) |
| The light of the city, quarter by quarter, and what every shader of the city reads of it | `src/city-light.js` (runs in Node) |
| What ties sky, lights, fog, fireworks and flashlights to the country | `src/areas/city-air.js` |
| The Hush: no lock, no radar over a dark quarter; what is seen of it | `src/hush.js` (Node), `src/hush-show.js` |
| Fireworks: the shells as numbers; their picture | `src/fireworks.js` (Node), `src/fireworks-look.js` |
| The people's lights: who points at whom; their picture | `src/people-lights.js` (Node), `src/people-lights-look.js` |

**Skies.** 61 `rushhour`, 62 `noon`, 63 `festival`, 64 `downpour`, 65 `goldenhour`, 66 `highdawn` turning into `openmorning`, 67 `leaden`, 68 `candlepower`, 69 `seafog`, 70 `crownnight` turning into `crownmorning` (`game.scenery.changeSky('crownmorning', 40)`). `night`, `dawn`, `dusk`, `overcast`, `storm`, `mist` stand for festival, rushhour, goldenhour, leaden, downpour, seafog.
Brightness, mean of the lower half of 844 x 390 (`tools/smokebright.py`): by day 105 to 145; by night, over open water and in a street: festival 52 and 77, downpour 45 and 68, crownnight 66 and 91, candlepower 45 to 63 (a blackout: the lead wanted its ground nearly black, so it is under the 60 a night was to have). Judge the lamps of a night at three pixels a point (DPR=3): at one, every far window looks fat. Lift the dark with the grade's `black` and `power`, not with more moon.
What lights a cloud from below is `cloud.thin` with `glow` (not with `kind: 'few'`: there `thin` is a sheet of cloud of its own); city-air.js takes it down as quarters go dark.

**The city's light.** `game.scenery.city.lights` (head of src/city-light.js says all): `set(quarter | 'all', k, seconds, [x, z])` runs a wave of dark or light through a quarter from a place; `at(x, z)`, `of(quarter)`; for the boss six round `patch`es, a `ring`, `all`, `back`. A shader takes `...lights.uniforms` and `LIT_GLSL`, and multiplies by `cityLit(p)`, asked once a house or a block. **`uCityNight` is 0 to 1**, already a sixth of itself while there is day in the sky: the game's own lamps go up to 7, and read as they were they floodlit the whole city and burnt the streets orange at breakfast. `least`: at least so much whatever the sky says (the end of 69).
Where the lamps are out the night's own light goes as well: `cityBlack(lit, alb)` is what is left of it on a colour (pale roofs, sand and paving lose most: they read as snow), `cityOut(lit)` how much it is out. The lights are all lit again when a mission ends, never when one starts (that undid what a class had just darkened).
The light of the two strongest bursts on a wall or a roof: `cityFlash(p, n)` (FLASH_GLSL).

**The Hush.** Every class that is a `Halcyon` has `this.hush` and need do nothing: where `lights.at` is under 0.4 and he is less than 900 m up, nobody locks on anybody (`combat.hidden`, the player's two kinds of lock, `_shaken`), jets and guns farther than 2,300 / 1,700 / 1,300 m have no box and no blip (`e.unseen`, given back by itself; whoever is unseen for the mission's own reason is left alone). `e.shone` (0 to 1): light on him; over 0.35 he is marked whatever the dark says, over 0.95 he can be locked. `off`, `high`, `reach`, `marks`, the class's `hushed(on)`. Test: `node tools/act7hush.node.mjs`.

**The fog of 69** is one of the game's own clouds, laid only where water is (`FOG.lies`), 40 to 60 m thick. `scenery.fog.tear(x, z, r, k)` each frame opens a hole (uniforms uTear in the clouds' field, src/shaders.js, and the same in World.cloudAt): six at a time; `fog.at(x, z, y)`.

**Fireworks.** A shell is five rows of numbers; every star's way (drag, fall, wind) is worked out in the vertex shader, 200 stars a shell, 18 shells, each star a line of three pieces. Two draws (sky, water) of 9 to 10 thousand triangles at the most, one of smoke, one of the crowd's small lights, none while nothing burns. In the water a star is drawn where the water shows it (between eye and mirror image, at the water's height), so quays and ships stand before it.
What went wrong on the way: a ball whose stars all fly alike is a rosette (their speeds and ways are thrown by dice, their tails broken into sparks); a star close to the eye was a white beam (never wider than a two hundredth of its distance); the light in the air round a burst was a gray wall as soon as he flew into it (gone within one and a half times its width).

**The people's lights.** 3,400 lamps on roofs, at the sides of the avenues and on boats, from the city's own plan; `k`: what share burns, `spread`: how far out, `follow([...])`. Which of six men each follows, how its hand shakes, how long it reaches is worked out on the chip; one draw, 14,000 triangles with all of them. How many reach a man is counted in the script six times a second (`shine`). Nothing of them within 150 m of the eye, and the more there are the fainter each one is: else the whole picture goes white.

Looking at it: `AREA=city node tools/areareal.chrome.mjs ...` for skies; `SHOTS=./act7-lamps-shots.mjs ONLY=beat,finale,end,first,offer,all TAG=s COLS=4 Q=best node tools/act7real.chrome.mjs` for the moments of 63 and 68; `tools/act7cost.mjs` for what a frame costs.
