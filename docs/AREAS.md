# Areas: eight acts, eight countries (the lead's file)

Spencer, Dec 28: **"I want there to be a total of 8 acts in 8 unique areas/enviroments"**, **"10 missions per act"**. He chose the six new ones from a list, and "one act at a time": each area goes live finished with its ten missions, then the next.

| Act | id | Country | What it looks like | Missions |
| --- | --- | --- | --- | --- |
| 1 | `home` | The home islands (Harrow and the rest) | green islands, sunset sea, towns | 1 to 10, as they are |
| 2 | `north` | Hoarfell | snow, fjord, glacier, icebergs, northern lights | 11 to 20: the five of the old second act, moved here, and five new |
| 3 | `desert` | The Cinnabar | red canyons, dunes, a white salt flat, oil fields, sandstorms | 21 to 30 |
| 4 | `delta` | The Thousand Mouths | jungle, brown rivers, waterfalls, ruins, warm rain | 31 to 40 |
| 5 | `peaks` | The Highstair | deep valleys, dams, tunnels, passes above the clouds | 41 to 50 |
| 6 | `fire` | Smokeholm | volcano islands, lava, ash, black sand | 51 to 60 |
| 7 | `city` | Halcyon | a great city on a bay: towers, bridges, night lights | 61 to 70 |
| 8 | `charter` | The Charterlands | factories, rail, autumn plains, the enemy's capital | 71 to 80 |

Each must be told from every other at one glance at a small picture: its own ground, its own light and haze, its own things standing about, its own water, its own weather, its own kind of flying (over open sea, between walls, among towers ...).

## The story (short, dry, human; nobody gloats; who leaves is let go)

- **Act 1, Last Light.** Their fleet comes for the islands. It ends with the Nightwharf, their great ship.
- **Act 2, The Long Cold.** Nobody told the rest of the fleet. It has gone north and sits in the ice at Hoarfell round *the Commodore*. Over it speaks *Evensong*, their controller: tired, kind, with nowhere left to send anybody. Mission 20 talks the sky quiet. Among the Commodore's papers: who paid for it all. Not a country. A company: **the Charter**.
- **Act 3, The Cinnabar.** The Charter's fuel comes out of this desert. The people who live in it (at Fort Tamar; their pilots call themselves *Tamarisk*, three old aircraft and good humour) want their wells back. Evensong has come over to us: she reads the Charter's radio for Sundial, and says what they mean and not what they say. The Charter's man here is *the Quartermaster*, polite, who counts everything.
- **Act 4, The Thousand Mouths.** Where the Charter hides what it does not want counted: airstrips under the trees, barges by night, a prison camp up the river (Ember Three's old flight leader is in it). Their aces here fly as *Lacquer*.
- **Act 5, The Highstair.** The one road and the one railway between the coast and the Charter's own land, and the dams that light its factories. Thin air, no room to turn.
- **Act 6, Smokeholm.** What the factories were making: on the volcano islands stands the thing itself, *the Bellows*, nearly finished.
- **Act 7, Halcyon.** The Charter's last card is a city of four million who never signed anything. We come to keep it standing, not to take it.
- **Act 8, The Charterlands.** Their own country. Most of the people in it are tired of the Charter as well. It ends with a signature, and with Evensong saying good night to both sides.

Names that stay: the player is "Ember One"; wing: Ember Two, Ember Three; controller "Sundial"; the ship "Morrow"; the flying boat "Drover". Nothing real, nothing out of another game.

## How a country is put into the game

One country is up at a time. Going to another happens behind a page that covers the world (the briefing), in small steps (`src/in-steps.js`); the one that is left gives back all its memory. Harrow and Hoarfell are one world as ever (`home`; `north` is the same world with the start in its far corner): nothing of theirs is rebuilt.

`game.areas` (**LAND's**: `src/areas/areas.js`, `bring.js`):
- `list`: the eight, `{ id, act, name, line (one sentence), ready }`; `at`: the id of the one that is up; `go(id)`: a promise, done when it can be flown over (refused for one that is not `ready`); `busy`: 0 to 1 while on the way; `going`: which one, or null; `up`: the land that is up (land.js), null over home; `steps`: how the last one was made (`longest`: its longest single step, ms). News: `area:change` (id).
- `want(id)`: null if it is up, else a promise, with "Getting ready" on the screen meanwhile (`start` in missions.js asks it). **Nobody else need ask**: a country is sent for as a briefing opens (`mission.area`), waited for if Launch is pressed sooner, kept back at the menu, and a flight that is no mission goes home first (unless `begin({ area })`, or `?area=desert` in the address).
- While a country other than home is up, `game.scenery` answers for it: `heightAt(x, z[, y])`, `onWater(x, z)` (sea or river there; not there at home), `landBetween(a, b)`, `islands` (its places, in the old form: `{ name, kind, x, z, radius, land, peak, place: true }`, so a mission's `goal: { island: 'Ninewells' }` works), `base` (null, or an airfield of ours in the old form), `area` (the country: `areaOf(id)`), and whatever its things put into `kit.scenery` (`game.scenery.dust`). `gorge`, `north`, `towns`, `harbour`, `lighthouses` are empty there. Home's meshes are out of the picture and out of the walk; sheer rock holds him off sideways as in the gorge.
- **Without a page** (Node, the table, charts): `areaOf('desert')` from `src/areas/areas.js`: `{ id, area (its AREA), heights, heightAt, landBetween, islands, base }`, the same functions the game uses. x and z are the WORLD's metres; `heights.at(x, z)` takes metres from the middle and goes under 0. (The first height asked wears the desert for a second; on the page ask after `area:change`, or be ready for that.)
- A mission says where it is with `area: 'desert'`. None said: home.

One country is one file of plain numbers that runs in Node, `src/areas/<id>.js`, and as many files beside it as its things need (`<id>-*.js`). It is put into `AREAS` in `areas.js` (one line) and exports `AREA`:

```js
export const AREA = {
  id: 'desert', name: 'The Cinnabar',
  size: 40960, cell: 20,            // metres square of land that is made (its middle is world 32768, 32768), and between two heights of its grid: 2048 x 2048
  range: [-80, 1000],               // the lowest and the highest there is (two bytes a height: a sixty-five-thousandth of that is the finest step). None said: -200 to 1,848
  height(x, z),                     // metres over the water, x and z in metres from the country's middle; the same answer every time; under 0: water. No page, no three.js. Called four million times as it is made: be quick (at most 1.2 us)
  shape: { ready, making(), build(), gone(), lists(empty), take(lists) },      // (only if it has to work something out before the first height. making: a generator, stopping for breath; build: all of it now; gone: given back.
                                    //  lists and take, if that takes longer than a tenth of a second: `node tools/wornland.mjs <id>` works it out once and writes it into art/land-<id>-*.bin, and nobody wears the land again: src/areas/worn.js says how. Run it after every change to what `making` or `far` does; areastest says when it was forgotten)
  ground(x, z, h, slope, out),      // out[0..3]: how much of each of its four grounds (0 to 1), e.g. sand, rock, gravel, salt. slope: metres up for each metre along
  grounds: [{ colour: [r, g, b] (linear), picture: 'own', scale, strong, patchy, lean }, ...four],      // `picture`: 'own' (its quarter of `picture` below), 'rock' (the photograph of rock, the strata in it), or of the islands' own 'wood' 'grass' 'stone' 'pebbles'; scale: metres one picture is across; strong, patchy: how much of its light and dark, and of the broad patches, is laid on (1)
  //   (`once: true` in a ground: its picture at its own size alone, not once more five times as large; for a country that draws the larger things itself: the desert's gravel)
  // `picture: 'crowns'` is a closed forest: crown beside crown to the horizon (src/areas/crowns.js; scale 160). The country puts the trees into its height (20 to 30 m more where they stand, none in clearings): what he sees is what he hits, and rivers run between walls of them. With it: scatter kind 'crown'
  picture: 'art/desert-ground-2.webp',      // four greys two by two, as art/soil-2.webp has them, one for each ground
  drawn: 'art/desert-rills-2.webp',      // (or none) a second picture packed the same way, for the country's own words: uniform sampler2D uRills (the desert: rills, how that ground rises both ways, how the dunes' ripples rise)
  tells: (x, z) => 0,                   // (or none; not with `water` or `mist`) a number, 0 to 1, that its ground's shader is told of every place, a point every 40 m: lies.g
  even: 1,                              // (or none) under 1: so much less is asked of the squares that are all but level before they are drawn with a quarter of the triangles
  strata: null | { colours: [...], thick, tilt: [east, south] },      // bands in bare rock: metres of one on the whole, metres they rise for each metre
  glsl: { pars, ground, light },    // its own words in the land's shader (what there is to use: the head of src/areas/land-shader.js): what makes it unlike the other seven
  sky: { noon: {...}, ... },        // what a sky's name stands for while it is up (src/areas/desert-sky.js)
  water(x, z, out),                 // rivers and lakes that lie higher than the sea (not said: none). Metres to the nearest shore, over 0 in the water, under 0 on land; out.east, out.south: which way it runs, metres a second; out.white: 0 to 1, rapids and the foot of falls.
                                    //  In them height() is the water's surface. The land's own squares carry them: no draw, no flicker on the banks, there to the horizon. Where the surface is steep it is a fall, and drawn as one
  river: { colour, foam, trees },   // its water (linear), its white water, how high what stands on its banks is (it lies in the water upside down)
  mist(x, z, h), mistHigh, mistBy,  // mist that hangs in valleys: how thick, 0 to 1; metres it stands (45); how much of it under each sky ({ dawn: 1, noon: 0.1, ... })
  rim: 'sea' | 'land',      // what is past its edge: open water, or ground going on to the horizon. LAND makes it from the lie of the land at the edge; `far(x, z)` if you want your own (the same again after 65,536 m); `rimGround`: its four grounds there
  places: [{ name, x, z, radius, kind, peak }],      // what missions, the map and the table know by name (say the peak: else it has to be asked of the land at once)
  base: { name, x, z, heading, length },      // an airfield of ours, if there is one
  over(x, z, y),                    // the top of the stone if the point is inside an arch, else 0
  tall: [[x, z, r], ...],           // rocks that stand by themselves, sheer and narrower than 300 m (r: how far from the middle to look for the foot): each keeps its shape from ten kilometres off, where the land's own squares would make a tent of it
  scenery: {...},                   // more to stand on game.scenery while it is up
  things(kit),                      // what stands about: a function, a promise or (best) a generator that stops for breath; built with `kit` (src/areas/kit.js, its head says all), given back whole by itself
  lower: 800, clumps: true,         // (the desert) dots of brush (`speck`), and a ground's picture that is asked for `once`, are shown as far off as anywhere only to an eye less than so many metres over the place, from higher up near by alone; and the dots stand in clumps
  scatter: [{ kind: 'bush' | 'tuft' | 'stone' | 'palm' | 'tree' | 'fir' | 'birch' | 'crown' (a head of the closed forest, per 12.5; MAKES in scatter.js, reach 1200) | 'wood' | 'firwood' (stands of trees as one card, to 3 km), per: metres, where(x, z, h, slope) => 0..1, size: [a, b], colour, reach }],      // small things by the thousand, four kinds at most: one in every square of `per` metres where `where` says 1; smaller ones between them near by, specks farther off, by themselves (src/areas/scatter.js)
};
```

What it may import: **nothing that brings three.js** with `import ... from` (the file runs in a thread of its own as the heights are made: `src/areas/making-worker.js`): what builds things is fetched inside `things` with `import('./desert-things.js')`, and `kit.THREE` is there.

The world of a country is 65,536 m square and repeats as home's does. Where `x, z` are "metres from the middle", the world's own are 32768 more.

**The great land** (`src/areas/land.js`, `land-shader.js`): one set of rings round the eye that take their heights out of a picture (a "clipmap"): the same few triangles wherever he is, no pieces popping, finest within a kilometre. Where the ground is even a piece is drawn with a quarter of the triangles (`uneven`, `_isEven`): the plain costs 36,000 where it was 66,000. What is built with `kit.mesh` is drawn place by place, only what is in the picture (`sights` in kit.js; a mesh with a material of its own only if it says `kit.list.at(-1).still = true`). Budget for ground, scatter and things together: **no dearer than flying low over Harrow is today** (`tools/framecost.chrome.mjs`, view `field`; calls, triangles, sums a point), 40 MB on the chip at most, made in under four seconds on this machine behind the briefing, no step over 5 ms.
What is seen and what is hit are the same ground to half a metre.

How it is done (round 33), for who changes it:
- `heights.js`: one grid of two-byte numbers, sent to the chip as it is; between its points the same curve in JavaScript (`curve`, `Heights.at`) and in the shader (`landAt`), one that never swings past the points (a cliff keeps its lip, a salt flat stays flat). `tools/areatest.chrome.mjs` lays 9,000 points of both over each other: 4 mm apart.
- `worn.js`, `worn-files.js`: what takes long and never changes, out of a file (the desert: 1.29 MB). The threads and the briefing's table read it; a browser that cannot, or a line too slow, and it is worked out as before.
- While he waits with Launch pressed (`areas.hurry`) nothing is drawn, the last picture stays, and the making has 26 ms of a frame, else 7.
- With the first country of a page the chip is asked whether it gives the corners their heights (`_proof` in land.js, sixteen places read back, beside all the rest); if not, the land is a plain mesh of 80 m squares (`_plain`): coarse, but no hole (`?proof=wrong` shows it).
- `making.js`: heights, leans, grounds, open sky, what grows: in two or three threads (`making-worker.js`; in the joined game `area-worker-*.js`, tools/join.mjs), or here in rows where there are none. Then sent in strips of a quarter of a megabyte. The hills' shadows for one sun: a sweep of 50 ms, in rows (`shadeRows`), done again when the sun has moved a third of a degree and ahead, behind a briefing, for the mission's sky.
- `land.js`: a square of 8 x 8 laid some 600 times a frame, 5 m to a square by the eye and twice that each time the distance doubles (`K` = 72 squares away; never under 63), each turning into the next size before it gets there, so that no crack and no jump is seen (`tools/areastest.node.mjs` holds every side against its neighbour's). Whatever is not in the picture is not laid. Two draws, and the rim.
- **Something enormous that crosses it** (a boss: docs/BOSSES.md; `src/areas/giant.js`): `const g = game.areas?.up?.giant?.({ long: 360, wide: 110, high: 95, tracks: 96, dust: 1 })` (metres), then each frame `g.move(x, y, z, dx, dz, dt)` (its middle, the way it goes; the world's metres), `g.end()` when it has stopped for good. It throws its shadow, leaves eight lanes of broken ground behind it, draws a mile of dust, and stands before paler air when it is far off. One at a time; two draws; given back with the country.
- **The shadow alone, anywhere** (over home, the north, the sea, trees): `castBig({ x, y, z, dx, dz, long, wide, high, round, k })` every frame from `src/moment.js` (HALF of each size; `round: true` for a hull in the air), `castBig(null)` when it is gone; `bigAt(x, y, z, sunDir)` says in the script how much sun is left at a place (1: all of it), for his own aircraft and the picture's light.
- On the chip: heights 8.5 MB, leans 10.7, grounds 10.7, shadows 5.3, open sky 1.3, what grows 2.7: 39 MB. In the script 14 MB.
- `scatter.js`: the chip throws the dice for every cell of a net round the eye and asks the land's own sum for the height; the script only says which patches of cells are in the picture. Bushes and trees wear the islands' own pictures (art/trees-4.webp), tinted by `colour`; palms are drawn once, there.
- A country's things: `S.walled(p)` (`game.scenery.walled`): is he down between sheer walls? There the rock holds him off sideways (`flight.rocky`), as in the gorge.
- Checks: `areastest.node` (heights, rim, shadows, squares that meet, going to and fro), `areasglsltest.node` (every shader of every country compiles: on the page one that does not is silent), `areatest.chrome` (the chip's heights beside the script's, nothing left behind), `areaflight.chrome [mission] [early]` (a player's whole way there and back on the live page; PROFILE=1 says where the time goes).
- Looking at it: `tools/areareal.chrome.mjs` (from anywhere, any sky), `tools/framecost.chrome.mjs . q=area=desert only=x views='{"x": ["noon", {...}]}'` (what it costs).

### To begin a country (half an hour to the first picture)

1. `src/areas/<id>-shape.js`: `height(x, z)` and what it needs, plain numbers (delta-shape.js is the shortest to read; `noise` is in desert-shape.js). Remember the last point asked: `ground`, `water`, `mist` and every `where` ask for the same one.
2. `src/areas/<id>.js`: its `AREA`, as above; one line in `AREAS` (areas.js) with `land:` and `ready: false`. `node tools/preload.mjs` (the list of scripts).
3. `node tools/areastest.node.mjs` and `node tools/areasglsltest.node.mjs` try every country that has a `land`.
4. `?area=<id>` shows it, ready or not. `shot.sh 280 env AREA=<id> VW=844 VH=390 node tools/areareal.chrome.mjs shots/x.jpg '[{"name": "a", "cam": "chase", "sky": "noon", "at": [x, metres up, z, heading]}, ...]' 2`: the heading turns to the LEFT (90 is west). A sheet takes forty seconds.
5. `shot.sh 280 node tools/areatest.chrome.mjs <id>`: the chip's heights against the script's, four trips there and back, nothing left behind. `framecost` with `q=area=<id>`: no view over 175,000 triangles or dearer than `field`.
6. When it is finished: `ready: true`.

What goes wrong: a name put on `game.scenery` that is taken (the page says so in the console); a wall narrower than 80 m on a slant (its lip becomes a saw from two kilometres off: the grid has a point every 20 m, the far squares are 40 to 160); mist over a dark forest (a tenth of it is grey already: `mistBy`); a photograph that comes late (`AREA.trees`: the stand-in is there after four seconds and gives way when it comes, `_late` in land.js, tools/arealate.chrome.mjs); a `//` in the middle of one of these long lines (what stands behind it is gone, and `node --check` says nothing).

## The desert, laid out (act 3). Metres from the middle; x to the east, z to the south

The coast runs along the south-west corner; the rest is land to every horizon (`rim: 'land'` in the north and east, sea in the south-west).

| Place (`name`) | x, z | Radius | What it is |
| --- | --- | --- | --- |
| Dustwater Roads | -17500, 16500 | 3500 | the sea off the coast: the Morrow lies here |
| Kettle Point | -13500, 13800 | 1500 | the Charter's oil harbour on the shore: jetties, white tanks, tankers |
| Ninewells | -3000, 12500 | 2200 | the oil field: nine derricks in a ring, pumps, tanks, two flares; a pipeline and a railway go from it to Kettle Point |
| The Red Stair | -1500, -500 | 9000 | the canyon: from its mouth at (-9500, 6500) by (-6500, 3000), (-3200, 1200), (-1200, -1800), (2200, -3000), (4200, -5800) to its head at (6800, -7600). 260 to 700 m wide, walls of 250 to 420 m in red and cream bands, a thread of a river, a stone arch at (-1200, -1800) to fly under |
| Fort Tamar | -11500, -9500 | 1500 | the old town: mud walls, flat roofs, a square fort, palms round a pool, a dirt strip. Friends |
| The Organ | 4000, -14500 | 3500 | forty pillars and tables of red rock, 80 to 380 m high, room to fly between |
| The Long Dunes | 13500, -9500 | 6000 | a sea of sand, dunes 60 to 140 m high, all leaning one way, no landmark at all |
| The Saltglass | 11000, 7500 | 5000 | a salt lake, dead level, blinding, 40 m over the sea, cracked in a net; the Charter's airfield is drawn straight on it, hangars at its north edge |
| Cairn Ridge | -2000, -9500 | 3000 | bare hills to 900 m with a radar station on top |

A road goes from Fort Tamar round the ridge to the Saltglass, and the pipeline's track from Ninewells to Kettle Point.

## The delta, laid out (act 4). Metres from the middle; x to the east, z to the south

It stands in `src/areas/delta*.js` and is seen with `?area=delta`. Heights, water and places are final since round 35 (ten missions stand on them to the metre); the numbers are in `delta-shape.js`, what the country looks like in `delta.js`, its skies in `delta-sky.js`, its steam in `delta-air.js`; what stands there: `docs/DELTA-THINGS.md`.
A tableland 300 m up in the north, green to its edge, breaks off along z = -10600 in a wall 200 m high; everything south of it is one closed forest, 100 m up at the foot of the wall and level with the sea at the shore (z = 15300), cut by brown rivers. Sea in the south, land to every other horizon.

| Place (`name`) | x, z | Radius | What it is, and what for |
| --- | --- | --- | --- |
| Amber Roads | -1000, 18200 | 3000 | the sea off the mouths, brown for miles: the Morrow lies here |
| The Mouths | 4000, 13000 | 6500 | the river's five arms and the crooked ones between them, 200 to 700 m wide, low mangroves: barges by night, ways in and out, dead ends |
| Stiltmarket | 2700, 8780 | 800 | a town on stilts where the river divides; people who say nothing and see everything |
| The Sleeping Pool | -600, 6200 | 1300 | the river at its widest, 1,280 m, with one long wooded island too many: here lies **the Ferryman** (the boss, 420 m) |
| Lantern Island | 500, -900 | 500 | the prison camp, on an island in the stream, lamps all night: nothing may fall on it |
| The Long Veil | -5200, -11000 | 1500 | the great fall: 330 m wide, 200 m high, spray like a cloud; room behind and beside it. Two lesser ones at x = 9600 and x = -14800 |
| The Teeth | 9200, -3200 | 3300 | fifty-eight limestone teeth, 95 to 283 m high, trees on their heads, a stream between them: to hunt and be hunted in |
| Hundred Steps | -9300, 4200 | 1100 | a stepped temple over the trees: the one landmark of the west |
| Cutgrass | 12600, 5200 | 1200 | the Charter's strip under nets, 1,560 m, seen only from low down or by its lamps |
| The High Green | 3000, -15500 | 4500 | the tableland: hills to 790 m, cold mist in its hollows, where nobody goes |

The low run: from the Mouths up the Amber by the Sleeping Pool, Lantern Island and the two bends to the Long Veil, 38 km between walls of trees 25 m high, the river 300 m wide at its narrowest and 1,280 in the Sleeping Pool. Its own flying: under the edge of the trees nobody sees him, over it everybody does.
The Black Water comes down in the west (dark, 150 m wide), the Little Amber in the east.

Its skies by name: `noon`, `dawn` (mist on the arms), `dusk`, `overcast` (white haze: 34), `mist`, `rain` (the warm rain: 33), `rainbow` (it has just stopped, every hollow steams: the end of 36), `storm` (36), `night` (37), `moonless` (35), `deluge` (night and rain: 40).
How its light is made, for whoever turns at it:
- **By night the land is lit six times as brightly as a night lights it** (`landAmb` 21 and more), or a phone in a lit room shows nothing. Water is not: from `landAmb` 6.5 on (`night9` in land-shader.js) a river loses its mud and has the sky's colour only, paler toward the horizon. A lamp that glows too much is turned down at the lamp.
- **A closed sky has a side the light comes from** (`vVeil` in land-shader.js, `vCov` in scatter.js: 0 with a sun or a moon that throws shadows, 1 without): crowns and hills lean toward it or away, thin places in the cloud go over the forest as pools of light, wet leaves shine that way, and `gap` in the sky's numbers opens it at the horizon. Without that a forest in the rain was one grey carpet from 300 m up. More light alone does nothing: haze (`air`) and the iris (`meter` in grade.js) take it away again; the rain has a grade of its own there.
- **Its forest** (round 37): twelve makes of crown, not four. Eight of the roof, from the side and from above, in `art/delta-crowns.webp`; four that stand out of it, giants and what stands at the banks in `art/delta-heads-2.webp`; `art/delta-roof-2.webp` is 240 m of the same from above. All three from `tools/bakejungle.py` (ten seconds; needs numba and scipy). How wide each make is, what tones it has and how many in a hundred it is: `MAKES` in scatter.js. What colour a tone is and what grows where (dark old wood, pale wet wood with palms and bamboo, creeks, open bog): `leafOf`, `standOf` in leaves.js, asked by the land's roof and by the trees near by with the same numbers, so that the one goes over into the other. A crown made of round lobes is broccoli whatever is done with its light: `dome` in the baking tool is one uneven roof of twigs parted by clefts.
- **What the land's shader says of the delta alone** stands in delta-roof.js: the roof (`roofWords`, a ground's `words`; `banked: true` keeps the forest on the walls of the rivers), the rivers from above (`WATER_GLSL`: streaks that keep to the banks, read off the picture of shores; shoals and bars, none in the Black Water nor in the town; fields of wind) and near by (`GLITTER_GLSL`: only what is small in two pictures of noise, or it is a weave), the rock (`CLIFF_GLSL`: beds, ledges with green, cracks, faces old and new). Meadows, the camp's yard, rice that holds the sky (`pond9`): delta.js.
- **The walls of trees keep to the water** (`banked` in land-shader.js, for countries with `water`): corners of the squares within one and a half squares of a shore are drawn to it, top of the wall 16 m inland, its foot at the water. The heights (a point every 20 m) alone gave the teeth of a saw. A river narrower than the squares is painted over the tree tops. What is hit is `heightAt`, as ever: the wall seen stands up to ten metres nearer the water than the one that is hit.
- **The banks are worked out for every point of the picture** (round 38; `AREA.glsl.relief`, for the delta `BANK_GLSL` in delta-roof.js; `#define RELIEF`). However the corners were drawn to the shore, the squares (20 to 160 m) were wider than what they had to show, and the banks ran along like a saw. Now the squares are only the screen: a corner tells how high it is over the water beside it, how high the forest's roof stands there and whether a bank is near (`vRel`, `relOf` in land-shader.js; the squares' own wall stands back, `EDGE`), and each point follows its look through that height: tops of trees, side of the forest, mud or water, as the picture of shores says, which knows to the metre. It moves `p, land, uv, uv2, flat1, metres, goX, goY, mid, fine`; what comes after paints as ever. After a `relief` the country's pictures are asked by a plain step (`lodG`), for the way to the next point is no measure any more. The shader reads 15 pictures; an iPhone allows 16.
- **What a river holds of the sky** (round 38, delta-roof.js): `MIRROR_GLSL` (the clouds in the picture out of the clouds' own picture, as the sea does; those over his head out of the weather map), `ROAD_GLSL` (the sun's road), near by the sea's own wind waves (`AREA.waves: true` gives a country's land `uWave`). By night near by the moon's road is made of the same waves.
- **Trees that somebody sets down** (round 38): `kit.land.scatter?.plant?.([[x, z, y of the head's middle, how wide], ...], { x, z, far, name })`: the forest's own crowns, one draw, in its light: the trees on Hundred Steps.
- Measured: `node tools/areareal.chrome.mjs` from 400 to 500 m up, mean and spread of the lower half of the picture (round 35, before and after: rain 91 and 99 with a spread of 22 and 32, storm 42 and 59, deluge 54 and 70, night 38 and 48, dawn 75 and 91).

## Act 5, the Highstair (`peaks`): the lead's plan (round 36). Names and metres are fixed: ten bots build on them at once

**What is this country's own flying: height.** Above the clouds there is light, thin air and a long view; below them, between walls of 1,500 m, it is narrow, dim and full of railway. Wind lifts him on one side of a ridge and presses him down on the other. In every mission he is once over the sea of cloud and once under it.
It must be told from the four before it at one glance: blue-white peaks out of a sea of cloud, dark firs, stone viaducts, dams, lamps in the windows of a train; cold clear light, long shadows.

**Who speaks.** Sundial, Evensong, Ember Two, Ember Three, Drover, Whistler (free now, flies with us, cheerful and out of practice). New: **Box Nine** (`boxnine`): the signalman of the signal box at High Halt, 71, slow, exact, alone up there for eleven winters, has a telephone to every signal box of the line and loves the timetable; helps us because "a train is for people". **The Stationmaster** (`stationmaster`): the Charter's head of the line, a woman of sixty, brisk, exact, proud; announces everything as if it were a departure ("The next attack leaves from platform two"). She built the Stairkeeper and drives it herself. **Rime** (`rime`): five aces in white who wait in the thin air with the sun behind them and fall; their leader speaks seldom, quietly, like somebody who does not want to start an avalanche.

**The map** (metres from the country's middle; x east, z south, so north is minus; `cell` 20, size 40,960; heights over the sea). LAND shapes everything between these points; the points stand.
- **The Stair**, the great valley, its floor: mouth (-1500, 20000) 300 · **Stairfoot**, town and railway yard, valley 2,600 m wide (-2200, 15500) 340 · (-600, 11500) 430 · **the Door**, a narrows 700 m wide (1400, 8000) 560 · (900, 4200) 700 · below **Underledge** (-1300, 800) 860; the village lies on terraces on the west wall 250 m over the floor · under **the Harp** (-900, -3000) 1060 · (1200, -6600) 1320 · the valley's head (2600, -9800) 1700. Floor elsewhere 900 to 1,400 m wide; walls to 2,300 to 2,900 m, forest to 1,900, then rock, snow from 2,300. A river, **the Tread**, runs down it.
- **High Halt**, station and signal box nine on the pass (3000, -12200) 2350, between **the Elder** (-1500, -13500) 3850, with a glacier to the south-west, and **the Widow** (6800, -11500) 3600. North of it the Charter's side falls away: (4200, -15500) 1750 · (5500, -20000) 1150.
- **The Ladder**, the valley of the three dams, east of the Stair, river **Anvil**, running south: glacier (9800, -8500) 2000 · Third Step's lake, level 1520, from (9900, -6000) to **the Third Step** (9200, -1800), a dam 220 m high and 620 m long · **Overwater**, a village right below it (8900, -200) 1290 · Second Step's lake, level 1240, from (9000, 1200) to **the Second Step** (9600, 4600), 160 m · First Step's lake, level 1030, from (9800, 6000) to **the First Step** (8400, 10200), 120 m · **Dynamo Hall**, the power house (8200, 10900) 905 · gorge (6000, 14500) 520 · joins the Tread at (1200, 16800) 325. Pylons from Dynamo Hall over the ridge to Stairfoot and north over the pass.
- **Hollow Glen**, the closed valley in the west, full of mist: (-12000, 10000) 620 · **Ironside**, a quarry with works (-10800, 3200) 1000 · (-9900, -500) 1180 · **Nine Bells**, a monastery on a pillar of rock (-9800, -2400), its top 1900, the floor round it 1250 · (-9000, -6500) 1600 · up to the Elder's glacier (-4000, -11000) 2900. **Lantern Saddle** (-6000, -4200) 2050: the footpath from Nine Bells over to the Harp.
- **The ropeway** from Ironside over the ridge (-6000, 2600) 2250 to the yard below Underledge (-1900, 900) 880: pylons, two ropes, buckets as big as houses.
- **The line** (RAIL gives it as numbers: `src/areas/peaks-line.js`): from Stairfoot's yard up the east side of the Stair, five short tunnels (200 to 600 m) in the lower valley, over **Old Nine** (nine stone arches, at the Door), over **the Harp** (a viaduct across the whole valley, 1,700 m long, rails at 1,360, 300 m over the floor, slender stone piers and strings of steel) to the west side, then **the Great Bore**: a tunnel 3,000 m long, 150 m wide and 130 m high, lit, south mouth (2400, -8000) 1900, upper mouth (900, -10600) 2150, curving gently; snow sheds; High Halt; and down on the other side. It is a broad line: two pairs of rails, and the great one runs on all four at once, so decks and tunnels are wide enough for it.
Beyond these valleys: ridges, cirques, small lakes, forest; peaks to the horizon on every side, a sea of cloud between them on most days.

### The ten (41 to 50); each unlike the others and unlike the forty before

41 **Above the Weather** (dawn): the act's first sight: peaks out of a sea of cloud in the first light. Their interceptors come up through the cloud like fish, and go back down into it. Then the one hole in the cloud over the Door: down through it, into the dim valley, and along the railway to the guns in Stairfoot's yard.
42 **The Timetable** (noon, clear): Box Nine telephones: three trains with ammunition, each in the open only between two tunnels, for so and so many seconds, to the second. The fourth on the line is the noon train with people in it. Be there when it comes out; or shut the mouth of the tunnel before its nose.
43 **Thin Air** (noon, 3,500 m up): Rime. Five white aircraft over white snow in thin air, where every turn is wide and whoever is lower has lost. He wins height in the wind along the ridges; they fall on him out of the sun; their long white trails give them away.
44 **The Bore** (overcast, sleet): under the mountain lies the works where the great gun is being fitted. The only way in is the railway's: low up the valley behind the noon goods train, in after it, three thousand metres of tunnel, lamps, a hall, something enormous under tarpaulins that nobody has a word for; then the lamps go out, and out at the upper mouth.
45 **Three Steps** (dawn, mist on the lakes): the dams light the Charter's factories, and four villages lie below them. The Charter would sooner blow them up than lose them: charges along the crests, fired from three places. Quiet, exact work with the gun, against a clock that he can hear; nothing may hit the walls.
46 **The Flood** (dusk, rain): the Third Step goes all the same. A wall of water down fourteen kilometres of valley, and he flies before it: opens the sluices of the lower two (by shooting out their counterweights), so that the lakes have room, wakes the villages with his burner, clears the road for the lorries. He can see it coming behind him all the time.
47 **Nine Bells** (night, snow, moon through cloud): four hundred people walk from the monastery over Lantern Saddle with lanterns, one line of lights in the snow. Theirs come in gliders, without an engine, without heat, without a sound: no missile locks on them. Only shadows on the snow, and the monks' bells, one for each direction.
48 **The Ropeway** (haze, noon): shells for the great gun come over the mountain in buckets as big as houses. What hangs up there falls when the rope is cut: on their guns, on their yard, on the bridge. He has to choose the moment. Rime comes back, what is left of it.
49 **The Last Train Down** (storm on the pass, night into morning): the railwaymen have stopped work, taken a locomotive, and bring six hundred people down from High Halt. He clears the line before it (points are switched by shooting out a lamp), and keeps their fighters off. Behind it something starts to move that shakes the snow off the mountains; its first shell brings a mountainside down on the line. The train is over the Harp by eleven seconds.
50 **The Stairkeeper** (dusk, the storm has gone, red light on the snow): **the act's boss** (docs/BOSSES.md): it comes down the Stair for the dams and the towns, over the Harp, through the Bore, a fortress on four rails with a gun whose shells bring down mountainsides, the Stationmaster at the regulator, on time.

### The land of the Highstair, as it is made (LAND, round 36)

`src/areas/peaks-shape.js` (heights, rivers), `peaks.js` (the AREA that ties all parts together: `PARTS`, one line a file with `build(kit)`), `peaks-bore.js` and `peaks-bore-light.js` (the tunnels from inside). Checks: `node tools/peaksland.node.mjs [map]` (every point of the plan above, the line against the land), `node tools/peaksbore.node.mjs` (all seven tunnels flown both ways), `tools/peakshide.chrome.mjs` (what is hidden makes no difference).
- **In the order the ice did it.** Rivers first: a net of streams from the whole world's 128 m down to 40 m, slopes as steep as so much water leaves them; the ridges' height is steered toward `wanted` and SUMMITS. Then the ice: every valley of COURSES (points of the plan with floor, half width, how deep the ice cut under the old valley, how steep) is a trough through that; side valleys end in the air. Couloirs and buttresses are told by the way ALONG the valley, so they run straight down; under each couloir lies a fan of scree at 33 degrees, where the woods stand. Then rain for a little while, and crests sharpened. Nine seconds, once: `node tools/wornland.mjs peaks` after any change to it (also after a change of the line near the country's edge; areastest says when it was forgotten). In Node the file is read at once; `WEAR=1` wears it anew.
- **On top, point by point** (`height`): ledges in steep rock, LEVEL (TOWNS), Underledge's shelf, Ironside's benches, the pillar of Nine Bells, rivers to the metre, and last the line's bed (`onLine`: RAIL's `LINE.ground`, cut as rock is cut).
- **Round 38: the great forms of a wall are in the heights, not in its paint** (`troughs`): gullies 150 m and wider, for a net of 40 m holds nothing narrower, buttresses between them, and one stretch of wall broken, the next whole. The walls of round 36 are worn as well and are the limit: none stands more than one square before where it stood when the missions were laid (about Lantern Saddle by nothing at all). After any change of the shape, in this order: `WEAR=1 node tools/wornland.mjs peaks`, `node tools/peakstracks.mjs`, `node tools/wornland.mjs peaks`, then peaksland, areastest, and act5test with Nine Bells several times.
- **Round 39: about Nine Bells and Lantern Saddle, and from High Halt down to the Harp, it is round 36's land again to the metre** (without its needles; end of `wearing`): with walls that stand further back whoever flies as low as the ground lets him comes in lower and meets the far side. After a change of the heights: `STRIKES=1 node tools/act5many.mjs 14 the-timetable,nine-bells,the-stairkeeper normal fair,slow 8`, which counts his falls and says where each was; fourteen flights scatter by half, so ask other dice too before believing in a difference.
- **Its rock has a picture of its own** (`AREA.picture`, tools/bakemassif.py, `glsl.massif`: slabs between long upright cracks). It is laid upright at each of its four sizes (MASSIF_PARS in land-shader.js): turned over itself like the islands' it was the veins of marble. The beds of the rock break off at every crack.
- **What is sheer is rock** (`glsl.weigh`, WEIGH in peaks-ground.js): a map with a point every twenty metres hangs turf and woods down a wall in long triangles; where a wall begins is told by its own lean.
- Snow on the line, on walls and on the sheds begins where the land's does (peaks-rail-look.js, `cold1`: 1,780 to 2,320 m).
- No fin of rock stands between the line and the open valley (`findOpens`, kept in the worn file), and no glacier's head ends in the air.
- Floors, points, levels, abutments stand since 22:00 of round 36: ten missions are built on them.

What the engine has learned for it, for any country:
| In AREA | What it does |
| --- | --- |
| `high: 4200` | sheer rock holds him off up to that height (it was 700 m); the ground a mountain hides is not laid and what stands behind one not drawn (land.js `_hidden`, kit.js `_behind`: 40 % fewer triangles in a valley, no point of the picture different); mountains go on to 110 km (a finer rim, only the sectors in the picture) |
| `levels: [{ inside(x, z), y, box }]` | lakes over their beds: `heightAt` is the higher of the two, `y` may change while he flies. Whoever has the lake draws its surface |
| `stream(x, z, out)` | rivers narrower than 60 m: out = the way to the middle [east, south] and half the width; false: none within 100 m. Without it a thin river is a string of pools |
| `bed(x, z, out)` | a level bed 84 m wide on a hillside (a railway, a road): out = the way to its middle, metres. The far squares' corners are put on its edges: no teeth |
| `under`, `hold` | as in the delta, for any number of tunnels along a line: peaks-bore.js |
| `kit.hides(name, [[x, y, z], ...])` | something long is not drawn while all these places are behind rock (what is under 700 m across needs nothing) |
The fight used to know no ground over 1,200 to 1,500 m (missiles, foes, smoke, his own floor): the numbers in combat.js, ends.js, main.js, jet.js, progress-keep.js are 4,200 now.

**Light under a sea of cloud** (cloud-sea.js, `seaLit`): a sky's `cloud: sea(..., { shade })` says by how much of itself the open sky's light is less under it; under nought it is more, and grey, for a lid at noon gives back a good part of the sun it takes (`thin` -2.6, `clear` -0.9). Ground, trees, towns, lakes, rivers, brooks and his own aircraft all ask there.

What goes wrong: a corner between level ground and a wall is a saw in a net of 20 m: let every slope begin softly (`goesUp`); a rule that cuts a slope without an end cuts a plane up a whole mountain (`steeper`); a camera inside the rock sees the sea and the mountains from below: that is the camera's place and not a hole.

## The ten of the desert (act 3): the lead's plan; a mission bot may better it, but each must be unlike the others

21 **Landfall** (Kettle Point, dawn): off the Morrow's deck in the first light; clear the sky over the shore, then the guns on the jetties, while Tamarisk, whom nobody has met yet, turns up late and helps in its own way.
22 **Ninewells** (noon): take the field away from them without breaking it: the wells are Tamarisk's. Guns and radar yes, derricks no; what is hit burns, costs, and stands there as smoke for the rest of the act.
23 **Dust Devil** (a sandstorm): a column of theirs drives inside the wall of the storm. In and out of the dust, by glimpses, lamps and Evensong's ear.
24 **The Red Stair** (overcast): the low run up the canyon, wall to wall, under the arch, to the radar at Cairn Ridge that has seen every flight so far.
25 **Salt and Glass** (noon): four aces over the white. The heat makes two aircraft out of one: which of the marks is real?
26 **Caravan** (dusk): Tamar's lorries go out over the Long Dunes for water and spare parts. Forty minutes of nothing in four: watch the ridges, they come from behind them.
27 **The Organ** (dawn): a chase between the pillars: the Quartermaster's courier knows the way, he does not.
28 **Tamar by Night** (night): the town is to be punished. No lamps but the fires; flares from below show him what comes. A hold-out from two sides at once.
29 **The Quartermaster** (dusk into night): the field on the Saltglass. Everything he has counted, he now spends. At the end he offers a bargain on the radio, and leaves in the one aircraft that must not be shot down: it carries the books. What he leaves behind, he has set moving.
30 **Old Patience** (dawn): **the act's boss** (docs/BOSSES.md): the Charter's land-ship, 360 m long and 95 m high, crossing the Saltglass toward Fort Tamar at a walking pace, crushing what it left from. Its guns, its engines, its cranes: from outside inward, against its own clock.

## The five new ones of the north (act 2)

Order of act 2: 11 Long Swell, 12 Small Light, 13 White Silence (new), 14 Following Sea, 15 Icebreaker (new), 16 Candle Bay (new), 17 Lights Out, 18 Under the Ice (new), 19 The Cornice (new), 20 Evensong.

- **White Silence** (snow): a picket of theirs sits silent on the glacier and hears everything. It is found by its own steam and by what the snow does; two patrols look for him as he looks for it.
- **Icebreaker** (overcast): one ship opens the drift ice for five others. Stop her, and the ice closes round the rest by itself: who fires at the five wastes his time.
- **Candle Bay** (night, northern lights): the little town keeps its lamps lit for boats that are still out. Hold the sky until the last is in.
- **Under the Ice** (dawn): up the fjord to the glacier's foot: a boat pen in the ice cave behind the falling front. The front breaks off when it is hit: the ice is the weapon.
- **The Cornice** (noon): their guns command the only road; nothing can hit them under the overhang, but the snow above can. Bring it down, and not on the village.

## The ten of the delta (act 4, The Thousand Mouths): the lead's plan; a mission bot may better it, but each must be unlike the others and unlike the thirty before

What is this country's own flying: **the edge of the trees**. Under it, between the walls of the river, nobody sees him; over it everybody does. Rain, steam, brown water, green to every horizon; what is hidden here is hidden from being counted. It is warm, loud with insects and rain, and everybody in it speaks low.
Who speaks: Sundial, Evensong; **Stilt** (a market woman of the Stiltmarket, 30, quick, sells everything, says nothing for free; on an old boat radio); **the Harbourmaster** (the Charter's man on the river: soft, tired, courteous, never raises his voice, is afraid of what lies in the Sleeping Pool); **Lacquer** (their flight of four aces, black with a red edge, who hunt low and speak little); and from mission 37 on **Whistler**, Ember Three's old flight leader, three years on Lantern Island, who has not lost his humour but has lost his patience.

31 **Brown Water** (dawn, mist on the arms): boats leave the Mouths by five arms at once, without a flag. Some are fishermen. He must look before he shoots: low and slow past them; what lies under the awnings, how deep they lie, who waves. Guns come out from under the nets on the wrong ones. Rank: none of the innocent hurt.
32 **Under the Edge** (noon): the low run up the Amber, 38 km between walls of trees, to bring home a picture of a place called Lantern Island. Watchtowers and a patrol see whoever goes over the edge of the trees; boats, ropes across the river, a bridge, herons that rise and give him away. The camera is the weapon.
33 **Cutgrass** (warm rain): a strip under nets that nobody finds from above. It opens for forty seconds when one of theirs comes in to land. Follow a transport through the rain without being seen, and be there when the nets are drawn back.
34 **The Teeth** (haze, noon): Lacquer, four aces, among fifty-eight teeth of stone. They know the holes and wait behind the rocks with cold engines: shadow, smoke, birds and their own mistakes show them. A hunt from both sides.
35 **Sea Fire** (night, no moon): barges with their lamps out. The warm water glows where it is stirred: only the wakes show them. The deep wakes are ammunition; one shallow one carries people under its deck, and is towed between the others on purpose.
36 **Stiltmarket** (storm in the afternoon): the town has talked, and helicopters come to burn it. Boats full of people go out under the bridges in every direction; rain puts out what burns if he gives it the time.
37 **Lantern Island** (night into dawn): the camp. Towers, searchlights and guns go; nothing may fall on the huts. Then Drover puts down on the river and needs seven minutes. Whistler steals the aircraft on the island's little field and comes up beside him: a wingman for the rest of the act.
38 **The Long Veil** (dawn, spray in the sun): what the barges carry is made behind the great fall. The way in is through the water: a run at 330 metres of falling river, a cave behind it as large as a cathedral with cranes and lamps in it, and out by the side before it comes down. (The act's picture for the eye.)
39 **Firebreak** (dusk, smoke): they burn the forest to burn the evidence. Three flying boats of Drover's scoop water out of the Sleeping Pool and drop it on the fire's front before Hundred Steps, where eight hundred people have climbed the temple. He keeps the sky over them, in smoke, by the light of the fire. One long wooded island in the Pool was not there on the map.
40 **The Ferryman** (night, rain, lightning): **the act's boss** (docs/BOSSES.md): the island in the Sleeping Pool gets up. A thousand metres of floating works under a forest of its own: the trees slide off it as it rises, the river falls two metres when it leaves its bed, and it goes down the Amber toward the sea with everything the Charter has hidden here, pushing the water before it over the Stiltmarket. From outside inward: the guns under the trees, the paddle houses, the four great doors, the thing it was built round. It must not reach the Mouths.

## Act 6, Smokeholm (`fire`): the lead's plan (round 43). Names and metres are fixed: five bots build on them at once

The panel he has already seen in the campaign menu (`art/pic2-act-fire-2.webp`) is the promise: a black mountain with rivers of lava down its sides, a gun as big as the mountain standing in the fire, ash and lightning over it, bombs of rock falling with tails of smoke, black sand with the glow lying wet in it, steam where the fire meets the sea. **Look at it before anything else.**

**What is this country's own flying: heat.** The ground is alive, and it shoots at both sides. Low over lava nobody can lock on him and a missile that is after him loses him; but he warms up, and he has to get off it again before he burns. Ash chokes the engine and blinds the radar; lightning lives in it. So he hides in the fire, runs from hot to hot, cools down over the sea.
It must be told from the five before it at one glance: black, red and steam-white; one green island; a sky that is never quite clean.

**Who speaks** (everybody talks casually: contractions, short, American; nobody is formal). Sundial, Evensong, Ember Two, Ember Three, Whistler, Drover. New: **Tremor** (`tremor`): 26, watches the mountain from a hut on its shoulder, all alone with her drum and her thermos; talks fast, is thrilled by things that ought to scare her ("Okay, that's bad. That's so cool, but it's bad."); knows to the second when it blows. **The Forgemaster** (`forgemaster`): the Charter's master builder, sixty, big, warm, jolly; loves the thing he has built like a daughter ("Isn't she something?") and has never once thought about where it points; toward the end he starts to. **Clinker** (`clinker`): three aces in soot black with glowing edges, whose engines eat ash; they live in the smoke, finish each other's sentences, and laugh.

**The map** (metres from the country's middle; x east, z south, so north is minus; `cell` 20, size 40,960; the sea all round, `rim: 'sea'`; heights over the sea). LAND shapes everything between these points; the points stand.
- **Holm**, the great black island, x -11,500 to 9,800, z -13,500 to 3,000.
  - **Old Smoke** (-3800, -7600) 2,100: the mountain: one steep, clean cone, 31 degrees near the top, a crater 700 m across and 260 m deep with a lake of lava in it, yellow crusts on its lip. On its west shoulder an old dead crater, **the Thumb** (-6400, -6600) 1,180, and on its rim Tremor's hut, **the Perch** (-6300, -6350).
  - **The Red Burn**, a river of lava, 40 to 90 m wide between black banks it has built itself: from the mountain's foot (-2600, -5600) 900 · **the Red Fall**, 120 m straight down (-1500, -4700) · (-800, -3900) 430 · **First Fork** (300, -2700) 260 · **Second Fork** (900, -1700) 180 · **Third Fork** (1700, -600) 105 · **Hissing Bay** (2600, 1900), where it runs into the sea in steam. At each fork a side channel goes off to the east; what runs in it can change (mission 53).
  - **The Works**: three foundries on benches beside the Burn, one below each fork, east of it: **Number One** (1300, -3100), **Number Two** (2100, -1900), **Number Three** (3000, -700); black halls with fire in the roofs, moulds as long as streets, chimneys. West of it, on the other bank, **the Rows** (-600, -1500): the huts of the people who have to work there. **Hammer Quay** (4600, 2100): the harbor: quays, cranes, ships, tanks.
  - **The Hearth** (5600, -6200): an old crater 3,200 m across inside, its rim 560 to 760 m, sheer inside, its floor at 60 with a lake of lava round the middle. In the middle stands **the Bellows** (base 900 m across, 900 m high: it looks out over the rim, in smoke and scaffolding, the whole act long). **The Grate** (5200, -4350), a gap 600 m wide in the south wall: road and lava go out by it.
  - **The Cinders** (-8200, -2500): a black plain 7 by 5 km at 60 to 140 m with some twenty small red cones, and across it **the Seam**, a crack from (-10600, -4300) to (-5900, -1300), 5.6 km long (mission 57 opens it).
  - **Black Strand**: a beach 8 km long and 300 m wide from (-10500, 900) to (-3200, 2700), black wet sand, white surf; off it **the Stokers**, twelve stacks of basalt 60 to 140 m high round (-6800, 3900); at its east end **the Staves**, a cliff of six-sided columns, with **the Eyelet** (-2300, 3300), an arch 100 m wide he can fly through.
- **Lamb Holm** (-12500, 11500), 5 by 4 km, hills to 310: the only green island: walls, sheep, a waterfall; **Greyling** (-12100, 12900), its harbor village: 160 houses in colors with grass on their roofs, a church, a mole, fishing boats. 900 people who were offered money to leave and said no.
- **Kiln** (14500, -3500): a dead cone 640 m high, broken open to the south, the sea in its crater: the Charter's fuel ships lie in there.
- **The Basins** (-14500, -12000): a flat pale island 3 km across, 90 m, with hot pools in turquoise, white and rust.
- **The Sisters** (3000, -17200) 380 and (6200, -17900) 290: two small cones that puff.
- **The Shallows** (11500, 10800): nothing. Pale water over a bank at 40 m. In mission 55 an island is born here: **the Newborn**, 1,300 m across, 190 m high at the end; from mission 56 on it stands there and smokes.
- **The Morrow**, our carrier, lies at (-6000, 17500) where a mission needs her.

### The ten (51 to 60); each unlike the others and unlike the fifty before

51 **Black Sand** (dawn): the act's first sight: black island, red rivers, white steam, and something far too big in the smoke behind the ridge. Coast batteries lock on to whatever flies over the sea or the sand. The one place they can't see him is low over the fire: he runs from one tongue of lava to the next, warm, warmer, off again, and takes the batteries from inside. Then our boats land on Black Strand. (It teaches the heat, and nobody has to read anything.)
52 **House Call** (clear morning, white steam): Tremor wants the mountain's temperature. Five thermometers, five holes in the ground: he flies down into craters and vents, lets go, and pulls out over the rim. No enemy at all, until the second half, when Clinker comes up out of the smoke to see who's there; and the fifth hole is Old Smoke itself, and it coughs. What the thermometers say: somebody is *pulling* on this mountain.
53 **The Red Burn** (night, by the light of the lava): he decides where the fire goes. Gates and banks of the three forks can be shot open and shut: turned one way the river runs into the foundry, the other way toward the Rows, where the people are. Three forks, three foundries, a river that takes its time to get there, and a wrong gate to put right again.
54 **Follow My Lights** (noon, black as night, ash falling): Greyling has to get out. Three flying boats of Drover's with 900 people, and none of them can see: they follow his lamps, wherever he goes. He picks the way between walls of ash and lightning, not too fast, not through the thick of it, and theirs come looking for the lamps too.
55 **Born at Noon** (hard blue noon): a convoy brings the last piece of the gun, a ring as big as a cathedral, on the biggest ship they've got. In the middle of it the sea turns pale, and boils, and stands up. Black jets as high as a mountain, where the water goes white four seconds before; the escort runs; an island rises under the last ship and lifts her clean out of the sea.
56 **On the Hour** (yellow haze, afternoon): bombers in armor that his missiles hardly scratch, on their way to our boats on the Strand. Old Smoke goes off like a clock now. Tremor counts. He's the bait: he brings them over the mountain at the right second, and gets out from under it himself.
57 **The Curtain** (dusk): the Seam opens: a wall of fire five and a half kilometres long and 250 m high, with gaps that open and shut and wander. Rockets stand behind it and fire over it. Through a gap, hit, back through the next one; and at the end Clinker shows how well they know it.
58 **Dry Lightning** (night, in the ash): no moon, no radar, nothing. Clinker is in there with him. Everything there is to see is in the flashes: half a second as bright as day, and then only what he remembers. The display keeps where they *were*.
59 **Falling Weather** (ash sunset, the sun a red coin): the Bellows tries itself out, on the Morrow. Lumps of molten rock as big as houses come over the horizon, slow, tumbling, and he has to break them up before they land, and then the pieces. In between one look over the rim: now he sees what it is.
60 **The Bellows** (night, then morning): **the act's boss**. The first real shot is meant for Halcyon, four hundred kilometres off, so that a city signs. The scaffolding falls away, and it stands up.

What the end leaves for act 7: the gun was only the loud half of it. Something quiet is already hanging over Halcyon.
