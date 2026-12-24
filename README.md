# Fight Flight

An arcade air-combat game for phones, in the style of Ace Combat 7. You fly a jet over the ocean at
sunset, through clouds you can hide in, against waves of enemy jets. It runs in a web browser and
plays with a thumb stick and buttons on the screen, or with a game controller.

It is still a test build: the title screen says "Sunset flight test".

## Playing it

The game is a plain web page with no build step. Serve this folder with any web server and open it:

```
npx serve .
```

Then open the address it prints, on the same computer or on a phone on the same network.

- It needs a browser with WebGL 2 (current Safari, Chrome and Firefox all have it).
- It needs to be online: the page loads three.js 0.187.0 from the jsDelivr CDN.
- Opening `index.html` straight from the disk does not work. Browsers only load its scripts over http.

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

The pause menu has Standard or Expert controls (Expert: the stick rolls the jet and you pull to turn),
picture quality, and a switch to fly with no enemies.

Keyboard, for testing on a computer: arrows or WASD fly, Shift throttle, Space brake, Q/E yaw, F missile,
G gun, X flares, T target, C view, H display, P pause.

## What is in here

| File | What it does |
|---|---|
| `index.html` | The page: layout, buttons, menus, instructions |
| `src/main.js` | Start-up, the frame loop, readouts |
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

`tools/flighttest.mjs` flies the flight model through loops, rolls, turns, stalls and edge cases with
no graphics. It needs Node 20.11 or newer:

```
npm install
npm test
```

The other scripts in `tools/` drive the real page in headless Chrome (touch, a stand-in controller,
simulated fights, screenshots). They look for Chrome at `/usr/bin/google-chrome`; set `CHROME` to point
somewhere else. Screenshots go in `shots/`.

## Notes

The jet is an original design. It is not a real aircraft and carries no real markings.
This project is not affiliated with Ace Combat or Bandai Namco.
