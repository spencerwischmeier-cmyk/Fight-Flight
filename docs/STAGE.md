# The stage of the bosses (round 33)

What Spencer asked for is in `docs/BOSSES.md` (the lead's); this is how it is built. `src/boss.js` is one stage for every great enemy, `game.boss`. The ships stay the fight's.
Checks: `node tools/bosstest.node.mjs` (the bar, the steps, both blows with who stays and who flees, the film's rules, the Long Night whole). Pictures, on the real page:
`shot.sh 280 env W=844 H=390 node tools/bossreal.chrome.mjs [names]` (wharf, wharffilm, wharfblow, wharfend, wharflast, m10; ln, lnfilm, lnblow, lnopen, lnend, lnlast, evensong; lesser; seat; cost, costln).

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
| `tint`, `thick` | the paler air behind it, times the haze's own light |
| `lesser: true` | no card, no film, no blow, no pale air: the bar, a groan, the trembling |

**Shots** are in half lengths of the ship (its larger half), `[right, up, back]` of its middle, turned with its heading. `still: true`: the eye stays where it was as the shot began and the ship goes by. `his: true`: the eye is `back` metres behind HIS aircraft,
through a lens so long that the ship fills `fill` of the picture: nothing is faked, it is what a long lens does, and it is the picture that says how large the thing is. Every cut sets `world.reset` (the clouds' picture starts afresh).
While a film runs his aircraft flies level, comes round toward the ship (at the end: away from it), brakes near it, `player.invuln` is held up and the missiles in the air are gone. Any button ends it after two seconds; two seconds of peace follow. The seat's view waits (`rig.mode` is lent to 'chase').

## The great blow

Five seconds of gathering (as long as the take of `bossCharge` that was picked: 3.6 or 4.6 s), its own guns silent; then 68 to 70 of a hundred for whoever is in it, never the whole of a sound jet; then seven seconds (`F.hush`) in which nothing on it fires.
- *line* (the Nightwharf): follows him until 1.25 s before it fires, then is fixed; it cannot be swung further than 78 degrees off the bow. Its lane is drawn in red.
- *side* (the Long Night): goes from bow to stern in four seconds. In it is whoever is within 110 m + 15% of the distance of the height of her keel. The slice of the sky is drawn in red.
The words say whether he is in it NOW: GET OUT OF ITS LINE turns into CLEAR OF IT: STAY THERE. Not begun while it cannot be brought to bear, in a film, or in the first seconds after a step.

## The ships

- **Scale.** `S.scale` (Nightwharf 2.2, Ironwake and Hollowtide 1.6): the shape, `PARTS`, `solid()` and everything the shape is asked stay in the shape's own metres; `body` carries the scale, so `world()` and `inv` do too. Lengths in the code are times `this.scale`.
  In the shader `uGrow.x` lays plates, seams and runs out in true metres, and `uPorts` draws rows of windows a metre wide (no triangles). What is as large as a man or an aircraft is modelled divided by the scale (`MAN`, `rail`, `ladder`, `door`, `parked` in `fortress-shape.js`): that, not size, is what tells the eye how large it is.
- **`rows`** (lamps along its edges, a slow wave of light down each; red when two steps are gone), **`beams`** (searchlights; the first two look for him), **`slab(i, step)`** (where armour comes off as a step falls), **`falls`** (seconds), **`loop`** (its engines' sound).
- **It lies where it fell**: `hulk`, until the fight is cleared.
- **The Long Night** (`airship*.js`): 620 m, 18,000 triangles near by and 7,800 more of ribs once she is open. She takes the Nightwharf's place in the fight (`take`, `off`) as Old Patience takes the cruiser's; `combat.spawnLongNight(o)`, news under 'longnight'. Her skin is known to the shader by its glow, 0.003, the ribs by 0.0075;
  `look.skin` is `[burnt away forward of this z, lit from inside, torn open before the heart, how strongly the seams breathe]`. In the replay she is the fourth of the great ones (`src/great-tape.js`).
- Cost, measured on the real page: the Nightwharf 7 or 8 draws and 22,000 triangles at 1,100 m, 4 draws and 1,000 far off; the Long Night 6 and 20,000, open 7 and 28,000. The light of the blows and the searchlights is one draw, the pale air one, the eight fighters beside it one.
