# Fire, smoke and trails

What burns, smokes, splashes and streaks, and how to look at it without waiting for the browser.

## The picture it is all drawn from

`art/smoke.webp` (150 KB; 5.6 MB on the card) is made by `python3 tools/bakesmoke.py` (`tools/bakesmoke.c`, 20 seconds of processor): real clouds of
soot worked out in a box, bulges on bulges, with light let in from six sides. Each point says how much the smoke hides (a), how bright it is with
light from all round (b) and which way that leans (r right, g up). So one look-up gives a flat puff its bright side, its dark side and the shadow
of each bulge, wherever the sun is. `src/smoke-picture.js` fetches and unpacks it and holds one uniform, `SMOKE`, that every shader shares; until it has
come the same places hold soft uneven blots without a rim (`blots`; `LAB_WAIT=1` draws the lab with them).

| rows (of 1024) | what |
|---|---|
| 0 to 255 | four lumps of hard, rolling smoke (blasts, columns, dust) |
| 256 to 511 | four lumps of old, soft, torn smoke |
| 512 to 767 | two tongues of flame (b: how hot), two jets of thrown water |
| 768 to 895, 896 to 1023 | two ropes of smoke that repeat along their length: fresh, and old and broken |

`art/boil.webp` (33 KB; 1.4 MB on the card; `python3 tools/bakeboil.py`, `tools/bakeboil.c`) is the face of one great body of smoke, a square that repeats both ways: r, g which way the light leans, b how
bright (dark in the creases), a how far it stands out. `src/boil-picture.js` fetches it (`BOIL`) and mends its edges (`heal`: the file's packing blurs one grey page into the next, and the seam was a dark line).

## The burst (round 20)

What a missile does to an aircraft is not built of puffs: it was worked out. `tools/bakeburst.c` throws a few litres of burning fuel out into still air, carried on the way the aircraft was going, and solves the air's own law step by step
(the gas swells as it burns, leaves soot, cools from the outside in, rolls up); `python3 tools/bakeburst.py` packs it: `art/burst.webp` (170 KB, 5.6 MB on the card: r, g which way the light leans, b how bright, a how much it hides) and `art/burst-heat.webp`
(40 KB, 1.4 MB: how hot), 49 pictures, seven by seven, close together in time at first (`frameAt`). Each is cut just as high and as long as it needs: `BOX`, `LONG` and `MID` in `src/burst-picture.js`, written there by the packer, in metres.
A bake is one to two minutes of processor at 80 cells (`python3 tools/bakeburst.py`: that is the one in the game); another seed is another burst; `RAW=<file>` packs one that is there. Knobs, as variables: `SWELL` (more: rounder), `OUT` and `GUST` (more torn), `COOL` (black sooner), `DRIFT` (longer).

It is one sprite (`rag` 6 in `Sprites`: `g` is the picture, `r` how brightly it burns, `b` its height in metres, `streak` how much longer than high), so a blast is some 22 puffs where it was 37, and one or two large ones where it was a dozen.
In `src/combat.js`: `explode` → `_fireball` (`_wayOf` finds which way what stood there was going: so the replay needs to know nothing), drawn by `_drawBurst`; a great one (over 1.25) goes up twice; on the ground it goes up; from 1.9 on two slower ones climb. Seen from under 2 km a small second one goes off beside it, never in the same place, so that no two hits look alike.
A spurt of fire (`boil`) is the first two seconds of one, small; flak is one begun late (`p.down`). Until the pictures have come (`READY.burst`), and in every test that does not call `putBurst`, blasts are built of lumps (`_lumps`) as before.
**Water thrown up** (`_geyser`, drawn by `_drawWater`; `waterColumn` and blasts on the sea): ten pictures of half a million falling drops (`tools/bakesplash.py`), in the last ten places of the heat, where the burst has long gone cold (`WATER`): nothing more to load.
The light a blast throws round it comes from its `glare` puff's size (`src/moment.js`): keep that at 60 a unit, however small it is drawn.
See it: `node tools/firelab.mjs shots/x.jpg hit ballup close dice great gunned splash motor bomber high`; on the real page, step by step, with the aircraft: `timeout 440 node tools/burstreal.chrome.mjs`. Checks: `tools/bursttest.node.mjs`.

**A young fire is torn** (round 22): over the first fire of a burst, which was a smooth bright bag, lies a finer look at the soot's own face (`tear` in the fragment shader of `Sprites`): cracks and soot in it, less in the first tenth of a second. One look more a point, only while a burst burns and is larger than some forty points across.
In a shader never `pow(x, 2.0)` of something that can be below nothing: some cards give rubbish. Multiply.

**Fires that stand** (`_burning` in `src/scars.js`, round 21: wrecks, depots, ships, the great places): nearer than 3.5 km the flames are the same pictures, the first second and a quarter of small ones, five or eight at a time, begun one after another; each swells, tears off, leans with the wind and goes up into
the smoke. All of it follows from the clock and the fire's seed. The oldest is drawn first. Further off, and until the pictures have come, the old tongues. What a burst's point costs (`node tools/pixelcost.mjs views=burst,burstnear`): 400 sums and 7 looks, where a point of the clouds' picture costs 1,600 to 6,200; a kill seen from 300 m adds 3 in
100 to a frame, from 90 m a quarter, for a second. The cold smoke of a burst is half as pale as it was (`shade` in `_drawBurst`), and the two puffs that stay (`soot`, `puff` 1) are soft ones.
Near the eye a burst thins from one and two thirds of its own width inward and is gone at half of it (`near` in `_drawBurst`): flying through a kill at night was ten black frames. `node tools/weaponthrough.node.mjs` says for how many frames hardly anything is to be seen: keep it at one or none.
**A real kill, frame by frame**: `timeout 440 node tools/killreal.chrome.mjs [names]`: the game flies itself by our clock, only the frames wanted are drawn; `DRY=1` runs the scenes in plain Node first. (`burstreal` steps the fight and not the drawing: what is laid down once a drawn frame, as a high trail is, was missing there. In the game it is there.)

## One body of smoke (`src/smoke-body.js`, round 18)

What stands over a fire (columns, wrecks, sites, ships) is not puffs but one strip along the way the smoke has gone, turned to the eye, with that face on it. The law of its path is `way(u)` in the vertex shader
(u: 0 at the fire, 1 where it is gone); the same sums stand in `Bodies.add` (puffs that stand in when one looks along it), in `Scars.draw` (its shadow) and nowhere else. The picture is laid on by when the smoke left
the fire (`tau`), so bulges rise with it, and by powers of two of the width, so they grow by going over into larger ones: that is the boiling. Its edge is where the bulges stand out (`in1`), its head and its holes come of the
same height. `scars.bodies.add(S, x, y, z, seed, age, burns, every, H, w0, w1, pale, hot, k, much, wx, wz, floor, gx, gz)` between `scars.glow` and `bodies.finish` (both in `combat.prepare`); at most 24; one draw call, the furthest first.
By day one over the sea throws its shadow (kind 5 in the shader of `scars.js`; kinds 3 and 4 are the ring that runs out from a great blast, `scars.ring`).
Soot gives back up to five times as much after dark (`night` in both shaders), and about twice as much under a storm or at dusk: the eye is wide open, and with what it gives back by day it was a hole in the stars.
`scars.place(...)`: a great place that burns on (the hideout's dock, a dome of the station, the fortress): flames and one body of smoke, laid out by its own `glow`; for one that flies the wind is less its speed and the floor far down.

What stands behind one is hidden by it (`src/smoke-cover.js`, `uncovered`): each corner of a trail or a puff asks the three great ones nearest the eye (over 120 m high). The player's own trails do not ask.
`run` (the last number of `place` and `add`): how fast the smoke of something that flies is drawn out; it must stay the same from frame to frame, or the bulges slide.

## Puffs (`Sprites` in `src/effects.js`)

`S.add(where, size, r, g, b, how much it covers, seed, rag, shade)`. `rag` says what it is:

- `0` a clean glow (lamps, sparks, flashes); with `shade` 2 a wide light that falls off from its middle (the glare of a blast)
- up to `1` old soft smoke; or, if it glows (r over 1), a flame, standing up, or along its `streak` with the tip at the far end
- `2` hard rolling smoke, with fire inside it if it glows: the fire shows in the creases and draws back into them as r falls; what is left stays yellow (`hue`) and the soot goes black from the rim and the top. It never fades by way of crimson
  (all kinds of smoke, thinning out, go clear at the rim first and in the middle last)
- `3` the same as dust, the colour of earth; `4` a jet of water (`4.4` of earth); `5` soft smoke whatever it does; `2.0` to `2.49`: how old and soft a rolling lump has gone

`seed`: its whole part says which lump, the rest how it is turned. Let the rest creep and the lump rolls; let the whole part change and it jumps to
another shape (`turned` in `src/combat.js` keeps them apart). Puffs stand by the world's up, not the picture's. `S.floor` is how high the ground is
under what is added next (0, the sea, unless somebody says): what would hang below it fades out there, or the land cuts the smoke along a ruled line. A blast asks the
ground once, and how it slopes, and each of its puffs keeps the answer (`p.floor`, `p.gx`, `p.gz`; `_floorAt` in `src/combat.js`; `S.gx`, `S.gz`): smoke goes soft along the hillside; `scars.fire` sets it from the height it burns at.
The light comes in two parts, `uSmokeSun` and `uSmokeSky` (`src/jet.js` sets both each frame), `uFireK` holds fire back at dusk and night (the eye is open wider: it came out cream), and the air lies in front of puffs and trails as it does on everything else.

## Its colour on the screen

The game's tone curve pales all that is bright and the grade takes colour away again (a quarter by night): orange came out salmon, pink by night. Since round 19 `tonemap` (`src/shaders.js`, in the table: no cost) leaves what burns its colour (`flame`): red well
over green, and blue under a sixth of red. So keep blue out of fire (b under 0.1 of r), and judge it in the lab, which now draws with the game's own glow, curve and grade (`tools/gradelab.py`; after a change of the grades: `node tools/gradelab-from-game.mjs`).
What gives which colour, by night: r 1.2, g 0.3 deep orange; r 2.5, g 1 yellow-orange; r over 8 nearly white.

## Light from fires (`src/fire-light.js`)

Each frame the six strongest fires, as the eye sees them (standing fires, falling wrecks, blasts, flares, motors), go to the shaders of puffs and trails in `FIRELIGHT` (`uFireAt`, `uFireHue`);
the light is added up at the corners of a puff and laid on its bulges from the side it comes from. Fires within 24 m are one; each light is less by what the first one left out would have given, so none
pops. Whoever burns says so with `combat.fireLight.burn(x, y, z, strength, soft)` between `begin` and `finish` (both in `combat.prepare`); everything drawn by `scars.fire` does already. After dark the strongest
that stands is lent to `src/moment.js` (LIGHT's), which lays it on sea (up to 3 km off), land and aircraft; it fades out before it comes up in another place. A cloud that hangs within some 900 m over it is lit from below too.

## Columns that stand for minutes (`src/columns.js`)

`combat.scars.columns.add(where, k, burns)`: a leaning column, `k` 1 some 700 m high, that goes on for `burns` seconds and then drifts off, foot first. Wrecks on land (130 s), destroyed sites (120 s, depots 210) and sunk ships have one by themselves.
At most 6, one body of smoke each. Where one stands, whatever else burns there makes no smoke of its own (`columns.at`).

## A blast (`explode`, `groundBlast` in `src/combat.js`)

The burst (above); then smoke that stays (`soot` with `puff` 1: it comes up as the burst thins). Built of lumps: white and yellow for a tenth of a second (`core`), then black and red (`boil`), smoke that thins into rags (`soot`), `finger`s (one puff drawn out from where it began to where it is), sparks, pieces on trails. On land dust, a spurt of earth
(fingers with `down`), pieces that tumble (`clod`); on water a column and foam. From 1.9 on (a depot's last, a ship's, the big bomb) a ball of burning fuel rolls up for four seconds (`boil` with `puff` 1; with `down` it is its stem, drawn out upward). Over 1.15 close to the ground or the sea: the ring.

## Trails

- `Ribbons` (`src/effects.js`): missiles, flares, wrecks, pieces, hurt aircraft. `run` is how many metres have been laid, so the bulges stay where they were left; seen
  end-on they are drawn longer by powers of two (`much`), or they were pressed flat into feathers. They wander by metres laid, not by the clock (`way`, in `feed`), and the shader winds them from side
  to side inside their width, thick and thin, and lets them come apart in lengths (`late`, `apart`). Both were wanted: with the clock alone a fast missile's trail was a ruled line. `fat` (round 20): how much thicker or thinner each length will grow.
  A whole enemy above 6,400 m draws a white one of its own (`hurtShows`, `src/hits.js`).
- `Trail` (`src/jet.js`): the player's own. With `rope` 0.75 or 0.875 it is drawn from the ropes (engine smoke; contrail and spray); with none it is a thread (wingtips).

## The burner (`src/plume.js`)

Blue at the root, faint diamonds, orange where it mixes with the air, torn at the tail. `uGain`: half by day (set in `src/jet.js`, and for the others in `combat.prepare`). `uNoon` (0 night, 1 full day): by day the orange
is all but gone (over blue sky it was a pink sausage) and what is left is a short pale root, a breath of rings and the shaking air (`uHeat`, `src/jet.js`); by night it is a third longer. The mist over the wings (`makeVapour`, `src/jet.js`) has its bulges from the smoke picture too.

## Looking at it

`node tools/firelab.mjs shots/x.jpg [burst great ball ring over places clods back dusk night lit depot column body near many shadow sea land fires rounds trail launch chase falls hurt flares burner own mist]`: the real fight in plain Node, drawn with the
real shaders by the machine's graphics library. No browser, no queue, seconds a sheet. Sky and sea are plain, aircraft are left out. The light is the game's own (`HOURS`, out of `src/atmosphere.js`), the exposure set so that the horizon comes out as in its pictures; the last word is the game's (`tools/fireshots.mjs` for `tools/shot.mjs`). `node tools/firetest.node.mjs` checks shaders, picture and numbers; `node tools/weaponfill.node.mjs [folder]` says how much of the screen smoke fills.

## Round 23: sparks, flak, trails, and a lab that told untruths

- **A gun's hit** (`gunStrike`, `sparks` in `src/hits.js`; the kind `glint` in `src/combat.js`): a wink drawn out some way or other, wider with distance (or he does not see that he hits), and six sparks, each its own speed, life and heat, most of them slow. A spark is as long as it goes
  in a sixtieth of a second along the way it goes from what it came off, so it is thrown out and then swept back by the air; it is drawn with `shade` 1.3: a line bright at its head (1.4 is the flash's, held back after dark; over 1.5 the wide glare).
- `_spawn` clears a place's `rx, ry, rz`: a flash is drawn out if they are not nought, and what had the place before had left a stretch of 35 m in it.
- **Flak** (`_flakPuff`, the replay's too): sizes 0.24 to 0.6, small ones a black pop of three seconds, large ones slow, going grey and torn for up to eleven.
- **Trails** (`Ribbons`): three quarters of what they gave back from nowhere, half as much again from the side the sun stands on: at dusk one edge is orange and the other the grey of the sky.
- **Before you call something the game's fault, ask the lab.** Four times in this round what looked wrong was the picture-maker: `killreal.chrome.mjs` changed the sky while drawing was switched off, so noon had no light from its sky and dusk's colours (a ship black in its shade; found by LOOK); the lab of
  `shipsin.mjs` had its smoke under white light and a sun straight overhead (trails like chalk at dusk), guessed at the light from below, and `sceneryview.mjs` sent the glows of the first picture on a sheet to all the others. All four are mended: the lab now adds up the game's own surroundings (`roundAbout`, the sums
  of `makeEnvironment`; `LIGHT=1` prints sun and shade: noon 4.5 to 0.9 on a ship), and takes the sun's way, the smoke's light and `uFireK` as `jet.js` sets them.

## Round 24: what the real page showed

- **The pale ball at an aircraft's nose** was a gun's hit, not the glint: its flash was made wider by how far off *the player* is, so a film or a photograph taken beside the target had balls three metres wide. Now `_drawParts` widens it (a `flash` with a stretch, `rx`)
  by how far off *the eye* is, and close by it is dimmer. From his seat nothing changes.
- **A burning scrap** (`bits` with `fire`) has a fire of its own size. It was 5 m wide on a scrap the size of a door: a ring of fire beside the target.
- **The glint** (`glint` in `src/combat.js`): a flash is half as bright (13) and two thirds as wide as in round 23, well under a flare (30) and a motor (26).
- **Threads** (`Ribbons`, a flare's): thinner here and thicker there every 20 to 60 m, as they age. That they are all one pink at dusk is the light: the ice clouds beside them have the same.
- The gun goes off by itself at what is lined up (`_gun`), so an enemy put 420 m ahead for a photograph is being hit in it.
- The pale streaks beside aircraft in those pictures are shreds of cloud (`src/cloud-wake.js`): the pictures were taken inside one. `killreal` now takes them at 640 m.
- `node tools/foesagaintest.node.mjs`: everything that dies (all kinds of aircraft, ships, sites, the five great ones, friends) is sent, destroyed and left to end, twice in one flight and once in the next: it comes whole, nothing stays in the air, no mesh goes on being drawn, every pool has its places back.

## Round 25: the first half second, and soft sides

- **A blast's first half second** (`melt` in the fragment shader of `Sprites`): its heat is read coarser, its cracks are left out and its edge is wide, so it is one glaring body. Lump by lump, each with an orange rim, it was popcorn. Gone by the 26th picture (1.1 s), half gone after half a second. Yellower as it cools, too.
- **Its cold smoke** gets an ever wider edge from the 20th picture on: after some seconds one sees through it, rags first, where it hung as one solid lump until it was gone.
- **Trails** (`Ribbons`, and the ropes of `Trail` in `jet.js`) thin out toward their sides: one looks through less and less of them there. Solid to the edge they were ropes of wool with a bright line down either side. The player's own missile's trail is a fifth thinner (`_smoke` in `combat.js`, 0.70).

## Round 26: how the fire goes out

- **From 0.4 to 1.6 s** (`deep`, `cool`, `melt` in the fragment shader of `Sprites`): the heat is read a second time, so coarse (level 4 of the picture) that a whole side of the ball is one value. While it burns, that fills what lies between
  its lumps (one glaring body, no bunch of grapes); as it goes out the fire lives on only where the ball is hot as a whole, in a few large openings, and the soot round those glows a dull red-brown from inside. It was a hundred small coals in black.
  No dearer: the finer look at the soot's face (`tear`) stops where this begins to count, and past picture 34 there is no fire and no look.
- **The ball leans in the wind** (vertex shader; `64 x` how far, 0 to 255, is packed over the picture's number in `aCol.g`: `_drawBurst`): its top goes on faster than its foot, from 1.2 s on.
- **A wreck's flames** (`burns` in `src/ends.js`) are nearly twice as long in a dive, with a third tongue that tears off; its black smoke winds and comes apart from its first tenth of a second on (`late` in `Ribbons`).
- **A ship's guns** (`_barks` in `src/combat.js`): a tongue of fire at the mouth of the barrel with each round, larger with each flak shell, and smoke that blows off down the wind.
- `node tools/firelab.mjs shots/x.jpg turn`: a kill going out, noon, dusk and night, as large as it is on a phone at 400 m. On the real page: `DPR=2 W=844 H=390 CROP=420x300 node tools/killreal.chrome.mjs k400 k1500 k900d k400n chase chased bolt fleet`
  (`ROOT=<a folder with an older copy>`: the same pictures of that; `OUT`: where to).
- **Fires are laid furthest first** (`fires` in `_drawParts`): as they lay in the pool, the spurts of a wreck that had flown on beyond its own ball were painted over the middle of it: from astern, which is where he kills from, every kill was a ring round a black hole.
- **Embers** (`ember`): a hot line along the way it flies. They were little flames that stood upright: a dozen candles in front of the smoke.
- **`killreal` draws the last six frames before every picture** (`warm`). It drew two, and what is built up from frame to frame was not there yet: clouds of squares and crosses, black specks on the jet, the jet black beside a cloud. That was never the game's fault.

## Round 27: straight through it

- What a ball is made of thins out before the eye (it would paint the picture over seventeen times), so the way through was dark smoke and then nothing. For that half second `Moment._into` (`src/moment.js`) says how far
  the eye is in it (`heat`), and `Post.sunAt` lays orange licks streaming outward in the place of the sun's glare (`uSun.w` under 0: `glare` in `shaders.js`), on what is dark only: over a clear blue sky it was a pink veil.
  A glow in the middle of the picture, the first try, was a second sun.
- `killreal`: the governor stands still now (`GOV=0`). It saw a slow machine and drew the pictures at four fifths, their clouds at a fifth of that: every picture of clouds before this round is coarser than his.
  New scenes: `rims`, `rimsn` (20 frames drawn, then a slow turn), `stormy`, `wet`, `rain`, `through`, `great`. `ROOT=<another copy>` for the pictures before.
