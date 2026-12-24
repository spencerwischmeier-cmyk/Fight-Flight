# Scenery: the skies and the islands, for the other parts

## Skies

`game.scenery.setSky(name)` changes the whole world's light: sky, sun or moon, sea, clouds, land and the jets.

| Name | What the player sees |
| --- | --- |
| `dusk` | the sky the game starts under: a low red sun ahead of the start, long shadows (the default) |
| `dawn` | a low gold sun on the opposite side, cooler and clearer, pink away from the sun |
| `noon` | a high sun to the right of the start heading, blue sky, white cloud, deep blue water with glitter |
| `overcast` | a grey sheet overhead with brighter breaks, flat light, no sun to be seen, a dark sea |
| `night` | a moon low ahead and to the right of the start heading, stars, its path on the water, silvered cloud |

- `setSky(name)` returns true, or false for a name it does not know (the sky is left alone). The first use of a
  sky took 0.17 to 0.43 s on the build machine, depending on how busy it was (its colours are worked out in one
  block of arithmetic, the hills' shadows redone, the jets' reflections repainted); after that it is kept and
  changing to it takes a few hundredths. Not measured on a phone. Call it as a flight
  starts (`mission:start` or `begin`), not every frame.
- `game.scenery.sky` is the current name, `game.scenery.skies` the list, `game.scenery.skyMs` how long the last
  change took. News: `sky:change` with the name.
- When flying ends (`end`) the scenery goes back to the home sky, `dusk`, by itself: the title screen and free
  flight are always dusk, and a mission that wants another sky asks for it each time it starts.
- `?sky=night` in the page address makes that the home sky, for looking at one.
- Brightness is set by the light, not the camera: the exposure never changes, so flames, tracers, explosions and
  the flat display look the same under every sky. No sky costs more per frame than dusk, except that `night`
  works out stars for the pixels of open sky (arithmetic only, no extra texture reads).
- The presets are plain numbers in `src/sky.js`, one block each; the comment at the top says what each number
  does. A new sky is a new block there (and a line in the table above).

### How a sky is put together (for the next scenery bot)

`setSky` in `src/scenery.js` does four things, in order: `atmo.use(name, preset)` (`src/atmosphere.js`: the table
of sky colours, the sun's direction and the ambient light, changed in place and kept by name);
`world.applyAtmosphere(preset)` (`src/world.js`: the numbers the sea, sky and cloud passes read, including the
disc, stars, the high cloud sheet, the water colour and the glitter); the land's light and the hills' shadows
for the new sun; and `jet.skyChanged()` (the one line added to `src/jet.js`) for the jets' reflections. Dusk is
never worked out again: it is the sky built at start-up, kept, and `tools/sceneryskytest.node.mjs` checks that it
comes back to the last digit. The camera's exposure is not touched. Checks: `node tools/sceneryskytest.node.mjs`
(22 checks, plain Node) and `flock /tmp/chrome.lock node tools/scenerytest.chrome.mjs` (the real game under
every sky, with pictures in `shots/`).

Known limits: the clouds keep the same shapes and cover under every sky (overcast is flat grey light plus the
high sheet, not a thicker cloud field); the moon is a plain disc; the jets' reflections of the sea use
`src/jet.js`'s own water colour; nothing has been looked at from the cockpit view or measured on a phone.

## A place for a base

`game.scenery.base` is `{ x, z, height, heading, island }`: the most level strip of low ground on Harrow, at
(38000, 31280), 27 m up, on the island's far shore from the start (14.3 km from the start point). `heading` is the
way a runway would lie (radians, 0 along +X). Nothing is drawn there yet; it is a point for missions to defend or
attack. It is null with `?islands=0`.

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
- News: `scenery:ready` once, when the islands are in place; `sky:change` (name) whenever the sky changes.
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
