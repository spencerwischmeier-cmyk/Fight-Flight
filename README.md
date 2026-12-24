# Fight Flight

An arcade air-combat game for phones, in the style of Ace Combat 7. You fly a jet over the ocean at
sunset, through clouds you can hide in, against waves of enemy jets. It runs in a web browser and
plays with a thumb stick and buttons on the screen, or with a game controller. It has engine and weapon
sounds, radio voices and music, installs to the Home Screen as a web app, and then plays with no signal.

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

| | Touch | Controller |
|---|---|---|
| Fly | Left thumb anywhere on the left half | Left stick |
| Loop | Hold the stick back | Hold the stick back |
| Throttle / brake | Hold Boost / Brake | R2 / L2 |
| High-G turn | Brake with the thumb hard over | R2 + L2 in a turn |
| Yaw, level out | | L1, R1; both together level the jet |
| Missile | Missile (fire when the box turns red) | Circle |
| Gun | Fires itself when lined up close | Cross |
| Flares | Flare | Square, or both sticks clicked |
| Next target | Target, or tap a jet | Triangle (hold to look at it) |
| Look around | Drag the right half | Right stick |
| Change view | Camera button | D-pad up, or click the right stick |
| Pause | Pause button | Options |
| Menus | Tap | D-pad or left stick moves the ring, Cross presses, Circle goes back |

The pause menu has Standard or Expert controls (Expert: the stick rolls the jet and you pull to turn),
picture quality, a switch to fly with no enemies, and the sound switches.

Keyboard, for testing on a computer: arrows or WASD fly, Shift throttle, Space brake, Q/E yaw, F missile,
G gun, X flares, T target, C view, H display, P pause. In a menu the arrows move the ring, Enter presses and
Escape goes back.

Leaving the game (another app, a call, the screen locking) or losing the controller pauses the flight. If the
phone takes the picture away (it can, when short of graphics memory) the game says so and starts again when
the picture is back.

## What is in here

| File | What it does |
|---|---|
| `index.html` | The page: layout, buttons, menus, instructions |
| `manifest.json`, `sw.js`, `icons/` | The web app: its name and icons, and the saved copy for offline play |
| `src/main.js` | Start-up, the frame loop, readouts |
| `src/game.js`, `docs/PARTS.md` | The notice board the parts of the game meet through, and how they fit together |
| `src/scenery.js`, `src/arsenal.js`, `src/missions.js`, `src/hangar.js` | The four parts: scenery, weapons and enemies, missions, the hangar |
| `src/padnav.js`, `docs/MENUS.md` | Menus by controller and keyboard: the ring, which button is "that way", and the rules a new screen follows |
| `src/shell.js` | Installing, full screen, keeping the screen awake |
| `src/audio.js`, `src/sounds.js` | The sound: engine, effects, tones, radio, music; and the list of clips |
| `audio/` | Sound clips, voice lines and music |
| `src/flight.js` | How the jet flies, and the camera that follows it |
| `src/controls.js` | Touch, controller and keyboard input |
| `src/combat.js` | Enemy jets, missiles, gun, flares, damage, waves |
| `src/effects.js` | Smoke trails, explosions, tracers |
| `src/hud.js` | Target boxes, lock ring, warnings, radar |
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

`npm run check` ends with `checks run: N, failed: N` and fails (a non-zero exit code) if anything did. Run
the quick one after every change and the full one before putting a change live. To run only some of the
Chrome checks, name them: `bash tools/check.sh quick menu pad`.

What it runs (`tools/check.sh`):

- every script is read for syntax errors;
- `tools/flighttest.mjs` flies the flight model through loops, rolls, turns, stalls and edge cases with
  no graphics (`npm test` runs just this);
- every `tools/<name>test.node.mjs`, in plain Node. `pagetest` checks the page and the scripts fit together
  (no id used twice, every button main.js looks for is there, every import and sound clip exists);
  `padnavtest` checks which button the controller's ring moves to;
- then in Chrome, one at a time: `touch.mjs` (the fight by touch), `pad2.mjs` (by controller),
  `viewtest.mjs`, `soundtest.mjs`, `apptest.mjs`, and every `tools/<name>test.chrome.mjs`. `menutest` checks
  that the title screen and pause menu fit a phone both ways up with every button at least 44 px, that a
  controller and the keyboard can work them, that Main menu clears the flight away, and that a lost picture
  is reported and recovered from.

To add a check, name the file `tools/<name>test.node.mjs` (or `.chrome.mjs` if it needs the page), print
`PASS ...` or `FAIL ...` lines, and exit with a non-zero code if anything failed. It is picked up by its name.

The Chrome scripts look for Chrome at `/usr/bin/google-chrome`; set `CHROME` to point somewhere else.
Screenshots go in `shots/`.

- `npm run test:sound` starts the game by touch, makes each sound happen, and measures how loud each part
  of the mix comes out. `tools/radiotest.mjs` flies a fight and lists what the radio said.
- `npm run test:app` checks the manifest and icons, the saved copy, and a start with no connection. It
  fetches the real three.js and fonts, so it needs to be online.

## Notes

The jet is an original design. It is not a real aircraft and carries no real markings.
This project is not affiliated with Ace Combat or Bandai Namco.
