# The stage of the bosses (round 33)

What Spencer asked for is in `docs/BOSSES.md` (the lead's); this is how it is built. `src/boss.js` is one stage for every great enemy, `game.boss`. The ships stay the fight's.
Checks: `node tools/bosstest.node.mjs` (the bar, the steps, both blows with who stays and who flees, the film's rules, the Long Night whole). Pictures, on the real page:
`shot.sh 280 env W=844 H=390 node tools/bossreal.chrome.mjs [names]` (fy...: the Ferryman, below; fyagain, lnagain, opagain: the debrief's film of each; wharf, wharffilm, wharfblow, wharfend, wharflast, m10; ln, lnfilm, lnblow, lnopen, lnend, lnlast, evensong; lesser; seat; cost, costln; and `playwharf`, `playln`, `playop`: the film, what he sees when the stick is his, and twelve moments of a fight as a pilot flies it, each with its share of the picture's width said in words. VIEW=cockpit, W=390 H=844, MANY=3; Old Patience wants AREA=desert).

## Putting a great enemy on it

Anything that is a `Fortress` (`src/fortress.js`) gets it by having `stage` in its list: the name of an entry of `BOSSES`, or a table of its own (Old Patience brings hers, the cruiser and the submarine theirs). Nothing else has to be called: the stage sees
a ship of its own in the sky and gives it the bar, the steps, the blow, the shaking, the shadow and the end. A mission adds `game.boss.omen(k)` (0 to 1, every frame of the half minute before) and `game.boss.raise({ id, name, line, F, film })` as it is seen.

| In the table | What |
| --- | --- |
| `name`, `line` | the card in the film; the name stands over the bar as well |
| `music` | the mood (`src/audio.js`): whoever asks for 'boss' while it is there gets this |
| `half` | half its width, height, length, true metres: shadow, trembling, film and light are measured by it. `mid`: its middle's height over `pos`, for what stands on the ground |
| `steps` | `{ kinds, need }` (which parts, how many have to go), `{ heart: true }` the core, or `{ left: F => 1 to 0 }`. Each is one third of the bar, and every hit moves it. Only the parts of the step he is at are marked on the display |
| `film`, `short`, `end` | shots, below: the first time, every time after, and the seconds after its heart has gone |
| `blow` | `kind: 'line'` or `'side'`, `every`, `first`, `word` (what to do, on the display), `toast`, `say` (radio), `hits`, `misses` (what its captain says), `after`; `{ own: true, gather, wide }`: it has one of its own and says so in `F.blowing` / `F.burnT` (`_theirs`) |
| `station` | `{ bow, up, fills }`: where he is when the film hands over: so many degrees off its bow, so many metres over `pos`, as far off as makes it four fifths of `fills` of the picture's width; at 398 knots, his nose on it (`HANDED`, `OFF` in boss.js: time to look comes from distance, not from hanging there slowly) |
| `hatch` | where the fighters that join in come out of it, its own metres |
| `leash` | from no further than this is a part of it locked (2,600 m unless said) |
| `tint`, `thick` | the paler air behind it, times the haze's own light |
| `lesser: true` | no card, no film, no blow, no pale air: the bar, a groan, the trembling |

**Shots** are in half lengths of the ship (its larger half), `[right, up, back]` of its middle, turned with its heading. `still: true`: the eye stays where it was as the shot began and the ship goes by. `his: true`: the eye is `back` metres behind HIS aircraft,
through a lens so long that the ship fills `fill` of the picture: nothing is faked, it is what a long lens does, and it is the picture that says how large the thing is. Every cut sets `world.reset` (the clouds' picture starts afresh).
While a film runs `player.invuln` is held up, his own gun is quiet and the missiles in the air are gone. Any button ends it after two seconds; five seconds of peace follow. The seat's view waits (`rig.mode` is lent to 'chase').

**The hand-over** (round 34, the lead's order: every boss right in front of him when the stick is his). `_stand` holds his jet on the `station` beside the moving ship for the whole film, whatever he was doing before and whenever he ends it, wingmen with him; the last second and a half
of the film runs into his own view with no cut; a part of the step is chosen (`_aim`). It takes 55 to 58 % of the width then. Hands off the stick, he slows down and his nose comes up in time (`eased`); whoever steers, steers.
`game.boss.glimpse({ s, eye, at, fov })` is a look at something that is no boss (the ice front, an avalanche): no card, one second at least.

## How large it is while he fights it

What counts is not its metres but its share of the picture. `node --import ./tools/bossshare.mjs tools/missiontentest.node.mjs` (missionact2test with PART=evensong, sandstest) flies the fight and says it: the middle of all the frames in which it is in the picture. Goal: 25 % or more.

| | lying | from the seat | upright | lying, before |
| --- | --- | --- | --- | --- |
| Nightwharf, 730 m | 30 % | 28 % | 56 % | 15 % |
| The Long Night, 1,150 m | 29 % | 27 % | 59 % | 11 % |
| Old Patience, 1,000 m (r34-sands) | 32 % | 30 % | 64 % | 17 % |
| The Ferryman, 1,000 m (mission 40, nine fights on Normal) | 42 % | 41 % | 70 % | 24 % |

Three things make it so: its size; the lens (`lens()`: 1.4 lying and from the seat, 1.16 upright, the camera as much further back, so that his own aircraft stays as large as ever); and the leash (its parts lock from 2,600 m at most: combat.js, `lockFrom`), with the helpers coming out of the ship itself.
**One frame, one name**: over its body the display draws only the part he is aiming at. `game.boss.over(point)` says whether a point stands before or behind the body as he sees it; hud.js (which knows the stage as `hud.great`) leaves out foes, friends and the mission's marks there, marks.js its small shapes, and close to it BASE is on the radar only.
Instead every part that can be hit now carries a slow red lamp on the ship itself (`_wanted`, fortress.js).

## The great blow

Five seconds of gathering (as long as the take of `bossCharge` that was picked: 3.6 or 4.6 s), its own guns silent; then 68 to 70 of a hundred for whoever is in it, never the whole of a sound jet; then seven seconds (`F.hush`) in which nothing on it fires.
- *line* (the Nightwharf): follows him until 1.25 s before it fires, then is fixed; it cannot be swung further than 78 degrees off the bow. Its lane is drawn in red.
- *side* (the Long Night): goes from bow to stern in four seconds. In it is whoever is within 110 m + 15% of the distance of the height of her keel. The slice of the sky is drawn in red and glows faintly, so that the safe side is seen at once.
The words say whether he is in it NOW: GET OUT OF ITS LINE turns into CLEAR OF IT: STAY THERE. Not begun while it cannot be brought to bear, in a film, or in the first seconds after a step.

Two more kinds (round 35), for one that lies on the ground, and several blows on one ship: `T.blow.by { name: { kind, wait, ... } }`, `F.nextBlow()` says which, `F.canBlow()` whether now, `F.fired(kind, way)`, `F.blown()`, `F.front(t)`:
- *flood*: a wall that goes out from it over the ground, `arc` to each side of the way to him, `speed` 330 m/s; in it is who is lower than `safe` metres over `F.water` as it goes by. Climb over it.
- *sky*: fire in the air between `low` and `high` metres over `F.water`, three seconds long. Get under it, down to the trees.
Both are drawn as a level all round him, the side that burns red; a word of its own for who is out of it (`clear`). `glimpse({ ..., hold: station })`: a look at something of the ship itself, and he stands before it when it is over (the stone man getting up).

## The ships

- **Scale.** `S.scale` (Nightwharf 3.4, the Long Night 1.85, Ironwake and Hollowtide 1.6): the shape, `PARTS`, `solid()` and everything the shape is asked stay in the shape's own metres; `body` carries the scale, so `world()` and `inv` do too. Lengths in the code are times `this.scale`.
  In the shader `uGrow.x` lays plates, seams and runs out in true metres, and `uPorts` draws rows of windows a metre wide (no triangles). What is as large as a man or an aircraft is modelled divided by the scale (`MAN`, `rail`, `ladder`, `door`, `parked` in `fortress-shape.js`): that, not size, is what tells the eye how large it is.
- **`rows`** (lamps along its edges, a slow wave of light down each; red when two steps are gone), **`beams`** (searchlights; the first two look for him), **`lamps`** (how many times larger the lamps of a dark ship are drawn), **`slab(i, step)`** (where armour comes off as a step falls), **`falls`** (seconds), **`loop`** (its engines' sound).
- **It lies where it fell**: `hulk`, until the fight is cleared.
- **The Long Night** (`airship*.js`): 1,150 m, 18,000 triangles near by and 7,800 more of ribs once she is open. She takes the Nightwharf's place in the fight (`take`, `off`) as Old Patience takes the cruiser's; `combat.spawnLongNight(o)`, news under 'longnight'. Her skin is known to the shader by its glow, 0.003, the ribs by 0.0075;
  The lights of the north lie on her back and her edges (fortress-look.js), or from above she is a hole in a dark sea. `look.skin` is `[burnt away forward of this z, lit from inside, torn open before the heart, how strongly the seams breathe]`. In the replay (`src/great-tape.js`) the Nightwharf is 0, the cruiser 1, the submarine 2, she 3, Old Patience 4, the Ferryman 5, the Stairkeeper 6: whoever is new there writes four numbers of its own (`now(G, o)`) and takes them back (`then(G, a, b, v, dt)`).
- **The Ferryman** (`ferryman*.js`, round 35; act 4, the Sleeping Pool): 1,000 m, scale 2.5, fetched by `behind('ferry')` when somebody wants him (`ferryman(C)`, then `C.ferryman`, `C.spawnFerryman({ film })`). He takes the Nightwharf's place in the fight as she does. In his shape's own units the water is at y = 0
  when he is up; asleep he lies 40 units (`SLEEP`) lower, his deck just under the river and the trees standing in it. `send({ ..., asleep: true })`: no mark, no name, no music; `show(film)` wakes him. All that moves follows from a few numbers (`rise`, `doors[4]`, `standT`, `wokenT`: `shows()`), so the replay needs four of them
  (`now`, `then`). His forest (650 trees), his birds and the falling water are worked out by the chip: the script only turns clocks (`go`: when each group of trees goes: 0 all, 1 to 6 over a gun, 7 the last).
  The old man is a sculpture: `tools/ferrystone.mjs` works him out as a solid and writes `ferryman-stone.js` (CELL=1.86: 14,500 triangles; smaller is finer). `tools/ferryview.mjs` draws ship, doors, man without a browser. His paint is the Nightwharf's with words put in (`paint` in ferryman-look.js): a corner's glow of 0.0125 is
  hewn stone, 0.0145 earth, 0.0165 iron that was never under water; whatever is redder than nine times its blue burns as a furnace does. `uLampOn`: the lamp lights him and his deck.
  Checks: `node tools/ferrytest.node.mjs` (FLY=1: a simple pilot flies him three times; SAFE=1: unhurt, how long: 4:40 to 5:50, the middle of the fight at 24, 27 and 36 % of the width). Pictures: `bossreal.chrome.mjs` fysleep, fyfilm, fyup, fydoors, fystand, fystandfilm, fyend, fyblow, fyfar, fycost, fyagain, with AREA=delta and FYSKY=deluge.
  Round 35, second half. **In the table** `lens: [near, far]` (a lens that comes in with the distance while he looks at it, and out as it leaves the picture), `guard: true` (his side is asked of the shape two seconds ahead: TERRAIN, and in the last 1.3 s the hot air lifts or turns the jet the shortest free way),
  `guide: true` (the display aims at what the step is about by itself), `after` (a station: he has it before him when the end's film is over), `quiet` (seconds of no music at the end); a shot with `man: true` (round one who stays: `F.watched`), `clear` (metres over the trees). Out of the picture every boss has one large arrow (`_lead`; hud.js asks `leads`).
  **A blow with `awe: true`**: the light goes, the air trembles, the music breaks off a second before (`_dread`), the ship does its own part (`F.gathers(kind, t, wait)`), `F.blowWait(kind)` says how long there is (the sky: longer the higher he flies, never steeper than 25 degrees down), `share` what it costs, `_passes` the wall going by. The Ferryman tolls his bell (`ferryman-bell.js`, made of eight tones),
  sends up the birds and lifts his bow for the river; for the sky fourteen mortars go off along his back and hang over the river as red stars; the lamp finds him with a cone of light. River and sky take turns. His doors open on the side he is on, six seconds in ten; what is told over the bar: `F.telling()`.
  Whoever wants to know what a fight does to a pilot: `node --import ./tools/bosswatch.mjs --import ./tools/bossshare.mjs tools/mouthstest.node.mjs normal 3 the-ferryman`; the whole mission in 44 pictures: `SHOTS=./ferryshots.mjs COLS=6 node tools/veilreal.chrome.mjs` (LAST=1: its end); fywave: the wall from low before his bow; `ferrysteps.node.mjs`, `ferrybell.chrome.mjs`.
- **The Stairkeeper** (`keeper*.js`, round 36; act 5): 1,192 m, scale 2.5, thirteen carriages (nine and the four engines between them), fetched by `behind('keeper')` (`keeper(C)`, then `C.keeper`, `C.spawnKeeper({ film, at: 'north' | 'bore' | 'glen' | 'harp', gone })`, `K.omen(k)` before it). It takes the Nightwharf's place in the fight.
  **It bends.** Its shape is drawn as if it stood on a straight line; each carriage stands on the rails by itself (`halves[i]`, two places of `LINE.at` a carriage), a corner knows its carriage (`aCar`) and the chip has a matrix for each (`uCars`): one draw for all of it. `toOwn(p)`: a point of the world in its own metres; the stage asks that of whoever has it (`own` in boss.js, `Fortress.own`).
  Where it is follows from one number, `s` (metres of the line; it comes down, so s grows smaller). Walls, windows, clocks, glass and snow are worked out in the shader: a corner's tiny glow says what it is (`WALL` 0.0125, `ROOF` 0.0145, `TURNED` 0.0165, `CLOCK` 0.0185, `GLASS` 0.0205), and its colour says where on the wall, in tenths of 255, so that no window is ever cut. The clocks show the time of day as it is where he sits.
  Four numbers for the replay: s, the gun, wings and clock, whether it stands; its end follows from `fallT` alone (`_fallen(i, t)`, `_gunFalls(t)`).
  New words of the stage, for whoever comes next: `T.walls` (between mountains: `_between` looks for the place from which most of it is seen; his nose may point 17 degrees down or 13 up); a shot with `own: 'name'` (the ship's `shot(q, k, eye, at, cut)` puts the eye); a blow of `kind: 'ship'` (the ship's `aims(b)`, `bears(B)`, `burns(b, dt, stage)`: true while it goes on, `marksBlow(...)`: true if he is in it); `F.leadAt` (where the arrow points while the thing itself is out of the world); `stage.blaze` (a flash over the whole picture); `T.swing` (how much tighter he turns while it is behind him: he had the last ones out of the picture for half of a fight).
  **`src/keeper-slide.js`**: a mountainside that comes down: `mountain(x, z, { from, wide, wait, hurts })`, for any mission in any country with walls; it finds its way by the heights, pours over cliffs, is drawn by the north's clouds of snow (`north-white.js`: whoever throws `puff`s without a job of its own has to set `live`). `Slide.above(C, p)`: the place on the wall that would bring it down on p.
  **`src/keeper-warn.js`**: `Band`: where a great blow will come down lies on the land itself, a broad red band with arrowheads running down it (`Band.slide(S)`, `Band.sheet(at, h, ground)`, `Band.show(k, hot, from, dt)`), never on the display; `Flash`: the light of the great gun, which a wall beside the muzzle does not cut. The wall tells it too: `Slide.stirs(k, dt)` (dust and first stones) and `Slide.cracks()` (the snow tears along the top).
  What is shut (the engines between two blows, the breech between two shots) can be hit for a third: `e.shut`, and `own.takes(e, damage)`, asked by `combat._hitEnemy`; on the breech every hit also brings the next shot, and with it the opening, sooner. `T.nearest`: how near he may be put to it at the hand-over; `T.horn`: its own horn. The film's last shot and the hand-over are where it has come out of the cutting (`_handed`).
  Checks: `node tools/keepertest.node.mjs` (over the real country; PLAIN=1 over a made-up one; FLY=1 a simple pilot), `node tools/keeperview.mjs` (its shape without a browser), `node tools/keeperlines.mjs` (its words for the voices); the whole mission: `node tools/bellsmany.mjs 6 the-stairkeeper`. Pictures: `bossreal.chrome.mjs` with AREA=peaks: skup, skfilm, skblow, skslide, skrun, skgun, skshot, skend, skfar, skagain, skcost, skwarn (the wall as it warns), skfilm2 (the film from where the mission begins it). On the page's own clock: `SOUND=1 SHOTS=shots/x FROM=home node tools/keeperlive.chrome.mjs 60` (frames, every sound as it starts, a whole short fight).
- Cost, measured on the real page: the Stairkeeper 13 draws and 41,000 triangles at 1,100 m; the Ferryman 13 draws and 43,000 triangles, with the stone man up 14 and 58,000 (the wall and the birds one more each while they are there); the Nightwharf 8 or 9 draws and 24,000 triangles out to 6 km; the Long Night 6 and 22,000, open 7 and 29,500. The light of the blows and the searchlights is one draw, the pale air one, the eight fighters beside it one.
