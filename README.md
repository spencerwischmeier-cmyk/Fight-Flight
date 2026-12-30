# Fight Flight

An arcade air-combat game for phones, in the style of Ace Combat 7. You fly one of forty-four invented aircraft over the
ocean, its mountain islands and harbor towns and seven more countries, through clouds you can hide in and weather that turns
while you fight. One is yours from the start, some can be bought with credits, and the rest are won: three in every act, and
others with medals. There is a campaign of eighty missions in eight acts, each in a country of its own (home
islands, a snowy north, desert canyons, a jungle river delta, high mountains, volcano islands, a great city on a bay, and the autumn plains round the enemy's own capital) and each with a giant waiting at its end. Beside it: extras, six rivals to
beat one against one, a new sortie every day, proving courses with medals, and free flight against endless waves,
with a wingman who takes orders if you want one. The enemy has fighters and aces, bombers, drones, jammers,
gunships, helicopters, ships and ground sites, and five great ones: a flying fortress, a cruiser, a submarine,
a yard hidden behind a waterfall and a radar station over the ice. A first flight in the flight school teaches the controls by doing. A flight
begins with a take-off and can end with a landing you fly yourself, on the home airfield or by catapult and wire on
the carrier Morrow, and the end of any flight can be watched again.
The hangar has a showroom, a paint shop, upgrades, special weapons, medals, ranks and a pilot's logbook kept on the
device. It runs in a web browser and plays with a thumb stick and buttons on the screen, with a game controller, or
with a keyboard. It has engine and weapon sounds, radio voices and music, installs to the Home Screen as a web
app, and then plays with no signal.

## Playing it

The game is a plain web page. Serve this folder with any web server and open it (on `localhost` it runs from the
sources in `src/`; anywhere else from the joined files in `game/`, which `node tools/preload.mjs join` writes after a change):

```
npx serve .
```

Then open the address it prints, on the same computer or on a phone on the same network.

- It needs a browser with WebGL 2 (current Safari, Chrome and Firefox all have it).
- The first visit needs to be online: the typefaces come from Google Fonts. three.js 0.187.0 is in this folder
  (`lib/`). After that the game keeps its own copy of everything (see "Installing it").
- Opening `index.html` straight from the disk does not work. Browsers only load its scripts over http.

## Installing it

Served over https, the page is an installable web app.

- **iPhone or iPad:** open it in Safari, tap Share, then Add to Home Screen. Opened from the Home Screen
  it runs full screen. (Safari on an iPhone has no full-screen button for web pages; this is the way.)
- **Android, or Chrome on a computer:** use the Install app button on the title screen or in the pause
  menu. In a browser tab on a phone, the game also goes full screen when you tap Fly, and there is a
  Full screen button in the pause menu.

`sw.js` saves the code, icons, typefaces, three.js (`lib/`) and the photographs of surfaces (`art/`) on the device at
the first visit, the sounds after the first flights, and each track of music once it has been heard. With a
connection the code is always fetched fresh, so an update shows up on the next start; sounds and icons
come from the saved copy first. **If you replace a sound file or an icon, change `VERSION` at the top of
`sw.js`**, or people who already have the game keep hearing the old one.

## Sound

Sound starts on the first tap, click or key press (browsers do not allow it sooner). Starting with a
controller alone gives a silent game until the screen is tapped once. On an iPhone it plays even with the
ringer switch set to silent; the pause menu has switches for music, sound effects and radio voices.

- The engine, wind and warning tones are made in code (`src/audio.js`), so they follow the throttle. Recorded
  engine and wind loops lie under them (a different one for a twin, a small single and the early jet).
- Explosions, missiles, the gun, flares and impacts are short clips in `audio/sfx/`.
- Radio lines are in `audio/voice/`: the controller "Sundial", the wingman "Ember Two", enemy pilots and captains, six rivals, and the cockpit warning voice.
  The words are shown on screen while they are spoken. `src/sounds.js` lists every clip and line.
- Music is in `audio/music/`: fight tracks that play in a shuffled order, others for storms, low flying, duels, the
  great ships, the north and the way home, calmer ones for the title screen, the hangar and the debrief, and short
  stings. It dips while the radio is speaking.

The clips, voices and music were generated with ElevenLabs.

## Controls

The **How to fly** button on the title screen and in the pause menu shows all of this in the game, with one
list each for touch, controller and keys.

| | Touch | Controller | Keys |
|---|---|---|---|
| Fly | Left thumb anywhere on the left half | Left stick | W A S D or arrows |
| Loop | Hold the stick back | Hold the stick back | Hold S |
| Throttle / brake | Hold Boost / Brake | R2 / L2 | Shift / Space |
| High-G turn | Brake with the thumb hard over | R2 + L2 in a turn | Shift + Space in a turn |
| Snap turn | Brake with the thumb hard over below 400 knots | R2 + L2 in a turn below 400 knots | Shift + Space in a turn below 400 knots |
| Yaw, level out | | L1, R1; both together level the jet | Q, E; both together |
| Missile | Missile (fire when the box says LOCK) | Circle | F |
| Gun | Fires itself when lined up close | Cross | G |
| Flares | Flare | Square, or both sticks clicked | X |
| Next target | Target, or tap a jet | Triangle (hold to look at it) | T or Tab (hold V to look) |
| Missile or special weapon | The button above Brake | D-pad right | R |
| Change the special weapon | Swap | D-pad left | Z, or 1 to 5 |
| Look around | Drag the right half | Right stick | |
| Change view | Camera button | D-pad up, or click the right stick | C |
| Hide the readouts | Eye button | D-pad down | H |
| Big map | Tap the radar | Hold D-pad down | M |
| Wingman's orders (Attack my target, Cover me) | The Wing button, shown while a wingman flies | Touchpad click or Create (once for Attack my target, once more a moment later for Cover me) | B and N |
| Skip the take-off | Tap | Any button | Any key |
| Pause | Pause button | Options | P or Escape |
| Menus | Tap | D-pad or left stick moves the ring, Cross presses, Circle goes back | Arrows, Enter, Escape |

Tap the title (or press any button) for the main menu: what comes next for you, then Campaign, Rivals, Free flight and Hangar. With a
controller or the keyboard, Cross or Enter presses the button in the ring, so a flight starts only from the
Free flight button. While a controller is in use the title screen and the pause menu say which buttons do what.

The pause menu has Standard or Expert controls (Expert: the stick rolls the jet and you pull to turn),
picture quality, difficulty, a switch to fly with no enemies (free flight only), the sound switches, Restart
(on a mission) and How to fly. Nothing is drawn while the game is paused, so a paused phone stays cool.

The display points at what matters: a box on every enemy, an arrow to the chosen target when it is off the
screen and, on a mission, a smaller arrow to every other enemy left; the island base when the scenery has one.
The ring that says "in range" follows the weapon selected. The radar shows the islands in their real shapes,
a dot for a fighter, a diamond for an ace, a square for a heavy and a speck for a drone. Low over land, or
flying at a hillside, the display says TERRAIN and the cockpit voice calls it.

Leaving the game (another app, a call, the screen locking) or losing the controller pauses the flight. If the
phone takes the picture away (it can, when short of graphics memory) the game says so and starts again when
the picture is back.

Between them, Settings (from the title screen) and the pause menu also have: Take-off On or Off (the short film of the
take-off before a flight), a Wingman switch for free flight, Shake and darkening (Full, Shake, Less, Off), the
sky for free flight, and Photo (the game stops and the camera is yours: lens, tilt, and the readouts hidden).

## The aircraft

Twenty invented aircraft: one yours from the start, eight bought with what missions pay, eleven that have to be won. Each has its own shape, paint, moving surfaces,
undercarriage, cockpit, numbers and character. None is a real aircraft.

| Aircraft | Kind | Price | In a line |
|---|---|---|---|
| SF-26 Ashwing | All-rounder | yours from the start | The jet you know. Nothing it does badly. |
| DL-9 Quickthorn | Light delta | 6,000 | Small tip-finned delta. Quick off the mark, turns sharp. |
| ST-44 Bulwark | Heavy striker | 8,500 | Two seats. Fast in a straight line and tough. Turns wide. |
| CJ-3 Pennant | Early swept-wing jet | 2,500 | From an earlier age: cheap, simple, honest. A good gun. |
| TB-12 Wishbone | Twin-boom light fighter | 4,500 | Small and light. Rolls quickest of all, breaks easily. |
| AJ-8 Ironbark | Straight-wing attack jet | 7,500 | Slow and the toughest. Big gun: best on ships and ground. |
| VG-31 Longreach | Swing-wing interceptor | 10,000 | Fastest of all, once it gets there. Turns wide. |
| FS-17 Switchback | Forward-swept fighter | 11,000 | Turns tightest of all, and loses speed doing it. |
| BW-52 Broadleaf | Flying-wing striker | 12,000 | A flying wing. Carries the most, turns the widest. |
| VT-70 Wolfsbane | Prototype | the prize for sinking the Nightwharf | Its jet pipes steer it. Slow it down and it turns on a coin. |
| LB-09 Sundew | Microfighter | won: Finish flight school | The smallest jet there is. Rolls like a leaf, breaks like one. |
| NF-12 Lantern | Early night fighter | won: Clear the mission Midnight Hold | A radar nose and four cannon from the first years of jets. |
| CD-33 Larkspur | Canard fighter | won: Shoot down 50 enemy jets | Its nose goes where you look, before the rest follows. |
| GW-34 Riptide | Carrier fighter | won: Land on the carrier | Built for the deck: strong legs, bent wings, calm when slow. |
| BX-27 Halyard | Air-superiority fighter | won: Land at the airfield 10 times | So much wing that it turns all day and keeps its speed. |
| PA-60 Nettle | Propfan attacker | won: Sink the submarine Hollowtide | Two rings of curved blades and a great deal to drop. |
| SJ-50 Slipjib | Record-breaking fighter | won: Fly a proving flight in gold time | Built to break records. The faster it goes, the steadier it flies. |
| SV-21 Foxglove | Quiet striker | won: Clear the mission Hard Frost | Hard to see, so their missiles take longer to find you. |
| QM-88 Palisade | Four-engined heavy | won: Clear every mission of the campaign | Four engines and a wall of missiles. Slow to turn, hard to stop. |
| HD-90 Stormglass | Hypersonic dart | won: Beat all six rivals | Nothing else is this fast. Think about your turns early. |

In the hangar an aircraft stands on its wheels in a showroom: "Look closer" lets you drag round it and pinch
in, jump to Nose, Cockpit, Tail, Above and Wheels, and "Move" works its flaps, airbrake, swing wings, controls
and jet pipes. "Try it" takes one up before you buy it. The Record tab has a page for each aircraft.

## Things to fly

- **Flight school**: about two minutes, one thing at a time. Offered to a new pilot, and always in How to fly.
- **Campaign**: fifteen missions in two acts, each with a briefing over a hologram table, objectives, a debrief that
  tells the flight again on that table and a rank (S to C), and extras after them
  that carry the story on; won on Normal, the report offers the whole campaign again on Hard.
- **Rivals**: six named pilots, one against one, each with a trick, a voice and a coat of paint to win.
- **Daily sortie**: a mission made anew each day, the same for everybody, with a run of days to keep.
- **Proving flights**: the speed run, the stack slalom, the knife edge and the range, each with gold, silver
  and bronze times. Each aircraft has a course that suits it (the range is the heavy aircraft's own).
  The medal times come from a stand-in pilot flying every aircraft, not yet from people.
- **Free flight**: waves of enemies for as long as you last, with or without a wingman, under eight skies.

### Options in the address

`?perf=1` shows where a frame's time goes: frames a second and the picture's size, the time spent in script
each frame (split into flying and fighting, sending the picture to the graphics chip, and the flat display),
and the draw calls and triangles of the frame (`game.perf` holds the same numbers). `?q=smooth` starts on the
Smooth picture, `?rate=1` shows the frame rate, `?gov=0` to `?gov=8` holds one step of the governor (`docs/SPEED.md`), `?enemies=0` starts free flight with no enemies, `?islands=0` leaves the sea empty,
`?nosw=1` leaves out the saved copy, `?still=1` is the test rig that draws single frames, `?takeoff=0` leaves
out the take-off film and `?takeoff=1` plays it even when a test drives the page, `?wingman=1` starts free
flight with a wingman.

## What is in here

| File | What it does |
|---|---|
| `index.html` | The page: layout, buttons, menus, the How to fly panel; each part's own zone of markup and styles |
| `manifest.json`, `sw.js`, `icons/` | The web app: its name and icons, and the saved copy for offline play |
| `src/main.js` | Start-up, the frame loop, readouts, the pause menu, the `?perf=1` readout |
| `src/game.js`, `docs/PARTS.md` | The notice board the parts of the game meet through, and how they fit together |
| `src/scenery.js`, `src/arsenal.js`, `src/missions.js`, `src/hangar.js` | The four parts: scenery, weapons and enemies, missions, the hangar. Each has a guide in `docs/` (`SCENERY.md`, `ARSENAL.md`, `MISSIONS.md`, `HANGAR.md`) |
| `src/padnav.js`, `docs/MENUS.md` | Menus by controller and keyboard: the ring, which button is "that way", and the rules a new screen follows |
| `src/shell.js` | Installing, full screen, keeping the screen awake |
| `src/audio.js`, `src/sounds.js` | The sound: engine, effects, tones, radio, music; and the list of clips |
| `audio/` | Sound clips, voice lines and music |
| `src/flight.js` | How the jet flies, and the camera that follows it |
| `src/controls.js` | Touch, controller and keyboard input |
| `src/combat.js` | Enemy jets, missiles, gun, flares, damage, waves |
| `src/effects.js` | Smoke trails, explosions, tracers |
| `src/hud.js` | Target boxes, lock ring, objective and base arrows, warnings, radar with land |
| `src/cockpit.js` | The cockpit view and its three working screens |
| `src/jet.js`, `src/jet-paint.js`, `src/jet-mount.js` | Drawing the aircraft you fly: paint, glass, lights, flames, moving parts, the showroom |
| `src/aircraft/`, `docs/AIRCRAFT.md` | The twenty aircraft: a shape each, the undercarriage (`gear.js`), the cockpits (`cockpits.js`), the missiles on the rails (`stores.js`), and the contract they all keep |
| `src/airframes.js`, `src/airframe-<id>.js` | Each aircraft's numbers: price, speed, turn, armour, what it carries |
| `src/takeoff.js`, `src/landing.js`, `src/replay.js`, `src/photo.js` | The take-off film; the landing; the replay (recorded by `src/tape.js`); photo mode |
| `src/school.js` | The flight school |
| `src/fortress*.js`, `src/cruiser*.js`, `src/submarine*.js`, `src/hideout*.js` | The great ships and the hidden yard |
| `src/pilots.js`, `src/duels.js`, `src/wounded.js`, `src/pairs.js` | How enemies and friends fly and fight |
| `src/north*.js`, `src/gorge.js`, `src/town.js`, `src/life.js` | The cold north, the gorge, towns, boats and birds |
| `src/missions.js`, `src/mission-*.js` | The campaign and the proving flights |
| `src/progress.js`, `src/medals.js` | Credits, what is owned, the record, medals |
| `src/ships.js`, `src/sites.js`, `src/base.js` | Ships, ground targets, the airfield |
| `src/world.js`, `src/shaders.js` | Sky, sea and clouds |
| `src/atmosphere.js`, `src/textures.js`, `src/post.js` | Sky colour, noise and cloud maps, bloom and tone |
| `tools/` | Test scripts (not needed to play) |

## Tests

One command checks everything, and says in one line each what passed and what failed. It needs Node 20.11
or newer:

```
npm install
npm run check:quick     # the checks that run in plain Node: a few seconds
npm run check           # those, then the ones that drive the real page in headless Chrome: minutes
```

`npm run check` ends with `checks run: N, failed: N, took M min S s` and fails (a non-zero exit code) if
anything did; time spent waiting for a turn with Chrome is counted by itself on that line. Run the quick one
after every change and the full one before putting a change live. To run only some of the Chrome checks, name
them: `bash tools/check.sh quick play sound`.

Chrome is the slow part (it draws in software here), so anything that can be checked without a real page is
checked in plain Node behind a stand-in page, with the game's clock stepped by hand: a five second loop takes
a few milliseconds. Only put in a Chrome check what needs a real page (layout, the buttons on the screen,
real sound), wait on the page and not on the clock (the game's clock runs behind the wall's when frames are
slow), and add to a check that already loads the page before writing one that loads it again.

What it runs (`tools/check.sh`):

- every script is read for syntax errors;
- `tools/flighttest.mjs` flies the flight model through loops, rolls, turns, stalls and edge cases with
  no graphics (`npm test` runs just this);
- every `tools/<name>test.node.mjs`, in plain Node. `pagetest` checks the page and the scripts fit together
  (no id used twice, every button main.js looks for is there, every import and sound clip exists);
  `padnavtest` checks which button the controller's ring moves to; `controlstest` works every control (touch,
  controller, keys) on the real controls, jet, camera and fight: turns, the loop, levelling out, the high-G
  turn, target, missile, flares, gun, the views; `hudtest` draws the display on a stand-in canvas and checks
  the arrows, the radar's marks for ships and ground sites, and the markers a mission asks for;
- then in Chrome, one at a time: `soundtest.mjs`, `apptest.mjs`, and every `tools/<name>test.chrome.mjs`.
  (`touch.mjs`, `pad2.mjs` and `viewtest.mjs` are no longer part of the check: what they covered is in
  `controlstest` and `playtest`. They still run by hand and save pictures of the fight.) `playtest` plays
  the whole game the way a player would: by touch at 844x390 and at 390x844 (title, How to fly, Campaign, a
  briefing, a mission, pause, Restart, Main menu, the hangar and a change of paint, free flight, the special
  weapon, difficulty, Settings from the title, the fight buttons and the views), then the same route with a
  stand-in controller through the menu ring, then by keyboard.
  On every screen it checks that no button is under 44 px, nothing is off the screen and nothing overlaps;
  that a paused game draws nothing; that Cross or Enter starts a flight only from Free flight; and that a lost
  picture is reported and recovered from. It also prints the `?perf=1` numbers for a full fight over an island.

To add a check, name the file `tools/<name>test.node.mjs` (or `.chrome.mjs` if it needs the page), print
`PASS ...` or `FAIL ...` lines, and exit with a non-zero code if anything failed. It is picked up by its name.

The Chrome scripts look for Chrome at `/usr/bin/google-chrome`; set `CHROME` to point somewhere else.
Screenshots go in `shots/`.

- `npm run test:play` is the whole-game play-through by itself (about three minutes with software drawing).
- `npm run test:sound` starts the game by touch, makes each sound happen, and measures how loud each part
  of the mix comes out; then the hangar, briefing and debrief music, the win and lose stings, a line with no
  recording (shown as words) and the terrain warning. `tools/radiotest.mjs` flies a fight and lists what the
  radio said.
- `npm run test:app` checks the manifest and icons, the saved copy, and a start with no connection. It
  fetches the real three.js and fonts, so it needs to be online.

## Notes

All twenty aircraft are original designs. None is a real aircraft and none carries real markings; the pilots,
call signs, places and insignia are invented too.
This project is not affiliated with Ace Combat or Bandai Namco.
