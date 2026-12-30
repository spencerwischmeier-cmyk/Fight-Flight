# Overtime, the Line, the railways, life in the country; missions 72 and 75 (act 8, WORKS, round 45)

**Who's who.** Numbers first (they run in Node), pictures after. All on LAND's `charter-plan.js`, in metres from the middle of the country.

| What | Numbers | Picture | On `game.scenery` |
|---|---|---|---|
| Overtime, the factory town | `src/areas/charter-works-plan.js` (halls, chimneys, coolers, heaps, wall, `GATES`, `GANTRIES`) | `charter-works.js` (paint and its own shader kinds 41 to 46: `charter-works-look.js`; brick and tracks: `art/charter-works.webp`, `python3 tools/bakecharterworks.py`) | `overtime`: `gates[i].open(k)`, `.people.go`, `awake(k)` (1 at work, 0 quiet), `now` |
| The Line, 1,800 m of hall one flies through | `charter-line-solid.js`: `STATIONS`, `HAMMERS`, `FURNACES`, `CRANES1`, `CLOCKS`, `wayAt` (the free lane, honestly: what the green frame shows) | `charter-line.js` | `line8`: `hall`, `clock(i, k)`, `belt`, `lit`, `slot`, `inHand`, `whole()` |
| Railways, the Long Division, Carry | `charter-plan.js` (`RAILS`, `VIADUCT`), gantries as above | `charter-rail.js` (tracks in pieces of 4 km) | |
| Trains, Box Nine's engine | | `charter-trains.js` | `rails.own(true)`: the ordinary trains off the way; `ironhorse.run(...)`: SIGNET's 79 |
| Mills, barns, mast, Halfpenny and Parade Field | `charter-works-plan.js` | `charter-country.js` | `parade`, `mills` |
| Ploughs, carts, barges, balloons, kites, birds, herds, walkers | | `charter-life.js` | `barges`, `balloons`, `birds`, `geese`, `folk`; writes `heard.overtime` |
| The Payroll (75) | `src/payroll.js`: couplings, what rolls out, tips, bursts; `LINE75.at(s, side, up)` | `src/payroll-look.js` | `payroll`: `show`, `lid`, `coins.burst`, `folk`, `tractor`, `gun`, `near` |

`src/areas/charter-things.js` lists all parts and builds them a step a frame. What they cost and whether each builds: `node tools/charterthings.node.mjs [part]`.

**Flying indoors.** `AREA.under`, `AREA.hold` and `AREA.window` (charter.js hands on the Line's) say where the roof is, push him off the walls and let him in at the mouths. The same numbers hold in Node, so the stand-ins fly the real hall. Hammers go by one beat (`beat()`); `rest()` gives everything back when a mission ends.

**72 Overtime** (`src/mission-overtime.js`). Parts: four locks, the Line and its clock, what's just come off the belt, back with the lights out, the quiet. A gate once open stays open, after being shot down as well (`ajar`). A clock also goes when he flies through its face. Set by level: armor of locks (24, 34, 60) and clocks, guns, how often a fresh fighter comes.

**75 Loose Change** (`src/mission-loosechange.js`). Three hooks in `src/flight.js` serve it: `flight.pace` (cruise speed beside the train), `flight.view` (chase camera pulled over: him lower left, the train up the middle; twice two seconds back at what's loose, a button ends it), `flight.ski` and its wrapped `walls` (11 m is allowed there). All given back in `_wet(false)`. Whoever is late gets softer couplings (`_late`); whoever overshoots is waited for. From a checkpoint the part before it begins first, for two seconds: `begin` then puts the train where this part starts.

**The act's ten pictures**: `tools/act8pics.mjs` (how to take and save them stands at its top; `BEST` names the frame). The coins' clock runs only while pictures are drawn.

**To look and to try**: `tools/charterviews.sh <sky> <out.jpg> [views]`; `SHOTS=./act8-works-shots.mjs ONLY=line,dark,quiet,train,cut,slot,end node tools/act8real.chrome.mjs`; stand-in pilots: `tools/act8-works.mjs`; `node tools/act8test.node.mjs normal 3 works`, `... points 1 overtime,loose-change`; `node tools/act8many.mjs 3 works easy,normal,hard sharp,fair,slow,thumb`.
