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

`data-quick` on a panel lets Cross press its first button before the ring is out. Only the title screen has it.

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
