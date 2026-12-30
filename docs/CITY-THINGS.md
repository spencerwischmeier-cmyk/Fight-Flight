# Halcyon: bridges, landmarks, docks, ships, life; missions 65 and 69 (WORKS, round 44)

| What | Where |
| --- | --- |
| Where everything stands (plain numbers, on LAND's city-plan.js) and what is hit | `src/areas/city-works-plan.js`, `city-works-solid.js` (both run in Node) |
| Its paint: 31 road with traffic, 33 cut stone, 34 containers, 35 painted steel, 36 walls with rooms, 37 what shines | `src/areas/city-works-look.js` |
| Shapes; ropes and lamps too thin for shapes | `src/areas/city-kit.js`, `city-fine.js` |
| The Six, the Long One; the Loop and the railway; town, shore, docks | `src/areas/city-bridges.js`, `city-things-ways.js`, `-town.js`, `-shore.js`, `-docks.js`; all begun in `city-things.js` |
| Ships and what moves | `city-ships.js`, `src/city-fleet.js`, `city-life.js` |
| 65: the course as numbers, its line, its arrows and gates | `src/race-course.js`, `mission-speedlimit-route.js`, `race-way.js`, `mission-speedlimit.js` |
| 69, and the cables at the end | `src/mission-wideload.js`, `mooring-show.js` |

**What a mission asks for** (`game.scenery`; metres from the country's middle, x east, z south; whatever a mission changes is given back when it ends):
- `bridges.list` (the Six: `n, name, x, z, a, half, clear, road`), `bridges.open(0, k)`: the First's leaves (0 shut, 1 up; what is hit goes with them), `bridges.pins[i].gone = true`; `bridges.long`: towers, `at(s)`.
- `tower` { x, y, z }: Dispatch's window, `tower.lamp(k)`: hers, 1 as long as nobody says otherwise, also when the city is dark. `mercy.rows(k)`: 0 to 15 rows of windows lit from the ground up, 99 all. `stadium.lamps(k)`.
- `wheel` { x, y, z, r, speed, lamps(k) }, `bell.ring()`, `landing.sockets`, `landing.live(k)`.
- `rail` { line, trains, own(on), stop(k) }; `docks` { cranes, gas }; `candlesticks` { tops, steam(k) }.
- `boats.put(kind, { x, z, h, v, burn, down, dark })`, `drop(b)`, `own(false)`: the city's own are away while a mission needs the water.
- `roofs.share`, `roofs.wave` (people on the roofs); `heard`: 0 to 1 a loop by how near it is; a mission holds one with `heard.hold = { crowd: 1 }`.
In Node there's no scenery: a mission that opens the First there calls `setLeaves(k)` (city-works-solid.js) itself.

**Light.** All that burns is times the light of its quarter (LAMPS' `cityLit`): a bridge goes dark with the streets at its ends. Only Dispatch's lamp has a word of its own (`uHers`). By day lamps are a sixth; `city.lights.least` (set by 69 at its end) holds them higher.

**Costs** (tools/citythings.node.mjs [part]): bridges 41,000 triangles near and 15,000 at five kilometres, the Loop 22,000, the railway 17,000, containers 16,000, the Pier 8,400, City Hall 5,800. Ropes, lamps, trains and the Wheel are drawn also when they're behind him: that's still to be saved.

**65, Speed Limit.** Both fly the same line (`RaceCourse`: `at(s)`, `near(x, z, from)`, `pace(s, top, grip, brake)`: how fast one may be here to still make the next bend). Jaybird is a friend by the fight's rules (no lock, no box) flown by `f.pilot` along it, with his own laws: she waits when she's ahead (`lead`), ends lap two at `last` of what he can do. The arrows go red where he's too fast (`hot`); within 60 m of a wall, a pier or a deck the bar fills, and boost spends it. What can wait for quiet waits (`talkT`). Then two aces, who give up instead of falling.
**69, Wide Load.** The Morrow is the game's own ship with `alone` (no escorts), set down on the river's line every step (`_sail`). Everything that comes at her has a time (`left`), said at its mark. Her mast lies down by `MAST_DOWN` (src/carrier-shape.js): all three of her paints ask it, and the far one shares its shader with every other warship, so all of those have the word too (left out of one, the first ship drawn decided for all). The fog is torn 430 m round her in the bay, 290 m in the river: seen from 16 degrees up, a smaller hole shows nothing but its rim.

**What went wrong on the way.** `_lights()` in a class hid the base's `this._lights`: 69 was dark. With every quarter out the Hush takes all locks: `this.hush.off = true`. A friend had no paint of its own (`f.tint`, src/combat.js). Arrows added to a bright street can't be seen: they lie over it instead. In pictures taken by `act7real` holes in the fog open only while frames are drawn: `k: 60` or more.

**Looking at it.** Country: `tools/worksviews.sh <sky> <out.jpg> [names] [cols]` (places: tools/worksviews.json). Moments: `SHOTS=./act7-works-shots.mjs ONLY=race,her,fight,ship,mast,mastup,plug TAG=x node tools/act7real.chrome.mjs`. Stand-ins: tools/act7-works.mjs; many flights: `node tools/act7many.mjs 4 speed-limit,wide-load normal fair,slow`. The act's ten pictures: head of tools/act7pics.mjs.
