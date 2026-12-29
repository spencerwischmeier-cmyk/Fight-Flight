# Speed: where a frame goes, and what keeps it at 60

Made in round 9 (the SMOOTH bot). `node tools/speedtest.chrome.mjs <name>` (about a minute, behind the Chrome lock)
prints everything measured here; `... stalls` prints the one-off stalls. No number here was measured on a phone:
the counts (calls, reads, bytes, points) are the same on any machine, the milliseconds are this machine's. The owner
can read the phone's own numbers off the game: Settings, "Show frame rate".

## The graphics chip's work, at 844x390 on an iPhone (a picture of 1688x780, 1.32 million points)

Counted as points drawn x looks at a picture (texture reads) for each. "Before" is round 8, step 0 is now at full looks.

| Pass | Points | Reads a point | Before, M reads | Step 0 | Step 2 | Step 4 | Step 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Clouds, among them (3D noise; 35 steps a ray) | 1/9 of the picture (from step 2, 1/16) | 66 (step 2: 44, step 4: 40, step 7: 33) | 9.6 | 9.6 | 3.6 | 2.2 | 0.9 |
| Clouds, below them (13 to 16 steps) | the same | 36 (24, 21, 18) | 5.3 | 5.3 | 2.0 | 1.2 | 0.5 |
| Clouds, blending with the last frame's | the same | 11 | 1.6 | 1.6 | 0.9 | 0.6 | 0.3 |
| Sky (5) and sea (10) | all | about 7.5 | 9.9 | under 9.9 | under 9.9 | under 6.6 | under 3.3 |
| The glow, down six sizes and up five | 1/3 of the picture, twice | 5 down; up 10, now 5 | 6.6 | 4.4 | 4.4 | 3.0 | 1.5 |
| The last pass (edges, tone, grain) | all | 7, 11 at an edge | 9.2 | 9.2 | 9.2 | 6.2 | 3.1 |
| Aircraft, land, smoke | where they are | about 15 | not counted | | | | |
| Shadows | 1024x1024, depth only | 0 | every frame | every frame | every 2nd | every 2nd | every 3rd |
| **All, among the clouds** | | | **about 37** | **about 35** | **28** | **19** | **9** |

("Under": the sky and sea are no longer worked out behind solid cloud, the aircraft, the cockpit or the hangar's walls.
How much that saves depends on the view; it was not counted.)

What a phone's chip carries to and from main memory matters as much. Of the main picture (8 bytes a point, and 4 of
depth): it used to be put away and fetched back in the middle of each frame, and its depth written out at the end for
nobody; now it is begun once and put away once, and the depth is dropped: about 26 MB a frame less at 1688x780 (reckoned from how such chips work, not measured). The
glow is kept in 4 bytes a point where the chip can (it was 8). Every target is wiped before it is drawn over, so the old one is
not fetched.

**Above the picture**: the round flight buttons had `backdrop-filter: blur`. Safari must put the picture under each
together again, blur it and lay the button over it, every frame. None has it now while the picture moves; the pause
menu, the photo row and the sortie card (still pictures) keep it. Not measured (Chrome here draws without a chip),
but on phones it is known to be dear. **Do not put a blur over the flying picture.**

## Script, garbage and calls (a scripted 20 s fight: enemies, two friends, gun, missiles, afterburner)

| A frame | Before, behind | Now, behind | Before, cockpit | Now, cockpit |
| --- | --- | --- | --- | --- |
| This processor's own time, ms | 3.8 | 3.9 | 4.7 | 5.1 |
| Garbage, KB (as Chrome counts it) | 88 | 85 | 101 | 99 |
| Draw calls; triangles | 68; 77,500 | 68; 76,700 | 58; 77,900 | 57; 76,900 |
| Graphics calls in all; changes of target | 739; 19 | 742; 18 | 709; 19 | 704; 18 |
| Shapes sent to the chip, KB | 68 | 25 | 77 | 30 |
| Cockpit screens sent | | | 1.3 pictures, 83 KB | the same (round 10, flown in Node: 0.26 of a picture in easy flight, 0.48 with hard turns and rolls: 16 and 31 KB) |
| Shaders looked up afresh | 2 | 0 | 4 | 2 |
| Layouts, style passes | 0.16, 0.32 | 0.15, 0.48 | 0.17, 0.63 | 0.18, 0.73 |

- Script is not what holds a phone back, and round 9 did not make it quicker (the differences above are within what two
  runs of the same code differ by): four to five ms on this busy machine, 2.7 to 3.3 on a quiet one, most of it
  three.js handing over draws.
- Garbage: most of it is numbers Chrome boxes when it calls the chip (`setValueM4`, `setValueV3f`), which Safari's
  engine does not do. The rest: `combat.prepare`, `hud.draw`'s words, `cloudAt`.
- Memory: 39 textures, 74 MB (two of 2048x2048 with their smaller copies are 43 of it; the clouds' noise 9), and about
  24 MB more for the picture's own targets at 1688x780. 48 shaders. 77,000 triangles with the shadows' share.

## Round 34 (LAND): the countries of `src/areas/`

- **The coming of a country.** Every thread, and the briefing's table on the page's own, wore the desert for itself (1.8 s of processor time each). That is a file now (`src/areas/worn.js`, `art/land-desert-*.bin`, 1.29 MB, made by `tools/wornland.mjs`), taken in 0.2 s and in a hundred steps; the grounds are asked of the country at every other point only and of the rest where neighbours differ, the leans come out of a list.
  Processor time for all the numbers of the desert: 9.5 s, now 3.6. On the real page beside four other bots (load 7 to 9): 5.7 s, now 3.2 to 3.8; the page's own share 0.4 s in 700 steps. With Launch pressed the last picture stays, nothing is drawn, and the making has 26 ms of a frame (else 7) (`game.areas.hurry`): from Launch, pressed at once, to flying 5.1 s with four other bots at work, 8.1 before.
- **Triangles.** A piece of land that is even to a seven-hundredth of its distance is drawn with 32 triangles for 128, its rim as fine as ever (no crack); the finest squares reach 72 of their own lengths for 80; what is built with `kit.mesh`, and the tall rocks, are drawn place by place (`InSight`). `framecost`, eight enemies in the picture, thousands: canyon 208 to 166, plain 183 to 120, Ninewells 138, the Organ 162 to 114, Kettle Point 136, Tamar 129, the salt 123, the canyon's head 156. The airfield at home: 175.
- **A closed forest** (`crowns.js`, scatter kind `crown`) is the land itself, 25 m higher, painted; its heads stand out of it to 1,200 m, 8,600 at most, one draw of 17,000 triangles, laid by the chip. Rivers, falls and valley mist are in the land's own shader: no draw at all. The delta's dearest view: 161,000 triangles, 64 calls, 221 ms in software where the airfield takes 277.
- **The shaders** (`pixelcost file=`), every branch taken: the desert 4,547 sums and 41 looks, the delta 3,795 and 41, the home islands' 4,430 and 32. Thirteen pictures at most to a point (sixteen allowed), three to a corner. `Q=area=desert node tools/metalwise.node.mjs` goes over a country as an iPhone's chip would: nothing of ours is turned round, sent anew or too long.
- **What nobody has seen on a phone**: a corner that reads its height out of a picture of sixteen-bit whole numbers. Every WebGL 2 chip must be able to; the game asks once a page (`_proof` in land.js: sixteen heights read back beside the making; only where the browser can say when a shader is built, KHR_parallel_shader_compile, or it would stand still for it) and draws plain meshes of 80 m squares if the answer is wrong.
- **A name on `game.scenery` can be taken already.** `wet` was, a number for the jet's shine; a function put there by a country made every aircraft black, and no test saw it. `bring.js` now refuses such a name and says so.

## Round 32 (WEIGHT): "How it ran" in plain words, a list let go of too early, a long evening

- **A list that `src/spent.js` lets go of must never be written again** (its version goes up, but what goes to the chip is the old list fetched back, not the one it was written into). The track, the worn grass and the shade round every enemy's site
  were **missing in flight** since round 29 whenever the title had been open for some ten seconds: the ground's three lists were empty when they first went up, looked like things sent once, and went. They say `DynamicDrawUsage` now. Nobody had seen it, because the photographers start with `nowarm=1`
  and at once: `IDLE=60000 node tools/foereal.chrome.mjs gun:0,radar:0` waits on the title first, as a player does. The deck's shadows (at every other sky, from the ship) had two lists fetched back from the chip: `stays(list, ...)` keeps them (6 MB of the script's).
  **`tools/spentwritten.node.mjs`** (a minute): a long title, both take-offs, three skies, five missions with briefings, the hangar; names every list let go of that is written or read afterwards. Before: 7. Now: none of 264. It belongs to the tests of every round.
- **"How it ran"** (`src/how-it-ran.js`; Settings and the pause menu, Picture, under Show frame rate): "Last flight: Salt Road, 6:12 · 59.6 frames a second · 0.4% of them late" / "Longest hitches: 84 ms at 3:34 (blast), ... · picture 1 to 3 steps simpler · held to 30 by the phone for 1:20" /
  "For the makers: 2059×951 · light 4 · short words · painter beside · title in 2.9 s · Apple GPU". How to read the last: the picture's size; bytes a point (4 or 8: `world.light`); how the chip is spoken to (`game.net.say()`, or short/all words); whether the painter works beside the game; from opening to the title; the chip.
  *Hitch*: longer than 1.4 of the pace, three moments told, each once, with what went before it on the notice board (`WHY`). Times count from the flight's own first frame. Counted always, so whoever turns the row on after a flight finds that flight there. A moment the phone's own things lay over the game (over 0.4 s after a `blur`)
  is neither time nor hitch; put aside, nothing is counted. `tools/ranflight.node.mjs` flies it with hitches put in at known moments (a mission, free flights, broken off, put aside five minutes, held at 30, begun again); `tools/ranlook.chrome.mjs` photographs and measures it at 390x844, 844x390, 375x667, 667x375 over white and black with the longest
  words that can come: all on the glass, nothing cut or covered, clear of notch and home bar. Upright with an error on show the small word under the heading makes room; on a 667 wide screen the makers' line is left out.
- **A long evening** (`tools/longevening.node.mjs [laps] [minutes] [update]`; three missions a lap till all fifteen are flown, rivals, free flight, photo mode, replays, hangar; `KINDS=1` makes all twenty aircraft for the other side first): 86 minutes flown in four laps with an update of the page waiting, all twenty made first: after lap 2 and after lap 4 pictures on the chip 146 and 148 MB, shapes 81.3 and 82.2, listeners 573 and 573, things in the scene 448 and 449,
  a frame 2.4 ms at the start and 2.0 at the end, no shader built in a flight, no list that goes on growing of 4,604. The script's own memory still went 101.9, 109.3, 112.9, 115.7 MB, less each time: not followed up. Without `KINDS` shapes grow by 4 to 5 MB a lap while new kinds of aircraft are met; each kind is kept, all of them together are some 20 MB.
  Two lists had stayed on the chip at every briefing (the far land's shadow, where a piece of skin is): written into the ones that are there.
- **A flight's first frames** (`missionstart`, `WAYS=1` for the other cuts): little won this round. The late sky's first step comes after half a second now (Long Swell 95 to 89 ms, Small Light 97 to 79 and 92 to 89, Harrow Watch 61 and 64: one pair each, a busy machine). The other ways, script here, longest frame the first and the second time: take-off from the field 23 and 14 ms, from the ship 39 and 39, up again after being shot down 23 and 18, to the report 27 and 20, report to menu 12 and 9. *Tried and let go:* the deck's shadows and the north's pieces moved out of the first frame: they only made the second and third longer. Some 15 to 25 ms of each are the stand-in page's own (`plates.js look`).
- **A helicopter's rotor is drawn once** (`veilMesh(..., once)`): one draw and two look-ups of a shader less a frame while one is on show; as far from the old as two pictures of the old from each other (`tools/rotorsame.chrome.mjs`: mean 0.7 and 0.7 of 255, moving sea). The submarine under water has a far side and keeps its two draws.

## Round 31 (WEIGHT): what the page lays over the picture, garbage, bytes a corner, first frames

- **The page over the picture** (`tools/layers.chrome.mjs [copy] [only=touch,pad] [list] [long]`: every place of the game on a chip that draws nothing: which boxes make a layer of their own in Safari's sense, which of them nobody sees, the layers Chrome made, what is written into the page, what the display's canvas is asked). In flight
  with a controller seven of eighteen such boxes were unseen, 2.2 screens of them; now two, and neither has anything on it (`#touch`, which lies under the picture, and the radar's round button). Chrome's layers: 3.0 to 3.2 screens before, 2.1 to 2.5 now; title 3.4 to 2.4; the display's canvas, a whole screen, is gone wherever nobody flies, and with the readouts off.
  How: what fades out becomes `visibility: hidden` as it has faded (`.hud .pads .steer .tools`), what flashes is seen only while it does (`#flash #toast #page-dark #glide`: their own animation says `visible`, so a rule that hides one of them must be `!important`), and `#touch` stands *before* the canvases, which let touches through: over them it made one
  sheet of the whole screen of all that came after it. **A new thing over the picture: `hidden` or `visibility`, never only `opacity: 0`.** Same picture: seven looks (touch, controller, upright, seat, film, warning) not one dot different but 783 by 1 of 255.
  Writes: nothing says again what is there; in hard turning flight 0.7 a frame, all of it figures that changed, one layout every six frames. They are written into the standing word (`put` in main.js), not as a new one, which every `:has()` in the styles would be asked about; the height's comma is set by hand (`toLocaleString` makes a whole writer of numbers each time in Safari).
- **Garbage** (`node --expose-gc tools/garbage.node.mjs [free,fight,seat,mission,title,hangar,table] [seconds] [top]`: the whole game in Node, by function, with V8's boxed numbers and list walkers, which Safari has not, told apart by size): 12.9 KB a frame in ordinary flight, of it three.js's own lists 8 and no function of ours over 420 bytes; a fight 23.7 (sorting
  what is to be sent again, three.js, 3.7); from the seat 32.6, of which **17 were one pane**: a see-through two-sided material of three.js's own (not a ShaderMaterial) is drawn twice, back and front, and its shader looked up afresh both times, in every frame. `forceSinglePass` on the head-up glass: gone (one draw and 75 us of script here with it). The helicopters' rotor blur
  (foe-moving.js) still does it. Not brought under a kilobyte, and not worth it: at this rate Safari tidies its young things less than once a minute.
- **Bytes a corner** (`tools/shapeweight.node.mjs`: every list on the chip, whose, how many bytes): 54.6 MB to 49.2. `src/short-numbers.js`: `half()` two bytes a number for the tints (8.9 MB to 4.2), `ways()` a byte for directions of stone and wood. A corner of the airfield's crew 38 bytes to 30, of a town 50 to 42.
  **Look at what a number means first**: the tints' fourth held the way a quay's shore runs, an angle, turned by a shader over places forty kilometres off: its slabs and yellow lines came to lie elsewhere. Only the photograph showed it (`tools/placesame.chrome.mjs`, ten built places in two copies). The shader takes it from `uTownAt` now.
  *Left as they are, and why* (the aim was 35): places (12.4 MB: sixteen bits over the airfield are three centimetres, a hand's breadth on its people), a town's own metres (`aHouse`, 3.7: one of the four goes to 200,000), the triangles' lists (7.1: five shapes have more than 65,535 corners), the other aircraft (12.4: their numbers are read again as one is cut into its wreck).
- **Shapes that stayed on the chip** (`tools/shapeleak.node.mjs [rounds] [aircraft] [hangar|flights]`: what each round leaves, by who made it; found by running `holds.node.mjs`, whose *shapes* had grown by 26 MB a round since round 29). three.js takes a shape's lists back only if it has drawn the shape itself; what `send-ahead.js` had sent of an aircraft
  looked at and let go stayed until the browser tidied up its own small handles, and nothing hurries it to. Now the sender listens to the shapes it meets and takes back what no other shape shares (`_meet _gone _bury`); the last cockpit's shape goes as another is put in (`setSeat`). Two walks along all twenty aircraft and ten flights: shapes 108.9 MB before, 46.7 now, and at the most
  on the chip (pictures too) 301, now 249. An aircraft come back to is whole (photographed, with its cockpit and from the seat). `holds.node.mjs` belongs to the tests of every round.
- **First frames** (`missionstart`, now for the second act, extras and duels too; each in a fresh process, old and new in turn, ms here, 15 to 25 of it the stand-in page's): Harrow Watch 72 to 62, Slow Freight 92 to 83, Magpie 72 to 61, Lamplighter 65 to 53, Long Swell 99 to 87, Lights Out 97 to 89, Hard Frost 83 to 79, Small Light 86 to 87.
  The trees' ground picture for the mission's sky (5 ms in each of the first frames) and the places of cloud on the hills are made behind the briefing; the latter had been looked for ahead since round 23, but for other island objects than `sky-caps.js` asks with (`game.scenery.islands` is a list of its own), so for nothing. The deck's two great lists are measured as they are made.
- **The joined files bring the shaders without their comments** (`tools/bareglsl.mjs`, by acorn, from `join.mjs`): esbuild leaves what stands in a `...` alone. 78 KB less to send of 2,094 (before the title 1,113 to 1,059, before anything begins 417 to 395), and the chip's translator is handed 5.6 MB of text in place of 6.3. `tools/bareglsltest.node.mjs` plays the game both ways: 270 shaders, each
  with its twin. It found the one shader that was mended by looking for a comment in it; **that is refused now as the files are joined: look for a line of the shader.**
- The very first visit on 1.5 megabits and 300 ms, up to the title at 11.0 to 11.3 s: page 56 KB, core 417, flight 840 (hundreds of scripts, none over 42 KB), menus 270, foam 297 (asked for at 4.7 s, beside the flight's scripts: it could wait for them), icon 59.

## Round 32 (BEAT): a net under the few words, and fewer waits for the chip

- **`src/word-net.js`** (`game.net`). `few-words.js` and `one-list.js` went live without anybody having seen them on an iPhone, and he has no address line for `?allwords=1`. So the game finds out by itself, and if the chip will not have it the page begins again once with everything said in full, for as long as that version is played on that phone. "How it ran" says which (`short words`, `all words: 1281, title`).
  - It looks at: `getError` (0.7 s into the title, once all has been drawn behind it, hangar, table, 2 and 5 s into the first flight if nobody is near, at a pause and after a flight; once a version has come through a flight whole only behind the title, at a pause and after a flight, never in a fight); **twelve points whose colour is known**, every sort of number and 48 little pictures through the layer
    (finds what is wrong without an error); shaders refused in their short text (each is built again as it was; over a quarter of them: numbers one by one from the next start on); something thrown at the start or three pictures running (a file that did not come does not count).
  - It never begins again in a flight, nor behind a page he reads: at the title, or on the menu's first page after four seconds untouched. Round in circles it cannot go: with a mark there is no layer; what cannot be kept brings no fresh start; and one an hour at the most, whatever the marks say. The same error with all said in full: the layer was not to blame and is given back, without a second start.
    A sum wrong once is not believed (two of three).
  - Tried: `tools/wordnettest.node.mjs` (its judgement on a chip of straw; the real game with every ninth short text refused), `tools/wordnet.chrome.mjs` (real browser, joined files, eight ways: as it is, spoilt texts, a list too short, sums wrong without an error, slots that hold nothing, throwing at the start, throwing later, an error in a flight), `tools/nettour.chrome.mjs` (title to ship, everything drawn: a sound chip is never
    taken for one that refuses, with the layer and with `Q=allwords=1`).
  - Room for the list: worked out before the text is rewritten, both halves (`MAX_VERTEX_` and `MAX_FRAGMENT_UNIFORM_VECTORS`). The longest asks for 209 fours in the corners' half and 107 in the points', of 256 and 224 that every chip must have.
- **Waits for the chip** (`tools/waitsforchip.chrome.mjs`: calls that need an answer; in Safari the script stands still for each), at speed-start and now: up to the title 4,104 to 2,093, behind it 3,930 to 1,923, in ten seconds of flight none and one. The clouds' noise is read back in nine pieces, not 160 (`makeNoise3D`, the same to the last byte); three.js's own look at every shader is off, `one-list.js` asks once.
- The title's time (`bootprofile ... joined bare`, first start, then the least of the later ones, two turns): speed-start 5.64 and 5.10 s, 3.83 and 3.35; now 5.60 and 5.06, 3.68 and 3.40; now with `allwords` 5.18 and 5.14, 3.44 and 3.19. So no later than at speed-start; the layer costs it 0.2 s of what the night had won. *Tried and left out*: reading each text once for its uniforms instead of three times: the same text to the letter,
  5 to 12 ms less for all 127 shaders: not worth new code.
- The script of a frame in Chrome (`glwords ... time`, least, ms; speed-start, round 31, now): air 1.61 1.69 1.69, seat 1.67 1.95 1.78, fight 1.99 2.10 1.97, runway 1.51 1.50 1.51, deck 1.86 1.99 1.93, hangar 1.72 1.65 1.84. Within a tenth of a millisecond or so either way: this machine tells no finer. Lists that are another every time are looked at once in sixty now, matrices go into the list in one loop.

## Round 31 (BEAT): what is said to the chip, and what is made behind the title

- **`src/few-words.js`, `src/one-list.js`** stand between three.js and the chip (put on in `main.js` as the renderer is made; `?allwords=1` leaves both out, `?manylists=1` the second). In Safari every call of WebGL is written down and carried to another process, so what counts is how many there are. Calls a frame, real page, all passes, round 30 and now (`tools/glwords.chrome.mjs <copy> <copy> full`, 80 s for two copies; the counts are the same on any chip):

  | | Air | Seat | Fight | Runway | Deck | Hangar |
  | --- | --- | --- | --- | --- | --- | --- |
  | Round 30 | 1,048 | 986 | 1,180 | 1,031 | 1,094 | 1,194 |
  | Now | 401 | 408 | 454 | 413 | 454 | 493 |

  - *Pictures* (301 a frame, now 70): three.js gives each shader's pictures the slots 0, 1, 2 ... afresh. Here a picture keeps one of the 32 slots and a shader is told once where it is. A frame has 57 pictures, so some give way: which ones, `giveWay` says (by age, the plain way, all 57 went round and nothing was gained). Pairs that take turns (clouds, the light meter) share a slot: `words.inTurns`.
  - *Numbers* (373, now 80): `uniform vec3 uWind;` becomes `#define uWind uList[7].xyz` as the text goes to the chip, three.js goes on by name, and the list goes over in one call before a draw if anything in it changed. Taken in: names like `uWind` (a small u, a capital) and three.js's matrices, eye, lamps and shadow matrix. Left out: lists looked up by a counted place, whole numbers, half precision, and a name used for anything else in the same text. **A new shader needs nothing for it**, but `uSomething` should not also be a local name, or it stays a call of its own. If a chip refuses a text so written, that shader is built again as it was (`game.words.list.back`: 0 here; with every ninth text made faulty on purpose twelve went back, the picture the same).
  - *Switches* (155, now 86) are said when something is drawn or wiped, *instance lists* only if they changed (126, now 70: a foe's colour went over every frame).
  - Is it the same? `tools/samewordstest.node.mjs [frames] all` writes down what three.js says and what the chip hears, and holds the two together at every draw: 139,000 draws in twelve scenes (the phone turned among them), the ship and ten missions, 3.5 million numbers and pictures, no difference (a fault put in on purpose is found). `samelook`, eight views: 0.00 to 0.10 on the mean, as two pictures of one copy.
  - What it costs: script alone in Chrome, where a call is cheap (`glwords ... time`, the copies turn about, least lots): air 1.98 to 2.01 ms, seat 2.24 to 2.14, fight 2.49 to 2.44, runway 1.96 to 1.93, deck 1.72 to 2.02, hangar 2.19 to 2.45. So nothing is won there and up to 0.3 ms may be lost. **That it saves time on an iPhone is reckoned from how Safari works, not measured.** To compare on the phone itself: the same page with `?allwords=1`.
  - Reading a shader's text takes 0.5 to 0.8 ms each here, a hundred and ten of them, a few a frame. The title came after 4.1 to 8.8 s before and 5.9 to 8.4 now on the busy machine: no telling.
  - At the start the chip refused one draw (a shadow not drawn yet came as a plain picture): it gets a blank of the right kind now, and Chrome has no complaint left.
- **A flight's first frames** (`tools/firstframe.chrome.mjs <copy> <copy>`: the real page, Chrome's profiler, frame by frame; also another sky): the hangar's hall went on being made after Fly was pressed, its men 7 to 15 ms each in the first dozen frames. It waits now. First frame 57 to 50 ms, second 20 to 9, least of four runs each. The rest of the first frame is spread thin (the first run of the fight, the display and `begin`).
  Another sky by the button is 85 ms of script here under a fade of 0.8 s: left.
- **Made behind the title** (`titletime`, three runs each, turn about): 2,352 and 2,121 ms before, 1,939 and 1,861 now. A face without small lists made on the way (`base.js`), a town's map (47 ms to 11 each), the relief round the airfield, the ice. All held against the old ones: the same to the last number. Pieces over 4 ms are nearly as many as before (115 to 118 before, 113 to 118 now): the frames there carry several makers with 4 ms each.
- **The ship**: from her deck nothing is seen of what lies under it. `underDeck(eye)` asks whether every line from the eye to a box goes through the deck's sheet; `tidying({ floor })` gives what lies lower places of its own; her hull has a second list for it (`lidded`). 189,100 to 181,100 triangles in the view `deck`; 17 us of script (8 before). The aim of 140,000 is not reached: 52,000 are the islands, 20,000 the crew, 19,000 the parked aircraft, 35,000 his own with its shadow.

## Round 30 (BEAT): the aircraft's shadow from a short list, trees by tiles, long frames found by time

- **`src/shade-shape.js`.** What throws the aircraft's shadow (on itself, the runway, the seat) is a second list of triangles over the same corners: a corner goes when the surface moves by less than 7 mm (3 in the seat; a dot of the shadow's picture is 25 mm, its edge some 90 soft). Laid out in `onBeforeShadow`, taken back in `onAfterShadow`; flaps, bent wings, open wells work as before, a piece with a hole in it throws from its whole list.
  Twenty aircraft: 379,000 triangles to 149,000. Made a little a frame after a mounting (`shortStep`, 0.7 ms in flight). `tools/shadeshapetest.node.mjs` draws the sun's picture both ways in Node from five sides (outline apart at 3 to 8 dots in a hundred along it); `tools/shadesame.chrome.mjs` draws the real page both ways, four aircraft, eight views each. New pieces need nothing: whatever casts and has over 240 triangles gets a list.
  First tried: corners kept by their distance from the planes that met there (half as good), and without asking whether a new triangle stands where nothing was (it closed the mouths of the jet pipes).
- **The woods' trees lie tile by tile** (`treeTiles`, `_tiles` in trees.js): all 9,200 places were asked twice a frame, behind the lens and over the sea too, by the longest corner shader there is. Now only tiles in the picture with land high enough under them: over 400 low places 30,300 triangles to 8,800 on the mean (22 us of script a frame). No instances any more, four small corners a place, drawn by `InSight`; `sightsame ... woods` has eight places for it.
- **`tools/hitchtime.node.mjs [runs] [flight,flight|all|missions] [top]`**: the longest frames by TIME, the least any of several fresh runs took, the stand-in page's own time off, and what was in them. Put `echo -19 > /proc/self/autogroup;` before it. Flights: free, field, ship, sky, seat, replay, rivals, any mission (its first minute, then all shot down). Frames of a millisecond or two that say `cpuUsage` or nothing are the machine's. Ended with it:
  the viaduct, the hidden harbour and the villages built whole on the way there (30, 22, 9 ms: steps now, `src/in-steps.js`, 1 ms a frame from `SOON` on); the hour's shadows on one thing (7 to 13 the first time: 0.7 ms a frame); the ship made round whoever begins on her (10 to 35 ms for a second: she is ready six seconds after the title, was thirty-five; `Ahead.step` takes as many small steps as fit);
  the end of a mission (73 to 75 ms in one frame: the land's shadows for the menu's sky follow behind the report, `later` in setSky; where the kill marks go is worked out a little at a time, `stripWork`); a town's shadows (12 to 18, two houses a piece now); a friend's close shape (its casters 17, now 3, in a frame of their own).
- **Drawn ahead now** (an iPhone's pipelines, `pipelines.node.mjs`): Slow Freight's transports (behind the briefing), the gate in Needle's Eye (it lacked one list the others have), the ship's deck, fittings and crew (a speck laid out as they are, `kitSpeck`).
- **`src/walk.js`**: three.js worked out the place of all 380 things in the scene every frame; what is hidden, or stands at the middle and stood there, is passed over: 39 to 13 us. `tools/walktest.node.mjs` holds every place against three.js's own.
- Boats, birds and wires (`life.js`) ask every other frame which are in the picture. `tidying` costs a third less the first time, its lists the same to the last number. By itself, that is: the airfield's whole making did not get shorter by it (`titletime`, three versions in turn, twice: 1,774 and 1,815 ms before round 29, 2,172 and 2,196 after it, 2,098 and 2,250 now).
- Left: a flight's first frame (40 to 90 ms here, at the press; the display's and the fight's first run are half of it), another sky by the button (35 to 75), an ordinary frame's script (three.js's hand-over of 55 to 110 draws is half of it: only fewer draws help). The deck stands at 190,000 triangles: the islands behind it are 50,000, and their shallows are seen through the water, so nothing of them is hidden.

## Round 30 (WEIGHT): a start that asks nobody, the hall, the way into a flight

- **The page itself comes from the phone at once** (`sw.js`). It used to wait for the network, up to three and a half seconds of black. `tools/poorline.chrome.mjs <joined copy> [<newer copy>]` (a chip that draws nothing; from the tap until anything is seen, ms): 1.5 megabits and 300 ms, 1,350 to 3,640 before, 160 to 310 now; a line that takes the question and never answers 3,800, now 140 to 170; no line at all 3,600, now 260.
  Before the title one question goes out (the page itself) and nothing waits for it: unanswered, the title comes all the same. The very first start on that line, nothing kept: title after 14 to 15 s, of it 2,700 KB sent; not touched.
- **How an update comes now.** The page of before is shown; the newest is asked for beside it, and if it is another one all its files are fetched at once, six at a time (one after the other they were 45 times there and back), kept as bytes. The page asks the worker `newer?`; if all of it is here within four seconds and before the title stands, and nobody has tapped, it begins again with it, once (`sft-newer`). Otherwise the new one is there at the next start.
  So **on a poor line the first start after going live may still be the old version**, the second is the new one. On this machine, busy, the page heard of it only at 4.3 to 5 s and the swap was seen with the limit lifted (`__patience`): title at 9.4 s in place of 5; how soon it is on a phone is not known. The first start after round 30 itself goes live still goes the old way, for the old worker is in charge of it.
- **The hall** (`tools/hallcount.node.mjs [list]`, thing by thing; hangar and choosing alike): 138,000 to 143,000 triangles and 70 draws a frame before, 74,000 and 58 now, to the last bit the same picture (`tools/hallsame.chrome.mjs`, some twenty looks, both ways up).
  From inside, the islands and boats behind its walls are not drawn (`src/hall-only.js`; from above one sees out past the walls, and there they are). Its furniture, 52,000 triangles in one list, is drawn in runs (`src/hall-runs.js`): the list keeps its order, a frame draws the stretches in the picture, 12,600 on the mean in 31 stretches. **In software drawing no time is gained by it** (125 to 165 ms a frame, as much up as down): triangles are cheap there; for a phone's tiles it is an expectation.
  *Tried and thrown out*: the floor's mirror (32,000 triangles, the largest thing left) drawn every second frame while the camera only drifts: at the foot of the legs, where it is sharp, some thirty points moved by up to 38 of 255, thirty times a second.
  *Thought and wrong*: that the clouds were marched there. They have been off since `hangar-works.js` puts `cloudsOn` out.
- **The first frame of a flight** (`missionstart`, turn about with the start of the round, script here, ms): Salt Road 85 and 88, now 73 and 72; Midnight Hold 30 and 30, now 20 and 21; Cold Morning 45 and 45, now 34 and 35; Low Tide 30 and 27, now 19 and 19. The press on Launch 13 to 24 before, under 18 now.
  The north's shadows for the mission's sky (sixteen pieces, one in each of the first sixteen frames) and where rain falls under it are worked out behind the briefing (`layAhead`). A briefing's own ground has the frame to itself while it is laid (`table.laying`): the building ahead waits for it. In Node `look plates.js` is long once a second: that is the stand-in page's `querySelector`, not the game.
  Not looked at: the other missions and the duels.
- **`GL_INVALID_OPERATION: Mismatch between texture format and sampler type`**: the first thing drawn behind the still that throws no shadow, with the shadow's picture not yet on the chip. The draw lost was one of the warm-up's own, never one of a picture; it is put there at once now (`initRenderTarget`). `tools/glerror.chrome.mjs` asks the chip after every draw from the start to a flight and names the thing: nothing refused.
- **The first tap's sound: little gained.** The hiss under engine and wind is made while the title stands, and the clips are asked for a moment after the tap. In Chrome here, turn about, two times four pages: 15 to 23 ms before, 10 to 23 now (the middle 18 and 12); but in a browser's very first page, which is his case, 55 to 66 before and 55 now, for 40 of it is the sound chip itself being opened.
  That stays in the tap: opened earlier, an iPhone might not let it sound, and none was at hand to try.
- **How it ran** ends with the phone's own words: "title after 2.9 s · paint beside · script 120 MB · Apple GPU" (the script only where the browser says it, Safari does not; the painter once the hangar has been open).
- **Memory: nothing won.** What the chip holds in flight, looked through: 129 MB of pictures, 45 of shapes. The two largest, the aircraft's sheets of 2048 (21 MB each), are looked at from close in the films and the photo mode, and the sheet of bumps cannot go into two channels: its third number is the wear of the metal. The hall's pictures are given back already.
  What could go: the shapes' long numbers (`aTint`, `aHouse`: 11 MB, in half the bytes, builders in town, airfield and crew files), reckoned 5 MB. Sounds ready to play are held to 36 MB by `sound-store.js`.

## Round 29 (BEAT): only what is in the picture, and only what can be made out

- **`src/in-sight.js`.** The great still meshes (the airfield's buildings and lamps, walls and rocks, its people, vehicles and parked aircraft, what stands on the ship, the island's far parts, boats, birds, cars and wires, the smoke trails) stay one mesh and one shader each, but their
  list of triangles now lies *place by place*, in each place *the stout bits first and the thin ones last*, and once more with what is stout drawn from fewer corners (`rough`: no corner further than so many metres from its place). A frame says which stretches of the list are drawn: nothing behind the lens, no bar
  thinner than a fifth of a point (`LEAST`), the rough list where its corners are under eight tenths of a point out (`OFF`). Nothing is written or sent again for it; the first stretch goes with three.js's own draw, the rest behind it in one call (`WEBGL_multi_draw`, Safari 15 on; else one each) with
  everything still set. To hang something new on it: `tidy()` its list as it is made (`inPlaces` does it for a builder's jobs), `new InSight(mesh, places)`, and `see()`, `seeOn(matrix)` or `seeRows(table, frame)` once a frame after `lookFrom(camera, height)` (scenery.js calls that first of all in `world.onRender`).
- **Order matters.** Painted faces lie a centimetre before their boards, and from a hundred metres only the one drawn *later* is seen. So what was made one after the other and stands together stays together in its order; first tried without that, a board on the runway came out blank. Panes (`clear`) stay last.
- Triangles, both copies in one minute (`framecost`, 844 x 390): standing on the runway 330,500 to 191,200; across to the apron 372,600 to 253,000; on the way down 332,900 to 221,200; on the deck 229,500 to 202,700; noon in the air 141,300 to 128,500. (`framecost` now prints the triangles really sent, kind by kind: a mesh's whole list said
  117,400 for the airfield's crew, of which 37,200 were drawn.) Sheet's aims (180,000 and 140,000) not reached: what is left is the trees (25,000), the aircraft and its shadow (45,000 with the wheels), and on the deck the two islands behind it (36,000, whose cells are ten points wide already: nothing to thin).
- **The grass's two nearer boxes are not drawn over the paving**: a start from the runway's middle had 2,000 tufts, 42,000 triangles through the dearest corner shader there is, that all came to nothing.
- **Is it the same?** `tools/sightsame.chrome.mjs` draws each of 22 places twice in one page, as it is and with everything drawn: as far apart as two pictures of the same thing (noon: mean 0.02 to 0.7 beside 0.03 to 0.7, moving sea and clouds). `framecost` between two copies: `field across final deck noon dusk storm seat` all under 0.1 on the mean.
- **`framecost.chrome.mjs` with two folders was wrong for the airfield**: the page behind another gets no frames of its own, so its trees and rocks never came (mean 4 to 8). It brings each to the front now. After `fight` in the same run the views after it differ by 2 to 3: leave `fight` out for `samelook`.
- **Smoke trails** (`Ribbons`): all of the pool up to the highest trail was sent every frame, 160 KB for each of the two pools in a hard fight, of which 23 were new. Now the trails written this frame, stretches closer than 200 corners as one: 41 KB in 13 calls (3 before; at 48 corners it was 21 KB in 26); `tools/smokesenttest.node.mjs` holds what the chip has against what is drawn. Light and age in whole numbers of 16 bits. Trails out of sight are not drawn.
- **Shapes are sent ahead** (`src/send-ahead.js`), as pictures were: what comes after the warm-up under something hidden goes 150 KB a frame. The pieces of the first wreck were 600 KB in the frame of the blast. The look through the scene for them is spread over some sixteen frames in flight.
- Two passes that were first drawn in flight (an iPhone's pipeline: round 22) are drawn once ahead: the melting of the sky's mirror, the northern lights. Still late: the freight aeroplane of Slow Freight (18 s in), the hideout's gate in Needle's Eye, the deck in Hard Frost when he starts it within seconds of the title.
- **`tools/hitchhunt.node.mjs [seconds] [mission,mission|all|free] [top]`**: every first thing made to happen in every mission; which frames took twice their neighbours and where the time went, which sent over 300 KB and whose. Left: 256 KB for each of the cockpit's screens as one changes to that view, a town's map of 760 KB in the first second of a mission, the skin's list of
  triangles (170 KB) as he is given a new aircraft. `tools/ordinary.node.mjs`: an ordinary frame's script, function by function.
- **How it ran** (`src/how-it-ran.js`): with "Show frame rate" on, one line under that row in Settings and the pause menu: "Last flight: Salt Road, 6:14 · 59.6 a second · 0.4% late · longest 84 ms at 3:34 (blast), ... · picture step 1 to 3 · held at 30 for 1:20". Fifty billionths of a second a frame. A new kind of event that may be a reason: `WHY` in that file.
- **Read, and left as it is:** the governor. Hot, held to 30: found out in 3.3 s, the picture given back, 60 again at the first quick frame; no to and fro in any of its 225 phones. Stick to picture is one frame, and cannot be less in a page.
- Tried and let go: the 12,600 trees round the airfield in nine places (3,000 triangles less for six draws more); people thinned further (they are too round for it: nothing gained).

## Round 29: what the script holds twice, the painter beside the game, a start that overlaps

- **What the chip has and nobody reads again is let go of by the script** (`src/spent.js`, called from the frame loop only while nobody flies). three.js keeps the numbers of every shape and every picture made of numbers; most were never read again. In real Chrome (`tools/heapreal.chrome.mjs <copy> <copy>`), in flight:
  heap 48.1 and lists of numbers 151.7 MB before, 37.2 and 88.1 now: **199.8 to 125.3 MB**. In Node (`holding.node.mjs`): script 85 + 141 after 9 flights before, 77 + 79 after 76 now, flat. The chip holds what it held.
  Four leftovers went with them: the clouds' tables of the skies made ahead (`leanMap` was missing on that road, 8 MB), the hall's plain lists held by one small function (11 MB), the wood's plan (5), the crew's (2).
  A list asked for after all is fetched back from the chip (`getBufferSubData`: right, but the script waits) and named in `game.spent.fetched`: `holding`, `evening` and `wholegame` fail if there is one. **A new shape that is read or written again later: name its list in `LIVE`, or its thing in `skip` (main.js).** The other jets and his own aircraft are left out whole.
  Same picture dot for dot: `tools/spentreal.chrome.mjs`.
- **The painter beside the game** (`src/painter.js`, `painter-worker.js`; made as a file of its own by `tools/join.mjs`, so only in the joined game). Changing the aircraft in the hangar, all twenty (`tools/changetime.chrome.mjs shots/joined joined hard`, turn about with round 28): script on the way 1,130 to 1,260 ms before, 605 to 640 now;
  the longest frame 229 to 243, now 51; frames over 12 ms 32 to 37, now 12 to 14; painted after 1.3 s, as before (two processors here, all busy). The sheets come as numbers and go up in strips of a megabyte, four a frame.
  **It is used only where it draws as the page does** (`painter-card.js`: both draw a card first). Chrome's other threads cut a clip hard, which put a row of teeth on the VG-31's nose; the byte count said "0.012 on the mean", only the photograph showed it. So **Chrome paints in the page as ever**, and `hard` (clips cut hard in the page too) is how the way is
  tested here: then the sheets are the same (0.0001 of 255 at the most on the mean, `tools/paintersame.chrome.mjs vg31,lb09 hard`). WebKit draws both with one code, so an iPhone should say yes; none was at hand. `Painter.sure` says.
- **The start**: his aircraft was painted (0.4 to 0.8 s) before the scene's shaders were ordered; now they are ordered first and built meanwhile. `BUILD=25 node tools/bootprofile.chrome.mjs <copy> 4 bare` (a chip that takes 25 ms a shader, made up): title after 4,490 ms, now 3,870; where shaders are there at once, the same as before.
  *Tried and thrown out*: painting the first aircraft in the other thread too. On two processors the title came no sooner, and on a slow one it would come later.
- **Pages** (`tools/pagetrace.chrome.mjs [prof] [only=pick]`, the processor held to a sixth): only openings are over 50 ms there; lists slide without a layout. The hangar and the page of choosing had the page laid out several times in the middle of their opening; two of those are gone (style and layout of the page of choosing 147 to 167 ms there, now 93 to 135).
- Left: an aircraft's building steps (5 to 15 ms while the code is cold), the harbour in one step of 22 ms, the first tap's sound (30 ms here, `unlock` in audio.js).

## Round 29: what each point of the picture costs (PICTURE)

- **`pixelcost hot=` takes ten seconds** for every statement of a shader (it took minutes, and four gigabytes: thirty-one statements at a time now, not three), lists the last pass too (`"hot=last pass"`), and has two views on the ship (`deck`, `trap`).
  And the last pass is counted over the finished picture: until now sea and sky were missing in it, so it was taken for black without an edge (265 sums a point over the sea; it is 326, and 432 with a low sun in view). Older tables in this file are too low by that much.
- **Counted a point of the picture** (looks / sums), `speed-start` and now: a fight 16.3 / 1,257, now 16.2 / 1,040; an island at noon 16.6 / 1,234, now 16.4 / 1,058; low over land 19.6 / 2,051, now 19.6 / 1,725; runway 20.4 / 2,087, now 20.1 / 1,653; sea 18.1 / 1,178, now 18.1 / 1,029;
  dusk low over the sea 17.8 / 1,252, now 17.8 / 1,046; storm 17.1 / 1,189, now 17.0 / 1,080; on the ship 19.1 / 2,233, now 17.7 / 1,468; coming in to her 21.0 / 2,067, now 20.5 / 1,561. On the real page, without clouds, the pictures differ by 0.00 to 0.03 of 255, and by 0.09 to 0.13 at noon, where an island differs by which copy is opened first, not by which it is (its sign turns with the order).
  Software drawing does not show it in milliseconds (0 to 20 % less in one run, as much up as down in the next, others at work): counted, not timed, and on no phone. How:
  - **Whatever lies in one place is asked for there and nowhere else**: paint, drains and tracks of the airfield (`base-ground.js`), of the deck (`carrier-deck-look.js`, a third less), the rims of fields, shore, town, the sun's disc, its ghosts in the lens. Write new things so: first a comparison wider than the thing by a point, then its sums.
    `a ? b : c` is no such question: both sides are worked out. A look with the chip's own choice of copy (`texture2D`) may stand in an `if` only where the thing has faded to nothing before the `if` ends.
  - `band()` of the airfield divided by the pixel's width at every one of its 23 calls: `bandK` takes one over it (`inW`).
  - **From the corners of the mesh or once a frame**: the land's haze (`vLeft`; within 150 m, where one triangle reaches from the feet to far off, the sum itself), its sunlight, the air's colour, the town's metres; what hangs on the sun's height alone (`uDayK`: `dayNumbers` in `scenery.js`; `uAirLit`: `airNumbers` in `air.js`).
  - **The sea** asks nothing about a gale where the sky has none (`uSeaM.x`), turns the pixel's patch once for each size of wave (`laid`), and takes one root for the mirrored ray where it took three. How a line of sight runs comes from the corners (`vRay`, `BACK_VERT`).
- **Lamps that are out** (`onlyWhatFalls` in `textures.js`, `lampsaskedtest`): three.js works its whole shine out for every lamp at every point of every lit thing. We have two that are nearly always out (the burner's, the cockpit's: some 245 sums each, by the text), and half of every aircraft is turned from the sun:
  now it is asked first whether light falls there, and what is turned away does not look five times for its shadow. Some 500 sums a point of the aircraft, the cockpit, the stores, by reading the text (`tools/realshaders.node.mjs` writes out every shader as the game hands it over), not by running it: the table above has no such thing in it. To the last bit the same picture.
- **The finest steps' clouds** (taken back before it went live: he was promised that nothing looks worse; round 30 has a way that is as sharp, below): step 0 marched one ray for 16 points, not 9 (step -1 one for 25 of its smaller points). In motion, through the game's own blending, it differs from the old step 0 by 0.09 to 0.87 of 255; the old one with other grain differs from itself by 0.05 to 0.76. It is softer all the same, by 5 to 23 % from point to point (part of it grain): seen side by side three times enlarged, not at a phone's size. With all of the above a frame among clouds costs 27 % less at that step, one below them 17 %.
- **Shadows** at step 0: one drawing for two frames while the aircraft turns by less than half a degree a frame (`steady` in `main.js`): some 20,000 triangles less in every second frame.
- **The glow's first step** weighs only what is brighter than where the glow begins: 180 sums a point of it, 45 where nothing is.
- **Tried and left**: *the last pass at the screen's size over a smaller picture* (`LAST=1688x780` in `sceneryview`): 6 to 15 % sharper than the same step blown up by the browser and nearer to the full picture, but that pass over all the points costs what a step of size gives: only from size 0.9 to 1 is there anything in it. And a picture of 0.91 the size is no secret: 1.8 to 3.1 of 255 off, however it is enlarged.
  *The glow taken down to a quarter at once*: a fifth to a quarter dimmer, and 30 % off round lamps and the sun's road. *Points as bright as their corners' mean left unsharpened*: 5 % of the last pass, but scattered points, and a chip works in blocks. *A tone table of three dimensions*: one look less, but 48 drawings whenever the grade moves.
- **What is left** is spread thin: no statement of the sea or the land is over 3 % of its shader. The next large step for the land is to keep its finished colours (they change with nothing but place and distance) in pictures laid round the eye, a ring for each size, drawn a strip a frame: by reckoning half of a frame low over land. (That reckoning was wrong: round 30.)

## Round 30: rays between the points, a cockpit that asks only for what it has, and why the land's rings are not built (PICTURE)

- **The land's finished colours in rings round the eye: worked out, not built.** I had reckoned "half a frame low over land" in round 29; that was wrong. A ring of N dots across, laid round the eye, reaches N/2 dots away, and out there one point of the picture (844x390 at two to one, 55 degrees)
  covers a seven-hundred-and-fiftieth of the way to it: so to be as sharp ACROSS the view as today's ground a ring needs 1,500 dots at its rim and 3,000 where it takes over from the next finer one, in all directions, for the camera may turn. Measured on real views (`metres` of the land's own shader, drawn out):

  | rings (two pictures of 4 bytes a dot) | memory | low over land, 130 m | 60 m | over the field |
  |---|---|---|---|---|
  | 768 x 5, from 0.5 m | 22 MB | serves 1 % of the land's points | 3 % | 7 % |
  | 1024 x 5, from 0.5 m | 40 MB | 4 % | 10 % | 15 % |
  | 2048 x 4, from 0.5 m | 128 MB | 63 % | 44 % | 43 % |

  And that is with the ground as soft across the view as the patterns are along it; as sharp across as the photographs in it are now, the first two serve nothing at all. Half the land's points low down cover less than 1.1 m (a tenth less than 0.4 m): nearly all of it is nearer than any ring we can pay for. Do not try it again without 100 MB to spend.
- **Clouds: the rays of one frame lie further apart than the points they are gathered in** (`cloudRays` in `LADDER`; `uRays` in `CLOUD_ACCUM_FRAG`). Step 0 marches one ray for 16 points (it was 9) but keeps its memory at one point for 9. Each frame's rays fall elsewhere (`SHAKE`), and a ray counts for a point by how near to it it fell
  (`HIT_K`, `HIT_W`); the curve the memory is read by when the camera moves is a little crisper (`HIT_A`), or longer memory would be softer memory. Every step has it (rays : memory 4:3, 5:4, 6:5): 44, 36 and 31 % less of the march. Counted at step 0: a ray among clouds takes 7,439 sums and 34 looks, one from below them 1,662 and 10: a point of the picture 827 sums and 3.8 looks, now 465 and 2.1 (from below 185 and 104 sums): a fifth of a frame among clouds, a fourteenth below them. At steps 1 and 2 by the same reckoning a tenth and a seventeenth among clouds.
  In flight on the real page, the thirtieth frame of each copy, the upper part of the picture: fine detail 1.00 of the old (noon, a cloud close overhead), 1.01 (heaps from above), 1.02 (dusk among the towers), 1.02 (the same in a turn), 1.01 (storm); from frame to frame it changes by
  2.11 of 255 where the old one did by 2.05, 1.34 and 1.34, 1.97 and 1.97, 3.41 and 3.41, 2.02 and 2.01; steps 1 and 2 beside theirs 0.98 to 1.02 and 1.00, and no livelier. A sky that holds still, as from the runway (sixty frames): 1.00 at noon, 0.98 at dusk, and calmer (0.07 and 0.07, 0.11 and 0.17). It is 1.99, 0.29 and 1.96 of 255 from the old one, which with other grain is 1.72, 0.24 and 1.63 from itself. Four times enlarged a storm's dark lumps are a shade softer
  (drawn without a browser, where both copies' grain is taken out: 0.88 of the old in a storm, where all of that detail is 0.6 of 255; 0.96, 0.95 and 0.99 elsewhere). Of what round 29 did (one for 16 all through, 5 to 23 % softer) nothing is left.
  `cloudfilm.chrome.mjs` is that film. Three of its four numbers matter: apart (beside a copy's distance from itself with `GRAIN=37`), fine detail, from frame to frame.
  *Tried*: letting the remembered picture differ more from the new one: ghosts in a turn. Weighing each frame less (0.045 for 0.068), or letting the rays wander less: no calmer. Clouds close by evened out up to 900 m (560 now): calmer than before, but 7 % softer.
- **The real page's own shaders counted by running them** (`tools/countreal.chrome.mjs`, two minutes for two copies through `shot.sh`): what `pixelcost` never had, the player's aircraft, the cockpit, the glass, a real fight. A point of the aircraft's skin is the dearest there is: 1,700 to 2,900 sums, 15 to 28 looks, on 2 % of the picture in the chase view and 16 % from close by; high up a third of it is the mist between him and his own aircraft (three looks into the cloud: `VEIL_MAIN`).
  From the seat the cockpit is 17 % of the picture, 223 of 742 sums; the glass before him 164 more, sky and sea 486. (The last pass and the clouds are not in these.)
- **The cockpit's inside**: 1,637 sums a point, now 1,300 (dusk 1,864 and 1,525), to the last bit the same picture (at night, at dusk, in a storm and turned aside at noon: not one of 740,610 points differs). It asked every point for what only paint, cloth, metal or a key has; the shade of the pilot's shoulders is asked where the sun is on that side at all, and where he hides it wholly nobody looks for its shadow.
- **What lies all round is asked for a way, not for a way of length one** (`anyLength` in `textures.js`, a word of three.js changed): 60 sums a point of everything lit.
- **On the aircraft no look for mist where no cloud can be**: below the foot of every cloud, over land and sea, and in the hall: and what only the sun does is asked where it falls: with the 60 above a point of the skin takes 1,674 sums and 15 looks low over the sea, where it took 1,884 and 16; high up among the clouds 2,462 and 22, it was 2,544 and 22.
- **A big fight's light, counted** (`views=battle` in `pixelcost`: four kills within a second and a half 150 to 700 m ahead, six flares, five missiles' smoke): a point of the picture is painted 0.46 times over, 235 of 1,216 sums, a fifth of the frame; one kill at 300 m 46 sums, 4 %, at 90 m 370, a quarter.
  Leaving the empty part of a lump's picture sooner: 237 sums a point where it was 235. Taken back. Where the rest of it goes was not looked into statement by statement.
- **Tried by reckoning and left**: the main picture in 4 bytes a point, not 8 (R11F_G11F_B10F): 10 MB a frame less to carry, but its blue has five bits, steps of three in a hundred: up to three of 255 in a bright sky, and laid over each other a dozen times smoke turns yellow where a chip cuts off and does not round. Not without a phone in the hand. (Round 31: with a question to the phone's own chip instead.)

## Round 32: the four-byte picture seen as its enemy would, pictures sent between passes, bursts (PICTURE)

- **The main picture in four bytes** (`lightFormat`, Round 31), gone through once more, since nobody has seen it on an iPhone:
  - *What a small float cannot hold.* Read back from 23 staged moments, the sun at noon, dusk and dawn and lightning among them, and the four pages (`lightlook.chrome.mjs` says it for each): nothing under nought; the lowest 0.0005 in flight (it is exact down to 0.00006; 0.02 % of the briefing table is darker than that), the highest 5,836, the sun's disc at noon looked right into from 6 km up (it holds 64,512; no sky's sun can be brighter than 7,600), the hall's lamps 620, a burst 41. *No number at all*: three points beside a parked aircraft, a sliver whose normal is nothing: black there in eight bytes as well. Mended (`zeronormals.node.mjs` finds such shapes).
  - *Alpha*: whoever reads the picture (the glow, the last pass, the eye that measures the light) takes `.rgb`; no blending asks for the alpha of what is drawn into. Nobody copies out of it (`copyTexImage`, `blit`); a photograph is taken from the canvas. The warm-up draws into a copy of its kind.
  - *Hangar, choosing, table*: as a tile does it 0.18 to 0.26 of 255 from the eight bytes, no colour moved by 0.01. The 0.6 to 1.2 darker of Round 31 was this machine's own way, rounded down at every layer, which `askChip` turns away.
  - *A pass broken in the middle* (a chip out of room for triangles puts the picture away and fetches it back) rounds once without the shake. Drawn so for the whole picture (`WAYS=near,bare`): at 25 times the contrast faint bands in the blue of a misty sky, 0.2 of 255; nothing at 6 times.
  - *Forced on, on the real page* (`lighttrips.chrome.mjs`: title, flight, upright and back, sizes 0.6 and 1.12, kill camera, photo mode and its shutter, replay): the right kind and size at every one, nothing broken. A context taken away begins the page anew, as ever.
  - `askChip` lays its layers on in both kinds now and wants the small one within a step of the large; it is asked while the start's words stand ("Growing the clouds"), before any picture. The shake's shader is ordered with the other passes.
  - Off for everybody, should his phone show it wrong: `return null` as the first line of `lightFormat`.
- **What changes in flight is sent between passes** (`renewed`, `sendRenewed` in `textures.js`: the crew's joints, the seat's screens, the skyline in the sea, the rain on it). three.js sends a picture when a shader first asks for it, in the middle of the scene, and a phone's chip may then have to put the half-drawn picture away with its depth and fetch it back, some 30 MB.
  In 240 frames 280 times over the airfield and 100 times from the seat; now never (`WHERE=field` or `seat`, `MANY=240 passes.node.mjs`, which says so at its end). Whoever changes a picture in flight says `renewed(t)`, not `t.needsUpdate = true`.
- **Bursts and smoke** (`effects.js`): what is one and the same all over a puff (its tone, where its two pictures lie, how far it has melted and cooled) is worked out at its corners. `countreal only=burst,fight,after`: a burst right ahead 694 sums a point of the picture, now 589, a fight 208, now 189, what is left after two seconds 118, now 117; looks as they were (6.25 in the burst).
  The same picture: 53 moments of `firelab` (dusk, night, noon, columns, sea, rounds, trails) differ in one point by one step of 255; on the real page three of four views to the last bit, the fourth but for the northern lights, which come in when they are ready.
- **framecost's two copies**: islands differ by 0.1 (worst block 3.3) between the page drawn first and the one drawn second, also for one and the same copy. Swap the copies before you look for it in your own work: first against first here 0.002.

## Round 31: what is carried to and fro, the sun's veil, plain sky, the mist on the aircraft (PICTURE)

- **Every pass of a frame in its order, and the megabytes it carries**: `node tools/passes.node.mjs [list]` (the real game in plain Node, half a minute; what is fetched before a pass, put away after it, and which of the frame's own pictures it reads. Reckoned from how a phone's chip works, measured on none).
  No pass fetches a picture it paints over whole: that was done in earlier rounds. What is carried is what is written and read. 1688x780, free flight at step 0, a frame: `speed-start` 58.2 MB, round 30 53.2, now 50.3, and **34.6 where the phone's chip passes the test below**. How:
  - **The main picture in four bytes a point, where the chip is good for it** (`lightFormat` in `textures.js`; it is 30 of the 53 MB: written once, read whole twice). R11F_G11F_B10F has steps of 0.8 to 3 %. So all of the finished scene is shaken by half a step in the same pass (`World.finish`, some 20 sums a point: in the mean every shade is what it was),
    and it is used only where forty layers laid over each other, each thinner than half a step, all arrive (`askChip`, once for each version of the browser, kept as `light`): on a chip that blends in the more exact memory of its tile and rounds once, as it is put away. One that rounds at every layer keeps eight bytes. **This machine's does (it rounds down, too), so here the game runs as before; what an iPhone answers nobody knows yet**:
    `world.light` says it (null: eight bytes). `?light=small`, `cut` (rounds down) or `full` whatever the chip says. `askchip.chrome.mjs` asks this machine's.
    Whoever draws into `world.hdr` by himself calls `world.finish()` while it is still the picture drawn into.
    `lightlook.chrome.mjs` draws ten moments five ways: as a tile would do it 0.27 to 0.44 of 255 from the eight bytes (which are 0.04 to 0.38 from themselves two frames later), the whole picture's colour moved by 0.03 at the most; five times the contrast shows no band in the skies of dusk, night and mist. Rounded down at every layer, the worst there is: 0.3 to 0.9 darker, bluest worst.
  - **Shadows** in 16 bits, not 24 in four bytes (1.2 mm a step, and 46 mm of slack are given), and the picture that has to be beside them is no longer drawn into (`shadowPicture` in `main.js`): 2 MB a drawing, it was 5. **How far off the clouds are** in two bytes, not eight.
- **After a cut** the clouds have a ray for every point for fourteen frames (`FIRST` in `world.js`), until a new frame weighs no more than it does ever after, from a picture held ready (2 MB): those frames differ from `speed-start` by 0.01. For a dozen after them fine detail at noon is 3 % less, then as in round 30.
  `AFTER=1,4,14,16 cloudfilm.chrome.mjs <A> <B> <folder> cut,cutseat,cutdusk`. (framecost's photograph was no cut: a hundred and twenty frames drawn with nothing had emptied the clouds' memory and nobody had said so. It says so now.)
- **The last pass** 326 sums a point over the sea, now 285; with the sun in the picture 354 to 382, now 270 to 298. The sun's wide veil is laid on in the glow's last small picture, whose corners ask how much of the sun shows, as the last pass's own do (`SUN_VERT`); the sharpening is by brightness alone, so four of its five looks are wanted as one number, not as a colour (0.03 to 0.11 of 255); the grain's dice say their third number once.
- **Plain sky** cost 531 sums at noon, now 369; at night 681, now 485; at dawn 502, now 416; at dusk 317, now 301. **A third of it at noon were two thin lines of far aircraft**, worked out at every point; so were the ring round the sun, its narrow glow, where in its patch a star stands before it was known whether there is one, the flakes of a mackerel sky where there are none. `pixelcost views=sky,skydusk,skynight,skydawn` looks up; every view before had the horizon in it, and nobody saw this.
- **The mist between the eye and the aircraft** (`VEIL_MAIN`) is asked once for the whole aircraft by the probe (a second dot: how thick on the way to its middle, and how that changes over each metre), and only where the map has cloud near (`World.cloudNear`): up high a point of the skin takes 1,599 sums and 14 looks, it took 2,388 and 21; from close by (`behind`) that is a ninth of all solid things.
  *Tried*: the same from the script (`World.cloudAt`): it knows nothing of the fine noise, and under a storm's deck the aircraft stood in mist where there is none. `mistlook.chrome.mjs`.
- **Foam** is asked for only where a wave has broken: 11 sums a point of the low sea.
- **Counted a point of the picture**, sums, round 30 and now (looks as they were; the clouds and the aircraft are not in it): fight 1,040, 952; noon 1,057, 1,002; low over land 1,730, 1,685; runway 1,642, 1,588; low over the sea 1,029, 964; the same at dusk 1,046, 952; storm 1,080, 1,043; on the ship 1,487, 1,422; looking up at noon 884, 656, at night 954, 717. Milliseconds here showed nothing either way.
- **Read and left**: the clouds' march (the largest statement is 6 %; what repeats in it a compiler finds by itself), the land (3 %).

## Round 24: only mending

- **The error line stays silent where nothing is wrong** (`src/error-book.js`): the graphics taken from a page put aside, or in the first five seconds after he came back to it, are not written down, nor what comes of it (every shader "fails" then); "ended without a word" is told only when the page begins again within 45 seconds
  (Safari loads a page it had to close again by itself; one swiped away from the open apps is begun later); a sound called off and a wish the phone refuses (`AbortError`, `NotAllowedError`) are no errors; a start without a signal no longer leaves "the joined files did not start" behind. `evening.node.mjs` puts the page aside in a flight, takes the signal away, flies on, and wants the line empty at the end.
- **An update** (`tools/swupdate.node.mjs <the version he has> [the new one]`): the real joined files of two versions in a stand-in store: round 22's to round 23's passes at every point. Run it after `preload.mjs join`, before going live: `node tools/swupdate.node.mjs origin/main`.
- **What the chip holds** (`node --expose-gc tools/holding.node.mjs [more flights]`, `LIST=1` for whose picture each is): counted just after each of 32 flights on an iPhone's screen, 129 to 131 MB without the hall's, flat from the third on; shapes 44 to 46 MB, script 82 to 87, listeners 523 throughout. Some four seconds after a flight the hall's pictures (10 MB) are laid ready, and given back as the next begins.

## Round 23: errors kept, an iPhone's Safari, a mission's sky ahead

- **What goes wrong on his phone is kept there** (`src/error-book.js`, `game.errors`): the last ten errors, each with its time, what was going on ("Salt Road 3:34", "in the hangar"), where in the scripts and how often; everything thrown and not caught, every broken promise, **every `console.error`** (so use that only for what is
  really wrong, `console.warn` for the rest), the graphics taken away, and a page that *ended without a word*: a phone short of memory closes a page in front of its player with no error at all, so a mark is left every ten seconds and wiped as the page goes; one found at the next start tells of it. Shown as one line under "Show frame
  rate" (Settings and the pause menu, Picture), while there is one: "2 errors: 12:41, Salt Road 3:34: TypeError: ... [MY7Q 3:188213]". Pressing "On" again goes on to the one before. Nothing leaves the phone; after three weeks they are forgotten. `node tools/where.mjs MY7Q 3:188213` says which source and line that is (on the version he played). A part's own: `game.errors.note(what, error)`.
- **An error in the moving of things no longer stops the picture** (`slip` in main.js): it used to end the frame before anything was drawn, and one that came in every frame froze the game for good. The frame is drawn all the same, he can pause and leave; after two seconds without one good step he is told to.
- **A mission's sky is laid out behind its briefing** (`layAhead` in scenery.js): the shadows on every island, town, house and on the airfield, and what the aircraft mirror, a piece a frame while nothing of the world is in the picture (`game.hid`: a page, the table, the hall). `node --expose-gc tools/missionstart.node.mjs [seconds] [mission]` times the first frames of a mission and names what is in them. Cold Morning (dusk to dawn, this machine's milliseconds of script, everything run for the first time): the press 128 to under 30,
  the flight's first frame 243 to 123 (a third of it the test's own slow page), the end of the film 179 to 46.
  With it: the villages, the hidden harbour and the viaduct are built behind the title, one a frame (each was built whole as he came within 15 km), so are the places of cloud on the hills (`capsAhead`); and an island's shadows for a sky are worked out in lengths (`shadeSteps`), 3 to 6 ms each, where Harrow alone was 20 to 40 in one frame, behind the title and in a briefing's first second. A friend's close shape (`middle` in friend-shape.js) stops for breath in its last steps too: 25 ms its longest piece, now 11, the shape the same.
  Leaving the briefing lays the menu's sky again the same way. `tools/skyaheadtest.node.mjs`: every number of shade the same as when it is put up at once.
- **The first picture in pieces** (`orderFirst` in main.js): the start's 56 pipelines were asked for with the title's first picture and the frame after it (read from the code; the old count began after that picture), behind the still; now by one thing at a time, each as soon as its own shader is built, while the others still are: 11 in a frame at the most (`pipelines.node.mjs title`, which counts from the first draw on now; round 22 hooked on after the first picture and saw only 31 of it). A second start, with every shader there at once, waits some six frames longer for its title.

### An iPhone's Safari: what it does otherwise, and what ours does about it

Read through our code for each (round 23; written from what is known of WebKit, no iPhone was at hand). *Mended* is in `src/phone.js` unless it says otherwise; `tools/phonetest.node.mjs` plays them through.

| What | State |
|---|---|
| Sound begins only from a touch; **a controller's button is none**. He starts with his PS5 controller: the whole game was silent, and one line said so for two seconds in flight | *mended*: "Tap the screen once for sound" stands at the foot of the screen until it is touched |
| A call, Siri or an alarm takes the sound away (`interrupted`) with the page still in sight, and it does not always come back by itself | *mended*: the flight pauses, the sound is asked for again every two seconds (`Sound.rouse`) |
| Headphones pulled out stop the music's `<audio>`, not the effects | *mended*: it goes on within some seconds (`Sound._stopped`) |
| The ring switch silences Web Audio | was safe: `audioSession.type = 'playback'`, asked before the context is made |
| `flat` values are taken from a triangle's last corner in WebGL, the first in Metal: WebKit turns every triangle round on the chip, in every frame, for every draw with one (smoke, flames, enemies' coats, wounds, posts) | *mended*: `WEBGL_provoking_vertex`, first corner (ours are the same at all three) |
| Numbers of a shape that do not begin on a fourth byte are copied | was nearly safe: 85 lists of 1,378, 1.2 MB of 42, once each; none that is sent anew in flight (`tools/metalwise.node.mjs list`; the biggest are the shades of towns, two bytes a corner). Pad to four when you write a new one |
| Pictures read in low precision where a shader does not say | *mended* for the full-screen passes (`Pass` in textures.js); three.js says it for all others |
| Values from corner to point (some 30 fours), pictures (16), numbers told (1,024 fours) | was safe: at the most 18, 14 and 82 in the 118 shaders of a flight (`tools/metalwise.node.mjs`); 15 is all WebGL 2 promises, so do not add to the first |
| Pictures of 32-bit floats cannot be smoothed there | was safe: only the crew's bones are such, read point by point |
| Blending into half floats; no `EXT_float_blend` | was safe: nothing blends into 32-bit floats |
| The pipeline is built at the first draw | round 22, above |
| Its clock counts whole milliseconds | was safe: the pacer, the beat and the governor were run on such a clock, 60 stays 60 |
| 30 a second when hot or saving power | round 22 |
| 2D canvases have a limit of their own for the whole page | was safe: the painter's are given back at once (`width = 0`) |
| **What a page has saved is thrown away after seven days without a visit**, unless it is installed | *mended*: it is asked to be kept (`storage.persist`) after the first flight; installing it is still the safest |
| A finger down twice on one spot brings up the magnifying glass, one from the edge turns the page back | *mended*: on the flying's buttons and the picture the touch is dealt with (`touchstart`) |
| No full screen for a page, no `vibrate`, no `requestIdleCallback`; rumble only through the controller | was safe: asked for before use, the button is hidden |
| The page put away and shown again, also from the back-forward cache | was safe: paused, record and settings written as it goes; the sound is now asked for again until it is there |
| The graphics taken away while it was put away | was safe (round 13): it starts again by itself after four seconds; now noted |
| The controller goes (its battery, out of reach) | was safe: paused (`gamepaddisconnected`); its state is read afresh in every frame |
| The screen goes dark when only a controller is touched | was safe: `wakeLock`, asked for again as the page comes back. An installed page before iOS 18.4 did not get it: no way round but touching the screen |
| Sounds asked for in parts (`Range`) from the saved copy | was safe: sw.js answers with the part |
| New words of the language (iterators' `map`, `withResolvers`, `groupBy`, look-behind) | none used; the joined files are made for Safari 16 |

## Round 22: what is built at a first draw, and a phone that is hot

- **An iPhone builds a shader twice over**: once when it is linked (ordered ahead since round 16), and then its *pipeline*, at the first draw that asks for it: the shader together with how the shape's numbers lie, what the picture drawn into is made of and how colours are mixed. (That is how WebKit's
  way from WebGL to Metal is known to work; it was not timed here, there is no iPhone.) `node --expose-gc tools/pipelines.node.mjs [list] [hall]` counts them in the real game in Node, by the frame each was first asked for:

| pipelines first asked for | before | now |
|---|---|---|
| behind the title, the most in one frame | **50** (the warm-up's one frame with everything in it) | 3 |
| in the first frame of the first flight | 8 | 0 |
| later in the flights (pools that had been empty) | 4 | 0 |
| as the hall where the aircraft is chosen is first seen | 9 in one frame | 2 |
| as the briefing's table is first lit | the table's 26, as its pieces came | 0 |

- **`src/warm-bits.js`** takes the place of that one frame (`warmUp` in main.js): each thing in the scene is drawn once, by itself, two new kinds a frame, into a picture of 16 x 8 points of the same make as the real one. An instanced pool with nothing in it (`count` 0) is given one for that draw, or it would draw nothing and
  build nothing until its first shot. It runs after the shaders are ordered and the pictures sent, behind the title and behind a page or a briefing, never in the hangar (other lamps burn there). On the real page (`tools/warmseen.chrome.mjs`, 06:21): 310 things in 86 frames, no error of the page or of WebGL, the pictures before, among and after them whole. The hall's pieces are drawn so one by one as they are made (`alone`, asked by hangar-room.js), the table's, a scene of its own, after everything else (`warmTable` in main.js). **Put a pool into the scene at the title or on `'ahead'`: what comes with its first shot is built then.** `tools/warmbitstest.node.mjs`.
- **A thing whose shape is still to come is left out of every order** (`shapeless`): three.js builds another shader for a shape without numbers. So the longest shader of all, the great island's ground (86,000 letters), and the gorge's were each built twice behind the title, once for nobody. 118 shaders after the title, 125 before.
- **A hot phone**: from some heat on iOS gives a page every second beat of its screen and no more. The governor had measured 60 as the game began, so it took 33 ms for slowness, went down to its coarsest step for nothing and stayed there for the rest of the flight. Now: every frame 33 ms, a third of the work and
  not a moment quicker: it is the phone that holds back, after 3.3 s the picture is given back, no finer than it was (half the frames are half the heat), and at the first frame quicker than 26 ms 60 is the aim again. A frame of 50 ms says that it is a slow phone after all (one held to 30 is late by 33, never by 17). In a pause
  it is known within a second. The pause menu's line (with "Show frame rate") says "phone held at 30". `governortest`: 225 phones that are only slow, none taken for a hot one.
- **Is it the same game at 30?** `node tools/halfrate.node.mjs`: the same stick for the same seconds at 60, 30 and 20 a second ends within 3 % of the same place, at the same speed (2 %) and nearly the same heading (7 degrees at the most, in the hardest turn); fourteen fights of a minute at each rate: kills 6.9, 7.0, 6.7 a minute, their missiles 5.7, 6.1, 5.1, the same time near somebody. `HZ=30 node tools/weaponfairtest.node.mjs`:
  every rule of a fair missile holds.
- **One flight of forty minutes**: `node --expose-gc tools/longflight.node.mjs [minutes]` flies it (from island to island, fighting in between), counts the chip's pictures and shapes, memory, listeners, clocks and things in the scene every five minutes, and goes through every list that can be reached from `game` for one that only ever grows. Round 22: pictures 133.8 MB after five minutes, 135.1 after forty; shapes 46 and 52 (as at twenty: the land's close pieces); script 86.7, 90.7 at twenty, 95.0 (that is the test's own notes, a megabyte at each count: `WHO=1` names who made what is still held; nothing among the game's 3,157 lists goes on growing); 376 things, 506 listeners, no clock left over, no shader built; a frame of script 3.9 ms at the start and at the end.
- **Counted a point of the picture**, round 21 merged (looks / sums): fight 15.4 / 1,131, noon 15.9 / 1,242, low over land 19.6 / 2,149, field 20.5 / 2,139, sea 16.3 / 1,129; clouds' own picture 32.4 / 6,269 among them, 11.5 / 1,609 from below. 60 draws and 133,000 triangles in a free flight; choosing an aircraft 82 and 225,000 (195,000 in round 20).

## Round 21: the game in nine files (`tools/join.mjs`, `game/`)

- **What a player's page starts are joined files**, comments out: nine at the start, 1,389 KB (291 scripts, 2,234 KB before), four of them and 382 KB before the game begins (51 and 561). The sources stay as they are: on localhost (every tool and test here), with `?src=1`, or when there are no joined files the page
  starts `src/main.js` as ever, by the list and the import map in `src/sources.js`. `?joined=1` starts the joined ones on localhost too.
- **`node tools/preload.mjs join`, once after the last merge and before going live.** Without `join` it writes only `src/sources.js` (after adding, removing or renaming a script). With scripts changed since, that same run takes the joined files off the page (`window.__joined = null`), so a player gets the sources, slower but right, until they are joined again; `tools/loadlisttest.node.mjs` fails then (on a bot's own branch, `r21-...`, it only says so).
- **How they are cut**: `core` (what main.js imports outright), `flight` (the first `Promise.all` of import()s in main.js, and the shapes' little module), `menus` (the second), and one file each for what comes when it is wanted. The library and the ground's long numbers are cut off by themselves, so an update
  does not bring them again. A later file counts on the ones before it, so nothing is packed twice and there are no small shared files. `tools/join.mjs` reads the two `Promise.all`s: keep each `import('./name.js')` written out.
- **Two versions can never be mixed.** A file's name says what is in it and in all it asks for; a page names the files it was made with (`window.__joined` in its head). `sw.js` keeps a page as the one for playing with no signal only once every file it names is there, and leaves the files of the page before it for whoever
  has that one open; `game/` holds the files of the version that is live beside the new ones (from `origin/main`, as git knows it here). All of them are fetched a few seconds after the title.
- **If one is missing or does not run** the page goes to `?src=1` by itself, once (`window.__sources` in index.html: a file that does not come, one that cannot be read, a part that fails before the title is whole). With no signal it says so and a tap tries again.
- **Measured** (`loadscripts.chrome joined src`, the real page; set-up begins, ms): first start on 10 megabits and 70 ms 648 against 1,009 from the sources, on 4 megabits and 100 ms 1,195 against 1,645. Second start 266 and 285 on the good line, 330 to 430 on the slow one (one of 1,515, its files read by 297): one thing is asked of the
  network, the page. (The sources are not kept any more, so theirs, 0.8 to 2.3 s, says nothing of round 20, which kept them: 3.0 and 3.5 s on a far busier machine.)
- **Tests**: `begintest` (which scripts the page starts, and every way it can go wrong), `swtest` (the worker, from round 20's store on), `loadlisttest`; `JOINED=1 node tools/wholegame.node.mjs` and `JOINED=1 BUILD=60 node tools/evening.node.mjs` play the joined files through whole evenings in Node; in the browser `hurry.chrome` (the start,
  a hurry, lost graphics, a missing file), `apptest` and `loadscripts.chrome joined src` (both starts on a phone's line).
- `node tools/join.mjs one <folder>` makes a single file of it all, with its page and worker, for a place that takes few files.
- **Who is new in the scene is asked by who they are, not by how many** (`known`, `fresh` in main.js): a mission's own things that came as another's had gone were no more than before, so nobody ordered their shaders and the first frame of the flight built them.
- **Putting an aircraft together ahead** (`evenWalls`, `matchFlank` in jet-mount.js, `openings` in airframe-kit.js) reads the numbers themselves, not by `getX`: a third less script for all twenty, the same to the last bit.
- **The governor keeps two steps**, one for up high and one for low over the land (`_cross` in governor.js; remembered from visit to visit, `gov-land-<choice>`). Coming down it goes to the land's step after 0.2 s, where every descent cost one to two seconds of late frames; up again it is back at the finer one after three
  seconds, where it climbed a step every five and often stayed coarse for the rest of the flight. What failed on one side says nothing of the other. A made-up phone that needs 16 ms for a fight at full looks: over the sea after a low run step 0.4 on the mean, 4.0 before; late frames about the same.
- **What a mission brings is there when its briefing has been read** (`Ahead.step(free)`): the work ahead got one step in seven frames, also behind the briefing's table where nothing of the world is drawn; a ship of ninety steps was not done in ten seconds, so "Long Swell" built her deck in its first thirty frames,
  50 frames over 12 ms here, 15 now. Behind an opaque page and the table every frame has five milliseconds for it, and the mission's own ship and station go first.
- **Counted a point of the picture**, round 20 merged (looks / sums): fight 15.4 / 1,128, runway 20.5 / 2,136, low over land 19.6 / 2,115, sea 16.3 / 1,123: as before the round. A point of the clouds' own picture (a ninth of the points at step 0): among them 32.4 / 6,231, from below 11.5 / 1,607. Smoke and fire fill 0.8 of a screen at the very worst (`weaponfill`), 0.1 as a rule.
- `worstfight garbage` says 42 KB a frame, 25 in round 12: most of the new ones are V8's boxed numbers in code not yet compiled (`bendWake` makes no object at all); Safari has no such boxes. Read that list for objects, not for its sum.

## Round 20: the menus, the table, and a start that does not ask

- `node --expose-gc tools/wayin.node.mjs` goes the way a finger goes (title, main menu, missions, briefing over the table, which aircraft, back, free flight, take off): draws, triangles, script, long frames, shaders and pictures for every place, then the same way twenty
  times over and what is left of it. Two minutes on a busy machine; `ROUNDS=4 NOFLY=1` one.

| Place (draws; triangles, shadows counted) | before | now |
|---|---|---|
| title, main menu | 51; 120,000 | the same (the world behind it) |
| the list of missions, free flight's page | 50; 113,000 | **0**: they are opaque, and nothing is drawn or moved behind them (`pages` in main.js: a new opaque page belongs in it) |
| the briefing table | 39 to 63; 87,000 | the same. A point of it costs 100 to 750 sums and no look at a picture: less than half of the title's |
| choosing an aircraft (the hall) | 82; 195,000 | the same, but its first frame: 12 MB of pictures sent, one shader built and 70 to 95 ms of script at every visit; now 0.2 MB, none, under 12 ms |
| the first flight from there | one shader in its first frame (the hall's painted wall) | none |

- **The hall's pictures** (12 MB) go to the chip behind the title, one at a time, stay while he is in the menus, and are given back as a flight begins. The aircraft's shadow on its floor is worked out once an aircraft.
- **Twenty briefings and choosings, ten flights**: nothing left on the chip, in the page or listening; script +0.4 MB.
- **An early Fly waits** (`holdOn`, `hold` in main.js): pressed while the shaders are still being built it used to stand on one frozen frame with all that was missing in it. The title's picture stays, "Getting ready" with a bar that moves lies over it, nothing of the flight moves, and it begins from
  its first moment once they are built (six seconds at the most; `game.held`). `BUILD=60 node tools/evening.node.mjs` plays a chip that takes 60 ms a shader.
- **Every source has an address that says what is in it** (`src/hud.js?h=...`, by the import map). The worker handed the kept ones out by it in round 20; the joined files have taken that over (round 21). (The page itself had three and a half seconds to come until round 30; now the saved one is shown at once.)
- **The menus come after the first picture** (`late` in main.js): at the top of main.js they brought the twenty aircraft's numbers with them: 73 scripts, 589 KB before the game began, now 50, 549. (`wanted` stands in shell.js as well as in menus.js for that.)
- **The first thing seen** is the title's name over a still of 10 KB that moves slowly (`#first` in index.html), one answer of the network after the page; it was a black page with a line of words until the world was drawn. `showTitle` lets it go.
- **A browser remembers 250 files of a page** and no more unless it is told to: with 280 scripts the last ones were never kept for playing with no signal. The page asks for 2,000 now, and what is on the list is kept in any case.
- **Putting an aircraft together ahead** had one step of 100 to 170 ms (`mountAircraft`: what each of its shapes needs worked out once): a shape at a time now (`mountSteps`, jet-mount.js), the longest 5 ms once warm, the shapes the same to the last bit for all twenty; and 7 ms a frame while he waits
  for it, not 3. Left: `gearSteps` and `cockpitSteps`, 35 and 50 ms.
- **When the graphics are gone for good** (an iPhone takes them from a page put aside and often never says that they may be had again) the game starts itself again after four seconds in front of his eyes; it used to ask for a tap.
- **Counted, and nothing to be done**: no canvas is held once its picture is on the chip (the aircraft's two of 2048 give theirs back); on an iPhone's screen the chip holds 177 MB at the title, 189 in the hall, 176 in flight, and with the script's lists and the sounds some 430 in all. What is made behind the title
  (towns, field, north, skies, shapes) each has its own few milliseconds of a frame; one allowance shared among them was tried and showed no gain.

## Round 19: what a hurry costs, and the last pass again

- **Whoever pressed Fly a second after the title** flew through what the title had not finished: the other skies (clouds, hills' shadows, colours: 86 to 120 frames of the first eight seconds over 12 ms of script here, the longest 102) and the hangar's showroom (built by the clock, 2.5 s after the
  start, with a shader). Now the skies this flight has no use for are put aside until it is over or paused (`aside`, `hold` in `scenery.js`; one that is asked for after all comes back at once), and the showroom waits until nobody flies: 21 frames over 12 ms, the longest 30.
- **Five shaders came 14 s after the title** (the showroom's: made at 2.5 s, but ordered only once everything else behind the title was finished). What comes into the scene has its shaders ordered within a second now (`newcomers` in `src/main.js`); the heavy frame with everything in it still waits its turn.
- **The first picture of all** waited for 58 shaders one after another in one frame, the start's words frozen on the screen. 53 are ordered ahead now (`orderPasses`, `orderFirst` in `src/main.js`): the clouds' and the last pass's while the other scripts still come, the scene's just before
  the title goes up, and it goes up once they are built (three seconds at the most; `game.orderedFirst` says how long it was; `?noorder=1`: as before). For the count of lamps to be right the seat's lamp and the fight's things must be there first.
- `node tools/evening.node.mjs`: the real page in an order nobody plans: Fly at once, another aircraft from the hangar, a mission lost and begun again from the report and from the pause, the hangar, a third aircraft, the next mission. No shader after a flight's first frame, nothing thrown, the aircraft he chose.
- **The last pass** had come to 363 sums a point from 295 (what stops specks and stitches, worked out for red, green and blue): on the brightness alone now, 324, the picture 0.03 to 0.15 of 255 from what it was. **New work there costs every point of every view: do it on one number, not three.**
- **Counted a point of the picture** (looks / sums), round 18 merged as this round began, and all thirteen branches laid together at 04:26: storm 17.0 / 1,239, now 16.9 / 1,193; runway 20.9 / 2,238, now 20.6 / 2,145; low over land 19.8 / 2,236, now 19.6 / 2,132; sea 16.9 / 1,191, now 16.3 / 1,119;
  a fight 16.0 / 1,198, now 15.4 / 1,128. Before the game begins: 50 scripts, 544 KB as sent.
- **How thick the haze is on the way to a piece of land** hangs on its height alone: the corners of the mesh say it (`vHazeK`), 36 sums a point of the land less.

## Round 18: a tenth to a fifth off every view, the governor's steps, what is held

- **Counted a point of the picture** (`pixelcost`, looks / sums), all of round 17 merged and after: storm 19.1 / 1,419, now 16.8 / 1,223; runway 24.7 / 2,668, now 20.8 / 2,070; low over land 21.8 / 2,356, now 19.7 / 2,040; sea 17.6 / 1,192, now 16.6 / 1,096;
  a fight 16.9 / 1,190, now 15.9 / 1,107. The same picture drawn both ways differs by 0.01 to 0.06 of 255. How:
  - **The last pass** (451 sums on the runway, now 352): the exposure was multiplied in at every one of its looks and divided out at the end; each look's brightness was worked out twice; what is straight across the picture (corners, warm air) comes from its
    vertex shader; and the four extra looks along an edge are asked only for what is an edge, not for grass and rock (`edge` from 0.68, was 0.62: grain is 0.7 at the most).
  - **The rain's curtains** (`storm.js`, 5 looks and 264 sums, now 2 and 67) and **the clouds on the hills** (`sky-caps.js`, 4.3 and 244, now 2.7 and 106): what hardly changes across them (the sky's colour, the air before them, the broadest folds) is worked out at their
    corners; a curtain is a net of 16 by 4 for it. **Whatever hangs in the air and is soft can be done so.**
  - **The airfield's levelled ground** (`inField`, `onField`): meadow, heather, rock, shore and relief were all worked out under the runway and then painted over by `base-ground.js`. New things for the grass there go into `GROUND_MAIN`.
  - **Nought is not worked out**: the sea's veil, the bed of the sea and foam above the water, the shore above 14 m, clouds before land that lies under them, evening air by day (`airColor`, `airBefore`, `valley` say so in their first line).
  - `band()` (24 times a point of the runway) is one overlap instead of two edges.
- **The governor's steps, every one drawn beside step 0** (`skysoft`, a phone's own points, the middle of its picture; difference from step 0 of 255 inside a cloud at dusk, and at noon below them):

| | difference | what a cloud point costs |
|---|---|---|
| four looks at the light instead of five | **7.2**, 1.3 | 1 % less |
| three | **26.6**, 2.6 | 2 % less |
| the clouds' picture 1/16 of the points; 1/25 | 0.2, 0.6; 0.6, 0.8 | the same (but there are fewer) |
| the light held over every second step | 0.5, 0.4 | 3 to 7 % less |
| strides 1.4; 1.6; 2.0 times as long | 1.1, 1.1; 1.5, 1.4; 2.3, 2.4 | 20 to 40 % less, inside a cloud |

  So the light's looks were the ugliest saving of all: the inside of a cloud went from mauve to orange as a phone took a step down, and back as it came up. They are five at every step now, the coarser picture comes first (1/25 from step 2) and the strides grow
  only from step 3 on, where the picture is smaller anyway. Step 2, where a phone begins, costs 0.84 of step 0 (0.88 before) and has the lumps of step 0 in its clouds.
  In the browser (`tools/steps.chrome.mjs`, one minute, staged pictures): from step 0 to 8 the light in a cloud at dusk stays the same, and what is lost is fineness alone, seen from step 6 on.
- **What is held on an iPhone** (`node --expose-gc tools/holds.node.mjs`, the real page in Node with a phone's screen: hangar along all twenty aircraft, five flights, and all of it again): on the chip 232 MB at the most (in the hangar, two aircraft's
  sheets of 85 MB among it), about 170 in flight; the script's numbers and lists some 170 (80 of them large lists: the land's pictures unpacked 14, the clouds' maps of seven skies 21, their noise 8); sounds ready to play 36 at the most, by their own ceiling. Some 430 MB, less than half of what an iPhone
  allows, and **the second round leaves nothing more behind than the first** (shapes -0.5 MB, pictures 0, script +2). Not in it: what the browser itself keeps (shaders, the pictures as it decodes them).
- **The hangar's first frame**: its hall's shaders were all built in it, some twice (every shader is built for a count of lamps, and the hall's look round itself, `_look`, has none). They are ordered behind the title (`_order` in `hangar-room.js`): 185 ms of script here in that
  frame, now 75. What is left are 13 MB of pictures, sent again at every visit because they are given back on leaving.
- **What the title still brings after it has settled**: some 14 s in, five shaders with what is built late there (`order` takes them, a few a frame). Every picture the title has under one sky, seven minutes of it: 46 heavy moments, the longest frame 51 ms on a busy machine, 36 of them in the first four seconds; no memory. Whoever presses Fly before that
  meets those five in his first frame.

## Round 17: the first seconds, and what is made in flight

- **The whole game starts in plain Node now**: `node tools/wholegame.node.mjs` (two minutes; `TITLE=1` half a minute; `GAME=<another copy>`; `list` for every line). `src/main.js` itself runs behind a stand-in page and a chip that says yes
  (`tools/wholepage.mjs`): title, two free flights, two briefings and missions. It lists every shader, picture and shape by the frame it was sent in, and fails if a shader is built after a flight's first frame, if the first flight has to
  get the scene ready again, if anything throws, or if **a shader reads more than 16 pictures: all an iPhone allows (this machine allows 32 and says nothing). Harrow's ground reads 15.** With `SLOW=<file>` and `--cpu-prof` each frame can be laid beside a profile.
- **What the title now does so that a flight need not**: the shaders (ordered, as in round 16), then the pictures, some 3 ms a frame (`src/send-ahead.js`), then the one heavy frame; what comes later (a friend's shape in a briefing, the parked aircraft) is
  got ready there and then, not as the flight begins (`warmAgain` in `src/main.js`, four times between two flights at most). Before it looks, it sends the news `'ahead'`: **whoever makes a thing only when it is first wanted makes it on `'ahead'`, out of sight**.
  The drop tanks and the warning lamps did not, and the first frame of every first flight got the whole scene ready again for those two.
- **The towns as they are from close to, the airfield's close things and its photographs** are made behind the title. The title hangs 15 km from the airfield, and they were asked for by distance: so all of it came in the first flight home. `tools/roam.node.mjs`,
  the flight to the great island: 45 frames over 2 ms before, 9 of them over 6, the longest 11.6; now one, 2.5 ms.
- **Pictures that are taken apart by the script** (the land's own, the rock, the soil, the smoke) go a strip a frame (`src/picture-slices.js`); for the two far countries that fell in mid flight.
- **As the hour moves** the field's shadows were laid again in one go, 15 ms every few seconds of a flight: a piece a frame now, and what knows only two numbers is painted again once they have changed by a hundredth (`shadeClose`).
- **Forty flights leave nothing behind** (`tools/growthtest.node.mjs`): 118 things in the scene, 0.2 MB of numbers more after the last twenty. (Fight and missions only: not the pictures, not the hangar.)
- **Heat**: the sharper step (-1) is given up after eight minutes of it at the next moment nobody flies, after fifteen in any case, and rests as long as it ran. **Late low over the land** the governor goes to step 3 at once: steps 1 and 2 save 3 % there.
- **Counted a point of the picture** (`pixelcost`, looks / sums), start of round 17: fight 16.4 / 1,161, noon 16.8 / 1,300, low over land 21.3 / 2,286, runway 24.3 / 2,490, sea 16.9 / 1,164, storm 16.2 / 1,254, a cloud point 54 / 8,248. The roads' loop in the land
  (177 of 2,035 sums) runs only beside a road now: the corners of the mesh know how far the nearest is, never more than it is (`vRoad`). `hot=clouds` ranks the march's statements; `clouds-cheaper.py` (in needs.md, 23:02) takes 13 % off it with the same picture.
- **All thirteen branches of round 17 laid together** (00:00, on scratch copies): fight 16.9 / 1,190, noon 17.2 / 1,344, low 21.8 / 2,359, runway 24.7 / 2,669, sea 17.6 / 1,192, storm 19.1 / 1,419 (the rain's curtains cover 0.42 of the picture now, 0.03 before), a cloud point 63 / 8,274
  (it would have been some 9,400 without the rewriting). Before the title: 46 scripts, 521 KB, once `foam.js` takes `unpack` from `picture-slices.js` and not from `land-worn.js`, which brings 320 KB of heights with it: **look at that number (`tools/preload.mjs` prints it) whenever a
  file on the way from `main.js` gets a new import.**

## Where the frame goes now (round 16)

Counted as `pixelcost` counts (looks at a picture / sums, a point of the whole picture), the start of rounds 15 and 16 and what the shared branches had by 21:05:

| | start of 15 | start of 16 | 21:05 | of it, the dearest |
|---|---|---|---|---|
| fight, dusk, 900 m | 14.0 / 1,297 | 16.9 / 1,480 | | sky and sea 1,077, the last pass 358 |
| an island in one look, noon | 14.4 / 1,387 | 17.4 / 1,589 | | sky and sea 1,020, the last pass 366, land 197 |
| low over fields | 17.4 / 2,352 | 23.4 / 2,615 | 19.9 / 2,118 | land 2,088, then 1,583 |
| on the runway | 23.4 / 2,606 | 27.1 / 2,668 | 24.0 / 2,409 | land 2,045, then 1,784 |
| low over the sea | 14.9 / 1,309 | 17.2 / 1,409 | 16.9 / 1,140 | sea 1,051, then 781 |
| a cloud point, among them (one for 16 of the picture at step 2, one for 9 at step 0) | 53 / 6,046 | 43 / 6,116 | 54 / 7,945 | the march |

| Draws and triangles a frame, shadows included (`tools/drawcount.chrome.mjs`) | dusk | noon | low over fields | from the seat | fight | on the runway | on the way down |
|---|---|---|---|---|---|---|---|
| round 9 and 10 | 62 | 64; 77,000 | | 57; 77,000 | 64 | | |
| start of round 16 | 51; 94,000 | 48; 87,000 | 51; 101,000 | 54; 96,000 | 52; 100,000 | 69; 299,000 | 68; 270,000 |

- Round 10 cannot be counted that way (its copy has no viewer without a browser). Its whole shaders, every branch taken: clouds 1,251 sums, now 2,195; the last pass 855, now 746 with its table. By `framecost` (below) its sky
  and sea took 6 looks a point, now 8.
- **A sea of 1,051 sums became one of 781 with the same picture** by things worth knowing: one `log2` for a whole family of distances (the logarithm of a product is a sum), `x * x * x` for `pow(x, 3.0)`, and what hangs only on
  uniforms worked out in the vertex shader. In the land: whatever is only wanted at dusk goes inside its `if`, and a function that gives nought most of the time says so in its first line.
- **The twenty aircraft** (`tools/twentycost.node.mjs`): 10 to 15 draws and 16,100 (HD-90) to 26,100 (PA-60) triangles with the wheels up, 13 to 20 and 23,600 to 31,400 down, the first ten and the new ten alike; their moving parts take 4 to 7 millionths
  of a second a frame to place (6 to 10 with the wheels down). 1.4 to 2.1 MB of shapes each.
  The twenty-four of round 42 stay inside that: 11 draws and 17,900 (HL-12) to 25,200 (WR-35) triangles up, 14 to 19 and 24,700 to 31,000 down, 1.4 to 1.9 MB; the dearest: FT-83 and TS-19 down, LF-66 in moving parts (63; the old ones have 53 at most).
- **The land's script in flight**: over a flight round the whole country no frame's is over 1.5 ms (a profile of `roam`; its own clock counts the compiler's and the collector's threads too, and says 18).
- Rubbish in the worst fight 42 KB a frame (25 in round 12): all of it numbers V8 puts in boxes (`_fly`, `bendWake`), which an iPhone's engine does not. No objects, lists or functions are made every frame there.

## What comes behind the title (round 16)

`src/behind.js`: scripts the title can stand there without, 130 KB as sent: the parked aircraft's numbers (`base-yard-jets.js`, 70) and the great enemies (`great-foes.js` and what it brings, 60: the cruiser, the submarine, the yard in the gorge, the
station, the icebreakers). 1,798 KB before, 1,669 now (and BASE's new parked aircraft, 127 KB, are behind the title too). `behind(name)` gives the module or null (and asks for it), `wantBehind(name)` a promise. The parked aircraft are known without their long numbers from the start (`base-yard-small.js`, which `tools/preload.mjs` writes: run it after `parkedjets.mjs`); the airfield's crew is begun once those are here (`makeSome` in `scenery.js`).
`Absent` stands in for a great enemy in `combat.js` until `main.js` hands the module to `combat.greatFoes()`, before the missions are set up: whatever new thing the fight asks of one of the five, give `Absent` it too
(`tools/behindtest.node.mjs` says when it is missing). Whoever needs only a number of theirs takes it from a small file (`hideout-gates.js`), not from them, or they are back on the title's list. To add one: a line in `FROM` and in `FILE`, then `node tools/preload.mjs`.

**Every shader is built for a count of lamps**, and a lamp in a hidden group is not counted. The cockpit's own lamp hung in the cockpit, which is hidden from behind: so from the first day the warm-up, which shows everything, built every shader for
one lamp more than flying from behind has, and the right ones were built in the middle of a flight, as each thing was first seen, a jerk each. It hangs in the scene now (`Cockpit.hang`), dark but from the seat, and is never hidden. **A new lamp goes
into the scene itself and stays there; put it out by its `intensity`, never by `visible`, its own or a parent's.** On a stand-in chip in Node, the aircraft and the fight alone: 104 shaders after the warm-up before, 61 now, and changing to the seat and back built three,
now one (`tools/lightcounttest.node.mjs`, `tools/shadercounttest.node.mjs`). In the browser the whole game had 125 (round 9: 48); not counted there since.

**They are ordered ahead**: the warm-up's one frame waited for every shader in turn. Now they are ordered first, some 3 ms a frame behind the title (`order` in `src/main.js`, three.js's own `compile`), the browser builds them beside the game, and the frame with everything in it comes when they are
done, at most four seconds later; it still builds the three of the shadows. `?noorder=1` for the old way; `game.ordered` and `game.warm` say how it went. (In Chrome here ordering 143 things took 34 frames, the longest 0.24 s: this machine has no chip.)

## The governor's steps (round 16)

What each saving is worth and how much of it is seen, drawn without a browser (`skysoft`, the middle of a phone's picture, eight frames blended; the difference from step 0, of 255, dusk among the clouds and noon below them; the share is of a frame among clouds):

| instead of step 0's clouds | difference | saves |
|---|---|---|
| their picture 1/16 of the points, not 1/9 | 1.9, 3.5 | 14 % |
| the same, 1/25 | 2.2, 4.3 | 20 % |
| and strides a quarter longer | 3.5, 5.2 | 3 % more |
| and four looks at the light, not five | 2.0, 3.7 | under 1 % more |
| step 1 as it was (1/9, strides 1.25, 64 steps, light held) | 4.5, 5.6 | 6 % |

So the coarser picture goes first and the march is given up last: step 1 is 1/16 marched in full, and costs less than the old one and is nearer to step 0. The sharper step (-1) has the coarser clouds too: a tenth of its frame, and theirs are as fine as at step 0.
In the game itself steps 1 and 2 differ from step 0 by 2.0 to 2.4 and 2.4 to 3.7 of 255 (dusk, noon, low over fields); side by side they cannot be told apart. Low over the land the first two steps give back only 3 %: the ground is four fifths of that frame, and what helps there is the
picture's size, from step 3. `cost` in `LADDER` is counted now: the mean of a fight among clouds and low over fields.

## What a point of the picture costs (`tools/pixelcost.mjs`, round 15)

`node tools/pixelcost.mjs [root=<another copy>] [views=sea,field] [with=start]`: no browser, no queue. It writes counting into every shader (`tools/glslcount.mjs`), runs them in the machine's software
OpenGL over real views, and says for each what a point took: `looks` at pictures and `sums` (single numbers multiplied, added, compared; a root or division four, a power nine), as branches and loops
really went. `hot=<name>` says which statements they are, `dear=FINAL_FRAG` lists a shader's without running it, `file=<x.frag>` takes any finished shader. `with=start` is the start of round 15
(`tools/pixelcost-start.json`): **the last two columns are what a frame pays and must not grow.** Moving things (wheels, smoke, the player's aircraft) are not in these views.

| Start of round 15, a point of the picture | looks | sums | the dearest |
|---|---|---|---|
| fight, dusk, 900 m | 14.0 | 1,297 | sky and sea 671 sums, the last pass 610 |
| an island in one look, noon | 14.4 | 1,387 | the same |
| low over fields | 17.4 | 2,352 | land 1,925 a point it covers |
| on the runway | 23.4 | 2,606 | land close to 2,543 and 17 looks |
| low over the sea | 14.9 | 1,309 | sky and sea 699 |
| clouds among them, a cloud point (one for 16 of the picture) | 53 | 6,046 | |

- **The tone table** (`src/tone-table.js`): the tone curve and the grade were 260 of the last pass's 610 sums and give one answer for one colour. They are worked out for 48 x 48 x 48 colours (0.9 MB) when the
  grade changes, and looked up: 351 sums and 2 looks more, a fifth of all the sums over the sea, a tenth on the field. It is cut out of `FINAL_FRAG`'s own words, so whatever is done between
  `agxContrast` and `hash12` costs a frame nothing. `tools/tonetabletest.node.mjs` holds the two against each other (a point of 255); `?table=0` draws with the sums.

## Twenty aircraft (round 15)

- **Their shapes' scripts** are fetched when an aircraft is wanted (`src/aircraft/shapes.js`), not at the start: the pilot's own while the sky is made (the page asks for it at once: the small script above
  the list in `index.html`), a friend's or a rival's behind the briefing, the hangar's as the ring comes to it. With all twenty built that is 185 KB less of some 1,890 before the title. A new aircraft: add its line to
  `FROM` in `shapes.js` and run `tools/preload.mjs`.
  `buildAircraft(id)` cannot wait: call `shapeHere(id)` first, `await wantShape(id)`, or go through `src/ahead.js`; asked too soon it gives the first jet and says so in the console.
  In Node nothing waits, `?still=1` (the picture rig) and `?shapes=1` fetch all of them first; a viewer page of your own does `await allShapes()`. `tools/shapestest.node.mjs` runs it as a browser would.
- **Built in slices**: the cockpit too now (`cockpitSteps`): it was the longest single step.
- **Kept**: a whole aircraft with its cockpit is 3.5 MB of numbers. The last six looked at are kept, one in flight: 23 MB after all twenty twice over, 12 in flight, where it would have been 70 (`trimBuilt` in `src/aircraft/index.js`, `Ahead.trim`).
- The largest script that could wait: the parked aircraft's numbers, `src/base-yard-jets.js`, 70 KB.
- `tools/loadscripts.chrome.mjs <copy> <copy>` times the scripts' coming on a phone's network, two copies side by side, without waiting for any drawing. (`loadtest` stopped dead once the list passed 200 scripts, the browser's own slowing of the network being to blame; the server does that now. Not run since.)

## What rounds 11 and 12 cost a frame (`tools/framecost.chrome.mjs`, round 13)

`node tools/framecost.chrome.mjs <folder> <folder> [out=shots/cost] [only=dusk,fight] [lean]` opens copies of the game side by side and draws the same five staged views turn
about in software, waiting after every call, so that each thing drawn has its own time; the least of several tries is kept. (On a busy machine two runs of one copy still
differ by a quarter: believe the ratios between things drawn in one frame, and the counts.) Round 10 against the start of round 13:

| | round 10 | round 13, start |
|---|---|---|
| Clouds, looks at a picture for each cloud point (`skysoft`): dusk low, dusk high, noon | 16.9, 27.5, 37.0 | 17.2, 27.7, 26.0 |
| Sky and sea, looks a point: dusk low, dusk high, noon | 6.6, 6.2, 6.1 | 6.3, 5.2, 5.2 |
| The player's aircraft, triangles: skin, pipes (each drawn again for its shadow) | 10,100, 1,650 | 13,700, 4,300 |
| The land, looks a point: green ground, sheer rock, where the two mix | 9, 9, 9 | 9, 9, 12 |
| Draw calls: noon, dusk, fight | 64, 62, 64 | 67, 63, 65 |
| Passes over the whole picture | 15 | 14 |

So the two rounds did not make a frame dearer to fill; the noon clouds and the sea are cheaper than they were. What grew is the aircraft's own shape (12,500 triangles more with its shadow), small beside
a pass over the whole picture. Taken off in round 13: one of the last pass's seven looks a point (how thick the cloud round the camera is, one number for the whole picture, is looked up at its
corners: `FINAL_VERT` in `src/post.js`), 1.3 million looks a frame at full size, about one in twenty of all there are at step 2; the two pipes' lit walls drawn as one; no drawing, and no shadow, of rails with nothing on them.

**Placing the scene costs nothing** (278 things, 0.01 ms). Script for a drawn frame: 1.6 to 2.6 ms here, all of it three.js handing over some 63 draws.

**The aircraft's moving pieces are drawn a kind at a time** (`src/jet-join.js`, round 13). Every flap, rudder and tailplane was a drawing of its own, and once more for the shadow; with the wheels down so
was every leg, pin, tyre and door. Now each kind is one shape whose corners know their piece, turned in the material's own shader:

| Draws fewer (picture and shadow) | sf26 | dl9 | st44 | cj3 | tb12 | aj8 | vg31 | fs17 | bw52 | vt70 |
|---|---|---|---|---|---|---|---|---|---|---|
| wheels up, of about 65 a frame | 10 | 12 | 20 | 20 | 12 | 18 | 18 | 14 | 14 | 10 |
| wheels down (take-off, landing; in the hangar the reflection in the floor as well), bay open | 60 | 58 | 66 | 66 | 58 | 64 | 56 | 60 | 68 | 64 |

Placing them is 3 to 6 millionths of a second a frame. A new piece in `skin`, `gear` or `tyre` is joined by itself; a new material needs `withMoves` (24 places a list). A shape that wears such a
material and never moves must say so (`still`; `mountAircraft` does it): a list left out reads whatever the last drawing left there. `tools/jetjointest.node.mjs` holds every corner against its own piece. `tools/jetglsltest.node.mjs`
runs the real shaders, picture and shadow, over every corner with the machine's own graphics library (`tools/glslrun.c`): no browser, no queue.

**The airfield** (`tools/fieldcost.node.mjs [src folder]`, plain Node, four seconds): what is in view from six spots of a take-off and a landing. At the start of round 13: 7 or 8 drawings and some 50,000
triangles beside the aircraft's own. The joined legs give back about 50 drawings just there. That is the room for more on the field, not a reason to spend all of it: at 40 drawings and 150,000 triangles in one view the aircraft on
its wheels costs what it did before.

## Single long frames (round 13)

A steady 60 with one frame of 30 ms in it is felt as a jerk, and an average never shows it. Two tools fly the same thing several times over from the same throw of the dice and keep the least time each frame took:

- `tools/spikes.node.mjs`: the worst fight. After its first seconds **no step is over 0.3 ms** (middle 0.1); kills and break-ups are the longest. Nothing to win there.
- `tools/roam.node.mjs`: low over all the land and up to the cold north. One jerk found and mended: the north was asked for by distance (36 km) but shown by the longer side (31.5 km), so across
  a corner it was made all at once, 18 ms, and four frames of 7 to 9 after it. Now nothing in that flight is over 6 ms. (That was read off a clock that moves in steps of
  up to 4 ms, `process.threadCpuUsage`: never time a frame with it. Measured again with `process.cpuUsage`: after the first frame the longest is 3.3 ms, the middle 0.006.)
  `TURN=storm,noon` turns the weather twice on the way: the first frame of a front was 40 ms (tables of both skies, the wall's towers, the rain's places, and three copies made with
  `Float32Array.from(table)`, which goes through a million numbers one by one: write `new Float32Array(table)`). They are worked out a piece a frame now, before the front begins (`pieces` in
  `src/sky-change.js`), and the hills' new shadows are laid a town a frame (`shadeSoon` in `src/scenery.js`; 12 ms before).
  By the finer clock, on a machine with thirty programs waiting: the turn to the storm has 8 frames of its 1,200 over 6 ms, the longest 12, the turn back one of 8. What is left there is the last of
  those pieces, the garbage collector, and the hills' shadows as the front has passed. The title screen has one of 19 ms, 7 s after it comes up; nobody flies then.
- What a mission brings (a rival's own aircraft 25 ms, the cruiser 14, the submarine 13, the mountain base) was built as it arrived. Now it is built behind the briefing (`bringsWith` in `src/ahead.js`,
  `bringAhead` in `src/main.js`; told by `sound.expect(mission)`, which missions.js says as it puts a briefing up). A new great enemy: give it a generator `ahead()` and name its key in `bringsWith`.

## What is made behind the title (`tools/titletime.node.mjs`, round 14)

All that stands round the airfield is made once somebody is near it, a piece at a time (`makeSome` in `scenery.js`): one a frame, and more in the same frame while less than 4 ms
have gone (2 in flight). By the processor's own time, the least of six runs: before, 175 frames, 20 of them over 8 ms, the longest 27; now 140 frames, 8 over 8 ms (six of those in the
first quarter of a second), and the sheds, vehicles and people stand after some 50 frames, not 120. A player who presses Fly after three seconds has all of it made. The country
(trees, walls) goes last. The skies of later hours come from frame 400: 7 to 12 ms a piece when cold. (Halving those pieces makes the passing of time move in bigger steps: `skyhourstest`.)

The airfield itself, `node tools/fieldcost.node.mjs`: round 10 drew 3 to 5 things of 44,000 triangles there; round 13 draws 13 to 16 of 184,000 to 247,000 (grass 52,500, people and
vehicles 50,400, buildings close to 37,100, trees 18,500, parked aircraft 27,800), 11 of 126,000 from 1.5 km out. Script stays under 0.1 ms.
In the browser (`tools/framecost.chrome.mjs <copy> only=field,deck spare=3`, drawn in software): behind the aircraft on the runway 63 calls, 301,000 triangles (263,000 with all given
up), and the ground itself is the dearest thing by far, 136 of 399 ms, 104 with its photographs looked at twice instead of eight times. On the ship 70 calls, 202,000 triangles, the deck's
skin 69 of 366, its fittings 46. The people, the grass and the trees are 10 to 13 each at the most. The pictures at 0 and at 3 can hardly be told apart. (Two runs of a whole
picture differed by more than all this saves, the machine being busy.) That tool draws one instant over and over, and its clouds look torn, in every copy alike.

## The worst fight's script (`tools/worstfight.node.mjs`, round 12)

Eight fighters, a gunship, a jammer, three friends and the cruiser round one jet, under real cloud: `combat.update` and `combat.prepare`
in plain Node, by the processor's own time (this machine is shared: never compare by the clock). `garbage` says who makes the rubbish,
`lines=<function>` where in a function the time goes, a folder as first word measures another copy of `src`.

| a frame, this machine | round 11 | round 12 |
|---|---|---|
| the whole step and the layout | 0.49 to 0.73 ms | 0.34 to 0.48 ms (a third less, turn about) |
| smoke trails (`rebuild`) | 144 to 152 us | 80 to 104 us |
| the fight's own loop (`update` in `combat.js`) | 67 to 77 us | 36 to 39 us |
| an enemy's turn (`_enemy`) | 48 us | 21 us |
| rubbish | 42 KB | 25 KB |

(Seven runs of the new and four of the old, some turn about, on a machine busy with other things. What is left of the rubbish: enemies' flying 3.6 KB, the player's 2.8, trails 1.3, laying out the jets 1.1.)

- The smoke of missiles (`Ribbons.rebuild` in `src/effects.js`) was a quarter of it. Its sums are written out, and a trail that has lost its
  head and is more than 500 m off is laid out every second frame, beyond 1,500 m every third. `tools/smoketest.node.mjs` holds the result against one laid
  out in full every frame: nothing is out of its place by more than a quarter of a point of the picture.
- Objects of one kind should all have the same fields in the same order from the start: one added late (`e.droop ??= 0`) gives that object
  a shape of its own, and every function that meets it is thrown away and built again. A `Craft` has them all now. **A missile does not
  yet**: `bomb litAt quiet by armAt due slip fooled eta want` and `feltD` come late, and thirty missiles have four shapes.
- Much of the rubbish counted here is V8's own: it puts a fraction handed from one function to another in a box, and an iPhone's engine does not. Objects,
  lists and small functions made every frame are what counts there too; do not chase the rest.
- What is left is spread thin (the enemies' thinking 100 millionths of a second, laying out the picture 120). Of a whole frame's script three.js handing
  over draws is by far the most: fewer draw calls are worth more than anything here.

## Memory (`tools/memtest.chrome.mjs`, `tools/growtest.node.mjs`; round 12)

An iPhone closes a page that takes too much, without a word. What is held, in megabytes, counted by listening to every call that makes or gives back a
texture, a buffer, a canvas (the picture's own targets are reckoned for 1688x780):

| MB | title | hangar, four aircraft looked at | in flight | after three missions |
|---|---|---|---|---|
| aircraft's sheets | 48 | 144, now **96** | 144, now **48** | 144, now **48** |
| skies the aircraft reflect | 9 | 9 | 9 | 15 (3 more for each new sky) |
| other textures (cloud noise 9, shadow 4, land, sea) | 21 | 21 | 21 | 21 |
| the picture's own targets and depth | 35 | 35 | 35 | 35 |
| shapes and other buffers | 9 | 10 | 10 | 11 |
| canvases, with the two on the screen | 47, now **11** | 48, now **12** | 48, now **12** | 48, now **12** |
| script and its tables | 68, now **55** | 76, now **62** | 85, now **70** | 78, now **64** |
| sound, decoded, and voices as sent (by sum, not measured) | 0 | 0 | 71 | 71 |
| **together** | 237, now **188** | 343, now **245** | 423, now **276** | about 420, now **277** |

What the browser itself keeps (its copies of the picture, compiled shaders, the page) is not in it, and no phone has been measured.

- **Sheets.** An aircraft's set is 48 MB on the graphics card (2048x2048 colour 21, normal 21, 1024x1024 roughness 5, with their smaller copies).
  The first aircraft's was kept whatever was flown, with 36 MB of canvases behind it, and the hangar's last two beside it. Now an aircraft
  whose sheets are not ready wears one point of primer in its scheme's colour (`primer`, `_prime` in `src/jet.js`), the hangar keeps two sets, and when flying begins
  or the hangar shuts one is left (`_thin`). The price: going back to another aircraft in the hangar after a flight paints it again, about a second in primer.
- **Clouds.** Each sky's map was kept three times over (two tables of 1 MB for the script, one for the picture). `cloudAt`, the ceiling and the rain read the
  picture's bytes now, and the tables are let go (`leanMap` in `src/textures.js`): whoever still asks a map for `cov` or `top` has them worked out from the bytes,
  a thousandth of a second and 2 MB, once a map. So compare two maps by `data`, not by `cov`. The 128x128x128 noise is kept by the script too (8 MB, all four numbers of a point are used).
- **The sun's shadow** needs only the depth, but three.js puts a picture of four bytes a point beside it (4 MB), cleared and written out with every shadow.
  `shadowPicture` in `src/main.js` makes one of one byte, 3 MB less. The rule since round 13: compared point for point (`framecost ... lean`), the two differ as little as
  one picture drawn twice does (213 points of 329,000 against 184; with no shadow at all, 1,297).
- **Sound** (the owner is SOUND): the 119 effects are 3 MB as sent and **59 MB decoded** at 48,000 a second; all of them are decoded at the first
  flight and stay. The voices are kept as sent (12 MB, nearly all fetched); decoded they would be 249. Music is played as it comes, not kept.
- **Growth.** 162 flights through every mission, duel and free flight in Node: 1.6 KB a flight, which is the compiler settling; no list of the fight gets longer,
  nothing is left in the scene. In the browser three missions in a row were counted (the run was cut off before the
  second time round): the one thing that grew is the skies' reflections, `envFor` in `src/scenery.js`, 3 MB for every sky met and never given back. With
  eight skies that ends at some 27 MB.
- The replay's tape is about 1 MB, made once.

## One-off stalls (`tools/speedtest.chrome.mjs stalls`)

| What | Shaders built, before | Now | Sent to the chip, before | Now |
| --- | --- | --- | --- | --- |
| First missile, flares, explosion, friends, ships, cockpit | 0 (the warm-up works) | 0 | 0.2 to 0.4 MB a frame | 0.03 to 0.14 |
| First time under each other sky | 3 | 0 | 4.4 MB | 2.4 MB |
| Another aircraft (hangar) | 0 | 0 | 38 MB of sheets | the same |

- `?skywarm=1` is gone: what it was meant to cure was the reflections' shaders being built afresh for each sky.
  They are kept now (`pmremFor`, `skyBall` in `src/jet.js`).
- Another aircraft (round 10, `src/ahead.js`): the shape, the wheels, the mounting and the cockpit used to be one frame of
  120 to 150 ms of script here. They are now five or six steps, one a frame, the longest (the module's own `build()`)
  28 ms in Chrome here; an aircraft the ring has already passed on its way is ready at once. The painting is
  spread over frames, and each 2048x2048 sheet is one send of 16 MB in a frame of its own. To get the longest step
  shorter an aircraft's `build()` would have to be cut in two (make it a generator and `yield*` it in `stages()`).
- The first friend of a kind built its full shape in one frame of 30 to 160 ms, in the fight. `friendAhead` does it behind
  the title or the briefing (the player's own kind, and the transport on a briefing), then thins it 3 ms a frame.
- Cockpit screens: the horizon was drawn and sent every frame. Now only when it has moved by a third of a pixel, a third
  of the frames in easy flight, never in the same frame as another screen; at once when it is turning fast.

## The first visit (`tools/loadtest.chrome.mjs`, `tools/preload.mjs`, `tools/slimthree.mjs`)

What has to come before the title can be tapped, as sent (compressed):

| | round 9 | now |
| --- | --- | --- |
| three.js | 422 KB, from another site | 234 KB, from our own (`lib/three-0.187.0/`) |
| The game's scripts | 607 KB in five waves, each found out about when the one before had come | 603 KB, all asked for at once |
| The page | 18 KB, and kept blank until the type's style sheet came from a third site | 20 KB, shown at once |
| Of all that, before the game begins to set itself up | everything | round 11: 343 KB of 926 (the counts here are gzip's, whole scripts with comments) |
| Sounds, voices, music | none | none |
| In the first seconds of the first flight | the flight's own sounds together with ALL of the music and voices for offline play: 34.5 MB asked for within 12 s of the tap | the engine, burner and gun sounds first, then the other effects, then the voices; one music track as it plays |

Measured by `loadtest` (10 megabits a second, 70 ms there and back, HTTP/2, nothing kept): first words on the screen
1,512 ms, now 448; the scripts all there and setting up begun 4,550 ms, now 1,971; asked for in the 12 s after the tap on
Free flight 34.5 MB, now 6.8 (effects 1.6, voices 1.8, one track of music 3.4). The title itself came at 24.3 s and 11.6 s, but that
is this machine drawing without a graphics chip, busier in the first run than in the second: do not read it as a gain. The script's
own share up to the title is mostly shaders being built and waited for; of the game's code the sheets' painter
(`rows` and `read` in `jet-paint.js`, about 0.6 s here), then the noise, weather and sky tables (`textures.js`, `atmosphere.js`, 0.9 s) are the largest.

- **`lib/`** is three.js as published with its comments and indentation taken out (`tools/slimthree.mjs`; three no longer
  ships a small build). The two were compared as syntax trees and are the same; `tools/loadlisttest.node.mjs` keeps
  them so. To change version: `npm`'s copy in node_modules, run the tool, change the folder's name in `preload.mjs` and `join.mjs`, run `preload.mjs join`.
- **The list** (`src/sources.js`, for a page that starts the sources; `tools/preload.mjs` writes it): run it after adding or renaming a script. A script missing from
  it still loads, a moment later; the check fails only when many are missing or one on it is gone. The import map
  is written before the list: Safari ignores one that comes after.
- **Three waves.** `src/main.js` imports outright only what the sky, the clouds and the sound need, and three.js. The aircraft, the fight, the display and the
  scenery are asked for at the same moment (`rest`, at the top of the file) but waited for in `boot()`, just before the aircraft is made. The missions and
  the hangar (`late`, round 12) are not waited for before the title goes up: `showTitle()` puts it on the screen with the pilot's own aircraft in its
  own paint, read straight from the record (`chosen()`), its buttons pale; then the two are set up, the buttons come to life and `body` gets the class
  `ready`. A press in between is kept and carried out (`early`). In the list the waves stand in that order, the later marked `fetchpriority="low"`;
  `preload.mjs` finds them by their `import('./name.js')`. A part that `main.js` uses outright pulls all it imports into the first wave: look at what
  `preload.mjs` prints after adding an import to `world`, `flight`, `audio`, `takeoff` or `padnav`.
- **One aircraft at the start** (round 12), not two: the first jet used to be built and painted for everybody, then the pilot's own over it.
- **The bar** is two thirds the list's kilobytes as they come and one third the steps of setting up (`step()` in `src/main.js`), the two together.
- **Offline** (round 13): the scripts, icons and type are kept a few seconds after the first title; a sound is kept as it is first used. The rest is asked for
  between flights only, 24 files at a time, two at once (`Keeping` in `src/shell.js`, the lists from `offlineList()` in `src/sound-store.js`): what any flight needs
  (13 MB) after the first flight or on any later visit, then the other lines (8 MB), then each track of music once it has been heard. All 60 MB were asked for at once
  before. A track that was never kept is replaced, with no connection, by a kept one of its own kind (`stand` in `sw.js`). **When recordings are replaced under
  their old names, raise `VERSION` in `sw.js`**: sounds come from the saved copy first, for ever.

## The governor (`src/governor.js`, `tools/governortest.node.mjs`)

It hears how long every flying frame took and holds a step on a ladder of nine (`LADDER`): 0 is everything; 1 and 2 make the
clouds cheaper and draw the shadows every second frame; from 3 the picture gets smaller too, 9% at a time, to half size
at step 8. Nothing but a change of size makes new pictures, and no step builds a shader: the march's numbers are a
uniform (`World.setCost`).

- **Down**: a window of 24 frames (or 0.4 s) that is 22% late: one to three steps at once; or one frame in ten late over
  a second or so: one step. One long frame in a window is a stall and does not count.
- **Up**: one step after 5 s without a late frame, on trial for 4 s. A failed trial shuts that step for 30 s, then 90 s,
  270 s, up to ten minutes. It has to try: a page is only ever shown on the screen's beat, so room to spare cannot be seen.
- **The screen's own pace** is measured on seven frames at start-up (the quickest five) and behind the pause menu. 30 a second there
  means Low Power Mode, and then 30 is the aim. Switched on in flight it is found out: half the work and every frame
  still 33 ms. A 120 a second screen is held to 60 or better.
- **The small things first** (round 13): `spare` on each rung, 0 to 3, is `world.spare`, and whoever draws them asks: the last wisps of old smoke and how many puffs may lie over one
  another (`CUT`, `LAID` in `combat.js`; 11, 18 and 28% less smoke to fill), shreds of cloud (`cloud-wake.js`), trees (a tenth fewer at each, the near ones from lower down, none at 3:
  `trees.js`), at the airfield and on the ship the looks a point takes at a photograph on the ground seen slantwise (8, 5, 4, 2: `lookLess` in `base-ground.js`) and the tufts of
  grass (22% fewer at each: `base-lamps.js`), the trees round it and their shadows (a tenth fewer: `around.js`), people from further than 900, 800 or 700 m, how often the passing of time is worked out (`sky-hours.js`: every 5, 9, 13, 17 s). Soot is not on the list: it is four looks a point on one aircraft, and only when hurt.
- **A screen of 100 beats a second or more** (`Pacer`): the loop draws on every second beat, an even 60. Before, a picture that took 10 ms was shown for one beat and the next for two.
  A 90 one is drawn on every beat.
- **Kept** as `sft-gov-auto` (`-best`, `-smooth`) once a step has lasted 8 s; the next flight starts there.
- **Step -1, "sharpest"** (round 15, `SHARPER`): step 0 drawn 1.22 times as fine each way, half as many points again. What is drawn, on an iPhone (its screen has three points to the page's one): 
  844x390 as 1688x780 from step 0 to 2, 2059x951 at -1, 1536x710 at 3, down to 844x390 at 8 (932x430: 1832x845, 2236x1031 at -1). It is tried after 25 s at step 0 without one late frame; if it fails, or fails later
  as the phone warms, it is shut for ten minutes, and after three failures for good on that phone (`sft-gov-sharp`) until Picture is chosen anew. Never in Low Power Mode. A photograph is always taken at this size.
- **For the owner to tell us**: Settings, "Show frame rate" (or `?rate=1`): while flying `60 fps, longest 17 ms, 2059x951, sharpest`; in the pause menu's heading, the whole flight:
  `98.6% on time, step 1, 1688x780` (the step it mostly flew at).
- Picture: **Auto** (steps -1 to 8, starts at 2) is the default. Best moves between -1 and 5, Smooth between 4 and 8.
  A choice is kept as `sft-picture`. (The old `sft-quality` was written for everybody at every start-up, so only an old "smooth" counts.)
- `?gov=0` holds step 0, `?gov=5` step 5, `?gov=-1` the sharpest, `?rate=1` shows the readout. `game.pace` has the same numbers.
- `Beat` (same file) evens out the clock the flying runs on: browsers give a frame's time in whole milliseconds.

## How the picture is put together (for whoever adds to it)

`world.render` draws the clouds; `jet.render` draws the one scene, into which `world.backdrop` (sky and sea) is put by
main.js. Solid things are drawn first, then the backdrop, only where nothing has been drawn, then solid things with a
blending of their own (the islands' shallows), then the see-through ones (`solidFirst` in `src/main.js`). So: a solid material with
`blending` above normal is laid over the sea, as before; an ordinary one hides it.

The shadows ride with the aircraft between the frames they are drawn in (`shadows()` in `src/main.js`): only the
aircraft may cast or catch them. A new thing that casts a shadow and moves by itself needs `shade.every` at 1.
