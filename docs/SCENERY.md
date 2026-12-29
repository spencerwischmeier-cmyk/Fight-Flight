# Scenery: the skies, the islands and the airfield, for the other parts

## Skies

`game.scenery.setSky(name)` changes the whole world's light: sky, sun or moon, sea, clouds, land and the jets.

| Name | What the player sees | Its clouds | Lamps |
| --- | --- | --- | --- |
| `dusk` | the sky the game starts under: a low red sun ahead of the start, long shadows (the default) | scattered and tall, from 1,400 m to 6,400 m, over a third of the sky | on |
| `dawn` | a low gold sun on the opposite side, cooler and clearer, pink away from the sun | thin broken sheets high up, 4,000 to 4,600 m, half as solid | dim |
| `mist` | first light on a still sea: mist lies on the water, gold toward the sun, hilltops and cliffs standing clear of it; sun dogs | one thin deck from 25 m to about 240 m, with rifts over a tenth of the sky; it hides whoever flies in it | on |
| `noon` | a high sun to the right of the start heading, blue sky, deep blue water with glitter and lanes of wind | fair-weather heaps on one flat base at 1,400 m, round-topped, most under 2,500 m with a few towers to 4,000 m where the sky is busiest, in streets 5 km apart, a quarter of the sky; they drift at 9 m/s and their shadows with them | off |
| `overcast` | flat grey light, no sun to be seen, a dark sea | one low grey deck, 1,400 m to about 2,600 m, heaped on top, with rifts over a seventh of the sky; drifts at 7 m/s | on |
| `storm` | foul weather: a dark deck from 950 m to about 1,700 m, towers standing out of it to 4,000 m, rain, lightning, a dark breaking sea; one bright torn gap at the horizon, toward where the sun is | deck over nine tenths of the sky, towers over an eighth | nearly full |
| `rainbow` | a high clear evening after rain: a low sun on the right, opposite it a rainbow (42 degrees round, a faint second one outside) | great towers far off, lit pink, none within 15 km of where a flight starts | dim |
| `front` | a clear gold evening, the sun low on the left; 11 km off, ahead and to the right and over the far half of Harrow, a wall of cloud five kilometres high with rain, lightning and a rough sea under it | the wall and its deck 12.5 km deep across the whole world, from 1,050 m to about 5,800 m; in the clear a few heaps, more toward the sun, high mackerel cloud | on |
| `night` | a moon low ahead and to the right of the start heading, stars, its path on the water | few (half of dusk's), tall, silver-edged | full |

- Each sky has its own clouds, and the fight's cloud questions (`world.cloudAt`, `world.cloudBetween`, so hiding and
  lock-on) read the same map and numbers the picture is drawn from: under `overcast` the deck hides what is above
  it, under `dawn` there is nothing to hide in below 4,000 m.
- `game.scenery.setHomeSky(name)` chooses the sky for free flight and the title screen (`'dusk'` until chosen). It
  is kept on the device (`game.store`, key `scenery.sky`), shows at once on the title screen and in free flight
  (so a switch in the pause menu works as it is pressed), and returns false for an unknown name.
  `game.scenery.homeSky` is the current choice; news `sky:home` (name). A mission keeps its own sky while it is
  flown; the choice is there again when it ends.
- `game.scenery.prepareSky(name)` works a sky out ahead of time without changing to it, a little each frame (its
  clouds, the hills' shadows an island a frame, then its table of colours in one block of 0.1 to 0.4 s on the build machine).
  Call it when a briefing opens and `setSky` at the start of the flight then takes a few hundredths.
  `game.scenery.preparing` is how many steps are still to do.

- `setSky(name)` returns true, or false for a name it does not know (the sky is left alone). The first use of a
  sky took 0.17 to 0.43 s on the build machine, depending on how busy it was (its colours are worked out in one
  block of arithmetic, the hills' shadows redone, the jets' reflections repainted); after that it is kept and
  changing to it takes a few hundredths. Not measured on a phone. Call it as a flight
  starts (`mission:start` or `begin`), not every frame.
- `game.scenery.sky` is the current name, `game.scenery.skies` the list, `game.scenery.skyMs` how long the last
  change took. News: `sky:change` with the name.
- When flying ends (`end`) the scenery goes back to the home sky by itself, and a mission that wants another sky
  asks for it each time it starts.
- `?sky=night` in the page address makes that the home sky for this visit, for looking at one.
- Brightness is set by the light, not the camera: the exposure never changes, so flames, tracers, explosions and
  the flat display look the same under every sky. No sky costs more per frame than dusk, except that `night`
  works out stars for the pixels of open sky (arithmetic only, no extra texture reads).
- The presets are plain numbers in `src/sky.js`, one block each; the comment at the top says what each number
  does. A new sky is a new block there (and a line in the table above).

### How a sky is put together (for the next scenery bot)

`setSky` in `src/scenery.js` does six things, in order: `atmo.use(name, preset)` (`src/atmosphere.js`: the table
of sky colours, the sun's direction and the ambient light, changed in place and kept by name);
`world.applyAtmosphere(preset)` (`src/world.js`: the numbers the sea, sky and cloud passes read, including the
disc, stars, the high cloud sheet, the water colour and the glitter); the land's light and the hills' shadows
for the new sun; `world.setClouds(map, look)` (the sky's own weather map, made by `src/sky-clouds.js` from the
preset's `cloud` block the first time and kept, and the three numbers lift, dense and fill that the cloud pass,
the jets' own cloud lookups and `cloudAt` all read from `world.field.uCloudLook`); the brightness of the lamps
(the preset's `lamps`); and `jet.skyChanged()` (the one line added to `src/jet.js`) for the jets' reflections. Dusk is
never worked out again: it is the sky built at start-up, kept, and `tools/sceneryskytest.node.mjs` checks that it
comes back to the last digit. The camera's exposure is not touched. Checks: `node tools/sceneryskytest.node.mjs`
(22 checks, plain Node) and `flock /tmp/chrome.lock node tools/scenerytest.chrome.mjs` (the real game under
every sky, with pictures in `shots/`).

A sky's clouds are a `cloud` block in `src/sky.js`: `kind` ('towers' is dusk's own map, 'few' keeps only the hearts
of dusk's biggest clouds, 'heaps' lays them one by one, 'sheet' and 'deck' are built from the tiling noise), `clear` and `whole` (the
share of the sky with no cloud, and the share short of full cover), `thick`, `lift` (metres above 1,400), `dense`
and `fill`. The layer is still drawn between 1,400 m and 6,400 m only, so a lifted cloud must fit under 6,400 m.
`tools/scenerybasetest.node.mjs` checks every sky's cover and that `cloudAt` agrees with the map.

Known limits: the moon is a plain disc; the jets' reflections of the sea use `src/jet.js`'s own water colour;
dawn's sheets are faint from below; the overcast deck sits on Harrow's summit (1,380 m); nothing has been
measured on a phone.

## Light and shade on clouds, torn feet, the high cloud, his aircraft in the mist (round 39)

- **By a low sun a cloud has a gold side and a slate one**: what the sun does not reach is lit by the blue sky. `lit1` in `march()` (`CLOUDS_FRAG`) sums how much of a ray's light came through little cloud; the rest of the colour goes over to grey-lilac once a ray, after the march, not at every step. Every sky with the sun under 14 degrees has it, in every country.
- **`march()` carries as little as it can through its loop.** What a chip must keep at hand while a loop runs has a limit; one number too many cost a tenth of the whole pass on the rented chip, and which one it was did not matter. So the veils under a deck are worked out after the march, and what is the same for the whole picture is written out where it is used. If a harmless line costs 7 %, look there first: `tools/shadertime.chrome.mjs` measures variants turn about on one page, to about one in a hundred.
- **Covered skies**: `World.applyAtmosphere` takes seven tenths of the blue out of the light on the clouds where there is no disc and there are no stars (`covered`): the delta's, the sands' and the peaks' clouds were blue paper. The storm is grey (`tint`, `veilTint`; its deck is not much darker than the lid, or its scraps are ink), an overcast's rifts get light from the sky (`deck && !below`), its sea is grey, `greymorning`'s air has the colour of its lid.
- **A storm from above** (`uUnder.x`): stronger sides (`slant`), deeper folds (`lumps`), and its towers have a heap's knobs (`eaten` by `w.g`).
- **Torn feet** (`rag1` in `cloudShare`): the lowest metres of a deck, the smallest heaps whole, and every heap's foot for who is near or under it (`beneath1`; from above nobody sees it, and torn it lets a ray go further). The fight's `cloudAt` does not know of it: it only thins rims.
- **Mares' tails** (`puff` in `sky()`): one look more; the strands thicken, thin out and wander, and old trails are worn by it. **Mackerel flakes** have gentle bends of their own (`fl`). **The rainbow** is strong at its foot, pale above the clouds, in stretches (`wet`).
- **His aircraft in a cloud** (`PROBE_FRAG` in jet.js): what the cloud takes and gives is eased over a sixth of a second (`soon`), it is asked for all round him (`about`) and not only where the camera is, and the mist lights him nearly twice as much (`CLOUD_SKIN`). He was a ghost, a black cut-out and a ghost again.
- **Rims close by** (`close` in `CLOUD_ACCUM_FRAG`): four looks more, three rays off, within 760 m: no sand. Under mist and a sea of cloud (`uMisty`) out to 2,300 m, in part: scraps of it coming up ahead were confetti. Not for heaps: they went soft.
- **Climbing into a deck** (`INTO`): the light of an underside (the map alone) gives way to that of open cloud from 120 m under its foot to 300 m over it, both worked out in between. It used to change from one frame to the next (55 of 255 in a sixteenth of the picture). By the dice, as the mist does it, it was a knitted weave.
- **A deck's foot** (`leant`, `cloudAt`, `skycloudtest`): the sway that bends the map began at nothing there, and its squares of 128 m lay bare: ruled edges, square lumps. It has a bend of its own now, 45 m and a shorter wave of 20. Not much more: where the bend folds the map over, the test cannot find its way back (and the fight's cloud and the drawn one part).
- **To see it move**: `tools/filmstrip.chrome.mjs` (rows of pictures of a flight at the phone's own size; it says where the brightness jumps). Pictures taken at `w: 844` are half as fine as what his phone draws: give 1688 x 780.
- **Tried and taken back**: the front's second look by the map alone (its great dark hollows went), strides half as long again there (dearer: more is lit).

## The sea from high up, the front's wall, inside a cloud (round 38)

- **Waves of their own size** (`fine2`, `broad` in `ocean()`): from 700 m up one saw the biggest square's longest waves, a quarter of a mile from crest to crest, which a breeze does not have: crumpled cloth, and no telling how high one was. What is longer than some fifty metres is taken out of the square there (a look at its own small copy, taken away) and the rest stands steeper; for the sun's road it is still counted (`miss`), it is what breaks it. Gone again from about four thousand metres, where nothing of it is seen.
- **A breeze's whitecaps one by one** (`breakers()`): one place in every 40 m square, by the dice, for some seconds, broad across the wind with a thin tail; never drawn narrower than a point of the picture and so much the fainter. They tell the eye the height. How many: `much`, by the gusts and by `uSea`. A gale has its own; from high up its foam lies in streaks down the wind (`mean`).
- **Lanes of wind** are darker, slicks a little paler (`gusts`, `shine1`): less from close by, where slicks were lines, and less from miles up, where the lanes were rays.
- **The front's wall** (`uWall`, set in `World._walled`: 1 on its clear side): "below the deck" is not asked there, so it has real light toward the sun and broad lit and shaded sides (`slant`). It pays for itself beyond 4,000 m (`far4`: longer strides, an answer kept for three, two looks). From near by it was scraps of paper, from far off a quilt.
- **Inside a cloud**: the star of threads round the aircraft was two things: a tunnel in `CLOUDS_FRAG` and round 1's mist in the last pass (`FINAL_FRAG`). Both are gone; now lumps that stand in the air (`lump1`), lighter above than below. The burner lights sixty metres and no longer the whole picture (`momentCloud`). Bursting out at speed there was a sieve of dark squares for a moment: points with no old picture are taken from the wide patch (`1.0 - ok` in `CLOUD_ACCUM_FRAG`).
- **Away from a low sun** (`belt` in sky.js, atmosphere.js): a blue-grey band on the horizon and rose over it, in the sky's own table, so sea, haze and land have it too and no frame pays.
- **Small heaps** are ragged and modelled (`solid()`: 4.2 for the bite's swing, `eaten` 1.22). `skycloudtest` wants at least a fifth of a column full: noon stands at 21 of a hundred, do not go on.
- **Caps** (`capPlaces`): a low flat island has four to eight and not 28: it wore a white pancake.
- **Night**: without a moon the sea gets nearly twice the lift of other nights (`more` in sea-light.js); in the north the land's mirror image is snow (`snow`), not woods.
- **Brown water by a low sun** (`low1` in sea-light.js): off the delta it gives up six tenths of its brown for the sky's colour and is nearly twice the mirror, as the rivers beside it are.
- **A gale at a cliff** (`wild` in shore.js): white water climbs the foot by up to nine metres and falls back.
- **A pale line round clouds under a grey sky** is the veil of the sun's shafts (`under`: the second number): the rim's sharpening in `BACKGROUND_FRAG` takes a third of its light away in the open sky and nothing at a cloud's edge. Only a sky whose clouds are dark against it can bear shafts. The delta's noon and white haze have none now.
- **Tried and taken back**: ragged feet for a deck (dark specks, no gain), the wall's broad shading for all other skies (hardly to be seen), a soft end for the land's mirror image (the hard one was seen only from inside a mountain: ask the ground before you put a camera down).
- **To try a shader quickly**: `tools/shadertry.chrome.mjs` puts other words into the open page's shaders and takes the same places with each, half a minute for a dozen pictures.

## Clouds on whole noise (round 37)

The big noise had lost its numbers' upper half on chips that keep whole numbers of a fragment in 16 bits (`precision highp int;` in `NOISE3D_FRAG`, textures.js): every cell was the same cell. With it whole, all skies were looked at again (`tools/cloudportrait.chrome.mjs`: the greatest clouds of every sky, lit, from the side, against the light).
- **Decks** (`DECK`: `LOOK.w` over 0.02) lie in rolls and cells a kilometre across: another mixture of the noise in `solid()`, half as much eaten off by the fine one (`eaten`), broad folds. With a heap's knobs they were a floor of crumbs.
- **Mist on the sea** reads the noise aslant, as a sea of cloud does (`aslant`): from above it was knitted.
- **Far off** (`mild1`, 1,800 to 6,500 m) the finest knobs bite and shade less, and light goes round them: a wall five kilometres off was popcorn. By a low sun the first look toward it is a coarse one from three kilometres on (`low1`).
- **A light side and a dark one** (`slant`): how much lower the cloud stands some way toward the light, out of the looks `lightDepth` takes anyway. It brightens or darkens the sky's share: a storm's towers had no form.
- **Dusk**: the sun on its clouds is gold and no longer brick red (`low` in `World.applyAtmosphere`), redder below than above (`low3`), and half as strong again (`DUSK_SUN` in sky.js, which world.js begins with).
- `solid()`, `eaten` and `aslant` are said a second time in `World.cloudAt`: `tools/skycloudtest.node.mjs` holds the two together.
- **The burner in a cloud** (`cloud-wake.js`) was drawn a hundred times over: every ribbon and shred not yet used took itself for the glow, a white disc that hid him. One glow now, as bright as the hour allows; the light it lends the cloud itself (`uMoK.x`, moment.js) is a fifth. Four tenths of his own aircraft always come through the mist (VEIL_MAIN in jet.js).
- **Heads, waists and shoulders**: far towers were tents and slabs with a sloping roof. A great cloud draws in on the way up, here less and there more, by the noise's own great lumps (`side` in `solid()`), and in `settle` (sky-clouds.js) its map is a dome with heads a mile apart and no longer a cone.
- **Tried and taken back**: thinner air at dusk and dawn: hardly to be seen.

## What a cloud is made of (round 15)

`solid()` in `CLOUD_FIELD` (`src/shaders.js`) is the shape of every cloud, and `cloudAt()` in `src/world.js` says the same in JavaScript for the fight:
`node tools/skycloudtest.node.mjs` turns the shader's own words into JavaScript and asks both about 4,000 places under every sky. Change one, change the other.

- `billow` 0 is the old torn noise, used by no sky now. At 1 the **map gives the outline** (cover in `w.r`, height in `w.g`: a dome over a flat base) and the noise only
  **bites into it** (`bite`, more on the way up), in round bites whose sizes go with the size of the heap (`big`). The fine noise (`fine()`, `eaten()`) then cuts the hard small knobs at the edge, threads
  at the foot; within 1.9 km one more read of it four times finer (`near`; the governor's first real step down, a stride of 1.4, drops it). So: outlines, sizes and heights belong in the maps (`sky-clouds.js`, `makeWeather`), edges in the shader.
- The game **starts** under dusk without `setSky` or `setClouds` being called: whatever dusk's `cloud` block says must also be what `World`'s constructor begins with (`DUSK_CLOUD` in `sky.js`). Look at a page's very first sky, not only at one changed to.
- The maps are domes: low at the rim, shoulders and turrets a kilometre across.
- Light: the first look toward the sun reads the fine knobs too, so they shade one another; the look stops once it is dark (`od > 420`); `low3` reddens a low sun's light toward the foot of a tower; `toward` keeps the
  sides we see against the sun dark and thins the haze in front of them near by; the **silver lining** is added after the march (`open`), for a rim is narrower than a point of the picture.
- Haze is summed step by step (`fsum`) and grows faster than distance, so far clouds sink into it. By the mean distance alone a far cloud seen out of the edge of a near one glowed. `within` goes by the first cloud met.
- **Crisp in flight**: the blending pass reads the last picture along a Catmull-Rom curve (`remembered()` in `CLOUD_ACCUM_FRAG`, five reads for one, of the small picture; the four corner looks at the new frame went to pay for them, and the memory is a little longer against the grain that let through). Read in straight lines every turn of the camera blurred it a little, and a
  cloud was as soft as wool in play and only sharp in stills. `tools/skysoft.mjs` shows it: `blend: 1` with `move` (metres a frame) and `spin` (degrees a frame).
- Tried and dropped: shafts of light through gaps by reading the map along the ray (six reads a pixel, hardly to be seen).
- Reads a cloud pixel, the mean of sixteen views (ground, among, above, into and away from the sun; every sky), round 14's tree and this one: 23.9 and 21.7 ("smooth": 19.2 and 17.6). Noon and the mist cost a little more than they did, dusk and storm a good deal less.

## Families, rolls and swells (round 18)

- **Noon's heaps are laid one by one** (`heaps()` in `sky-clouds.js`, kind `'heaps'`): great ones 3 to 8 km long with towers on one flat base, middling ones and fields of small ones in rows down the wind, a quarter of them going to rags,
  empty sky between. Each is a handful of domes (`dome()`), the higher wins. A dome is solid only at its heart: the noise needs a wide soft rim to bite knobs out of, or a heap is a loaf.
- **The fine noise** is read 1.6 times finer than it was (`DETAIL_SCALE`) and with more contrast (`fine()`): knobs of 40 to 170 m. **Far off** the coarse noise is read 0.75 of a level finer for as long as nothing hides what is behind (`lod` in `CLOUDS_FRAG`): the
  far tops are heads now, not eggs, for no more looks. Right before the eye the knobs fade to their average (`near` under 0; round 20: within 90 m, with shorter strides there), or they come out as a spray of dots.
- **Under a deck** (`ragged` over 0: storm, overcast): the map's cover goes down to half in long rolls 1.6 km apart (`rolls()`), and `solid()` hangs the underside by it (`up`), and in udders by the noise it has read anyway. The light goes by both: `aside` in `lightDown` (is there less
  cloud toward the light than here?) and the hollows let more through. No look more; one fewer at the map a lit step (`lightDown` stops after the first), and rays stride over the hollows (`up - h`). Twin in `cloudAt`.
- **From above** a deck's hollows are dark and its heads pale (`deck`), and the air over it is half as thick from 3 km up.
- **The mist is a sea**: `swell()` heaps its top in swells 900 m apart; troughs keep a blue shade. **Wakes** (`wakes` in `sky.js`: [x, z, how broad] of the islands that stand out of it; `wake()`): a lane of thin mist down the wind and eddies turning off it by turns.
  The noise is looked up wound round the eddies' hearts, that alone draws their arms.
- **Inside a cloud**: threads stream by, drawn out eight times their length along the way we fly (`threads`, `uRush`: metres flown), and it is brighter toward the sun. One look more, in there alone.
- **The high sheet over storm and overcast** (`veilTint`) is paler than the deck, so a rift is light, not a dark hole; thick and thin places in it, and no hard spot where the sun is.
- Cost (`pixelcost.mjs views=clouds`, a cloud point, round 17's and now): among dusk's clouds 63.4 looks and 8,274 sums, 58.1 and 7,925; under noon 9.1 and 1,112, 11.9 and 1,492 (there is more cloud to look at). The march ends at 3.5 % left instead of 2.
- Changes of sky: a number that is under 0 in one sky and over 0 in the other (`ragged` was) is nothing halfway: a front had a flat, ruled underside.
- `rolls`, `swell` and `torn` are worked out for a quarter of the map and laid four times (`tile`, `rim`): whole even numbers only in them, or a seam shows.


## Leaning clouds, mares' tails (round 19)

- **Every cloud leans down the wind**: `leant(p)` (`CLOUD_FIELD`) looks the map up `LEAN` (0.295, 0.123) metres to one side for every metre above the layer's foot. The map only knows heights, so it could draw tents and domes and no overhang; this is one, for
  two sums a look. A slice at one height is the map, moved, so "how far to the nearest cloud" stays true if a stride is counted by `length(rd.xz - LEAN * rd.y)` (`hlen`). Whoever asks the map about a place up in a cloud must ask `weatherAt(leant(p))`; `cloudAt` leans too.
- **Heaps** (`heap()` in `builder()`): a foot of two or three lobes; the main tower up the wind of the middle; five heads on every tower at heights of their own (lower the further out, they were a tent; all as high, a hat); a thin torn lee end. What stands over 600 m is firm
  (cover full out to a third of its radius) and has clefts (`nz(0, u * 13 ...)`: read finer it grew spikes). Cover under 0.10 is not laid at all: no cloud ever came of it, and rays stopped to look.
- **Dusk, rainbow and night in families** (`grouped()`; `family` in `sky.js`): `settle()` lets nothing stand taller than there is cloud round it (no chimneys), then `rows()` sets middling and small ones round the great ones' feet, most of them down the wind. The great ones stand where they
  always did. `World`'s constructor does it for dusk (into the picture's bytes; the tables `cov` and `top` stay raw, because the rainbow's and the night's clouds are cut out of them).
- **The high wisps** are drawn strand by strand, once, into a picture of one byte a point (`src/sky-wisps.js`, `uWisps`, 512 x 1024 for 131 x 98 km: 0.7 MB with its smaller copies, 30 to 50 ms): a hooked head, a tail back up the wind, groups whose hooks turn one way, a few veils, half the sky empty.
  `sky()` thins them by `uVeil`'s patches and draws hairs in with one look at the noise: three looks where there were four. The old gauze is kept for sheets thicker than 0.62 (storm, overcast), mixed between 0.62 and 0.85 while one sky turns into another.
- **A fair day's heap is grey below** (`THROUGH` 0.24, a deck's still 0.45), and the glow of the mist round the camera (`near1`) belongs to rays that begin in cloud: seen from the clear air close below, a foot was a white slab.
- `tools/skysoft.mjs`: `rush` (metres flown) moves the threads inside a cloud. It has no smaller copies for sideways looks, so far wisps look dotted in it and not in the game.

## Bubbles, not curtains (round 22)

From 500 m to 5 km a tower was the map pulled upward: walls with folds like a curtain, a flat table on top, and popcorn all over it. Now it is made of bubbles at every size:

- **It sways** (`leant()` in `CLOUD_FIELD`): where the map is looked up goes round by up to 95 m with height, in two sizes of wave (1,365 and 565 m, whole ones in the world). So a wall bulges and hangs over. Sums only, no look. The slope of the sway is
  under a half: steeper (130 m and shorter waves) it hung in folds like cloth. `sure` in the march leaves 180 m for it. `cloudAt` has the same words; `skycloudtest` reads the numbers out of the shader (`sway`, `stands`).
- **Sides and roof are one round corner** (`side`, `roof` in `solid()`): 1 minus the length of the two, not their product (a tent) or the lesser (a box). The roof is 780 m deep, or three quarters of a small cloud: only as deep as that can the noise bite heads out of it (1,000 m: heads like fingers).
  Shallower, the wall was cut out along the map's steep side. A cloud's skin therefore lies about half a roof below the map's top: whoever asks the map alone how high cloud stands is too high (`atLeast()` was: the front's highest heads stood in the shade of air).
- **Knobs by the size of the cloud**: the coarse noise leans to its biggest bubbles in a tower and to its smallest in a small heap; the fine noise eats less deep into a tower (`0.48`) than into a small one (`1.05`): as deep, dusk's towers were a sponge.
- **Edges** are thick sooner behind their skin (`firm`, 5.2; it was 3.5), the folds deeper (`FOLD` 0.84). The fog right before the eye (`soft1`) begins 340 m off (it was 420).
- Look at them with `tools/skysoft.mjs` at `scale` 1.6 (a phone's), 1.2, 2.6 and 4 km off, the sun behind, beside and before you: noon's cloud at (30080, 38528), dusk's tower at (22528, 32384).

## A front that stands (round 21, the sky `front`)

- **One line, asked by everybody**: `Standing` in `src/sky-front.js`, from the sky's `wall` (`FRONT` in `sky.js`: a place on the line and how deep the bad weather is). `along(x, z)`: metres from the line, over 0 in the clear. It runs corner to corner, so
  on a world that repeats it meets itself; it stands still (no `drift`). Clouds (`walled()` in `sky-clouds.js`), rain (`storm.js`: `front.stands`, `curtains()`), the sea's gale (`World._walled`, one line at a time: the nearer) all go by it. Move `FRONT` and everything moves.
- **The wall** is noon's heaps laid in three ranks, each higher than the one before it, over a deck. Out of the noise alone it was a row of flames, in one rank a cliff with flutes. A top over 1 wraps round in the map's bytes: they bend over under 0.98.
- **Rain under it is slate**: `uShut` and `UNDER` in `storm.js` (lit like the open evening sky it was a pink mist). From the clear side the first row of curtains goes before the others: 24 of them reach along the whole wall.
- **Its rainbow** (`bow` under 0 in `sky.js`; the end of `BACKGROUND_FRAG`): the rainbow sky's own bow, but only before the dark foot of the cloud and in the rain under it, not before the sunlit heads, and from miles off only low; `World._walled` puts it out for whoever has flown under the wall, out of the sun. The best place for it: low, a kilometre or two before the wall, the sun behind.
- **The menu's picture** (`art/pic-sky-front.webp`, 1600 x 800) is `skyscene.mjs`: `{"sky":"front","pos":[36300,40,35000],"hdg":98,"pitch":13,"fov":56}`: no browser.
- **Between it and the storm** the one's rain goes before the other's begins (`storm.share` dips to nothing half way; until then the wall keeps its own curtains).
- **Behind the title** (`VISITS` in `src/hangar-visit.js`, `at` and `to`): low along the foot of the wall from (36300, 35000), looking a little south of east (compass 106): slate at the left under the words, the rainbow, the sunlit heads at the right; then along its face at 2,300 m from (31500, 34600). Every other visit.
- **Its face** (round 23, in `CLOUDS_FRAG`: `mass`, `back1`): on a great cloud the folds are a fifth shallower and light is thrown back into them from all that is lit across from them, away from the sun only. Without it the wall was popcorn: white heads and hard dark patches of one size.
  Tried and taken back: smaller bites in the shape (the crest became a tent), the biggest bubbles in the light's lumps (dusk's towers grew more mottled). From 3 km out the far shadows are asked for at uneven distances (`lightFar`), so they have a soft edge.
- **Its foot**: the rain is thickest where it leaves the cloud and hangs from it in fingers of every length (`CURTAIN_FRAG` in `storm.js`), in the colour of the cloud's own base (`uShut`). **Ridge cloud under it is slate** (`aHow.z`, `Caps._place`): lit by the open evening it was snow-white under a black deck.
- **Changing to it and from it** (`sky-change.js`): `world.wallIn` and `storm.share` bring its gale and rain out to the line after half time, and take them back before it.
- **Cost**: looks a cloud point 10 from the start, 19 close by, 18 under it (dusk 26, storm 26); 24 curtains from the clear side (they are small there), 14 under it; no shader of its own. Its map 0.3 s of arithmetic, in slices.
- Flown in: free flight, and "Following Sea" (`mission-follow.js`): the courier leads from the evening into it at the Tines.

- **The dark under it** (`UNDER`) is put on by `Storm.tint` whenever the hour or the sky moves the light on; set once, it was lost with the hour's first step.

## Levels, feet and the view from high up (round 25)

- **Not all on one level**: `heave()` in `CLOUDS_FRAG` lifts the clouds of every sky without a deck (`ragged` 0, not the mist) by 0 to 330 m (`HEAVE`, 60, times 5.6), in waves of 5 to 9 km and a shorter one of 2.2 km (round 26); `heave` in `world.js` says the same to `cloudAt`. Seen from about
  their height all their feet were one ruled line across the picture (dusk and night at 1,500 m, where one fights). It moves the whole cloud: `look.x` is set anew on the way through clear air, every second step, and stays what it is inside a cloud. A ray under that level strides up to it (`short1`).
- **Their feet fade into the haze** (`base1`): the day's haze lies under the clouds and as high as their feet, so a few miles off the lowest two hundred metres go over into the horizon. Not for an eye 2,600 m over them.
- **An uneven foot**: in `solid()`, without a deck, `up` curls the foot up toward the rim and leaves hollows a hundred metres deep; never more than three tenths of the cloud's height. `cloudAt` has the same words (`tools/skycloudtest.node.mjs` holds both together).
- **From above**: beyond 7 to 12 km the map alone says how the light falls; `ridge` (how much lower it stands a little way toward the sun) makes slopes of it, one lit and the next in shade. By a low sun too, once the eye is over the tops. And the air: haze
  before clouds (`murk`) goes down to four tenths with the camera's height, the blue of the air (`thinAir` in `air.js`; sea, clouds, land) to six tenths at 9 km. Before that a dusk from 9,000 m was a brown sheet with flat scraps on it.
- **A low sun from the side** (`graze1`) lit the tips of the knobs one by one, orange lichen on a dusk tower: its first look toward the light is a coarser one now.
- **Noon's clouds** get 0.84 of the sun's light: at 1 all of a sunlit face was past the brightest there is, and its folds were lost.
- **A strong low sun's road** (dawn, mist, rainbow, front): `uSeaL.x` draws it together and the slicks lie dark in its far end (the line with `uSeaK.x` in `ocean()`): it was a white slab.
- **Rain**: 1,400 streaks, not 700, most of them faint and none as long as the next (`luck`, `long1` in `RAIN_VERT`).
- **Paid for** by: the small sway left out beyond 6 km, one look less toward a grazing sun, longer strides deep in a cloud (`2.0 - T`), an end at 5.5 % left (3.5), fewer smooth steps in `solid()`. 6,333 sums among the clouds, 1,641 from below (6,381 and 1,648 before).

## Mends of round 24

- **The sun behind cloud**: its disc fades out between 65 and 95 % of cloud (`sky()`, `through`): it is four hundred times as bright as the sky, and a hundredth of it showed as a hard white crumb in the middle of a grey cloud.
- **The glow round a low sun** (`nearSun()`) goes on below the horizon, in the haze over the sea, as far as no cloud hides the sun (one look at the clouds' picture where the sun stands, within 16 degrees of it only). From 6,000 m it was half a dome on a ruled line.
- **Rain along a storm that comes in** (`uTurn`, `CURTAIN_VERT`): in the air's own colour as long as it is clear round the eye; the dark fingers are for the front that stands (`uShut`). It was a row of black blots with a ruled top, hung under pale far haze. `skyscene.mjs` with `turn` now mixes the sky's table and the rain's light too.

## What the march costs (round 23)

- `node tools/pixelcost.mjs views=clouds hot=clouds` names the statements. A cloud point among the clouds: 6,381 sums and 26.6 looks (7,046 at the end of round 22), from below 1,648 (1,970). What stays the same along a ray is worked out before the loop (`numbers()` and the lines after it): put new terms there, not in the loop.
- The looks toward the light take the sway of the place they start from (`leaned`, `sway1`); only the march itself asks `leant`.
- **Photographs of the real page**: `tools/lookreal.mjs` stands at the governor's step 0 (`GOV=5` for that step). Before round 23 it slid down to it, and noon's far clouds and the front were blurred blobs in every picture. `skysoft` shows any step: `q` with the rung's numbers and `scale` 5.
- **The far sea with fewer looks**: tried (no swell where nothing is left of it, one look at the mirrored clouds beyond 1.5 km): 0.05 of 16.3 looks a point over the open sea, 0.23 of 15.9 at noon. Not worth it. What it costs is nine looks that each show.

## Close to a cloud, in it and out of it (round 20)

Seen as a film (`tools/skysoft.mjs` with `blend`, `move`, `keep`; `node tools/skypath.mjs noon 2200` finds a level line with clear air before it and cloud on it) the last 260 m before a cloud were a blank white sheet with sand along its edge, and one came out through a storm of grain.

- **The last 400 m** (`soft1` in `CLOUD_FIELD`: 0 from 420 m on, 1 within 60 m; only the clouds' own picture sets it): strides half as long; a cloud's edge is fog that thickens over 20 or 30 m (`firm`), so a rim is seen through; behind it a wall is up to three times as thick (`dense1`),
  or its knobs drown in one another; the finest noise shades the folds (`f2`). The knobs fade to their average only within 90 m (it was 260), and where a ray is nearly spent.
- **`uIn`** (`World._still`): how far the eye itself is in cloud, by `cloudAt`, taken on over some 50 m of flight. The bright mist round the camera and the streaming threads go by it. They went by each ray's own first cloud before: grain, and a flat glow over every wall close by, which is why a wall had no shape.
- **Rims are fetched by the nearest distance of five** (round 21, `off1` in `CLOUD_ACCUM_FRAG`): one look met the rim, the next went past it, each was fetched from another place in the last picture, and every sunlit knob within 300 m had an edge of sand.
- **Blending pass**: what is nearer than 330 m is averaged over nine points instead of five (`close`): there is nothing fine in it, and through a rim the sky and the sea were strewn with sand.
- **Wisps that stream past the eye** (`_stream` in `src/cloud-wake.js`, in the shreds' draw call): at most 40 ribbons that stand still in the air of a cloud, born 110 to 170 m ahead wherever `cloudAt` says cloud, drawn out along the way we fly, as light or dark as a thicker or a thinner place in the cloud's own colour just there. Drawn at the
  screen's sharpness: they say how fast it goes. Short and broad they were balls (a ribbon end-on is a dot): long and narrow. About a quarter of a screen to fill inside a cloud, none in clear air, 0.003 ms.
- **Round 21**: inside a cloud by a low sun the light has lost most of its colour (grey away from the sun, gold on its side: `lowSun` with `within` at the end of `CLOUDS_FRAG`); it was one salmon pink. And the rays a low sun throws through the haze (`shaft()`) are left out before a cloud
  within some km and inside one: they stop at the horizon, and drew it as a ruled line across the grey, in dusk's clouds and in the mist. By a high sun a cloud's light is taken 0.6 of the way to white (`applyAtmosphere` in `world.js`): noon's heaps were the colour of wool.
- **Shreds an aircraft pulls out of a cloud** (round 21): ribbons along the way they are dragged, torn, gone before they are broad things close to the eye. They stood upright before the picture and hung beside the jet like thumbprints. `skyscene.mjs`: `shed: 1` stages them.
- **Round 24**: they start 11 m aft of the aircraft's middle (4 m: they lay over its own fins and wings), and are torn three times finer across (thirty metres off they were strokes of a brush).
- **Threads** inside (`uRush`): three times as many, faint and broken. Strong ones were a comic strip's burst.
- A wall 50 m off with the sun behind us is still nearly white all over; so is a real one.
- **How bright it is, frame by frame** on the way through (small pictures, noon): the biggest step on the way out was 10 grey levels a frame, now 4.5; on the way in 10 and 5.6.
- **Cost**: looks a cloud point, eight views within 300 m of a cloud: 61.2 before, 68.3 now (an answer about the light serves three strides there); eight other views 32.0 and 31.7 (strides lengthen as a ray is used up).
- `tools/skyreal.chrome.mjs`: the real page, every frame 1/30 s after the last, clouds as sharp as a phone's (`CLOUD=1.4`): rows of pictures show how things move (it draws only the frames it is asked for since the end of round 20; not run since that change). `skyscene.mjs`: `fly: 260` puts the wisps there.

## Weather one can see coming, and cheaper decks (round 17)

- **See all of it without a browser**: `node tools/skyscene.mjs shots/x.png '[{"sky":"storm","pos":[25600,900,38400],"hdg":0,"pitch":3}]' 640 300 3`: skysoft's clouds behind sceneryview's land, with ridge cloud, scud and
  rain on top; `turn: { to, k, way }` for a front. About ten seconds a picture. (`dump` in skysoft keeps the clouds' picture for it.) Judge here first: only bloom, the jet and the display are missing.
- **The high sheet** (`sky()` in `shaders.js`): gauze (lumps 7 km across, no edge), locks in it, hairs in those, each pushed aside by the one before. The old one was one stretched noise with a threshold: a comb.
- **Heaps are as broad as they are tall** (`settle` in `sky-clouds.js`, for 'few' and the storm's towers): a top may stand only as high as there is cloud for 2 km round it, and what stands alone thins to shreds. Before: pillars, tombstones, balloons.
- **Feet** (`solid()` and its twin in `world.js`): bitten as deep as the tops near a rim, and hollows and udders in the base (`0.74 - n.b`). Rims seen from below are dimmer.
- **Light under a deck** (`lightDown`, `below`): two looks at the map instead of ten and more at map and noise, for any ray from under a deck, inside the mist (from its top down, a few rays more with each metre), and for
  far cloud (7 to 12 km) under a high sun (`plain`). It is also the handsomer light: thin places glow. A pixel's looks: storm 28.7 to 22.5, overcast 20.9 to 18.3, inside the mist 65 to 42 and 67 to 26.
- **The storm's horizon**: the far deck goes pale into rain-filled air (`murk`), rain comes out of the deck itself (`under()`), and three things hang before the line: the towers' curtains (wider and higher the further off), `squallPlaces`
  (`storm.js`: rain out of the deck, one to every other 5.5 km square) and **scud** (`scudPlaces` in `sky-caps.js`: scraps standing in the world, one to every other 2.3 km square within 10 km, in the ridge clouds' own draw call).
  Rain is a smear from afar: broad folds, hardly a thread. An overcast has a third of the scud.
- **Showers** under fair skies (`Storm._showers`): grey veils under at most four of the tallest clouds within 21 km. None falls on the jet. (Which: `set()`, 7 km apart at the least.)
- A front's wall of rain (`WALL`) is dark and smooth now; the storm's towers go through `settle` as well. Ridge cloud takes the air's own pale grey under a grey sky (`uGrey`).
- Mean of 24 views in eight skies: 20.5 looks a cloud pixel before, 16.8 now (same maps for both); the high sheet costs one look more a pixel of sky.

## Clouds in motion, on the hills and with the light behind them (round 16)

- **The grain** a ray begins with is blue noise (`src/sky-grain.js`, 64 x 64, `uGrain`), not a sum of the place in the picture: that one drew rows of little fir trees in thin mist.
- **Two ways to go** (`on` in `CLOUDS_FRAG`): in clear air a ray strides and looks where it lands; in cloud it goes stretch by stretch, looks at an uneven place inside each (`turn`), and a stretch counts
  only for its part inside the layer (`len`). So every ray through a thin bank crosses as much of it as it should, from the first frame on. The first stretch behind a cloud's edge is a short one.
- **Blending pass**: a bit of the picture that a turn has just brought in counts as new (`young`: how many frames ago it came in follows from how fast the picture moves: nothing is stored). While `fresh` is over 0.17 a
  look is taken a little wider and softer (four reads more, for the first five frames after a cut and at the edge the turn uncovers).
- **Rims and undersides**: a cloud's thin outer hundred metres (cover in the map) throw less light about unless the sun is behind them; `THROUGH` is the light that comes down through a cloud to its foot, by its height in the map.
  Before, a cloud from below was one flat grey with a hard white line round it.
- **Fewer reads for level rays**: `BARE` (cover under 0.035 is open sky under heaps: the same number in `sky-clouds.js`, `textures.js` and `cloudAt`), longer strides close beside a cloud and over a column's own top, and a little past where
  the map is sure far off (a stride that lands in cloud is halved back anyway). About a fifth less at noon and dusk.
- **Under a deck** (`under()`, `uUnder`; `under` in `sky.js`): four upright sheets round the camera, one look at the map each: far rain under a storm's towers, or the sun in shafts through an overcast's rifts. Looks spread along the ray
  were tried twice: evenly they drew level bars, unevenly a cloud of grain. Both are veils (alpha): light with no alpha leaves bright outlines where the background sharpens rims.
- **Toward a low sun** (`shaft()`, `uShaft`, the third number of `under`): dark rays that clouds throw into the haze, three reads of the last finished picture of the clouds on the way to the sun (`uLast`). Off for one frame after a cut.
- `damp` in `sky.js`: a storm's and an overcast's far deck goes into the haze sooner; dark to its last mile it ended in a ruled line.
- **Cloud on the hills** (`src/sky-caps.js`, made and called by `storm.js` under every sky; `caps` in `sky.js`: [ridges, valleys]): one draw call, at most 44 soft quads on the nearest island within 30 km (and 26 of scud under a deck), hung where its heights say.
  Quads are drawn nearer than they are by half their size, so the ridge does not cut them in a hard line. `node tools/skycapstest.node.mjs`.
- `tools/skysoft.mjs`: `keep: [3, 8, 15]` saves those frames of a moving view too. Judge clouds at frame 3 of a turn (`blend: 1, move: [5, 0, 0], spin: 1`) and at `scale` 2 (what a phone draws at the governor's step 2 is a cloud picture 420 wide).

## How the clouds are drawn without squares (round 9)

Far off, one step of the cloud march (`CLOUDS_FRAG` in `src/shaders.js`) is longer than the lumps it is looking for. Asking
one point of it "cloud or not?" is a lottery: single pixels hit, and the pass that blends frames together spread each
hit over a 3 x 3 box, which showed as squares after every change of sky, every cut of the camera and every quick turn, and
as crawling edges the rest of the time. `cloudShare()` now answers with the share of the step that is cloud: the coarser
the noise it reads (`lod`), the wider the band (`SOFT_K`) over which the answer slides from none to all. `SOFT_K` higher is
softer and mistier (0.09 made noon's heaps look hollow), lower brings the ragged edges back. Each look-up is also moved about inside
one cell of the noise (`jit`), which took the weave off near cloud. To pay for it, two light samples fewer are
taken far off, the fine wisps are not read where they are smaller than a pixel, and deep in a cloud every other step borrows
the last answer about the light. The jets' own cloud look-ups still use `cloudDensity()`, which is unchanged for dusk.
`tools/cloudlook.mjs` draws staged flight frames and times the pass against another copy of the shaders.

**Round 11: no more wool.** The rings that looked like curls of wool on a lit top were the march's own: a ray struck the cloud anywhere up to a
whole stride (2.2 steps) deep, and equal depths drew contour lines. Now a ray that strikes cloud halves its last stride back until it stands where
the cloud begins (`seek`, `back` in `CLOUDS_FRAG`), and strides are of uneven length (`turn`). That also took the vertical strings off dusk's far
clouds. Paid for by one near light sample fewer, the two far ones asked for only every 400 m (`lightFar`), no wisps read deep inside, and longer
strides over clear air. And no ray looks higher than the tallest cloud its sky has (`uCeiling`): most rays over noon's or the mist's clouds took 78 steps through empty
air for nothing. Texture reads a cloud pixel, old then new, from the same places: noon 43 / 13 and 44 / 22, from below 24 / 15, overcast 31 / 16, dusk 57 / 54 and 46 / 45.
Timed in software Chrome at 1280 x 590 from 3,000 m (new, old, new again, ms): noon 122 / 213 / 139, dusk 254 / 259 / 273, overcast 199 / 135 / 152; from 1,100 m the two were level.
Inside a cloud (`within`) the noise is read once more, for dark and light going by and a glimpse out now and then.

**Round 14: a view that holds still** (`World._still`, 0 to 1 by the camera's speed: all of it below 40 m/s, none above 110: runway, deck, take-off film, the last of a
landing). Each frame then looks at another of sixteen places in its large pixels and reads the noise 0.9 of a level finer (`uShake`), shadows from towers far off get
a soft edge (`lightFar`, j), strides are a fifth shorter, and the
background reads the clouds' picture as a smooth curve (`cloudsAt`, `uGrid`: four reads for one; since round 27 in the fight too, or the lit rims at dusk were stairs three points high;
only the sea seen from under the clouds has the one read; round 28: two reads and half the sums where two opposite ones of the four are quite clear, all the open blue). In the fight the rest of it is 0. After a cut the first frames count alike (`uFresh`, `uEven`). What is remembered from the last frame is
pulled toward the new one as one colour, light and see-through together. Dark lines round clouds came from an empty picture taken for the last one, when the governor's step and the
picture's size changed before one frame was drawn (`_cloudTargets`). `node tools/skystilltest.node.mjs`; `tools/skysoft.mjs` draws it with `still: 1` and, through the
game's own blending pass, `blend: 1`. `DUSKY` (shaders.js) is how much the lumps of a torn sky show in the shade.

**Look at the sky without a browser**: `node tools/skysoft.mjs '[{"sky":"noon","out":"shots/a.png","pos":[25600,3400,38400],"hdg":-38,"pitch":-20}]'` compiles
the shaders as they stand with clang and draws a view in a few seconds, and counts texture reads. No queue. A second argument names another copy of
`shaders.js` to draw the same views with. It leaves out land, aircraft and bloom.
`node tools/glsltest.node.mjs` compiles the sky's, the land's, the trees' and the storm's shaders with the machine's own graphics library, also without a browser.

## The high sky and the night (round 11)

- Round 15: the high sheet is threads of falling ice ten times as long as wide, bent by a wide slow noise (`region`, read coarse: read fine it swirled like marble). `flakes` (dawn 0.9, dusk 0.6) breaks parts of it into rows of small
  flakes, a mackerel sky: one read more where there is sheet.

- `trails`, `ice`, `bow` in a preset (all may be left out): two aircraft far overhead that draw white lines (`world._overhead` says where they are, no
  texture read), a ring and sun dogs 22 degrees from the sun, a rainbow opposite it (`bow` 1). Arithmetic only, and only under a sky that asks.
- Night: stars of very different brightness, fewer near the moon; the moon has darker seas; `thin` in its `cloud` block lays a thin sheet over the two
  harbour towns and `glow` lights it from below; a storm beyond the horizon lights a tower 17 to 34 km off every 5 to 14 s, silent (`_farStrike` in
  `src/storm.js`); other aircraft carry lights seen from miles off, green or red by the side they show and a white double flash (`src/far-lights.js`,
  one draw call, only when `lamps` is above 0.75).
- `game.scenery.wet` (0 to 1): how wet the glass is, from rain or from the inside of any cloud. The cockpit's glass and the drops on the lens read it.
- A sky chosen by hand (title, pause menu, photo mode) melts into place: `src/sky-fade.js`.
- `game.scenery.changeSky(name, seconds)` (16 if left out): the weather turns while somebody flies; see "Weather that turns" below.
- A cloud layer whose bottom is under 700 m is taken to be mist on the sea: land and trees more than 240 m above its bottom are drawn clear of it.

## Weather that turns (round 12)

`game.scenery.changeSky(name, seconds)`: 30 to 60 seconds is weather one can watch come. It begins once the new sky is worked out (a mission does that
ahead with `prepareSky(name, true)` when its briefing opens: `true` makes the reflections too, the one long frame of it), waits while the game is paused; a second change asked for meanwhile waits its turn; `setSky` drops both.
`game.scenery.sky` and the news `sky:change` turn at half time, when the weather is over the place where the change began.

- **The front** (`src/sky-front.js`, `game.scenery.front` while there is one): a line across the player's way at the moment of asking. It comes in
  from ahead, passes over at half time and goes on behind (about 430 m/s near by in a change of 40 s). `front.share(x, z)` says how far the new
  weather has come at a place, 0 to 1. `MixedMap` lays the two skies' weather maps into one, 16 rows a frame; `cloudAt` reads the same, so whoever hides in cloud is
  hidden in what is seen. Where one of the two skies is the storm, towers stand along the line, and `storm.js` hangs a wall of ten rain curtains
  under it (`WALL`); rain, gusts and lightning only where the storm already is, or still is.
- **The order of things** (`order` in `src/sky-change.js`): the light goes before a storm and comes back after it; a sun moves while it cannot be
  seen (storm and overcast have none), and the hills' shadows change in that dark.
- **Melted, not swapped**: the two seas, breeze and gale (`uFront` in `ocean()`: both are worked out only along the line), the aircraft's reflections
  (`src/sky-env.js`: one small square of the cube a frame), the picture's grade and the paint's share of light (`src/sky-grade.js`), the lamps.
- **Two layers at two heights** (round 13): dawn's sheets (4,000 m) and the mist (25 m) stand on their own side of the line at their own height, thickness and look (`split` in `World.meetClouds` and
  `MixedMap`), with a clear strip between, wide enough for rows of the map that are half a second old. `uCloudLook` is always the layer the camera is under; `uLookB` and `uSplit` tell the cloud pass
  what lies beyond the line, and a ray does the one stretch, then the other: no read more than one layer takes, and nothing at all in a sky that is not turning. While it lasts `uCloudLow` is the lower
  of the two (land is veiled only by what lies below the eye), `uShadeLow` the height the shadows on the land fall from.
- Costs while it runs, nothing at other times: about 0.25 ms of script a frame, one draw of at most 256 x 256, 4 MB, up to ten curtains more.
- See it: `turn` in `tools/skysoft.mjs` (no rain drawn there). Checks: `skyfronttest`, `skylightstest`, `skysceneryrun` (`.node.mjs`, all without a browser).

**What aircraft and clouds do to each other** (`src/cloud-wake.js`, one draw call of at most 65 small quads, only when there is something to see): whoever bursts out of
a cloud within 3 km pulls shreds of it along for a second; a burner lights the mist round it inside one; mist lies on the player's wings in a cloud (`wet`).
Cloud shadows on sea, land and trees fall from the sky's own cloud base (`uCloudLow` + 300 and + 1,800 m), so they are the shadows of the clouds one sees.

**Grain** (round 12): what made lit tops look sprinkled with salt was the light's own samples jumping about; they are now moved just enough to hide the cells of the noise,
and half of what the blending pass takes in is evened out over its neighbours. `skysoft.mjs` counts processor time, so its times hold on a busy machine:
overcast is 20 to 40% cheaper than round 10's (16 texture reads against 27 from 1,100 m, 27 against 39 from 2,700 m).

## Northern lights and snow (round 13)

**Northern lights** (`src/aurora.js`): two curtains that run east and west over the cold north, one overhead and one 21 km to the
north so that it shows in level flight, on any sky with stars (`uStars`, so on `night`). They are worked out into a small picture of
the whole sky (1024 x 128, round the compass by up from the horizon), a quarter of it a frame; the sky pass reads it once for a pixel of
sky and once for one of the sea's mirror (`northern()` in `shaders.js`), and not at all while `uNorthK` is 0. `stand(x, z)` says where
they hang for an eye there and how strong: 1 over Hoarfell, 0.38 at the start. Every curve in the shader has whole waves round the
world, so there is no seam. `LIGHT` and `GLOW` are what they lend the clouds (`World._northern`), the land (`northernLight` in
`scenery.js`) and the aircraft's upper sides (`uAloft` in `jet.js`), only within about 20 km. The night has no clouds within 17 km of
the north (`open` in `sky.js`). `tools/auroratest.node.mjs`; `tools/skysoft.mjs` draws them.

**Snow** (`src/storm.js`): not a sky but what `overcast` and `storm` do within 9 km of the middle of Hoarfell (`coldAt`: none past 17 km).
The storm's rain turns to it; an overcast lets it fall in still air, with no sound of rain (`scenery.rain` stays 0; `scenery.snow` 0 to 1).
It is the rain's own draw (rounder, slower, closer in) and its curtains (nine squalls of their own, paler). `squallAt` lets it thicken and
thin as one flies. The air closes in with it: `World.setMurk(k, height)` raises `world.haze` (the uniform `uHazeB`, which every shader with
a haze of its own reads in place of 4.6e-5: use it in a new one) and `uMurk` (the sky, the clouds, the aircraft). At its thickest a third
of the light comes through a kilometre near the sea. No draws or passes more than a storm has; an overcast near the north has two.

**Reflections** are kept for the home sky, the one that is up and those a flight's weather turns to (`freeMirrors`); others are freed (3 MB each).
The north's shadows are made for the hour it is when somebody comes near and then stay: in ten minutes at most 9 points in 100 change.

## Time that passes (round 12)

`src/sky-hours.js`, `game.scenery.hours`. In a long flight the low suns move: dusk's sinks from 1.4 to 0.6 degrees, the evening after rain's from 5 to 3.2, dawn's climbs from 5 to 8,
the mist's from 8 to 11, in ten minutes of the flight's own clock (`LONG`; a pause holds it, every flight begins afresh). What a sky is at its later hour is one line in `LATE`.
Sky colours, sun, light on clouds, land and aircraft, lamps and the baked shadows of the hills go over together; the reflections keep their picture and follow in strength.
Dusk starts so low that it has less than a degree to go before it would be night; seen from low down the sun then all but touches the sea.

- The later hour is worked out ahead, a little a frame (`prepareSky` of a briefing, the title screen when it is idle, or the first second of a flight); without it the sky simply stands still.
  `atmo.pieces(name, preset)` does the table of colours in 18 parts and `cloudSteps` (`sky-clouds.js`) the map of clouds in slices, so a sky asked for in flight
  no longer costs a frame of a tenth of a second and another: about a hundred frames of 3 to 5 ms instead.
- `changeSky` begins at the hour it is; photo mode comes back to the hour it was.
- A sun lower than dusk's own leaves the cloud shadows where they lie (`0.0244` in four shaders): they would race over the sea.
- For a staged picture: `game.scenery.hours.to(600)` (seconds flown). For a new sky with a low sun: a line in `LATE`, then `node tools/skyhourstest.node.mjs`.

## Billows, streets and drift (round 10)

- `billow` (0 to 1) in a sky's `cloud` block: see "What a cloud is made of" above.
- `drift` (metres a second) carries the whole weather map and the noise with it: the uniform `uDrift` (x, z in metres; its third number is
  `billow`). Whoever reads `uWeather` must take `uDrift.xy` off the place first; the sea, the land, the trees and `cloudAt` do. Dusk, dawn, night
  and the storm have none: their clouds stand still and the noise blows through them.
- The march's strides lengthen as its steps are used up (twice as long after 60), and in a gap inside a bank it strides by how far from cloud
  it is (`cloudShare` gives metres of clear air as a number below 0). With even strides the 80 ran out in the middle of a near bank, which looked cut off.
- **The sea**: see "The sea" below.

## The sea (round 15: made anew; round 16: cheaper, and it takes what stands in it)

`src/ocean-waves.js` makes the shape of it (one 512 x 512 square, 1.4 MB with its smaller copies, about 0.16 s of processor time at the start), `ocean()` in `src/shaders.js` lays it out and lights it,
`src/shore.js` is the shallows and the surf, `src/sea-light.js` works out once a frame what is the same at every point (colours of water and foam, haze on the way down, where shadows fall) and the skyline.
`node tools/oceantest.node.mjs` holds the square against the numbers in the shader. **A colour of the sea is changed in `sea-light.js` (`water`), not in the shader.**

- **The square**: some thousands of small waves added up by a Fourier transform, as much slope in every octave, most of them down the wind; then the water is drawn together at the crests, which makes
  them sharp and the troughs flat. Where it would fold over, foam is born, left behind up the wind, torn and drawn into lace. r, g slope, b height, a foam (its root). The wind is the square's +x.
- **Three sizes of the same square**: 22, 141 and 910 m (`KF`, `KB`, `KC`: whole squares in 65,536 m, keep them whole; `TILE` is their length). From high up a second look at the biggest, across the
  first, hides the squares. `steep` is how steep each size runs: a breeze, and a gale (`uFront.z` up to 1). One sea with two sets of numbers, so along a front nothing is worked out twice any more.
- **Slanted looks**: `waves()` hands the texture unit the true long, narrow shape of a pixel's patch (`textureGrad`, anisotropy 4). That is what keeps a crest crisp near the horizon where it used to be a smear.
- **No seam**: what a size of wave loses to distance goes into the roughness `var`. `kept` is the share of its slope left in the smaller copies (measured by the test).
- **Relief**: each size's height shifts the look at the next smaller one towards the eye (`up`), and close to the 141 m waves are looked up once more where they really stand. No march, no mesh.
- **Hidden faces**: a slope that leans away from the eye is lifted to where it can just be seen (`lean`, `seen`). Without it such faces mirror the horizon as flat grey plates.
- **Glitter** (rounds 18, 19): how far a point's slope is from the one that mirrors the sun (`miss`); beyond three spreads nothing more is worked out. By day the water is rougher than the picture of waves holds (`uSeaL.y`), or whole faces of a
  wave flash at once and are white plates. It is broken into flashes from a small picture of chance (`uGlints`, 128 x 128, soft between its points), ONE look: each bit of water, two pixels wide (`cell`; the 0.6 in `e` is that size), has two throws, and a hand turning
  past them (`uTwinkle`, set once a frame) makes them points of light that open and go out. (A phase that wraps round, as in round 18, has lines where it is nought: dark threads like the joints of a pavement.) `single` says how much of it is single flashes; beyond a pixel of 24 m
  none, one band. The strongest are drawn together (`uSeaL.x`), so there is every brightness. `uGlintE` is the light it throws back, sun or moon times the sky's `glint`: the moon's is silver and held back less. By a low sun nearly all this is off: that road is seen on the big slopes. In a gale there is none.
  Calm it with the 0.6 (bigger patches flicker less) or the 0.88; `seamotion.mjs noon 200 -8 65` said 8.9 at 150 to 400 m (round 18: 16.1), `noon 20 -4 65` 12.2 within 150 m (13.7).
  Round 21: the flashes are few and strong (the eighth power of the throw, not the fourth; the strongest held back a third as much) and **white** (`uGlintE` by day goes four fifths of the way to white): they were pale beige flakes, all alike. Patches a quarter smaller. `seamotion.mjs noon 300 -20 65`: what is left over is 0.61 of the contrast (0.52 before), as a point moving over points should give.
- **What stands in it**: `SeaLight.stand` keeps 512 directions round the camera (`uStand`, 512 x 1, half floats, 4 KB sent every sixth frame, 0.03 ms a frame): height and distance of the nearest land that way and of the tallest, ships and the carrier
  too. From those the shader knows how steeply it stands over any bit of water: the mirrored sky turns dark there, and the sun's road stops where the island is higher than the sun. The land is a list of 3,750 blocks made in slices behind the title (`gather`).
- **Groups**: the 141 m waves are two sheets that take turns along the lanes of wind (`turn`), which drift at half the waves' speed: crests rise, run and die. Both are looked up only where one gives way to the other. Ripples are pushed to and fro by the waves they ride on.
- **A storm**: bands of rain (`squall`, where the lane noise runs through its zero) beat the ripples flat and hang grey over the water, with a dark gust along the edge; within 40 m or so splashes, within a few metres rings.
- **Clouds in the water**: the clouds' own picture (`uClouds`) looked up where the mirrored ray leaves the view; nothing past its edge, nothing close under the eye.
- **White water has a picture**: `art/foam-2.webp` (300 KB, 1.4 MB on the card; round 18: from two photographs, a net of old foam and churned water, by `tools/bakefoam.py`, which levels them and takes out what would show the squares from afar), `src/foam.js`: r the net,
  g the boil, b and a how it slopes. Every value of r is equally common, so `foamCover(want, r, sharp)` covers just `want` of the water: sheet, holes, threads, specks; `sharp` 0 (a pixel holds many holes) gives the average.
  Used by the wakes and bow waves (`carrier-wake.js`), the whitecaps, the small boats' wakes (`life.js`, kind 10) and the wash. The surf (`shore.js`) makes do with the noise: Harrow's shader has 15 of its 16 pictures already.
- **White is held back in full sun** (`held` in `sea-light.js`, `foamLight` in `carrier-wake.js`, the end of `SURF`, `life.js`): at noon foam was twice as bright as the picture can show, so every patch was a flat scrap of paper.
- **A ship's wake** (`WAKE_FRAG`): the boil behind the screws, lanes of old foam along her way, two ragged hems, a pale road. **Her bow wave** is a shape of its own, four points across (`bowWave` says how high and wide), glassy where it rises, breaking from the crest,
  its upper edge torn on the plating, heaps in it that she sails past. All of it lies at 0.25 m (`LIES`): at 1.2 m the black of her hull showed under it.
- **The jet's wash** (`src/sea-wash.js`): a ribbon of 63 rows laid on the water under 78 m, strongest under 20; `jet.js` calls `jet.seaWash(dt, flight, wet)`, `sea-light.js` makes it. It takes the old furrow's place (no draw call more).
- **Spindrift** (`drift` in `ocean()`): in a gale pale wisps driven down the wind off the crests, one look, only there and only close to. Whatever has a small square (threads 34 m, wisps 11 m, the net 14 m, ripples 22 m) must fade before many squares lie side by side, or a storm seen from 100 m and up is hatched like cloth.
- **Sheltered water** (round 18; `CALM` in `sea-light.js`: the two harbours, the atoll): only the nearest is given to the shader (`uCalm`, `uBed`). Small waves, no foam, a clearer mirror; the lagoon's pale floor with beds of weed and coral is painted there, no triangles.
- **A dark patch with a straight side** (LAND saw it once, round 20): the map of rain on the sea, 36 km wide, still lying round the place the eye had jumped from. It is drawn anew at once after a jump now, and fades toward its sides.
- **Squalls** (round 18): `rainOn` in `sea-light.js` draws the curtains that hang (`storm.nearby`) as soft spots into a map of 64 x 64 squares of 560 m round the eye (`uRain`), twice a second: under them the ripples are beaten flat and pale, along their edge gusts ruffle it dark.
- **Black dots beside glints** were the sharpening of the last pass: a dark point between white ones is never made more than a quarter darker now (`0.75 * m` in FINAL_FRAG).
- **A gale's breakers from 100 m up** (round 21, `torn`): short strokes all of one size before; torn by the foam's picture laid four times as large. The net's look, which showed nothing past `lod.x` 3.8, is saved for it. Noon's sea runs 1.2 now, its caps are fuller and, like all foam by a high sun, white.
- **Foam's amount**: `bare` is how much must have broken before foam shows (lower is more foam): a breeze, a gale. Farther off the 910 m square's own foam gives the specks, then only the average. Close to, the picture makes it a net; far off it breaks the big square's flakes, which were as wide as a field, into bits. A gale adds threads down the wind.
- **Cost** (`tools/pixelcost.mjs`, sums and looks a point of the picture, sky and sea): fight 1,077 / 7.6 before round 16, now 759 / 7.7; low over the sea 1,048 / 8.2, now 809 / 8.4; storm 1,107 / 6.8, now 860 / 7.3 (counted with land in reach, so with the skyline read; the tool by itself stops before the skyline is made and says 35 sums and one look less). About 3 more looks along slanting patches. `uFine` (1 to 0, from `world.spare`) gives away the second look, the slant and the lace.
- Clouds dim 72% of the water's own sunlight, so their shadows show: one look at the clouds' map, 350 m over their foot, as wide as the cloud (`w.r` from 0.05 to 0.55) and darker under a tall one (`w.g`). A sun below about 17 degrees hardly gets into the water (`dusk` in `sea-light.js`): its red light in green water made the near sea olive.
- **Foam's light** is `foamSun` (`sea-light.js`), for whitecaps and wakes alike: a low sun's share is taken two thirds of the way to white.
- **Shallows** (`shore.js`): the bed is sand coloured, the water over it makes it green and then blue (it takes the red out first, at the end of LAND_FRAG); bars of pale sand, troughs and belts of weed follow the depth (`bars`), so they lie along the shore; the bed is
  seen to 12 m (`SEEN_DEPTH` in `island-shape.js`), its edge drawn by noise (`SEA_VEIL`), not by the grid. Sand the waves have left is dark, with an edge that wanders (`left` in SURF). Rocks and stacks fall away steeply below 9 m so that no flat floor is drawn.
  Breakers (`SURF`) are rows at equal depth, so they bend round the points; `uFront` (the sea's own gale) sends them farther out and closes the gaps between them, a breeze has a third of it. Each has a dark face ahead of its crest (`face`), a net in its white (`heap`) and lace behind.
  (Tried and dropped: shaded rows of swell along the lines of equal depth farther out. They show the grid's straight sides.)
- **On the real page**: `W=640 H=300 timeout 280 node tools/sealook.chrome.mjs` draws one sheet, `shots/sea-real.jpg`. `STILL=1` before `sceneryview.mjs` or `deckview.mjs` works out the skyline (mirror images) at once.
- **In motion**: `node tools/seamotion.mjs noon 600 -8 40` draws six frames a thirtieth of a second apart at 250 m/s and says, by distance, how much each bit of water flickers beyond its own movement.

- **Round 22**: the glitter's points are a third larger (`e` in `ocean()`) and by the sixth power: at one pixel wide they flickered (`node tools/seamotion.mjs noon 300 -30 65`: 0.67 of the contrast from frame to frame, now 0.52). **The moon's road** far off is held back
  (`uSeaL.z`, how much of the light is a moon's): every bit of it was past the brightest there is, a flat slab with straight sides; now it is narrow, broken by the lanes of wind and lost before the horizon. **Shallows** mirror the sky under cloud (`skin` in `src/shore.js`).

- **Round 37, little light** (dusk, dawn, night, storm: the water was black, 49 of a hundred points under 22 of 255 at dusk, 84 by night; now 0 to 3, 24 by night). In `update()` of `sea-light.js`, `more`: the less light the sky has (the
  brightness of `uAmbSky`), the more of its own colour lies on the water (`uSeaA`) and the better a mirror it is (`uSeaM.z`: the share that is thrown back, `Fs`, is lifted by it and never past 1). Noon and overcast get none of it. Brown water (redder than blue) takes it in its own colour.
  In `ocean()`: with a low sun a wave has a light side and a dark one (`uSeaK.x` beside the 1.3), and the mirror looks lower into the bright sky (`R.y`). In a gale there is more foam and whiter.
- **Round 37, from high up**: under everything lie two trains of a long swell (`long1`: 245 and 295 m from crest to crest, in groups; a worn-down saw instead of a cosine), slicks wander through it (`slick`, where the third number of the lanes' noise is near nought), the lanes bend with `push`, a cloud's shadow is torn by
  the noise that is there already (`torn`), the plankton's green patches are half as strong, and from `lod.y` 2 on the slopes shade the water up to three times as much: it was a marbled cloth from 700 m. No look more than before, 40 to 50 sums. In motion no worse (`seamotion.mjs`: 0.64 of the contrast, 0.68 before).
- **The reef by low light** (`src/shore.js`): darker and greener with depth, and over a flat shelf hardly any foam.
- **Round 37, off the delta** (`mudOf` in `shaders.js`, `MOUTHS` and `uMud` in `sea-light.js`): the water of its skies is brown (`SILT`), and all of it was, a brushed plate from beach to horizon. Now `uWater` is only the colour
  in the tongues that the five arms push out, five to nine kilometres long, bent to the west and torn by the noise, paler in the mouths themselves (as the river there); beside them the sea goes green, then blue. Two looks more, only in that country;
  its waves throw half the light and shade. `uMud` is how brown the sky's own water is (red against blue), so no other country asks.
- **A gale from high up**: its waves lose six tenths of their light and shade with height (it was hammered leather), and the sea in the holes of a storm's deck is a third darker than it would be: darker than the cloud, never black.

## Seeing the sea and the land without a browser (round 11)

`node tools/sceneryview.mjs shots/x.png '[{"sky":"dusk","at":[25600,900,38400],"heading":20,"pitch":-12}]' 720 400` draws the game's own shaders and shapes with the
machine's software OpenGL in about four seconds, a sheet of as many views as asked, and needs no turn in the queue for Chrome. It prints the draw calls and triangles of each view and the
processor time it took (old against new: put an old copy of `src/` and the two files of the tool side by side). `above` puts the camera so many metres over the ground, `look` aims it at a
place, `mover` `[number, dx, height, dz]` stands it beside a boat, `set` changes a uniform (null empties a texture), `quality` `"smooth"`. No clouds, aircraft or bloom: Chrome is still for those.

## The worn land (rounds 15 and 16)

(Round 38, act 1's land from low down. Turf ends at the sand and at a crag in tongues, not in a fade; the treads of cattle run along the slope; on a slope that lies back the picture of a wall is broken into blocks, `lies9` in `ROCK`; a wall's own triangle says how steep it is, or bars of turf ran down it between two corners of the mesh; its
shady side at noon gets 0.45 more of the sky. `LAND_LIFT` in `scenery.js`: how much more skylight the green land gets at dusk, by night, at dawn and in the storm: a third to four fifths of it were black. Not over Hoarfell, nor in the countries of `src/areas/`.)

Rain and rivers have cut the islands, once, on the build machine: `node tools/bakeland.mjs [island ...]` (about a minute and a half an island; `bakeland.py` is the erosion: every point drains to the
sea, water cuts its bed the deeper the more of it there is, what is too steep slides, crags are laid on steep ground two thirds of the way through). It writes:

- `src/land-worn-data.js` (328 KB, about 130 packed): how far each point of the grids of **Harrow, Stonewake, Kiln Head, Cleftmoor and Hoarfell** moved. `wear(isl)` in `src/land-worn.js` lays it over the shape in `island-shape.js`. Harrow gets 320 points a side, 30 m,
  where there were 160 and 60 m (28 ms at the start); the other four keep the grid they had, so they cost no more to draw. Hoarfell fills its grid later (`grow`), from the height at one point (`one`): there it is `one` that is moved. It is done after the airfield and the towns are levelled and everything is
  placed by the old grid, and **nothing that people built, and no spot where a mission stands something, was moved**: `tools/landplaces.mjs` collects them (`FREE_SITES`, missions, proving courses, the day's strikes, Hoarfell's town and station, the gorge from wall to wall) for the baker and for
  `tools/landworntest.node.mjs`. A new ground target on one of these islands: add it there, or see that the test knows it, and bake that island again. Tests that call `buildIslands()` alone see the old shapes. Bays were cut only inward and nothing came up out of the sea, so boats keep their water.
  `?worn=0` leaves it out. **Run the baker again if an island's shape, a town, a road or the airfield changes.** Rock is hard here and rotten there (`soft` in bakeland.py: lumps, and beds that stand out as steps), or every steep face is cut into even flutes.
- `art/worn-hoarfell.webp` and `art/brook-<island>.webp` (Harrow, Stonewake, Kiln Head, Cleftmoor: the same with burns in it, below): r, g the slope of the ground every 9 to 15 m (squeezed: `WORN_LEAN` unsqueezes it), b hollow or spur, a how much sky it sees. Four grey
  pictures side by side in the file, one RGBA texture on the chip (3.1 MB for Harrow, 5 MB with Stonewake and Kiln Head; the two far countries 2.2 MB each, fetched when they can be seen). The land's normal comes from it, not from the mesh, so it is the same at every grade of mesh.

The land's shader then asks how the ground lies (`spur`, `damp`, `ridge`, `steep`) what grows there: deep green in the gullies, straw on the backs of ridges, heather in patches (`heathN`), scree under the steep places, stones and water in stream beds, grass on
ledges, woods that run up the gullies (`RAGGED`; the same sum is in `trees.js`: change both). A shore is a beach or boulders (`beach`); fields over 40 m up have dry walls instead of hedges; sheep tracks run along grassy slopes (`tread`). A part of this is worked out only where its weight is not nought.

**Benches** (round 23, end of `ROCK` in land-worn.js; not in the gorge nor on Hoarfell): the hills are laid down in beds 20 to 50 m thick, and at some of them runs a shelf along the wall with a pale lip, the dark under it, grass and bushes on it (`shelf9`, `ledge`), dipping with the joints. That is what gives a wall its size. `at9` counts the beds, `on9` says where a shelf comes and goes; evenly spaced and all as strong they were combed stripes at dusk. Sums only, no look, and only where there is rock.

**Turf on rock** (round 24, after `ROCK` in LAND_FRAG): its edge frays by the photograph of soil (`edge`, never harder than 0.10), the stone beside it is dark with moss, and what grows on a wall (`hold9`, steep over 0.24) is dull, thin and in the stone's own light and shade; no flowers there (`drift1`). Before, tufts on a face were flat bright stickers. The outcrops' moss (`AROUND_STONE`) lies in full sun on their tops: keep it darker than the turf.

**Rock** (`rockAt`, `ROCK`) is `art/crag.webp`, made by `python3 tools/bakecrag.py` (a minute; `tools/bakecrag.py shots/crag.jpg <a photograph for the grain: git show 751d8fb:art/cliff.webp>` also draws it lit): blocks between upright joints and level beds, five sizes one inside the
other, each standing out or back by its own amount, as four grey pictures side by side: r, g how the face leans along itself and up it (so the sun and the sky light every facet for itself: `cut`), b light and dark, a ledges (grass or snow lies there: `ledge`; its mean must stay near 0.07). Laid 380 m across from anywhere, 61 m from nearer, 9.7 m from close by. It is laid along one of four level lines (every 45 degrees), whichever runs nearest to the way
the mesh faces, and the seam between two is torn by noise: one look a size; rock less steep than about 45 degrees is laid from above. Each size is turned another way. Beds dip one way on this side of a fault and another on that (`side`). A dark band where the sea throws its spray. The fallen rocks at the foot of the cliffs (`crags.js`) are drawn with the same picture (`STONY`).

**Humps** (round 39, `hit9`, `way9`, `up9`, `lean9`, `step9` in `LAND_FRAG`; act 1 only): the ground is drawn as if it stood up by 14 m of slow noise (`mid`) and 2.6 to 3.6 m of quick (`fine`): whatever lies on it is asked for where the glance
meets the hump (one step back along the glance, no look more), and the slow humps lean, by their own change from one point of the picture to the next. Three traps, all of them seen: the quick humps must not lean (stitches along the edge of a hill, where a
point is long and thin on the ground: `thin9`); from nearer than 0.4 m a point nothing may lean by differences (a point of the noise is 1.3 m wide: little squares on the corn); and `vWorld.y` stays what it is wherever a height is meant (shore, snow line). Fields, roads and
walls go by `vTown` and are not moved. **The sunny side** (`sunny`): a second look 1.7 m nearer the sun only where a point is under 0.4 m, beyond that the difference to the neighbours says it (`step9`, never more than two and a half points off, less where a point is long and thin).
**Straight steps** (`ramps`, `rampsIn`, `RAMP9` in `land-worn.js`): in `NORTH_GROUND`, `ROCK` and three stretches of `LAND_FRAG` every `smoothstep` with two plain numbers is made a straight one, three sums for nine. The marks of the stretches must be lines of the shader,
never comments (the joined files have none), and a stretch that is not found throws. **Little light**: `LAND_LIFT` (scenery.js) has a number for each sky, now the grey ones and the mist too; woods by moonlight get 1.6 times as much of their own (trees.js, around.js).
`CRISP9` (set in `LAND_FRAG` alone) asks for the smallest size of the rock from twice as far; the deserts, caves and peaks share `ROCK_PARS` and do not set it. The atoll's trees are pulled together round a place in every 64 m (`uReef` in trees.js), so that they are thickets.
`tools/calm.chrome.mjs <old copy> <new copy>` says how restless the ground is in slow flight, with `STEP=0.04` what flashes; `tools/northeye.chrome.mjs` looks from the cockpit (`CAM=cockpit`), upright (`SIZE=390x844`), at a saving step (`RUNG=6 Q=smooth`), under other skies (`SKY=mist,storm`).

**Dusk**: the last red of the sun turned stone to brick, so with a low sun `sunE` is drawn 40 to 65% toward a warm grey of the same brightness (land, towns, rocks, trees; not sea or aircraft). Shaded land is given back light at noon too (`eased`).

`art/soil-2.webp` is four photographs in one texture (512 x 512, 1.4 MB; r a wood from above, 95 m; g hill grass and b broken stone, 12 m; a beach stones), light and dark only; read where a pixel covers less than about 3 m.
(Round 17: the same number of looks, about 8% more sums low down; `uEase`, from the governor, spares a look and a half and some 150 sums at its second step. No picture was added to the shader: an iPhone allows 16 and Harrow's ground reads 15.)
**What it costs** (`tools/pixelcost.mjs`): what changes slowly is asked for at the corners of the mesh (`vSlow`: two broad waves of noise; `vAir`, `vSkyA/B/C`: the sky's table), roads only inside the square they lie in. Low over Harrow 7.2 looks a point of the picture (10.9 after round 15, 7.4 before it), from the airfield 10.4 (13.5, 11.8).
A wood throws a shadow on the open ground beside it (`beside`) and its crowns glow against the sun (`crownLight`). With a low sun shaded land everywhere gets up to 1.55 times the sky's light (`eased`).

**Drawing Harrow**: 25 parts like the gorge's, but two grades: every point within 1,300 m ("Smoothest" 260), all the rest one mesh from every other point (22,000 triangles; every fourth on "Smoothest"). `mount` and `seeHome` in scenery.js; made a part a frame behind the title.
Near parts are drawn before far ones (`renderOrder`), the far ones nearest first. One to five draw calls where there was one. In software a picture full of land takes 15 to 35% longer than before.

**Trees** (`src/trees.js`) are the airfield's painted trees now, two triangles each: 7,436 places, one draw call and 14,900 triangles where there were two and 19,300. They wait for `around.js` to have painted the pictures (behind the title).
From less than 130 m over the ground a third ring is drawn at the end of the same list (1,800 places, 4.8 m apart, to 115 m; not on "Smoothest" nor while the governor wants something spared): tussocks, heather, ferns, boulders, and on a shore stones, logs and stiff grass. Bushes stand in the hedges and sheep in the
green fields (the same sums as the land's shader has for its fields: change both). The boulder, the sheep and the log are painted in the upper halves of pictures 3, 6 and 7 (`treePictures` in around.js). Round the airfield `around.js` still draws everything.

**Towns**: `TOWN_WEAR` in `src/town.js`: slabs, tar, rails and oil on the quays (a face whose glow is under -9 is a quay; the rest of the number is the way the shore runs), rain and weed on walls, moss on roofs.

**Why rock and grass looked combed into fur, and what cured it (round 17).** Four things, each enough to bring it back: the noise was asked aslant with as much of the height as of the ground (`q`: on a slope of
45 degrees one undid the other); a face was laid along one of two lines, asked of the picture of the slopes and not of the mesh (drawn out to four times its length where they disagreed); a pixel seen along the ground is long
and thin and was asked with one size for both ways (now `textureGrad` with `goX`, `goY` and four-fold filtering); and the last pass's edge smoother (`smoothEdges` in shaders.js) drew every grain out along its own direction. `laid`: small patterns lie on the slope, not above it. Where a seam between two ways of laying the rock runs through four neighbouring points they must ask with one shape (`seam`), or black specks string along it.

**One light (round 17).** `CLOUD_SUN` in land-worn.js is how much sun comes past the clouds: one look, the sea's own sum, for land, trees and everything built (`vShade.z`). `DAY_SHADE` greys the shade by day and adds the light of the sunlit ground before a slope. Trees on
a slope turned from the sun are darker (`turned`), and their greens have the blue of the photograph (`LEAF`). Hills' shadows: `shadeIsland` also gives `edge`, by how much the sun clears the hills; the shader draws the edge where that is nought, moved by the lie of the ground (`hillSun`).

**Burns (round 17).** `node tools/bakeburns.mjs` (45 s) lets every point of Harrow, Stonewake, Kiln Head and Cleftmoor drain to the sea and writes the lines where more than 0.10 sq km comes together into the picture's b: 0.1 on the line, 0.1 more or less 40 m to either side (`art/brook-<island>.webp`; what it starts from
is in `tools/land/`). The shader (`burn`) draws a thread of dark water there that mirrors the sky, white where the hill is steep, stones in its bed, rushes on its banks. 55 km of them on Harrow. No tree stands in one (`bed` in trees.js). Run it again after `bakeland.mjs`. Every island drawn without `NORTH` that has a picture must have been through it: in a picture without the lines the shader takes whatever runs through 0.1 for water.

**Round 18.**
- **The dark bars in the fields** were the burns' own 40 m to either side: under 0.2 the picture's b is not hollow or spur but the way to the burn, and was read as the deepest hollow there is, a ruled band 80 m wide (worst on Harrow, where around.js darkens hollows: `set: {"uAround": 1}` in sceneryview shows what the page
  shows). `WORN_LEAN` gives such ground a wet strip with a torn edge instead (`spur`; the same in `trees.js`). And the burns wander now (`wander` in bakeburns.py): on the flat they had run dead straight.
- **Woods** from 260 m on are stands of trees (`stand` in trees.js; pictures 8 below and above, `thicket` in around.js), one every 26 m, 16 to 23 m wide, on the same list of places as before; what shows between crowns from over 100 m is shade (`floor1`). **Outcrops** (`outcrop`, picture 9, `bluff`) take places of the
  same list on rocky slopes. The sheet of tree pictures is ten wide now (twelve since round 27, but a place on it is still counted in tenths and `PIC_ACROSS` makes them twelfths; town-paint.js has the same number written out): whoever reads it divides by 10 (trees.js, around.js twice, `STAND_FRAG`'s k8, scenery.js `vHouse.z`).
- **Kiln Head** has woods, trees and close ground: `WILD` in `LAND_FRAG`, one more home in `Trees`. So has **Lantern Atoll** thorn and bent trees in thickets (`uReef`; none near its houses). (Every island without a town is WILD, but only one of them has a picture of its slopes, and without that there is no wood.)
- **Fields**: tracks to the farms along every third row or so (`worn9`), pastures with tufts and sheep in flocks (`flock`), drifts of buttercup and sorrel in the meadows (`drift1`).
- **Far rock** (over 1.9 m a pixel) is asked once more, 1,540 m across, where the look at 61 m is no longer made: buttresses and gullies.
- **Patterns on a slope** are as long as the slope is: laid from above, or from the side, a hill of 45 degrees drew them out to 1.41 times their length, down the hill. `fallsTo` (ROCK) and `falls` (LAND_FRAG) put 0.41 of the one way into the other. Seen nearly level, light and dark of the grass are weaker (`level1`), or they are streaks.
- **The edge smoother** (`smoothEdges`, shaders.js) drew grain out into brush strokes all over the picture, trees, rock and gravel alike: it smooths far along (`far8`) only where the four corners are of two kinds.

**Round 19.**
- **A film without a browser**: `node tools/landfilm.mjs shots/film.jpg '[{"sky":"noon","at":[36500,175,31600],"go":325,"heading":335,"pitch":-7,"climb":3,"fov":18.5}]' 5 250 560 260` draws frames a sixtieth of a second apart, follows every bit of the picture from one to the
  next and maps what is left over: shimmer, crawl, things that pop in. `fov` 18.5 at 260 high has points as fine as a phone's (1688 x 780). `SS=3` before it draws what a perfect camera would leave: compare with that, not with nought.
- **Trees and stands hand over** each at a distance of its own (`from1` in trees.js). All at one distance they were a wave that ran through every wood ahead of the jet.
- **Under trees** (`flat9` in `LAND_FRAG`) the painted crowns fade to a plain dark floor as far as real trees stand on it (650 to 1,000 m): seen along the ground they were brush strokes. Rock lies under moss there (`rocky`), or its facets are black specks.
- **Tufts** (`tuft`) never go under -0.50: 1 + 1.25 x tuft was under nought in the cracks of the photograph, black holes in the grass.
- **Burns**: a bed of stones only where it is steep and high (`hilly`); in the fields 2 m of dark water between rushes. White water is broken, and weaker from far off. Where a road crosses one there is a bridge: two low walls and the dark beyond them (painted; `span`).
- **Rock before its picture has come** is a small rough one worked out at the start (`roughRock` in around.js). The smooth grey slabs in some pictures were the first seconds of a page.
- **Hoarfell**: ridges blown bare (`blown`, by `spur`), blue hollows, wind crust from nearer than 6 m a point (`crust`). The seams between two ways of laying the rock are torn by the beds (`strata`) in the gorge and there: they ran down the walls as if ruled.

**Round 20.**
- **Trees are photographs** (`art/trees-4.webp`, 206 KB): fir, pine, oak, birch, a thorn bent by the wind, gorse, two stands and an outcrop from `tools/land/trees/`; what there was no photograph of (boulder, reeds, sheep, bramble, log) is grown and drawn in three dimensions by `tools/baketrees.c`, grey, and
  gets its colour from `tint`. `python3 tools/baketrees.py` lays them out (`--packed`: without growing them again) and leaves `shots/trees.png` to look at. No alpha channel: colours above, how much is there below, for a browser throws away the colour of what is clear. Every picture has one mean brightness (0.10, written as a square root);
  how light each kind is stands in `leafOf`, how wide in `wideOf` (`LEAVES` in around.js), for trees.js, around.js and its shadows alike (the towns have their own widths in scenery.js, `aHouse.w` 5 to 6). Pictures: 0 fir, 1 pine, 2 oak, 3 gorse / boulder, 4 birch (was an old fir), 5 thorn, 6 reeds / sheep, 7 bramble / log, 8 and 10 patches of wood (firs below, leaf trees above; round 26), 9 two outcrops;
  192 x 384 each (`SHEET`), 3.2 MB on the chip, 4.3 with its smaller copies, where the painted ones took 0.9. The painted ones (`treePictures`) are made only where the file cannot be had. **A changed picture needs a new name** (`SHEET`, `ART` in shell.js). `"painted":1` in sceneryview's first view shows the painted ones.
- **Stands** are as wide as the 26 m to the next, so a wood is a roof and not a row of domes. **Lone trees** are seldom oaks (a round crown is one that is known again: the oak has bites out of its rim, `bitten`); birches stand along the burns. Nothing stands within 9.5 m of a road (`trees.js`, and `onRoad` in `aroundPlan`).
- **Outcrops inland** (`src/crags.js`: `torsOn`, `buildTors`): ribs of two to four lumps of real rock where a hill's back is sharpest: Harrow 58, Stonewake 30, Kiln Head 18 (`TORS.most`), 7,900, 4,000 and 2,500 triangles, in the mesh of the fallen rocks (Harrow had none: one draw call more there, `Harrow rocks`, within 4 km of its square, not on "Smoothest").
  The towns' `STONY` material; over 14 m up it is dry, its blocks 31 m a tile, grass on its shelves (`inland` in `AROUND_STONE`). `CLEAR` keeps them from places where missions stand something: `node tools/torstest.node.mjs` says when a new target needs a line there. One tint a lump: a tint for each of red, green and blue made purple and green stones.
- **Dry walls** with gates along both sides of the coast road (`buildWalls`), in the same mesh, 3,400 triangles.
- **Pylons, poles and wires** (`wires` in life.js, kind 15 of the soft mesh): lattice pylons from the power house through the high fields to the airfield (`GRID`), wooden poles along the coast road. Two triangles a bar or a length of wire, turned to the eye, never thinner than a point of the picture but as much fainter. 3,400 triangles, no draw call.
- **Rooks** (`ROOKS` in life.js) sit in the fields and go up when somebody comes within 800 m.
- **The real page in one run**: `timeout 440 node tools/landreal.chrome.mjs 425 [film,places,field,duskfilm,ship]`: the first film, places, a landing, the film at dusk, the ship; a sheet a group, laid out as each ends. On a busy machine 80 s until it is ready and five seconds a picture; name the groups you want, `ship` alone.
- **Daylight in the shelters** (`farIn` in base-wear.js): what the sunlit forecourt throws in.

**Round 25** (looked at on the real page as sharp as his phone: `W=844 H=390 DPR=2 node tools/landreal.chrome.mjs 288 places` with `PLACES`; at a point a pixel, as before, everything is soft and nothing of this shows).
- **The airfield's country is the airfield's** (`mine1` in `AROUND_GROUND`, by `baseFar`): its heather, straw and scree lay over all of Harrow a second time: brown blots with a hard edge on the corn, black and white camouflage on every slope. `sceneryview` had `uAround` at 0, the page has 1: it is 1 there too now. Its relief map fades at the rim of its square.
- **Fields** (`field9`): a field is a field or it is hill, and frays between; under it the relief of bushes and rock is taken away (`lift`, `rocky`), or it is black cracks on the corn; a burn runs hidden there. Tracks are gravel in a green verge. Crops and the airfield's grass lose colour as the sun goes (under 0.24 of its height), more by night.
- **Gullies**: within 40 m of a burn on a slope the ground counts as hollow (`spur`, WORN_LEAN and `trees.js`, the same numbers), as it does beside it: else a ruled band down every gully.
- **Rock**: `whole` (ROCK) goes from 0.40 (slabs) to 1.45 (shattered) in places some 100 m wide; by a high sun the facets lean a quarter less. Broken alike all over it had no size.
- **Grass close to**: the drawn tussocks (`cover`) count less under half a metre a point, the photograph's dark spots are cut at -0.17: both were a pattern of black commas.
- **Trees** (`STAND_FRAG`): each picture drawn a little crooked by its own number, firs with a ragged foot, oaks and stands of leaf trees with an uneven crown, stands dark between the trunks; whoever stands in the shade has a dark round its foot (`vDark` under 0.24 in SHADE_VERT and UNDER: the shadow's own two triangles laid as a disc).
- **The shelter of the take-off film** (u 330) holds a tug, no aircraft: three metres from the lens the plain shape was folded paper. Strip lights: white tray, bright tubes.
- **Parked aircraft** had no length since they were first made (`long` was null in `base-yard-jets.js`; `tools/parkedjets.mjs` read the box wrongly): no shadow under any of them and the front half of each painted as its nose. Mended; `basecrewtest` holds it.
- **The town by night** (`dark1`, TOWN_LIGHT): roofs and walls dark, windows twice as bright.
- Cost: `woodland`, `drift1` and `woodShade` are asked only where they can be other than nought; that paid for all of it.

**Round 28 (mending).**
- **13,000 trees and bushes round the airfield, not 17,000** (`TREES.most`, `spare1` and `behind` in `aroundPlan`): beyond 850 m the low bushes and some saplings are left out, and behind a crest (for six eyes on the runway, on the way in, climbing out) half of the single trees too. Every patch of wood stays, and the dark
  on the ground under what is gone, so the hills look the same. No patch within 23 m of the coast road.
- **A cold start** (Fly pressed as the title comes up): the airfield popped up a tenth of a second into the first film, its people after one, its woods after two. `scenery.fieldSoon(ms)` makes them while the flight waits (`hold` in main.js: never more than three seconds after the shaders are ready, nor six in all; what the airfield wears is ordered in one more pass, once it is made). `node tools/coldfilm.chrome.mjs` says when each was there, `tools/fieldwaittest.node.mjs` times the wait, with an airfield that never comes or throws too.
- **The tug's shadow** and those of aircraft under a roof wait for the crew (`uCrewed`, base-crew-mesh.js).
- **Islands far off in the storm** have the rain before them that the sea and the sky beside them have (`rain1` in LAND_FRAG: the clouds' picture from 9 to 24 km): Hoarfell was a pale plate on the horizon.
- **The deck by night**: the two rows of lamps along the landing run are drawn to 7 km (carrier.js), not only within 1,100 m.

**Round 27.**
- **A wood has a rim.** Its patches (pictures 8 and 10) stand only where the wood goes on all round them; the last fifteen metres are single trees, saplings and bushes, further apart outward (`least`, `most`, `up1`, `deep1` in `aroundPlan`;
  picture 11, a loose strip with ground between its trees, for the grid of trees.js: `loose`). A closed patch at the edge is a cut-out against bright grass, whatever its foot is painted like. No patch within 20 m of the track.
- The patches themselves (`clump` in tools/bakestands.py) have a front that runs in and out, young trees and bushes along it. `python3 tools/baketrees.py --stands=art/trees-4.webp art/trees-5.webp` makes only those anew (seconds; the rest is taken from the old sheet).
- 17,000 trees and bushes at most round the airfield (12,800 before; 13,000 since round 28), a third fewer patches.
- **Runway paint** (`mark`, `scour`, `drag`, `gone` in base-ground.js): worn in fields, dragged along the runway, and what lies under it (tar, stains, tyre marks) shows through.
- **The shelters' floor** (WEAR_FLOOR): shadows of the chests, the drum and the tug written out by hand (`a2`, `b2`, `d2`, `e2`: move them with `chest` in base-yard.js and `STANDING`), the strip lights as soft streaks in the polish.
- **Roofs by quarters** (`roofOf` in town-plan.js, with dice of its own so that no house moves).

**Round 26.**
- **Woods from the air** (`grove` in trees.js; `patch9`, code 8, 10, 18, 20 in `aLook.x` in around.js; pictures by `tools/bakestands.py`, packed by `tools/baketrees.py`): a stand was one photograph of a wood's edge, upright, 26 m from the next: rows of clipped hedge on a dark floor. Now each is a **patch of thirty photographed trees in depth**
  (36 m of picture, seen from twenty degrees above, with gaps, a dead trunk, every tree a size and tint of its own), and its picture lies on a plane that **leans away from the eye**: from the ground before the patch to the tops at its back, so it covers the ground it stands on from any height. Where the hill falls away behind it, it stands upright instead (`down1`), or it is a
  caterpillar laid down the slope. A wood is closed now (`close1`: every place in a wood has its patch, only the rim has gaps), oaks are commoner in it.
- **The hills behind the airfield** are around.js's own (trees.js draws none there): 3,300 patches there, from about 120 to 190 m on, and the single trees among them (code + 30) only to 200 to 280 m. 11,900 instances (`TREES.most` 12,800; were some 9,900), but beyond 280 m only the patches are drawn. Patches throw no shadow of their own there; the ground under them is dark by the map.
- **The weave on the slopes** (12 m): `art/soil-2.webp` is the old photograph of turf without anything in it broader than a stride (`tools/bakesoil.py`); what is broader comes from the noise. Same number of looks. A new photograph for this picture must go through it.
- **Gentle ground is not strewn with splinters of rock** (`gentle9`, after `ROCK`): under about 35 degrees rock comes out as a back of stone some metres across, by `fine`, not by its own facets.
- **Gardens** (`TOWN_GROUND`): plots of 9.5 x 13 m: a mown lawn, rough grass, rows of vegetables, hedges and walls between; from under 3 m a point. **A road that ends among the fields** (`uRoadEnd`, Stonewake's two) turns to gravel and then to ruts over its last 170 m.
- **Bouldery shores** (`stones9`): pale and dry above the tide, dark where it is wet, brown weed below, every boulder lit on its sunny side.
- **Skerries and stacks** (`uBare`): the black of the tide reaches some 7 m, over it lichen, and white tops where gulls sit. Gull Rocks had been one dark shape cut out of the sea.
- **A wood without sun** gets up to 1.65 times the sky's light (`grove` in both `vAmb`), or it is a black hole in the hill; feet of the patches are 2 m in the ground, and across a steep slope a patch is narrower (`lat1`), or it is a slanted strip on the skyline.
- Cost (`pixelcost views=low,field`, before and after): low 19.55 looks and 2,030 sums a point, 19.48 and 2,035; field 20.46 and 2,083, 20.34 and 2,068.

## The ground close to (round 11)

`src/ground.js` makes one 256 x 256 texture (`uCover`, about 0.35 MB with its smaller copies, 0.1 to 0.3 s at the start on the busy build machine): r treetops, g tussocks, b rock, a bushes
and boulders. The land's shader reads it twice on gentle ground, the second time a step nearer the sun, which lights whatever stands up on one side; and twice on rock, once
along the face. Its smaller copies come out at each pattern's own average (0.419, 0.469, 0.505, 0.013: the numbers taken off in the shader), so it fades to flat colour and does not sparkle.
Edges (rock to grass, sand to grass, the rim of a wood) are moved by the same pattern, so they break up tuft by tuft. Rock's look-ups are made only on rock, the surf's only near the water,
the clouds' only from above them: a hillside takes 7 or 8 reads a pixel where it took 9 or 10, a gorge wall 12 as before.

The waterline is moved in and out by about eight metres along any gentle shore (`lean`), so the straight edges of the grid do not show.

(Round 15: the water's side of the shore is `src/shore.js`: `SEA_BED`, pale sand with weed and coral heads and the moving net of light on it, two reads and only on shallows near enough to see; and `SURF`.)

Surf: a white edge that breathes, and breakers that rise in about four metres of water and roll in, one every eleven seconds, each its own length along the shore. `src/crags.js`
(Round 23: **surf is measured in metres of sea, not of depth**. Over a flat shelf a hand's breadth of depth is thirty metres, and there it lay in white sheets with an edge cut out like a map's. `roll` counts the waves by the root of the depth; `g`, how fast that changes in a metre,
comes from the picture itself (`dFdx`, `goX3`), so `back` is metres behind a crest: a crest one to five metres thick, a dark face before it, a net of old foam behind that falls apart over 15 m, 35 in a gale. `here` cuts the waves into lengths. The noise in `roll` must stay weak (mid 1.7, fine 0.1): more of it and crests turn into coastlines again.)
puts fallen rocks at the foot of every sheer shore: one mesh an island (at most 6,800 triangles), one draw call, within 4 km of its square, not on "Smoothest".

## Life (round 11)

(Round 13: while `game.carrier.on`, boats, their wakes and gulls, and whales keep 560 m from it: `uShip`, `BERTH` in `src/life.js`; one whose way leads right through the ship is not drawn.)

`src/life.js`, `game.scenery.life`: ten fishing boats and a ferry between the two harbours, with wakes; gulls behind five of the boats and over four cliffs, which burst outward when a jet comes within
500 m; three whales 5 km off the start; smoke from the ferry and from the power house in each town (`STACK` in `src/town.js`), leaning with the wind; cars on the roads and the lighthouses' turning
beams once the lamps are on. Two draw calls and about 1,700 triangles in all; no JavaScript as they move (each corner knows whose it is, the vertex shader asks the clock); off on "Smoothest" and above 5,000 m.
Nothing of it can be hit. To add a boat, write a line in `MOVERS`; `moverAt(m, time)` says where one is; `node tools/scenerylifetest.node.mjs` checks that all of them stay on water.

## Hoarfell, the cold north (round 12)

`src/north.js` (shape, ice), `src/north-built.js` (what people built), `src/places.js` (names as one arrives). A country of its own at (60480, 9980), 10 km
square, 30.5 km from the middle of the nearest other island and 42 km from the start of a free flight: due west and north, across the world's seam
(the short way; the square itself, x 55440 to 65520, does not cross it). Snow mountains to 1,359 m, a fjord, a glacier, icebergs, drift ice, two settlements.

`game.scenery.north` (null with `?islands=0`):

- `sound`: the Long Sound's middle line, the same kind of list as `gorge` (`{ x, z, width, floor, heading }`, 102 points, with empty `arms`, `arches`, `falls`), from the open sea in
  the south-west to the foot of the glacier: 9.3 km, 540 to 660 m of water, 1,200 m at the head; no bend tighter than 1,750 m round. Its walls rise to 500 m and more.
- `mouth` (56845, 12977) and `head` (62630, 9020) are two of those points. Way in: north-east (`mouth.heading`). At the head an ice cliff 60 to 80 m high; climb out over the glacier.
- `glacier`: `{ x, z, width }` up the middle of the ice, 60 m at its cliff to 650 m at the snowfield 3.6 km on.
- `town` Candle Bay (58269, 12799), 6 m up, on the south shore just inside the mouth. `station` Farwatch (61337, 10333), 64 m up, on a shelf over the water near the head,
  opposite the glacier. `{ name, x, y, z, inland, heading, pads }`; both level for 230 (150) m each way along the shore.
- `station.pads`, `town.pads` (round 13): the level places where a fight's targets stand, `[{ what, x, y, z, r }]`: at Farwatch two for domes, a mast, generators, four guns, two launchers, tractors,
  sledges; at Candle Bay four guns, two launchers, a radar and two moorings for ships (`what: 'ship'`, y 0). Nothing of the scenery stands on them (tested) but two domes and the great mast at
  Farwatch: call `north.standIns(false)` when a fight puts its own there, and they and their lamp are gone; `standIns(true)`, or the end of the flight, brings them back.
  `heading`: a thing whose front is toward -z, given `rotation.y = heading`, looks out over the water.
- `ledges`: eleven level places above the Sound, mouth to head, 7 to 267 m up, for guns, radars and launchers: `{ x, y, z }`.
- `bergs`: `{ x, z, r, top }`. 14 stand outside the mouth with 146 m and more of water between them (the biggest some 360 by 550 m, none over 85 m high), 8 small ones in the Sound.
- **Open water for ships**: south and west of (55000, 15500), and all round the island beyond 6 km from its middle. Not in the field of ice outside the mouth.
- `heightAt` counts the icebergs; the jet is held off their walls and the Sound's as in the gorge (`keepOut`), and `between` in `src/scrape.js` counts the Sound as "between the walls" (ground warning, head-on crashes).

How it is built. Nobody starts near it, so nothing of it is made before the title shows. Its grid (241 x 241, 42 m) fills three rows a frame behind the title (about 80 frames); a
question about a height before that is worked out for that point alone (`isl.one`). Within 36 km of its middle its shadows and meshes are made one small piece a frame; all at once
only if a flight begins there. The warm-up behind the title builds its two shaders from one speck of each kind. A new sky asks for its shadows again, at once only if it can be seen.

| What it costs, noon | Draw calls | Triangles |
| --- | --- | --- |
| Further than 10.5 km (nothing beyond 36) | 1 | 8,000, from 17 km on 2,000 |
| In the Sound, everything in the picture, "Best looking" (mean of 88 views; the gorge in the same count: 17.5 and 67,000) | 16 | 43,000 |
| The same on "Smoothest" (the gorge: 15.5 and 29,000) | 16 | 21,000 |
| of that: icebergs and the ice front; drift ice; the settlements | 3 | 4,300; 920; 1,920 |

A pixel of open snow takes 8 texture reads, of rock 12 (as the gorge's), of a broken ice face 14 (two for its flutes and cracks), of drift ice 5 (over the sea's own 5 to 8). One new texture, 256 x 256 in two channels (0.17 MB): the ice plates.
In the land's shader `NORTH` is the snow, `aIce` how much of a spot is ice. Snow lies where the ground is not too steep; its brightness (`white`) is set so that noon stays below white. `world.chill(k)` darkens
the water, from 17 km out to 9. To move an iceberg or add one, change a line of `BERGS`; `driftAt` says where the plates lie. `node tools/scenerynorthtest.node.mjs` checks all of it (23 checks).

**What the ground is made of** (round 37, `src/north-ground.js`: words of the land's shader, `NORTH_PARS`, `NORTH_BEDS`, `NORTH_GROUND`): stone in one piece, its beds folded and faulted (`bed9`) and seen only where `solid9` is low; water that
runs down out of a joint, black or frozen (`seep9`, `fall9`); chimneys and gullies out of one look (`down9`); hoar to windward. Snow lies by the ground's lean, moved by the gullies; what decides its edge may not jump from one triangle to the next,
or it is cut with a ruler (`vHeath` is asked at the mesh's corners for that). The wind lies along (0.80, 0.60) everywhere: ridges, snakes of drifting snow, banners. In the shelter of the Sound ice has grown out from the shore (`fast9`, `sound9`).
Candle Bay's streets, yards and pools of lamplight are drawn there too, by the same numbers as `buildNorth` and `northLamps` (rows of 38 m from 34 m inland, `townBend`): move one, move the other. `uCandle` 0: its lamps are out.
`src/north-air.js`: snow off the sharpest crests and the smoke of the stoves, one draw of some forty cards; none under a grey sky (in "White Silence" smoke means a listening post). An overcast's snow closes the air in 0.30 as much as it did, but for a
mission whose `light` says `overcast: { snows: 1 }`. The hidden harbour is left out while the mountains hide it (`walled` in `scenery.js`). `node tools/northeye.chrome.mjs <folder>`: thirty looks in the lights of the ten missions, with draws and triangles.

**Near the ground** (round 38): snow does not end like torn paper but thins out over the stone (`thin9`, `hold9`: how well the ground holds it there; under 2 m to a point of the picture). Crusts broken off by the wind lie in fields (`much9`) with calm snow between them; nothing finer than five metres
may be drawn out down the wind from close by, or the snow is combed. **Boulders** (`BOULDERS` in `land-worn.js`: `boulder`, `boulderShade`) have no triangles: the glance is followed back over cells of 11 m, one throw of the dice each, and only `chance9` (the foot of a wall, a shore) asks at all; gone where a point
covers 0.95 m. Their shadows are measured on the slope they lie on. What is finer than a point flashes in flight: soften it with `metres` (`tools/lowflicker.mjs` films it).

**Candle Bay and Thole** (round 38, `src/north-built.js`): the wharf is made a length at a time (`wharf`), sheds with their slips stand beside it; `BAY_HOUSES` says where every house stands, how big, with what barn or firewood (never on `TOWN_PADS`: tested; `north-air.js` asks it which stoves smoke). Thole's farms are one list. Roof 4
(`hall` in `town-near.js`) is snow 0.42 m deep. `shadowOf(..., 8.75)` is a shadow on snow, blue. A path whose colour is a cold one (more blue than red) is a way in the snow: drifts lie across it. `B.marks`: where each of the three places ends in the list of triangles; `seeNorth` draws only those in sight.
`northSteps` has five goes: `scenery.js` asks for each (a yield more, and Farwatch was not built). **Bergs**: faces share half their light with their neighbours (`corner` in `bergMesh`); runnels, hollows and old blue bands are drawn where `uWornK` is 0.

**Far parts joined** (round 13, `joinFar`): all parts of the coarsest grade are one mesh and one draw call; its list of triangles is written again when a part joins or leaves (once in several seconds). Looking in
at the fjord's mouth took 31 draw calls and takes 16, with the same triangles and, pixel for pixel, the same picture.

**Parts by distance** (`splitUp`, `showParts` in `src/scenery.js`): the gorge and the north are drawn in 25 parts, each kept in three grades: every point of the grid within 2,300 m (gorge) or 1,700 m (north), every other to 5,000 m, every third beyond; on "Smoothest" 260 m and 1,500 m, so that the rock beside the wing is the rock that is solid. A curtain of 140 m hangs from
each part's edges, so no gap shows where the grades meet. The gorge's parts are now built as somebody comes near and not at the start.

**Names**: an island's name, or the Long Sound's, comes up for four seconds as one gets there, once a flight. On the big map in free flight Hoarfell and Cleftmoor are named on the rim with their distance (nautical miles).

## Cleftmoor and its gorge (round 10)

`src/gorge.js`. An island of its own at (51500, 46000), about 7.5 km across, 27 km from the start: tableland 270 to 490 m high, cut from sea to sea by a
winding gorge (the Cleft), with a side arm that ends under a 319 m waterfall, another that runs out to the south coast, two arches, ledges with trees,
mist on the water.

- `game.scenery.gorge` is a list of 91 points down the middle, west to east, about 90 m apart: `{ x, z, width, floor, heading }`: `width` the metres of water
  (216 to 344), `floor` the height of the ground there (0, water), `heading` the way the line runs (radians, 0 along +X, as for the runway). No bend is tighter than 1,000 m round.
  It also has `.arms` (`{ name, open, line }`, the same kind of list; `open` false is the dead end), `.arches` (`{ x, z, top, under, gap, heading }`:
  the clear height under the middle, the width of the water, the way through) and `.falls` (`{ x, z, top }`). It is null with `?islands=0`.
- The ground is in the grid of heights like any other, so `heightAt`, `landBetween` and the shadows know it. **The arches are not in them**: `archAt(x, y, z, room)`
  in `src/gorge.js` (the island's own metres) says whether a point is in one. Since round 11 the fight knows them: `heightAt(x, z, y)`, with a height, gives the arch's top for a point inside one, so missiles, rounds,
  the beam, bombs and falling wrecks stop there; `landBetween` counts them; and `archNear(x, z)` says how high one within 700 m stands, so that enemy jets climb over.
- The jet: `flight.walls` (one line in `src/flight.js`, before it looks at the ground) calls `keepOut`, which holds the jet off a sheer wall sideways and turns its
  nose along the rock. Without it flight.js lifts a jet up a cliff to its top in one frame. A touch is told as the fight's own `skim` (sound, shake), at most twice a second. A slope gentler than about 35 degrees is still flight.js's.
- Its grid is finer than the others' (35 m). Within 9.5 km it is drawn in parts, only those in the picture, the far ones coarser ("Parts by distance" above); further off as one coarse mesh.
- Check: `node tools/scenerygorgetest.node.mjs` (flies 135 times into the walls, under both arches, and straight at them).

| What Cleftmoor costs at noon on "Best looking" | Draw calls | Triangles |
| --- | --- | --- |
| Inside, all that is in the picture, mean of 80 views (round 11's numbers after the stroke) | 17.5 / 13.9 | 67,000 / 72,800 |
| The same on "Smoothest", the parts beside the jet in full | 15.5 / 12.9 | 29,300 / 27,800 |
| Its trees, near the ledges and the top (as on the other islands) | 2 | 19,300 at most |
| From further than 9.5 km (the falls and mist from 16 km) | 1 to 3 | 4,232 to 8,800 |

Its rock takes twelve texture reads a pixel, a layer of mist three; there are two layers of it. Its heights add about a quarter of a second to the start on the build machine (0.5 to 0.6 s for all the islands, 0.32 to 0.34 before), its shadows 20 to 60 ms to each new sky. A sky seen before now
only changes the light on the meshes instead of building them again.

## The storm (round 9)

`setSky('storm')`, or the player's choice of sky. The preset is in `src/sky.js`, the towers in `src/sky-clouds.js` (kind
'storm'), and the rain, curtains, lightning and gusts in `src/storm.js`, which sleeps under every other sky.

- `game.scenery.rain`: how hard it is raining on the jet now, 0 to 1 (0 above the clouds it falls from).
- `game.scenery.gust`: `{ k, x, z }`, the wind's gusts: `k` 0 to 1, and the way it pushes (a unit vector). The same object
  all the time, so keep it and read it; `k` is 0 under every other sky. Nothing uses it yet.
- News `'lightning'` `{ distance, delay, x, y, z, bolt }` as a stroke lights the clouds (2 to 10 km off, 4.5 to 11.5 s apart;
  `delay` is the seconds until its thunder, distance / 340), and `'thunder'` `{ distance }` when that arrives. The scenery plays
  `thunderNear` (under 4 km) or `thunderFar` itself then, and calls `game.sound.setMood('storm')` while someone is flying under
  the storm, `setMood(null)` when they are not.
- A stroke is two pulses in half a second and never more often than every 4.5 s; its brightness follows the "Shake and
  darkening" setting (`game.rig.feel`), down to under half.
- Its light (round 26): 6.2 at the stroke, half of that a kilometre off, 0.13 for the rest of the bank, and half of what the open sea had: at 9 and 0.3 the whole picture went pale and one did not see where it had struck.
- The bolt (`_draw`, round 26): 40 pieces of stem that wander at every scale and up to 64 of branches, thin as hairs, that fork again and give out in the air; thinner than a point it is dimmer, not narrower (`BOLT_VERT`).
  `strikeOn` (the Nightwharf) keeps its own shape.
- **The gap** (round 27; `gap` in `sky.js`, `gapAt` in `atmosphere.js`): the storm was one flat grey. Its air is dark now, but for one long bright gap low down toward where the sun stands, torn along its
  top, and a small one far round from it. It is laid into the sky's own table, so the haze, the sea, the clouds' far ends and wet metal all have it and a frame pays nothing. The lowest third of a
  degree of the table is what haze is painted with: it has only `haze` of the gap's light, or hills and scud before the dark sky are white paper, and the sea is pale to one's feet.
- **From above its deck** (round 28): the storm's fights (Nightwharf, Old Seven) are at 2,200 to 2,700 m, over the deck and among the towers, and nobody had looked there. A cloud's haze is the sky's colour behind it, so the
  gap's light lay across every tower as a ruled bright band; over the deck the haze goes over slowly from the horizon's to that of the sky above the gap (end of the clouds' march in `shaders.js`), and the towers stand dark
  before the light. The sea in the deck's holes is darker (`main` of the background). Its glow is that of an overcast (`bloom`, `from` in `grade.js`) and enemies' paint gives back a third more (`others`).
  Look there first after any change to the storm: `DPR=2 W=844 H=390 /home/claude/run/shot.sh 290 node tools/killreal.chrome.mjs fight4` (two pictures over the deck, two under it); `turnin`, `turnout`: one sky turning into the next.
- **A stroke lights one cloud** (round 27): its light falls off by the square of what it did, shows the lumps, and reaches the sea, the land and the jet by nearness (`reach` in `storm.js`, 0.32 in `moment.js`).
- **Rain's curtains** reach down to the sea and are narrower: shafts with a side to them. (Round 28: a storm's own hang a little askew, spread toward the foot, end softly at their sides (`x2`) and unevenly at the foot, and have the haze's colour, not the gap's: with the gap's they were a pale sheet with a ruled foot on the sea, at a quarter of it black blocks. `killreal shafts` shows three places.) Plain before a dark horizon; straight before the gap you see little of them.
- **On the canopy** (round 27) a bead sits and grows for the first half of its life, then runs back over the glass; its light is the sky's behind it (`vLit`).
- **From the seat** (`GLASS` in `src/storm.js`, round 26): a hundred beads that the air drives up the canopy and draws out into threads, toward the edges of the picture, none on the coaming; gone when he looks aside or down (`fromSeat`). Paid for with a hundred streaks.
- Cost while it is on: 700 streaks, 26 drops on the lens (none in the middle of the picture), 14 curtains, a bolt: three
  draw calls and 1,572 triangles at most. Its sea takes about seven texture reads a pixel.
- **Its sea** is the same `ocean()` with a gale's numbers (see "The sea"), when a preset's `sea` has a second number above 0.
- The deck's underside hangs in lumps: `ragged` in the preset's `cloud` block (a share of 5,000 m), read by `cloudAt` too. Under 0 it is the other way round: a heap is filled in at its foot (noon, -0.45), so it sits on one flat base.
- A free flight starts in open air: no tower stands within 2.7 km of its first 6 km (check it if the towers' noise is changed).

## Towns (round 16: made anew)

`game.scenery.towns` is `[{ name, island, x, z, y, inland }]`: Harrow Quay (34149, 30523) and Stonewake Harbour (23411, 12886); x, z the middle of the waterfront, `inland` the way inland
(radians). Scenery only: nothing can be hit. The ground under each is levelled at 6 m at the start; nothing stands more than 47 m above what is under it (`tools/scenerytowntest.node.mjs`).

| | Draw calls | Triangles |
| --- | --- | --- |
| A town within 1,900 m (`FAR`; "Smoothest" 900) | 1 | 40,900 (Harrow Quay), 37,500 (Stonewake Harbour) |
| A town further off, to 24 km | 1 | 9,350, 7,350 |
| A village within 13 km and in the picture | 1 | 1,100 to 1,600 |
| Boats, ships, birds, mills, cars, people, flags (one draw), wakes, smoke, lamps of cars and their light on the road, beams (one draw) | 2 | 8,800 |
| Every lamp with its gleam on the water, and the glow over each place | 1 | points |
| Trees, within reach of Harrow or Stonewake and below 2,600 m | 1 | 14,900 ("Smoothest" 8,900) |

- **The harbour** (round 17): `QUAY` has crane yards at both ends (front at v -98) and between them the old fishing harbour, a basin that reaches in to v -50; ask `frontAt(u)` where the edge is, and `PIERS` where the piers are. `dredge(isl, t)`, called right
  after the town's ground is levelled, digs the harbour 15 m deep: no beach before the quay, no surf behind the breakwater. **Nothing solid may reach further down than -0.7 m**: the sea is drawn behind what is built, so whatever is below it is seen through it.
  A quay's top has a glow of -10 less the way the shore runs, its walls -30, the side of a breakwater -50: all painted in `TOWN_WEAR`. By day a town takes 72 in 100 of the sun (`townSun` in town-paint.js): a high sun full on it bleached it in the real page.
- `src/town-villages.js`: **a few houses, a jetty and lamps on the islands that have no harbour** (`VILLAGES`: a place, a number, how many houses). `planVillage` finds the way to the water, level spots for the houses and the nearest shore for the jetty from the
  island's own heights. One mesh each, made when somebody comes within 15 km, shaded together with the rocks (`crags` in scenery.js).
- Candle Bay on Hoarfell (`src/north-built.js`) is made of the same shapes since round 17: `b.own` is its `aHouse`, roof 4 is snow. By each lighthouse stand its keepers' houses and a platform of stone (`light: true` in `VILLAGES`).
- `src/town.js`: where the towns are, the quay with piers, cranes and tanks (`buildQuay`), the roads, `COUNTRY_GLSL` (the rules for where fields and woods are; `src/trees.js` plants by them) and `TOWN_WEAR` (what time has done to the quays and to
  anything built that has no list of its own; the quay's road, bays and rails are painted there).
- `src/town-plan.js`: **where everything stands** (laid out anew in round 18). `LAID` is the street plan by hand, a few corners a street, made smooth by `curve` and bent as a whole from the town's number; Stonewake is its mirror image (`mirror` in `TOWNS`), so whatever is
  placed by hand goes through `mirror(t, u)`. Every street has a sort, and `SORTS` says what is built along it: f the front (three and four floors, gables, shops), m the high street, o the crooked middle round the church, r rows all alike (their shared walls
  are left out: `shut`; from afar a row is one long house: `far`), v houses in gardens with hedges, e the last ones among the fields. `large()` sets down the town hall, the school with its playing field (`FIELD`, mown in town-paint.js), flats, a joinery and a chapel
  before any house (`bigOne` in town-near.js shapes them). A grid of 1.25 m squares keeps count of what is taken. `drivesOf` are the streets cars use. u metres along the shore, v inland. Plain sums, no graphics.
- **The harbour at work** (round 18): `BERTH` is where the container ship lies; the cranes over her (`gantry`, `atWork` in town-near.js: girders are paint, kind 19) carry boxes ashore in the vertex shader (kind 18, a round of 78 s, nothing on the processor). The quay is
  painted as laid in pieces (`lie1` in `TOWN_WEAR`).
- **Night** (round 18): `LAMPLIGHT` is what a street lamp throws; shops light the pavement (last job of `mapJobs`); a wall with kind 5 or 6 (render, stone) has lamps at its foot: the church and the town hall; stairs of the flats burn all night.
- **Round 19**: the market stands in the square (`P.stalls`, sixteen stalls or so; the cars keep the other side), and people stand about (`peopleOf` in town-plan.js, `person` in town-near.js: fifteen faces each) on the high
  street, along the front, at the stalls and, in bright jackets, at the ships; those that walk are life.js's. Trailers in the widest gap of the quay (`TRAILER`). The wide floor there has an old line in setts, painted bays, oil, arcs of tyres
  (`q1.y > -9.6` and `seenT < 1.6` in `TOWN_WEAR`). `blob` leaves out the eight faces a heap lies on (`HEAP`) and has the normals of its true shape. From far, roofs keep their colour and streets are paler (`off1` in town-paint.js).
- **Lamps near by** (round 19): from 2.6 km in, a lamp without a flash is strong or nearly spent and has a faint glow of damp air, as wide as it is strong (`air1`, `vSoft.y` in town-lamps.js). A gleam on the water is now as far off as its lamp's foot, so quays and boats hide it.
- **Ships' lines** (round 19, life.js): `hull` gives back how wide she is at each x; `walls` builds a deckhouse that follows such a line. Do not set a plain box as wide as the hull on her: it came through her side.
- **Paths** (round 18): `track(T, points, half, ground, colour)` lays a strip over the ground, `wander` finds its way; kind 17 has no edge (`townThin`, the one line in scenery.js that multiplies `alpha`). In the villages from door to door and down to the slipway, from the farms to
  the nearest street, and in the snow at Farwatch.
- **Farwatch** (`src/north-built.js`, round 18): huts on legs, shed, crawlers, sledges, tanks, landing place; `lathe` (town-near.js) turns round things with a smooth shade. What stands on `STATION_PADS` comes after `standFrom`, nothing else may touch those circles (`scenerynorthtest`).
- **The map** (`mapJobs`, `shadowJobs`; 528 x 368, four bytes, 1 MB with its smaller copies, one a town): r how much sun and g how much sky reach the ground past the houses, b how far the nearest street is (metres: -6 to 10), a the light of the
  street lamps. The ground's shader paints streets, kerbs, pavements, yards and shadows from it (`TOWN_GROUND`), the houses darken at the foot by it. r and g are worked out again when the sun moves (`TownMesh.moved`), 24 things a frame.
- `src/town-near.js`: **the shapes**. `townShapes(builder, town)` gives `hall()` (walls and a ridged roof), `box`, `blob`, `face`; every corner has a fourth list, `aHouse` (metres along a face, metres up it or down a roof, a number for the
  kind, the kind plus this house's own fraction): the kinds are listed at the top. `townJobs` is the work in pieces, near or far; `townCasts` what throws shadows. Add a building in `waterfront`, a kind of clutter in `clutter`.
- `src/town-paint.js`: **the paint**, inside the land's shader where it draws what is built (no programme of its own): slate, tiles, stone slabs and tin; render, field stone, brick, boards; windows by the bay and the floor with frames, curtains, a door,
  shops; cars, hulls, nets, containers, glass that mirrors the sky. Round `vHouse.w` and `.z` (`hs`, `hz`) before throwing dice with them, or every pixel falls differently. A tree in a town is one of around.js's pictures, turned by the vertex shader.
  Kind 8 is the shadow of a house in the fields, outside the map: its walls laid along the ground, away from the sun, by the vertex shader (`shadowOf`). Windows: `litShare` of a house's are lit, each goes on or off by itself every three and a half minutes; from beyond 2.2 m a pixel a whole wall has one strength (`litFar`: most next to nothing, a few bright).
  Keep them weak: lit walls that are all the same cream are what gave the night away.
- `src/town-mesh.js`: `TownMesh` puts it on the chip. Nothing at the start: plan, far mesh and map a piece a frame on the title screen, the near mesh when somebody comes within 9 km (about 65 pieces, one a frame).
  `game.scenery.finishTowns()` does all of it at once (pictures, tests).
- `src/town-lamps.js`: **lamps from afar**. Every lamp has a rank; the further off, the fewer are drawn (`share`), the more unequal, the yellower, and they twinkle. A lamp's third number under nought means a gleam on the water (its height), -500 the
  glow over a whole place. `gleams()` makes a gleam for every lamp within 55 m of water. The shaders themselves are `LAMP_VERT`, `LAMP_FRAG` in scenery.js (the airfield's lamps are in the same draw).
- `src/life.js`: whoever moves. Beside the fishing boats and the ferry: a container ship past Harrow, tankers at anchor off both harbours, five wind mills behind Harrow Quay (`MILLS`), cars by day on the roads, forty people a town (kind 6: there and back between two places, seen within 1.1 km), flags (kind 7), the light of cars' lamps on the road (kind 14), and smoke from twelve stoves a town, whose places are written in once the town is planned (`stoves`). A shape's `high` is where its side ends: below it
  SOLID_FRAG paints red lead, a white line, plates, weed and rust; `vSort` 2 is containers, each its own colour.
- Roads are up to 14 straight lengths an island (`TOWNS[].roads`, and `lanes`, which have no traffic).
- The trees of the woods cost no JavaScript as the jet moves: an instance is a place in a grid pushed out ahead of the camera, and its vertex shader asks a small
  texture of the island's heights where the ground is. That texture is made again after a change of sky (3 to 8 ms here, one island a frame).

## The hidden harbour under Cleftmoor (round 21)

`src/harbour.js`, `game.scenery.harbour` `{ x, z, deckAt(x, z), power(on) }`: where missions 13 and 14 end. One mesh (13,300 triangles; from 3.4 km on without its thinnest struts, which stand at the end of the list) in the towns' material with a village's manners, made within 15 km and drawn within 13; 30 weak lamps in the lamps' own draw.
Laid out in metres from (57000, 45600), u east, v south: **the numbers of `src/mission-raid.js`**, and `tools/harbourtest.node.mjs` holds the two together (hulls clear of their docks, ground under every gun and lamp, the flying boat's way free). Move one, move the other.

- `DOCKS`: a building dock 54 m wide round each hull, walls 6.2 m high, `goliath` astride it (girder 72 to 80 m over the sea, 28 m clear of the hull: one can fly under it), two `luffer`s, scaffolds, what lies about. `DECKS` is every flat top (oriented rectangles): the mesh is built from it and `heightAt` adds it, so what a mission stands there stands on it. `MOLE` is the line of the breakwater.
- The docks' lamps throw pools of light: brightness from corner to corner of a finer deck (a glow between 0 and 2, kind 1; the other kinds do not take it).
- `power(false)` puts out its lamps, those pools and the lit doors of the plate shop (mission 14 calls it as the power house falls); `power(true)` gives them back.
- `strut`, `lattice`, `goliath`, `luffer`, `shed` are plain functions of a `townShapes` kit: use them for any other port.

## The old line on Harrow (round 22)

`src/viaduct.js`: a stone viaduct of nineteen arches (47 m over the sea, an arc of 588 m radius, 400 m long) across the mouth of the cove north-east of the airfield (39230, 28570), and the bed of a dead railway along the hillside from both its ends. One mesh in the towns' material with a village's manners: 3,730 triangles, 3,310 from 2.2 km on (without rails and paths), drawn within 10.5 km.

- Solid (round 23) for missiles, rounds and wrecks: `stoneTop(x, z, y)`, asked by `scenery.heightAt` when it is given a height, says TOP + 1.3 for a point inside deck, spandrel or pier (three metres more to either side, for a missile goes 15 m a frame) and 0 under an open arch: one may shoot through them. It does not block a lock. No tree stands in the line's bed or through the deck (`CLEAR_LINE`, asked by trees.js: the bed keeps to 47 m up along the hill).
- He himself never flies through it: `rise(x, z)` is taken into `flight.ground` (only there: `heightAt(x, z)` without a height knows nothing of it), so that he is lifted on a slope of 0.18 and passes 13 m over the parapet at his lowest. `tools/viaducttest.node.mjs` holds that, the triangles, and that the ends meet the hillside.
- Walls are the glow of -30 (the quay wall's courses in `TOWN_WEAR`), the piers throw `shadowOf`; the deck a length to each bay. Three red lamps on its broad piers (`viaductLamps`).

## Fields, hedges, walls and the woods' shadows (round 21)

- **The woods throw shadows** (`UNDER` in `src/trees.js`): the same instances drawn a second time, first, each picture laid down along the ground away from the sun, every corner on `ground()`, held 1.5 m and more nearer the eye because the mesh is coarser than the heights. It multiplies what is there and writes no depth. One draw call, two triangles a tree, one look a point; not on "Smoothest", not above 1,500 m, not when the governor wants two steps back.
- **Fields** (LAND_FRAG, `f9`, `swath`, `till`): everything a tractor does goes in straight lines (the town's own frame bent only by the broadest noise), 24 m apart, turned a little in each field; swaths, furrows, drill rows; the blotches are for pastures only. Before, tramlines bent with the hedges and corn was crumpled paper.
- **Hedges and dry walls lie along their field's edge** (`run`, `wall`, `s1` in trees.js): a length of `step2` each, no wider than thick when looked along. Over 22 m above the sea it is walls (19 to 25 in LAND_FRAG, `up1`: change both), below it hedges. Bales where the corn is cut (`straw`, crop k < 0.15). Nothing stands alone in the middle of a field, and the woods keep out of them (`tilled`; the painted wood goes by `farmland` alone).
- **Each field has a shade of its own** (`k * 23.7`). **Coast roads** (`tar` in LAND_FRAG): lengths of 37 m each with an age, wheel tracks, a broken line and two edges half worn away; from under 2.5 m a point only.
- **Boulders reach less far inland than sand** (`low`, mixed by `beach`): a level point had been a grey desert 300 m wide.
- **Power lines**: `GRIDS` in `src/life.js`, one on Harrow, one on Stonewake from the harbour to the station on top (1,200 triangles).
- Cost of the shadows in a wood (34900, 29300, 60 m up): 0.29 looks and 9 sums a point of the picture; but the trees' vertex shader runs twice, 14,900 to 18,500 triangles more. If a phone minds, turn off `under` first.
- Tussocks are cut round on top in the fragment shader and rocks lose their picture's corners: smaller copies of a picture fill its whole square.

## The airfield on Harrow

`game.scenery.base` is `{ x, y, z, height, heading, island, length, parts }`: the middle of the runway, at
(38000, 31280), 27 m up (`y` and `height` are the same), on Harrow's south-east shore, 14.3 km from the start.
`heading` is the way the runway lies (radians, 0 along +X; the sea end is the other way), `length` 1,000 m. It is
null with `?islands=0`.

- `base.parts` is `[{ kind, x, y, z, h, r }]` in world metres: `y` is the height of the middle of the thing above
  the sea, `h` how tall it is, `r` about how far it reaches. Kinds: 1 `runway`, 3 `hangar`, 1 `tower`, 1 `radar`,
  3 `tank` (fuel), 4 `hut`. Nothing is taller than 27 m, and the jet is held 40 m above the ground, so it cannot
  fly into them. They are scenery only: nothing can be hit or destroyed yet.
- The ground is levelled under it when the game starts (`levelPad` in `src/island-shape.js`), before anything is
  shaded or drawn, so `heightAt` gives 27 m all over the pad and the hill behind is cut back to a rock face.
- The paving (runway, taxiway, apron, their paint) is not geometry: Harrow's own land shader paints it onto the
  level ground from the numbers in `src/base.js` (`FIELD`), so it cannot flicker against the ground and fades
  properly with distance. The buildings and the lighthouses are one mesh (`built`, about 800 triangles) drawn with
  the land's shader, so haze, cloud and every sky treat them as land. Every lamp is one set of points (`lamps`,
  176): white down both sides of the runway, green at the sea end, red at the far end, flashing approach
  lights toward the sea, blue along the taxiway, red on the tower, dome and tanks. Two draw calls in all.
- `game.scenery.lighthouses` is `[{ island, x, y, z }]`: one on a headland of Harrow, Stonewake, Lantern Atoll and
  Kiln Head, each with a slow flash that shows from far off at night. `game.scenery.lamps` is how many lamps there are.
- To add a building: a line in `PLAN`, a plain shape in `buildField` (`src/base.js`), a full one in `src/base-near.js` or `base-yard.js`; lamps in `fieldLamps`.

**Close to** (round 13). The player lands here and is filmed from the runway's edge at a man's height, so within 2,600 m (1,400 on "Smoothest") the plain shapes give way to:

- **What stands** (`src/base-near.js`, details in `src/base-yard.js`, solids and colours in `src/base-yard-kit.js`): one mesh, one draw call, about 39,000 triangles. Sheds with trusses, strip lights, benches
  and jacks inside, tower with a room one sees into, dome, tanks, huts, a fire station (95, -168), four shelters across the runway (u 86, 208, 330, 452, v 98; the first two shut), fence, gate and guard hut
  (-341, -174). `renderOrder` 0.5, because its netting and clear glass (`CLEAR`) are blended over what is behind; clear glass must be made after what is in the room. Only codes -3 to -4 sway in the wind.
- **What gathers round it** (round 17, `round`, `betweenSheds` in `src/base-yard.js`): each shelter has a path, a hut with a generator and its cables, bins, boards, a lamp on a post, a point for fires and something of its own; between the sheds paths, bins, gas bottles, a skip, reels, a bench. The budget is full (39,900 of 40,000): what comes in must take something out.
- **The windsocks** (`WEAR_SOCK` in `src/base-wear.js`, `GALE` in `src/base-crew-mesh.js`, set by the sky in `stepGround`): out straight in a storm, half down on most days, hanging in a mist, swinging about their masts.
- **Who and what moves** (`src/base-crew.js`, numbers only; `src/base-crew-mesh.js` draws it; vehicles in `src/base-yard-rides.js`): 30 people with ten joints each, 18 vehicles (three drive round the apron), 10 parked
  aircraft and one that taxies (with lamps; no chocks), two leaves of shed 1's door that slide (`DOOR`), the tower's radar, two flocks of birds (`FLOCKS`: fourteen by the sea end, eleven beside the taxiway at u 168, up as the film's aircraft rolls by). Five draw calls: people and vehicles (34,000 to 51,000 triangles; from over 1,000 m only
  the vehicles), two kinds of aircraft (2,500 each, drawn as often as they stand there), soft shadows, vapour (`VENTS`, not on "Smoothest"). Everything hangs on rows of a table (`T`, 512 rows of 12 numbers, a float texture, 24 KB sent a frame), so moving a thing is `stand(T, row, u, y, v, turn)`. People and places are the lists at the top
  (`PEOPLE`, `WALKING`, `STANDING`, `DRIVING`, `PARKED`); how somebody holds himself is a line in `POSES`. Their heads follow the player's aircraft within 420 m.
- **The vehicles** (round 18, `src/base-ride-look.js`): a body is a row of cross-sections drawn over with a smooth skin (`loft`; `KINDS[x].rows`: [x, foot, belt, top, half width at the belt, at the roof, how round]); windows, door lines, handles, lamps, grille, plate, shutters, stripes,
  wheels and dirt are painted on by the shader in the vehicle's own metres (`WEAR_RIDE`), from the SAME table `KINDS`, so a window is moved in one place. Codes: -0.10 plain paint (tanks and carts: riveted sheets, grease), -0.11 to -0.16 van, pickup, bus, fire engine, lorry's cab, tug, -0.17 a wheel (its colour says where on the
  wheel one is); 0.005 more with somebody driving. Through the glass one sees seats, a wheel, a driver and out again on the far side (`cabinSeen`: no geometry); wheel arches are real holes (`discard`), and the far flank seen through one is dark. Those that drive (`ROLLS`) have a row of the table for each wheel: they roll as
  far as it goes and steer (`spinWheels`). Paint and number of each that stands: the last two entries in `STANDING`, colours in `PAINTS` (base-yard-rides.js). A new kind: a line in `KINDS`, its name in `names` and `KIND`, a few lines in `RIDES`. All vehicles together 24,500 triangles (26,100 before).
- **How they move** (round 18): heads and bodies go after the aircraft no faster than a man turns (`place`: `w.tw`, `w.th`); before, everybody spun about in one frame as it passed behind him. The flocks (`flock`) take fright, stay up 14 s, fly 15 to 25 m/s and look the way they go; before, 137 m/s. Cloth has folds (`WEAR_CLOTH`),
  faces and hands are 0.001 and have none.
- **People's shapes** (`src/base-crew-folk.js`): skins drawn over tables of outlines, with creases and painted-in shade. Each man is made in three finenesses: 5,500 triangles for those named in `NEAR_LENS` (within 24 m, three at
  most at once), about 1,000 to 95 m, about 280 beyond; a long lens counts as standing nearer. `pick(eye)` chooses, `gather` writes the list of corners again only when somebody changes. To have a man near a new camera made fine,
  add his number to `NEAR_LENS`. The marshaller, the crew chief and two others answer to the player's roll (`seen` in `POSES`).
- **The parked aircraft** (round 16) are the game's own shapes folded down to 2,100 triangles: `node tools/parkedjets.mjs` writes `src/base-yard-jets.js` (210 KB; normals are worked out when it is read); run it again if one of them changes much. `sf26` stands
  there seven times (one shape drawn often); `pa60`, `nf12`, `qm88`, `lb09` once each, all in ONE mesh (`jets.others`: its corners carry their own rows), so any number of kinds costs one draw call. To add a kind: `WHO` in the tool, `PAINT` and `PARKED` in base-crew.js. `OPENED` names the one whose panels
  are off (its skin has -0.45, and the shader opens some: `WEAR_OPEN`). `bulk(id)` gives sizes for shadows. Their canopies are clear glass: last in the list of corners, `renderOrder` 0.6.
- **What the years have done to it** (`src/base-wear.js`, round 16; scenery.js only puts the pieces in): rain runs, rust, moss, joints of the shuttering, chips (`WEAR`, not on what moves); rooms worked out behind the panes of code 2.4 within about 60 m (`roomSeen`: no geometry, a box that the line of sight
  meets, with desk, cupboard, papers, tubes, now and then somebody); daylight in sheds and shelters that comes in at the mouth and dies away, and the mouth as a pale grey sheen on a rolled floor with tyre ways, drips and saw cuts (`WEAR_INSIDE`, `WEAR_FLOOR`: the mouths' places are numbers there; keep the sky's blue out of it, or it is wet paint); window glass that hangs a little out of true, dusty, some with a blind; the tower's cab and stairs and the panes in the shed doors after dark (`WEAR_TOWER`).
- **What a face is made of** is the fourth number of its colour (list at the top of `base-yard-kit.js`; the `CLOSE` part of the land's shader): photographs of corrugated steel, cast concrete and plating (`art/corrugated.webp`,
  `wall`, `plating`, drawn down to 512 x 512: 4 MB; plain colour until they arrive or if they never do), windows with frames and blinds, glass, paint with panel lines, cloth, netting, beacons. The masts, the lamps over the
  doors and the strip lights throw their light on all of it (`yardLight`).
- **The open shelters' vault** (round 24, `WEAR_VAULT` in `src/base-wear.js`): twenty flat strips, but the concrete's picture lies over the whole arch in one piece (`on`: along the shelter, and foot to foot) and the light falls on it as on a round thing; runs and stains are weaker under a roof. Its size is written there: change it with `shelter` in base-yard.js.
- Everything is made a piece a frame on the title screen (about 95 pieces) or within 11 km. Budget: 40,000 triangles for what stands, 96,000 with every aircraft for what moves (both tested). Keep everything but lamps 30 m from the
  runway's middle (24 m for people): the landing's cameras stand at 27 and 44 m. "Smoothest" draws people, vehicles and aircraft within 700 m only, moves them 20 times a second and leaves their shadows out.

- **The ground** (`src/base-ground.js`: `GROUND_PARS`, `GROUND_MAIN`, `GROUND_LIGHT` are the `BASE` part of the land's shader; scenery.js only puts them in their places). Slabs of 7.5 by 5.5 m, each its own piece
  of a photograph of grooved concrete, so nothing repeats; tar that has crept, chipped corners, mended slabs, rubber over the paint, scorch where jets run up, a tarred shoulder that crumbles into gravel, turf, a rutted track
  round the field, the coast road at u = -630, a ditch at v = 93. The four photographs (`art/runway, apron, grass, gravel.webp`, 1024 x 1024) go to the chip one channel each, 1.4 MB apiece with their mips; they are fetched when the close field is ready, unpacked aside and
  handed over one a frame. Until then, or without them, a grey dot stands in for each and the rest of the picture is the same. What makes an edge uneven is asked by the pixel's long side (`lodW`, `lodG`), or a joint seen along its length turns into a saw. Iron in it: a slotted drain along the shoulder at v 25.6, round covers down the taxiway, square ones on the apron (within 0.45 m to a pixel); hay blown over the tar; two ways pressed through the wet, and the jet's own tracks. With the sun low or the lamps on, `late` in `GROUND_LIGHT` gives the paving the light of the west and of the sky overhead. `relief` is the photograph a step nearer the sun taken from itself: grooves and grass lit from the side. "Smoothest" (`uFine` 0) reads none of them.
  Round 17: slabs take their tone by lanes, five to a day's pouring (`day`), a quarter of them are cracked and tarred (`h3`), pale rims where water stood (`bed`), tyre ways out of the stands (`way4`), four places wet even on a dry day (`wash`: fire station, shed 2, the fuel lorry, stand 1), yellow chevrons on the tar before each end (`arrow`); grass burnt along the paving (`brink`) and mown in swaths of 3.7 m (`lay`). Never `pow()` of what may be under 0: `sqr1`.
  Round 18: ruts in a bend where drivers cut the corner between the shoulder and a shelter's way or a link, and behind each vehicle that stands on the grass (`rut7`; their places are written out there: change them with `STANDING`), small white and yellow flowers in drifts (within 0.06 m to a pixel), damp hollows that hold water
  after rain (`wetHollow`), moss and weeds in joints where nobody drives (`idle`), white paint thinnest under the wheels, yellow and red worn thin (`thin7`). The concrete's photograph is shown at six tenths of its strength on the runway, at four on the forecourts (`bold`): at full it was scratched plaster. The forecourts by the sheds and the fire station are bays of 5 m in base-wear.js (`low9`).
  The turf (round 16) is several kinds of grass (`kin`, `kin2`), beaten tracks at v 33 and 71, waves of wind (GROUND_LIGHT, first lines) and paler looked along. Each stand on the apron (every 26 m from u 0) has its number. The masts' light on the apron: the `pow` in the last `pool +=`.
- **Rain wets what stands there too** (round 19, first lines of `WEAR_LOOK_IN` in base-wear.js; `WET` in base-crew-mesh.js is the paving's own `uWetGround`): outdoors all is a third darker and a film on it mirrors the sky, most on roofs and bonnets, least on cloth. Dry it costs one question a point.
- **A low sun** strikes a standing blade full and the ground hardly at all: from a few metres off blades take the field's colour and a quarter of the sun (`low3` in base-lamps.js), and the painted flowers shut, or the lawn is full of gold sparks at dawn. **Strip lights** in sheds and shelters are code 1: ask `abs(code - 1.0) < 0.01`, never `code == 1.0` (what comes from the corners is not exact, and they were speckled).
- **`stepGround()`**, once a frame within 6 km: `uWetGround` (storm 1, rainbow 0.72, else 0; wet in half a minute, dry in three; at once behind the title), rings of drops, puddles, the lamps drawn out in the water, heat over the far end at noon,
  the jet's shadow (an outline of wings and tail carried along the light, boxes for body and fin) and its landing light, spray off wheels on a wet runway.
- **Lamps and grass** (`src/base-lamps.js`): lamps with collar, stem, housing and glass, the four red and white boxes (`SLOPE_LAMPS` in base.js: two of each on the landing's own 3.2 degrees, tested), seven bars of approach lights standing level on masts that grow toward
  the sea (`approachBars`): one mesh, 11,600 triangles, in the close field's material. After dark the blades beyond 11 m are drawn in (they were black ticks). Grass: 2,330 tufts of 7 blades in three boxes (`GRASS`), 48,930 triangles, one draw call, no texture, leaning in the wind and in the jet's breath; they lie BEFORE the lens, from where the picture's lower edge meets the ground (`uAim`), so through a long lens too; only within 11 m of the ground, never on "Smoothest".
- **Lamps' own numbers** (`fieldLamps`): the eighth under 0 is a box of the way down, and minus that its angle; the ninth from 10 on looks both ways along the runway, from 20 on only at who comes in from the sea.
- The ways from the runway to the four shelters are part of this ground too (`fore`), and what stands there and lies flat (roofs, the gate road) takes the same `late` light in scenery.js.
- **Mown grass from the air** (round 23, `calm`, `drift8` in `GROUND_MAIN`): from where a pixel covers more than a hand's breadth the drifts, tussocks and wind waves are held back to a third and the swaths come up a little; at full strength they were smeared yellow blots from the tower, on the way in and in the films. The boards along the runway have a number on both sides.
- **Beside the way in** (round 23): gorse and bramble in thickets (the last job of `aroundPlan`), more of them on the steep hillside behind the field, and from less than 130 m up the close ring of tussocks and stones (`trees.js`, `f9`: outside the fence, off the mown strip, road, track and ditch). `inside` begins at u -560 now, so that the ring is still drawn there.
- **What leads in to the runway** (round 22, the last block of `GROUND_MAIN`): from u -522 to -960 a strip 78 m wide is mown in swaths, with a way for the lamps' keeper beside the bars, a slab and trodden earth under each, a drain across. Those bars, the green end and the four boxes of the way down (`aLamp.z` from 20 on, `aLamp.y` under 0) burn by day too (`lit1` in `LAMP_VERT`); the lamps' draw call is on by day within 9 km.
- **Rubber** (round 22): dark bends in pairs where one swings from the end link into line and loops where one turns about at the runway's end (`bend`), drops of oil along the middle and the taxiway, the middle third of the runway darker than its edges, paint of three tones instead of white paper. On the apron oil lies along the taxi line (v -88, with two tracks) and in blotches, never strewn evenly.
- To look at it: `node tools/sceneryview.mjs shots/x.png '[{"sky":"noon","field":[-250,2.1,27],"to":[-120,1,6],"fov":45,"run":70,"jet":[-300,2.3,0]}]'` (`field`, `to`, `jet` in the field's own metres, u, up, v; `run` in the first view lets the close field be built). On the real page, a row of frames from a film, one from a landing and a page of stills in one run: `timeout 280 node tools/basereal.chrome.mjs`. `tools/groundtest.node.mjs` has the budget; `tools/fieldlook.mjs noon` flies a landing at full quality on the real page (written in round 13, not run yet).
- **Shadows on the ground** round the buildings: a map of 512 x 136 in two channels (0.14 MB), sun and sky, worked out from boxes (`K.cast`) in 16 small goes when the sky changes or the hour moves.
- **Lamps** close to are a small bright glass in a faint halo (`vClose` in `LAMP_VERT`), far off what they were. 176 on the field. The glass has its true size through any lens (`vGlass`);
  the glow round it does not swell with a long lens (the power of -0.72 there), is steep and a little lopsided, stronger along the runway than from the side; one lamp is cleaner than the next (`n`), and a coloured one is held back so that it does not burn out to white. Their glow is drawn a little nearer than they stand, or the ground would cut it in half.
- From its ground the full-grown trees stand further out (`Trees.update`, `out`), at the field's edge, where they can be seen; and seen level (camera less than 30 to 170 m above it) a far clump is one tall tree instead of a wide one, which looked like a hill.

## The country round the airfield (rounds 13 and 14)

`src/around.js`, `game.scenery.around`: all that is seen round the runway from 0 to 3 km. u, v are the airfield's own metres (`base.js`: hills at -v, sea at +v and at -u). Off on "Smoothest" (`uAround` 0: the shader is then as it was).

- **Relief** (`uRelief`, 320 x 320, 12 m a point, 3,840 m square, 0.55 MB): the gullies and spurs between the points of the island's 60 m grid, cut as water cuts them (`gully`: waves across the slope at 210, 104 and 52 m,
  the small ones leaning on the large). r, g lean the ground's normal, and rock comes out where it is then steep; b is hollow or spur (light, damp, dry grass); a is the dark under trees. Light and paint only: **not in `heightAt`**, the outline of the hill is still the grid's.
- **Rock** is every island's (see The worn land), laid along the runway's own two directions.
- **Trees** (`aroundPlan`, `STAND_VERT`): 9,915 trees, bushes and reeds in one draw call, two triangles each: a picture that turns to the camera and leans back when seen from above. The eight pictures (0 fir, 1 pine, 2 birch, 3 gorse, 4 old fir with gaps, 5 a tree bent by the wind, 6 reeds and shore grass, 7 bramble; 3, 6, 7 use the lower half only) are
  painted by `treePictures`, bough by bough, 1024 x 256 in two channels (0.7 MB with its smaller copies): light, and how much is there. Reeds and bramble are not drawn beyond 700 m (further through a long lens). On the approach (`lane`) nothing stands taller than a bush. They stand where the woods are painted (the same rule as `COUNTRY_GLSL`, worked out in JavaScript: change both). They take the place of `trees.js` there
  (`trees.stood`), whose draw call rests while the camera is well inside. Above 700 to 1,050 m the painted woods take over. `shadows of trees`: the same pictures laid on the grass away from the sun, 2,600 at most, within 1,000 m.
- **Walls, three crofts, boulders on the beach and under the rock** (`aroundStones`): one mesh, 7,900 triangles, the towns' material with `STONY` set (`AROUND_STONE`: courses of field stone where a face's glow is under 0, wet boulders otherwise, nothing drawn below the sea's face). The track round the field (`AROUND_GROUND`; its line is also in `track` in `aroundPlan`) is paint; its `paved` stays under 0.5, or the field's heat shimmer (base-ground.js) turns it into a white line.
- **Between fence and sea** (round 14): a ditch 15 m outside the fence (`DITCH`: paint, with water that mirrors the sky, reeds along it), a path from there to the beach (`PATH`, `pathAt`; the same line is written out in `AROUND_GROUND`: change both) with posts and rope, bramble and gorse, shore grass where the sand ends, shingle, weed and timber on the beach.
- (Round 22: the ground's 1.65 times the sky's light late in the day holds on every island, in LAND_FRAG after `AROUND_OPEN`; the trees go with it, `vAmb` in trees.js. `dusky()` is left for this country's own trees.)
- **At dusk**: low air in the valley with the sun's colour in it (`valley`, only from 1.2 km on: near land keeps its own colour); before land that lies in the hills' shadow the haze has the colour of the sky overhead and not the sun's glow (`airBefore`, land and trees alike: without it the hill behind the runway went flat orange); toward the low sun ridges and grass have a warm edge (start of `AROUND_WET`); and the ground is given back up to 1.65 times the sky's light (`dusky`), both only within 3 km of the runway and with a low sun.
- Made in 82 goes, one a frame, after the airfield's own (0.27 s in all here, the longest 22 ms). See it: `tools/sceneryview.mjs` with `"run":900` in its first view, and `"without":["trees","shadows of the woods"]`, for the page draws none of those there (all the field's own pieces come before it). Check: `node tools/aroundtest.node.mjs`.
- Drawn in software: a view full of rock takes 5 to 20% longer than before, one from the runway the same.

## The islands

Eight islands, grown by code from fixed seeds (the same every time). The world repeats every 65,536 m; all of the
answers below know that, so give them any x and z.

| Name | Kind | Middle (x, z) | Across | Highest ground |
| --- | --- | --- | --- | --- |
| Harrow | one big mountain | 36200, 28400 | about 9 km | 1,380 m |
| Stonewake | tableland, sheer cliffs on the sunward coast | 25350, 12750 | about 4 km | 424 m |
| Lantern Atoll | ring of reef and sandy islets round a lagoon | 20700, 31300 | about 2.5 km | 11 m |
| The Tines | seven sea stacks | 31300, 23300 | 1 km | about 180 m |
| Gull Rocks | low rocks | 27200, 48600 | 1 km | 31 m |
| Kiln Head | small tableland with sunward cliffs | 19000, 47800 | about 2.5 km | about 360 m |
| Cleftmoor | tableland cut through by a gorge | 51500, 46000 | about 7.5 km | about 490 m |
| Hoarfell | snow mountains, a fjord, a glacier, icebergs | 60480, 9980 | about 9 km | 1,359 m |

The jet starts at (25600, 38400) heading for the sun: open sea ahead, Harrow 14.5 km off to the right, the atoll
8 km to the left, Kiln Head 11.5 km behind. No land stands taller than the bottom of the clouds (1,400 m).

## What `game.scenery` gives

- `falls`: how near the camera is to a waterfall, 1 at its foot, 0 from 1,500 m on (for the sound of it).
- `heightAt(x, z)`: metres of ground above the sea; 0 over water. A third number, the height you are at, makes the gorge's arches count. Fast (a look-up in a grid), fine to call for every
  enemy jet and missile every frame.
- `landBetween(a, b)`: true when land blocks the straight line between two points (`{x, y, z}` each). For lock-on,
  missiles and "can the enemy see me". Up to 96 look-ups, so use it for a few lines a frame, not hundreds.
- `islands`: `[{ name, kind, x, z, radius, land, peak }]`: `x, z` the middle, `radius` half the side of the square
  the island sits in (sea included), `land` how far the land itself reaches from the middle (for drawing it on a
  radar), `peak` its highest ground.
- `around`: the country round the airfield (above); `around.ready` once it is made.
- `ships`: empty for now. `setWeather(name)`: the same as `setSky`.
- News: `lightning` and `thunder` (see the storm); `scenery:ready` once, when the islands are in place; `sky:change` (name) whenever the sky changes;
  `sky:home` (name) when the player's own sky for free flight is chosen.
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
- "Smoothest" draws the land from every other grid point: about 15,700 triangles instead of 60,550 (Cleftmoor from afar included).
