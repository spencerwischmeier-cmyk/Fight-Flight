# Scenery: the islands, for the other parts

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
- `islands`: `[{ name, kind, x, z, radius, peak }]`; `radius` is half the side of the square the island sits in.
- `ships`: empty for now. `setWeather()`: does nothing yet.
- News: `scenery:ready` once, when the islands are in place.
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
- `game.scenery.look.amb` and `.sun` scale the skylight and sunlight on the land (for tuning; both 1).
- "Smoothest" draws the land from every other grid point: about 14,600 triangles instead of 56,300.
