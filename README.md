# Fight Flight

An arcade air-combat game for phones, in the style of Ace Combat 7. You fly a jet over the ocean and its
islands at sunset, through clouds you can hide in. There is a campaign of missions with briefings, objectives
and a rank at the end; free flight against endless waves of enemy jets (fighters, aces, heavies and drones);
special weapons beside the missiles and the gun; three levels of difficulty; and a hangar with paint schemes,
medals and a pilot's record kept on the device. It runs in a web browser and plays with a thumb stick and
buttons on the screen, with a game controller, or with a keyboard. It has engine and weapon sounds, radio
voices and music, installs to the Home Screen as a web app, and then plays with no signal.

## Playing it

The game is a plain web page with no build step. Serve this folder with any web server and open it:

```
npx serve .
```

Then open the address it prints, on the same computer or on a phone on the same network.

- It needs a browser with WebGL 2 (current Safari, Chrome and Firefox all have it).
- The first visit needs to be online: the page loads three.js 0.187.0 from the jsDelivr CDN and its
  typefaces from Google Fonts. After that it keeps its own copy of everything (see "Installing it").
- Opening `index.html` straight from the disk does not work. Browsers only load its scripts over http.

## Installing it

Served over https, the page is an installable web app.

- **iPhone or iPad:** open it in Safari, tap Share, then Add to Home Screen. Opened from the Home Screen
  it runs full screen. (Safari on an iPhone has no full-screen button for web pages; this is the way.)
- **Android, or Chrome on a computer:** use the Install app button on the title screen or in the pause
  menu. In a browser tab on a phone, the game also goes full screen when you tap Fly, and there is a
  Full screen button in the pause menu.

`sw.js` saves the code, sounds, icons, typefaces and three.js on the device after the first visit. With a
connection the code is always fetched fresh, so an update shows up on the next start; sounds and icons
come from the saved copy first. **If you replace a sound file or an icon, change `VERSION` at the top of
`sw.js`**, or people who already have the game keep hearing the old one.

## Sound

Sound starts on the first tap, click or key press (browsers do not allow it sooner). Starting with a
controller alone gives a silent game until the screen is tapped once. On an iPhone it plays even with the
ringer switch set to silent; the pause menu has switches for music, sound effects and radio voices.

- The engine, wind and warning tones are made in code (`src/audio.js`), so they follow the throttle.
- Explosions, missiles, the gun, flares and impacts are short clips in `audio/sfx/`.
- Radio lines are in `audio/voice/`: the controller "Sundial", enemy pilots, and the cockpit warning voice.
  The words are shown on screen while they are spoken. `src/sounds.js` lists every clip and line.
- Music is in `audio/music/`: two fight tracks that play in a shuffled order, and a calmer one for the title
  screen and the pause menu. It dips while the radio is speaking.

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
| Yaw, level out | | L1, R1; both together level the jet | Q, E; both together |
| Missile | Missile (fire when the box turns red) | Circle | F |
| Gun | Fires itself when lined up close | Cross | G |
| Flares | Flare | Square, or both sticks clicked | X |
| Next target | Target, or tap a jet | Triangle (hold to look at it) | T or Tab (hold V to look) |
| Missile or special weapon | The button above Brake | D-pad right | R |
| Change the special weapon | Swap | D-pad left | Z, or 1 to 3 |
| Look around | Drag the right half | Right stick | |
| Change view | Camera button | D-pad up, or click the right stick | C |
| Hide the readouts | Eye button | D-pad down | H |
| Pause | Pause button | Options | P or Escape |
| Menus | Tap | D-pad or left stick moves the ring, Cross presses, Circle goes back | Arrows, Enter, Escape |

On the title screen Campaign is the main button; Free flight, Hangar and How to fly sit beside it. With a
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

### Options in the address

`?perf=1` shows where a frame's time goes: frames a second and the picture's size, the time spent in script
each frame (split into flying and fighting, sending the picture to the graphics chip, and the flat display),
and the draw calls and triangles of the frame (`game.perf` holds the same numbers). `?q=smooth` starts on the
Smoothest picture, `?enemies=0` starts free flight with no enemies, `?islands=0` leaves the sea empty,
`?nosw=1` leaves out the saved copy, `?still=1` is the test rig that draws single frames.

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
| `src/jet.js`, `src/jet-shape.js` | The jet: its shape, paint and materials |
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

The jet is an original design. It is not a real aircraft and carries no real markings.
This project is not affiliated with Ace Combat or Bandai Namco.
