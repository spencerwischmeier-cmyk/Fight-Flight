# Menus by controller and keyboard

`src/padnav.js` works every menu in the game with a controller or the keyboard, so a part that puts up a screen
gets it for nothing if the screen follows a few rules. main.js owns the one `PadNav`; it is `game.nav`.

## What the player gets

- D-pad, left stick or arrow keys move an amber ring to the nearest button that way. Held, it repeats.
- Cross or Enter presses the button in the ring. Circle or Escape goes back.
- The ring only shows once a controller or the keyboard is used; a touch puts it away again.
- While flying with no menu up, none of this runs.

## Rules for a screen

1. **Make it a panel.** A `<section>` directly inside `<body>`, hidden with the `hidden` attribute when it is not
   up. `#mission` and `#hangar` already are. Away from the flying it need not fill the screen (the hangar can be a
   strip along the bottom); a screen put up during a flight must fill it, or carry `data-panel`, because a small
   section that shows while flying is taken for a readout. The panel on top gets the controller: the highest
   `z-index`, then the latest in the page.
2. **Use real `<button>` elements.** Hidden, `disabled` and `aria-disabled="true"` buttons are passed over.
3. **Say where the ring starts.** Call `button.focus()` on the main button when the screen opens, or when the
   screen inside the panel changes; the ring follows the browser's focus. Without that it starts on the button
   marked `data-first`, or else the first button that is not the back button.
4. **Mark the way out** with `data-back` on a button. Circle and Escape press it.
5. **Listen for `click`** on your buttons. The ring presses a button by clicking it.
6. Put things in a line or a grid. The ring moves to the nearest button straight ahead first, and only then to
   one off to the side, so ragged layouts can leave a button hard to reach. `tools/padnavtest.node.mjs` shows how
   to check a layout: give `nearest()` your boxes.

`data-rows` on a block of buttons whose rows are of unlike length (the hangar's looks and parts): up and down find the next row in it, however far along its
nearest button is, before anything outside the block (`inRows()`).
`data-up` and `data-down` (a selector, on a button or a block round it): where up and down lead when no button stands straight that way (`straight()`). The main menu's small buttons lead up to Hangar, and Hangar
down to them.
`data-quick` on a panel lets Cross press its first button before the ring is out. Only the title screen has it.

## The way in (src/menus.js, Dec 26)

Title -> main menu -> a mission (list, briefing) or free flight's page -> which aircraft and special weapon -> the flight. A page a test
drives (`navigator.webdriver`) skips all but the look of it unless the address says `?menus=1`; `?menus=0` skips it for anybody.

- **`#front`** the title: over the main menu (`body.fronted` keeps that out of sight) from the first picture until a tap, a key or any button
  of a controller. Says "Loading" until `body.ready`. Only at launch: after a flight the main menu comes. `game.menus.front.show()` / `.leave()`.
- **`#start`** the main menu: `.go` is one column down the left (`data-say` on a button is its second line, written by `words()`), `.quiet` the
  three small ones at the foot. The cards after a flight, toasts and Sundial's words stand to the right of the column.
- **`#mission-list`** one act's missions (or the extras, or the rivals): rows at the left, and in `#ml-show` the one in the ring or under the finger: its picture (`#ml-pic`), place, best, prize,
  how hard it is (`#ml-level`, a press for the next: it presses the row in Settings), a rival's badge before his name (his aircraft is in his photograph) and `#ml-chart` (beside the line with the place's name, never over the aircraft: round 28). A finger's first tap shows a mission, the second (or Briefing) opens it; Cross opens it at once. `game.missions.about(id)` has the words.
- **`#mission-acts`** the page Campaign opens on: "The eight acts", below. From there an act's own list (`#mission-list`, `game.missions.showAct(n | 'extras')`), a briefing (Continue), the daily sortie, the extras, the rivals.
- **`#free`** a sky by its picture, enemies (off, or how hard: `data-fr-foes`) and where from in one line over the skies; "Fly now", or on to the aircraft. It presses the same settings as the pause menu.
- **`#pick`** over the hangar's hall (`game.hangar.open({ pick: true })`: the hall and the aircraft, none of the hangar's own panel): his aircraft along
  the foot, the special weapons at the right, how it flies at the left. `game.menus.pick({ name, say, mission, launch, go, back })`.
- **The hologram table** (`src/briefing-table.js`, drawn by the game's renderer in the world's place while `game.table.on`; `body.holo`): a campaign or extra
  mission's, a rival's and the daily sortie's briefing (docs/TABLE.md is its guide). The ground is the world's own (`scenery.heightAt`), the glow is post.js's. What comes up, where and when is `src/briefing-plan.js`: a page
  of cues for each line read out, with places in metres from the mission's goal; the recorded voice leads (`sound.radio.cur.key`), and with none the lines run by
  themselves. A new mission needs a plan there or gets the plain sheet. Drag or the right stick turns it, a pinch brings it nearer,
  Skip / Replay. `game.table.step(seconds)` for checks: tools/briefingtest.node.mjs (every place on the table) and briefingtest.chrome.mjs (every briefing at three sizes).
- Pictures: `art/pic-<mission>.webp`, `art/pic-sky-<sky>.webp`, 1040 x 520, photographed in the game; `pictureOf(mission)` and `skyPic(sky)` choose. A new mission with none of its
  own shows its sky's. **A better one, 1600 x 800, is `art/pic2-<the same name>.webp`: put into `ART` (src/shell.js) it is used at once behind every page** (src/menu-pics.js reads the list), and the small one
  goes on serving the strip of skies and the first button. **The aircraft in every large one stands between 45 and 80 of a hundred across and 15 and 42 down: keep words and buttons off it** (upright the page looks at that part, `background-position-x`); behind medals, a grade, a debrief, the pilot's page, the proving flights and the campaign's end it is the lower left, twice as large (the end of a free flight: the lower right), so that no aircraft lies behind words. The next mission's large one is fetched four seconds after the main menu has shown its small one (`firstPicture()`). Each draws slowly nearer for half a minute (`pic-near`), then stands. tools/menustest.chrome.mjs walks all of it by finger and by controller, at three sizes.

## The eight acts (round 33: src/acts.js, src/menu-acts.js, src/act-film.js)

**The pictures (Dec 29).** One photograph an act, in which the act is told at one glance: its country, its boss, his aircraft, in the middle of the fight. Made with an image model from two pictures out of the game
(the Ashwing from four sides; the boss), 3840 x 2160, kept as `art/pic2-act-<id>-N.webp` (1920 x 1080: the open slice, two of them in memory at the most, and behind the act's list) and `art/pic-act-<id>-N.webp`
(1040 x 585: the narrow slices). What makes one good: the fight in the upper two thirds, a calm dark lower third for the words, something bright in the exact middle (all that a narrow slice shows), an aircraft that is
really the Ashwing, a light and a colour no other act has. On its side the slices run up to the edge of the screen under the heading; the open one comes nearer slowly (`ac-near`).

- **`src/acts.js` is the campaign**: `ACTS`, eight of `{ act, id (the country's), name, country, boss, line, missions, closing }`; an act with no missions is "in the making" and counted nowhere. `numberOf(id)` (1 to 80, ten an act), `actOf`,
  `missionOf`, `story()` (every mission there is), `bossOf(id)`, `rowsOf(saved, { jet, all, kept })` (what opens what), `standingOf`, `nextOf`. Pure; `tools/actstest.node.mjs`. **A new act: one import and its line in `ACTS`.** The list, the counts, the
  medals (`clear-<id>` from the mission's `medal: { name, text }`; a star `act-<n>` for the whole of it, 3,000 credits; the first act's is `campaign`, 6,000), the table and the debrief find it.
- **What opens what**: inside an act one mission opens the next; an act opens with the last win of the one before. What is cleared stays open. `kept` (store `campaign-kept`, written once): the missions of the old second act that somebody had open before five
  new ones came between them. The code (src/open-all.js) opens every mission of every act that is made.
- **The page** (`#mission-acts`): eight slices from edge to edge, one open; upright one over another. Ring, finger or a drag across them (`touch-action: none` on the row; 58 points a step) turn from one to the next, L1 and R1 too; a second tap or Cross goes
  in; one in the making stays and lights its words. The ring starts on `#ac-go`, "Continue": Campaign, Cross, and he is at his next briefing. Back from a briefing leads to the page it was opened from (`last` in missions.js).
  A slice's photograph never changes its size, only how much of it shows: `art/pic-act-<country>.webp` (`actPic`). Photographed: `PIC=desert VW=1600 VH=800 node tools/actfilm.chrome.mjs ...` (its head). Until a country is made: painted by `tools/actpaint.py`.
- **A mission over another country** with no picture of its own shows its act's (`pictureOf`), and its small chart is the country's own (`path.whole(then, id)`), asked of its plain numbers before it is made.
- **An act's list** has its name over it, its last mission says what waits there ("Boss: The Long Night"), an act that is shut shows what it is about and what opens it (`tellAct`). L1 and R1: the next act that is made. A page that a test drives without `?menus=1` has all acts on one list, as before.
- **The beginning of an act** (src/act-film.js): as its first mission begins, not yet won, once a session: three pictures of its country, nine seconds, its name; any press ends it, and the take-off comes after it. It is a plan for the take-off film (`film.start({ plan })`).
  `FILMS[country](scenery)` gives the pictures: `way` and `see` in the world's metres, `by: 1` where his aircraft comes over us; a country without any gets some from its places. `tools/actfilm.chrome.mjs` photographs it. Music: `sound.sting('act')`, silent until there is one.
- **The end of an act** (`showEnd(n)` in missions.js, `#mission-end`): after the last win (or the win that completes it) the debrief leads there: "Act two complete", the act's last words (`closing`), its ranks, and one button to the next act's first mission. To be read again from the act's list ("Act report").

## How the pages move, and what they share (src/menu-pages.js, round 20)

- **A page comes in** from the right going on and from the left going back (`body[data-went]`, set as a `data-back` button is pressed), 200 ms, transform and opacity alone: `pg-in` in
  index.html, "the pages of the menus". Everything there hangs on elements that have just stopped being `hidden`; a page that a test drives gets no shift. Nothing moves under `prefers-reduced-motion`.
- **From page to page the picture melts** (round 27, `melt()` in src/menu-pages.js): where the world's own picture changes (sky, hall, table) what stood there as the button was pressed, drawn once more and copied at half its size, or the page's
  photograph, lies over the new one under every word (`#melt`, right behind the canvas in the page) and is gone in 0.38 s. A button that leads from one such picture to another belongs in `MELTS`. **`tools/pagefilm.chrome.mjs` films every crossing** on the real page with the page's clock taken over
  (eight pictures each, a minute in all, and how light each picture is: a flash is a number that jumps), and takes stills of the title and the main menu (`STILLS`, `VISIT=1`).
- **The title's words go to their place** on the main menu (`leave()` in src/menus.js): the two words of `.mark` run to where `#start h1` has them and are the same letters there, so size, weight and spacing (.1em) of the two must stay the same.
- **Title and main menu keep the aircraft free of words** (`seat()`, `roomOf()` in src/hangar-visit.js): the room is what `#front .mark`, `#start .go` and `.quiet` leave; the camera is turned and its lens set so that the whole aircraft fills it; it eases from the one page's room to the other's.
- **Nothing is black between two pages** (round 26, src/menu-pages.js): while a page's photograph comes up, the one he came from lies under it (`.was`); from the main menu and the hangar the world's last picture does, and the page's dark ground closes over it. `#page-dark`, one thin shade, goes from 0.32 to nothing in 200 ms as a page is shown (never in a flight).
- **The ring glides**: `#glide`, one element, runs from the last button to the next (only while the ring is out).
- **`runUp(el, n, { from, ms, wait, say })`** writes a figure that runs up; `settle()` puts them all at their end.
- **L1 and R1**: `game.menus.pages.turns.set('<panel id>', by => ...)`: the next aircraft, sky, side of the list, half of a briefing over the table. Settings, the pause menu and the hangar read
  them themselves. Options opens and closes Settings on the main menu. "L1" and "R1" stand at the ends of what they turn while `body.pad`.
- **The debrief** (`#mission-debrief`): missions.js writes the words; `dress()` puts the mission's picture behind them, runs the figures up, strikes the rank (`.struck`, 1.1 s in; a tap or a press ends it all at
  once) and says what was won in `#db-won` (`haul()`: what he has now against what he had as it began), in place of the sentence `#db-earned` (kept for a page that a test drives).
  It is dressed as `#mission-debrief` stops being hidden; missions.js puts away only the panel round it as a flight begins, so `on('begin')` here hides the page itself: without that a mission flown again kept the cards and the next mission's name of the debrief before (round 23).
- **Where he flew** (src/menu-path.js, fetched behind the title): the debrief's second side. `Track` keeps a point every 1.5 s of a mission (720 at the most, then every other one goes) and where each enemy
  fell; `show()` (as the debrief opens) draws the islands (`scenery.heightAt`), then the line across them. "Score / Flight path", or L1 and R1.
  The ground is `relief()`: shaded by a light from the north-west, a contour every 150 m, a line round the shore; it is worked out four milliseconds a frame and comes up under the line. The same for the small chart
  beside the list of missions (`path.whole()`, made once behind the main menu). Over the hologram table (`body.holo`, switched by src/briefing-table.js) the flat map steps aside and the table stands in its box.
- **The cards of what was won have the room under the note** (`fit()`, on opening and whenever the screen turns): short of it the page is cut smaller (`.tight`), then the paint goes, the landing, the medals.
- **The controller and the phone, drawn** (How to fly, `.padmap`, and `.phone` for touch: the buttons stand where they stand at 844 x 390): each picture is 360 x 240 with the rows of words at y = 20, 60 ... 220; a control that moves needs its line (`.way`) and its row (`--r`) changed together.
- **The ranks on a debrief** (`rungs()`, `#db-rail`): four steps under the points, each filled as far as the score came, and in the note what the next one takes. Not for one taken up from a checkpoint, a duel or a loss.
- **An aircraft won** is a button on the cards (`see()`): the hall, and Back from there to the page.
- **Choosing**: the thin line on each bar is the aircraft he came in with. `ASKS` says why an aircraft suits a mission and marks the bar it is read from (`data-ask`); `armFor(mission)` marks the special weapon that suits it.
- **`game.menus.pages.launch({ name, say, pic }, go)`**: `#go-card`, the mission's name over its picture, for a quarter of a second before `go()` and two thirds after it. Used by Launch, Fly now and Fly again. With `foe: { name, jet, badge }` (a duel: `foeOf(id)` in src/menus.js) the
  rival's photograph fills it, the two names stand at the foot with a slanted line between them, and it stays half a second longer.
- **The pilot's page** (`#pilot`, src/menu-pilot.js, fetched behind the title): "Pilot" on the main menu, or a tap on his name.
- **The end of a free flight** (`#after`, src/menu-after.js, fetched behind the title): hangar.js hands over the flight (`game.menus.after.open(progress.lastSortie)`) where it used to put its small card up; that card
  is for a page that a test drives. Four figures against his best so far (`tally()`; the best of each is kept under `freeBest`), or how far, how high and how fast when nobody was up; what it brought; where he flew;
  and "Within reach" (`near()`): the next aircraft for sale, the medal he is nearest to, the next grade. After a test flight the first is the aircraft he tried, and the way on is to it in the hangar.
  **Where the hologram table tells the flight** (`game.table.reviews`) the whole side is the table's (`#af-path` is its box): `seat()` puts "Within reach" under the figures, which close up (`.told`), and `fit()` keeps as many of its lines as there is room for under what was won.
- **Music**: the title has its piece, and from the main menu on `menu` plays through the list, the pilot's page, Settings, free flight's page and its choice of aircraft; `brief` from the briefing through the choosing to
  the launch; `hangar` in the hangar; `debrief` on both ends of a flight. menus.js sets the scene again after hangar.js and missions.js have set theirs. `tools/menuwhole.node.mjs` walks it.
- **What was won** (`#honours`, src/menu-honours.js, fetched behind the title, round 22): a promotion, medals and aircraft stand on one page of their own, once, whenever the main menu would come back (a debrief, the end of a
  free flight, the hangar, the title): never two in a row, and one press (or a tap anywhere, when no aircraft is on it) leads on. `honoursOf({ news, medals })` says what it is about: an aircraft first (it stands in the hall as the
  lamps strike, `hangar.open({ pick: true })`; Hangar, Fly it), else the grade (drawn large, how far to the next), else the medals (up to three drawn). The rest is a line each, as many as fit (`fit()`). It takes `progress.news` and
  the news 'medal'; the small card of hangar-career.js and the notices "Medal earned" on the main menu are for a page that a test drives (`game.menus.honours === false`). For a look: `game.menus.honours.open({ hero, jets, grade, medals })`.
- **Medals are drawn** (src/medal-art.js, words of SVG): `medalArt(medal)` a ribbon in its group's colours and a struck disc with its mark, `gradeArt(grade)` the insignia in gold, `rackArt(medals)` the small bars worn on the pilot's page.
  Used by the page above, the hangar's Record tab and the pilot's page. Shades (`id`) must have a name of their own on each page: a browser lends none from a page that is hidden.
- **The bonus of calls and waves** (src/calls.js): over the credits at the end of a free flight (`payWords()`), in the pause menu's line, and free flight's page says what is at stake (`#fr-stake`, not with enemies off).
- **Upright on an iPhone, installed** (round 25; Spencer plays so): 393 x 852 points, 59 of them the phone's own bar, 34 at the foot. Three things his phone does that no browser here shows: it lays the page out one bar too short
  (`fillScreen()` in src/shell.js puts that right: `html.tall`, the body is the box everything fixed is measured from, `innerHeight` tells the true height; tools/fillscreentest.node.mjs), it blurs what lies within some 30 points under its bar
  (so `--gt` is the bar and 30 more), and it made single lines of small print larger (`text-size-adjust` stops it). `tools/menulook`, `hallpages`, `tablereal` photograph upright pages with those margins. The rules for upright pages are together at the
  end of the zone "the way in": a photograph is a band as large as lets the whole aircraft stand clear (`--band`), its name over it, its words under it. `SIZES=p UPW=360` before `menulook` takes only those.
- **On its side** `tools/menulook` photographs his phone too (852 x 393, 59 kept free left and right, 21 below) and says which words are under eleven points: none may be. `DPR=2` before it: as sharp as he sees it. The hangar's panel on its side has its rules together ("the hangar on its side"): the aircraft's name stands over the aircraft, and one line at the foot ("Look closer", what it is best at, its record; the grade on the Record tab; how to turn it on the others); nothing lies over the aircraft (`measure()` in src/hangar.js gives it the room between them), the sentence about it stands in the panel where there is room (`roomFor()`), a notice behind the credits.
- **The main menu's ways** each show at their right what they lead to (`views()` in src/menus.js, `.shot`).
- **The hangar's page** says which aircraft stands there, large at the top left (`#hg-on`), as the page of choosing does; "Hangar" and the credits are the line above.
- **A briefing with no table**, the proving flights and the end of the campaign have the debrief's cut (`.wayin:not(.holo)`): the name at the top, two columns, the way back left, the way on right. (A briefing on a phone on its side: the facts stand beside the name, from the top, 62 of a hundred wide: the longest fits 667 x 375.)
- **The main menu's lines**: `standing()` in src/menus.js, pure (the act he is in, and how far; the dashes are that act's ten; one who has flown none is told what there is, not that he has none of it): today's sortie, the rival who waits, the aircraft within his credits. `data-tag` on a button is a word at its right, `.ticks` a dash for each mission, `.gauge` how much of the next aircraft's price he has together.
- **The pause menu and Settings** are one page in two uses (`body.wayin`): the ways on down the left, the three groups over them, one group's rows at the right. A row needs its line in `ROWS` (src/hangar-settings.js).
  A page that a test drives without `?menus=1` keeps the one sheet with every row on it, which the older tests measure.
- **Nothing is drawn behind an opaque page**: `pages` in src/main.js lists them (the list, the debrief, the campaign's end, proving flights, free flight, the pilot, the end of a free flight). A new one belongs there.
- **Sundial's word** stands low between the figures and the weapons while an aircraft is chosen, and on a debrief on its side between the name and the two tabs (three lines); upright and at the end of a free flight it is heard only.
- **Looking at it all**: `tools/menulook.chrome.mjs` photographs every page at three sizes in about a minute (six on a busy machine: `LIMIT=1300` in front lets it wait) and says what does not fit; the game runs on a chip that draws nothing (`tools/blankchip.js`).
  `tools/menuwalk.node.mjs new | five | nine | fourteen | all` walks every page with a controller alone, without a browser: which page is up, where the ring stands, which button is amber (nine and fourteen win the last mission of an act).
  `tools/menupagestest.node.mjs` is the thinking, without a browser. Sounds asked for by name and not there yet fall back to the click: `uiStart uiOpen uiNext uiLaunch uiStamp`.

## The title screen and How to fly

- **One big first button** (round 13, `src/hangar-title.js`): `#go-first`, put at the front of the title's row by script, says what comes next for this
  pilot (`firstFor()`): "Flight school" for one who has never flown, "Go on with flight school" for one who left it part way (the lesson is kept under `schoolAt`
  as it begins; wiped by school done or any other flight; not offered once a mission is cleared; `begin({ mode: 'school', from: id })`), else "Next: <mission>", "Daily sortie", "Duel: <rival>". One press opens that
  briefing (or begins the school); the ring starts on it. The rest step back under `.go.led`: Campaign, Free flight, Hangar in the second place, How to fly,
  Settings, Install app as quiet words. With nothing left to lead to (or no missions) it is hidden and the older rule stands:
- Campaign is the amber main button; `#fly` ("Free flight") is a plain button beside it,
  and becomes the amber one only when there is no Campaign button. Cross or Enter presses the button in the ring
  and nothing else, so a flight starts from the title only with the ring on Free flight
  (`tools/playtest.chrome.mjs` proves it with Campaign and Hangar showing).
- **The loading line** (`#status`, round 10): words and a bar. The first two thirds of the bar are the kilobytes of the
  scripts that have come (the little script under `#status` in index.html, from the sizes in the list `tools/preload.mjs`
  writes in the head); the rest is moved by `step(words, done)` in `src/main.js` as the game sets itself up.
- "Missile evasion" (`.both`: it takes both columns) stands where the Flare row was on all three lists.
- `#help` is the How to fly panel (touch, controller, keys). `#help-open` on the title and `#help-open2` in the
  pause menu open it; it opens on the list for whatever is in use, sits above every other panel (`z-index:20`)
  and closes back to the button that opened it. On a phone its Back stands in the line of the title (the words need the room; all three lists fit 667 x 375 without scrolling). Resuming or ending the flight closes it too. When a part adds a
  control, add a line to each of the three lists in index.html.
- Button hints: anything with the class `padhint` shows only while a controller is in use (`body.pad`). The
  title screen and the pause menu each carry one; a part's screen can add its own
  (`<p class="padhint"><b>Cross</b> choose · <b>Circle</b> back</p>`).
- The ring ticks as it moves (`ui-move`) and as Circle closes the pause menu (`ui-back`). They are played by
  `game.sound.ui(name)`, which is heard while the game is paused (`play()` is not), and falls back to the menu
  click until the effects are loaded.
- Settings: `#settings-open` on the title opens the pause menu's own sheet (`#menu`, with the class `settings`)
  so sound, controls and difficulty can be set before flying. It says Settings, its amber button says Back, and
  Restart, Main menu and How to fly are hidden by the page's styles; the title screen is hidden while it is up.
  A row added to `#menu` therefore shows in both places: hide it yourself where it makes no sense.
- The sky for free flight: `#row-sky` holds one button, `#sky-next`, that steps through `game.scenery.skies`
  with `game.scenery.setHomeSky(name)`. The row is hidden when the scenery has no `setHomeSky`, and on a mission.
  The button shows `game.scenery.homeSky` if the scenery publishes it, else the last sky chosen here.
- A key the ring used (arrows, Enter, Escape) goes no further: the flying keys and a part's own `keydown`
  handler do not see it while a menu is up.
- Nothing is drawn while the game is paused: the picture on the screen is left as it is. A part that changes
  what is seen behind the pause menu must not expect a new frame until the game resumes.

## The display (src/hud.js) and what main.js tells it

- `hud.goal` (a mission objective is on), `hud.marks` (places the mission points at), `hud.base`, `hud.land`,
  `hud.terrain`. main.js sets them from the news; a part never writes to them.
- Markers from a mission: send `'mission:objective'` with `at: [{ x, y, z }, ...]`. Each place gets an amber
  diamond with its distance in nautical miles, an arrow near the screen's edge with the distance when it is out
  of sight, and a hollow diamond on the radar. Send the news again without `at` to take them away.
- Enemies out of sight: the chosen target always has its arrow; on a mission the nearest five others (jets,
  ships, ground sites) get a small one. `hud.arrows` is how many the last frame drew.
- Radar marks: dot fighter, diamond ace, square heavy, speck drone, long bar ship (`e.ship`), triangle base, hollow
  diamond mission marker. Ground sites (`e.site`, looked at before `e.ship`, which a site also has) by kind: cross
  `gun` (and any kind not listed), arrowhead `missile`, ring with a dot `radar`, hollow square `fuel`. Anything
  beyond its 9 km sits faint on the rim.
- A ground site more than 9 km off gets no box and no arrow unless it is the chosen target.
- The base marker shows in free flight, and on a mission only while `game.missions.goal.base` is set.
- The flight display (round 4, `docs/FEEL.md`): a pitch ladder and a flight-path marker on the canvas (`hud.view`
  is the camera's view, `hud.ladder = false` turns them off, `hud.rungs` and `hud.fpm` say what was drawn), and
  Mach and G as words under the speed and the height (`#mach`, `#gee`).
- A hit flashes the screen's edge and shakes the camera; a graze (the third detail of the `'hit'` news is
  `true`) gets a smaller flash and shake.
- `tools/hudtest.node.mjs` draws the display in plain Node; the still-frame hook takes `marks: [[x, y, z]]` and
  `ships: [index, ...]` for pictures (`tools/shot.mjs`), and for the flight display `aoa` (degrees the flight
  path sits below the nose), `g`, `strain` (0 to 1: the picture under a long pull) and `buffet`.

## Settings added in round 4

- Round 5: a fourth choice on that row, "Shake" (`data-comfort="shake"`, said as "Shake only, no darkening"): the camera's movement in full, the
  picture never greys under G. And "Photo" (`#photo-open`) in the pause menu's buttons: photo mode, `docs/FEEL.md`.
- "Shake and darkening" (`#row-comfort`, buttons `data-comfort="full"`, `"less"`, `"off"`): how much of the camera's
  buffet, knocks and head movement and of the darkening under G to show. Kept on the device as `comfort`.
  `docs/FEEL.md` says exactly what Off leaves.
- The sheet has room for five rows a column on a phone 375 px high. With the rumble row, the sky row and this one
  all showing (a controller that can rumble, in free flight) the right-hand column has six and the sheet scrolls.

- "Controller rumble" (`#row-rumble`, buttons `data-rumble="1"` and `"0"`): in the pause menu and the title
  screen's Settings sheet, shown only while a controller that can rumble is connected (`game.haptics.can`). Kept
  on the device as `rumble`. `src/haptics.js` and `docs/FEEL.md` say what is felt.

## While a menu is up

- `game.nav.panel` is the panel with the controller (or null), `game.nav.busy` is true while a menu has it or a
  button pressed in a menu is still held down.
- The jet gets no orders: main.js feeds it a centred stick, and the fight's buttons (missile, flares, target,
  view, display) do nothing. Buttons a part adds through `game.controls.on.<name>` are held back the same way,
  and while paused.
- The ring is the class `navfocus`; its look is in index.html beside `button:focus-visible`. A button inside a
  box that clips its children (`overflow:hidden`) needs the ring drawn inside it, as `.seg .navfocus` does.
- Reading the controller yourself in a menu? The left stick and the D-pad move the ring, Cross and Circle are
  taken. The right stick, the triggers and the shoulder buttons are free.

## Round 6

- The pause menu has six rows in a column now (the arsenal's Wingman row on the left; with a controller, the rumble row on
  the right). On a phone held sideways only the gaps close up (`#menu .sheet` rules at `max-height:420px` and `380px` in
  `index.html`): every button stays 44 px and the sheet must not scroll at 844x390 or 667x375. `tools/feellook.mjs`
  measures it (`menu844`, `menu667`, `menu667rumble`).
- The play test is split: `bash tools/check.sh quick play` is the touch route and the panels, `... play2` the fight,
  the controller, the keys and the lost picture.


## Round 7

- **Settings: "Take-off: On / Off"** (`#row-takeoff`, buttons `data-takeoff`, store key `takeoff`). It shows in
  the Settings sheet from the title screen only (`#menu:not(.settings) #row-takeoff` is hidden: the pause menu
  is full). It is in the second column: six rows a column on a sideways phone, which fits (seen scrolling at
  844x390 when it was the first column's seventh). With a controller's Rumble row the second column would be
  seven: on a sideways phone (420 px high or less) the Rumble and Take-off rows then share one line, each in half
  the column with its buttons still 44 px (round 8; the rules after the `max-height:380px` one, by `:has()`: a
  browser without it keeps the old layout, which scrolls).
- **The take-off film** shows `#film-skip` ("Tap or press to skip") and the hangar's "You fly" card over the
  picture; `body.film` hides `.hud`, `.pads`, `.steer`, `#objective` and `.tools`. Any tap, key or button ends it.
- **How to fly** has a Wingman row on each tab (`[data-wing="touch" | "pad" | "keys"]`). The page's own words
  name no button. `wingHelp()` in `src/main.js` puts in `game.arsenal.orderHelp[tab]` (a sentence) or, from
  `game.arsenal.orderNames = { attack: { pad, keys }, cover: { pad, keys } }`, "X for Attack my target, Y for
  Cover me", when the arsenal gives either. The controller tab's Pause and Menus rows are one row now, so the
  sheet is no taller.

## Round 9: Picture and frame rate

- Picture is Auto / Best / Smooth (`data-quality="auto|best|smooth"`, kept as `sft-picture`); Auto is on for anyone who
  has not chosen. What it does: `docs/SPEED.md`.
- "Show frame rate" (`#row-rate`, `data-rate`, kept as `sft-rate`): the line `#fps` under the readouts, written once a
  second. It is hidden unless switched on (it used to show for everybody).
- The second column of the Settings and pause sheet (`.col.pairs`) puts short rows two to a line: the sky with the frame
  rate, and in Settings a controller's Rumble with Take-off. `tools/ratetest.chrome.mjs` measures the sheet at 844x390,
  667x375 and 390x844 with all of them showing: nothing scrolls, no button under 44 px. There is no room for another row
  in the first column sideways.
- No `backdrop-filter` on anything that lies over the moving picture (see `docs/SPEED.md`).
- `padnav.js` looks up which parts of the page could be a panel twice a second, not every frame: a panel added to the
  page later is seen within half a second.

## Round 11: Settings in three groups

- From the title, the sheet has a tab for each group: **Flying** (Controls, Difficulty, Pull back to climb, Controller rumble, Enemy jets,
  Take-off, Wingman), **Sound**, **Picture** (Picture, Shake and darkening, Free flight sky, Show frame rate). L1 and R1 step through them.
  The pause menu in a flight is exactly as it was: every style hangs on `#menu.settings`.
- `src/hangar-settings.js` marks each `.row` with its group (`data-set`), its place (`--o`) and a few words (`data-say` on its name, shown
  by `::after`). **A row you add to `#menu`** shows under Flying until it has a line in `ROWS` there; give it one, and, if it has a
  standard, its button in `STANDARD`.
- Round 12: Picture also has "Display size" (`#row-size`, the display's own setting) and "Kill camera" (one button, on or off: the reset puts it off).
- "Reset to standard" presses the buttons in `STANDARD` that are not pressed; it asks once more first, and is greyed ("All as standard") when there is
  nothing to put back.
- `tools/hangartest.chrome.mjs` measures all three groups at 844x390, 667x375 and 390x844 with every row showing: no scrolling, nothing
  under 44 px. The two-to-a-line rules for Rumble and Take-off now matter only to the pause menu.

**`data-strip`** (round 15, `src/padnav.js`) on a row of which one is chosen (`aria-pressed="true"`): coming into it from outside, the ring lands on that one, whatever lies
nearest. The hangar's groups and its strip of aircraft use it; any row of tabs may.

**The first start of all, and a phone turned** (round 28): `/home/claude/run/shot.sh 280 node tools/firststart.chrome.mjs shots/first.jpg` opens every page as a new pilot, turns the phone twice on each and in flight, and says what moved or left the glass; two sheets of pictures beside it (`-side`, `-up`). Photographs of the main menu with another aircraft need `VISIT=1` with `STILLS` in tools/pagefilm.chrome.mjs: without it the plain drift is photographed, which no player sees, and there the rows lie over the aircraft.
