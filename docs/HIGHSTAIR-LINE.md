# The line of the Highstair (act 5): track, viaducts, tunnels, trains

RAIL, round 36. Metres from the country's middle; `s` is metres along the line from Stairfoot's buffers, up the Stair, over High Halt and down the Charter's side (49,216 m). A side over 0 is the right hand of whoever goes UP; `v` or `up` is metres over the rails.

| File | What is in it | Runs in |
| --- | --- | --- |
| `src/areas/peaks-line.js` | the line as plain numbers: `LINE` (`at`, `near`, `beside`, `place`, `kinds`, `ground`, `flatAt`, `bare`, `room`, `tube`), `TUNNELS`, `VIADUCTS`, `STATIONS`, `SHEDS`, `SIGNALS`, `POINTS`, `BOXES` | everywhere, **no imports** |
| `src/areas/peaks-rail-solid.js` | the shape of the Harp's legs (`leg(v)`), Old Nine's arches, and `lineOver(x, z, y)`: what of it is hit | everywhere |
| `src/train.js` | the trains, and `line`: signals, points, shut mouths, blocks, the Harp's fallen pieces | everywhere (three.js for its vectors only) |
| `src/areas/peaks-rail.js` | `build(kit)`: bed, walls, Old Nine, the Harp, portals, sheds, masts, lamps: four draws and one for all lamps | page (Node with a stand-in kit: `tools/railthings.node.mjs`) |
| `src/areas/peaks-rail-look.js` | its paint: the towns' shader with six kinds more (21 cut stone, 22 track, 24 a rope, 26 a coach's side, 27 enamel, 28 rock); lamps; `litHigh` (sun at a place's own height), `shadedHigh` | page |
| `src/areas/peaks-rail-bore.js` | the tunnels from inside, the hall of the works, the mouths as seen from outside | page |
| `src/areas/peaks-rail-rocks.js` | the loose crags over three mouths and the heap that shuts one | page |
| `src/train-look.js` | the cars (one draw a kind that is in the picture), their lamps, steam and smoke, what is heard | page |

## What a mission asks for

- `import { trains, line } from './train.js'`; `trains(this.C)` once at the start, `trains(C).clear()` at the end (it puts signals, points, mouths and the Harp right as well). `C.spawnTrain({ cars, s, speed, dir: 1 | -1, track: 0 | 1, ours, calm, lit, hp })`. The head of `src/train.js` has everything a train knows and every piece of news.
- There are twelve places for ground targets in the fight (`MAX_SITES`). Trains take the free ones for the cars that are in the open and nearest to him, and give them back in a tunnel: ask `cars[i].alive`, `.hp`, `.pos`, never `e` alone.
- `line` is also `game.scenery.line` and `.rail`; `game.scenery.harp`; `game.scenery.bore`: `lamps(k)`, `dark(from, to)`, `red(k)`, `sparks(k)`, `inside`, `s`, `whole()`.
- A new kind of car: a line in `CARS` (train.js), a branch in `shapeOf` and a number in `MOST` (train-look.js).

## How it is done, and what went wrong

- `at(s)` is worked out from straights and arcs, not from points: it is smooth to the last digit, so a carriage of 105 m on two bogies does not shiver. Move a corner (`CORNERS`) and every `s` after it moves: `node tools/linetest.node.mjs 1` prints them, and LAND's worn file has to be made again.
- The mouths: the hill in the grid cannot have a hole. The portal's face stands at the mouth, a stone block 120 m long covers the squares' ramp behind it, and the opening is ONE surface that follows the eye's way to wall, vault and floor (`DOOR_FRAG`). From inside that surface is turned away; the land's corners behind the portal are put under the floor (`uDoor`, land-shader.js), or an edge of a square stood across the opening as a black splinter a hundred metres tall.
- He is in the tunnel twenty metres before the camera is: then the inside is drawn already and the surface is not, or his aircraft vanished behind it for a tenth of a second.
- The kit's shade for what is built is the shade on the ground it stands on: the Harp, 470 m high, was dark at dusk with the peaks behind it alight. `shadedHigh` asks for every corner at its own height, some hundred a frame.
- A comment at the end of a line of code swallowed the call after it, and no lamp of the line was lit for half an hour; no test said a word. `tools/railthings.node.mjs` counts them now.
- Looked at with `node tools/railpics.mjs out.jpg harp | nine | mouths | inside | trains | rocks | walls | dusk` (places in the line's own metres) and `node tools/railfly.chrome.mjs out.jpg from to up sky every "js"` (flown at real speed; prints draws, triangles, frame times).
