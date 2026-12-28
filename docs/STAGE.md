# The stage of the bosses (round 33)

What Spencer asked for is in `docs/BOSSES.md` (the lead's); this is how it is built. `src/boss.js` is one stage for every great enemy, `game.boss`. The ships stay the fight's.
Checks: `node tools/bosstest.node.mjs` (the bar, the steps, both blows with who stays and who flees, the film's rules, the Long Night whole). Pictures, on the real page:
`shot.sh 280 env W=844 H=390 node tools/bossreal.chrome.mjs [names]` (wharf, wharffilm, wharfblow, wharfend, wharflast, m10; ln, lnfilm, lnblow, lnopen, lnend, lnlast, evensong; lesser; seat; cost, costln; and `playwharf`, `playln`, `playop`: the film, what he sees when the stick is his, and twelve moments of a fight as a pilot flies it, each with its share of the picture's width said in words. VIEW=cockpit, W=390 H=844, MANY=3; Old Patience wants AREA=desert).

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
| `station` | `{ bow, up, fills }`: where he is when the film hands over: so many degrees off its bow, so many metres over `pos`, as far off as makes it `fills` of the picture's width |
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

Three things make it so: its size; the lens (`lens()`: 1.4 lying and from the seat, 1.16 upright, the camera as much further back, so that his own aircraft stays as large as ever); and the leash (its parts lock from 2,600 m at most: combat.js, `lockFrom`), with the helpers coming out of the ship itself.
**One frame, one name**: over its body the display draws only the part he is aiming at. `game.boss.over(point)` says whether a point stands before or behind the body as he sees it; hud.js (which knows the stage as `hud.great`) leaves out foes, friends and the mission's marks there, marks.js its small shapes, and close to it BASE is on the radar only.
Instead every part that can be hit now carries a slow red lamp on the ship itself (`_wanted`, fortress.js).

## The great blow

Five seconds of gathering (as long as the take of `bossCharge` that was picked: 3.6 or 4.6 s), its own guns silent; then 68 to 70 of a hundred for whoever is in it, never the whole of a sound jet; then seven seconds (`F.hush`) in which nothing on it fires.
- *line* (the Nightwharf): follows him until 1.25 s before it fires, then is fixed; it cannot be swung further than 78 degrees off the bow. Its lane is drawn in red.
- *side* (the Long Night): goes from bow to stern in four seconds. In it is whoever is within 110 m + 15% of the distance of the height of her keel. The slice of the sky is drawn in red and glows faintly, so that the safe side is seen at once.
The words say whether he is in it NOW: GET OUT OF ITS LINE turns into CLEAR OF IT: STAY THERE. Not begun while it cannot be brought to bear, in a film, or in the first seconds after a step.

## The ships

- **Scale.** `S.scale` (Nightwharf 3.4, the Long Night 1.85, Ironwake and Hollowtide 1.6): the shape, `PARTS`, `solid()` and everything the shape is asked stay in the shape's own metres; `body` carries the scale, so `world()` and `inv` do too. Lengths in the code are times `this.scale`.
  In the shader `uGrow.x` lays plates, seams and runs out in true metres, and `uPorts` draws rows of windows a metre wide (no triangles). What is as large as a man or an aircraft is modelled divided by the scale (`MAN`, `rail`, `ladder`, `door`, `parked` in `fortress-shape.js`): that, not size, is what tells the eye how large it is.
- **`rows`** (lamps along its edges, a slow wave of light down each; red when two steps are gone), **`beams`** (searchlights; the first two look for him), **`lamps`** (how many times larger the lamps of a dark ship are drawn), **`slab(i, step)`** (where armour comes off as a step falls), **`falls`** (seconds), **`loop`** (its engines' sound).
- **It lies where it fell**: `hulk`, until the fight is cleared.
- **The Long Night** (`airship*.js`): 1,150 m, 18,000 triangles near by and 7,800 more of ribs once she is open. She takes the Nightwharf's place in the fight (`take`, `off`) as Old Patience takes the cruiser's; `combat.spawnLongNight(o)`, news under 'longnight'. Her skin is known to the shader by its glow, 0.003, the ribs by 0.0075;
  The lights of the north lie on her back and her edges (fortress-look.js), or from above she is a hole in a dark sea. `look.skin` is `[burnt away forward of this z, lit from inside, torn open before the heart, how strongly the seams breathe]`. In the replay she is the fourth of the great ones (`src/great-tape.js`).
- Cost, measured on the real page: the Nightwharf 8 or 9 draws and 24,000 triangles out to 6 km; the Long Night 6 and 22,000, open 7 and 29,500. The light of the blows and the searchlights is one draw, the pale air one, the eight fighters beside it one.
