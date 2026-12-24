# Scenery: the skies, the islands and the airfield, for the other parts

## Skies

`game.scenery.setSky(name)` changes the whole world's light: sky, sun or moon, sea, clouds, land and the jets.

| Name | What the player sees | Its clouds | Lamps |
| --- | --- | --- | --- |
| `dusk` | the sky the game starts under: a low red sun ahead of the start, long shadows (the default) | scattered and tall, from 1,400 m to 6,400 m, over a third of the sky | on |
| `dawn` | a low gold sun on the opposite side, cooler and clearer, pink away from the sun | thin broken sheets high up, 4,000 to 4,600 m, half as solid | dim |
| `noon` | a high sun to the right of the start heading, blue sky, deep blue water with glitter | fair-weather heaps about 2 km apart, 1,400 m to at most 3,000 m, a quarter of the sky | off |
| `overcast` | flat grey light, no sun to be seen, a dark sea | one low grey deck, 1,400 m to about 2,500 m, with rifts over an eighth of the sky | on |
| `night` | a moon low ahead and to the right of the start heading, stars, its path on the water | few (half of dusk's), tall, silver-edged | full |

- Each sky has its own clouds, and the fight's cloud questions (`world.cloudAt`, `world.cloudBetween`, so hiding and
  lock-on) read the same map and numbers the picture is drawn from: under `overcast` the deck hides what is above
  it, under `dawn` there is nothing to hide in below 4,000 m.
- `game.scenery.setHomeSky(name)` chooses the sky for free flight and the title screen (`'dusk'` until chosen). It
  is kept on the device (`game.store`, key `scenery.sky`), shows at once on the title screen and in free flight
  (so a switch in the pause menu works as it is pressed), and returns false for an unknown name.
  `game.scenery.homeSky` is the current choice; news `sky:home` (name). A mission keeps its own sky while it is
  flown; the choice is there again when it ends.
- `game.scenery.prepareSky(name)` works a sky out ahead of time without changing to it, a little each frame (its
  clouds, the hills' shadows an island a frame, then its table of colours in one block of 0.1 to 0.4 s on the build machine).
  Call it when a briefing opens and `setSky` at the start of the flight then takes a few hundredths.
  `game.scenery.preparing` is how many steps are still to do.

- `setSky(name)` returns true, or false for a name it does not know (the sky is left alone). The first use of a
  sky took 0.17 to 0.43 s on the build machine, depending on how busy it was (its colours are worked out in one
  block of arithmetic, the hills' shadows redone, the jets' reflections repainted); after that it is kept and
  changing to it takes a few hundredths. Not measured on a phone. Call it as a flight
  starts (`mission:start` or `begin`), not every frame.
- `game.scenery.sky` is the current name, `game.scenery.skies` the list, `game.scenery.skyMs` how long the last
  change took. News: `sky:change` with the name.
- When flying ends (`end`) the scenery goes back to the home sky by itself, and a mission that wants another sky
  asks for it each time it starts.
- `?sky=night` in the page address makes that the home sky for this visit, for looking at one.
- Brightness is set by the light, not the camera: the exposure never changes, so flames, tracers, explosions and
  the flat display look the same under every sky. No sky costs more per frame than dusk, except that `night`
  works out stars for the pixels of open sky (arithmetic only, no extra texture reads).
- The presets are plain numbers in `src/sky.js`, one block each; the comment at the top says what each number
  does. A new sky is a new block there (and a line in the table above).

### How a sky is put together (for the next scenery bot)

`setSky` in `src/scenery.js` does six things, in order: `atmo.use(name, preset)` (`src/atmosphere.js`: the table
of sky colours, the sun's direction and the ambient light, changed in place and kept by name);
`world.applyAtmosphere(preset)` (`src/world.js`: the numbers the sea, sky and cloud passes read, including the
disc, stars, the high cloud sheet, the water colour and the glitter); the land's light and the hills' shadows
for the new sun; `world.setClouds(map, look)` (the sky's own weather map, made by `src/sky-clouds.js` from the
preset's `cloud` block the first time and kept, and the three numbers lift, dense and fill that the cloud pass,
the jets' own cloud lookups and `cloudAt` all read from `world.field.uCloudLook`); the brightness of the lamps
(the preset's `lamps`); and `jet.skyChanged()` (the one line added to `src/jet.js`) for the jets' reflections. Dusk is
never worked out again: it is the sky built at start-up, kept, and `tools/sceneryskytest.node.mjs` checks that it
comes back to the last digit. The camera's exposure is not touched. Checks: `node tools/sceneryskytest.node.mjs`
(22 checks, plain Node) and `flock /tmp/chrome.lock node tools/scenerytest.chrome.mjs` (the real game under
every sky, with pictures in `shots/`).

A sky's clouds are a `cloud` block in `src/sky.js`: `kind` ('towers' is dusk's own map, 'few' keeps only the hearts
of dusk's biggest clouds, 'puffs', 'sheet' and 'deck' are built from the tiling noise), `clear` and `whole` (the
share of the sky with no cloud, and the share short of full cover), `thick`, `lift` (metres above 1,400), `dense`
and `fill`. The layer is still drawn between 1,400 m and 6,400 m only, so a lifted cloud must fit under 6,400 m.
`tools/scenerybasetest.node.mjs` checks every sky's cover and that `cloudAt` agrees with the map.

Known limits: the moon is a plain disc; the jets' reflections of the sea use `src/jet.js`'s own water colour;
dawn's sheets are faint from below; the overcast deck sits on Harrow's summit (1,380 m); nothing has been
measured on a phone.

## The airfield on Harrow

`game.scenery.base` is `{ x, y, z, height, heading, island, length, parts }`: the middle of the runway, at
(38000, 31280), 27 m up (`y` and `height` are the same), on Harrow's south-east shore, 14.3 km from the start.
`heading` is the way the runway lies (radians, 0 along +X; the sea end is the other way), `length` 1,000 m. It is
null with `?islands=0`.

- `base.parts` is `[{ kind, x, y, z, h, r }]` in world metres: `y` is the height of the middle of the thing above
  the sea, `h` how tall it is, `r` about how far it reaches. Kinds: 1 `runway`, 3 `hangar`, 1 `tower`, 1 `radar`,
  3 `tank` (fuel), 4 `hut`. Nothing is taller than 27 m, and the jet is held 40 m above the ground, so it cannot
  fly into them. They are scenery only: nothing can be hit or destroyed yet.
- The ground is levelled under it when the game starts (`levelPad` in `src/island-shape.js`), before anything is
  shaded or drawn, so `heightAt` gives 27 m all over the pad and the hill behind is cut back to a rock face.
- The paving (runway, taxiway, apron, their paint) is not geometry: Harrow's own land shader paints it onto the
  level ground from the numbers in `src/base.js` (`FIELD`), so it cannot flicker against the ground and fades
  properly with distance. The buildings and the lighthouses are one mesh (`built`, about 800 triangles) drawn with
  the land's shader, so haze, cloud and every sky treat them as land. Every lamp is one set of points (`lamps`,
  about 100): white down both sides of the runway, green at the sea end, red at the far end, flashing approach
  lights toward the sea, blue along the taxiway, red on the tower, dome and tanks. Two draw calls in all.
- `game.scenery.lighthouses` is `[{ island, x, y, z }]`: one on a headland of Harrow, Stonewake, Lantern Atoll and
  Kiln Head, each with a slow flash that shows from far off at night. `game.scenery.lamps` is how many lamps there are.
- To add a building: a line in `PLAN` and a shape in `buildField` (`src/base.js`); lamps in `fieldLamps`.

## The islands

Six islands, grown by code from fixed seeds (the same every time). The world repeats every 65,536 m; all of the
answers below know that, so give them any x and z.

| Name | Kind | Middle (x, z) | Across | Highest ground |
| --- | --- | --- | --- | --- |
| Harrow | one big mountain | 36200, 28400 | about 9 km | 1,380 m |
| Stonewake | tableland, sheer cliffs on the sunward coast | 25350, 12750 | about 4 km | 424 m |
| Lantern Atoll | ring of reef and sandy islets round a lagoon | 20700, 31300 | about 2.5 km | 11 m |
| The Tines | seven sea stacks | 31300, 23300 | 1 km | about 180 m |
| Gull Rocks | low rocks | 27200, 48600 | 1 km | 31 m |
| Kiln Head | small tableland with sunward cliffs | 19000, 47800 | about 2.5 km | about 360 m |

The jet starts at (25600, 38400) heading for the sun: open sea ahead, Harrow 14.5 km off to the right, the atoll
8 km to the left, Kiln Head 11.5 km behind. No land stands taller than the bottom of the clouds (1,400 m).

## What `game.scenery` gives

- `heightAt(x, z)`: metres of ground above the sea; 0 over water. Fast (a look-up in a grid), fine to call for every
  enemy jet and missile every frame.
- `landBetween(a, b)`: true when land blocks the straight line between two points (`{x, y, z}` each). For lock-on,
  missiles and "can the enemy see me". Up to 96 look-ups, so use it for a few lines a frame, not hundreds.
- `islands`: `[{ name, kind, x, z, radius, land, peak }]`: `x, z` the middle, `radius` half the side of the square
  the island sits in (sea included), `land` how far the land itself reaches from the middle (for drawing it on a
  radar), `peak` its highest ground.
- `ships`: empty for now. `setWeather()`: does nothing yet (the skies above are the weather for now).
- News: `scenery:ready` once, when the islands are in place; `sky:change` (name) whenever the sky changes;
  `sky:home` (name) when the player's own sky for free flight is chosen.
- `world.onRender = (camera, time) => ...` (in `src/world.js`) is the scenery's own hook, called once a frame just
  before anything is drawn; it holds one function, so do not take it over.

## Keeping things out of the ground

- The player's jet: `flight.ground = (x, z) => height` is set by the scenery; `src/flight.js` holds the jet 40 m
  above whatever it returns, and lifts the nose when the ground rises ahead.
- Enemy jets (`src/combat.js`, not done yet): each frame, `const g = game.scenery?.heightAt(e.pos.x, e.pos.z) ?? 0`
  and keep `e.pos.y` above `g + 60`; to steer round a mountain rather than over it, look a few seconds ahead with
  `heightAt(e.pos.x + e.vel.x * 3, e.pos.z + e.vel.z * 3)` and pull up or turn when that is above the jet.
- Missiles and gun rounds: blow up or stop when `pos.y < heightAt(pos.x, pos.z)`.
- Spawning: skip a spawn point when `heightAt` there is above the height asked for.

## Switches

- `?islands=0` in the page address leaves the sea empty (no meshes, no ground).
- `game.scenery.look.amb` and `.sun` scale the skylight and sunlight on the land (for tuning; each sky sets them
  from its `landAmb` and `landSun`, both 1 at dusk).
- "Smoothest" draws the land from every other grid point: about 14,600 triangles instead of 56,300.
